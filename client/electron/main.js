import { app, BrowserWindow, shell } from 'electron';
import path from 'path';
import fs from 'fs';
import http from 'http';
import { fileURLToPath } from 'url';
import { spawn } from 'child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let mainWindow = null;
let serverChild = null;

if (process.platform === 'win32') {
  app.setAppUserModelId('com.narutorpg.arena');
}

const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
    }
  });
}

function checkHttpReady(url, timeoutMs = 800) {
  return new Promise((resolve) => {
    try {
      const req = http.get(url, { timeout: timeoutMs }, (res) => {
        res.resume();
        resolve(res.statusCode >= 200 && res.statusCode < 500);
      });
      req.on('error', () => resolve(false));
      req.on('timeout', () => {
        req.destroy();
        resolve(false);
      });
    } catch {
      resolve(false);
    }
  });
}

function findNodeExecutable() {
  const candidates = [
    process.env.NARUTO_NODE_EXE,
    'C:\\Program Files\\nodejs\\node.exe',
    path.join(process.env.LOCALAPPDATA || '', 'Programs', 'nodejs', 'node.exe')
  ].filter(Boolean);

  for (const candidate of candidates) {
    try {
      if (fs.existsSync(candidate)) {
        return { cmd: candidate, useElectronAsNode: false };
      }
    } catch {}
  }
  return { cmd: process.execPath, useElectronAsNode: true };
}

async function ensureServerRunning() {
  const healthUrl = 'http://127.0.0.1:4000/api/health';
  if (await checkHttpReady(healthUrl, 600)) {
    return true;
  }

  const serverScript = path.resolve(__dirname, '../../server/index.js');
  if (!fs.existsSync(serverScript)) {
    return false;
  }

  const { cmd, useElectronAsNode } = findNodeExecutable();
  const childEnv = { ...process.env };
  if (useElectronAsNode) {
    childEnv.ELECTRON_RUN_AS_NODE = '1';
  }

  try {
    serverChild = spawn(cmd, [serverScript], {
      cwd: path.dirname(serverScript),
      detached: false,
      stdio: 'ignore',
      windowsHide: true,
      env: childEnv
    });
    serverChild.on('exit', () => {
      serverChild = null;
    });
  } catch (err) {
    console.warn('[Electron] Не удалось запустить локальный backend:', err.message);
    return false;
  }

  // Ждём готовности /api/health до 10 секунд
  const deadline = Date.now() + 10000;
  while (Date.now() < deadline) {
    if (await checkHttpReady(healthUrl, 500)) {
      return true;
    }
    await new Promise(r => setTimeout(r, 250));
  }
  return false;
}

function stopManagedServer() {
  if (serverChild && !serverChild.killed) {
    try {
      serverChild.kill();
    } catch {}
    serverChild = null;
  }
}

async function createWindow() {
  const serverReady = await ensureServerRunning();
  const isViteDev = process.env.VITE_DEV === 'true' || (await checkHttpReady('http://127.0.0.1:5173', 250));

  const iconPath = fs.existsSync(path.join(__dirname, 'naruto_app.ico'))
    ? path.join(__dirname, 'naruto_app.ico')
    : path.join(__dirname, 'naruto_app_icon.png');

  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1024,
    minHeight: 700,
    title: 'Naruto RPG: Combat Arena',
    icon: iconPath,
    backgroundColor: '#09090b',
    autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true
    }
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    try {
      const parsed = new URL(url);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        shell.openExternal(url).catch(() => {});
      }
    } catch {}
    return { action: 'deny' };
  });

  if (isViteDev) {
    await mainWindow.loadURL('http://localhost:5173');
  } else if (serverReady) {
    mainWindow.loadURL('http://localhost:4000').catch(() => {
      mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
    });
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  if (!gotSingleInstanceLock) return;
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('before-quit', () => {
  stopManagedServer();
});

app.on('window-all-closed', () => {
  stopManagedServer();
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
