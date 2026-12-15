# Installs the Test prep game gate for this Windows user. No admin needed.
# Run:  right-click install.ps1 > Run with PowerShell
Add-Type -AssemblyName Microsoft.VisualBasic
$dir = Join-Path $env:APPDATA 'TestPrepGate'
New-Item -ItemType Directory -Force -Path $dir | Out-Null

$key = [Microsoft.VisualBasic.Interaction]::InputBox(
    'Paste the pairing key from Test prep > Settings > PC game lock:', 'Test prep game gate', '')
$key = ($key -replace '\s', '').ToLower()
if ($key -notmatch '^[0-9a-f]{32}$') { Write-Host 'That is not a valid key. Nothing installed.'; Read-Host 'Press Enter'; exit 1 }

$config = @{ key = $key; games = @('steam', 'Wow', 'WowClassic', 'WowClassicT', 'WowT', 'WowB') }
$config | ConvertTo-Json | Set-Content (Join-Path $dir 'config.json')
Copy-Item (Join-Path $PSScriptRoot 'gate.ps1') (Join-Path $dir 'gate.ps1') -Force

# Start at every sign-in, hidden
$startup = [Environment]::GetFolderPath('Startup')
$shell = New-Object -ComObject WScript.Shell
$lnk = $shell.CreateShortcut((Join-Path $startup 'Test prep game gate.lnk'))
$lnk.TargetPath = "$env:WINDIR\System32\WindowsPowerShell\v1.0\powershell.exe"
$lnk.Arguments = "-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File `"$dir\gate.ps1`""
$lnk.WindowStyle = 7
$lnk.Save()

# Start it now too
Get-CimInstance Win32_Process -Filter "Name='powershell.exe'" | Where-Object { $_.CommandLine -like '*TestPrepGate*gate.ps1*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }
Start-Process "$env:WINDIR\System32\WindowsPowerShell\v1.0\powershell.exe" -ArgumentList "-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File `"$dir\gate.ps1`"" -WindowStyle Hidden
Write-Host 'Installed. Steam and WoW now need the daily code.'
Read-Host 'Press Enter to close'
