@echo off
title ABDM - Social Media Post Hub (PMU ABDM, DNH & DD)
cd /d "%~dp0"

echo ===================================================================
echo   Ayushman Bharat Digital Mission - Social Media Post Hub
echo   U.T. of Dadra and Nagar Haveli and Daman and Diu
echo   Developed by: PMU ABDM, DNH and DD
echo ===================================================================
echo.

where python >nul 2>nul
if %errorlevel% equ 0 (
    echo Starting local server at http://localhost:8092 ...
    echo Keep this window open while using the hub.
    echo Press Ctrl+C to stop the server.
    echo.
    start "" "http://localhost:8092"
    python -m http.server 8092
    goto :eof
)

where py >nul 2>nul
if %errorlevel% equ 0 (
    echo Starting local server at http://localhost:8092 ...
    echo Keep this window open while using the hub.
    echo Press Ctrl+C to stop the server.
    echo.
    start "" "http://localhost:8092"
    py -m http.server 8092
    goto :eof
)

echo Python not found. Opening index.html directly in your browser...
start "" "%~dp0index.html"
pause
