import { app, BrowserWindow } from 'electron';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.setName('NarutoRPG');
app.setPath('userData', path.join(app.getPath('appData'), 'NarutoRPG_Data'));

let mainWindow;

import http from 'http';
import { spawn } from 'child_process';

function ensureServerRunning() {
  const req = http.get('http://localhost:4000/api/rules/versions', (res) => {
    // Сервер уже активен
  });
  req.on('error', () => {
    try {
      const serverScript = path.join(__dirname, '../../server/index.js');
      const serverCwd = path.join(__dirname, '../../server');
      const child = spawn('node', [serverScript], {
        detached: true,
        stdio: 'ignore',
        cwd: serverCwd
      });
      child.unref();
    } catch (e) {
      console.warn('Не удалось автоматически запустить локальный сервер:', e.message);
    }
  });
}

function createWindow() {
  ensureServerRunning();

  const iconPath = path.join(__dirname, 'icon.ico');

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 840,
    minWidth: 1024,
    minHeight: 720,
    backgroundColor: '#0a0c10',
    show: false,
    autoHideMenuBar: true,
    icon: iconPath,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
    },
    title: 'Наруто: Боевая Арена Шиноби (Воля Огня)',
  });

  // Открываем окно только когда готово к показу для отсутствия белых вспышек
  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  // Нативная поддержка фонового скачивания обновлений игры в Electron
  mainWindow.webContents.session.on('will-download', (event, item, webContents) => {
    console.log('[Electron Download] Начат прием файла обновления:', item.getFilename(), `(${(item.getTotalBytes() / (1024 * 1024)).toFixed(1)} МБ)`);
    item.on('updated', (event, state) => {
      if (state === 'interrupted') {
        console.log('[Electron Download] Загрузка приостановлена / прервана');
      }
    });
    item.once('done', (event, state) => {
      if (state === 'completed') {
        console.log('[Electron Download] Обновление успешно загружено:', item.getSavePath());
      } else {
        console.warn(`[Electron Download] Завершение скачивания со статусом: ${state}`);
      }
    });
  });

  // Разрешаем открытие внешних ссылок и загрузок без создания белых окон
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    return { action: 'allow' };
  });

  const serverUrl = process.env.SERVER_URL || 'http://localhost:4000';
  const isViteDev = process.env.VITE_DEV === 'true';

  if (isViteDev) {
    mainWindow.loadURL('http://localhost:5173');
  } else {
    // Загружаем сервер, либо пробуем fallback на dist
    const tryLoad = (retries = 3) => {
      mainWindow.loadURL(serverUrl).catch(() => {
        if (retries > 0) {
          setTimeout(() => tryLoad(retries - 1), 700);
        } else {
          mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
        }
      });
    };
    tryLoad();
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});
