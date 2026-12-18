@echo off
chcp 65001 >nul
title Naruto RPG - Stop Server
powershell -NoProfile -ExecutionPolicy Bypass -Command "$c = Get-NetTCPConnection -LocalPort 4000 -State Listen -ErrorAction SilentlyContinue; if ($c) { $c | Select-Object -ExpandProperty OwningProcess -Unique | ForEach-Object { if ($_ -gt 0) { Stop-Process -Id $_ -Force -ErrorAction SilentlyContinue; Write-Host '[OK] Stopped Naruto RPG Server' } } } else { Write-Host '[INFO] Port 4000 is not in use.' }"
exit /b 0