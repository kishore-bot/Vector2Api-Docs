@echo off
setlocal
cd /d "%~dp0"
set "BUN_EXE=bun.exe"
if exist ".tools\bun.exe" set "BUN_EXE=.\.tools\bun.exe"
"%BUN_EXE%" install --frozen-lockfile || goto failed
"%BUN_EXE%" run check || goto failed
"%BUN_EXE%" test || goto failed
"%BUN_EXE%" run build || goto failed
echo The browser opens for the login at Cloudflare when it is needed.
"%BUN_EXE%" x wrangler@4 deploy || goto failed
echo Done.
pause
exit /b 0
:failed
echo Not published. The reason is above.
pause
exit /b 1
