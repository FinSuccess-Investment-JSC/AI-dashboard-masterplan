<#
.SYNOPSIS
  Mở web server cục bộ (chỉ máy này) để xem trang cuộc thi bằng dữ liệu THẬT trong data\competition\_real.
.DESCRIPTION
  Chạy python -m http.server ở GỐC repo, gắn vào 127.0.0.1 (không cho máy khác trong mạng truy cập).
  Tắt bằng Ctrl+C. Dữ liệu thật chỉ nằm trên máy bạn.
.PARAMETER Port
  Cổng (mặc định 8000).
.PARAMETER Base
  Thư mục con dưới data\competition (mặc định _real; dùng 'demo' không cần vì demo mở không kèm ?base).
.PARAMETER NoOpen
  Không tự mở trình duyệt.
.EXAMPLE
  .\serve_local.ps1
#>
[CmdletBinding()]
param(
    [int]$Port = 8000,
    [ValidatePattern('^[A-Za-z0-9_-]+$')][string]$Base = '_real',
    [switch]$NoOpen
)
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot '_common.ps1')

$dataDir = Join-Path $script:RepoRoot ("data\competition\" + $Base)
if (-not (Test-Path -LiteralPath (Join-Path $dataDir 'index.json'))) {
    Write-Host ("CHÚ Ý: chưa có $dataDir\index.json. Chạy daily_update.ps1 -Force (hoặc publish) trước, nếu không trang sẽ báo 'Chưa có dữ liệu'.") -ForegroundColor Yellow
}
$py = Get-PythonExe
$url = "http://localhost:$Port/Cuoc-thi-chon-co-phieu/index.html?base=$Base"
Write-Host ''
Write-Host 'Mở link này trong trình duyệt:' -ForegroundColor Cyan
Write-Host "  $url" -ForegroundColor Green
Write-Host 'Máy chủ chỉ phục vụ trên máy này (127.0.0.1). Nhấn Ctrl+C để tắt.'
Write-Host ''
if (-not $NoOpen) { try { Start-Process $url } catch { } }
Push-Location $script:RepoRoot
try { & $py -m http.server $Port --bind 127.0.0.1 } finally { Pop-Location }
