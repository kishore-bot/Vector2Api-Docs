@echo off
setlocal
cd /d "%~dp0"
set "HOST=127.0.0.1"
set "PORT=4175"
set "BUN_EXE=bun.exe"
if exist ".tools\bun.exe" set "BUN_EXE=.\.tools\bun.exe"
curl.exe --noproxy "*" -fsS --max-time 2 http://127.0.0.1:4175/api/status 2>nul | findstr /c:"ready" >nul
if not errorlevel 1 (
  echo Already running at http://127.0.0.1:4175/
  exit /b 0
)
echo Keep this window open while reading the docs. Press Ctrl+C to stop.
"%BUN_EXE%" src/app/serve.ts
if errorlevel 1 pause
endlocal
