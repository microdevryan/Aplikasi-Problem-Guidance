@echo off
title SmartTrace IT Guidance Server
cd /d "%~dp0"
echo Memulai server SmartTrace IT Guidance...
start "" "http://localhost:3000"
node server.js
pause
