const fs = require('fs');
const path = require('path');
const express = require('express');
const http = require('http');
const assert = require('assert');

const UPDATE_ARCHIVE_NAME = 'Naruto_RPG_Игра_для_Друзей.zip';
const ENCODED_ARCHIVE_NAME = encodeURIComponent(UPDATE_ARCHIVE_NAME);
const DISPOSITION_HEADER = `attachment; filename="Naruto_RPG_Windows.zip"; filename*=UTF-8''${ENCODED_ARCHIVE_NAME}`;

function getUpdateArchivePath() {
  if (process.env.UPDATE_ARCHIVE_PATH && fs.existsSync(process.env.UPDATE_ARCHIVE_PATH)) {
    return process.env.UPDATE_ARCHIVE_PATH;
  }
  const candidates = [
    path.resolve('C:/Users/Acer/Desktop', UPDATE_ARCHIVE_NAME),
    path.join(__dirname, '..', UPDATE_ARCHIVE_NAME),
    path.join(__dirname, '..', 'release', UPDATE_ARCHIVE_NAME),
    path.join(__dirname, '..', 'release', 'Naruto_RPG_Windows.zip'),
    path.join(__dirname, '..', 'Naruto_RPG_Windows.zip'),
    path.join(__dirname, 'public', UPDATE_ARCHIVE_NAME),
    path.join(__dirname, '..', 'client', 'dist', UPDATE_ARCHIVE_NAME)
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  return candidates[0];
}

function serveUpdateArchive(req, res) {
  const archivePath = getUpdateArchivePath();
  if (!fs.existsSync(archivePath)) {
    return res.status(404).json({ error: 'Файл обновления не найден на сервере' });
  }

  let stat;
  try {
    stat = fs.statSync(archivePath);
  } catch (err) {
    console.error('[Update Server] Ошибка чтения метаданных архива:', err.message);
    return res.status(404).json({ error: 'Файл обновления не найден на сервере' });
  }

  const totalSize = stat.size;

  res.setHeader('Content-Type', 'application/zip');
  res.setHeader('Content-Disposition', DISPOSITION_HEADER);
  res.setHeader('Accept-Ranges', 'bytes');
  res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
  res.setHeader('Last-Modified', stat.mtime.toUTCString());
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Range, Content-Type, Accept, Origin');
  res.setHeader('Access-Control-Expose-Headers', 'Content-Range, Content-Length, Content-Disposition, Accept-Ranges');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  const rangeHeader = req.headers.range;
  let start = 0;
  let end = totalSize - 1;
  let isRange = false;

  if (rangeHeader && rangeHeader.startsWith('bytes=')) {
    const rangeSpec = rangeHeader.replace(/bytes=/, '').trim();
    const parts = rangeSpec.split('-');
    if (parts.length === 2) {
      const rawStart = parts[0].trim();
      const rawEnd = parts[1].trim();

      if (rawStart === '' && rawEnd !== '') {
        const suffixLength = parseInt(rawEnd, 10);
        if (!isNaN(suffixLength) && suffixLength > 0) {
          start = Math.max(0, totalSize - suffixLength);
          end = totalSize - 1;
          isRange = true;
        } else {
          res.setHeader('Content-Range', `bytes */${totalSize}`);
          return res.status(416).end();
        }
      } else if (rawStart !== '') {
        const parsedStart = parseInt(rawStart, 10);
        const parsedEnd = rawEnd !== '' ? parseInt(rawEnd, 10) : totalSize - 1;

        if (isNaN(parsedStart) || isNaN(parsedEnd)) {
          isRange = false;
        } else if (parsedStart >= totalSize || parsedStart > parsedEnd || parsedStart < 0) {
          res.setHeader('Content-Range', `bytes */${totalSize}`);
          return res.status(416).end();
        } else {
          start = parsedStart;
          end = Math.min(parsedEnd, totalSize - 1);
          isRange = true;
        }
      }
    }
  }

  if (isRange) {
    const contentLength = (end - start) + 1;
    res.status(206);
    res.setHeader('Content-Range', `bytes ${start}-${end}/${totalSize}`);
    res.setHeader('Content-Length', contentLength);
  } else {
    res.status(200);
    res.setHeader('Content-Length', totalSize);
  }

  if (req.method === 'HEAD') {
    return res.end();
  }

  const streamOptions = isRange ? { start, end } : {};
  const stream = fs.createReadStream(archivePath, streamOptions);

  let isDestroyed = false;
  const safeDestroy = () => {
    if (!isDestroyed) {
      isDestroyed = true;
      if (stream && !stream.destroyed) {
        stream.destroy();
      }
    }
  };

  req.on('close', () => { if (!res.writableEnded) safeDestroy(); });
  res.on('close', () => { if (!res.writableEnded) safeDestroy(); });
  res.on('finish', () => { safeDestroy(); });
  res.on('error', () => { safeDestroy(); });
  stream.on('error', (err) => {
    safeDestroy();
    if (!res.headersSent) {
      res.status(500).end();
    } else {
      res.end();
    }
  });

  return stream.pipe(res);
}

const app = express();

const UPDATE_DOWNLOAD_ROUTES = [
  `/${UPDATE_ARCHIVE_NAME}`,
  encodeURI(`/${UPDATE_ARCHIVE_NAME}`),
  '/api/updates/download',
  `/download/${UPDATE_ARCHIVE_NAME}`,
  encodeURI(`/download/${UPDATE_ARCHIVE_NAME}`),
  '/release/Naruto_RPG_Windows.zip',
  '/Naruto_RPG_Windows.zip'
];

UPDATE_DOWNLOAD_ROUTES.forEach(route => {
  app.get(route, serveUpdateArchive);
  app.head(route, serveUpdateArchive);
  app.options(route, serveUpdateArchive);
});

// Универсальный перехватчик
app.use((req, res, next) => {
  if (req.method !== 'GET' && req.method !== 'HEAD' && req.method !== 'OPTIONS') return next();
  let decodedPath = '';
  try {
    decodedPath = decodeURIComponent(req.path);
  } catch {
    decodedPath = req.path;
  }

  if (
    decodedPath.endsWith('/Naruto_RPG_Игра_для_Друзей.zip') ||
    decodedPath.endsWith('/Naruto_RPG_Windows.zip') ||
    req.path.includes('Naruto_RPG_%D0%98%D0%B3%D1%80%D0%B0_%D0%B4%D0%BB%D1%8F_%D0%94%D1%80%D1%83%D0%B7%D0%B5%D0%B9.zip') ||
    req.path.startsWith('/download/Naruto_RPG') ||
    req.path.endsWith('.zip')
  ) {
    return serveUpdateArchive(req, res);
  }
  next();
});

function makeRequest(options) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => {
        resolve({
          statusCode: res.statusCode,
          headers: res.headers,
          body: Buffer.concat(chunks)
        });
      });
    });
    req.on('error', reject);
    req.end();
  });
}

async function runTests() {
  const port = 4899;
  const server = app.listen(port);
  console.log(`[Test Suite] Server started on port ${port}`);

  try {
    const expectedArchive = getUpdateArchivePath();
    const stats = fs.statSync(expectedArchive);
    const totalSize = stats.size;
    console.log(`[Test Suite] Archive path: ${expectedArchive}, size: ${totalSize} bytes`);

    // Test 1: HEAD request on ASCII route /api/updates/download
    console.log('Testing 1: HEAD /api/updates/download');
    const headRes = await makeRequest({
      hostname: 'localhost',
      port,
      path: '/api/updates/download',
      method: 'HEAD'
    });
    assert.strictEqual(headRes.statusCode, 200, 'HEAD should return 200');
    assert.strictEqual(headRes.headers['content-type'], 'application/zip');
    assert.strictEqual(headRes.headers['accept-ranges'], 'bytes');
    assert.strictEqual(parseInt(headRes.headers['content-length'], 10), totalSize);
    assert(headRes.headers['content-disposition'].includes('filename*=UTF-8\'\'Naruto_RPG_'), 'Content-Disposition should have RFC 5987 filename*');
    assert.strictEqual(headRes.body.length, 0, 'HEAD body must be 0 bytes');
    console.log('  -> PASS: HEAD returns 200, correct headers, 0 body');

    // Test 2: Cyrillic path HEAD
    console.log('Testing 2: HEAD /' + encodeURI(UPDATE_ARCHIVE_NAME));
    const cyrillicHead = await makeRequest({
      hostname: 'localhost',
      port,
      path: '/' + encodeURI(UPDATE_ARCHIVE_NAME),
      method: 'HEAD'
    });
    assert.strictEqual(cyrillicHead.statusCode, 200, 'Cyrillic route should return 200');
    console.log('  -> PASS: Cyrillic route responds with status 200');

    // Test 3: Range request (First 1024 bytes: 0-1023)
    console.log('Testing 3: Range request bytes=0-1023');
    const range1 = await makeRequest({
      hostname: 'localhost',
      port,
      path: '/api/updates/download',
      headers: { range: 'bytes=0-1023' }
    });
    assert.strictEqual(range1.statusCode, 206, 'Range request should return 206');
    assert.strictEqual(range1.headers['content-range'], `bytes 0-1023/${totalSize}`);
    assert.strictEqual(range1.headers['content-length'], '1024');
    assert.strictEqual(range1.body.length, 1024);
    // Compare bytes with disk file
    const fileFd = fs.openSync(expectedArchive, 'r');
    const fileBuf1 = Buffer.alloc(1024);
    fs.readSync(fileFd, fileBuf1, 0, 1024, 0);
    assert(range1.body.equals(fileBuf1), 'Downloaded range bytes must match disk bytes');
    console.log('  -> PASS: Range bytes=0-1023 verified with disk content');

    // Test 4: Range resume from offset (bytes=1048576-2097151: 1MB chunk)
    console.log('Testing 4: Range chunk bytes=1048576-2097151');
    const range2 = await makeRequest({
      hostname: 'localhost',
      port,
      path: '/api/updates/download',
      headers: { range: 'bytes=1048576-2097151' }
    });
    assert.strictEqual(range2.statusCode, 206, 'Chunk range should return 206');
    assert.strictEqual(range2.headers['content-range'], `bytes 1048576-2097151/${totalSize}`);
    assert.strictEqual(range2.headers['content-length'], '1048576');
    assert.strictEqual(range2.body.length, 1048576);
    const fileBuf2 = Buffer.alloc(1048576);
    fs.readSync(fileFd, fileBuf2, 0, 1048576, 1048576);
    assert(range2.body.equals(fileBuf2), 'Chunk bytes must exactly match file at offset 1MB');
    console.log('  -> PASS: 1MB chunk offset matches file');

    // Test 5: Suffix range (bytes=-512: last 512 bytes of file)
    console.log('Testing 5: Suffix range bytes=-512');
    const suffixRange = await makeRequest({
      hostname: 'localhost',
      port,
      path: '/api/updates/download',
      headers: { range: 'bytes=-512' }
    });
    assert.strictEqual(suffixRange.statusCode, 206);
    assert.strictEqual(suffixRange.headers['content-range'], `bytes ${totalSize - 512}-${totalSize - 1}/${totalSize}`);
    assert.strictEqual(suffixRange.headers['content-length'], '512');
    assert.strictEqual(suffixRange.body.length, 512);
    const fileBufSuffix = Buffer.alloc(512);
    fs.readSync(fileFd, fileBufSuffix, 0, 512, totalSize - 512);
    assert(suffixRange.body.equals(fileBufSuffix), 'Suffix range must match end of file');
    console.log('  -> PASS: Suffix range bytes=-512 matches end of file');

    // Test 6: Invalid Range beyond total size -> 416 Range Not Satisfiable
    console.log('Testing 6: Invalid Range (beyond file size)');
    const invalidRange = await makeRequest({
      hostname: 'localhost',
      port,
      path: '/api/updates/download',
      headers: { range: 'bytes=9999999999-9999999999' }
    });
    assert.strictEqual(invalidRange.statusCode, 416, 'Invalid range must return 416');
    assert.strictEqual(invalidRange.headers['content-range'], `bytes */${totalSize}`);
    console.log('  -> PASS: 416 Range Not Satisfiable correctly returned');

    // Test 7: OPTIONS Preflight
    console.log('Testing 7: OPTIONS /api/updates/download');
    const optionsRes = await makeRequest({
      hostname: 'localhost',
      port,
      path: '/api/updates/download',
      method: 'OPTIONS'
    });
    assert.strictEqual(optionsRes.statusCode, 204);
    assert.strictEqual(optionsRes.headers['access-control-allow-origin'], '*');
    console.log('  -> PASS: OPTIONS returns 204 and CORS headers');

    fs.closeSync(fileFd);
    console.log('\n======================================================');
    console.log('>>> ALL 7 SERVER UPDATE & RANGE 206 TESTS PASSED! <<<');
    console.log('======================================================');
  } finally {
    server.close();
  }
}

runTests().catch(err => {
  console.error('Test failed:', err);
  process.exit(1);
});
