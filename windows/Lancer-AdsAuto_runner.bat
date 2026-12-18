@echo off
rem AdsAuto_runner - lanceur Windows (VTLO). Ouvre l'application hors ligne dans une fenetre dediee.
setlocal
set "APP=%~dp0app\index.html"
if not exist "%APP%" set "APP=%~dp0..\dist\AdsAuto_runner.html"
if not exist "%APP%" (echo Application introuvable. Lancez d'abord : npm run build & pause & exit /b 1)
set "URL=file:///%APP:\=/%"
for %%B in ("%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" "%ProgramFiles%\Google\Chrome\Application\chrome.exe" "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" "%LocalAppData%\Google\Chrome\Application\chrome.exe") do (
  if exist %%B (
    start "" %%B --app="%URL%" --user-data-dir="%LocalAppData%\AdsAuto_runner\profil" --window-size=1360,880
    exit /b 0
  )
)
start "" "%APP%"
