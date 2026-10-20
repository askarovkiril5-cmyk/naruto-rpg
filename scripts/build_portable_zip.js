import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

const projectRoot = 'C:\\Users\\Acer\\Desktop\\Наруто';
const clientDir = path.join(projectRoot, 'client');
const distDir = path.join(clientDir, 'dist');
const electronDist = path.join(clientDir, 'node_modules', 'electron', 'dist');
const releaseDir = path.join(projectRoot, 'release');
const portableDir = path.join(releaseDir, 'Naruto_RPG_Windows');
const zipPath = path.join(releaseDir, 'Naruto_RPG_Windows.zip');
const desktopZip = 'C:\\Users\\Acer\\Desktop\\Naruto_RPG_Игра_для_Друзей.zip';

console.log('=== [1/5] Building fresh client bundle (Vite + React) ===');
execSync('npm.cmd run build', { cwd: clientDir, stdio: 'inherit' });

console.log('=== [2/5] Validating frames and assets in dist ===');
const publicFramesDir = path.join(clientDir, 'public', 'frames');
const distFramesDir = path.join(distDir, 'frames');
if (!fs.existsSync(distFramesDir)) {
  fs.mkdirSync(distFramesDir, { recursive: true });
}
if (fs.existsSync(publicFramesDir)) {
  const frameFiles = fs.readdirSync(publicFramesDir).filter(f => f.endsWith('.png'));
  console.log(`Copying/verifying ${frameFiles.length} MLBB 3D frames into dist/frames...`);
  for (const f of frameFiles) {
    fs.copyFileSync(path.join(publicFramesDir, f), path.join(distFramesDir, f));
  }
}

if (!fs.existsSync(electronDist)) {
  console.error('Electron dist not found at:', electronDist);
  process.exit(1);
}

if (fs.existsSync(portableDir)) {
  fs.rmSync(portableDir, { recursive: true, force: true });
}
fs.mkdirSync(portableDir, { recursive: true });

console.log('=== [3/5] Copying Electron runtime binaries ===');
fs.cpSync(electronDist, portableDir, { recursive: true });

// Remove default_app.asar to prevent default electron splash
const defaultAsar = path.join(portableDir, 'resources', 'default_app.asar');
if (fs.existsSync(defaultAsar)) {
  fs.unlinkSync(defaultAsar);
}

console.log('=== [4/5] Preparing standalone app bundle ===');
const appDir = path.join(portableDir, 'resources', 'app');
fs.mkdirSync(appDir, { recursive: true });

// Copy dist into app/dist
fs.cpSync(distDir, path.join(appDir, 'dist'), { recursive: true });

// Verify frames in portable bundle
const bundleFramesDir = path.join(appDir, 'dist', 'frames');
const bundledFrames = fs.readdirSync(bundleFramesDir).filter(f => f.endsWith('.png'));
console.log(`Verified ${bundledFrames.length} 3D frames in portable app bundle!`);

// Copy icons
const iconIco = path.join(clientDir, 'electron', 'naruto_app.ico');
if (fs.existsSync(iconIco)) {
  fs.copyFileSync(iconIco, path.join(appDir, 'icon.ico'));
  fs.copyFileSync(iconIco, path.join(portableDir, 'icon.ico'));
}

// Standalone package.json
const pkgJson = {
  name: "naruto-rpg-standalone",
  version: "1.0.0",
  main: "main.js"
};
fs.writeFileSync(path.join(appDir, 'package.json'), JSON.stringify(pkgJson, null, 2), 'utf8');

// Standalone main.js
const standaloneMain = `
const { app, BrowserWindow } = require('electron');
const path = require('path');

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 840,
    minWidth: 1024,
    minHeight: 720,
    backgroundColor: '#0a0c10',
    icon: path.join(__dirname, 'icon.ico'),
    autoHideMenuBar: true,
    title: 'Наруто: Боевая Арена Шиноби (Воля Огня)',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true
    }
  });

  mainWindow.loadFile(path.join(__dirname, 'dist', 'index.html'));

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
`;
fs.writeFileSync(path.join(appDir, 'main.js'), standaloneMain, 'utf8');

// Rename electron.exe to NarutoRPG.exe
const oldExe = path.join(portableDir, 'electron.exe');
const newExe = path.join(portableDir, 'NarutoRPG.exe');
if (fs.existsSync(oldExe)) {
  fs.renameSync(oldExe, newExe);
}

// Create quick launcher script
const launcherBat = `@echo off
chcp 65001 >nul
start "" "%~dp0NarutoRPG.exe"
`;
fs.writeFileSync(path.join(portableDir, 'Запуск_Игры.cmd'), launcherBat, 'utf8');

// Comprehensive user-friendly instructions for friends
const readmeText = `========================================================================
       NARUTO RPG: WILL OF FIRE (БОЕВАЯ АРЕНА ШИНОБИ)
       Версия для друзей
========================================================================

🎮 КАК ЗАПУСТИТЬ ИГРУ:
1. Распакуйте архив в любую удобную папку на компьютере.
2. Запустите файл "NarutoRPG.exe" (или "Запуск_Игры.cmd").
3. Игра запустится в отдельном окне шиноби с атмосферным звуком и визуалом.

🛡️ СОЗДАНИЕ АККАУНТА:
- Откройте «Личный профиль шиноби» -> «Создать новый аккаунт».
- Введите свой email и пароль.
- Все техники (30 техник в арсенале), титулы, кастомный ниндзя и ВСЕ 24 3D-рамки
  Mobile Legends Bang Bang мгновенно сохраняются.
- Можно тренироваться и сражаться против умных ИИ-ботов Конохи!

🌐 ИГРА ПО СЕТИ С ДРУЗЬЯМИ ЧЕРЕЗ ИНТЕРНЕТ (БЕЗ VPN):
- Игра подключается к официальному онлайн-серверу автоматически!
- Ваш друг создает комнату и нажимает «Скопировать код» (например: RASENGAN-776) или «Скопировать ссылку».
- Вставьте код или ссылку в поле «Войти в существующую комнату по коду» и нажмите «Войти».
- Оба бойца сразу увидят друг друга в лобби дуэли!
- Также играть можно прямо в любом браузере по ссылке: https://naruto-rpg-zn0h.onrender.com

✨ ОСОБЕННОСТИ ЭТОЙ ВЕРСИИ:
- 24 фотореалистичные 3D CGI-рамки Mobile Legends (MLBB) с живыми частицами и кристаллами.
- 3D Сферы Додзюцу (Священные Глаза) со слежением за курсором мыши в реальном времени.
- 30 каноничных техник шиноби, озвучка и ИИ-судейство.

Приятной игры и эпичных сражений!
========================================================================
`;
fs.writeFileSync(path.join(portableDir, 'Инструкция_для_друзей.txt'), readmeText, 'utf8');

console.log('=== [5/5] Creating ZIP archive for friends on Desktop ===');
if (fs.existsSync(zipPath)) {
  fs.unlinkSync(zipPath);
}

const psZipCommand = `powershell -NoProfile -Command "Compress-Archive -Path '${portableDir}\\*' -DestinationPath '${zipPath}' -Force"`;
execSync(psZipCommand, { stdio: 'inherit' });

// Copy directly to Desktop
if (fs.existsSync(desktopZip)) {
  fs.unlinkSync(desktopZip);
}
fs.copyFileSync(zipPath, desktopZip);

const stats = fs.statSync(desktopZip);
console.log('========================================================================');
console.log('SUCCESS! Updated portable game package assembled on Desktop:');
console.log('Path:', desktopZip);
console.log('Size:', (stats.size / (1024 * 1024)).toFixed(2), 'MB');
console.log('========================================================================');
