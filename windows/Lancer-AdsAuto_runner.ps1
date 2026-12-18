# AdsAuto_runner - lanceur Windows PowerShell (VTLO)
$app = Join-Path $PSScriptRoot 'app\index.html'
if (-not (Test-Path $app)) { $app = Join-Path $PSScriptRoot '..\dist\AdsAuto_runner.html' }
if (-not (Test-Path $app)) { Write-Host "Application introuvable. Lancez d'abord : npm run build"; exit 1 }
$url = ([System.Uri](Resolve-Path $app).Path).AbsoluteUri
$chemins = @("$env:ProgramFiles (x86)\Microsoft\Edge\Application\msedge.exe", "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe", "$env:ProgramFiles\Google\Chrome\Application\chrome.exe", "$env:ProgramFiles (x86)\Google\Chrome\Application\chrome.exe", "$env:LocalAppData\Google\Chrome\Application\chrome.exe")
$nav = $chemins | Where-Object { Test-Path $_ } | Select-Object -First 1
if ($nav) { Start-Process $nav -ArgumentList "--app=$url", "--user-data-dir=$env:LocalAppData\AdsAuto_runner\profil", "--window-size=1360,880" } else { Start-Process (Resolve-Path $app).Path }
