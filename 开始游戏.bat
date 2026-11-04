@echo off
setlocal
if not exist "%~dp0game\index.html" (
  echo game\index.html not found.
  pause
  exit /b 1
)
where node >nul 2>nul
if errorlevel 1 goto open
start "Emberfall server" /min node "%~dp0game\server\lan.mjs"
timeout /t 1 /nobreak >nul
:open
start "" "%~dp0game\index.html"
