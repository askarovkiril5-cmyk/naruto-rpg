@echo off
chcp 65001 >nul
title Naruto RPG - Desktop App
set "ROOT=%~dp0"
if exist "%ROOT%client\node_modules\electron\dist\electron.exe" (
  start "" /D "%ROOT%client" "%ROOT%client\node_modules\electron\dist\electron.exe" .
  exit /b 0
)
call "%ROOT%start_game.cmd"
exit /b %errorlevel%