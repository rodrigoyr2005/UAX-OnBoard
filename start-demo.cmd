@echo off
rem Double-click this file to install, reset and start the OnBoard demo on Windows.
rem It only needs Node.js; the work is done by scripts\start-demo.mjs (no PowerShell).
title OnBoard demo
cd /d "%~dp0"

if not exist "package.json" goto not_extracted

where node >nul 2>nul
if errorlevel 1 goto no_node

node scripts\start-demo.mjs
echo.
pause
exit /b

:not_extracted
echo.
echo ERROR: the project files were not found next to start-demo.cmd.
echo Extract the whole zip first: right-click the zip, choose "Extract All",
echo then open the extracted folder and double-click start-demo.cmd there.
echo.
pause
exit /b 1

:no_node
echo.
echo ERROR: Node.js is not installed or not on the PATH.
echo Install the LTS version from https://nodejs.org with the default options,
echo then close this window and double-click start-demo.cmd again.
echo.
pause
exit /b 1
