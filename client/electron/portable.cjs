const { app, BrowserWindow, dialog, ipcMain, shell } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const patch = require('./patch.cjs');
const index = path.join(__dirname, 'dist', 'index.html');
const key = fs.readFileSync(path.join(__dirname, 'publisher.pem'));
let win;
let busy = false;
let pending = false;

function localFrame(event) {
  return win && event.sender === win.webContents && event.senderFrame === win.webContents.mainFrame &&
    event.senderFrame.url.split(/[?#]/)[0] === pathToFileURL(index).href;
}

function openWeb(url) {
  if (typeof url === 'string' && /^https?:\/\//i.test(url)) return shell.openExternal(url);
}

ipcMain.handle('open-web', (event, url) => localFrame(event) && openWeb(url));
ipcMain.handle('download-patch', (event, url) => {
  const target = new URL(url);
  if (!localFrame(event) || !['http:', 'https:'].includes(target.protocol) ||
      target.pathname !== '/api/updates/download') throw new Error('Неверный адрес загрузки.');
  win.webContents.downloadURL(target.href);
});
ipcMain.handle('apply-patch', async event => {
  if (!localFrame(event) || busy || pending) return;
  busy = true;
  try {
    const pick = await dialog.showOpenDialog(win, {
      title: 'Выберите скачанный архив игры', properties: ['openFile'],
      filters: [{ name: 'Обновление игры', extensions: ['zip'] }]
    });
    if (pick.canceled || !pick.filePaths.length) return;
    const version = await patch.apply(__dirname, pick.filePaths[0], key);
    pending = true;
    setImmediate(() => {
      if (win && !win.isDestroyed()) win.webContents.reloadIgnoringCache();
    });
    return { version };
  } catch (error) {
    console.error(error);
    return { error: /^(Архив|Нет подписи|Недопустимый|Подпись|Файл|Эта|Перезапустите)/.test(error.message)
      ? error.message : 'Не удалось установить патч. Проверьте архив, место на диске и права на папку игры.' };
  } finally { busy = false; }
});

ipcMain.on('client-ready', event => {
  if (!pending || !localFrame(event)) return;
  try {
    patch.commit(__dirname);
    pending = false;
  } catch (error) {
    console.error(error);
    dialog.showErrorBox('Обновление', 'Не удалось завершить обновление. Перезапустите игру и проверьте версию.');
  }
});

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => {
    if (!win) return;
    if (win.isMinimized()) win.restore();
    win.focus();
  });
  app.whenReady().then(async () => {
    if (patch.recover(__dirname)) {
      await dialog.showMessageBox({ message: 'Запуск после обновления прервался. Восстановлена предыдущая версия игры.' });
    }
    win = new BrowserWindow({
      width: 1400, height: 900, minWidth: 1024, minHeight: 700,
      title: 'Наруто • Арена шиноби', icon: path.join(__dirname, 'icon.ico'),
      autoHideMenuBar: true, backgroundColor: '#09090b',
      webPreferences: {
        preload: path.join(__dirname, 'portable-preload.cjs'),
        nodeIntegration: false, contextIsolation: true, sandbox: true
      }
    });
    win.webContents.setWindowOpenHandler(({ url }) => {
      openWeb(url)?.catch(() => {});
      return { action: 'deny' };
    });
    win.webContents.on('will-navigate', event => event.preventDefault());
    win.webContents.session.on('will-download', (event, item) => {
      item.setSaveDialogOptions({
        title: 'Сохранить обновление',
        defaultPath: path.join(app.getPath('desktop'), 'Naruto_RPG_Windows.zip'),
        filters: [{ name: 'Обновление ZIP', extensions: ['zip'] }]
      });
      item.once('done', (_event, status) => {
        if (!win || status === 'cancelled') return;
        dialog.showMessageBox(win, {
          message: status === 'completed' ? 'Загрузка завершена. Нажмите «Применить патч» и выберите скачанный ZIP.'
            : 'Загрузка прервалась. Проверьте соединение и скачайте архив заново.'
        });
      });
    });
    win.on('closed', () => { win = null; });
    await win.loadFile(index);
  }).catch(error => {
    dialog.showErrorBox('Ошибка запуска', error.message);
    app.quit();
  });
  app.on('window-all-closed', () => app.quit());
}
