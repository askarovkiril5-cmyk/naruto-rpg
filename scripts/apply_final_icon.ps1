$ErrorActionPreference = 'Stop'

# Скрипт обновления иконки: ставит иконку только на ярлык игры на Рабочем столе
# и очищает иконку с самой папки проекта.
$createShortcutScript = Join-Path $PSScriptRoot 'create_desktop_shortcut.ps1'
& $createShortcutScript
