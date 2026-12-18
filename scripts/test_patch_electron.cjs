// Isolated Electron smoke test. Uses an empty temporary userData directory,
// a hidden renderer and a test ZIP in place of the OS file picker.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');
const crypto = require('node:crypto');
const { signDist } = require('../client/electron/patch.cjs');
const { archive } = require('./build_portable_zip.js');

test('Portable • IPC, reload, persistence and commit', { skip: process.platform !== 'win32' }, t => {
  const client = path.resolve(__dirname, '../client');
  const temp = fs.mkdtempSync(path.join(client, 'test-patch-'));
  t.after(() => fs.rmSync(temp, { recursive: true, force: true, maxRetries: 5 }));
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
  fs.writeFileSync(path.join(temp, 'publisher.pem'), publicKey.export({ type: 'spki', format: 'pem' }));
  for (const file of ['patch.cjs', 'portable-preload.cjs']) {
    fs.copyFileSync(path.join(client, 'electron', file), path.join(temp, file));
  }
  const source = fs.readFileSync(path.join(client, 'electron/portable.cjs'), 'utf8');
  fs.writeFileSync(path.join(temp, 'package.json'), JSON.stringify({
    name: 'naruto-patch-smoke-test', main: 'main.cjs'
  }));
  fs.mkdirSync(path.join(temp, 'test-profile'));
  fs.writeFileSync(path.join(temp, 'main.cjs'),
    source.replace('width: 1400', 'show: false, width: 1400')
      .replace('let win;', [
        "app.setPath('userData', path.join(__dirname, 'test-profile'));",
        "app.disableHardwareAcceleration();",
        "dialog.showOpenDialog = async () => ({filePaths: [path.join(__dirname, 'test.zip')]});",
        "dialog.showErrorBox = (...args) => { console.error(...args); app.exit(2); };",
        "ipcMain.on('checked', (event, value) => {",
        "  fs.writeFileSync(path.join(__dirname,'out.txt'), String(value));",
        "  setTimeout(() => app.exit(0), 500);",
        "});",
        "setTimeout(() => app.exit(3), 15000);",
        "let win;"
      ].join('\n')));
  fs.appendFileSync(path.join(temp, 'portable-preload.cjs'), "\ncontextBridge.exposeInMainWorld('checked', v => ipcRenderer.send('checked', v));");
  const old = path.join(temp, 'dist');
  const next = path.join(temp, 'archive/resources/app/dist');
  fs.mkdirSync(old);
  fs.mkdirSync(next, { recursive: true });
  fs.writeFileSync(path.join(old, 'index.html'), [
    '<div id="root"><main>old</main></div><script>',
    'localStorage.setItem("profile", "same player");',
    'window.onload = () => window.electronAPI.applyPatch().then(r => { if (!r?.version) window.checked(r?.error || "failed") });',
    '</script>'
  ].join(''));
  fs.writeFileSync(path.join(next, 'index.html'), '<div id="root"><main>new</main></div><script>window.checked(localStorage.getItem("profile"))</script>');
  signDist(old, '1.3.0', privateKey);
  signDist(next, '1.4.0', privateKey);
  archive(path.join(temp, 'archive'), path.join(temp, 'test.zip'));
  const run = spawnSync(path.join(client, 'node_modules/electron/dist/electron.exe'), [
    '--enable-logging=stderr', '--disable-gpu', '--user-data-dir=' + path.join(temp, 'test-profile'), temp
  ], {
    windowsHide: true, encoding: 'utf8', timeout: 25000,
    env: { ...process.env, APPDATA: temp, LOCALAPPDATA: temp, ELECTRON_ENABLE_LOGGING: '1' }
  });
  assert.equal(run.status, 0, run.stderr || run.stdout || run.error?.message);
  assert.equal(fs.readFileSync(path.join(temp, 'out.txt'), 'utf8'), 'same player');
  assert.equal(fs.existsSync(path.join(temp, '.patch-rollback')), false);
});
