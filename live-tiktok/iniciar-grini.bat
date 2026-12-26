@echo off
chcp 65001 >nul
title Grini en vivo (no cierres esta ventana durante el live)
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo No encontre Node.js. Instalalo desde https://nodejs.org y vuelve a abrir este archivo.
  pause
  exit /b 1
)

if not exist node_modules (
  echo Instalando lo necesario por primera vez...
  call npm install
)

rem Abre el panel y la ventana del avatar unos segundos despues de arrancar el servidor.
start "" /b cmd /c "timeout /t 4 >nul & start msedge http://localhost:4800/panel & start msedge --app=http://localhost:4800/avatar --window-size=560,1000 --disable-features=CalculateNativeWinOcclusion"

echo.
echo  Grini se esta iniciando. NO cierres esta ventana mientras dure el live.
echo.
node --env-file-if-exists=.env server.mjs
echo.
echo El servidor de Grini se detuvo.
pause
