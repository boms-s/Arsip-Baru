@echo off
setlocal

cd /d "%~dp0.."
call npm run start:lan

if errorlevel 1 (
  echo.
  echo Server gagal dijalankan. Pastikan build sudah dibuat dan Node.js tersedia.
  pause
)
