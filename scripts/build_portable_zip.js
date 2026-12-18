// Windows release build. Run with Node from any working directory.
const path = require('node:path');
const fs = require('node:fs');
const { execFileSync } = require('node:child_process');
const crypto = require('node:crypto');
const { signDist, verify } = require('../client/electron/patch.cjs');

const root = path.resolve(__dirname, '..');
const client = path.join(root, 'client');
const electron = path.join(client, 'electron');
const runtime = path.join(client, 'node_modules', 'electron', 'dist');

function signingKey(release) {
  const dir = path.join(release, '.keys');
  const keyPath = path.join(dir, 'publisher.pem');
  if (!fs.existsSync(keyPath)) {
    if (fs.existsSync(path.join(release, 'Naruto_RPG_Windows.zip.json'))) {
      throw new Error('Восстановите прежний ключ из резервной копии: ' + keyPath);
    }
    fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
    const { privateKey } = crypto.generateKeyPairSync('ed25519');
    fs.writeFileSync(keyPath, privateKey.export({ type: 'pkcs8', format: 'pem' }), { mode: 0o600, flag: 'wx' });
    console.log('Сохраните личный ключ издателя отдельно, не передавайте игрокам:', keyPath);
  }
  return crypto.createPrivateKey(fs.readFileSync(keyPath));
}

function buildApp(portable, dist, version, key) {
  fs.cpSync(runtime, portable, { recursive: true });
  fs.rmSync(path.join(portable, 'resources', 'default_app.asar'), { force: true });
  fs.renameSync(path.join(portable, 'electron.exe'), path.join(portable, 'NarutoRPG.exe'));
  const app = path.join(portable, 'resources', 'app');
  const output = path.join(app, 'dist');
  fs.mkdirSync(app);
  fs.cpSync(dist, output, { recursive: true });
  signDist(output, version, key);
  const pub = crypto.createPublicKey(key).export({ type: 'spki', format: 'pem' });
  verify(fs.readFileSync(path.join(output, 'patch-manifest.json')), pub);
  fs.writeFileSync(path.join(app, 'publisher.pem'), pub);
  // Keep the exact old app name and entry URL. Electron uses them for local profiles.
  fs.writeFileSync(path.join(app, 'package.json'), JSON.stringify({
    name: 'naruto-rpg-standalone', main: 'portable.cjs', version
  }));
  for (const name of ['portable.cjs', 'portable-preload.cjs', 'patch.cjs']) {
    fs.copyFileSync(path.join(electron, name), path.join(app, name));
  }
  for (const dep of ['yauzl', 'fd-slicer', 'buffer-crc32', 'pend']) {
    const target = path.join(app, 'node_modules', dep);
    fs.mkdirSync(target, { recursive: true });
    for (const file of ['package.json', 'index.js', 'LICENSE']) {
      fs.copyFileSync(path.join(client, 'node_modules', dep, file), path.join(target, file));
    }
  }
  fs.copyFileSync(path.join(electron, 'naruto_app.ico'), path.join(app, 'icon.ico'));
  fs.writeFileSync(path.join(portable, 'Запуск_Игры.cmd'), '@echo off\r\nstart "" "%~dp0NarutoRPG.exe"\r\n');
  fs.writeFileSync(path.join(portable, 'Инструкция_для_друзей.txt'), [
    'Наруто • Арена шиноби ' + version,
    'Распакуйте ZIP в свою папку с правом записи и запустите NarutoRPG.exe.',
    'Выберите сервер в настройках. Войдите под тем же аккаунтом на том же сервере.',
    'Для обновления завершите бой. В почте скачайте ZIP и выберите «Применить патч».',
    'Укажите скачанный ZIP без распаковки. Игра проверит подпись и перезагрузится.',
    'Если запуск после патча прервётся, закройте игру и откройте заново для отката.'
  ].join('\r\n'));
}

function archive(portable, destination) {
  const tar = path.join(process.env.SystemRoot, 'System32', 'tar.exe');
  execFileSync(tar, ['-a', '-cf', destination, '-C', portable, '.'], { stdio: 'inherit' });
}

async function main() {
  if (process.platform !== 'win32') throw new Error('Для этой сборки требуется Windows 10/11.');
  const { DEFAULT_PATCH_HISTORY } = await import('../client/src/data/gamePatchHistory.js');
  const { OFFICIAL_ONLINE_SERVER } = await import('../client/src/utils/config.js');
  const { version, highlights, title } = DEFAULT_PATCH_HISTORY[0];
  const backend = process.env.VITE_BACKEND_URL || OFFICIAL_ONLINE_SERVER;
  const target = new URL(backend);
  if (target.username || target.password || !['http:', 'https:'].includes(target.protocol)) {
    throw new Error('Недопустимый URL сервера.');
  }
  const release = path.join(root, 'release');
  fs.mkdirSync(release, { recursive: true });
  const zip = path.join(release, 'Naruto_RPG_Windows.zip');
  const work = fs.mkdtempSync(path.join(release, 'build-'));
  const portable = path.join(work, 'Naruto_RPG_Windows');
  const builtZip = path.join(work, 'Naruto_RPG_Windows.zip');
  try {
    console.log('Сборка клиента Windows', version, target.origin);
    const dist = path.join(work, 'dist');
    execFileSync(process.execPath, [path.join(client, 'node_modules/vite/bin/vite.js'), 'build', '--outDir', dist], {
      cwd: client, stdio: 'inherit', env: { ...process.env, VITE_BACKEND_URL: backend }
    });
    buildApp(portable, dist, version, signingKey(release));
    archive(portable, builtZip);
    const sizeBytes = fs.statSync(builtZip).size;
    fs.writeFileSync(builtZip + '.json', JSON.stringify({
      version, sizeBytes, versionName: title, changelog: highlights
    }, null, 2));
    // Never remove existing user directories in release/. Keep old ZIPs for recovery.
    const backup = path.join(release, 'previous-' + Date.now());
    if (fs.existsSync(zip)) {
      fs.mkdirSync(backup);
      fs.copyFileSync(zip, path.join(backup, path.basename(zip)));
      if (fs.existsSync(zip + '.json')) fs.copyFileSync(zip + '.json', path.join(backup, path.basename(zip) + '.json'));
    }
    fs.renameSync(builtZip, zip);
    fs.renameSync(builtZip + '.json', zip + '.json');
    console.log('Готово:', zip, (sizeBytes / 1048576).toFixed(1), 'МБ');
  } finally { fs.rmSync(work, { force: true, recursive: true, maxRetries: 4 }); }
}

if (require.main === module) main().catch(error => { console.error(error); process.exitCode = 1; });
module.exports = { archive, buildApp, signingKey };
