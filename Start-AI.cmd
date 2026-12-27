@echo off
setlocal
cd /d "%~dp0"
set "HOST=127.0.0.1"
set "PORT=4175"
set "BUN_EXE=bun.exe"
if exist ".tools\bun.exe" set "BUN_EXE=.\.tools\bun.exe"
curl.exe --noproxy "*" -fsS --max-time 2 http://127.0.0.1:4175/api/status >nul 2>nul
if not errorlevel 1 set "PORT=4176"
echo 1. Gemini
echo 2. OpenAI-compatible API including local models
choice /C 12 /N /M "Select a provider: "
if errorlevel 2 goto compatible
set "AI_PROVIDER=gemini"
call Start-Gemini.cmd
exit /b
:compatible
set "AI_PROVIDER=compatible"
set "AI_API_KEY="
echo Open http://127.0.0.1:%PORT%/ after startup. Press Ctrl+C to stop.
powershell.exe -NoProfile -Command "$ErrorActionPreference='Stop'; $env:AI_ENDPOINT=Read-Host 'Full Chat Completions URL'; $env:AI_MODEL=Read-Host 'Model ID'; $secret=Read-Host 'API key (hidden, leave blank for keyless servers)' -AsSecureString; $env:AI_API_KEY=[System.Net.NetworkCredential]::new('', $secret).Password; & $env:BUN_EXE src/app/serve.ts"
if errorlevel 1 pause
endlocal
