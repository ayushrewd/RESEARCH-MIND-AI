@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title ResearchMind AI - Setup

echo ========================================
echo       ResearchMind AI - Setup
echo ========================================
echo.

where npm >nul 2>nul
if errorlevel 1 (
  echo ERROR: Node.js/npm was not found.
  echo Install Node.js LTS, then run setup.bat again.
  pause
  exit /b 1
)

set "PYTHON="
for /f "delims=" %%P in ('py -3.10 -c "import sys; print(sys.executable)" 2^>nul') do set "PYTHON=%%P"
if not defined PYTHON if exist "%LocalAppData%\Programs\Python\Python310\python.exe" set "PYTHON=%LocalAppData%\Programs\Python\Python310\python.exe"
if not defined PYTHON if exist "%LocalAppData%\Programs\Python\Python311\python.exe" set "PYTHON=%LocalAppData%\Programs\Python\Python311\python.exe"
if not defined PYTHON if exist "%LocalAppData%\Programs\Python\Python312\python.exe" set "PYTHON=%LocalAppData%\Programs\Python\Python312\python.exe"
if not defined PYTHON if exist "%LocalAppData%\Programs\Python\Python313\python.exe" set "PYTHON=%LocalAppData%\Programs\Python\Python313\python.exe"

if not defined PYTHON (
  echo ERROR: Python 3.10+ was not found.
  echo Install Python 3.10 or newer, then run setup.bat again.
  pause
  exit /b 1
)

echo Python: %PYTHON%
echo.

echo [1/4] Installing Node dependencies...
call npm install
if errorlevel 1 goto :fail

echo.
echo [2/4] Installing Python dependencies...
"%PYTHON%" -m pip install -r requirements.txt
if errorlevel 1 goto :fail

echo.
echo [3/4] Verifying Python + FastAPI...
"%PYTHON%" -m uvicorn --version
if errorlevel 1 goto :fail

if not exist ".env" (
  copy /Y ".env.example" ".env" >nul
  echo Created .env from .env.example.
)

echo.
echo [4/4] Gemini API configuration
set "CURRENT_KEY="
for /f "tokens=1,* delims==" %%A in ('findstr /B "GEMINI_API_KEY=" .env') do set "CURRENT_KEY=%%B"
set "CURRENT_KEY=%CURRENT_KEY:"=%"
if defined CURRENT_KEY echo GEMINI_API_KEY is already configured. Keeping the existing value. & goto :done
goto :askkey

:askkey
echo Your RAG upload/search can run locally, but AI answer generation needs a Gemini API key.
set "RM_KEY="
set /p "RM_KEY=Paste your Gemini API key (leave blank to configure later): "
if not defined RM_KEY (
  echo Skipped. Add GEMINI_API_KEY to .env before asking AI questions.
  goto :done
)
powershell -NoProfile -ExecutionPolicy Bypass -Command "$p='.env'; $c=Get-Content $p -Raw; $k=$env:RM_KEY; $c=[regex]::Replace($c,'(?m)^GEMINI_API_KEY=.*$','GEMINI_API_KEY=\"'+$k+'\"'); Set-Content -Path $p -Value $c -NoNewline" 
if errorlevel 1 goto :fail
set "RM_KEY="
echo Gemini API key saved to .env.

done:
echo.
echo ========================================
echo Setup completed successfully.
echo ========================================
echo.
echo Start the app with: RUN_RESEARCHMIND.bat
echo Or from terminal: npm run dev
pause
exit /b 0

:fail
echo.
echo SETUP FAILED. Read the error above.
pause
exit /b 1
