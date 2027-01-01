@echo off
title SwiftLine Transit - All-in-One Bus Reservation Website
echo Starting SwiftLine Transit All-in-One Website...
set "PATH=%LOCALAPPDATA%\Programs\nodejs;%PATH%"
cd /d "%~dp0backend"
start "" http://127.0.0.1:5000/all-in-one
node src\server.js
pause
