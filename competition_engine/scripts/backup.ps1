<#
.SYNOPSIS
  Sao lưu thư mục var (DB SQLite, bản gốc file import, cache, export) có dấu thời gian.
.DESCRIPTION
  Chép competition_engine\var -> <Dest>\competition_var_YYYYMMDD_HHmmss. Làm khi không có lệnh ghi nào đang chạy
  (script từ chối nếu thấy daily_update đang giữ khóa). Backup chứa DỮ LIỆU THẬT của thành viên:
  để ngoài repo (mặc định %USERPROFILE%\Backups\competition), KHÔNG đưa lên git/đám mây công khai.
  Dùng -Zip để nén thành một file .zip.
.PARAMETER Dest
  Thư mục chứa các bản sao lưu.
.PARAMETER Source
  Thư mục nguồn (mặc định competition_engine\var).
.PARAMETER Zip
  Nén thành .zip thay vì chép thư mục.
.EXAMPLE
  .\backup.ps1 -Dest D:\Backup
.EXAMPLE
  .\backup.ps1 -WhatIf
#>
[CmdletBinding(SupportsShouldProcess = $true)]
param(
    [string]$Dest,
    [string]$Source,
    [switch]$Zip
)
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot '_common.ps1')

if (-not $Source) { $Source = $script:DefaultVar }
$Source = Resolve-FullPath $Source
if (-not $Dest) { $Dest = Join-Path $env:USERPROFILE 'Backups\competition' }
$Dest = Resolve-FullPath $Dest
if (-not (Test-Path -LiteralPath $Source -PathType Container)) { Stop-Script "Không có thư mục nguồn: $Source (chưa chạy setup_real.ps1?)" }
$srcFull = [System.IO.Path]::GetFullPath($Source).TrimEnd('\')
$dstFull = [System.IO.Path]::GetFullPath($Dest).TrimEnd('\')
if (($dstFull + '\').StartsWith($srcFull + '\', [System.StringComparison]::OrdinalIgnoreCase)) { Stop-Script 'Thư mục sao lưu không được nằm trong thư mục nguồn.' }
$repoFull = [System.IO.Path]::GetFullPath($script:RepoRoot).TrimEnd('\')
if (($dstFull + '\').StartsWith($repoFull + '\', [System.StringComparison]::OrdinalIgnoreCase)) {
    Write-Host 'Cảnh báo: thư mục sao lưu nằm trong repo; nên chọn chỗ ngoài repo (đặc biệt không phải thư mục được đồng bộ lên git).' -ForegroundColor Yellow
}
$lock = Join-Path $Source 'logs\daily_update.lock'
if (Test-Path -LiteralPath $lock) { Stop-Script 'daily_update đang chạy (có file khóa). Đợi nó xong rồi sao lưu lại để DB không bị chép giữa chừng.' }

$stamp = (Get-Date).ToString('yyyyMMdd_HHmmss')
$name = "competition_var_$stamp"
$size = (Get-ChildItem -LiteralPath $Source -Recurse -File -ErrorAction SilentlyContinue | Measure-Object -Property Length -Sum).Sum
if (-not $size) { $size = 0 }
Write-Host ("Nguồn: $Source (" + [math]::Round($size / 1MB, 2) + ' MB)')
if ($Zip) { $target = Join-Path $Dest ($name + '.zip') } else { $target = Join-Path $Dest $name }
if ($PSCmdlet.ShouldProcess($target, 'Sao lưu')) {
    New-Item -ItemType Directory -Force -Path $Dest | Out-Null
    if ($Zip) { Compress-Archive -LiteralPath $Source -DestinationPath $target -CompressionLevel Optimal }
    else { Copy-Item -LiteralPath $Source -Destination $target -Recurse }
    Write-Host "Đã sao lưu: $target" -ForegroundColor Green
    Write-Host 'Khôi phục: đóng mọi lệnh đang chạy, chép lại nội dung thư mục này vào competition_engine\var, rồi chạy: python -m competition_engine status'
} else {
    Write-Host "[WhatIf] Sẽ sao lưu $Source -> $target"
}
