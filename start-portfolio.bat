@echo off
cd /d "%~dp0"
start "Shahan Abbas Portfolio Server" cmd /k "cd /d ""%~dp0"" && npm start"
timeout /t 2 /nobreak >nul
start "" "http://localhost:3000"
