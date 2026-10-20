/**
 * notificationManager.js
 * Почтовая служба Конохи (Свиток уведомлений):
 * - 🟢 «Приказ Хокаге» (зелёная подсветка)
 * - 🟡 «Боевые донесения» (жёлтая подсветка)
 * - 🔴 «Вести деревни» (красная подсветка, включая обновления игры и место загрузки)
 */

import { DEFAULT_PATCH_HISTORY } from '../data/gamePatchHistory.js';
import { OFFICIAL_ONLINE_SERVER, getBackendUrl } from './config.js';

export const LAST_SEEN_VERSION_KEY = 'naruto_last_seen_version';

export function parseSemver(v) {
  if (!v) return [0, 0, 0];
  const clean = String(v).replace(/^v/i, '').trim();
  const parts = clean.split('.').map(p => parseInt(p, 10) || 0);
  while (parts.length < 3) parts.push(0);
  return parts.slice(0, 3);
}

export function compareSemver(v1, v2) {
  const p1 = parseSemver(v1);
  const p2 = parseSemver(v2);
  for (let i = 0; i < 3; i++) {
    if (p1[i] > p2[i]) return 1;
    if (p1[i] < p2[i]) return -1;
  }
  return 0;
}

export function cleanVersion(v) {
  if (!v) return '1.0.0';
  return parseSemver(v).join('.');
}

export function extractVersionFromText(text) {
  if (!text || typeof text !== 'string') return null;
  const m = text.match(/(?:верси[яи]|патч[а-я]*|v|version)\s*([0-9]+\.[0-9]+(?:\.[0-9]+)?)/i) ||
            text.match(/\b([0-9]+\.[0-9]+\.[0-9]+)\b/);
  return m ? cleanVersion(m[1]) : null;
}

export function getMissedPatchesText(count) {
  if (count <= 1) return null;
  const mod10 = count % 10;
  const mod100 = count % 100;
  let word = 'последних патчей';
  if (mod100 < 11 || mod100 > 14) {
    if (mod10 === 1) {
      word = 'последний патч';
    } else if (mod10 >= 2 && mod10 <= 4) {
      word = 'последних патча';
    }
  }
  return `(Включает изменения за ${count} ${word})`;
}

const STORAGE_KEY = 'naruto_shinobi_notifications';

// Начальные письма по умолчанию для нового игрока
const DEFAULT_NOTIFICATIONS = [
  {
    id: 'mail_update_110',
    category: 'village', // 🔴 Вести деревни
    title: 'Вести деревни: Вышло глобальное обновление v1.1.0 «Воля Огня»!',
    sender: 'Канцелярия Скрытого Листа',
    date: 'Сегодня',
    timestamp: Date.now(),
    read: false,
    content: `Шиноби Деревни Скрытого Листа! Доступно новое крупное обновление игры v1.1.0.

Что обновилось в этом патче:
• ⛩️ Таблица 100 рангов шиноби: добавлена полная роспись уровней от Студента Академии (1 ур.) до Бога Ниндзюцу (100 ур.) с высокодетализированными эмблемами и кандзи-печатями.
• 📜 Почтовая служба Конохи: уведомления со свитком, приказами Хокаге, боевыми донесениями и вестями деревни.
• 🎵 Плеер опенингов: добавлены режимы воспроизведения «Зациклить трек», «По кругу все» и «В разнобой (Shuffle)».
• 📥 Автообновление игры: возможность скачать свежий ZIP-архив игры прямо из этого письма.`,
    updateData: {
      version: '1.2.0',
      archiveName: 'Naruto_RPG_Игра_для_Друзей.zip',
      downloadUrl: '/api/updates/download',
      fileSize: '201 MB',
      size: '201 MB'
    }
  },
  {
    id: 'mail_hokage_genin',
    category: 'hokage', // 🟢 Приказ Хокаге
    title: 'Приказ Хокаге: Присвоение звания и приветствие защитника Листа',
    sender: 'Совет Старейшин & Третий Хокаге',
    date: 'Сегодня',
    timestamp: Date.now() - 3600000,
    read: false,
    content: `Именем Совета Конохи и волей Третьего Хокаге!

Совет Конохи официально присвоил вам статус Защитника Деревни Скрытого Листа. Ваш начальный ранг — Генин (Ур. 1). 
Сражайтесь на Боевой Арене, изучайте 248 техник шиноби, одерживайте победы над соперниками в PvP дуэлях 1v1 и 2v2 и докажите Совету право носить жилет Чунина и звание Джонина!`
  },
  {
    id: 'mail_battle_report_first',
    category: 'battle', // 🟡 Боевые донесения
    title: 'Боевое донесение: Рапорт о боевом спарринге на Полигоне №7',
    sender: 'Штаб Тактического Анализа Конохи',
    date: 'Сегодня',
    timestamp: Date.now() - 7200000,
    read: false,
    content: `Рапорт наблюдателя штаба:
• Локация: Тренировочный полигон №7 Скрытого Листа.
• Итог: Успешное выполнение боевой задачи, отработка печатей и стихийных связок.
• Результат: Зачёт по боевой подготовке шиноби.
• Замечания Мастера: отличная концентрация чакры и молниеносная реакция при контратаках.`
  }
];

class NotificationManager {
  constructor() {
    this.listeners = new Set();
    this.notifications = this.loadNotifications();
  }

  loadNotifications() {
    try {
      if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) {
            return parsed;
          }
        }
      }
    } catch (e) {
      console.warn('[NotificationManager] Error reading storage:', e);
    }
    // Если пусто — сохраняем начальные
    this.saveNotifications(DEFAULT_NOTIFICATIONS);
    return DEFAULT_NOTIFICATIONS;
  }

  saveNotifications(list) {
    try {
      if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
      }
    } catch (e) {
      console.warn('[NotificationManager] Error saving storage:', e);
    }
  }

  subscribe(cb) {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  notify() {
    this.listeners.forEach(cb => cb(this.notifications));
  }

  getAll() {
    return this.notifications;
  }

  getUnreadCount() {
    return this.notifications.filter(n => !n.read).length;
  }

  markAsRead(id) {
    let changed = false;
    this.notifications = this.notifications.map(n => {
      if (n.id === id && !n.read) {
        changed = true;
        return { ...n, read: true };
      }
      return n;
    });
    if (changed) {
      this.saveNotifications(this.notifications);
      this.notify();
    }
  }

  markAllAsRead() {
    this.notifications = this.notifications.map(n => ({ ...n, read: true }));
    this.saveNotifications(this.notifications);
    this.notify();
  }

  deleteNotification(id) {
    this.notifications = this.notifications.filter(n => n.id !== id);
    this.saveNotifications(this.notifications);
    this.notify();
  }

  clearAll() {
    this.notifications = [];
    this.saveNotifications(this.notifications);
    this.notify();
  }

  // Добавить новое уведомление
  addNotification({ category, title, sender, content, updateData = null, clanInviteData = null }) {
    const newMail = {
      id: 'mail_' + Math.random().toString(36).substring(2, 9) + '_' + Date.now(),
      category: category || 'village',
      title: title || 'Новое сообщение',
      sender: sender || 'Почтовая служба Конохи',
      date: 'Сегодня, ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      timestamp: Date.now(),
      read: false,
      content: content || '',
      updateData: updateData || null,
      clanInviteData: clanInviteData || null
    };

    this.notifications = [newMail, ...this.notifications];
    this.saveNotifications(this.notifications);
    this.notify();
    return newMail;
  }

  // Быстрый метод: добавить боевое донесение
  addBattleReport({ opponentName, resultText, isPvp = true, isWinner = false, roundCount = 1, level, rankTitle, xpGain, totalXp }) {
    const xpStr = (isPvp && xpGain > 0) ? `• Начислено опыта: +${xpGain} XP\n` : '';
    const progressNote = isPvp 
      ? (isWinner ? `• Прогресс шиноби: Зачислена победа в послужной список! Текущий уровень: ${level || 1} (${rankTitle || 'Генин'}).` : `• Прогресс шиноби: Боевой опыт получен. Уровень: ${level || 1} (${rankTitle || 'Генин'}).`)
      : '• Примечание: Тренировочный бой на полигоне с ИИ. Опыт XP и уровни шиноби повышаются строго за сражения с живыми игроками.';

    const battleTypeStr = isPvp ? 'PvP Сражение шиноби' : 'Тренировочный бой с ИИ';

    return this.addNotification({
      category: 'battle', // 🟡 Жёлтая подсветка
      title: `Боевое донесение: Поединок против ${opponentName || 'противника'}`,
      sender: 'Судейская Коллегия Шиноби',
      content: `Итоги завершённого сражения:
• Тип дуэли: ${battleTypeStr}
• Результат: ${resultText || 'Дуэль завершена'}
• Пройдено раундов: ${roundCount || 1}
${xpStr ? xpStr + '\n' : ''}${progressNote}

Все протоколы дуэли сохранены в Летописи боя.`
    });
  }

  // Быстрый метод: добавить приказ Хокаге (повышение ранга)
  addHokagePromotion({ newRank, level }) {
    return this.addNotification({
      category: 'hokage', // 🟢 Зелёная подсветка
      title: `Приказ Хокаге: Совет Конохи присвоил вам ранг «${newRank}»!`,
      sender: 'Резиденция Хокаге Конохи',
      content: `Приказ Хокаге №${Math.floor(100 + Math.random() * 900)}:
Совет Конохи и Хокаге рассмотрели ваши боевые заслуги в PvP и объявляют о присвоении вам ранга «${newRank}» (Уровень ${level})!

Деревня гордится вашими победами. Продолжайте нести Волю Огня!`
    });
  }

  // Быстрый метод: добавить приказ Хокаге о получении титула
  addTitleUnlockedNotification({ titleName, titleRank, description }) {
    return this.addNotification({
      category: 'hokage', // 🟢 Зелёная подсветка
      title: `Приказ Хокаге: Вам присвоен Боевой Титул «${titleName}» [Ранг ${titleRank}]!`,
      sender: 'Резиденция Хокаге & Зал Славы',
      content: `Решением Совета Конохи за выдающиеся боевые достижения вам дарован почётный титул шиноби:
      
«${titleName}» (Ранг ${titleRank})
Заслуга: ${description}

Вы можете экипировать этот титул в окне «Титулы», и он будет гордо сиять рядом с вашим именем во всех дуэлях и таблице лидеров!`
    });
  }

  // Получить сохранённую версию, которую игрок уже просмотрел / скачал
  getLastSeenVersion() {
    try {
      if (typeof localStorage !== 'undefined') {
        return localStorage.getItem(LAST_SEEN_VERSION_KEY) || null;
      }
    } catch (e) {
      console.warn('[NotificationManager] Error reading last seen version:', e);
    }
    return null;
  }

  // Обновить naruto_last_seen_version при скрытии или скачивании обновления
  setLastSeenVersion(version) {
    if (!version) return;
    const clean = cleanVersion(version);
    try {
      if (typeof localStorage !== 'undefined') {
        const current = this.getLastSeenVersion();
        if (!current || compareSemver(clean, current) >= 0) {
          localStorage.setItem(LAST_SEEN_VERSION_KEY, clean);
        }
      }
    } catch (e) {
      console.warn('[NotificationManager] Error saving last seen version:', e);
    }
    this.notify();
  }

  // Проверка: является ли версия более новой, чем просмотренная игроком
  isVersionNewerThanLastSeen(version) {
    if (!version) return false;
    const lastSeen = this.getLastSeenVersion();
    if (!lastSeen) return true;
    return compareSemver(version, lastSeen) > 0;
  }

  // Проверка: есть ли непрочитанное обновление игры (учитывает naruto_last_seen_version)
  hasUnreadUpdate() {
    return this.notifications.some(n => {
      if (n.read) return false;
      const isUp = !!n.updateData || n.id?.startsWith('mail_update') || n.id === 'master_game_update_scroll';
      if (!isUp) return false;
      const ver = n.updateData?.version || extractVersionFromText(n.title);
      if (ver) {
        return this.isVersionNewerThanLastSeen(ver);
      }
      return true;
    });
  }

  // Отметить все обновления игры как прочитанные
  markAllUpdatesAsRead() {
    let changed = false;
    this.notifications = this.notifications.map(n => {
      const isUp = !!n.updateData || n.id?.startsWith('mail_update') || n.id === 'master_game_update_scroll';
      if (isUp && !n.read) {
        changed = true;
        return { ...n, read: true };
      }
      return n;
    });
    if (changed) {
      this.saveNotifications(this.notifications);
      this.notify();
    }
  }

  // Получить самое свежее доступное обновление с учётом семантических версий
  getLatestUpdate() {
    let latest = null;
    this.notifications.forEach(n => {
      if (n.updateData && n.updateData.version) {
        if (!latest || compareSemver(n.updateData.version, latest.updateData.version) > 0) {
          latest = n;
        }
      }
    });
    return latest;
  }

  /**
   * computeCumulativeUpdateNotice
   * Вычисляет единый плавающий баннер для САМОЙ СВЕЖЕЙ версии,
   * исключая множественные всплывающие окна ('не клацать каждое по очереди')
   * и кумулятивно рассчитывая количество пропущенных патчей.
   */
  computeCumulativeUpdateNotice(incomingUpdate = null) {
    const lastSeen = this.getLastSeenVersion();
    const versionMap = new Map();

    // 1. Из реестра патчей
    if (Array.isArray(DEFAULT_PATCH_HISTORY)) {
      DEFAULT_PATCH_HISTORY.forEach(p => {
        const ver = cleanVersion(p.version);
        versionMap.set(ver, {
          version: ver,
          title: p.title,
          archiveName: p.archiveName || 'Naruto_RPG_Игра_для_Друзей.zip',
          downloadUrl: p.downloadUrl || '/Naruto_RPG_Игра_для_Друзей.zip',
          size: p.size || '201 MB',
          changelog: p.highlights || p.changelog || []
        });
      });
    }

    // 2. Из писем в Почте Конохи
    this.notifications.forEach(n => {
      let ver = null;
      if (n.updateData && n.updateData.version) {
        ver = cleanVersion(n.updateData.version);
      } else {
        ver = extractVersionFromText(n.title) || extractVersionFromText(n.content);
      }
      if (ver) {
        const prev = versionMap.get(ver) || {};
        versionMap.set(ver, {
          ...prev,
          version: ver,
          title: n.title || prev.title,
          archiveName: n.updateData?.archiveName || prev.archiveName || 'Naruto_RPG_Игра_для_Друзей.zip',
          downloadUrl: n.updateData?.downloadUrl || prev.downloadUrl || '/Naruto_RPG_Игра_для_Друзей.zip',
          size: n.updateData?.size || n.updateData?.sizeMb || prev.size || '201 MB',
          mailId: n.id || prev.mailId
        });
      }
    });

    // 3. Из входящего обновления (сокет или REST)
    if (incomingUpdate) {
      const inVer = incomingUpdate.version
        ? cleanVersion(incomingUpdate.version)
        : extractVersionFromText(incomingUpdate.title || incomingUpdate.content);
      if (inVer) {
        const prev = versionMap.get(inVer) || {};
        versionMap.set(inVer, {
          ...prev,
          version: inVer,
          title: incomingUpdate.title || prev.title,
          archiveName: incomingUpdate.archiveName || prev.archiveName || 'Naruto_RPG_Игра_для_Друзей.zip',
          downloadUrl: incomingUpdate.downloadUrl || prev.downloadUrl || '/Naruto_RPG_Игра_для_Друзей.zip',
          size: incomingUpdate.sizeMb || incomingUpdate.size || prev.size || '201 MB',
          mailId: incomingUpdate.mailId || prev.mailId,
          missedCount: incomingUpdate.missedCount || incomingUpdate.missedUpdates || null,
          changelog: incomingUpdate.changelog || prev.changelog
        });
      }
    }

    if (versionMap.size === 0) return null;

    // Сортировка версий по возрастанию
    const allVersions = Array.from(versionMap.keys()).sort(compareSemver);
    const latestVersion = allVersions[allVersions.length - 1];

    // Если игрок уже видел или закрыл эту версию — НЕ показываем повторно!
    if (lastSeen && compareSemver(latestVersion, lastSeen) <= 0) {
      return null;
    }

    // Подсчет пропущенных версий между lastSeen и latestVersion
    const baseline = lastSeen || '1.0.0';
    const missedVersions = allVersions.filter(v => 
      compareSemver(v, baseline) > 0 && compareSemver(v, latestVersion) <= 0
    );

    let missedCount = missedVersions.length;

    // Если входящий payload явно содержит количество пропущенных патчей:
    const explicitCount = incomingUpdate?.missedCount || incomingUpdate?.missedUpdates || incomingUpdate?.patchCount;
    if (typeof explicitCount === 'number' && explicitCount > missedCount) {
      missedCount = explicitCount;
    }

    // Подстраховка по разнице версий (например, с 1.0.0 до 1.3.0 = 3 патча)
    const pBase = parseSemver(baseline);
    const pLat = parseSemver(latestVersion);
    if (pBase[0] === pLat[0]) {
      const semverDiff = (pLat[1] - pBase[1]) * 10 + (pLat[2] - pBase[2]);
      if (semverDiff > missedCount) {
        missedCount = Math.max(missedCount, semverDiff);
      }
    }

    const latestData = versionMap.get(latestVersion);
    const missedUpdatesText = missedCount > 1 ? getMissedPatchesText(missedCount) : null;

    return {
      version: latestVersion,
      title: latestData?.title || `Вышло свежее обновление v${latestVersion}!`,
      archiveName: latestData?.archiveName || 'Naruto_RPG_Игра_для_Друзей.zip',
      downloadUrl: latestData?.downloadUrl || '/Naruto_RPG_Игра_для_Друзей.zip',
      size: latestData?.size || '201 MB',
      sizeMb: latestData?.size || '201 MB',
      mailId: latestData?.mailId || null,
      missedCount,
      missedUpdatesText,
      changelog: latestData?.changelog || []
    };
  }

  // Добавить или обновить письмо с пакетом обновления игры
  addGameUpdateNotification({
    version = '1.2.0',
    archiveName = 'Naruto_RPG_Игра_для_Друзей.zip',
    downloadUrl = '/api/updates/download',
    size = '201 MB',
    fileSize = null,
    changelog = '',
    title = '',
    content = '',
    sender = ''
  } = {}) {
    const finalSize = size || fileSize || '201 MB';
    const existingIndex = this.notifications.findIndex(n => n.updateData && n.updateData.version === version);
    if (existingIndex !== -1) {
      // Preserve read state if player already read or dismissed this update version
      this.notifications[existingIndex].updateData = {
        version,
        archiveName,
        downloadUrl,
        size: finalSize,
        fileSize: finalSize
      };
      this.saveNotifications(this.notifications);
      this.notify();
      return this.notifications[existingIndex];
    }

    const defaultContent = changelog || `Шиноби Деревни Скрытого Листа! Доступно новое официальное обновление игры v${version}.

Что включено в этот релиз:
• ⛩️ Фотореалистичные 3D CGI-рамки шиноби (MLBB) с кристаллами и аурами.
• 🔮 3D-сферы Додзюцу со слежением за курсором мыши в реальном времени.
• ⚔️ Балансировка 248 техник шиноби и тактического боевого движка.
• 📦 Портативный ZIP-архив с автономным исполняемым файлом NarutoRPG.exe для игры с друзьями!`;

    return this.addNotification({
      category: 'village',
      title: title || `Вести деревни: Доступно официальное обновление игры v${version}!`,
      sender: sender || 'Канцелярия Скрытого Листа & Создатель',
      content: content || defaultContent,
      updateData: {
        version,
        archiveName,
        downloadUrl,
        size: finalSize,
        fileSize: finalSize
      }
    });
  }
}

export const notificationManager = new NotificationManager();

/**
 * downloadGameArchive
 * Высокопроизводительное скачивание 201MB ZIP-архива обновления игры.
 * - Чистый Direct Anchor Stream (напрямую на диск, 0 MB нагрузки на ОЗУ, нативный прогресс, HTTP Range 206)
 * - Динамическое разрешение backendUrl для Electron (`file:///`) и браузеров
 * - Каскадные фоллбеки: Direct Anchor -> Blob -> Electron Shell -> window.open
 */
export async function downloadGameArchive({ 
  downloadUrl = '/api/updates/download', 
  archiveName = 'Naruto_RPG_Игра_для_Друзей.zip', 
  backendUrl = '',
  preferBlob = false
} = {}) {
  const filename = archiveName || 'Naruto_RPG_Игра_для_Друзей.zip';
  let targetUrl = downloadUrl || '/api/updates/download';

  // Разрешаем абсолютный URL для Electron (file:///) и внешнего клиента
  if (!targetUrl.startsWith('http://') && !targetUrl.startsWith('https://') && !targetUrl.startsWith('blob:')) {
    let base = (backendUrl || '').trim();
    if (!base && typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('naruto_server_ip');
        if (stored && stored.trim()) {
          const s = stored.trim();
          base = s.startsWith('http') ? s : `http://${s}:4000`;
        }
      } catch {}
      if (!base && window.location) {
        if (window.location.protocol !== 'file:' && window.location.origin && window.location.origin !== 'null') {
          base = window.location.origin;
        }
      }
    }
    if (!base) {
      base = getBackendUrl() || OFFICIAL_ONLINE_SERVER;
    }
    const cleanPath = targetUrl.startsWith('/') ? targetUrl : `/${targetUrl}`;
    targetUrl = `${base.replace(/\/+$/, '')}${cleanPath}`;
  }

  console.log('[downloadGameArchive] Запуск потокового скачивания обновления:', { targetUrl, filename, preferBlob });

  // 1. DIRECT ANCHOR STREAM (Основной метод для архива 201MB)
  // Потоковая передача напрямую на диск через браузерный / Electron загрузчик
  // с поддержкой HTTP Range 206 (докачка при сбое), нулевой нагрузкой на ОЗУ (0 MB RAM)
  // и встроенным системным индикатором прогресса.
  if (!preferBlob) {
    try {
      const link = document.createElement('a');
      link.href = targetUrl;
      link.download = filename;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      return { success: true, method: 'direct_anchor', url: targetUrl };
    } catch (err) {
      console.warn('[downloadGameArchive] Direct anchor stream failed, falling back:', err);
    }
  }

  // 2. Fallback: Blob-скачивание (используется только если direct anchor заблокирован или при preferBlob)
  try {
    const res = await fetch(targetUrl);
    if (res.ok) {
      const blob = await res.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      const timer = setTimeout(() => {
        try { window.URL.revokeObjectURL(blobUrl); } catch (e) {}
      }, 30000);
      if (timer && typeof timer.unref === 'function') timer.unref();
      return { success: true, method: 'blob', url: targetUrl };
    } else {
      console.warn('[downloadGameArchive] Fetch status not ok:', res.status);
    }
  } catch (err) {
    console.warn('[downloadGameArchive] Fetch blob failed, falling back to window.open / shell:', err);
  }

  // 3. Fallback: Electron shell.openExternal (если запущен в десктопном приложении)
  if (typeof window !== 'undefined' && window.electronAPI && typeof window.electronAPI.openExternal === 'function') {
    try {
      await window.electronAPI.openExternal(targetUrl);
      return { success: true, method: 'electron_open_external', url: targetUrl };
    } catch (err) {
      console.warn('[downloadGameArchive] electronAPI.openExternal failed:', err);
    }
  }

  // 4. Fallback: window.open
  try {
    if (typeof window !== 'undefined') {
      window.open(targetUrl, '_blank');
      return { success: true, method: 'window_open', url: targetUrl };
    }
  } catch (err) {
    console.error('[downloadGameArchive] All download strategies failed:', err);
    throw err;
  }
}
