# Hàm dùng chung cho các script vận hành cuộc thi THẬT. Dot-source: . "$PSScriptRoot\_common.ps1"
# Không chứa dữ liệu thành viên. Chạy được trên Windows PowerShell 5.1 và PowerShell 7.

$script:ScriptsDir = $PSScriptRoot
$script:EngineDir  = Split-Path -Parent $PSScriptRoot             # ...\competition_engine
$script:RepoRoot   = Split-Path -Parent $script:EngineDir         # gốc repo/worktree
$script:DefaultVar = Join-Path $script:EngineDir 'var'
$script:DefaultOut = Join-Path $script:RepoRoot 'data\competition\_real'

try {
    [Console]::OutputEncoding = [System.Text.Encoding]::UTF8
    $OutputEncoding = [System.Text.Encoding]::UTF8
} catch { }
$env:PYTHONIOENCODING = 'utf-8'
$env:PYTHONUTF8 = '1'

# Đường dẫn tương đối -> tuyệt đối theo thư mục PowerShell đang đứng (không phụ thuộc cwd của tiến trình).
function Resolve-FullPath([string]$Path) {
    if (-not $Path) { return $Path }
    return $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($Path)
}

function Stop-Script([string]$Message, [int]$Code = 1) {
    Write-Host ("LỖI: " + $Message) -ForegroundColor Red
    exit $Code
}

function Get-PythonExe {
    foreach ($name in 'python', 'py') {
        $cmd = Get-Command $name -ErrorAction SilentlyContinue
        if ($cmd) { return $cmd.Source }
    }
    Stop-Script 'Không tìm thấy Python. Cài Python 3.12 trở lên (https://www.python.org/downloads/) rồi mở lại PowerShell.'
}

function Resolve-DbPath([string]$Db) {
    if ($Db) { return $Db }
    if ($env:COMPETITION_DB) { return $env:COMPETITION_DB }
    return (Join-Path $script:DefaultVar 'competition.db')
}

# Thư mục log nằm cạnh file DB (mặc định competition_engine\var\logs).
function Get-LogDir([string]$Db) {
    $dbPath = Resolve-DbPath $Db
    $parent = Split-Path -Parent $dbPath
    if (-not $parent) { $parent = '.' }
    return (Join-Path $parent 'logs')
}

function Write-LogLine([string]$LogFile, [string]$Text) {
    if (-not $LogFile) { return }
    $stamp = (Get-Date).ToString('yyyy-MM-dd HH:mm:ss')
    Add-Content -LiteralPath $LogFile -Value ("[$stamp] " + $Text) -Encoding UTF8 -WhatIf:$false
}

# Chạy: python -m competition_engine [--db <db>] <lệnh...>. Trả về @{ ExitCode; Lines }.
# Luôn chạy từ gốc repo (đường dẫn tương đối như data\competition\_real đúng chỗ).
function Invoke-Engine {
    param(
        [string[]]$EngineArgs,
        [string]$Db,
        [string]$LogFile,
        [switch]$Quiet
    )
    $py = Get-PythonExe
    $full = @('-m', 'competition_engine')
    if ($Db) { $full += @('--db', $Db) }
    $full += $EngineArgs
    Write-LogLine $LogFile ('> python ' + ($full -join ' '))
    $lines = New-Object System.Collections.Generic.List[string]
    $old = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'      # stderr của lệnh native không được làm script dừng (PS 5.1)
    Push-Location $script:RepoRoot
    try {
        & $py @full 2>&1 | ForEach-Object {
            $t = $_.ToString()
            $lines.Add($t)
            if (-not $Quiet) { Write-Host $t }
            Write-LogLine $LogFile ('  ' + $t)
        }
        $code = $LASTEXITCODE
    } finally {
        Pop-Location
        $ErrorActionPreference = $old
    }
    Write-LogLine $LogFile ("  (exit $code)")
    return @{ ExitCode = $code; Lines = $lines.ToArray() }
}

# Cảnh báo/dừng nếu thư mục xuất nằm trong repo mà git KHÔNG bỏ qua (nguy cơ commit dữ liệu thật).
function Assert-OutNotPublic([string]$OutDir) {
    $full = [System.IO.Path]::GetFullPath((Resolve-FullPath $OutDir))
    $repo = [System.IO.Path]::GetFullPath($script:RepoRoot).TrimEnd('\') + '\'
    if (-not ($full.TrimEnd('\') + '\').StartsWith($repo, [System.StringComparison]::OrdinalIgnoreCase)) { return }   # ngoài repo: an toàn với git
    $demoDir = [System.IO.Path]::GetFullPath((Join-Path $script:RepoRoot 'data\competition')).TrimEnd('\')
    if ($full.TrimEnd('\') -ieq $demoDir) {
        Stop-Script ("Thư mục xuất trùng thư mục DEMO công khai ($demoDir). Dữ liệu thật chỉ được xuất ra data\competition\_real.")
    }
    $git = Get-Command git -ErrorAction SilentlyContinue
    if (-not $git) { Write-Host 'Cảnh báo: không có git để kiểm tra .gitignore cho thư mục xuất.' -ForegroundColor Yellow; return }
    Push-Location $script:RepoRoot
    try {
        $probe = Join-Path $full 'index.json'
        & $git.Source check-ignore -q -- $probe 2>$null
        if ($LASTEXITCODE -ne 0) {
            Stop-Script ("Thư mục xuất '$full' KHÔNG nằm trong .gitignore: dữ liệu thật có nguy cơ bị commit/đưa lên site công khai. Dùng data\competition\_real hoặc thư mục ngoài repo.")
        }
    } finally { Pop-Location }
}

# Giờ Việt Nam (UTC+7) không phụ thuộc múi giờ của Windows.
function Get-VnNow { return [DateTime]::UtcNow.AddHours(7) }
