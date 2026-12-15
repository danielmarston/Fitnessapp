# Removes the Test prep game gate.
$dir = Join-Path $env:APPDATA 'TestPrepGate'
Get-CimInstance Win32_Process -Filter "Name='powershell.exe'" | Where-Object { $_.CommandLine -like '*TestPrepGate*gate.ps1*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }
Remove-Item (Join-Path ([Environment]::GetFolderPath('Startup')) 'Test prep game gate.lnk') -ErrorAction SilentlyContinue
Remove-Item $dir -Recurse -Force -ErrorAction SilentlyContinue
Write-Host 'Removed.'
Read-Host 'Press Enter to close'
