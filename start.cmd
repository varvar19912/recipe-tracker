@echo off
setlocal
chcp 65001 >nul
cd /d "%~dp0"

where npm.cmd >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Install it from https://nodejs.org and try again.
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo Installing dependencies...
  call npm.cmd install
  if errorlevel 1 goto :error
)

echo.
echo Starting the app: http://localhost:3000
echo All data is stored locally in the browser.
echo Press Ctrl+C to stop.
echo.
call npm.cmd run dev
goto :eof

:error
echo.
echo Something went wrong. See the messages above.
pause
