<#
.SYNOPSIS
  Kiểm tra điều kiện chốt kết quả (finalize --check) và in hướng dẫn. KHÔNG finalize thật.
.DESCRIPTION
  Chạy: finalize --check. Nếu đủ điều kiện, in các lệnh admin phải TỰ GÕ (sao lưu, finalize, export, verify).
  Finalize thật là thao tác khóa snapshot official, không hoàn tác: cố ý không đặt trong script.
  Thể lệ: kỳ thi kết thúc 31/12/2026; chốt từ đầu tháng 1/2027 sau khi có giá đóng cửa 31/12/2026.
.PARAMETER CompetitionId
  Mã cuộc thi (bỏ trống nếu DB chỉ có một).
.PARAMETER DbPath
  DB khác hoặc env COMPETITION_DB.
.EXAMPLE
  .\finalize_real.ps1
#>
[CmdletBinding()]
param(
    [string]$CompetitionId,
    [string]$DbPath
)
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot '_common.ps1')
if ($DbPath) { $DbPath = Resolve-FullPath $DbPath }

$logDir = Get-LogDir $DbPath
New-Item -ItemType Directory -Force -Path $logDir | Out-Null
$log = Join-Path $logDir ('finalize_check_' + (Get-Date).ToString('yyyyMMdd') + '.log')
$c = @()
if ($CompetitionId) { $c = @('-c', $CompetitionId) }
$dbArg = ''
if ($DbPath) { $dbArg = " --db `"$DbPath`"" }
$cArg = ''
if ($CompetitionId) { $cArg = " -c $CompetitionId" }

Write-Host 'Kiểm tra điều kiện chốt kết quả (chỉ đọc, không thay đổi gì)...' -ForegroundColor Cyan
$r = Invoke-Engine -EngineArgs (@('finalize') + $c + @('--check')) -Db $DbPath -LogFile $log
Write-Host ''
if ($r.ExitCode -eq 0) {
    Write-Host 'ĐỦ điều kiện. Để chốt thật, admin TỰ GÕ lần lượt (script không làm hộ):' -ForegroundColor Green
    Write-Host "  1) competition_engine\scripts\backup.ps1                       # sao lưu trước khi khóa"
    Write-Host "  2) python -m competition_engine$dbArg finalize$cArg --reason `"Chốt kết quả cuộc thi 2026`""
    Write-Host "  3) python -m competition_engine$dbArg verify$cArg"
    Write-Host "  4) python -m competition_engine$dbArg export$cArg --format zip --out competition_engine\var\exports"
    Write-Host '  Sau finalize: sửa sai chỉ bằng lệnh correct (tạo snapshot thay thế, giữ bản cũ), không sửa được pick/luật.'
    exit 0
}
Write-Host 'CHƯA đủ điều kiện (danh sách ở trên). Cách xử lý thường gặp:' -ForegroundColor Yellow
Write-Host '  - Luật chưa duyệt / luật không phải bản hiệu lực: rules-approve (admin xác nhận thể lệ).'
Write-Host '  - as-of < ngày kết thúc: chờ có giá đóng cửa 31/12/2026, chạy daily_update.ps1 -Force rồi kiểm lại. Chốt sớm cần --allow-early kèm lý do (không khuyến nghị).'
Write-Host '  - STALE_RUN / dữ liệu mới hơn run: chạy lại daily_update.ps1 -Force.'
Write-Host '  - Pick PENDING/REVIEW_REQUIRED/STALE_PROVISIONAL: xem `inspect --pick <id>`, rồi pick-resolve hoặc pick-status (bắt buộc ghi lý do).'
Write-Host '  - Import còn PREVIEW/dòng chờ review: hoàn tất import-review/import-commit hoặc import-reject.'
Write-Host '  - Lỗi dữ liệu mức error: xem docs\RUNBOOK.md mục 4.'
exit 1
