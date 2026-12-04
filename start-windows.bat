@echo off
chcp 65001 >nul
title HPEduVerse - The Rotunda of Life
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo [!] Chua cai Node.js. Tai ban LTS tai https://nodejs.org roi chay lai tep nay.
  pause
  exit /b 1
)
if not exist "node_modules\three" (
  echo Dang cai thu vien lan dau (npm install)...
  call npm install
  if errorlevel 1 (
    echo [!] npm install that bai. Kiem tra ket noi mang roi thu lai.
    pause
    exit /b 1
  )
)
echo Mo trinh duyet tai http://127.0.0.1:5173  (dong cua so nay de dung may chu)
call npm run dev -- --open
pause
