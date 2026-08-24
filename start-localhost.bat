@echo off
title GreenLeaf - Localhost Server
echo ========================================================
echo        Starting GreenLeaf Plant Shop on Localhost
echo ========================================================
echo.
echo 1. Backend Server will run on:  http://localhost:5000
echo 2. Frontend Web App will run on: http://localhost:3000
echo.
echo Press Ctrl+C at any time to stop both servers.
echo ========================================================
echo.

npm run dev
pause
