@echo off
setlocal
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is required to host. Install it from https://nodejs.org and try again.
  echo Friends who join do not need it, only a browser.
  pause
  exit /b 1
)
start "" "%~dp0game\index.html"
node "%~dp0game\server\lan.mjs"
pause
