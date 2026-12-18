<#
.SYNOPSIS
  Cập nhật hằng ngày cho cuộc thi THẬT: sync giá (VND/Widata) -> calculate -> publish ra data\competition\_real.
.DESCRIPTION
  Chạy được tay hoặc từ Task Scheduler (lúc 16:00 giờ Việt Nam, T2-T6).
  - Không chạy khi chưa có phiên đóng: bỏ qua nếu thứ Bảy/Chủ nhật, hoặc trước 15:45 giờ VN (-Force để bỏ kiểm tra).
  - Bỏ qua khi cuộc thi đã quá ngày kết thúc (việc chốt kết quả làm tay bằng finalize_real.ps1).
  - Idempotent: sync không có dữ liệu mới thì báo "không đổi"; chạy lại không làm hỏng gì.
  - Log: <thư mục DB>\logs\daily_YYYYMMDD.log (mặc định competition_engine\var\logs).
  - Chỉ ghi dữ liệu thật ra data\competition\_real (đã gitignore). Không bao giờ commit/push.
  Mã thoát: 0 = xong hoặc bỏ qua hợp lệ; 1 = lỗi; 2 = chạy xong nhưng dữ liệu giá có lỗi cần xem.
.PARAMETER CompetitionId
  Mã cuộc thi (bỏ trống nếu DB chỉ có một).
.PARAMETER Out
  Thư mục publish (mặc định data\competition\_real). Phải được gitignore hoặc nằm ngoài repo.
.PARAMETER Provider
  vnd (mặc định, nhãn Widata) hoặc csv (cần -DataDir).
.PARAMETER Force
  Bỏ qua kiểm tra giờ/ngày/ngày kết thúc.
.PARAMETER SkipSync
  Không tải giá, chỉ calculate + publish (dùng khi mất mạng/nguồn chặn).
.PARAMETER AsOf
  Ép ngày tính (YYYY-MM-DD), mặc định engine tự chọn.
.PARAMETER DbPath
  DB khác (thử nghiệm) hoặc env COMPETITION_DB.
.EXAMPLE
  .\daily_update.ps1
.EXAMPLE
  .\daily_update.ps1 -WhatIf
#>
[CmdletBinding(SupportsShouldProcess = $true)]
param(
    [string]$CompetitionId,
    [string]$Out,
    [ValidateSet('vnd', 'csv')][string]$Provider = 'vnd',
    [string]$DataDir,
    [switch]$Force,
    [switch]$SkipSync,
    [string]$AsOf,
    [string]$DbPath
)
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot '_common.ps1')

if (-not $Out) { $Out = $script:DefaultOut }
$Out = Resolve-FullPath $Out
if ($DbPath) { $DbPath = Resolve-FullPath $DbPath }
if ($DataDir) { $DataDir = Resolve-FullPath $DataDir }
$logDir = Get-LogDir $DbPath
$log = Join-Path $logDir ('daily_' + (Get-Date).ToString('yyyyMMdd') + '.log')
if ($PSCmdlet.ShouldProcess($logDir, 'Tạo thư mục log')) { New-Item -ItemType Directory -Force -Path $logDir -WhatIf:$false | Out-Null }
if (Test-Path -LiteralPath $logDir) { Write-LogLine $log '=== daily_update bắt đầu ===' } else { $log = $null }

if ($Provider -eq 'csv' -and -not $DataDir) { Stop-Script 'Provider csv cần -DataDir (thư mục chứa market.csv, benchmark.csv).' }
if ($AsOf -and $AsOf -notmatch '^\d{4}-\d{2}-\d{2}$') { Stop-Script "-AsOf cần dạng YYYY-MM-DD (nhận '$AsOf')." }
$cFlag = @()
if ($CompetitionId) { $cFlag = @('-c', $CompetitionId) }

# --- 1) Có phiên đóng chưa? (giờ Việt Nam)
$vn = Get-VnNow
Write-Host ("Giờ Việt Nam: " + $vn.ToString('yyyy-MM-dd HH:mm (dddd)')) -ForegroundColor Cyan
if (-not $Force) {
    if ($vn.DayOfWeek -in [DayOfWeek]::Saturday, [DayOfWeek]::Sunday) {
        $m = 'Hôm nay là cuối tuần, không có phiên giao dịch: bỏ qua (dùng -Force để ép chạy).'
        Write-Host $m -ForegroundColor Yellow; Write-LogLine $log $m; exit 0
    }
    if ($vn.TimeOfDay -lt [TimeSpan]::FromHours(15.75)) {
        $m = 'Chưa tới 15:45 giờ Việt Nam: phiên hôm nay chưa đóng/chưa có dữ liệu cuối ngày. Bỏ qua (dùng -Force để ép chạy).'
        Write-Host $m -ForegroundColor Yellow; Write-LogLine $log $m; exit 0
    }
}

# --- 2) Đã quá ngày kết thúc chưa?
$st = Invoke-Engine -EngineArgs (@('status') + $cFlag) -Db $DbPath -LogFile $log -Quiet
if ($st.ExitCode -ne 0) { $st.Lines | ForEach-Object { Write-Host $_ }; Stop-Script 'Không đọc được trạng thái DB. Đã chạy setup_real.ps1 chưa? Nếu DB có nhiều cuộc thi, thêm -CompetitionId.' }
$endDate = $null
foreach ($line in $st.Lines) { if ($line -match 'kết thúc (\d{4}-\d{2}-\d{2})') { $endDate = [DateTime]::ParseExact($Matches[1], 'yyyy-MM-dd', $null); break } }
if (-not $endDate) { $st.Lines | ForEach-Object { Write-Host $_ }; Stop-Script 'Chưa có cuộc thi trong DB (chạy setup_real.ps1 trước).' }
if (-not $Force -and $vn.Date -gt $endDate.Date) {
    $m = "Cuộc thi đã kết thúc ngày $($endDate.ToString('yyyy-MM-dd')): không cập nhật tới hôm nay. Chốt kết quả bằng finalize_real.ps1 (finalize gõ tay). Dùng -Force nếu thật sự cần."
    Write-Host $m -ForegroundColor Yellow; Write-LogLine $log $m; exit 0
}

# --- 3) Chặn chạy chồng (Task Scheduler + chạy tay)
$lock = Join-Path $logDir 'daily_update.lock'
if (Test-Path -LiteralPath $lock) {
    $age = (Get-Date) - (Get-Item -LiteralPath $lock).LastWriteTime
    if ($age.TotalMinutes -lt 90) { Stop-Script "Đang có một lần daily_update khác chạy (khóa $lock, $([int]$age.TotalMinutes) phút trước). Nếu chắc chắn không, xóa file khóa rồi chạy lại." }
    Write-LogLine $log 'Khóa cũ quá 90 phút: bỏ qua khóa cũ.'
}

Assert-OutNotPublic $Out

# --- 4) Các bước
$syncArgs = @('sync') + $cFlag + @('--provider', $Provider)
if ($Provider -eq 'vnd') {
    $cache = Join-Path (Split-Path -Parent (Resolve-DbPath $DbPath)) 'market_cache\vnd'
    $syncArgs += @('--cache-dir', $cache, '--cache-mode', 'write')
} else { $syncArgs += @('--data-dir', $DataDir) }
if ($AsOf) { $syncArgs += @('--as-of', $AsOf) }
$calcArgs = @('calculate') + $cFlag
if ($AsOf) { $calcArgs += @('--as-of', $AsOf) }
$pubArgs = @('publish') + $cFlag + @('--include-real', '--out', $Out)

if (-not $PSCmdlet.ShouldProcess($Out, 'sync -> calculate -> publish dữ liệu thật')) {
    Write-Host '[WhatIf] Sẽ chạy lần lượt:' -ForegroundColor Yellow
    if (-not $SkipSync) { Write-Host ('  python -m competition_engine ' + ($syncArgs -join ' ')) }
    Write-Host ('  python -m competition_engine ' + ($calcArgs -join ' '))
    Write-Host ('  python -m competition_engine ' + ($pubArgs -join ' '))
    exit 0
}

Set-Content -LiteralPath $lock -Value ((Get-Date).ToString('o')) -Encoding ASCII
$exit = 0
try {
    if (-not $SkipSync) {
        Write-Host '[1/3] Đồng bộ giá...' -ForegroundColor Cyan
        $r = Invoke-Engine -EngineArgs $syncArgs -Db $DbPath -LogFile $log
        if ($r.ExitCode -ne 0) { Write-LogLine $log 'sync THẤT BẠI'; Stop-Script 'sync thất bại (nguồn giá chặn/lỗi mạng?). Chưa tính/publish để không đăng kết quả cũ như mới. Thử lại sau hoặc dùng -SkipSync nếu chủ ý.' }
        foreach ($line in $r.Lines) { if ($line -match '(\d+) lỗi' -and [int]$Matches[1] -gt 0) { $exit = 2 } }
        if ($exit -eq 2) { Write-Host 'Cảnh báo: dữ liệu giá có LỖI. Xem tab "Dữ liệu & Chất lượng" trước khi tin kết quả.' -ForegroundColor Yellow }
    } else { Write-Host '[1/3] Bỏ qua sync (-SkipSync).' -ForegroundColor Yellow }
    Write-Host '[2/3] Tính kết quả...' -ForegroundColor Cyan
    $r = Invoke-Engine -EngineArgs $calcArgs -Db $DbPath -LogFile $log
    if ($r.ExitCode -ne 0) { Stop-Script 'calculate thất bại.' }
    Write-Host '[3/3] Xuất bản ra thư mục dữ liệu THẬT (không công khai)...' -ForegroundColor Cyan
    $r = Invoke-Engine -EngineArgs $pubArgs -Db $DbPath -LogFile $log
    if ($r.ExitCode -ne 0) { Stop-Script 'publish thất bại (xem thông báo ở trên).' }
} finally {
    Remove-Item -LiteralPath $lock -Force -ErrorAction SilentlyContinue
}
Write-LogLine $log "=== daily_update xong (exit $exit) ==="
Write-Host ''
Write-Host "Xong. Xem local: serve_local.ps1 (dữ liệu ở $Out, KHÔNG được push lên GitLab/GitHub)." -ForegroundColor Green
exit $exit
