@echo off
setlocal
set "project=%USERPROFILE%\Documents\Codex\2026-12-22\set-up-amplitude-in-the-selected"
if /i not "%~dp0"=="%USERPROFILE%\Downloads\" if exist "%~dp0dist\index.html" if exist "%~dp0server.mjs" set "project=%~dp0"
if not exist "%project%\server.mjs" goto missing
if not exist "%project%\dist\index.html" goto missing
cd /d "%project%" || goto missing
if /i "%~1"=="--check" (
  node server.mjs --check
  exit /b
)
node server.mjs --open
if errorlevel 1 pause
exit /b
:missing
echo FitBuddy files missing. Place this launcher beside server.mjs and the dist folder.
pause
exit /b 1
