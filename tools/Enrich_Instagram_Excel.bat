@echo off
title Instagram Caption and Date Enricher (ABDM Social Media Hub)
cd /d "%~dp0"

echo ===================================================================
echo   Instagram Caption ^& Date Enricher (Excel Helper)
echo ===================================================================
echo.

if not exist ".venv\Scripts\python.exe" (
    echo Creating local Python environment...
    where python >nul 2>nul
    if %errorlevel% equ 0 (
        python -m venv .venv
    ) else (
        py -m venv .venv
    )
    ".venv\Scripts\pip.exe" install -r requirements.txt
)

if "%~1"=="" (
    ".venv\Scripts\python.exe" enrich_ig_excel.py
) else (
    ".venv\Scripts\python.exe" enrich_ig_excel.py "%~1"
)
echo.
pause
