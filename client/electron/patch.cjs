// Only signed renderer files are installed. The main process, profiles, local
// settings and server data are outside the replaceable directory.
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { pipeline } = require('node:stream/promises');
const { promisify } = require('node:util');
const yauzl = require('yauzl');

const PREFIX = 'resources/app/dist/';
const MANIFEST = 'patch-manifest.json';
const MAX_BYTES = 512 * 1024 * 1024;
const MAX_FILES = 2048;
const MAX_MANIFEST = 512 * 1024;
const validVersion = value => typeof value === 'string' && /^\d{1,6}\.\d{1,6}\.\d{1,6}$/.test(value);
const hash = data => crypto.createHash('sha256').update(data).digest('hex');

function ensure(ok, message = 'Архив повреждён или несовместим с этой игрой.') {
  if (!ok) throw new Error(message);
}

function safeName(name) {
  ensure(name.length <= 190 && name.split('/').every(part =>
    /^[a-zA-Z0-9_-][a-zA-Z0-9._-]*$/.test(part) && !part.endsWith('.') &&
    !/^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(part)
  ), 'Недопустимый путь в архиве.');
  ensure(/^(index\.html|favicon\.ico|icon\.png|arena\.svg|(?:assets|audio|frames|clans)\/.+\.(?:css|js|png|jpg|webp|svg|mp3|ogg|wav|woff2?|glb|gltf|bin))$/i.test(name),
    'Недопустимый файл в сборке: ' + name);
}

function signDist(dir, version, privateKey) {
  ensure(validVersion(version), 'Укажите версию игры в формате 1.2.3.');
  const files = {};
  let total = 0;
  function walk(prefix) {
    for (const entry of fs.readdirSync(path.join(dir, prefix), { withFileTypes: true })) {
      const name = prefix + entry.name;
      if (entry.isDirectory()) walk(name + '/');
      else {
        ensure(entry.isFile());
        safeName(name);
        const bytes = fs.readFileSync(path.join(dir, name));
        total += bytes.length;
        ensure(total <= MAX_BYTES);
        files[name] = { size: bytes.length, sha256: hash(bytes) };
      }
    }
  }
  walk('');
  ensure(files['index.html'] && Object.keys(files).length <= MAX_FILES);
  const body = JSON.stringify({ format: 'naruto-rpg-client-1', version, files });
  const signature = crypto.sign(null, Buffer.from(body), privateKey).toString('base64');
  const json = JSON.stringify({ body, signature });
  ensure(Buffer.byteLength(json) <= MAX_MANIFEST);
  fs.writeFileSync(path.join(dir, MANIFEST), json, { flag: 'wx' });
}

function verify(json, key) {
  ensure(json.length <= MAX_MANIFEST);
  const { body, signature } = JSON.parse(json);
  ensure(typeof body === 'string' && typeof signature === 'string' &&
    crypto.verify(null, Buffer.from(body), key, Buffer.from(signature, 'base64')),
    'Подпись издателя не подтверждена. Скачайте официальный архив.');
  const manifest = JSON.parse(body);
  ensure(manifest.format === 'naruto-rpg-client-1' && validVersion(manifest.version));
  ensure(manifest.files['index.html'] && Object.keys(manifest.files).length <= MAX_FILES);
  return manifest;
}

function newer(version, current) {
  const previous = current.split('.').map(Number);
  for (const [i, part] of version.split('.').entries()) {
    if (Number(part) !== previous[i]) return Number(part) > previous[i];
  }
  return false;
}

async function stage(zipPath, dir, key, current) {
  ensure(fs.statSync(zipPath).size <= 2 * MAX_BYTES);
  const zip = await promisify(yauzl.open)(zipPath, { lazyEntries: true, autoClose: false });
  try {
    ensure(zip.entryCount <= MAX_FILES + 1024);
    const entries = new Map();
    await new Promise((resolve, reject) => {
      zip.on('error', reject);
      zip.once('end', resolve);
      zip.on('entry', entry => {
        try {
          const name = entry.fileName.replace(/^\.\//, '');
          if (name.startsWith(PREFIX) && !name.endsWith('/')) {
            const rel = name.slice(PREFIX.length);
            if (rel !== MANIFEST) safeName(rel);
            ensure(!entries.has(rel) && !entry.isEncrypted());
            entries.set(rel, entry);
          }
          zip.readEntry();
        } catch (error) { reject(error); }
      });
      zip.readEntry();
    });
    const streamFor = promisify(zip.openReadStream.bind(zip));
    const meta = entries.get(MANIFEST);
    ensure(meta && meta.uncompressedSize <= MAX_MANIFEST, 'Нет подписи обновления. Выберите новый ZIP игры.');
    const chunks = [];
    for await (const chunk of await streamFor(meta)) chunks.push(chunk);
    const json = Buffer.concat(chunks);
    const { version, files } = verify(json, key);
    ensure(newer(version, current), 'Эта или более новая версия уже установлена.');
    ensure(entries.size === Object.keys(files).length + 1);
    let total = 0;
    for (const [name, file] of Object.entries(files)) {
      safeName(name);
      const entry = entries.get(name);
      ensure(entry && file.size === entry.uncompressedSize && (total += file.size) <= MAX_BYTES);
      const target = path.join(dir, name);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      const digest = crypto.createHash('sha256');
      const stream = await streamFor(entry);
      stream.on('data', chunk => digest.update(chunk));
      await pipeline(stream, fs.createWriteStream(target, { flags: 'wx' }));
      ensure(digest.digest('hex') === file.sha256, 'Файл обновления повреждён. Скачайте архив повторно.');
    }
    fs.writeFileSync(path.join(dir, MANIFEST), json, { flag: 'wx' });
    return version;
  } finally { zip.close(); }
}

// Both renames stay on one volume. A backup persists until React renders.
// A crash mid-install is detected on the next launch.
const liveDir = root => path.join(root, 'dist');
const backupDir = root => path.join(root, '.patch-rollback');
const removeStage = dir => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 4 });

function recover(root) {
  const backup = backupDir(root);
  if (!fs.existsSync(backup)) return false;
  const live = liveDir(root);
  if (fs.existsSync(live)) {
    const rejected = fs.mkdtempSync(path.join(root, '.patch-failed-'));
    fs.renameSync(live, path.join(rejected, 'dist'));
    fs.renameSync(backup, live);
    removeStage(rejected);
  } else fs.renameSync(backup, live);
  return true;
}

function commit(root) {
  // Atomically demote the backup before removing any of its files.
  const trash = fs.mkdtempSync(path.join(root, '.patch-old-'));
  fs.renameSync(backupDir(root), path.join(trash, 'dist'));
  removeStage(trash);
}

async function apply(root, zipPath, key) {
  const live = liveDir(root);
  const backup = backupDir(root);
  ensure(!fs.existsSync(backup), 'Перезапустите игру до следующего обновления.');
  const current = verify(fs.readFileSync(path.join(live, MANIFEST)), key).version;
  const dir = fs.mkdtempSync(path.join(root, '.patch-new-'));
  try {
    const version = await stage(zipPath, dir, key, current);
    fs.renameSync(live, backup);
    try { fs.renameSync(dir, live); }
    catch (error) {
      fs.renameSync(backup, live);
      throw error;
    }
    return version;
  } finally { removeStage(dir); }
}

module.exports = { signDist, apply, recover, commit, verify, newer };
