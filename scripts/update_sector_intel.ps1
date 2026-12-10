# Cập nhật Sector Intelligence trên Windows (máy ở VN). Không git.
# Dùng: powershell -File scripts\update_sector_intel.ps1 [--no-fetch] [--skip-tests]
Set-Location (Join-Path $PSScriptRoot '..')
$py = if ($env:DASHBOARD_PYTHON) { $env:DASHBOARD_PYTHON } else { 'python' }
& $py -X utf8 scripts/update_sector_intel.py @args
exit $LASTEXITCODE
