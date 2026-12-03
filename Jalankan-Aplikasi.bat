@echo off
title SmartTrace Server
cd /d "%~dp0"
echo Memulai server SmartTrace...
start "" "http://localhost:3000"
node server.js
pause
