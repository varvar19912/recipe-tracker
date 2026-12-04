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

if not exist ".env" (
  echo File .env is missing.
  echo Copy .env.example to .env and set AUTH_SECRET, then run this file again.
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo Installing dependencies...
  call npm.cmd install
  if errorlevel 1 goto :error
)

if not exist "prisma\dev.db" (
  echo Preparing database...
  call npx.cmd prisma db push
  if errorlevel 1 goto :error
  call npx.cmd prisma db seed
  if errorlevel 1 goto :error
)

echo.
echo Starting the app: http://localhost:3000
echo Demo login: demo@recipe.local / demo1234
echo Press Ctrl+C to stop.
echo.
call npm.cmd run dev
goto :eof

:error
echo.
echo Something went wrong. See the messages above.
pause
