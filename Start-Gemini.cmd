@echo off
setlocal
cd /d "%~dp0"
set "HOST=127.0.0.1"
set "PORT=4175"
set "BUN_EXE=bun.exe"
if exist ".tools\bun.exe" set "BUN_EXE=.\.tools\bun.exe"
curl.exe --noproxy "*" -fsS --max-time 2 http://127.0.0.1:4175/api/status >nul 2>nul
if not errorlevel 1 set "PORT=4176"
echo Open http://127.0.0.1:%PORT%/ after startup. Press Ctrl+C to stop.
powershell.exe -NoProfile -Command "$ErrorActionPreference='Stop'; if (!$env:GEMINI_API_KEY) { $key=Read-Host 'Gemini API key (hidden, this session only)' -AsSecureString; $env:GEMINI_API_KEY=[System.Net.NetworkCredential]::new('', $key).Password }; if (!$env:GEMINI_API_KEY) { Write-Host 'Starting in docs-only mode.' }; & $env:BUN_EXE src/app/serve.ts"
if errorlevel 1 pause
endlocal

