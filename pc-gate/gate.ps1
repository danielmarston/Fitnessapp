# Test prep game gate: closes Steam and World of Warcraft until today's workout code is entered.
# The code comes from the Test prep app once the day's workout is done.
Add-Type -AssemblyName System.Windows.Forms, Microsoft.VisualBasic

$dir    = Join-Path $env:APPDATA 'TestPrepGate'
$config = Get-Content (Join-Path $dir 'config.json') -Raw | ConvertFrom-Json
$state  = Join-Path $dir 'unlocked.txt'
$games  = $config.games   # process names, without .exe

function Get-Code([string]$date) {
    $hex = $config.key
    $key = [byte[]]::new($hex.Length / 2)
    for ($i = 0; $i -lt $key.Length; $i++) { $key[$i] = [Convert]::ToByte($hex.Substring($i * 2, 2), 16) }
    $h   = [System.Security.Cryptography.HMACSHA256]::new($key)
    $sig = $h.ComputeHash([Text.Encoding]::UTF8.GetBytes($date))
    $n   = [uint64]$sig[0] * 16777216 + [uint64]$sig[1] * 65536 + [uint64]$sig[2] * 256 + [uint64]$sig[3]
    return ($n % 1000000).ToString('000000')
}

function Test-Unlocked {
    $today = (Get-Date).ToString('yyyy-MM-dd')
    (Test-Path $state) -and ((Get-Content $state -Raw).Trim() -eq $today)
}

while ($true) {
    if (-not (Test-Unlocked)) {
        $running = Get-Process -Name $games -ErrorAction SilentlyContinue
        if ($running) {
            $running | Stop-Process -Force -ErrorAction SilentlyContinue
            $today = (Get-Date).ToString('yyyy-MM-dd')
            $entry = [Microsoft.VisualBasic.Interaction]::InputBox(
                "Workout first.`n`nOpen Test prep on your phone, finish today's workout, then type the 6-digit code here.",
                'Games locked', '')
            $entry = ($entry -replace '\s', '')
            if ($entry -and $entry -eq (Get-Code $today)) {
                Set-Content -Path $state -Value $today
                [System.Windows.Forms.MessageBox]::Show('Unlocked for today. Start your game again.', 'Test prep') | Out-Null
            } elseif ($entry) {
                [System.Windows.Forms.MessageBox]::Show("That code isn't today's. Check the app.", 'Test prep') | Out-Null
            }
        }
    }
    Start-Sleep -Seconds 3
}
