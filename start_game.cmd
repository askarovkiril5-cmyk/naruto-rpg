@echo off
chcp 65001 >nul
title Naruto RPG - Web App
set "ROOT=%~dp0"
set "NODE_EXE=node"
where node >nul 2>nul
if errorlevel 1 (
  if exist "C:\Program Files\nodejs\node.exe" set "NODE_EXE=C:\Program Files\nodejs\node.exe"
)
"%NODE_EXE%" "%ROOT%scripts\launch_web_app.cjs"
if errorlevel 1 pause
exit /b %errorlevel%