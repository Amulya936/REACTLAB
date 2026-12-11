@echo off
setlocal
cd /d "%~dp0"
title MedStock - Medicine Expiry and Stock Alert Management

echo =====================================================
echo   MEDSTOCK - MEDICINE INVENTORY MANAGEMENT SYSTEM
echo =====================================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js was not found. Install Node.js 18 or later, then reopen this file.
  pause
  exit /b 1
)

if not exist .env (
  echo Creating your local environment file from .env.example...
  copy .env.example .env >nul
  echo .env created. The default connection is local MongoDB.
)

if not exist node_modules (
  echo Installing required packages. Please wait; this happens only once.
  call npm install
  if errorlevel 1 goto failed
)

echo.
echo Starting MedStock...
echo Keep this window open while using the website.
echo Open http://localhost:5000 in Chrome.
echo.
call npm run dev
if errorlevel 1 goto failed
exit /b 0

:failed
echo.
echo MedStock could not start. Check that MongoDB is installed and running,
echo and read the README.md troubleshooting section.
pause
exit /b 1
