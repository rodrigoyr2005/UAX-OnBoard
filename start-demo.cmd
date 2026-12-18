@echo off
rem Double-click this file to install, reset and start the OnBoard demo on Windows.
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0start-demo.ps1"
pause
