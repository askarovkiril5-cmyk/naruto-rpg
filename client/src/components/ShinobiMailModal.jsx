import React, { useState, useEffect, useMemo } from 'react';
import { 
  X, Scroll, Check, Trash2, Download, RefreshCw, 
  ExternalLink, Sparkles, AlertCircle, CheckCircle2, ChevronRight,
  ChevronDown, ChevronUp, Shield, Swords, Bell, Mail, ArrowDownToLine,
  HardDrive, Package, History, Layers, Flame, ArrowUpRight
} from 'lucide-react';
import { notificationManager, downloadGameArchive } from '../utils/notificationManager';
import { audioManager } from '../utils/audioManager';
import { getClanEmblemById } from '../data/clanEmblemsData';
import { getAllGamePatches, getLatestGamePatch } from '../data/gamePatchHistory.js';

const MASTER_UPDATE_ID = 'master_game_update_scroll';

export default function ShinobiMailModal({ 
  isOpen, 
  onClose, 
  backendUrl, 
  userProfile, 
  playerName, 
  onClanJoined,
  initialMailId = null,
  isInBattle = false
}) {
  const [notifications, setNotifications] = useState(() => notificationManager.getAll());
  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'system' | 'hokage' | 'battle' | 'village' | 'clan'
  const [selectedMailId, setSelectedMailId] = useState(initialMailId || MASTER_UPDATE_ID);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadingPatchVersion, setDownloadingPatchVersion] = useState(null);
  const [downloadSuccess, setDownloadSuccess] = useState(false);
  const [downloadError, setDownloadError] = useState(null);
  const [clanResponseStatus, setClanResponseStatus] = useState({}); // mailId -> status text
  const [isArchiveExpanded, setIsArchiveExpanded] = useState(false);
  const [expandedPatchMap, setExpandedPatchMap] = useState({});

  useEffect(() => {
    return notificationManager.subscribe((list) => {
      setNotifications([...list]);
    });
  }, []);

  // 1. Агрегация всех сообщений об обновлениях игры в ЕДИНЫЙ Мастер-Свиток
  const { masterUpdateMail, nonUpdateNotifications, allPatches, latestPatch, previousPatches } = useMemo(() => {
    const updateMails = notifications.filter(n => 
      Boolean(n.updateData) || 
      n.id === MASTER_UPDATE_ID ||
      n.id?.startsWith('mail_update') ||
      n.title?.toLowerCase().includes('обновлен')
    );

    const nonUpdateList = notifications.filter(n => !updateMails.some(u => u.id === n.id));

    // Извлекаем динамические патч-ноутсы
    const dynamicUpdates = updateMails.map(m => {
      const verMatch = m.updateData?.version || m.title?.match(/v?(\d+\.\d+\.\d+)/i)?.[1];
      return {
        version: verMatch,
        title: m.title,
        content: m.content,
        size: m.updateData?.size || m.updateData?.fileSize,
        archiveName: m.updateData?.archiveName,
        downloadUrl: m.updateData?.downloadUrl,
        date: m.date,
        timestamp: m.timestamp
      };
    }).filter(u => Boolean(u.version));

    const patches = getAllGamePatches(dynamicUpdates);
    const topPatch = patches[0];
    const prevPatches = patches.slice(1);

    // Мастер-свиток считается прочитанным, если прочитаны все исходные письма об обновлениях
    const isMasterRead = updateMails.length === 0 || updateMails.every(m => m.read);

    const masterMail = {
      id: MASTER_UPDATE_ID,
      category: 'system',
      title: '📜 Свиток Обновления Игры',
      sender: 'Совет Конохи & Создатель (Кирилл)',
      date: topPatch.releaseDate || 'Сегодня',
      timestamp: updateMails[0]?.timestamp || Date.now(),
      read: isMasterRead,
      isMasterUpdate: true,
      latestPatch: topPatch,
      previousPatches: prevPatches,
      allPatches: patches,
      updateData: {
        version: topPatch.version,
        archiveName: topPatch.archiveName,
        downloadUrl: topPatch.downloadUrl,
        size: topPatch.size,
        fileSize: topPatch.size
      }
    };

    return {
      masterUpdateMail: masterMail,
      nonUpdateNotifications: nonUpdateList,
      allPatches: patches,
      latestPatch: topPatch,
      previousPatches: prevPatches
    };
  }, [notifications]);

  // Выбор начального письма при открытии модального окна
  useEffect(() => {
    if (isOpen) {
      if (initialMailId) {
        if (initialMailId.startsWith('mail_update') || initialMailId === MASTER_UPDATE_ID) {
          setSelectedMailId(MASTER_UPDATE_ID);
          notificationManager.markAllUpdatesAsRead();
        } else {
          setSelectedMailId(initialMailId);
          notificationManager.markAsRead(initialMailId);
        }
      } else if (!selectedMailId) {
        setSelectedMailId(MASTER_UPDATE_ID);
      }
    }
  }, [isOpen, initialMailId]);

  if (!isOpen) return null;

  // Формирование списка писем для текущей активной вкладки
  const filteredNotifications = (() => {
    switch (activeTab) {
      case 'system':
        return [masterUpdateMail, ...nonUpdateNotifications.filter(n => n.category === 'system')];
      case 'village':
        return [masterUpdateMail, ...nonUpdateNotifications.filter(n => n.category === 'village')];
      case 'hokage':
        return nonUpdateNotifications.filter(n => n.category === 'hokage');
      case 'battle':
        return nonUpdateNotifications.filter(n => n.category === 'battle');
      case 'clan':
        return nonUpdateNotifications.filter(n => n.category === 'clan');
      case 'all':
      default:
        return [masterUpdateMail, ...nonUpdateNotifications];
    }
  })();

  const selectedMail = (selectedMailId === MASTER_UPDATE_ID)
    ? masterUpdateMail
    : (notifications.find(n => n.id === selectedMailId) || filteredNotifications[0] || masterUpdateMail);

  const handleSelectMail = (item) => {
    setSelectedMailId(item.id);
    if (item.isMasterUpdate || item.id === MASTER_UPDATE_ID) {
      notificationManager.markAllUpdatesAsRead();
    } else if (!item.read) {
      notificationManager.markAsRead(item.id);
    }
  };

  const handleMarkAllRead = () => {
    notificationManager.markAllAsRead();
    notificationManager.markAllUpdatesAsRead();
  };

  const handleDeleteCurrent = (id, e) => {
    e?.stopPropagation();
    if (id === MASTER_UPDATE_ID) return;
    notificationManager.deleteNotification(id);
    if (selectedMailId === id) {
      setSelectedMailId(MASTER_UPDATE_ID);
    }
  };

  const handleDownloadUpdate = async (patch) => {
    const targetPatch = patch || latestPatch;
    try {
      setDownloadingPatchVersion(targetPatch.version);
      setIsDownloading(true);
      setDownloadError(null);
      audioManager.playSfx('click');

      await downloadGameArchive({
        downloadUrl: targetPatch.downloadUrl || '/api/updates/download',
        archiveName: targetPatch.archiveName || 'Naruto_RPG_Игра_для_Друзей.zip',
        backendUrl
      });

      audioManager.playSfx('notification');
      setDownloadSuccess(true);
      setTimeout(() => {
        setDownloadSuccess(false);
      }, 5000);
    } catch (err) {
      console.error('[ShinobiMailModal] Download error:', err);
      setDownloadError('Не удалось скачать обновление. Проверьте соединение с сервером.');
    } finally {
      setIsDownloading(false);
      setDownloadingPatchVersion(null);
    }
  };

  const handleReloadGame = () => {
    if (isInBattle) {
      const confirmReload = window.confirm(
        '⚠️ Внимание! Вы находитесь в разгаре сражения!\nПерезагрузка прервет связь с ареной и приведет к выходу из дуэли.\n\nВы действительно хотите применить патч прямо сейчас?'
      );
      if (!confirmReload) return;
    }
    window.location.reload();
  };

  const togglePatchAccordionItem = (version) => {
    setExpandedPatchMap(prev => ({
      ...prev,
      [version]: !prev[version]
    }));
  };

  const myIdentifier = userProfile?.email || userProfile?.name || playerName || 'shinobi';

  const handleAcceptClanInvite = async (mail) => {
    if (!mail?.clanInviteData?.clanId) return;
    try {
      const res = await fetch(`${backendUrl}/api/clans/respond-invite`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clanId: mail.clanInviteData.clanId,
          userKey: myIdentifier,
          accept: true
        })
      });
      const data = await res.json();
      if (data.success) {
        setClanResponseStatus(prev => ({
          ...prev,
          [mail.id]: '✓ Вы успешно вступили в ряды клана!'
        }));
        onClanJoined?.();
      } else {
        setClanResponseStatus(prev => ({
          ...prev,
          [mail.id]: `Ошибка: ${data.error || 'не удалось вступить'}`
        }));
      }
    } catch (e) {
      setClanResponseStatus(prev => ({
        ...prev,
        [mail.id]: 'Ошибка соединения с сервером.'
      }));
    }
  };

  const handleDeclineClanInvite = async (mail) => {
    if (!mail?.clanInviteData?.clanId) return;
    try {
      await fetch(`${backendUrl}/api/clans/respond-invite`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clanId: mail.clanInviteData.clanId,
          userKey: myIdentifier,
          accept: false
        })
      });
      setClanResponseStatus(prev => ({
        ...prev,
        [mail.id]: 'Приглашение отклонено.'
      }));
    } catch (e) {
      setClanResponseStatus(prev => ({
        ...prev,
        [mail.id]: 'Ошибка соединения с сервером.'
      }));
    }
  };

  const getCategoryDetails = (cat, isMaster = false) => {
    if (isMaster) {
      return {
        title: 'Свиток Обновления',
        badgeClass: 'bg-gradient-to-r from-rose-500/30 via-amber-500/25 to-orange-500/30 text-amber-300 border-amber-400/60 shadow-amber-500/30',
        borderClass: 'border-amber-400/60 hover:border-amber-300',
        activeBg: 'bg-gradient-to-r from-rose-950/80 via-amber-950/60 to-zinc-900/95',
        cardGlow: 'shadow-[0_0_25px_rgba(245,158,11,0.25)]',
        dotColor: 'bg-amber-400 animate-pulse',
        icon: '📜',
        iconName: 'Реестр Обновлений Конохи'
      };
    }

    switch (cat) {
      case 'system':
        return {
          title: 'Оповещение Системой',
          badgeClass: 'bg-gradient-to-r from-amber-500/20 via-purple-500/20 to-red-500/20 text-amber-300 border-amber-400/50 shadow-amber-500/30',
          borderClass: 'border-amber-400/50 hover:border-amber-300',
          activeBg: 'bg-gradient-to-r from-amber-950/60 via-purple-950/60 to-zinc-900/60',
          cardGlow: 'shadow-[0_0_25px_rgba(245,158,11,0.3)]',
          dotColor: 'bg-amber-400 animate-pulse',
          icon: '👑',
          iconName: 'Создатель Конохи'
        };
      case 'clan':
        return {
          title: 'Свиток Клана',
          badgeClass: 'bg-amber-950/80 text-amber-300 border-amber-500/50 shadow-amber-500/20',
          borderClass: 'border-amber-500/40 hover:border-amber-500/80',
          activeBg: 'bg-gradient-to-r from-amber-950/60 via-zinc-900/90 to-zinc-900/60',
          cardGlow: 'shadow-[0_0_20px_rgba(245,158,11,0.2)]',
          dotColor: 'bg-amber-400',
          icon: '🏯',
          iconName: 'Резиденция Клана'
        };
      case 'hokage':
        return {
          title: 'Приказ Хокаге',
          badgeClass: 'bg-emerald-950/80 text-emerald-300 border-emerald-500/50 shadow-emerald-500/20',
          borderClass: 'border-emerald-500/40 hover:border-emerald-500/80',
          activeBg: 'bg-gradient-to-r from-emerald-950/60 via-zinc-900/90 to-zinc-900/60',
          cardGlow: 'shadow-[0_0_20px_rgba(16,185,129,0.15)]',
          dotColor: 'bg-emerald-400',
          icon: '🟢',
          iconName: 'Резиденция Хокаге'
        };
      case 'battle':
        return {
          title: 'Боевые донесения',
          badgeClass: 'bg-amber-950/80 text-amber-300 border-amber-500/50 shadow-amber-500/20',
          borderClass: 'border-amber-500/40 hover:border-amber-500/80',
          activeBg: 'bg-gradient-to-r from-amber-950/60 via-zinc-900/90 to-zinc-900/60',
          cardGlow: 'shadow-[0_0_20px_rgba(245,158,11,0.15)]',
          dotColor: 'bg-amber-400',
          icon: '🟡',
          iconName: 'Штаб тактики'
        };
      case 'village':
      default:
        return {
          title: 'Вести деревни',
          badgeClass: 'bg-rose-950/80 text-rose-300 border-rose-500/50 shadow-rose-500/20',
          borderClass: 'border-rose-500/40 hover:border-rose-500/80',
          activeBg: 'bg-gradient-to-r from-rose-950/60 via-zinc-900/90 to-zinc-900/60',
          cardGlow: 'shadow-[0_0_20px_rgba(239,68,68,0.15)]',
          dotColor: 'bg-rose-400',
          icon: '🔴',
          iconName: 'Канцелярия Конохи'
        };
    }
  };

  const formatNotificationLocalTime = (item) => {
    if (!item) return '';
    const ts = item.timestamp;
    if (!ts) return item.date || 'Сегодня';
    const d = new Date(ts);
    if (isNaN(d.getTime())) return item.date || 'Сегодня';

    const now = new Date();
    const isToday = d.toDateString() === now.toDateString();
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    const isYesterday = d.toDateString() === yesterday.toDateString();

    const timeStr = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    if (isToday) {
      return `Сегодня, ${timeStr}`;
    } else if (isYesterday) {
      return `Вчера, ${timeStr}`;
    } else {
      return `${d.toLocaleDateString([], { day: '2-digit', month: '2-digit', year: 'numeric' })}, ${timeStr}`;
    }
  };

  const unreadCount = nonUpdateNotifications.filter(n => !n.read).length + (masterUpdateMail.read ? 0 : 1);
  const systemCount = 1 + nonUpdateNotifications.filter(n => n.category === 'system').length;
  const villageCount = 1 + nonUpdateNotifications.filter(n => n.category === 'village').length;
  const hokageCount = nonUpdateNotifications.filter(n => n.category === 'hokage').length;
  const battleCount = nonUpdateNotifications.filter(n => n.category === 'battle').length;
  const clanCount = nonUpdateNotifications.filter(n => n.category === 'clan').length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-3 sm:p-5 select-none animate-fadeIn">
      <div className="w-full max-w-5xl rounded-3xl border border-white/10 bg-zinc-950/98 p-4 sm:p-6 shadow-2xl text-zinc-100 flex flex-col max-h-[92vh] overflow-hidden">
        
        {/* ШАПКА ОКНА */}
        <div className="flex items-center justify-between border-b border-white/10 pb-4 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-500/20 to-orange-500/10 border border-amber-500/40 flex items-center justify-center text-amber-400 text-xl shadow-inner relative">
              <Scroll className="w-5 h-5 text-amber-400" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-rose-600 text-white font-mono text-[10px] font-black flex items-center justify-center border-2 border-zinc-950 animate-bounce">
                  {unreadCount}
                </span>
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-black tracking-wide text-zinc-100 uppercase flex items-center gap-2">
                  Почтовая служба Конохи
                </h2>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40">
                  {1 + nonUpdateNotifications.length} записей
                </span>
              </div>
              <p className="text-[11px] text-zinc-400 mt-0.5">
                Мастер-свиток обновлений, приказы Хокаге, боевые донесения и системные вести деревни.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-zinc-300 text-xs font-semibold transition cursor-pointer"
                title="Отметить все письма прочитанными"
              >
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span>Прочитать все</span>
              </button>
            )}

            <button 
              type="button"
              onClick={onClose} 
              className="p-2 rounded-xl hover:bg-white/10 text-zinc-400 hover:text-white transition cursor-pointer"
              title="Закрыть почту"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* ВКЛАДКИ КАТЕГОРИЙ */}
        <div className="mt-3.5 flex flex-wrap items-center gap-2 shrink-0 border-b border-white/10 pb-3">
          {/* Все */}
          <button
            type="button"
            onClick={() => setActiveTab('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer border ${
              activeTab === 'all'
                ? 'bg-zinc-800 text-zinc-100 border-white/30 shadow-sm'
                : 'bg-zinc-900/60 text-zinc-400 border-white/5 hover:border-white/20'
            }`}
          >
            Все ({1 + nonUpdateNotifications.length})
          </button>

          {/* 👑 Система */}
          <button
            type="button"
            onClick={() => setActiveTab('system')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 border ${
              activeTab === 'system'
                ? 'bg-gradient-to-r from-amber-950 via-purple-950 to-zinc-900 text-amber-300 border-amber-400 shadow-lg shadow-amber-500/20'
                : 'bg-zinc-900/60 text-amber-400/80 border-amber-500/20 hover:border-amber-500/40'
            }`}
          >
            <span className="text-xs">👑</span>
            <span>Система</span>
            <span className="text-[10px] opacity-75 font-mono">({systemCount})</span>
          </button>

          {/* 🟢 Приказ Хокаге */}
          <button
            type="button"
            onClick={() => setActiveTab('hokage')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 border ${
              activeTab === 'hokage'
                ? 'bg-emerald-950 text-emerald-300 border-emerald-500 shadow-lg shadow-emerald-500/20'
                : 'bg-emerald-950/30 text-emerald-400/80 border-emerald-500/20 hover:border-emerald-500/40'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-sm shadow-emerald-400" />
            <span>Приказ Хокаге</span>
            <span className="text-[10px] opacity-75 font-mono">({hokageCount})</span>
          </button>

          {/* 🟡 Боевые донесения */}
          <button
            type="button"
            onClick={() => setActiveTab('battle')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 border ${
              activeTab === 'battle'
                ? 'bg-amber-950 text-amber-300 border-amber-500 shadow-lg shadow-amber-500/20'
                : 'bg-amber-950/30 text-amber-400/80 border-amber-500/20 hover:border-amber-500/40'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-amber-400 shadow-sm shadow-amber-400" />
            <span>Боевые донесения</span>
            <span className="text-[10px] opacity-75 font-mono">({battleCount})</span>
          </button>

          {/* 🔴 Вести деревни */}
          <button
            type="button"
            onClick={() => setActiveTab('village')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 border ${
              activeTab === 'village'
                ? 'bg-rose-950 text-rose-300 border-rose-500 shadow-lg shadow-rose-500/20'
                : 'bg-rose-950/30 text-rose-400/80 border-rose-500/20 hover:border-rose-500/40'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-rose-400 shadow-sm shadow-rose-400" />
            <span>Вести деревни</span>
            <span className="text-[10px] opacity-75 font-mono">({villageCount})</span>
          </button>

          {/* 🏯 Свитки Клана */}
          <button
            type="button"
            onClick={() => setActiveTab('clan')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 border ${
              activeTab === 'clan'
                ? 'bg-amber-950 text-amber-300 border-amber-500 shadow-lg shadow-amber-500/20'
                : 'bg-amber-950/30 text-amber-400/80 border-amber-500/20 hover:border-amber-500/40'
            }`}
          >
            <span className="text-xs">🏯</span>
            <span>Свитки Клана</span>
            <span className="text-[10px] opacity-75 font-mono">({clanCount})</span>
          </button>
        </div>

        {/* ТЕЛО: ДВУХКОЛОНОЧНЫЙ ИНТЕРФЕЙС */}
        <div className="mt-3 flex-1 grid grid-cols-1 md:grid-cols-12 gap-3 overflow-hidden min-h-0">
          
          {/* ЛЕВАЯ КОЛОНКА: СПИСОК ПИСЕМ */}
          <div className="md:col-span-5 flex flex-col overflow-hidden border border-white/10 rounded-2xl bg-black/40">
            <div className="p-2.5 border-b border-white/5 bg-zinc-900/40 text-[11px] font-bold text-zinc-400 flex justify-between items-center">
              <span>Входящие свитки ({filteredNotifications.length})</span>
              <span className="text-[10px] text-zinc-500">Нажмите для чтения</span>
            </div>

            <div className="flex-1 overflow-y-auto p-2 space-y-2 scrollbar-thin">
              {filteredNotifications.length === 0 ? (
                <div className="p-6 text-center text-zinc-500 text-xs">
                  Нет писем в этой категории.
                </div>
              ) : (
                filteredNotifications.map((item) => {
                  const isMaster = Boolean(item.isMasterUpdate);
                  const details = getCategoryDetails(item.category, isMaster);
                  const isSelected = selectedMail?.id === item.id;

                  if (isMaster) {
                    return (
                      <div
                        key={item.id}
                        onClick={() => handleSelectMail(item)}
                        className={`p-3 rounded-2xl border transition-all cursor-pointer relative text-left group ${
                          isSelected
                            ? 'bg-gradient-to-r from-rose-950/90 via-amber-950/80 to-zinc-900 border-amber-400 ring-2 ring-amber-400/30 shadow-[0_0_25px_rgba(245,158,11,0.35)]'
                            : 'bg-gradient-to-r from-rose-950/40 via-amber-950/30 to-zinc-900/60 border-amber-500/40 hover:border-amber-400 hover:bg-zinc-900 shadow-md'
                        }`}
                      >
                        {/* Верхняя строка мастер-свитка */}
                        <div className="flex items-center justify-between gap-1 mb-1.5">
                          <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-gradient-to-r from-amber-500/25 to-rose-500/25 text-amber-300 border border-amber-400/50 flex items-center gap-1 shadow-sm">
                            <span>👑</span>
                            <span>СВИТОК ОБНОВЛЕНИЯ</span>
                          </span>
                          <span className="text-[9px] font-mono font-black px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-500/50 shadow-sm flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                            <span>v{latestPatch.version}</span>
                          </span>
                        </div>

                        {/* Название мастер-свитка */}
                        <div className="flex items-start justify-between gap-1">
                          <h4 className="text-xs font-black text-white leading-snug flex items-center gap-1.5">
                            <Scroll className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                            <span>{item.title}</span>
                          </h4>
                          {!item.read && (
                            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shrink-0 mt-0.5 shadow-sm shadow-rose-500 animate-pulse" />
                          )}
                        </div>

                        {/* Дополнительная информация */}
                        <div className="text-[10px] text-zinc-300 mt-1.5 flex items-center justify-between">
                          <span className="text-amber-400/90 font-mono font-semibold">
                            {allPatches.length} патчей в архиве • {latestPatch.size}
                          </span>
                          <ChevronRight className="w-3.5 h-3.5 text-amber-400 group-hover:translate-x-0.5 transition-transform shrink-0" />
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={item.id}
                      onClick={() => handleSelectMail(item)}
                      className={`p-3 rounded-xl border transition cursor-pointer relative text-left ${details.cardGlow} ${
                        isSelected
                          ? `${details.activeBg} ${details.borderClass} ring-1 ring-white/20`
                          : `bg-zinc-900/60 border-white/5 hover:border-white/20 hover:bg-zinc-900`
                      }`}
                    >
                      {/* Верхняя строчка: значок категории и дата */}
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border flex items-center gap-1 ${details.badgeClass}`}>
                          <span>{details.icon}</span>
                          <span>{details.title}</span>
                        </span>
                        <span className="text-[10px] text-zinc-400 font-mono">
                          {formatNotificationLocalTime(item)}
                        </span>
                      </div>

                      {/* Заголовок письма */}
                      <div className="flex items-start justify-between gap-1 mt-1">
                        <h4 className={`text-xs font-bold leading-snug line-clamp-2 ${
                          item.read ? 'text-zinc-300' : 'text-zinc-100 font-black'
                        }`}>
                          {item.title}
                        </h4>
                        {!item.read && (
                          <span className={`w-2 h-2 rounded-full shrink-0 mt-1 shadow-sm ${details.dotColor} animate-pulse`} />
                        )}
                      </div>

                      {/* Отправитель */}
                      <div className="text-[10px] text-zinc-400 mt-1 flex items-center justify-between">
                        <span className="truncate">{item.sender}</span>
                        <ChevronRight className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* ПРАВАЯ КОЛОНКА: ДЕТАЛЬНОЕ ЧТЕНИЕ ПИСЬМА / МАСТЕР-СВИТОК */}
          <div className="md:col-span-7 flex flex-col overflow-hidden border border-white/10 rounded-2xl bg-zinc-900/40">
            {selectedMail?.isMasterUpdate ? (
              // -------------------------------------------------------------------
              // МАСТЕР-ПРЕЗЕНТАЦИЯ: 📜 Свиток Обновления Игры
              // -------------------------------------------------------------------
              <div className="flex-1 flex flex-col overflow-hidden">
                {/* Шапка свитка обновлений */}
                <div className="p-4 border-b border-white/10 bg-gradient-to-r from-rose-950/80 via-amber-950/60 to-zinc-900/90 shrink-0">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-xs font-black px-2.5 py-0.5 rounded-full border bg-gradient-to-r from-amber-500/25 to-rose-500/25 text-amber-300 border-amber-400/50 flex items-center gap-1.5 shadow-sm">
                      <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                      <span>ОФИЦИАЛЬНЫЙ СВИТОК ОБНОВЛЕНИЯ КОНОХИ</span>
                    </span>
                    <span className="text-xs text-amber-300/80 font-mono font-bold">
                      {latestPatch.releaseDate}
                    </span>
                  </div>

                  <h3 className="text-base sm:text-lg font-black text-white leading-snug flex items-center gap-2">
                    <span>📜 Свиток Обновления Игры</span>
                    <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                      v{latestPatch.version}
                    </span>
                  </h3>

                  <div className="text-[11px] text-zinc-300 font-medium mt-1 flex items-center gap-1.5">
                    <span className="text-zinc-500">Отправитель:</span>
                    <span className="font-semibold text-amber-300">{selectedMail.sender}</span>
                    <span className="text-zinc-600">•</span>
                    <span className="text-zinc-400">Хранилище версий Naruto RPG</span>
                  </div>
                </div>

                {/* Содержимое: Актуальный пакет + Выпадающий архив */}
                <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 scrollbar-thin">
                  
                  {/* КАРТОЧКА АКТУАЛЬНОЙ ВЕРСИИ */}
                  <div className="p-5 rounded-3xl bg-gradient-to-br from-rose-950/80 via-zinc-950 to-zinc-900 border-2 border-rose-500/60 shadow-[0_0_35px_rgba(244,63,94,0.35)] space-y-4 relative overflow-hidden group">
                    <div className="absolute -top-12 -right-12 w-44 h-44 bg-rose-600/25 rounded-full blur-2xl pointer-events-none group-hover:bg-rose-500/35 transition-all duration-700" />
                    <div className="absolute -bottom-10 -left-10 w-36 h-36 bg-amber-500/20 rounded-full blur-xl pointer-events-none" />

                    <div className="flex items-start justify-between gap-3 relative z-10">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-rose-600/30 to-orange-500/20 border border-rose-500/50 flex items-center justify-center text-2xl shadow-inner shrink-0">
                          📦
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm sm:text-base font-black text-white uppercase tracking-wider block">
                              Пакет обновления v{latestPatch.version}
                            </span>
                            <span className="text-[10px] font-mono font-black px-2 py-0.5 rounded-full bg-rose-500/25 text-rose-300 border border-rose-500/50 shadow-sm animate-pulse">
                              {latestPatch.tag || 'АКТУАЛЬНЫЙ РЕЛИЗ'}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 mt-0.5 text-[11px] text-zinc-400 font-mono">
                            <span>{latestPatch.archiveName}</span>
                            <span className="text-zinc-600">•</span>
                            <span className="text-amber-400 font-bold flex items-center gap-1">
                              💾 {latestPatch.size}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="hidden sm:flex flex-col items-end shrink-0">
                        <span className="text-[10px] font-mono font-black px-2.5 py-1 rounded-full bg-emerald-950/80 text-emerald-300 border border-emerald-500/50 shadow-sm flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                          <span>ГОТОВ К ЗАГРУЗКЕ</span>
                        </span>
                        <span className="text-[9px] text-zinc-500 font-mono mt-1">Windows Portable / Web</span>
                      </div>
                    </div>

                    <div className="text-xs sm:text-sm text-zinc-300 leading-relaxed relative z-10 space-y-2">
                      <p className="font-semibold text-zinc-100">
                        {latestPatch.title}
                      </p>
                      <p className="text-zinc-300">
                        {latestPatch.summary}
                      </p>
                    </div>

                    {/* Ключевые нововведения актуальной версии */}
                    {latestPatch.highlights && latestPatch.highlights.length > 0 && (
                      <div className="relative z-10 bg-black/40 border border-white/5 rounded-2xl p-3.5 space-y-1.5 text-xs text-zinc-300">
                        <div className="text-[11px] font-bold text-amber-300 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                          <Flame className="w-3.5 h-3.5 text-amber-400" />
                          <span>Главные нововведения версии {latestPatch.version}:</span>
                        </div>
                        {latestPatch.highlights.map((h, i) => (
                          <div key={i} className="flex items-start gap-2 leading-snug">
                            <span className="text-amber-400 mt-0.5">•</span>
                            <span>{h.replace(/^•\s*/, '')}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Кнопка 1-кликового скачивания и применение патча */}
                    <div className="flex flex-wrap items-center gap-3 pt-1 relative z-10">
                      <button
                        type="button"
                        disabled={isDownloading}
                        onClick={() => handleDownloadUpdate(latestPatch)}
                        className="px-5 py-3 rounded-2xl bg-gradient-to-r from-rose-600 via-orange-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 text-white font-black text-xs sm:text-sm transition flex items-center gap-2.5 cursor-pointer shadow-[0_0_25px_rgba(244,63,94,0.45)] hover:shadow-[0_0_35px_rgba(244,63,94,0.65)] active:scale-95 disabled:opacity-50"
                      >
                        <ArrowDownToLine className={`w-4 h-4 sm:w-5 sm:h-5 ${isDownloading && downloadingPatchVersion === latestPatch.version ? 'animate-bounce' : ''}`} />
                        <span>
                          {isDownloading && downloadingPatchVersion === latestPatch.version
                            ? '⏳ Загрузка в фоновом режиме...' 
                            : `📥 Скачать обновление (ZIP) • ${latestPatch.size}`}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={handleReloadGame}
                        className="px-4 py-3 rounded-2xl bg-zinc-900/90 hover:bg-zinc-800 text-zinc-200 font-bold text-xs transition flex items-center gap-2 cursor-pointer border border-white/10 hover:border-cyan-400/50 hover:text-cyan-300 shadow-md"
                        title="Перезагрузить клиент игры для применения изменений"
                      >
                        <RefreshCw className="w-4 h-4 text-cyan-400" />
                        <span>Применить патч</span>
                      </button>
                    </div>

                    {downloadSuccess && (
                      <div className="p-3 rounded-2xl bg-emerald-950/80 border border-emerald-500/50 text-emerald-300 text-xs flex items-center gap-2.5 font-bold shadow-lg animate-fadeIn relative z-10">
                        <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-400" />
                        <span>Файл обновления успешно загружен на ваше устройство!</span>
                      </div>
                    )}

                    {downloadError && (
                      <div className="p-3 rounded-2xl bg-rose-950/80 border border-rose-500/50 text-rose-300 text-xs flex items-center gap-2.5 font-bold shadow-lg animate-fadeIn relative z-10">
                        <AlertCircle className="w-5 h-5 shrink-0 text-rose-400" />
                        <span>{downloadError}</span>
                      </div>
                    )}
                  </div>

                  {/* РАСКРЫВАЮЩИЙСЯ АККОРДЕОН / ВЫПАДАЮЩИЙ СПИСОК: ПРЕДЫДУЩИЕ ПАТЧИ */}
                  <div className="border border-white/10 rounded-3xl bg-black/40 overflow-hidden shadow-xl">
                    <button
                      type="button"
                      onClick={() => setIsArchiveExpanded(!isArchiveExpanded)}
                      className="w-full p-4 sm:p-5 flex items-center justify-between text-left hover:bg-zinc-900/70 transition cursor-pointer group"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 group-hover:scale-110 transition-transform shrink-0">
                          <History className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs sm:text-sm font-black text-white group-hover:text-amber-300 transition-colors">
                              📜 Посмотреть все предыдущие патчи (v1.1, v1.2...)
                            </span>
                            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40">
                              {previousPatches.length} архивных версий
                            </span>
                          </div>
                          <p className="text-[11px] text-zinc-400 mt-0.5">
                            Полная летопись изменений и архивных дистрибутивов без захламления почты.
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 ml-2">
                        <span className="hidden sm:inline text-xs font-semibold text-zinc-400 group-hover:text-zinc-200">
                          {isArchiveExpanded ? 'Скрыть архив' : 'Развернуть'}
                        </span>
                        <div className={`p-1.5 rounded-xl bg-white/5 border border-white/10 text-zinc-400 group-hover:text-white transition-transform duration-300 ${isArchiveExpanded ? 'rotate-180 bg-amber-500/20 text-amber-300 border-amber-500/40' : ''}`}>
                          <ChevronDown className="w-4 h-4" />
                        </div>
                      </div>
                    </button>

                    {/* СОДЕРЖИМОЕ АККОРДЕОНА: АРХИВ ПАТЧЕЙ */}
                    {isArchiveExpanded && (
                      <div className="border-t border-white/10 p-4 sm:p-5 space-y-4 bg-zinc-950/60 animate-fadeIn">
                        <div className="text-[11px] text-zinc-400 pb-1 flex items-center justify-between border-b border-white/5">
                          <span>Архив прошлых выпусков Naruto RPG</span>
                          <span>Каждый патч доступен для ознакомления и скачивания</span>
                        </div>

                        {previousPatches.length === 0 ? (
                          <div className="p-4 text-center text-zinc-500 text-xs">
                            Предыдущих патчей в архиве пока нет.
                          </div>
                        ) : (
                          previousPatches.map((patch) => {
                            const isPatchOpen = expandedPatchMap[patch.version] ?? true;
                            return (
                              <div 
                                key={patch.version}
                                className="border border-white/10 rounded-2xl bg-zinc-900/60 p-4 space-y-3 hover:border-amber-500/30 transition shadow-md"
                              >
                                {/* Шапка конкретного патча */}
                                <div className="flex items-start justify-between gap-2">
                                  <div>
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span className="text-xs font-black font-mono px-2 py-0.5 rounded-lg bg-zinc-800 text-amber-300 border border-amber-500/30">
                                        v{patch.version}
                                      </span>
                                      <span className="text-xs font-black text-white">
                                        {patch.title}
                                      </span>
                                      {patch.tag && (
                                        <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-400 border border-white/5">
                                          {patch.tag}
                                        </span>
                                      )}
                                    </div>
                                    <div className="flex items-center gap-2 mt-1 text-[11px] text-zinc-400 font-mono">
                                      <span>📅 {patch.releaseDate}</span>
                                      <span className="text-zinc-600">•</span>
                                      <span>💾 {patch.size}</span>
                                      <span className="text-zinc-600">•</span>
                                      <span className="text-zinc-500 truncate max-w-[200px]">{patch.archiveName}</span>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-2 shrink-0">
                                    <button
                                      type="button"
                                      disabled={isDownloading}
                                      onClick={() => handleDownloadUpdate(patch)}
                                      className="px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-bold transition flex items-center gap-1.5 border border-white/10 hover:border-amber-500/40 cursor-pointer shadow-sm disabled:opacity-50"
                                      title={`Скачать дистрибутив патча v${patch.version}`}
                                    >
                                      <Download className="w-3.5 h-3.5 text-amber-400" />
                                      <span className="hidden sm:inline">Скачать v{patch.version}</span>
                                      <span className="sm:hidden">ZIP</span>
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() => togglePatchAccordionItem(patch.version)}
                                      className="p-1.5 rounded-xl bg-black/40 hover:bg-white/10 text-zinc-400 hover:text-white transition cursor-pointer"
                                      title={isPatchOpen ? 'Свернуть описание' : 'Развернуть описание'}
                                    >
                                      <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${isPatchOpen ? 'rotate-180 text-amber-400' : ''}`} />
                                    </button>
                                  </div>
                                </div>

                                {/* Описание и детали патча */}
                                {isPatchOpen && (
                                  <div className="space-y-2.5 pt-2 border-t border-white/5 text-xs text-zinc-300">
                                    {patch.summary && (
                                      <p className="text-zinc-300 italic leading-relaxed">
                                        «{patch.summary}»
                                      </p>
                                    )}

                                    {/* Буллеты */}
                                    {patch.highlights && patch.highlights.length > 0 && (
                                      <div className="space-y-1 bg-black/30 p-3 rounded-xl border border-white/5">
                                        {patch.highlights.map((item, idx) => (
                                          <div key={idx} className="flex items-start gap-2 text-[11px] leading-snug">
                                            <span className="text-amber-400 mt-0.5">•</span>
                                            <span>{item.replace(/^•\s*/, '')}</span>
                                          </div>
                                        ))}
                                      </div>
                                    )}

                                    {/* Категории изменений */}
                                    {patch.categories && patch.categories.map((cat, catIdx) => (
                                      <div key={catIdx} className="space-y-1 pt-1">
                                        <div className="text-[10px] font-bold text-amber-400 uppercase tracking-wider">
                                          {cat.name}:
                                        </div>
                                        <ul className="list-disc list-inside space-y-0.5 text-[11px] text-zinc-400 pl-1">
                                          {cat.items.map((ci, cidx) => (
                                            <li key={cidx}>{ci}</li>
                                          ))}
                                        </ul>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            );
                          })
                        )}

                        <div className="pt-2 text-center">
                          <button
                            type="button"
                            onClick={() => setIsArchiveExpanded(false)}
                            className="text-[11px] text-zinc-400 hover:text-amber-300 transition cursor-pointer flex items-center justify-center gap-1 mx-auto"
                          >
                            <ChevronUp className="w-3.5 h-3.5" />
                            <span>Свернуть архив предыдущих патчей</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                </div>

                {/* НИЖНЯЯ ПАНЕЛЬ СВИТКА */}
                <div className="p-3 border-t border-white/10 bg-black/40 flex items-center justify-between text-xs shrink-0">
                  <div className="flex items-center gap-2 text-zinc-400 text-[11px]">
                    <Shield className="w-3.5 h-3.5 text-amber-400" />
                    <span>Официальный системный реестр версий Конохи (сохранён навечно)</span>
                  </div>

                  <span className="text-[10px] text-zinc-500 font-mono">
                    Всего патчей в архиве: {allPatches.length}
                  </span>
                </div>
              </div>
            ) : selectedMail ? (
              // -------------------------------------------------------------------
              // ОБЫЧНОЕ ПИСЬМО (Хокаге, Боевое донесение, Клан и др.)
              // -------------------------------------------------------------------
              (() => {
                const details = getCategoryDetails(selectedMail.category, false);
                return (
                  <div className="flex-1 flex flex-col overflow-hidden">
                    
                    {/* ШАПКА ВЫБРАННОГО ПИСЬМА */}
                    <div className={`p-4 border-b border-white/10 ${details.activeBg} shrink-0`}>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full border flex items-center gap-1.5 ${details.badgeClass}`}>
                          <span>{details.icon}</span>
                          <span>{details.title}</span>
                        </span>
                        <span className="text-xs text-zinc-400 font-mono">
                          {formatNotificationLocalTime(selectedMail)}
                        </span>
                      </div>

                      <h3 className="text-sm sm:text-base font-black text-zinc-100 leading-snug">
                        {selectedMail.title}
                      </h3>

                      <div className="text-[11px] text-zinc-300 font-medium mt-1 flex items-center gap-1.5">
                        <span className="text-zinc-500">Отправитель:</span>
                        <span className="font-semibold text-zinc-200">{selectedMail.sender}</span>
                      </div>
                    </div>

                    {/* ТЕКСТ ПИСЬМА */}
                    <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 text-xs sm:text-sm text-zinc-200 leading-relaxed scrollbar-thin whitespace-pre-line font-sans">
                      {selectedMail.content}

                      {/* СПЕЦИАЛЬНЫЙ БЛОК ПРИГЛАШЕНИЯ В КЛАН */}
                      {selectedMail.clanInviteData && (
                        <div className="mt-4 p-4 rounded-2xl bg-gradient-to-br from-amber-950/50 via-zinc-900 to-zinc-950 border border-amber-500/40 shadow-xl space-y-3">
                          <div className="flex items-center gap-3">
                            {(() => {
                              const emb = getClanEmblemById(selectedMail.clanInviteData.emblemId);
                              return (
                                <div 
                                  className="p-2 rounded-2xl bg-black/80 border shrink-0 shadow-xl transition-transform hover:scale-105"
                                  style={{
                                    borderColor: `${emb.themeColor}80`,
                                    boxShadow: `0 0 20px ${emb.themeColor}35`
                                  }}
                                >
                                  {emb.renderSvg("w-10 h-10 sm:w-12 sm:h-12")}
                                </div>
                              );
                            })()}
                            <div>
                              <span className="text-[10px] font-mono font-bold text-amber-400 uppercase tracking-wider block">
                                📜 Официальный Свиток Приглашения в Клан
                              </span>
                              <h4 className="text-sm sm:text-base font-black text-white">
                                {selectedMail.clanInviteData.clanName}
                              </h4>
                              {selectedMail.clanInviteData.motto && (
                                <p className="text-xs text-zinc-400 italic font-serif">
                                  «{selectedMail.clanInviteData.motto}»
                                </p>
                              )}
                            </div>
                          </div>

                          {clanResponseStatus[selectedMail.id] ? (
                            <div className="p-3 rounded-xl bg-black/60 border border-amber-500/40 text-xs font-bold text-center text-amber-300">
                              {clanResponseStatus[selectedMail.id]}
                            </div>
                          ) : (
                            <div className="flex items-center gap-2 pt-2">
                              <button
                                type="button"
                                onClick={() => handleAcceptClanInvite(selectedMail)}
                                className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-amber-600 to-orange-500 hover:from-amber-500 hover:to-orange-400 text-white font-black text-xs transition shadow-lg shadow-amber-600/30 cursor-pointer active:scale-95 flex items-center justify-center gap-1.5"
                              >
                                <span>🏯 Вступить в Клан</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeclineClanInvite(selectedMail)}
                                className="px-4 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white font-bold text-xs transition cursor-pointer border border-white/10"
                              >
                                Отклонить
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* НИЖНЯЯ ПАНЕЛЬ ДЕЙСТВИЙ */}
                    <div className="p-3 border-t border-white/10 bg-black/40 flex items-center justify-between text-xs shrink-0">
                      <button
                        type="button"
                        onClick={(e) => handleDeleteCurrent(selectedMail.id, e)}
                        className="text-zinc-500 hover:text-rose-400 transition flex items-center gap-1 text-[11px] cursor-pointer"
                        title="Удалить это письмо"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Удалить письмо</span>
                      </button>

                      <span className="text-[10px] text-zinc-500 font-mono">
                        ID: {selectedMail.id}
                      </span>
                    </div>

                  </div>
                );
              })()
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-zinc-500 space-y-2">
                <Scroll className="w-12 h-12 text-zinc-700 stroke-[1]" />
                <p className="text-xs">Выберите письмо из левой колонки для чтения.</p>
              </div>
            )}
          </div>

        </div>

        {/* ФУТЕР */}
        <div className="mt-3 pt-3 border-t border-white/10 flex items-center justify-between text-[11px] text-zinc-400 shrink-0">
          <div className="flex flex-wrap items-center gap-3">
            <span className="flex items-center gap-1">
              <span className="text-xs">👑</span> Мастер-свиток обновлений
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-400" /> Приказ Хокаге
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-amber-400" /> Боевые донесения
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-rose-400" /> Вести деревни
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-bold transition cursor-pointer"
          >
            Закрыть почту
          </button>
        </div>

      </div>
    </div>
  );
}
