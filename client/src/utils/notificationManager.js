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

export const CLIENT_VERSION = DEFAULT_PATCH_HISTORY[0].version;
const UPDATE_PATH = '/api/updates/download';
const archiveName = 'Naruto_RPG_Windows.zip';

function readLocal(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch { return fallback; }
}

// Письма и отметки удаления сохраняются вместе. Пустая папка — допустимое состояние.
export class NotificationManager {
  constructor() {
    this.listeners = new Set();
    this.setAccount(null);
  }

  setAccount(email) {
    const suffix = String(email || '').trim().toLowerCase() || 'guest';
    const key = STORAGE_KEY + ':v2:' + suffix;
    if (this.key === key) return;
    this.key = key;
    const saved = readLocal(key, null);
    // Старый общий ящик перенесём только к прежнему владельцу.
    const ownerKey = STORAGE_KEY + ':legacy-user';
    const owner = readLocal(ownerKey, null) || String(readLocal('naruto_user_profile', null)?.email || 'guest').toLowerCase();
    const legacy = suffix === owner && !saved ? readLocal(STORAGE_KEY, []) : [];
    if (legacy.length) {
      try { localStorage.setItem(ownerKey, JSON.stringify(owner)); } catch {}
    }
    const source = saved?.messages ?? legacy;
    this.deleted = new Set(Array.isArray(saved?.deleted) ? saved.deleted : []);
    this.seen = saved?.seen || null;
    this.notifications = [];
    const keys = new Set();
    for (const item of Array.isArray(source) ? source : []) {
      if (!item?.id || item.id === 'mail_update_110' || item.id === 'mail_battle_report_first') continue;
      const version = item.updateData?.version;
      const identity = version ? 'update:' + cleanVersion(version) : item.id;
      if (keys.has(identity) || this.deleted.has(identity)) continue;
      keys.add(identity);
      this.notifications.push(version && compareSemver(version, CLIENT_VERSION) <= 0 ? {...item, read: true} : item);
    }
    this.latestPackage = null;
    this.highestVersion = saved?.highestVersion || CLIENT_VERSION;
    this.save();
  }

  save() {
    try {
      localStorage.setItem(this.key, JSON.stringify({
        messages: this.notifications, deleted: [...this.deleted], seen: this.seen, highestVersion: this.highestVersion
      }));
      this.storageError = false;
    } catch { this.storageError = true; }
    this.listeners.forEach(cb => cb(this.notifications));
  }

  subscribe(cb) {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  getAll() { return this.notifications; }
  getUnreadCount() { return this.notifications.filter(n => !n.read).length; }
  getLastSeenVersion() { return this.seen; }
  isVersionNewerThanLastSeen(version) {
    return compareSemver(version, CLIENT_VERSION) > 0 && compareSemver(version, this.seen) > 0;
  }
  setLastSeenVersion(version) {
    if (!this.isVersionNewerThanLastSeen(version)) return;
    this.seen = cleanVersion(version);
    this.save();
  }

  markReadWhere(predicate) {
    this.notifications = this.notifications.map(item => {
      if (!predicate(item)) return item;
      const version = item.updateData?.version;
      if (version && this.isVersionNewerThanLastSeen(version)) this.seen = cleanVersion(version);
      return item.read ? item : { ...item, read: true };
    });
    this.save();
  }
  markAsRead(id) { this.markReadWhere(item => item.id === id); }
  markAllAsRead() { this.markReadWhere(() => true); }
  markAllUpdatesAsRead() { this.markReadWhere(item => !!item.updateData); }

  deleteNotification(id) {
    const item = this.notifications.find(n => n.id === id);
    if (!item) return;
    if (item.updateData?.version) {
      const version = cleanVersion(item.updateData.version);
      this.deleted.add('update:' + version);
      if (this.isVersionNewerThanLastSeen(version)) this.seen = version;
    }
    this.deleted.add(item.id);
    this.notifications = this.notifications.filter(n => n.id !== id);
    this.save();
  }

  clearAll() {
    for (const item of this.notifications) {
      this.deleted.add(item.id);
      if (item.updateData?.version) this.deleted.add('update:' + cleanVersion(item.updateData.version));
    }
    this.notifications = [];
    this.save();
  }

  addNotification({ id, category, title, sender, content, timestamp, announcementTime, updateData = null, clanInviteData = null }) {
    if (id && (this.deleted.has(id) || this.notifications.some(n => n.id === id))) return null;
    const mail = {
      id: id || 'mail_' + Math.random().toString(36).slice(2) + '_' + Date.now(),
      category: category || 'village',
      title: title || 'Новое сообщение',
      sender: sender || 'Почтовая служба Конохи',
      timestamp: Number(timestamp) || Date.now(),
      read: false,
      content: content || '',
      updateData, clanInviteData, announcementTime
    };
    this.notifications = [mail, ...this.notifications].sort((a, b) => b.timestamp - a.timestamp);
    this.save();
    return mail;
  }

  addSystemNotice({title, body}) {
    return this.addNotification({category: 'system', title, content: body});
  }

  addClanInvitationNotification(invite) {
    if (!invite?.clanId) return null;
    return this.addNotification({
      id: invite.id, category: 'clan', title: 'Приглашение в клан «' + invite.clanName + '»',
      sender: invite.fromName, content: 'Вас приглашают вступить в клан. Выберите ответ ниже.',
      clanInviteData: invite
    });
  }

  receiveAnnouncement(ann) {
    if (!ann?.id || !ann.title || !ann.content) return null;
    if (ann.updateData?.version) {
      return this.addGameUpdateNotification({...ann.updateData, announcement: ann});
    }
    return this.addNotification(ann);
  }

  // Быстрый метод: добавить боевое донесение
  addBattleReport({opponentName,resultText,isPvp=true,roundCount=1,level,rankTitle,xpGain,mmr,mmrDelta}) {
    const xpStr='• Получено +'+(xpGain ?? 0)+' XP';
    const progressNote='• Ур. '+level+' · '+rankTitle+(isPvp?' · '+(mmr ?? 1000)+' MMR ('+(mmrDelta>0?'+':'')+(mmrDelta ?? 0)+')':' · Лимит тренировок 500 XP в сутки');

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

  getLatestUpdate() {
    return this.notifications.filter(n => n.updateData?.version)
      .sort((a, b) => compareSemver(b.updateData.version, a.updateData.version))[0] || null;
  }

  hasUnreadUpdate() { return !!this.computeCumulativeUpdateNotice(); }

  computeCumulativeUpdateNotice() {
    const mail = this.getLatestUpdate();
    if (!mail || mail.read || !this.isVersionNewerThanLastSeen(mail.updateData.version)) return null;
    const patch = this.latestPackage;
    if (!patch || patch.version !== mail.updateData.version) return null;
    return {...patch, title: mail.title, mailId: mail.id};
  }

  addGameUpdateNotification(data = {}) {
    if (!/^v?\d+\.\d+\.\d+$/.test(data.version)) return null;
    const version = cleanVersion(data.version);
    const ann = data.announcement;
    if (compareSemver(version, this.highestVersion) < 0) return null;
    if (data.available !== false) this.highestVersion = version;
    // Объявление может прийти раньше метаданных файла. Только текущий ответ сервера разрешает загрузку.
    if (!ann) {
      this.latestPackage = data.available === false ? null : {
        version, downloadUrl: UPDATE_PATH, archiveName,
        size: data.sizeMb || data.size || '', missedCount: data.missedCount || 1
      };
    }
    if (data.available === false || compareSemver(version, CLIENT_VERSION) <= 0 ||
        this.deleted.has('update:' + version)) {
      if (!ann) this.listeners.forEach(cb => cb(this.notifications));
      return null;
    }

    const existing = this.notifications.find(n => n.updateData?.version && cleanVersion(n.updateData.version) === version);
    const changelog = Array.isArray(data.changelog) ? data.changelog.map(c => '• ' + c).join('\n') : data.changelog;
    const updateData = { version, archiveName, downloadUrl: UPDATE_PATH, size: data.sizeMb || data.size || '' };
    if (existing) {
      // Повторные ответы REST и Socket.IO не сбрасывают прочтение и текст автора.
      this.notifications = this.notifications.map(n => n !== existing ? n : {
        ...n,
        ...(ann && (!n.announcementTime || n.announcementTime < ann.timestamp) ? {
          content: ann.content, title: ann.title, sender: ann.sender, announcementTime: ann.timestamp
        } : {}),
        updateData
      });
      this.save();
      return null;
    }

    // Старые версии остаются в архиве. Для каждого релиза показываем одно письмо.
    this.notifications = this.notifications.map(n => n.updateData ? {...n, read: true} : n);
    return this.addNotification({
      id: 'update:' + version,
      category: 'system',
      title: ann?.title || data.title || 'Обновление игры v' + version,
      sender: ann?.sender || 'Канцелярия Конохи',
      content: ann?.content || data.content || changelog || 'Доступна новая версия игры.',
      timestamp: ann?.timestamp, announcementTime: ann?.timestamp,
      updateData
    });
  }
}

export const notificationManager = new NotificationManager();

// Сервер выбирает актуальный архив. Ссылка внутри старого письма не должна менять адрес загрузки.
export async function downloadGameArchive({backendUrl, version} = {}) {
  const base = (backendUrl || getBackendUrl() || OFFICIAL_ONLINE_SERVER).replace(/\/+$/, '');
  const target = new URL(UPDATE_PATH, base);
  if (!['http:', 'https:'].includes(target.protocol)) throw new Error('Недопустимый адрес сервера.');
  if (version) target.searchParams.set('version', cleanVersion(version));
  const res = await fetch(target, { method: 'HEAD', cache: 'no-store' });
  if (res.status === 409) throw new Error('Версия пакета изменилась. Обновите список патчей.');
  if (!res.ok || !res.headers.get('content-type')?.includes('zip')) {
    throw new Error('Архив пока недоступен. Повторите попытку позже.');
  }
  if (window.electronAPI?.downloadPatch) {
    const result = await window.electronAPI.downloadPatch(target.href);
    if (result?.canceled) return { canceled: true };
    return { success: true, method: 'electron', url: target.href };
  }
  const link = document.createElement('a');
  link.href = target.href;
  link.download = archiveName;
  link.rel = 'noopener noreferrer';
  document.body.appendChild(link);
  try { link.click(); } finally { link.remove(); }
  return { success: true, method: 'direct_anchor', url: target.href };
}
