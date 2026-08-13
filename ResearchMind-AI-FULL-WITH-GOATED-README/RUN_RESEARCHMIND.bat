@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title ResearchMind AI

echo ========================================
echo       ResearchMind AI
echo ========================================
echo.

if not exist "node_modules" (
  echo Dependencies are not installed.
  echo Running setup.bat first...
  call setup.bat
  if errorlevel 1 exit /b 1
)

if not exist ".env" (
  copy /Y ".env.example" ".env" >nul
)

echo Starting ResearchMind AI...
echo Browser: http://localhost:3000
echo.
start "ResearchMind AI - Browser" cmd /c "timeout /t 4 /nobreak >nul & start http://localhost:3000"
call npm run dev
pause
