const battleState=require('./battleState');
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const aiController = require('./aiController');
const rulesManager = require('./rulesManager');
const storageManager = require('./storageManager');
const corridor = require('./corridor');
const { formatCanonicalMarkdownCard } = require('./fighterCardFormatter');
const { validateArsenalPrerequisites,previewAction } = require('./tacticalCombatEngine');

const app = express();
app.use(cors());
app.use(express.json({ limit: '2mb' }));

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

// ==========================================
// ОБРАБОТЧИКИ ЖИЗНЕННОГО ЦИКЛА ПРОЦЕССА И СЕРВЕРА
// ==========================================
process.on('uncaughtException', (err, origin) => {
  const timestamp = new Date().toISOString();
  console.error(`[${timestamp}] [CRITICAL Uncaught Exception] (origin: ${origin || 'unknown'}):`, err && err.stack ? err.stack : err);
});

process.on('unhandledRejection', (reason, promise) => {
  const timestamp = new Date().toISOString();
  console.error(`[${timestamp}] [CRITICAL Unhandled Rejection]:`, reason && reason.stack ? reason.stack : reason);
});

let isShuttingDown = false;
function gracefulShutdown(signal) {
  if (isShuttingDown) return;
  isShuttingDown = true;
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] [SHUTDOWN] Получен сигнал ${signal}. Начинается плавное завершение работы сервера...`);

  try {
    io.emit('server_restarting', { message: 'Сервер перезагружается...' });
  } catch (err) {
    console.error(`[${timestamp}] [SHUTDOWN] Ошибка отправки уведомления сокетам:`, err);
  }

  const forceExitTimeout = setTimeout(() => {
    console.warn(`[${new Date().toISOString()}] [SHUTDOWN] Принудительное завершение по таймауту.`);
    process.exit(1);
  }, 5000);
  forceExitTimeout.unref();

  try {
    io.close(() => {
      console.log(`[${new Date().toISOString()}] [SHUTDOWN] Socket.IO соединения закрыты.`);
    });
  } catch (err) {
    console.error(`[${new Date().toISOString()}] [SHUTDOWN] Ошибка закрытия Socket.IO:`, err);
  }

  if (server.listening) {
    server.close((err) => {
      if (err) {
        console.error(`[${new Date().toISOString()}] [SHUTDOWN] Ошибка закрытия HTTP сервера:`, err);
        process.exit(1);
      }
      console.log(`[${new Date().toISOString()}] [SHUTDOWN] HTTP сервер успешно остановлен.`);
      process.exit(0);
    });
  } else {
    process.exit(0);
  }
}

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

// Статическая раздача аудиофайлов (поддерживает server/public/audio, client/dist/audio и client/public/audio)
app.use('/audio', express.static(path.join(__dirname, 'public/audio')));
const clientDistAudio = path.join(__dirname, '..', 'client', 'dist', 'audio');
if (fs.existsSync(clientDistAudio)) {
  app.use('/audio', express.static(clientDistAudio));
}
const clientPublicAudio = path.join(__dirname, '..', 'client', 'public', 'audio');
if (fs.existsSync(clientPublicAudio)) {
  app.use('/audio', express.static(clientPublicAudio));
}

// Статическая раздача 3D CGI рамок профиля и клановых гербов
const clientPublicFrames = path.join(__dirname, '..', 'client', 'public', 'frames');
if (fs.existsSync(clientPublicFrames)) {
  app.use('/frames', express.static(clientPublicFrames));
}
const clientDistFrames = path.join(__dirname, '..', 'client', 'dist', 'frames');
if (fs.existsSync(clientDistFrames)) {
  app.use('/frames', express.static(clientDistFrames));
}
const clientPublicClans = path.join(__dirname, '..', 'client', 'public', 'clans');
if (fs.existsSync(clientPublicClans)) {
  app.use('/clans', express.static(clientPublicClans));
}
const clientDistClans = path.join(__dirname, '..', 'client', 'dist', 'clans');
if (fs.existsSync(clientDistClans)) {
  app.use('/clans', express.static(clientDistClans));
}

// Статическая раздача собранного клиента (для деплоя на Render / Docker)
const clientDistPath = path.join(__dirname, '..', 'client', 'dist');
if (fs.existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath, {
    setHeaders: (res, filePath) => {
      if (filePath.endsWith('index.html')) {
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
        res.setHeader('Pragma', 'no-cache');
        res.setHeader('Expires', '0');
      }
    }
  }));
}

// ==========================================
// СИСТЕМА ДОСТАВКИ И РАЗДАЧИ ОБНОВЛЕНИЙ ИГРЫ
// ==========================================
const UPDATE_ARCHIVE_NAME = 'Naruto_RPG_Игра_для_Друзей.zip';
const ENCODED_ARCHIVE_NAME = encodeURIComponent(UPDATE_ARCHIVE_NAME);
const DISPOSITION_HEADER = `attachment; filename="Naruto_RPG_Windows.zip"; filename*=UTF-8''${ENCODED_ARCHIVE_NAME}`;

function isValidZipArchive(filePath) {
  try {
    if (!fs.existsSync(filePath)) return false;
    const stat = fs.statSync(filePath);
    if (!stat.isFile() || stat.size < 1024) return false;
    const fd = fs.openSync(filePath, 'r');
    const buf = Buffer.alloc(4);
    try {
      const read = fs.readSync(fd, buf, 0, 4, 0);
      if (read < 4) return false;
      // ZIP local file header magic bytes: PK\x03\x04
      return buf[0] === 0x50 && buf[1] === 0x4b && buf[2] === 0x03 && buf[3] === 0x04;
    } finally {
      fs.closeSync(fd);
    }
  } catch {
    return false;
  }
}

// Публикуются только явно подготовленные сборки с метаданными того же размера.
// Рабочий стол и пользовательские папки никогда не служат источником загрузок.
function readUpdatePackage() {
  const archivePath = process.env.UPDATE_ARCHIVE_PATH ||
    path.join(__dirname, '..', 'release', 'Naruto_RPG_Windows.zip');
  try {
    if (!isValidZipArchive(archivePath)) return null;
    const stat = fs.statSync(archivePath);
    const info = JSON.parse(fs.readFileSync(archivePath + '.json', 'utf8'));
    if (!/^\d+\.\d+\.\d+$/.test(info.version) || info.sizeBytes !== stat.size) return null;
    return { archivePath, stat, info };
  } catch { return null; }
}

function extractFromVersion(input) {
  if (!input) return null;
  if (typeof input === 'object') {
    if (input.fromVersion) return String(input.fromVersion).trim();
    if (input.query && input.query.fromVersion) return String(input.query.fromVersion).trim();
    if (input.clientVersion) return String(input.clientVersion).trim();
    if (input.currentVersion) return String(input.currentVersion).trim();
    if (input.version) return String(input.version).trim();
    return null;
  }
  if (typeof input === 'string') {
    let str = input.trim();
    if (str.includes('fromVersion=')) {
      if (str.startsWith('?')) str = str.slice(1);
      const params = new URLSearchParams(str);
      return params.get('fromVersion') || null;
    }
    return str;
  }
  return null;
}

function getLatestUpdatePayload(fromVersion = null) {
  const bundle = readUpdatePackage();
  const cleanFrom = extractFromVersion(fromVersion);
  if (bundle) {
    const { info, stat } = bundle;
    if (storageManager.compareVersions(info.version, storageManager.getLatestRelease().version) > 0) {
      storageManager.saveRelease({
        version: info.version, versionName: info.versionName || 'Обновление игры',
        releaseDate: stat.mtime.toISOString().slice(0, 10),
        archiveName: UPDATE_ARCHIVE_NAME, critical: false,
        changelog: Array.isArray(info.changelog) ? info.changelog.filter(line => typeof line === 'string') : []
      });
    }
  }
  const rollup = storageManager.getCumulativeUpdates(cleanFrom);
  const latestRelease = rollup.latestRelease;
  const available = !!bundle && latestRelease.version === bundle.info.version;
  const sizeBytes = available ? bundle.stat.size : 0;
  const sizeMb = available ? (sizeBytes / (1024 * 1024)).toFixed(2) + ' МБ' : null;

  return {
    available,
    version: latestRelease.version,
    versionName: latestRelease.versionName,
    releaseDate: latestRelease.releaseDate,
    archiveName: latestRelease.archiveName || UPDATE_ARCHIVE_NAME,
    downloadUrl: `/${latestRelease.archiveName || UPDATE_ARCHIVE_NAME}`,
    directApiUrl: '/api/updates/download',
    sizeBytes,
    sizeMb,
    critical: latestRelease.critical ?? true,
    changelog: latestRelease.changelog || [],
    // Task 3: Cumulative update tracking & version rollups
    fromVersion: rollup.fromVersion,
    missedCount: rollup.missedCount,
    missedVersions: rollup.missedVersions,
    cumulativeChangelog: rollup.cumulativeChangelog,
    cumulativeUpdates: rollup.cumulativeUpdates,
    hasUpdate: available && rollup.hasUpdate
  };
}

function serveUpdateArchive(req, res) {
  const bundle = readUpdatePackage();
  if (!bundle) return res.status(404).json({ error: 'Пакет обновления пока недоступен' });
  const { archivePath, stat, info } = bundle;
  if ((req.query.version && req.query.version !== info.version) ||
      storageManager.compareVersions(info.version, storageManager.getLatestRelease().version) < 0) {
    return res.status(409).json({ error: 'Версия пакета изменилась' });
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
          // Некорректный диапазон: отдаем полный файл со статусом 200
          isRange = false;
        } else if (parsedStart >= totalSize || parsedStart > parsedEnd || parsedStart < 0) {
          // Диапазон за пределами допустимого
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

  // Для HEAD-запросов поток чтения не создается — завершаем ответ заголовками
  if (req.method === 'HEAD') {
    return res.end();
  }

  // Создаем стрим для чтения указанного диапазона или всего файла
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

  // Перехват прерывания скачивания клиентом (закрытие вкладки / отмена запроса / обрыв связи)
  req.on('close', () => {
    if (!res.writableEnded) {
      safeDestroy();
    }
  });

  res.on('close', () => {
    if (!res.writableEnded) {
      safeDestroy();
    }
  });

  res.on('finish', () => {
    safeDestroy();
  });

  res.on('error', (err) => {
    console.warn('[Update Server] Ошибка клиентского соединения:', err.message);
    safeDestroy();
  });

  stream.on('error', (err) => {
    console.error('[Update Server] Ошибка чтения потока архива:', err.message);
    safeDestroy();
    if (!res.headersSent) {
      res.status(500).end();
    } else {
      res.end();
    }
  });

  return stream.pipe(res);
}

// REST эндпоинты обновления
app.get('/api/updates/latest', (req, res) => {
  const fromVersion = req.query.fromVersion || req.query.clientVersion || null;
  res.json(getLatestUpdatePayload(fromVersion));
});

// Получить полную историю всех релизов игры
app.get(['/api/updates/releases', '/api/updates/history'], (req, res) => {
  res.json(storageManager.getAllReleases());
});

function isPublisher(data) {
  const email = data?.senderEmail || data?.email;
  return storageManager.isDeveloper(email) &&
    storageManager.verifySession({ email, sessionToken: data.sessionToken }).success;
}

function deliverUpdate(target, payload) {
  target.emit('latest_update_info', payload);
  if (payload.hasUpdate) target.emit('game_update_available', payload);
  target.emit('update_badge_notification', {
    hasUpdate: payload.hasUpdate, version: payload.version,
    archiveName: payload.archiveName, downloadUrl: payload.downloadUrl,
    sizeBytes: payload.sizeBytes, title: payload.versionName, missedCount: payload.missedCount
  });
}

function broadcastUpdate(data) {
  if (!isPublisher(data)) return { error: 'Войдите в аккаунт создателя на сервере.' };
  const update = getLatestUpdatePayload();
  if (!update.available) return { error: 'Пакет обновления пока недоступен.' };
  deliverUpdate(io, update);
  return { success: true, update, clientsNotified: io.engine?.clientsCount || 0 };
}

app.post('/api/updates/broadcast', (req, res) => {
  const result = broadcastUpdate(req.body);
  res.status(result.error ? 403 : 200).json(result);
});

// Прямая и гарантированная раздача архива обновления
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

// Загрузка базы дзюцу
let jutsuDatabase = [];
try {
  const jutsuPath = path.join(__dirname, 'jutsuData.json');
  jutsuDatabase = JSON.parse(fs.readFileSync(jutsuPath, 'utf-8'));
} catch (e) {
  console.warn('Не удалось загрузить jutsuData.json:', e.message);
}

// REST эндпоинт для списка дзюцу (всегда актуальный срез 248 техник)
app.get('/api/jutsu', (req, res) => {
  try {
    const freshData = JSON.parse(fs.readFileSync(path.join(__dirname, 'jutsuData.json'), 'utf-8'));
    res.json(freshData);
  } catch (e) {
    res.json(jutsuDatabase);
  }
});

// REST эндпоинт для списка версий правил (динамическое обнаружение 0.3.2, 0.3.3, 0.3.4 и т.д.)
app.get('/api/rules/versions', (req, res) => {
  res.json(rulesManager.getAvailableRuleVersions());
});

// REST эндпоинт для загрузки Markdown правил игры
app.get('/api/rules/:version', (req, res) => {
  const version = req.params.version;
  try { res.json({version, content: rulesManager.getRulesContent(version)}); }
  catch { res.status(404).json({error:'Правила этой версии недоступны'}); }
});

app.post('/api/rules/upload', (req, res) => {
  if (!process.env.RULES_ADMIN_TOKEN || req.get('Authorization') !== 'Bearer ' + process.env.RULES_ADMIN_TOKEN)
    return res.status(403).json({error:'Загрузка доступна администратору сервера'});
  try {
    const { fileName, content } = req.body || {};
    res.json({success:true,info:rulesManager.saveNewRuleFile(fileName, content)});
  } catch (error) { res.status(400).json({error:error.message}); }
});

corridor.install(app);

// REST эндпоинт для Google OAuth 2.0 (криптографическая верификация ID токена через Google)
app.post('/api/auth/google', async (req, res) => {
  try {
    const { credential } = req.body || {};
    if (!credential || typeof credential !== 'string') {
      return res.status(400).json({ error: 'credential обязателен' });
    }
    const parts = credential.split('.');
    if (parts.length !== 3 || !parts[2]) {
      return res.status(400).json({ error: 'Неверный формат подписанного JWT' });
    }
    const verifyRes = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`, {
      signal: AbortSignal.timeout(8000)
    });
    if (!verifyRes.ok) {
      return res.status(401).json({ error: 'Google OAuth токен отклонён или просрочен' });
    }
    const payload = await verifyRes.json();
    if (!payload || !payload.email || payload.email_verified !== 'true') {
      return res.status(401).json({ error: 'Неподтверждённый Google аккаунт' });
    }
    if (process.env.GOOGLE_CLIENT_ID && payload.aud !== process.env.GOOGLE_CLIENT_ID) {
      return res.status(401).json({ error: 'Несовпадение Client ID токена Google' });
    }
    const user = storageManager.saveUser({
      sub: payload.sub,
      email: payload.email,
      name: payload.name,
      picture: payload.picture
    });
    res.json({ success: true, user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// REST эндпоинты для системы уровней и рангов шиноби
app.get('/api/user/profile/:identifier', (req, res) => {
  const profile = storageManager.getUserProfile(req.params.identifier);
  res.json(profile || {
    level: 1,
    currentWinsInLevel: 0,
    winsRequiredForNextLevel: 1,
    progressPercent: 0,
    rank: storageManager.getShinobiRank(1),
    stats: {
      pvp: { battlesPlayed: 0, battlesWon: 0, battlesLost: 0, winrate: 0 },
      ai: { battlesPlayed: 0, battlesWon: 0, battlesLost: 0, winrate: 0 }
    }
  });
});

app.post('/api/user/profile', (req, res) => {
  const { email, name, sessionToken } = req.body || {};
  const identifier = email || name;
  if (!storageManager.verifyWriteAccess(identifier, sessionToken)) {
    return res.status(401).json({ success: false, error: 'Требуется действующая сессия для изменения защищённого профиля.' });
  }
  const profile = storageManager.saveUser(req.body);
  res.json({ success: true, profile });
});

// Синхронизация всех данных аккаунта по почте
app.post('/api/user/sync', (req, res) => {
  const { email, name, sessionToken } = req.body || {};
  const identifier = email || name;
  if (!storageManager.verifyWriteAccess(identifier, sessionToken)) {
    return res.status(401).json({ success: false, error: 'Требуется действующая сессия для синхронизации профиля.' });
  }
  const profile = storageManager.saveUser(req.body);
  res.json({ success: true, profile });
});

// Регистрация нового аккаунта с подтверждением пароля
app.post('/api/user/register', (req, res) => {
  const result = storageManager.registerUser(req.body || {});
  if (result.error) {
    return res.status(400).json(result);
  }
  res.json(result);
});

// Вход по почте и паролю с проверкой хеша
app.post('/api/user/login', (req, res) => {
  const result = storageManager.loginUser(req.body || {});
  if (result.error) {
    return res.status(400).json(result);
  }
  res.json(result);
});

// Проверка и восстановление активной сессии
app.post('/api/user/verify-session', (req, res) => {
  const result = storageManager.verifySession(req.body || {});
  res.json(result);
});

// Сохранение настроек оформления (тема, фон, громкость) на сервере
app.post('/api/user/theme-settings', (req, res) => {
  const result = storageManager.saveThemeSettings(req.body || {});
  res.json(result);
});

// Смена и персональное закрепление никнейма за шиноби
app.post('/api/user/change-name', (req, res) => {
  const result = storageManager.changePlayerName(req.body || {});
  if (result.error) {
    return res.status(400).json(result);
  }
  res.json(result);
});

// Системные оповещения Создателя игры (Кирилла)
app.get('/api/system/announcements', (req, res) => {
  res.json(storageManager.getSystemAnnouncements());
});

function publishAnnouncement(data) {
  if (!isPublisher(data)) return { error: 'Войдите в аккаунт создателя на сервере.' };
  const update = data.hasUpdate || data.updateData ? getLatestUpdatePayload() : null;
  if (update && (!update.available || (data.updateData?.version && data.updateData.version !== update.version))) {
    return { error: 'Архив недоступен или изменился. Проверьте версию перед отправкой.' };
  }
  const result = storageManager.saveSystemAnnouncement({
    ...data, hasUpdate: !!update, updateData: update && {
      version: update.version, size: update.sizeMb, archiveName: update.archiveName,
      downloadUrl: '/api/updates/download'
    }
  });
  if (result.error || result.deduplicated) return result;
  io.emit('system_announcement', result.announcement);
  if (update) deliverUpdate(io, update);
  return result;
}

app.post('/api/system/announcement', (req, res) => {
  const result = publishAnnouncement(req.body);
  res.status(result.error ? 403 : 200).json(result);
});

// REST эндпоинты для истории боев и летописей (постоянное хранилище)
app.get('/api/battles', (req, res) => {
  res.json(storageManager.getBattleRecords());
});

app.get('/api/battles/:id', (req, res) => {
  const battle = storageManager.getBattleById(req.params.id);
  if (!battle) return res.status(404).json({ error: 'Бой не найден' });
  res.json(battle);
});

// REST эндпоинты для Зала Славы, Друзей и Сообщений
app.get('/api/leaderboard', (req, res) => {
  const filter = req.query.filter || 'global';
  const user = req.query.user || null;
  res.json(storageManager.getLeaderboard(filter, user));
});

app.get('/api/users/search', (req, res) => {
  const q = req.query.q || '';
  const exclude = req.query.exclude || '';
  res.json(storageManager.searchUsers(q, exclude));
});

app.get('/api/friends/:identifier', (req, res) => {
  res.json(storageManager.getFriendsList(req.params.identifier));
});

app.post('/api/friends/add', (req, res) => {
  const { userKey, friendKey } = req.body;
  const ok = storageManager.addFriend(userKey, friendKey);
  res.json({ success: ok });
});

app.post('/api/friends/remove', (req, res) => {
  const { userKey, friendKey } = req.body;
  const ok = storageManager.removeFriend(userKey, friendKey);
  res.json({ success: ok });
});

app.get('/api/messages/:userA/:userB', (req, res) => {
  res.json(storageManager.getDirectMessages(req.params.userA, req.params.userB));
});

app.post('/api/messages', (req, res) => {
  const saved = storageManager.saveDirectMessage(req.body);
  res.json({ success: Boolean(saved), message: saved });
});

// ==========================================
// КЛАНОВАЯ СИСТЕМА КОНОХИ (REST API)
// ==========================================
app.post('/api/clans/create', (req, res) => {
  const result = storageManager.createClan(req.body);
  res.json(result);
});

app.get('/api/clans/my/:userKey', (req, res) => {
  const clan = storageManager.getUserClan(req.params.userKey);
  res.json({ clan });
});

app.get('/api/clans/leaderboard', (req, res) => {
  const leaderboard = storageManager.getClanLeaderboard();
  res.json(leaderboard);
});

app.get('/api/clans/:clanId', (req, res) => {
  const clan = storageManager.getClan(req.params.clanId);
  res.json(clan);
});

app.post('/api/clans/update', (req, res) => {
  const result = storageManager.updateClan(req.body);
  res.json(result);
});

app.post('/api/clans/invite', (req, res) => {
  const result = storageManager.inviteUserToClan(req.body);
  if (result.success && result.invite) {
    const targetSocketId = onlineUsers.get(String(result.invite.toUserKey).toLowerCase());
    if (targetSocketId) {
      io.to(targetSocketId).emit('clan_invite_received', result.invite);
    }
  }
  res.json(result);
});

app.post('/api/clans/respond-invite', (req, res) => {
  const result = storageManager.respondClanInvite(req.body);
  if (result.success && result.accepted) {
    io.to(`clan_${req.body.clanId}`).emit('clan_updated', result.clan);
  }
  res.json(result);
});

app.post('/api/clans/leave', (req, res) => {
  const result = storageManager.leaveClan(req.body);
  if (result.success) {
    io.to(`clan_${req.body.clanId}`).emit('clan_member_left', { userKey: req.body.userKey });
  }
  res.json(result);
});

app.post('/api/clans/disband', (req, res) => {
  const result = storageManager.disbandClan(req.body);
  if (result.success) {
    io.to(`clan_${req.body.clanId}`).emit('clan_disbanded', { clanId: req.body.clanId });
  }
  res.json(result);
});

app.get('/api/clans/:clanId/messages', (req, res) => {
  res.json(storageManager.getClanMessages(req.params.clanId));
});

app.post('/api/clans/:clanId/messages', (req, res) => {
  const saved = storageManager.saveClanMessage({
    clanId: req.params.clanId,
    fromKey: req.body.fromKey,
    fromName: req.body.fromName,
    text: req.body.text
  });
  if (saved) {
    io.to(`clan_${req.params.clanId}`).emit('clan_message_received', saved);
  }
  res.json({ success: Boolean(saved), message: saved });
});

// REST эндпоинт для списка каноничных ботов (Саске, Итачи, Минато, Наруто, Какаши)
const { BOTS, getBot, getRandomBot, getAllBotsList, cloneBotCharacter } = require('./botCharacters');
app.get('/api/bots', (req, res) => {
  res.json(getAllBotsList());
});

// Импорт детального генератора персонажей с клановыми техниками, додзюцу и балансировщиком силы
const { generateCharacter, balanceCharacters } = require('./clanTemplates');

// Хранилище комнат в оперативной памяти
const rooms = new Map();

// Эндпоинт мониторинга состояния и жизненного цикла сервера
app.get('/api/health', (req, res) => {
  res.json({
    status: 'HEALTHY',
    uptime: process.uptime(),
    activeSockets: io.sockets.sockets.size,
    activeRooms: rooms.size,
    memoryUsage: process.memoryUsage()
  });
});

function clearRoomTimers(room) {
  if (room && room.disconnectTimers) {
    for (const timer of room.disconnectTimers.values()) {
      clearTimeout(timer);
    }
    room.disconnectTimers.clear();
  }
}

function cleanupRoomIfEmpty(roomId) {
  const room = rooms.get(roomId);
  if (!room) return true;

  // Если комната в ЛОББИ или ЗАВЕРШЕНА, чистим ботов
  if (room.status === 'LOBBY' || room.status === 'FINISHED') {
    for (const [pId, p] of room.players.entries()) {
      if (p.isBot) {
        room.players.delete(pId);
      }
    }
  }

  const humanPlayers = Array.from(room.players.values()).filter(p => !p.isBot);
  const connectedHumans = humanPlayers.filter(p => p.isConnected);

  // В ЛОББИ: если нет ни одного живого человека — сборка мусора
  if (room.status === 'LOBBY' && humanPlayers.length === 0) {
    clearRoomTimers(room);
    corridor.close(room);
    rooms.delete(roomId);
    console.log(`[Room GC] Пустая комната лобби [${roomId}] удалена из памяти. Всего активных комнат: ${rooms.size}`);
    return true;
  }

  // В БОЮ: если комната полностью покинута всеми людьми (все вышли)
  if (humanPlayers.length === 0) {
    clearRoomTimers(room);
    corridor.close(room);
    rooms.delete(roomId);
    console.log(`[Room GC] Заброшенная комната боя [${roomId}] удалена из памяти. Всего активных комнат: ${rooms.size}`);
    return true;
  }

  return false;
}

function migrateHost(room) {
  if (!room) return null;

  // Проверяем: валиден ли текущий хост
  const currentHost = room.players.get(room.hostPlayerId);
  if (currentHost && !currentHost.isBot && currentHost.isConnected) {
    return currentHost;
  }

  // Ищем следующего активного подключенного человека
  const activeHumans = Array.from(room.players.values()).filter(p => !p.isBot && p.isConnected);

  if (activeHumans.length > 0) {
    const newHost = activeHumans[0];
    for (const p of room.players.values()) {
      p.isHost = (p.id === newHost.id);
    }
    room.hostPlayerId = newHost.id;
    room.hostId = newHost.socketId;

    console.log(`[Host Migration] Комната [${room.roomId}]: Новым хостом назначен ${newHost.name} (${newHost.id})`);

    io.to(room.roomId).emit('host_migrated', {
      newHostPlayerId: newHost.id,
      newHostName: newHost.name,
      newHostSocketId: newHost.socketId
    });

    io.to(room.roomId).emit('system_message', {
      text: `👑 Полномочия хоста арены перешли к шиноби ${newHost.name}!`
    });

    return newHost;
  }

  // Если подключенных людей нет, но в бою есть отключенные игроки
  const remainingHumans = Array.from(room.players.values()).filter(p => !p.isBot);
  if (remainingHumans.length > 0) {
    const fallbackHost = remainingHumans[0];
    for (const p of room.players.values()) {
      p.isHost = (p.id === fallbackHost.id);
    }
    room.hostPlayerId = fallbackHost.id;
    room.hostId = fallbackHost.socketId;
    return fallbackHost;
  }

  room.hostPlayerId = null;
  room.hostId = null;
  return null;
}

function getConnectedHumanCount(room) {
  let count = 0;
  for (const p of room.players.values()) {
    if (p.isConnected && !p.isBot) {
      count++;
    }
  }
  return count;
}

function distinguishNames(room) {
  const taken = new Set();
  for (const p of room.players.values()) {
    const base = String(p.name).replace(/[\r\n\t]/g,' ').trim().slice(0,48) || 'Шиноби';
    let name = base, i = 1;
    while (taken.has(name.toLowerCase())) name = base + ' · ' + (++i);
    p.name = name;
    taken.add(name.toLowerCase());
  }
}

function buildRoomState(room) {
  const max = room.battleMode === '2v2' ? 4 : 2;
  const connectedHumans = getConnectedHumanCount(room);
  const activeCount = room.status === 'BATTLE' && room.isBotBattle
    ? (room.battleMode === '2v2' ? 4 : 2)
    : Math.min(room.players.size, max);

  const playersList = Array.from(room.players.values()).map(p => ({
    id: p.id,
    name: p.name,
    team: p.team || 'blue',
    isHost: Boolean(p.isHost || (room.hostPlayerId === p.id)),
    isBot: Boolean(p.isBot),
    isConnected: Boolean(p.isConnected),
    avatar: p.avatar || '🍥',
    frameId: p.frameId || 'frame_academy'
  }));

  return {
    roomId: room.roomId,
    hostPlayerId: room.hostPlayerId,
    hostSocketId: room.hostId,
    gameVersion: room.gameVersion,
    battleMode: room.battleMode || '1v1',
    isResolving: room.isResolving,
    scene: room.status==='LOBBY'?null:room.ending||battleState.frame(room),
    playerCount: activeCount,
    maxPlayers: max,
    status: room.status,
    isBotBattle: !!room.isBotBattle,
    ...corridor.status(room),

    playersList
  };
}

function getOrCreateRoom(roomId) {
  if (!rooms.has(roomId)) {
    const defaultVersion = '0.3.3';
    const initialTerrain = aiController.getRandomTerrain();
    rooms.set(roomId, {
      roomId,
      hostId: null,
      hostPlayerId: null,
      gameVersion: defaultVersion,
      battleMode: '1v1', // '1v1' | '2v2'
      isCorridorActive: false,
      corridorHost: null,
      systemPrompt: aiController.loadPromptForVersion(defaultVersion), // Предзагрузка правил
      status: 'LOBBY',
      players: new Map(),
      pendingActions: new Map(),
      roundNumber: 1,
      distance: initialTerrain.startDistance || 35, // Стартовая дистанция в метрах по Разделу 5
      terrain: initialTerrain,
      chronicle: [],
      isResolving: false,
      disconnectTimers: new Map(),
    });
  }
  return rooms.get(roomId);
}


const onlineUsers = new Map(); // identifier -> socketId

io.on('connection', (socket) => {
  console.log(`[Socket.io] Клиент подключился: ${socket.id}`);

  // Мгновенная доставка обновления шиноби каждому новому или переподключившемуся игроку (late-joiners)
  try {
    const handshakeFromVersion = extractFromVersion(socket.handshake?.query);
    const latestUpdate = getLatestUpdatePayload(handshakeFromVersion);
    deliverUpdate(socket, latestUpdate);
  } catch (err) {
    console.warn('[Socket.io] Ошибка отправки update_info:', err.message);
  }

  // Запрос информации о последнем обновлении / кумулятивных изменениях
  socket.on('latest_update_info', (data, callback) => {
    try {
      const fromVer = extractFromVersion(data);
      const payload = getLatestUpdatePayload(fromVer);
      socket.emit('latest_update_info', payload);
      if (typeof callback === 'function') callback(payload);
    } catch (err) {
      console.error('[Socket latest_update_info Error]:', err);
      if (typeof callback === 'function') callback({ error: err.message });
    }
  });

  socket.on('get_latest_update', (data, callback) => {
    try {
      const fromVer = extractFromVersion(data);
      const payload = getLatestUpdatePayload(fromVer);
      socket.emit('latest_update_info', payload);
      if (typeof callback === 'function') callback(payload);
    } catch (err) {
      if (typeof callback === 'function') callback({ error: err.message });
    }
  });

  // Броадкаст обновления от Хоста или Создателя
  socket.on('broadcast_game_update', (data, callback) => {
    const result = broadcastUpdate(data);
    if (typeof callback === 'function') callback(result);
  });

  // Запрос проверки наличия обновлений
  socket.on('check_game_update', (clientVersion, callback) => {
    const fromVer = extractFromVersion(clientVersion);
    const payload = getLatestUpdatePayload(fromVer);
    const hasUpdate = payload.hasUpdate;
    deliverUpdate(socket, payload);
    if (typeof callback === 'function') {
      callback({
        hasUpdate,
        currentVersion: fromVer || null,
        latestVersion: payload.version,
        missedCount: payload.missedCount,
        cumulativeChangelog: payload.cumulativeChangelog,
        update: payload
      });
    }
  });

  // Регистрация активного шиноби в сети
  socket.on('register_shinobi', ({ identifier }) => {
    if (identifier) {
      const key = String(identifier).trim().toLowerCase();
      onlineUsers.set(key, socket.id);
      io.emit('online_users_updated', Array.from(onlineUsers.keys()));
      console.log(`[Online] Шиноби ${key} в сети (socket: ${socket.id})`);
    }
  });

  // Системное оповещение от Создателя игры (Кирилла)
  socket.on('broadcast_system_announcement', (payload, callback) => {
    const result = publishAnnouncement(payload);
    if (typeof callback === 'function') callback(result);
  });

  // Отправка личного сообщения другу
  socket.on('send_direct_message', ({ from, to, text, inviteData }) => {
    const saved = storageManager.saveDirectMessage({ from, to, text, inviteData });
    if (saved) {
      socket.emit('direct_message_sent', saved);
      const targetSocketId = onlineUsers.get(String(to).trim().toLowerCase());
      if (targetSocketId) {
        io.to(targetSocketId).emit('receive_direct_message', saved);
      }
    }
  });

  // Запрос истории личных сообщений
  socket.on('get_direct_messages', ({ userA, userB }) => {
    const list = storageManager.getDirectMessages(userA, userB);
    socket.emit('direct_messages_history', { userB, messages: list });
  });

  // ==========================================
  // КЛАНОВЫЕ СОКЕТЫ (ЗАКРЫТЫЙ ЧАТ И СОБЫТИЯ)
  // ==========================================
  socket.on('join_clan_room', ({ clanId }) => {
    if (clanId) {
      socket.join(`clan_${clanId}`);
      console.log(`[ClanSocket] Клиент ${socket.id} вошел в закрытый канал clan_${clanId}`);
    }
  });

  socket.on('leave_clan_room', ({ clanId }) => {
    if (clanId) {
      socket.leave(`clan_${clanId}`);
    }
  });

  socket.on('send_clan_message', ({ clanId, fromKey, fromName, text }) => {
    const saved = storageManager.saveClanMessage({ clanId, fromKey, fromName, text });
    if (saved) {
      io.to(`clan_${clanId}`).emit('clan_message_received', saved);
    }
  });

  // ==========================================
  // ДЕМОНСТРАЦИЯ ДОДЗЮЦУ СОПЕРНИКУ В БОЮ
  // ==========================================
  socket.on('show_dojutsu_to_opponent', ({ roomId, dojutsuId, dojutsuName, pattern, family, senderName }) => {
    if (roomId) {
      socket.to(roomId).emit('opponent_dojutsu_shown', {
        senderName: senderName || 'Оппонент',
        dojutsuId: dojutsuId || 'mangekyo',
        dojutsuName: dojutsuName || 'Додзюцу',
        pattern: pattern || 'itachi',
        family: family || ''
      });
      console.log(`[Dojutsu] Демонстрация ока ${dojutsuName} от ${senderName} отправлена в комнату ${roomId}`);
    }
  });

  // ==========================================
  // БОЕВОЙ ГОЛОСОВОЙ КЛИЧ ТЕХНИКИ В ДУЭЛИ (PVP VOICE SHOUT)
  // ==========================================
  socket.on('cast_jutsu_voice_shout', ({ roomId, senderName, voiceData }) => {
    if (roomId && voiceData) {
      socket.to(roomId).emit('opponent_jutsu_voice_shout', {
        senderName: senderName || 'Оппонент',
        voiceData
      });
      console.log(`[Voice Shout] Боевой клич «${voiceData.romaji}» от ${senderName} отправлен в комнату ${roomId}`);
    }
  });

  // Подключение выделенного чата ведущего
  corridor.register(socket, io, rooms);

  function participant(room) {
    return Array.from(room.players.values()).find(p => !p.isBot && p.isConnected && p.socketId === socket.id);
  }

  socket.on('fighter_look',({roomId,look}={})=>{
    const room=rooms.get(roomId),p=room && participant(room);
    if(p && room.status==='LOBBY')p.look=battleState.appearance(look);
  });
  socket.on('preview_action',({roomId,text}={},ack)=>{
    const room=rooms.get(roomId),p=room && participant(room);
    if(typeof ack!=='function'||!p?.character||p.character.dead||room.status!=='BATTLE'||typeof text!=='string'||text.length>1500)return;
    if(Date.now()-(p.lastPreview||0)<100)return ack(null);
    p.lastPreview=Date.now();
    try{ack(previewAction(p,text,room.terrain));}catch{ack(null);}
  });

  function selectRules(room, version) {
    try {
      if (!['0.3.2','0.3.3'].includes(version)) throw Error('Версия не поддерживается');
      room.systemPrompt = aiController.loadPromptForVersion(version);
      room.gameVersion = version;
      return true;
    } catch (error) {
      socket.emit('system_message', {text:'Правила не загружены. ' + error.message});
      return false;
    }
  }

  async function openArena(room) {
    const generation = room.generation = Symbol();
    room.isResolving = true;
    io.to(room.roomId).emit('ai_thinking_stage',{isThinking:true});
    try {
      const scene = await aiController.generateOpeningScene(room);
      return generation === room.generation ? scene : null;
    } catch (error) {
      if (generation !== room.generation) return null;
      io.to(room.roomId).emit('system_message',{text:'Нет вступления. ' + error.message + '. Можно переподключить чат до хода.'});
      return room.terrain.description;
    } finally {
      if (generation === room.generation) {
        room.isResolving = false;
        io.to(room.roomId).emit('ai_thinking_stage',{isThinking:false});
      }
    }
  }

  // Подключение к комнате
  socket.on('join_battle', ({ roomId, playerName, playerId, team, customNinja, accountEmail, avatar, frameId }) => {
    if (typeof roomId !== 'string' || !roomId.trim() || roomId.length > 100) return;
    const effectivePlayerId = playerId || socket.id;
    if (typeof effectivePlayerId !== 'string' || effectivePlayerId.startsWith('bot_')) return;
    const existing = rooms.get(roomId)?.players.get(effectivePlayerId);
    if (existing && existing.socketId !== socket.id &&
        (existing.isConnected || (existing.rejoinKey && existing.rejoinKey !== socket.handshake.auth?.rejoinKey))) {
      socket.emit('system_message',{text:'Этот игрок уже подключён. Закройте другую вкладку или войдите с другого профиля.'});
      return;
    }

    // Выходим из предыдущих комнат, если игрок переключается
    for (const [rId, r] of rooms.entries()) {
      if (rId !== roomId && socket.rooms.has(rId)) {
        if (r.players.get(effectivePlayerId)?.socketId !== socket.id) { socket.leave(rId); continue; }
        if (r.hostId === socket.id) corridor.close(r);
        if (r.disconnectTimers && r.disconnectTimers.has(effectivePlayerId)) {
          clearTimeout(r.disconnectTimers.get(effectivePlayerId));
          r.disconnectTimers.delete(effectivePlayerId);
        }
        r.players.delete(effectivePlayerId);
        r.pendingActions.delete(effectivePlayerId);
        r.pendingActions.delete(socket.id);
        socket.leave(rId);

        if (cleanupRoomIfEmpty(rId)) {
          continue;
        }

        if (r.hostPlayerId === effectivePlayerId) {
          migrateHost(r);
        }
        io.to(rId).emit('room_state_update', buildRoomState(r));
      }
    }

    const room = getOrCreateRoom(roomId);
    socket.join(roomId);

    // Отменяем таймер отключения для возвращающегося игрока
    if (room.disconnectTimers && room.disconnectTimers.has(effectivePlayerId)) {
      clearTimeout(room.disconnectTimers.get(effectivePlayerId));
      room.disconnectTimers.delete(effectivePlayerId);
      console.log(`[Reconnect] Таймер ожидания для ${effectivePlayerId} отменен.`);
    }

    // В лобби очищаем старых отключенных и ботов
    if (room.status === 'LOBBY') {
      for (const [pId, p] of room.players.entries()) {
        if (p.isBot || !p.isConnected) room.players.delete(pId);
      }
    }

    // Ищем существующего игрока по playerId или socket.id
    let player = room.players.get(effectivePlayerId);
    if (!player) {
      for (const p of room.players.values()) {
        if (p.socketId === socket.id) {
          player = p;
          break;
        }
      }
    }

    const maxSlots = room.battleMode === '2v2' ? 4 : 2;

    if (player) {
      // Игрок вернулся (F5 / переподключение)
      player.socketId = socket.id;
      player.isConnected = true;
      if (room.status === "LOBBY" && typeof playerName === "string" && playerName.trim()) {
        player.name = playerName.trim();
      }
      if (room.status === "LOBBY" && team && (team === 'blue' || team === 'red')) {
        player.team = team;
      }
      if (customNinja) {
        player.customNinja = customNinja;
      }
      if (accountEmail) {
        player.accountEmail = accountEmail;
      }
      if (avatar) {
        player.avatar = avatar;
      }
      if (frameId) {
        player.frameId = frameId;
      }
      console.log(`[Reconnected] Шиноби ${player.name} (${effectivePlayerId}) вернулся! Сокет: ${socket.id}`);

      // Восстанавливаем привязку скрытого хода к новому socket.id и сообщаем клиенту
      if (room.pendingActions.has(player.id)) {

        socket.emit('action_locked');
      }

      // Выравниваем статус хоста
      if (!room.hostPlayerId || room.hostPlayerId === player.id) {
        room.hostPlayerId = player.id;
        room.hostId = socket.id;
        player.isHost = true;
      } else {
        player.isHost = (room.hostPlayerId === player.id);
      }

      // Если карточка уже была И бой уже идет, отправляем её
      if (player.character && room.status === 'BATTLE') {
        socket.emit('private_character_assigned', player.character);
      }
    } else {
      // Новый игрок. Ограничиваем комнату лимитом слотов (не выгоняем активных живых игроков)
      if (room.players.size >= maxSlots) {
        let disconnectedKey = null;
        for (const [pKey, pVal] of room.players.entries()) {
          if (room.status === 'LOBBY' && (!pVal.isConnected || pVal.isBot)) {
            disconnectedKey = pKey;
            break;
          }
        }
        if (disconnectedKey) {
          room.players.delete(disconnectedKey);
        } else {
          const fullState = buildRoomState(room);
          socket.emit('joined_room_info', {
            full: true,
            spectator: true,
            isHost: false,
            team: null,
            gameVersion: room.gameVersion,
            battleMode: room.battleMode,
            status: room.status,
            roundNumber: room.roundNumber,
            playerCount: fullState.playerCount,
            maxPlayers: maxSlots,
            playersList: fullState.playersList
          });
          socket.emit('system_message', {
            text: `👁️ Комната ${roomId} заполнена (${fullState.playerCount}/${maxSlots}). Вы вошли в режиме наблюдателя.`
          });
          return;
        }
      }

      const activeHumans = Array.from(room.players.values()).filter(p => !p.isBot && p.isConnected);
      const isHost = activeHumans.length === 0 || !room.hostPlayerId;
      if (isHost) {
        room.hostPlayerId = effectivePlayerId;
        room.hostId = socket.id;
      }

      // Выбор команды
      let assignedTeam = team;
      if (!assignedTeam || (assignedTeam !== 'blue' && assignedTeam !== 'red') || activeHumans.filter(p=>p.team===assignedTeam).length >= maxSlots/2) {
        const blueCount = Array.from(room.players.values()).filter(p => p.team === 'blue').length;
        const redCount = Array.from(room.players.values()).filter(p => p.team === 'red').length;
        assignedTeam = blueCount <= redCount ? 'blue' : 'red';
      }

      const defaultName = isHost ? 'Игрок 1 (Хост)' : `Игрок ${room.players.size + 1}`;
      player = {
        id: effectivePlayerId,
        socketId: socket.id,
        rejoinKey: socket.handshake.auth?.rejoinKey,
        name: String(playerName || defaultName).trim().slice(0,48) || defaultName,
        team: assignedTeam,
        isHost,
        isBot: false,
        isConnected: true,
        accountEmail: accountEmail || null,
        customNinja: customNinja || null,
        avatar: avatar || '🍥',
        frameId: frameId || 'frame_academy',
        character: null
      };
      room.players.set(effectivePlayerId, player);

      console.log(`[Joined] Новый игрок ${player.name} (${effectivePlayerId}, ${player.team}). Всего в лобби: ${room.players.size}/${maxSlots}`);

      // Если бой уже идет, генерируем карточку сразу
      if (room.status === 'BATTLE') {
        player.character = generateCharacter(player.name, player.customNinja);
        socket.emit('private_character_assigned', player.character);
      }
    }

    const roomState = buildRoomState(room);
    socket.emit('action_state',{locked:room.pendingActions.has(player.id),botsOnly:botsOnly(room)});

    socket.emit('joined_room_info', {
      isHost: player.isHost,
      team: player.team,
      gameVersion: room.gameVersion,
      battleMode: room.battleMode,
      status: room.status,
      roundNumber: room.roundNumber,
      playerCount: roomState.playerCount,
      maxPlayers: maxSlots,
      playersList: roomState.playersList
    });

    io.to(roomId).emit('room_state_update', roomState);

    io.to(roomId).emit('player_joined_toast', {
      playerId: player.id,
      playerName: player.name,
      team: player.team,
      avatar: player.avatar,
      frameId: player.frameId,
      playerCount: roomState.playerCount,
      maxPlayers: maxSlots,
      roomId
    });

    io.to(roomId).emit('system_message', {
      text: `⛩️ ${player.name} вошел в комнату (${player.team === 'blue' ? '🔵 Синие' : '🔴 Красные'}). Игроков: ${roomState.playerCount}/${maxSlots}`
    });
  });

  // Ручной запрос / повторная отправка карточки персонажа (только во время активного боя)
  socket.on('request_character_card', ({ roomId, playerId }) => {
    const room = rooms.get(roomId);
    if (!room || room.status === 'LOBBY') return;

    const player = participant(room);
    if (!player) return;

    if (!player.character) {
      player.character = generateCharacter(player.name, player.customNinja);
    }
    socket.emit('private_character_assigned', player.character);
    console.log(`[Manual Request] Карточка шиноби (${player.character.clan}) выдана игроку ${player.name} (${socket.id})`);
  });

  // ПОДТВЕРЖДЕНИЕ И ФИКСАЦИЯ АРСЕНАЛА ТЕХНИК
  socket.on('confirm_arsenal', ({roomId, selectedJutsuIds, fill = false} = {}) => {
    const room = rooms.get(roomId);
    const player = room && participant(room);
    if (!player || room.pendingActions.has(player.id) || !Array.isArray(selectedJutsuIds) ||
        (room.status !== 'LOBBY' && room.roundNumber !== 1)) return;
    const ids = selectedJutsuIds.slice(0,30).filter(n => Number.isInteger(n) && n >= 1 && n <= 251);
    const { validIds, rejected } = validateArsenalPrerequisites(player.character, ids);
    if (fill === true) {
      const pool = Array.from({length:251}, (_, i) => i+1);
      while (pool.length && validIds.length < 30) {
        const [id] = pool.splice(Math.floor(Math.random()*pool.length),1);
        if (validateArsenalPrerequisites(player.character, [...validIds,id]).validIds.length > validIds.length)
          validIds.push(id);
      }
    }
    const valid = validIds.length === 30 && (fill || selectedJutsuIds.length === 30);
    player.selectedJutsuIds = valid ? validIds : [];
    socket.emit('arsenal_checked',{ids:validIds, valid, fill});
    if (!valid) {
      socket.emit('system_message',{text:'Нужно ровно 30 разных совместимых техник с номерами 1–248 или дополнениями 250–251, без автоматики 177–182 и 249. Подходит ' +
        validIds.length + '. ' + rejected.map(r=>'№'+r.id+' — '+r.reason).join(', ')});
    } else {
      io.to(roomId).emit('system_message',{text:player.name + ' • Арсенал 30/30 — ' + validIds.join(', ')});
    }
  });

  // 1. ВЫБОР ВЕРСИИ ИГРЫ В ЛОББИ (ХОСТ ИЛИ ИГРОК)
  socket.on('set_game_version', ({ roomId, version }) => {
    const room = rooms.get(roomId);
    if (!room) return;
    if (room.hostId !== socket.id || room.status !== 'LOBBY' || !selectRules(room, version)) return;
    console.log(`[Room ${roomId}] Версия переключена на: ${version}`);

    io.to(roomId).emit('version_changed', { version });
    io.to(roomId).emit('system_message', {
      text: `📜 Регламент дуэли изменен на: Версия ${version} (${version === '0.3.2' ? 'Базовая, без дистанций' : 'Тактическая, с точной физикой'}). System Prompt обновлен!`
    });
  });

  // ОБНОВЛЕНИЕ ИМЕНИ БОЙЦА
  socket.on('update_player_name', ({ roomId, playerName, newName, playerId }) => {
    try {
      const room = rooms.get(roomId);
      if (!room) return;

      const incomingName = playerName || newName;
      const player = participant(room);
      if (room.status !== 'LOBBY') return;
      if (player && incomingName && String(incomingName).trim()) {
        const trimmed = String(incomingName).trim().slice(0,48);
        if (player.name === trimmed) return;
        const oldName = player.name;
        player.name = trimmed;
        console.log(`[Room ${roomId}] Игрок ${oldName} изменил имя на: ${player.name}`);
        if (oldName && oldName !== trimmed && !oldName.startsWith('Игрок')) {
          io.to(roomId).emit('system_message', {
            text: `👤 Шиноби ${oldName} теперь известен как: ${player.name}`
          });
        }
        io.to(roomId).emit('room_state_update', buildRoomState(room));
      }
    } catch (err) {
      console.error('[Error update_player_name]:', err);
    }
  });

  // ОБНОВЛЕНИЕ АВАТАРКИ И РАМКИ ПРОФИЛЯ ШИНОБИ
  socket.on('update_player_avatar', ({ roomId, playerId, avatar, frameId }) => {
    try {
      const room = rooms.get(roomId);
      if (!room) return;
      const player = participant(room);
      if (player) {
        if (avatar) player.avatar = avatar;
        if (frameId) player.frameId = frameId;
        io.to(roomId).emit('room_state_update', buildRoomState(room));
      }
    } catch (err) {
      console.error('[Error update_player_avatar]:', err);
    }
  });

  // ОБНОВЛЕНИЕ ДОСЬЕ ШИНОБИ (КЛАН, СТИХИИ, АРХЕТИП)
  socket.on('update_custom_ninja', ({ roomId, playerId, customNinja }) => {
    const room = rooms.get(roomId);
    if (!room) return;
    const player = participant(room);
    if (player && customNinja) {
      player.customNinja = customNinja;
      console.log(`[Room ${roomId}] Шиноби ${player.name} утвердил досье: Клан ${customNinja.clan}, Архетип: ${customNinja.archetype}`);
      if (room.status === 'LOBBY') {
        io.to(roomId).emit('system_message', {
          text: `🥷 Шиноби ${player.name} настроил досье: Клан ${customNinja.clan} • ${customNinja.archetype || 'Универсал'}`
        });
      }
    }
  });

  // ВЫБОР ФОРМАТА БОЯ (1v1 ДУЭЛЬ ИЛИ 2v2 КОМАНДНЫЙ БОЙ)
  socket.on('set_battle_mode', ({ roomId, mode }) => {
    const room = rooms.get(roomId);
    if (!room || room.status === 'BATTLE') return;
    if (room.hostId !== socket.id || (mode !== '2v2' && getConnectedHumanCount(room) > 2)) return;
    room.battleMode = (mode === '2v2') ? '2v2' : '1v1';
    console.log(`[Room ${roomId}] Формат боя изменен на: ${room.battleMode}`);
    io.to(roomId).emit('room_state_update', buildRoomState(room));
    io.to(roomId).emit('system_message', {
      text: `⚔️ Формат сражения изменен на: ${room.battleMode === '2v2' ? '👥 Командный бой 2 на 2 (до 4 шиноби)' : '🗡️ Одиночная дуэль 1 на 1'}!`
    });
  });

  // ПЕРЕКЛЮЧЕНИЕ КОМАНДЫ (СИНИЕ / КРАСНЫЕ) В 2v2
  socket.on('switch_team', ({ roomId, playerId, team }) => {
    const room = rooms.get(roomId);
    if (!room || room.status === 'BATTLE') return;
    const player = participant(room);
    if (player && (team === 'blue' || team === 'red')) {
      if (Array.from(room.players.values()).filter(p=>p.team===team && p !== player).length >= (room.battleMode === '2v2' ? 2 : 1)) return io.to(roomId).emit('room_state_update',buildRoomState(room));
      player.team = team;
      console.log(`[Room ${roomId}] Игрок ${player.name} сменил команду на: ${team}`);
      io.to(roomId).emit('room_state_update', buildRoomState(room));
      io.to(roomId).emit('system_message', {
        text: `🛡️ ${player.name} теперь в составе: ${team === 'blue' ? '🔵 Команда Синих (Лист)' : '🔴 Команда Красных (Соперники)'}`
      });
    }
  });

  // СТАРТ ИГРЫ И ГЕНЕРАЦИЯ ПЕРСОНАЖЕЙ (ФАЗА 1)
  socket.on('start_battle', startBattle);
  async function startBattle({ roomId, autoFillBots = true } = {}) {
    try {
      const room = rooms.get(roomId);
      if (!room) return;
      if (room.hostId !== socket.id || room.status !== 'LOBBY' || !selectRules(room, room.gameVersion)) return;
      if (room.bridge && !room.isCorridorActive) return socket.emit('system_message',{text:'Сначала подтвердите подключение в Antigravity.'});
      const humans = [...room.players.values()].filter(p=>!p.isBot);
      if (!autoFillBots && humans.length < (room.battleMode === '2v2' ? 4 : 2))
        return socket.emit('system_message',{text:'Дождитесь игроков или включите заполнение ботами.'});
      // A default team preference must never put both opponents on one side.
      if (room.battleMode === '1v1') {
        humans[0].team = 'blue';
        if (humans[1]) humans[1].team = 'red';
      } else {
        for (const team of ['blue','red']) {
          humans.filter(p=>p.team === team).slice(2).forEach(p=>{p.team=team==='blue'?'red':'blue';});
        }
      }
      room.isBotBattle = false;

      if (room.battleMode === '2v2') {
        // 2v2 РЕЖИМ
        // Удаляем ботов из предыдущих матчей
        for (const [pId, p] of room.players.entries()) {
          if (p.isBot) room.players.delete(pId);
        }

        let blueHumans = Array.from(room.players.values()).filter(p => p.team === 'blue' && !p.isBot);
        let redHumans = Array.from(room.players.values()).filter(p => p.team === 'red' && !p.isBot);

        // Если все живые игроки собрались в одной команде
        if (blueHumans.length === 0 && redHumans.length > 0) {
          redHumans[0].team = 'blue';
          blueHumans.push(redHumans.shift());
        } else if (redHumans.length === 0 && blueHumans.length > 1 && !autoFillBots) {
          blueHumans[1].team = 'red';
          redHumans.push(blueHumans.pop());
        }

        // Заполнение свободных слотов каноничными ИИ-ботами (Co-op 2v2 против ботов)
        const botPool = ['sasuke', 'itachi', 'kakashi', 'minato', 'naruto'];
        let bIdx = 0;

        while (blueHumans.length < 2 && (autoFillBots || room.players.size < 4)) {
          const botKey = botPool[bIdx % botPool.length];
          const botObj = getBot(botKey) || getRandomBot();
          const bId = `bot_blue_${botKey}_${Date.now()}_${bIdx}`;
          const bPlayer = {
            id: bId,
            socketId: bId,
            name: `${botObj.name} (Союзник)`,
            team: 'blue',
            isHost: false,
            isBot: true,
            isConnected: true,
            character: cloneBotCharacter(botObj),
            botKey: botObj.id
          };
          room.players.set(bId, bPlayer);
          blueHumans.push(bPlayer);
          bIdx++;
        }

        while (redHumans.length < 2 && (autoFillBots || room.players.size < 4)) {
          const botKey = botPool[(bIdx + 1) % botPool.length];
          const botObj = getBot(botKey) || getRandomBot();
          const bId = `bot_red_${botKey}_${Date.now()}_${bIdx}`;
          const bPlayer = {
            id: bId,
            socketId: bId,
            name: `${botObj.name} (ИИ)`,
            team: 'red',
            isHost: false,
            isBot: true,
            isConnected: true,
            character: cloneBotCharacter(botObj),
            botKey: botObj.id
          };
          room.players.set(bId, bPlayer);
          redHumans.push(bPlayer);
          bIdx++;
        }

      } else {
        // 1v1 РЕЖИМ
        const humanPlayers = Array.from(room.players.values()).filter(p => !p.isBot);
        if (humanPlayers.length >= 2) {
          for (const [pId, p] of room.players.entries()) {
            if (p.isBot) room.players.delete(pId);
          }
        } else if (humanPlayers.length === 1) {
          const botId = 'bot_rival';
          const botObj = getRandomBot();
          room.players.set(botId, {
            id: botId,
            socketId: botId,
            name: `${botObj.name} (ИИ-Шиноби)`,
            team: 'red',
            isHost: false,
            isBot: true,
            isConnected: true,
            character: cloneBotCharacter(botObj),
            botKey: botObj.id
          });
        }
      }

      battleState.begin(room);
      room.terrain = aiController.getRandomTerrain();
      room.status = 'BATTLE';
      room.roundNumber = 1;
      room.distance = room.terrain.startDistance || 35;
      room.pendingActions.clear();
      room.systemPrompt = aiController.loadPromptForVersion(room.gameVersion);

      // Генерируем карточки для участников
      const playerList = Array.from(room.players.values());
      distinguishNames(room);
      for (const player of playerList) {
        if (!player.isBot) {
          player.character = generateCharacter(player.name, player.customNinja);
        } else if (!player.character) {
          player.character = generateCharacter(player.name);
        }
      }

      // Если дуэль 1v1 (2 бойца) — применяем молчаливый Балансировщик силы по Разделу 1.5
      if (playerList.length === 2 && playerList[0].character && playerList[1].character) {
        balanceCharacters(playerList[0].character, playerList[1].character);
      }

      // Повторно валидируем уже выбранный арсенал относительно сгенерированной карточки
      for (const player of playerList) {
        if (!player.isBot && Array.isArray(player.selectedJutsuIds) && player.selectedJutsuIds.length > 0 && player.character) {
          const valRes = validateArsenalPrerequisites(player.character, player.selectedJutsuIds);
          player.selectedJutsuIds = valRes.validIds;
          if (valRes.rejected.length > 0 && player.socketId) {
            io.to(player.socketId).emit('system_message', {
              text: `⚠️ После генерации карточки (${player.character.clan}) из арсенала исключены несовместимые техники:\n` +
                valRes.rejected.map(r => `• Техника #${r.id}: ${r.reason}`).join('\n')
            });
          }
        }
      }

      // Отправляем карточки живым игрокам
      for (const player of playerList) {
        if (!player.isBot && player.socketId) {
          io.to(player.socketId).emit('private_character_assigned', player.character);
          console.log(`[Card Sent] Карточка персонажа (${player.character.clan}, ${player.character.archetype}) отправлена игроку ${player.name}`);
        }
      }

      const participants = Array.from(room.players.values()).map(p => ({
        id: p.id,
        name: p.name,
        team: p.team,
        isBot: p.isBot
      }));

      io.to(roomId).emit('battle_started', {
        scene:battleState.frame(room),
        gameVersion: room.gameVersion,
        battleMode: room.battleMode,
        roundNumber: room.roundNumber,
        distance: room.distance,
        playersList: participants
      });

      io.to(roomId).emit('room_state_update', buildRoomState(room));

      // Каноничные открытые карточки бойцов в общий чат по Разделу 2 правил
      for (const p of playerList) {
        const cardMarkdown = formatCanonicalMarkdownCard(p, p.team || 'blue', room.gameVersion);
        io.to(roomId).emit('gm_round_narrative', {
          roundNumber: 0,
          isFighterCard: true,
          fighterName: p.name,
          team: p.team,
          narrative: cardMarkdown
        });
      }

      // Генерация описания арены
      const openingSceneText = await openArena(room);
      if (!openingSceneText) return;

      io.to(roomId).emit('gm_round_narrative', {
        roundNumber: 1,
        isOpening: true,
        narrative: openingSceneText
      });

      io.to(roomId).emit('system_message', {
        text: `⚡ ${room.battleMode === '2v2' ? '👥 Командный бой 2 на 2 начался!' : '🗡️ Дуэль началась!'} Арена: «${room.terrain?.name || 'Боевой полигон'}»! Стартовая дистанция: ${room.distance}м. Отправьте ваш скрытый ход!`
      });
    } catch (err) {
      console.error('[Error start_battle]:', err);
      io.to(roomId).emit('system_message', {
        text: `⚠️ Ошибка при запуске дуэли: ${err.message}`
      });
    }
  }

  // СТАРТ ТРЕНИРОВОЧНОЙ ДУЭЛИ С КАНОНИЧНЫМ ИИ-БОТОМ (САСКЕ, ИТАЧИ, МИНАТО, НАРУТО, КАКАШИ)
  socket.on('start_bot_battle', startBot);
  async function startBot(payload = {}) {
    try {
      const { roomId, botId, playerName, playerId, gameVersion, customNinja } = payload;
      if (!roomId) return;
      const room = rooms.get(roomId);
      if (!room || room.hostId !== socket.id || room.status !== 'LOBBY') return;
      if (getConnectedHumanCount(room) > 1)
        return socket.emit('system_message',{text:'Создайте отдельную комнату для тренировки с ботом.'});
      if (room.bridge && !room.isCorridorActive) return socket.emit('system_message',{text:'Сначала подтвердите подключение в Antigravity.'});
      if (!selectRules(room, gameVersion || room.gameVersion)) return;
      room.battleMode = '1v1';
      const humanPlayer = participant(room);
      if (!humanPlayer) return;
      const displayName = (playerName && playerName.trim()) ? playerName.trim() : 'Шиноби';
      const activeCustomNinja = (typeof customNinja !== 'undefined' && customNinja) ? customNinja : (humanPlayer ? humanPlayer.customNinja : null);
      humanPlayer.name = displayName;
      humanPlayer.team = 'blue';
      if (activeCustomNinja) humanPlayer.customNinja = activeCustomNinja;
      humanPlayer.character = generateCharacter(displayName, humanPlayer.customNinja);
      room.hostPlayerId = humanPlayer.id;
      room.hostId = socket.id;

      // Удаляем предыдущих ботов и неактивных участников
      for (const [pId, p] of room.players.entries()) {
        if (p.id !== humanPlayer.id) {
          room.players.delete(pId);
        }
      }

      // Выбираем каноничного шиноби
      const selectedBot = (botId && botId !== 'random') ? getBot(botId) : getRandomBot();
      const finalBot = selectedBot || getRandomBot();
      const botPlayerId = 'bot_' + finalBot.id;

      const botPlayer = {
        id: botPlayerId,
        socketId: botPlayerId,
        name: finalBot.name,
        team: 'red',
        isHost: false,
        isBot: true,
        isConnected: true,
        character: cloneBotCharacter(finalBot),
        botKey: finalBot.id
      };
      room.players.set(botPlayerId, botPlayer);
      distinguishNames(room);

      if (Array.isArray(humanPlayer.selectedJutsuIds) && humanPlayer.selectedJutsuIds.length > 0) {
        const valRes = validateArsenalPrerequisites(humanPlayer.character, humanPlayer.selectedJutsuIds);
        humanPlayer.selectedJutsuIds = valRes.validIds;
        if (valRes.rejected.length > 0) {
          socket.emit('system_message', {
            text: `⚠️ После генерации карточки из арсенала исключены несовместимые техники:\n` +
              valRes.rejected.map(r => `• Техника #${r.id}: ${r.reason}`).join('\n')
          });
        }
      }

      battleState.begin(room);
      room.terrain = aiController.getRandomTerrain();
      room.status = 'BATTLE';
      room.roundNumber = 1;
      room.distance = room.terrain.startDistance || 35;
      room.pendingActions.clear();
      room.isResolving = false;
      room.isBotBattle = true;
      room.activeBot = finalBot;

      // Выдаем карточку живому игроку
      socket.emit('private_character_assigned', humanPlayer.character);

      io.to(roomId).emit('battle_started', {
        scene:battleState.frame(room),
        gameVersion: room.gameVersion,
        battleMode: room.battleMode,
        roundNumber: room.roundNumber,
        distance: room.distance,
        isBotBattle: true,
        botName: finalBot.name,
        botTitle: finalBot.title,
        botAvatar: finalBot.avatar,
        botCharacter: botPlayer.character
      });

      io.to(roomId).emit('room_state_update', {
        ...buildRoomState(room),
        isBotBattle: true
      });

      io.to(roomId).emit('system_message', {
        text: `🤖 Начинается тренировочная дуэль! Противник: ${finalBot.name} — «${finalBot.title}». ИИ готов к судейству!`
      });

      // Каноничные открытые карточки бойцов в чат
      const botP = room.players.get(botPlayerId);
      for (const p of [humanPlayer, botP].filter(Boolean)) {
        const cardMarkdown = formatCanonicalMarkdownCard(p, p.team || (p.isBot ? 'red' : 'blue'), room.gameVersion);
        io.to(roomId).emit('gm_round_narrative', {
          roundNumber: 0,
          isFighterCard: true,
          fighterName: p.name,
          team: p.team,
          narrative: cardMarkdown
        });
      }

      // Стартовое описание арены
      const openingSceneText = await openArena(room);
      if (!openingSceneText) return;
      io.to(roomId).emit('gm_round_narrative', {
        roundNumber: 1,
        isOpening: true,
        narrative: openingSceneText
      });
    } catch (err) {
      console.error('[Error start_bot_battle]:', err);
      socket.emit('system_message', {
        text: `⚠️ Ошибка при запуске дуэли с ботом: ${err.message}`
      });
    }
  }

  // ФАЗА 2: СКРЫТЫЙ ВВОД ДЕЙСТВИЙ (SIMULTANEOUS TURNS)
  socket.on('submit_hidden_action', async ({ roomId, actionText } = {}) => {
    const room = rooms.get(roomId);
    if (!room || room.status !== 'BATTLE' || room.isResolving) return;

    const player = participant(room);
    if (!player || player.character?.dead || room.pendingActions.has(player.id) || room.bridge?.state === 'pairing') return;

    if (player.selectedJutsuIds?.length !== 30) {
      socket.emit('arsenal_checked',{valid:false, ids:player.selectedJutsuIds || []});
      return socket.emit('system_message',{text:'Сначала выберите 30 техник. Можно воспользоваться автоподбором.'});
    }
    const sanitizedAction = String(actionText || '').trim().slice(0, 1500);
    if (!sanitizedAction) return;

    // Автор определён сервером по соединению.
    room.pendingActions.set(player.id, sanitizedAction);


    // В чате пишем только статус готовности
    io.to(roomId).emit('system_message', {
      text: `🥋 ${player.name} готов к раунду! (Действие засекречено)`
    });

    socket.emit('action_locked');

    await resolveWhenReady(room);
  });

  function botsOnly(room) {
    const living = [...room.players.values()].filter(p=>!p.character?.dead);
    return living.length >= 2 && living.every(p=>p.isBot);
  }

  socket.on('watch_bot_round', async ({roomId,round}={})=>{
    const room=rooms.get(roomId);
    if (!room || room.status!=='BATTLE' || room.isResolving || room.roundNumber!==round ||
        !participant(room)?.character?.dead || !botsOnly(room) || room.bridge?.state==='pairing') return;
    await resolveWhenReady(room);
  });

  async function resolveWhenReady(room) {
    const {roomId}=room;
    // Если в комнате есть бот-соперник, он делает каноничный ответный ход
    for (const [pId, pData] of room.players.entries()) {
      if (pData.isBot && !pData.character?.dead && !room.pendingActions.has(pId)) {
        const botObj = getBot(pData.botKey) || getRandomBot();
        const botMove = botObj.generateAction(room.roundNumber, room.distance);
        room.pendingActions.set(pId, botMove);
        room.pendingActions.set(pData.socketId, botMove);
        io.to(roomId).emit('system_message', {
          text: `🥋 ${pData.name} готов к раунду! (Действие засекречено)`
        });
      }
    }

    // Проверяем: сделали ли ход ВСЕ участники (и в 1v1, и в 2v2)?
    const allPlayers = Array.from(room.players.values());
    const allReady = allPlayers.length >= 2 && allPlayers.every(p => p.character?.dead ||
      room.pendingActions.has(p.id) || room.pendingActions.has(p.socketId)
    );

    if (allReady) {
      await executeRoundResolution(room);
    }
  }

  // ФАЗА 3: РЕЗОЛВ РАУНДА ЧЕРЕЗ AI CONTROLLER
  async function executeRoundResolution(room) {
    room.isResolving = true;
    const generation = room.generation;
    io.to(room.roomId).emit('ai_thinking_stage', {isThinking:true});

    try {
      // Вызываем контроллер ИИ с подстановкой правил и статусов
      const priorDead=new Set([...room.players.values()].filter(p=>p.character?.dead).map(p=>p.id));
      const result = await aiController.resolveRound(room);
      if (generation !== room.generation) return;

      // Завершаем фазу мышления
      io.to(room.roomId).emit('ai_thinking_stage', {
        isThinking: false,
        stage: 5,
        text: 'Анализ завершён!',
        progress: 100
      });

      // 1. Раскрываем тексты ходов всех участников в общем чате
      io.to(room.roomId).emit('actions_revealed', {
        revealed: result.revealedActions
      });

      // 2. Отправляем в чат литературный сюжет и блок "Почему так"
      const fullNarrative = [result.narrative, result.whySo, 'Дистанция до цели — ' + result.distance + ' м.'].filter(Boolean).join('\n\n');
      const scene=battleState.frame(room,result.narrative.split('════')[0]);
      scene.fighters.forEach(f=>{f.earlier=priorDead.has(f.id)});
      if(result.isFinished)room.ending={...scene,winner:result.winner||'Ничья',story:result.narrative.split('════')[0].trim()};
      io.to(room.roomId).emit('gm_round_narrative', {
        scene,
        roundNumber: room.roundNumber,
        narrative: fullNarrative
      });

      // 3. Отправляем скрытые обновления характеристик каждому игроку отдельно
      if (result.playerUpdates) {
        result.playerUpdates.forEach(up => {
          if (up.socketId && !up.socketId.startsWith('bot_')) {
            io.to(up.socketId).emit('private_profile_update', up.character);
          }
        });
      } else {
        if (result.p1SocketId) io.to(result.p1SocketId).emit('private_profile_update', result.p1Updated);
        if (result.p2SocketId) io.to(result.p2SocketId).emit('private_profile_update', result.p2Updated);
      }

      // 4. Сохранение летописи раунда и состояния боя в постоянное хранилище (storageManager)
      if (!room.battleHistory) room.battleHistory = [];
      room.battleHistory.push({
        roundNumber: room.roundNumber,
        scene,
        narrative: fullNarrative,
        revealed: result.revealedActions,
        whySo: result.whySo || '',
        distance: result.distance
      });

      storageManager.saveBattleRecord({
        id: `battle_${room.matchId||room.roomId}`,
        roomId: room.roomId,
        gameVersion: room.gameVersion,
        battleMode: room.battleMode,
        terrain: room.terrain,
        roundNumber: room.roundNumber,
        winner: result.isFinished ? (result.winner || 'Ничья') : 'В процессе',
        players: Array.from(room.players.values()).map(p => ({
          name: p.name,
          team: p.team,
          clan: p.character?.clan || 'Шиноби',
          wounds:p.character?.wounds,chakraSpent:p.character?.totalChakraSpent,eye:p.character?.eye?.name,
          dead: !!p.character?.dead,
          chakra: p.character?.chakra || 0
        })),
        history: room.battleHistory
      });

      // 5. Проверка завершения битвы и начисление статистики (PvP vs ИИ)
      if (result.isFinished) {
        room.status = 'FINISHED';
        room.isResolving = false;

        const humanPlayers = Array.from(room.players.values()).filter(p => !p.isBot);
        const hasBots = Array.from(room.players.values()).some(p => p.isBot);
        // Честное PvP: минимум 2 живых человека и никаких ботов
        const isPvp = humanPlayers.length >= 2 && !hasBots;

        const battleReports = [];
        const results = storageManager.settleBattle([...room.players.values()],room.battleMode,result.winner,room.roundNumber);
        for(const {p,report} of results){
          const {profile,...score}=report;
          battleReports.push({name:p.name,playerId:p.id,...score});
          if(p.socketId)io.to(p.socketId).emit('account_battle_awarded',report);
        }
        for(const id of new Set(results.filter(e=>e.report.clanXp).map(e=>e.member.id))){
          io.to('clan_'+id).emit('clan_updated',storageManager.getClan(id));
        }

        io.to(room.roomId).emit('battle_finished', {
          ending:room.ending,
          winner: result.winner || 'Ничья',
          text: results[0]?.isDraw ? 'Ничья' : 'Победа · '+result.winner,
          isPvp,
          reports: battleReports
        });
      } else {
        // Переход к следующему раунду
        room.roundNumber += 1;
        room.pendingActions.clear();
        room.isResolving = false;
        io.to(room.roomId).emit('next_round_ready', { roundNumber: room.roundNumber, botsOnly:botsOnly(room) });
      }

    } catch (error) {
      if (generation !== room.generation) return;
      io.to(room.roomId).emit('ai_thinking_stage',{isThinking:false});
      for (const p of room.players.values()) {
        if (!p.isBot) io.to(p.socketId).emit('action_state',{locked:false, draft:room.pendingActions.get(p.id)});
      }
      room.pendingActions.clear();
      console.error('[Room] Ошибка при резолве раунда:', error);
      io.to(room.roomId).emit('system_message', {
        text: `⚠️ Ошибка связи с ИИ Ведущим: ${error.message}. Повторите ввод.`
      });
      room.isResolving = false;
    }
  }

  // ВОЗВРАТ В ЛОББИ / ЗАВЕРШЕНИЕ ДУЭЛИ
  socket.on('new_game',({roomId}={})=>{
    const room=rooms.get(roomId);
    if(!room||room.status!=='FINISHED'||room.hostId!==socket.id||!participant(room))return;
    const bot=room.isBotBattle && room.activeBot;
    const name=participant(room).name;
    if(!resetRoom({roomId}))return;
    if(bot)return startBot({roomId,playerName:name,botId:bot.id,gameVersion:room.gameVersion});
    return startBattle({roomId,autoFillBots:true});
  });
  socket.on('reset_to_lobby',resetRoom);
  function resetRoom({roomId}={}) {
    const room = rooms.get(roomId);
    if (!room) return;

    if (!participant(room)) return;
    room.generation = null;
    room.gmMemory = null;
    if (room.isResolving) corridor.abort(room, 'Бой сброшен в лобби');
    if (room.bridge) room.bridge.read = null;
    io.to(roomId).emit('ai_thinking_stage',{isThinking:false});
    // 1. Очищаем все таймеры переподключения
    clearRoomTimers(room);

    // 2. Сбрасываем статус и параметры комнаты
    room.status = 'LOBBY';
    room.roundNumber = 1;
    room.distance = room.terrain?.startDistance || 35;
    room.pendingActions.clear();
    room.isResolving = false;
    room.isBotBattle = false;
    room.activeBot = null;
    room.battleHistory = [];
    room.field=[];room.ending=null;room.matchId=null;

    // 3. Удаляем ВСЕХ ботов из прошлых раундов и отсеиваем отключенных фантомных игроков
    for (const [pId, p] of room.players.entries()) {
      if (p.isBot || !p.isConnected) {
        room.players.delete(pId);
        console.log(`[Reset to Lobby] Удален бот/фантомный шиноби: ${p.name} (${pId})`);
      } else {
        // Сброс боевых данных для оставшихся живых шиноби
        p.character = null;
        p.selectedJutsuIds = null;
      }
    }

    // 4. Если комната опустела — удаляем её из памяти
    if (cleanupRoomIfEmpty(roomId)) {
      return;
    }

    // 5. Валидация хоста: передача хоста следующему активному игроку
    migrateHost(room);

    io.to(roomId).emit('lobby_reset_complete', { roomId });
    io.to(roomId).emit('room_state_update', buildRoomState(room));
    io.to(roomId).emit('system_message', {
      text: '🏠 Комната возвращена в режим лобби. Боты и прошлые действия очищены. Выберите соперника или формат боя!'
    });
    return true;
  }

  socket.on('disconnect', () => {
    // 1. Очистка списка онлайн-пользователей
    for (const [userKey, sockId] of onlineUsers.entries()) {
      if (sockId === socket.id) {
        onlineUsers.delete(userKey);
        console.log(`[Online] Шиноби ${userKey} отключился (socket: ${socket.id})`);
      }
    }
    io.emit('online_users_updated', Array.from(onlineUsers.keys()));

    // 2. Обработка выхода из комнат
    for (const [roomId, room] of rooms.entries()) {
      for (const [pId, player] of room.players.entries()) {
        if (player.socketId === socket.id) {
          if (room.status === 'LOBBY' && room.hostId === socket.id) corridor.close(room);
          player.isConnected = false;

          if (room.status === 'LOBBY') {
            // Требование 1: В ЛОББИ удаляем игрока и обновляем состояние
            room.players.delete(pId);
            room.pendingActions.delete(socket.id);
            room.pendingActions.delete(pId);

            console.log(`[Lobby Disconnect] Игрок ${player.name} (${pId}) покинул лобби [${roomId}].`);

            // Если комната пуста — сборка мусора (GC)
            if (cleanupRoomIfEmpty(roomId)) {
              continue;
            }

            // Если вышедший игрок был хостом — миграция хоста
            if (player.isHost || room.hostPlayerId === pId) {
              migrateHost(room);
            }

            io.to(roomId).emit('system_message', { 
              text: `🚪 ${player?.name || 'Шиноби'} покинул лобби.` 
            });

            io.to(roomId).emit('room_state_update', buildRoomState(room));

          } else {
            // Требование 1: В БОЮ помечаем isConnected = false, НЕ ломаем ход боя, даем таймаут на переподключение
            console.log(`[Battle Disconnect] Игрок ${player.name} (${pId}) потерял связь во время боя в [${roomId}].`);

            // ВАЖНО: room.pendingActions НЕ удаляем, чтобы не ломать раунд!

            // Если вышедший игрок был хостом — миграция хоста к следующему активному человеку
            if (player.isHost || room.hostPlayerId === pId) {
              migrateHost(room);
            }

            // Таймаут на переподключение (60 секунд)
            if (!room.disconnectTimers) {
              room.disconnectTimers = new Map();
            }
            if (room.disconnectTimers.has(pId)) {
              clearTimeout(room.disconnectTimers.get(pId));
            }

            const RECONNECT_TIMEOUT_MS = 60000;
            const timer = setTimeout(() => {
              if (room.disconnectTimers) {
                room.disconnectTimers.delete(pId);
              }

              if (rooms.has(roomId) && room.players.has(pId)) {
                const targetP = room.players.get(pId);
                if (targetP && !targetP.isConnected) {
                  console.log(`[Disconnect Timeout] Истекло время переподключения игрока ${targetP.name} (${pId}) в комнате [${roomId}].`);

                  if (room.status === 'BATTLE') {
                    const remainingActive = Array.from(room.players.values()).filter(p => !p.isBot && p.isConnected);
                    if (remainingActive.length === 0) {
                      // Все люди вышли из комнаты — удаляем заброшенную комнату
                      clearRoomTimers(room);
                      corridor.close(room);
    rooms.delete(roomId);
                      console.log(`[Room GC] Заброшенная комната боя [${roomId}] удалена по таймауту.`);
                      return;
                    }

                    // Если бой продолжается и игрок не успел сделать ход — ставим дефолтную глухую защиту, чтобы ход не застрял навечно
                    if (!targetP.character?.dead && !room.pendingActions.has(targetP.id) && !room.pendingActions.has(targetP.socketId)) {
                      const fallbackAction = `${targetP.name} потерял концентрацию чакры из-за потери связи. Автоматическая глухая защита!`;
                      room.pendingActions.set(targetP.id, fallbackAction);
                      room.pendingActions.set(targetP.socketId, fallbackAction);

                      io.to(roomId).emit('system_message', {
                        text: `⏱️ Время ожидания шиноби ${targetP.name} истекло. Назначено автоматическое защитное действие.`
                      });

                      if (!room.isResolving) resolveWhenReady(room);
                    }
                  } else {
                    // Если бой уже завершен (FINISHED) или в лобби
                    room.players.delete(pId);
                    if (cleanupRoomIfEmpty(roomId)) return;
                    migrateHost(room);
                    io.to(roomId).emit('room_state_update', buildRoomState(room));
                  }
                }
              }
            }, RECONNECT_TIMEOUT_MS);

            room.disconnectTimers.set(pId, timer);

            io.to(roomId).emit('system_message', { 
              text: `⚠️ Соединение с ${player?.name || 'шиноби'} временно прервано. Ожидание возвращения (60 сек)...` 
            });

            io.to(roomId).emit('room_state_update', buildRoomState(room));
          }
        }
      }
    }
  });
});

// SPA fallback: отдаем index.html для любых не-API запросов (при монолитном деплое в Docker/Render)
if (fs.existsSync(clientDistPath)) {
  app.get('*', (req, res, next) => {
    if (
      !req.path.startsWith('/api') &&
      !req.path.startsWith('/audio') &&
      !req.path.startsWith('/frames') &&
      !req.path.startsWith('/clans') &&
      !req.path.startsWith('/socket.io') &&
      !req.path.includes('.zip')
    ) {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
      res.sendFile(path.join(clientDistPath, 'index.html'));
    } else {
      return next();
    }
  });
}

const PORT = process.env.PORT || 4000;
server.listen(PORT, () => {
  console.log(`=========================================`);
  console.log(`⚡ Naruto RPG Server запущен на порту ${PORT}`);
  console.log(`⚡ Правила v0.3.2 и v0.3.3 подключены к ИИ`);
  console.log(`=========================================`);
});
