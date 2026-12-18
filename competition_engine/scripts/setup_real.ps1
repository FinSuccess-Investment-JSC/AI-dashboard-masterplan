<#
.SYNOPSIS
  Dựng cuộc thi THẬT lần đầu: tạo DB, tạo cuộc thi từ thể lệ nháp, tạo rule version NHÁP.
.DESCRIPTION
  Đọc competition_engine\sample\rules_2026_draft.json (không chứa dữ liệu thành viên) rồi chạy:
  init-db -> create-competition -> rules-draft. Script KHÔNG tự duyệt luật (rules-approve):
  admin phải xem lại rồi tự gõ lệnh duyệt (script in sẵn lệnh).
  Chạy lại nhiều lần an toàn (cùng thông tin thì không tạo trùng).
  DB mặc định: competition_engine\var\competition.db (đã gitignore).
.PARAMETER RulesFile
  JSON thể lệ (mặc định sample\rules_2026_draft.json).
.PARAMETER CompetitionId
  Mã cuộc thi (mặc định cuoc-thi-chon-co-phieu-2026).
.PARAMETER Name
  Ghi đè tên cuộc thi (mặc định lấy từ JSON, hiện có chữ "(nháp)").
.PARAMETER StartDate
  Ghi đè ngày bắt đầu (YYYY-MM-DD) nếu JSON để trống.
.PARAMETER SubmissionDeadline
  Ghi đè hạn nộp (YYYY-MM-DD) nếu JSON để trống.
.PARAMETER DbPath
  Đường dẫn DB khác (dùng cho thử nghiệm); hoặc đặt biến môi trường COMPETITION_DB.
.EXAMPLE
  powershell -ExecutionPolicy Bypass -File competition_engine\scripts\setup_real.ps1
.EXAMPLE
  .\setup_real.ps1 -WhatIf        # chỉ in việc sẽ làm
#>
[CmdletBinding(SupportsShouldProcess = $true)]
param(
    [string]$RulesFile,
    [string]$CompetitionId = 'cuoc-thi-chon-co-phieu-2026',
    [string]$Name,
    [string]$StartDate,
    [string]$SubmissionDeadline,
    [string]$DbPath
)
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot '_common.ps1')

if (-not $RulesFile) { $RulesFile = Join-Path $script:EngineDir 'sample\rules_2026_draft.json' }
$RulesFile = Resolve-FullPath $RulesFile
if ($DbPath) { $DbPath = Resolve-FullPath $DbPath }
if (-not (Test-Path -LiteralPath $RulesFile)) { Stop-Script "Không thấy file thể lệ: $RulesFile" }
$dbFile = Resolve-DbPath $DbPath
$logDir = Get-LogDir $DbPath
$py = Get-PythonExe
Write-Host "Cuộc thi THẬT - dựng lần đầu" -ForegroundColor Cyan
Write-Host "  DB:      $dbFile"
Write-Host "  Thể lệ:  $RulesFile"
Write-Host "  Mã:      $CompetitionId"

# Dữ liệu thật không được nằm ngoài vùng gitignore: kiểm DB nếu nằm trong repo.
$dbFull = [System.IO.Path]::GetFullPath($dbFile)
if ($dbFull.StartsWith([System.IO.Path]::GetFullPath($script:RepoRoot), [System.StringComparison]::OrdinalIgnoreCase)) {
    $git = Get-Command git -ErrorAction SilentlyContinue
    if ($git) {
        Push-Location $script:RepoRoot
        try {
            & $git.Source check-ignore -q -- $dbFull 2>$null
            if ($LASTEXITCODE -ne 0) { Stop-Script "File DB '$dbFull' nằm trong repo nhưng KHÔNG được .gitignore bỏ qua. Dùng competition_engine\var\ hoặc đường dẫn ngoài repo." }
        } finally { Pop-Location }
    }
}

# Đọc JSON thể lệ (helper chỉ dùng nháy đơn: PowerShell 5.1 làm hỏng nháy kép khi truyền cho python -c) -> thông tin cuộc thi + danh sách --set cho rules-draft (chỉ khóa luật hợp lệ).
$helper = @'
import json, sys
from competition_engine import competition
spec = json.load(open(sys.argv[1], encoding='utf-8'))
skip = {'start_date', 'submission_deadline', 'end_date', 'competition_year'}
sets = []
for k, v in spec.items():
    if k not in competition.RULE_FIELDS or k in skip:
        continue
    if isinstance(v, bool):
        v = 'true' if v else 'false'
    elif v is None:
        if k != 'min_picks_per_member':
            continue
        v = 'none'
    elif isinstance(v, list):
        v = ','.join(str(x) for x in v)
    sets.append(f'{k}={v}')
meta = {'name': spec.get('competition_name'), 'year': spec.get('competition_year'), 'end_date': spec.get('end_date'),
        'start_date': spec.get('start_date'), 'deadline': spec.get('submission_deadline'),
        'benchmark': spec.get('benchmark_id', 'VNINDEX'), 'timezone': spec.get('timezone', 'Asia/Ho_Chi_Minh'),
        'demo': bool(spec.get('demo'))}
print(json.dumps({'meta': meta, 'sets': sets}, ensure_ascii=False))
'@
Push-Location $script:RepoRoot
try { $raw = & $py -c $helper $RulesFile } finally { Pop-Location }
if ($LASTEXITCODE -ne 0 -or -not $raw) { Stop-Script 'Không đọc được file thể lệ (JSON hỏng?).' }
$spec = ($raw | Out-String) | ConvertFrom-Json
$meta = $spec.meta
if ($meta.demo) { Stop-Script 'File thể lệ có "demo": true. Đây là script cho cuộc thi THẬT: dùng file thể lệ thật (demo:false).' }
if (-not $Name) { $Name = $meta.name }
if (-not $StartDate) { $StartDate = $meta.start_date }
if (-not $SubmissionDeadline) { $SubmissionDeadline = $meta.deadline }
if (-not $Name -or -not $meta.year -or -not $meta.end_date) { Stop-Script 'Thể lệ thiếu competition_name / competition_year / end_date.' }

$createArgs = @('create-competition', '--name', $Name, '--year', "$($meta.year)", '--end-date', $meta.end_date,
                '--benchmark', $meta.benchmark, '--timezone', $meta.timezone, '--id', $CompetitionId)
if ($StartDate) { $createArgs += @('--start-date', $StartDate) }
if ($SubmissionDeadline) { $createArgs += @('--deadline', $SubmissionDeadline) }
$draftArgs = @('rules-draft', '-c', $CompetitionId)
foreach ($s in $spec.sets) { $draftArgs += @('--set', $s) }

if ($PSCmdlet.ShouldProcess($dbFile, 'Tạo DB, cuộc thi và rule version NHÁP')) {
    New-Item -ItemType Directory -Force -Path $logDir | Out-Null
    $log = Join-Path $logDir ('setup_' + (Get-Date).ToString('yyyyMMdd') + '.log')
    $r = Invoke-Engine -EngineArgs @('init-db') -Db $DbPath -LogFile $log
    if ($r.ExitCode -ne 0) { Stop-Script 'init-db thất bại (xem thông báo ở trên).' }
    $r = Invoke-Engine -EngineArgs $createArgs -Db $DbPath -LogFile $log
    if ($r.ExitCode -ne 0) { Stop-Script 'create-competition thất bại. Nếu cuộc thi đã có với thông tin khác, dùng -CompetitionId mới hoặc kiểm tra tham số.' }
    $r = Invoke-Engine -EngineArgs $draftArgs -Db $DbPath -LogFile $log
    if ($r.ExitCode -ne 0) { Stop-Script 'rules-draft thất bại.' }
    $v = 1
    foreach ($line in $r.Lines) { if ($line -match 'Rule version v(\d+)') { $v = [int]$Matches[1] } }
} else {
    Write-Host '[WhatIf] Sẽ chạy:' -ForegroundColor Yellow
    Write-Host ('  python -m competition_engine init-db')
    Write-Host ('  python -m competition_engine ' + (($createArgs | ForEach-Object { if ($_ -match '\s') { '"' + $_ + '"' } else { $_ } }) -join ' '))
    Write-Host ('  python -m competition_engine ' + ($draftArgs -join ' '))
    $v = 1
}

if (-not $PSCmdlet.ShouldProcess($dbFile, 'Hiển thị hướng dẫn bước tiếp')) { exit 0 }
Write-Host ''
Write-Host 'XONG bước dựng. Luật đang ở trạng thái NHÁP, CHƯA duyệt.' -ForegroundColor Green
if (-not $StartDate -or -not $SubmissionDeadline) {
    Write-Host 'Còn để trống (cần chốt rồi chạy lại setup_real.ps1 với -StartDate / -SubmissionDeadline hoặc sửa JSON):' -ForegroundColor Yellow
    if (-not $StartDate) { Write-Host '  - ngày bắt đầu (start_date)' }
    if (-not $SubmissionDeadline) { Write-Host '  - hạn nộp bài (submission_deadline)' }
    Write-Host '  Để trống vẫn chạy được. NHƯNG nếu sau này điền ngày, create-competition sẽ báo "đã tồn tại với thông tin khác" (công cụ chưa có lệnh sửa ngày): cần chốt ngày TRƯỚC khi nhập pick thật, hoặc tạo lại DB mới.'
}
Write-Host ''
Write-Host 'VIỆC CỦA ADMIN (không tự động): đọc lại thể lệ nháp (docs\RULEBOOK.md), rồi TỰ GÕ lệnh duyệt:' -ForegroundColor Cyan
$dbArg = ''
if ($DbPath) { $dbArg = " --db `"$DbPath`"" }
Write-Host "  python -m competition_engine$dbArg rules-approve -c $CompetitionId --version $v --by `"Tên admin`" --reason `"Theo thể lệ ngày ...`""
Write-Host 'Bước tiếp theo: import_survey.ps1 -File <file xlsx/csv xuất từ form>'
