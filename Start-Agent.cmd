@echo off
setlocal
cd /d "%~dp0"
if not exist "agent\.env" copy "agent\.env.example" "agent\.env" >nul
findstr /r /c:"^NVIDIA_API_KEY=..*" "agent\.env" >nul
if errorlevel 1 (
  echo Put your NVIDIA key after NVIDIA_API_KEY= in the window that opens, save it, then start this file again.
  notepad "agent\.env"
  exit /b 1
)
set "HOST=127.0.0.1"
set "PORT=4177"
set "AI_PROVIDER=compatible"
set "AI_MODEL=LangGraph agent"
set "AI_ENDPOINT=http://127.0.0.1:4180/v1/chat/completions"
set "AI_API_KEY="
set "BUN_EXE=bun.exe"
if exist ".tools\bun.exe" set "BUN_EXE=.\.tools\bun.exe"
start "Vecto agent" wsl.exe bash agent/run.sh window
echo Open http://127.0.0.1:%PORT%/ when the other window says that Vecto answers. Close both windows to stop.
"%BUN_EXE%" src/app/serve.ts
if errorlevel 1 pause
endlocal
