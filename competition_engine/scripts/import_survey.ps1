<#
.SYNOPSIS
  Xem trước (import-preview) file XLSX/CSV xuất từ form khảo sát. KHÔNG ghi nhận pick.
.DESCRIPTION
  Chạy import-preview, in kết quả (dòng OK / cần review / lỗi / trùng) rồi IN RA lệnh import-commit
  để admin tự gõ sau khi đã xử lý các dòng cảnh báo (Guest, nộp nhiều lần, gần trùng...).
  Script không bao giờ commit tự động. Xem trước nhiều lần cùng file là an toàn (idempotent theo hash file).
.PARAMETER File
  Đường dẫn file .xlsx/.csv. Nên để trong competition_engine\var\input\ (đã gitignore).
.PARAMETER CompetitionId
  Mã cuộc thi (bỏ trống nếu DB chỉ có một cuộc thi).
.PARAMETER DateFormat
  dmy | mdy | ymd. Ngày dạng 01/02/2026 là mơ hồ: ở Việt Nam thường là dmy.
.PARAMETER CreateMembersByName
  Tự tạo thành viên theo tên khi chưa có ánh xạ (chỉ dùng khi tên là duy nhất; hai người trùng tên phải dùng -MapFile).
.PARAMETER MapFile
  JSON ánh xạ {"Tên trong form": "member_id"}.
.PARAMETER DbPath
  DB khác (thử nghiệm) hoặc env COMPETITION_DB.
.EXAMPLE
  .\import_survey.ps1 -File ..\var\input\form_dot1.xlsx -DateFormat dmy -CreateMembersByName
#>
[CmdletBinding()]
param(
    [Parameter(Mandatory = $true)][string]$File,
    [string]$CompetitionId,
    [ValidateSet('', 'dmy', 'mdy', 'ymd')][string]$DateFormat = '',
    [switch]$CreateMembersByName,
    [string]$MapFile,
    [string]$DbPath
)
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot '_common.ps1')
if ($DbPath) { $DbPath = Resolve-FullPath $DbPath }

$File = Resolve-FullPath $File
if ($MapFile) { $MapFile = Resolve-FullPath $MapFile }
if (-not (Test-Path -LiteralPath $File -PathType Leaf)) { Stop-Script "Không thấy file: $File" }
$ext = [System.IO.Path]::GetExtension($File).ToLowerInvariant()
if ($ext -notin '.xlsx', '.csv') { Stop-Script "Chỉ nhận file .xlsx hoặc .csv (nhận '$ext'). Với .xls: mở bằng Excel rồi Lưu thành .xlsx." }
$full = (Resolve-Path -LiteralPath $File).Path
if ($MapFile -and -not (Test-Path -LiteralPath $MapFile -PathType Leaf)) { Stop-Script "Không thấy file ánh xạ: $MapFile" }
if ($ext -eq '.xlsx') {
    $py = Get-PythonExe
    & $py -c 'import openpyxl' 2>$null
    if ($LASTEXITCODE -ne 0) { Stop-Script 'Thiếu thư viện đọc Excel. Chạy một lần: python -m pip install openpyxl' }
}

$logDir = Get-LogDir $DbPath
New-Item -ItemType Directory -Force -Path $logDir | Out-Null
$log = Join-Path $logDir ('import_' + (Get-Date).ToString('yyyyMMdd') + '.log')

$a = @('import-preview')
if ($CompetitionId) { $a += @('-c', $CompetitionId) }
$a += $full
if ($DateFormat) { $a += @('--date-format', $DateFormat) }
if ($CreateMembersByName) { $a += '--create-members-by-name' }
if ($MapFile) { $a += @('--map-file', (Resolve-Path -LiteralPath $MapFile).Path) }
$a += '--rows'

Write-Host "Xem trước file: $full" -ForegroundColor Cyan
Write-Host '(Chưa ghi nhận pick nào. Kết quả xem trước có tên thành viên: log lưu ở var\logs, thư mục này đã gitignore, không đưa lên git.)'
Write-Host ''
$r = Invoke-Engine -EngineArgs $a -Db $DbPath -LogFile $log
if ($r.ExitCode -ne 0) {
    Write-Host ''
    Stop-Script 'import-preview lỗi (xem thông báo ở trên). Lỗi thường gặp: sai header (xuất lại từ form), ngày mơ hồ (thêm -DateFormat dmy), chưa chạy setup_real.ps1.'
}

$id = $null
foreach ($line in $r.Lines) { if ($line -match '^Import (\S+) \(') { $id = $Matches[1]; break } }
if (-not $id) { Stop-Script 'Không đọc được mã import từ kết quả. Xem thông báo ở trên.' }

$reviewRows = @()
foreach ($line in $r.Lines) { if ($line -match '^\s+Dòng\s+(\d+)\s+\[NEEDS_REVIEW') { $reviewRows += [int]$Matches[1] } }
$errRows = @()
foreach ($line in $r.Lines) { if ($line -match '^\s+Dòng\s+(\d+)\s+\[ERROR') { $errRows += [int]$Matches[1] } }

$dbArg = ''
if ($DbPath) { $dbArg = " --db `"$DbPath`"" }
Write-Host ''
Write-Host '================ BƯỚC TIẾP THEO (admin tự gõ) ================' -ForegroundColor Cyan
if ($errRows.Count -gt 0) {
    Write-Host ("Có {0} dòng LỖI (dòng {1}). Sửa file nguồn/ánh xạ rồi chạy lại import_survey.ps1, hoặc import-commit --allow-partial để bỏ qua các dòng lỗi (ghi lại, không mất âm thầm)." -f $errRows.Count, ($errRows -join ', ')) -ForegroundColor Yellow
}
if ($reviewRows.Count -gt 0) {
    Write-Host ("Có {0} dòng CẦN REVIEW (dòng {1}): Guest, nộp nhiều lần, gần trùng... Với mỗi dòng, quyết định giữ hay bỏ rồi gõ:" -f $reviewRows.Count, ($reviewRows -join ', ')) -ForegroundColor Yellow
    foreach ($n in $reviewRows) {
        Write-Host "  python -m competition_engine$dbArg import-review $id --row $n --approve --reason `"Lý do giữ`""
        Write-Host "  python -m competition_engine$dbArg import-review $id --row $n --reject  --reason `"Lý do bỏ`""
    }
}
$warnLine = $null
foreach ($line in $r.Lines) { if ($line -match '^\s+Cảnh báo \(số dòng\):\s*(.+)$') { $warnLine = $Matches[1] } }
if ($warnLine) {
    Write-Host "Cảnh báo cần admin xem (không chặn import): $warnLine" -ForegroundColor Yellow
    if ($warnLine -match 'GUEST_MEMBER') { Write-Host '  - GUEST_MEMBER (Guest user ...): tên khách vãng lai, mỗi tên là một thành viên riêng. Biết là ai thì ghi vào file ánh xạ -MapFile {"Guest user 1234": "member_id"} rồi xem trước lại.' }
    if ($warnLine -match 'MULTIPLE_SUBMISSIONS') { Write-Host ('  - MULTIPLE_SUBMISSIONS (nộp nhiều lần): hệ thống GIỮ mọi pick. Theo thể lệ, pick nào bị loại thì sau commit gõ: python -m competition_engine' + $dbArg + ' pick-status <pick_id> --status WITHDRAWN --reason "..." (xem pick_id bằng inspect).') }
    if ($warnLine -match 'EXCHANGE_UNRESOLVED') { Write-Host '  - EXCHANGE_UNRESOLVED: bình thường với form khảo sát (không có cột sàn); sàn được điền khi sync giá.' }
}
$flags = ''
if ($errRows.Count -gt 0) { $flags = ' --allow-partial' }
$map = ''
if ($DateFormat) { $map += " --date-format $DateFormat" }
if ($CreateMembersByName) { $map += ' --create-members-by-name' }
if ($MapFile) { $map += " --map-file `"$((Resolve-Path -LiteralPath $MapFile).Path)`"" }
Write-Host 'Khi đã ổn, ghi nhận pick bằng lệnh sau (script KHÔNG tự chạy):' -ForegroundColor Green
Write-Host "  python -m competition_engine$dbArg import-commit $id$flags$map"
Write-Host "Bỏ import này (chưa commit):  python -m competition_engine$dbArg import-reject $id --reason `"...`""
