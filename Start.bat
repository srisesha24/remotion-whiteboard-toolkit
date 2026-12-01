@echo off
rem  Double-click this file to open the video preview (Windows).
rem  The first time, it installs what the project needs. That takes a few minutes.

title Explainer Video Toolkit - preview
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 goto :nonode

if exist "node_modules\remotion" goto :run
echo.
echo   First run: installing the project's packages.
echo   This takes a few minutes and only happens once.
echo.
call npm install
if errorlevel 1 goto :failed

:run
echo.
echo   Opening the preview in your browser.
echo   Keep this window open while you work. Close it to stop.
echo.
call npm start
goto :end

:nonode
echo.
echo   Node.js is not installed yet.
echo.
echo   1. Go to https://nodejs.org and install the version marked LTS.
echo   2. Then double-click this file again.
echo.
goto :end

:failed
echo.
echo   The install did not finish. Check your internet connection and try again.
echo   More help: docs\troubleshooting.md
echo.

:end
pause
