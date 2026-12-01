@echo off
rem  Double-click this file to rebuild the showcase film from its script (Windows).
rem  It records the voice, composes the music, writes the captions and renders
rem  the video to the "out" folder. Allow about five minutes.

title Explainer Video Toolkit - making the film
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 goto :nonode

if exist "node_modules\remotion" goto :run
echo.
echo   First run: installing the project's packages. This only happens once.
echo.
call npm install
if errorlevel 1 goto :failed

:run
call npm run film
if errorlevel 1 goto :failed
echo.
echo   Done. Your video is in the "out" folder: learning-that-lasts.mp4
echo.
start "" "%~dp0out"
goto :end

:nonode
echo.
echo   Node.js is not installed yet.
echo   Go to https://nodejs.org, install the version marked LTS, then try again.
echo.
goto :end

:failed
echo.
echo   Something stopped before the film was finished. The message above says what.
echo   More help: docs\troubleshooting.md
echo.

:end
pause
