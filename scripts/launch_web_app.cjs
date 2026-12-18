const fs = require('fs');
const path = require('path');
const http = require('http');
const os = require('os');
const { spawn, spawnSync } = require('child_process');

const rootDir = path.resolve(__dirname, '..');
const serverDir = path.join(rootDir, 'server');
const clientDir = path.join(rootDir, 'client');
const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';

function checkHealth(timeoutMs = 800) {
  return new Promise((resolve) => {
    const req = http.get('http://127.0.0.1:4000/api/health', { timeout: timeoutMs }, (res) => {
      res.resume();
      resolve(res.statusCode >= 200 && res.statusCode < 500);
    });
    req.on('error', () => resolve(false));
    req.on('timeout', () => {
      req.destroy();
      resolve(false);
    });
  });
}

function openBrowser(url) {
  if (process.platform === 'win32') {
    const child = spawn('cmd.exe', ['/c', 'start', '', url], {
      detached: true,
      stdio: 'ignore',
      windowsHide: true
    });
    child.unref();
  } else {
    const opener = process.platform === 'darwin' ? 'open' : 'xdg-open';
    const child = spawn(opener, [url], { detached: true, stdio: 'ignore' });
    child.unref();
  }
}

(async () => {
  try {
    console.log('========================================================');
    console.log('         NARUTO RPG: COMBAT ARENA (WEB APP)');
    console.log('========================================================');

    if (!fs.existsSync(path.join(serverDir, 'node_modules'))) {
      console.log('[1/3] Установка зависимостей сервера...');
      const r = spawnSync(npmCmd, ['install', '--omit=dev'], { cwd: serverDir, stdio: 'inherit', shell: true });
      if (r.status !== 0) throw new Error('Не удалось установить зависимости сервера');
    }

    if (!fs.existsSync(path.join(clientDir, 'dist', 'index.html'))) {
      console.log('[2/3] Сборка веб-клиента...');
      if (!fs.existsSync(path.join(clientDir, 'node_modules'))) {
        const r1 = spawnSync(npmCmd, ['install'], { cwd: clientDir, stdio: 'inherit', shell: true });
        if (r1.status !== 0) throw new Error('Не удалось установить зависимости клиента');
      }
      const r2 = spawnSync(npmCmd, ['run', 'build'], { cwd: clientDir, stdio: 'inherit', shell: true });
      if (r2.status !== 0) throw new Error('Ошибка сборки клиента');
    }

    let isRunning = await checkHealth(600);
    if (!isRunning) {
      console.log('[3/3] Запуск локального веб-сервера на порту 4000...');
      const logPath = path.join(serverDir, 'server.log');
      const outFd = fs.openSync(logPath, 'a');
      const serverProc = spawn(process.execPath, ['index.js'], {
        cwd: serverDir,
        detached: true,
        stdio: ['ignore', outFd, outFd],
        windowsHide: true
      });
      serverProc.unref();
      fs.closeSync(outFd);

      const deadline = Date.now() + 15000;
      while (Date.now() < deadline) {
        if (await checkHealth(500)) {
          isRunning = true;
          break;
        }
        await new Promise(r => setTimeout(r, 300));
      }
    }

    if (!isRunning) {
      console.error('[ERROR] Сервер не ответил на порту 4000. Проверьте server/server.log');
      process.exit(1);
    }

    console.log('');
    console.log('[OK] Веб-приложение активно!');
    console.log('     Локальный адрес: http://localhost:4000');
    for (const [name, addrs] of Object.entries(os.networkInterfaces())) {
      for (const info of addrs || []) {
        if (info.family === 'IPv4' && !info.internal) {
          console.log(`     Сетевой адрес (${name}): http://${info.address}:4000`);
        }
      }
    }
    console.log('');
    openBrowser('http://localhost:4000');
    process.exit(0);
  } catch (err) {
    console.error('[ERROR]', err.message || err);
    process.exit(1);
  }
})();
