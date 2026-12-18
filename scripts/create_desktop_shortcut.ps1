$ErrorActionPreference = 'Stop'

$rootDir = Split-Path -Parent $PSScriptRoot
$clientDir = Join-Path $rootDir 'client'
$desktopDir = [Environment]::GetFolderPath('Desktop')
$localAppData = $env:LOCALAPPDATA
$icoCacheDir = Join-Path $localAppData 'NarutoRPG'
$icoSource = Join-Path $rootDir 'client\electron\naruto_app.ico'
$icoTarget = Join-Path $icoCacheDir 'naruto_app.ico'
$electronExe = Join-Path $rootDir 'client\node_modules\electron\dist\electron.exe'
$fallbackCmd = Join-Path $rootDir 'start_desktop_app.cmd'
$shortcutPath = Join-Path $desktopDir 'Naruto RPG.lnk'

# 1. Убираем кастомную иконку с папки проекта (остаётся обычная жёлтая папка Windows)
$folderDesktopIni = Join-Path $rootDir 'desktop.ini'
if (Test-Path -LiteralPath $folderDesktopIni) {
    attrib -h -s -r $folderDesktopIni 2>$null
    Remove-Item -LiteralPath $folderDesktopIni -Force
}
attrib -r -s $rootDir 2>$null

# 2. Копируем каноничный ICO-файл игры в AppData\Local\NarutoRPG
if (-not (Test-Path -LiteralPath $icoSource)) {
    throw "Не найден файл иконки: $icoSource"
}
if (-not (Test-Path -LiteralPath $icoCacheDir)) {
    New-Item -ItemType Directory -Path $icoCacheDir -Force | Out-Null
}
Copy-Item -LiteralPath $icoSource -Destination $icoTarget -Force

# 3. Создаём ярлык игры на Рабочем столе: запуск отдельного окна Electron-приложения
$wshShell = New-Object -ComObject WScript.Shell
$shortcut = $wshShell.CreateShortcut($shortcutPath)
if (Test-Path -LiteralPath $electronExe) {
    $shortcut.TargetPath = $electronExe
    $shortcut.Arguments = '.'
    $shortcut.WorkingDirectory = $clientDir
    $shortcut.WindowStyle = 1
} else {
    $shortcut.TargetPath = $fallbackCmd
    $shortcut.Arguments = ''
    $shortcut.WorkingDirectory = $rootDir
    $shortcut.WindowStyle = 7
}
$shortcut.IconLocation = "$icoTarget,0"
$shortcut.Description = 'Naruto RPG — Боевая Арена Шиноби'
$shortcut.Save()

# 4. Обновляем кэш значков проводника
Add-Type @"
using System;
using System.Runtime.InteropServices;
public class ShellRefresh {
    [DllImport("shell32.dll", CharSet = CharSet.Auto)]
    public static extern void SHChangeNotify(uint wEventId, uint uFlags, string dwItem1, string dwItem2);
}
"@
[ShellRefresh]::SHChangeNotify(0x00002000, 0x0005, $rootDir, $null)
[ShellRefresh]::SHChangeNotify(0x08000000, 0x0000, $null, $null)

Write-Host "[OK] Иконка убрана с папки проекта: $rootDir"
Write-Host "[OK] Ярлык приложения создан: $shortcutPath -> $($shortcut.TargetPath)"
