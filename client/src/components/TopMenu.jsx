import React, { useState, useEffect } from 'react';
import { 
  BookOpen, Scroll, UserCheck, Settings, Swords, ShieldAlert, Shield,
  Maximize2, Minimize2, UserPlus, FileText, Bot, Award, Mail, Users, Trophy, Crown,
  Volume2, VolumeX, SkipForward, Megaphone, Palette
} from 'lucide-react';
import { audioManager, AUDIO_TRACKS } from '../utils/audioManager';
import { isDeveloperAccount } from '../data/playerFramesData';
import DojutsuBadgeMini from './DojutsuBadgeMini';
import EyeActivationOverlay from './EyeActivationOverlay';

export default function TopMenu({ 
  onOpenRules, 
  onOpenJutsu, 
  onOpenArsenal, 
  onToggleProfile, 
  onOpenCreator,
  onOpenChronicle,
  onOpenSettings,
  onOpenAiModel,
  onOpenRanks,
  onOpenMail,
  onOpenTitles,
  onOpenFriends,
  onOpenClan,
  onOpenPersonalProfile,
  onOpenCustomization,
  onOpenDeveloperBroadcast,
  onOpenDeveloperCorridor,
  isCorridorActive = false,
  playerName = 'Кирилл',
  onOpenAccountModal,
  currentAccount,
  activeTitle,
  unreadMailCount = 0,
  hasUpdateBadge = false,
  activeModel,
  userProfile,
  hasProfile,
  hasMessages = false,
  arsenalCount = 0,
  isProfileOpen = false,
  isArsenalOpen = false,
  onToggleFullscreen,
  isFullscreen = false
}) {
  const [audioState, setAudioState] = useState(() => ({
    isPlaying: audioManager.isPlaying,
    currentTrackId: audioManager.currentTrackId,
    volume: audioManager.volume,
    isMuted: audioManager.isMuted
  }));

  useEffect(() => {
    return audioManager.subscribe((st) => {
      setAudioState({ ...st });
    });
  }, []);

  const [isEyeOverlayOpen, setIsEyeOverlayOpen] = useState(false);

  const savedNinja = React.useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem('naruto_custom_ninja')) || null;
    } catch {
      return null;
    }
  }, []);

  const rawEyeId = userProfile?.dojutsuId || savedNinja?.dojutsuList?.[0] || savedNinja?.dojutsuId || (
    savedNinja?.dojutsu && !savedNinja.dojutsu.includes('auto') && !savedNinja.dojutsu.includes('none')
      ? savedNinja.dojutsu.split(' + ')[0]
      : 'sharingan_3'
  );
  const activeDojutsuId = (rawEyeId === 'auto' || rawEyeId === 'none') ? 'sharingan_3' : rawEyeId;

  return (
    <aside className="shrink-0 p-2 sm:p-3 z-30 flex flex-col select-none h-screen max-h-screen">
      <div className="glass-panel border border-white/10 rounded-2xl p-2 sm:p-2.5 flex flex-col gap-1.5 sm:gap-2 shadow-2xl backdrop-blur-md w-16 sm:w-44 max-h-[calc(100vh-1.5rem)] overflow-y-auto overflow-x-hidden transition-all duration-300">
        
        {/* Карточка уровня и ранга шиноби (открывает Личный Профиль, победы и винрейт) */}
        <div 
          onClick={onOpenPersonalProfile || onOpenRanks}
          title={`Шиноби: ${userProfile?.rank?.title || 'Генин'} (Ур. ${userProfile?.level || 1}). Нажмите, чтобы открыть ваш Личный Профиль, победы, винрейт и достижения!`}
          className="cursor-pointer p-2 rounded-xl bg-gradient-to-br from-amber-500/20 via-orange-500/10 to-amber-950/30 border border-amber-500/40 hover:border-amber-400 hover:shadow-lg hover:shadow-amber-500/20 transition group shadow-md"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-amber-400 font-mono flex items-center gap-1">
              <span className="group-hover:scale-125 transition-transform">{userProfile?.rank?.icon || '🥋'}</span>
              <span className="hidden sm:inline truncate max-w-[85px] group-hover:text-amber-200">{userProfile?.rank?.title || 'Генин'}</span>
            </span>
            <div className="flex items-center gap-1.5">
              <DojutsuBadgeMini 
                dojutsuId={activeDojutsuId}
                size={22}
                onClick={(e) => {
                  e.stopPropagation();
                  setIsEyeOverlayOpen(true);
                }}
              />
              <span className="text-[10px] font-mono font-black px-1.5 py-0.2 rounded bg-amber-500/25 text-amber-300 border border-amber-500/30 group-hover:bg-amber-400 group-hover:text-zinc-950 transition">
                Ур.{userProfile?.level || 1}
              </span>
            </div>
          </div>

          {activeTitle && (
            <div className="hidden sm:block text-[9px] text-amber-300/90 font-mono truncate mt-0.5 font-bold">
              {activeTitle}
            </div>
          )}

          {/* Боевой опыт (XP) прогресс-бар */}
          <div className="w-full bg-zinc-900/90 rounded-full h-1.5 mt-1.5 overflow-hidden border border-white/10">
            <div 
              className="bg-gradient-to-r from-amber-500 to-orange-400 h-full rounded-full transition-all duration-500" 
              style={{ width: `${userProfile?.progressPercent || 0}%` }}
            />
          </div>
          <div className="hidden sm:flex justify-between items-center text-[8px] text-zinc-400 font-mono mt-1">
            <span>ОПЫТ (XP)</span>
            <span>{userProfile?.currentXpInLevel || 0}/{userProfile?.xpRequiredForNextLevel || 400}</span>
          </div>
        </div>

        {/* Статус авторизации / Кнопка входа и создания аккаунта */}
        {(!currentAccount?.email && !userProfile?.email) ? (
          <button
            type="button"
            onClick={() => onOpenAccountModal ? onOpenAccountModal('login') : (onOpenPersonalProfile && onOpenPersonalProfile())}
            title="Войти в существующий аккаунт или создать новый с паролем"
            className="w-full flex items-center justify-center sm:justify-start gap-2 p-2 rounded-xl bg-gradient-to-r from-amber-500/25 to-yellow-600/20 hover:from-amber-500/35 hover:to-yellow-600/30 text-amber-300 border border-amber-500/50 shadow-md shadow-amber-500/10 transition cursor-pointer group animate-pulse"
          >
            <span className="text-base group-hover:scale-125 transition-transform shrink-0">🔑</span>
            <div className="hidden sm:flex flex-col text-left leading-tight overflow-hidden">
              <span className="text-[11px] font-black text-amber-200 uppercase truncate">Войти в аккаунт</span>
              <span className="text-[9px] text-zinc-400 font-mono truncate">Вход / Регистрация</span>
            </div>
          </button>
        ) : (
          <div 
            onClick={onOpenPersonalProfile}
            className="hidden sm:flex items-center justify-between px-2 py-1 rounded-lg bg-emerald-950/40 border border-emerald-500/30 text-[9px] font-mono text-emerald-300 cursor-pointer hover:bg-emerald-900/40 transition"
            title={`Защищённый аккаунт: ${currentAccount?.email || userProfile?.email}`}
          >
            <span className="truncate max-w-[105px]">{currentAccount?.email || userProfile?.email}</span>
            <span>🔒</span>
          </div>
        )}

        {/* 1. Правила (сверху) */}
        <button
          type="button"
          onClick={onOpenRules}
          title="Правила игры"
          className="w-full flex items-center justify-center sm:justify-start gap-2.5 px-2.5 py-2.5 rounded-xl hover:bg-white/10 text-zinc-300 hover:text-amber-400 transition cursor-pointer group"
        >
          <BookOpen className="w-5 h-5 text-amber-500 shrink-0 group-hover:scale-110 transition-transform" />
          <span className="text-xs font-semibold hidden sm:inline text-zinc-200 group-hover:text-amber-300">
            Правила
          </span>
        </button>

        {/* 2. Книга техник (248) */}
        <button
          type="button"
          onClick={onOpenJutsu}
          title="Книга 248 техник шиноби"
          className="w-full flex items-center justify-center sm:justify-start gap-2.5 px-2.5 py-2.5 rounded-xl hover:bg-white/10 text-zinc-300 hover:text-cyan-400 transition cursor-pointer group"
        >
          <Scroll className="w-5 h-5 text-cyan-400 shrink-0 group-hover:scale-110 transition-transform" />
          <span className="text-xs font-semibold hidden sm:inline text-zinc-200 group-hover:text-cyan-300">
            Книга Техник
          </span>
        </button>

        {/* 3. Мой Арсенал (Шпаргалка 30 техник) */}
        <button
          type="button"
          onClick={onOpenArsenal}
          title="Мой Арсенал (Выбранные техники для боя)"
          className={`w-full flex items-center justify-between gap-1.5 px-2.5 py-2.5 rounded-xl transition cursor-pointer group ${
            isArsenalOpen 
              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/50 shadow-sm' 
              : 'hover:bg-white/10 text-zinc-300 hover:text-amber-400'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <Swords className="w-5 h-5 text-amber-500 shrink-0 group-hover:scale-110 transition-transform" />
            <span className="text-xs font-semibold hidden sm:inline text-zinc-200 group-hover:text-amber-300">
              Мой Арсенал
            </span>
          </div>
          <span className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-full border ${
            arsenalCount === 30
              ? 'bg-emerald-950 text-emerald-300 border-emerald-500/50'
              : arsenalCount > 0
              ? 'bg-amber-950 text-amber-300 border-amber-600/50'
              : 'bg-zinc-800 text-zinc-400 border-zinc-700'
          }`}>
            {arsenalCount}
          </span>
        </button>

        {/* 4. Конструктор своего шиноби */}
        <button
          type="button"
          onClick={onOpenCreator}
          title="Конструктор шиноби (Клан, стихии, боевой архетип)"
          className="w-full flex items-center justify-center sm:justify-start gap-2.5 px-2.5 py-2.5 rounded-xl hover:bg-white/10 text-zinc-300 hover:text-amber-400 transition cursor-pointer group"
        >
          <UserPlus className="w-5 h-5 text-amber-400 shrink-0 group-hover:scale-110 transition-transform" />
          <span className="text-xs font-semibold hidden sm:inline text-zinc-200 group-hover:text-amber-300">
            Мой Шиноби
          </span>
        </button>

        {/* 5. Мой Профиль (Личная статистика и достижения / Секретное досье боя) */}
        <button
          type="button"
          onClick={hasProfile ? onToggleProfile : (onOpenPersonalProfile || onToggleProfile)}
          title="Мой Профиль (Личные победы, винрейт, титулы и боевые характеристики)"
          className={`w-full flex items-center justify-between gap-1.5 px-2.5 py-2.5 rounded-xl transition cursor-pointer group ${
            isProfileOpen 
              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/50 shadow-sm' 
              : 'hover:bg-white/10 text-zinc-300 hover:text-emerald-400'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <UserCheck className="w-5 h-5 text-emerald-400 shrink-0 group-hover:scale-110 transition-transform" />
            <span className="text-xs font-semibold hidden sm:inline text-zinc-200 group-hover:text-emerald-300">
              Мой Профиль
            </span>
          </div>
          {hasProfile && (
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse shadow-md shadow-emerald-400/80 shrink-0" />
          )}
        </button>

        {/* 6. Летопись боя */}
        <button
          type="button"
          onClick={onOpenChronicle}
          title="Летопись боя (Связанная история поединка, чтение и экспорт)"
          className="w-full flex items-center justify-center sm:justify-start gap-2.5 px-2.5 py-2.5 rounded-xl hover:bg-white/10 text-zinc-300 hover:text-amber-400 transition cursor-pointer group"
        >
          <FileText className="w-5 h-5 text-amber-400 shrink-0 group-hover:scale-110 transition-transform" />
          <span className="text-xs font-semibold hidden sm:inline text-zinc-200 group-hover:text-amber-300">
            Летопись боя
          </span>
        </button>

        {/* 6.5. Свиток уведомлений (Почта Конохи с цыферкой и пульсирующим бейджем обновления) */}
        <button
          type="button"
          onClick={onOpenMail}
          title={hasUpdateBadge ? "🔥 Доступно обновление игры! Нажмите для открытия свитка обновления" : unreadMailCount > 0 ? `Почтовая служба Конохи: ${unreadMailCount} новых свитков!` : "Почта Конохи (Приказы Хокаге, донесения и вести деревни)"}
          className={`w-full flex items-center justify-between gap-1.5 px-2.5 py-2.5 rounded-xl transition cursor-pointer group ${
            hasUpdateBadge
              ? 'bg-gradient-to-r from-rose-950/90 via-red-950/80 to-zinc-900 border-2 border-rose-500 shadow-[0_0_25px_rgba(244,63,94,0.6)] text-rose-200 animate-pulse'
              : unreadMailCount > 0
              ? 'bg-gradient-to-r from-rose-950/70 to-zinc-900 border border-rose-500/50 shadow-md shadow-rose-950/40 text-rose-300'
              : 'hover:bg-white/10 text-zinc-300 hover:text-amber-400'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <div className="relative">
              <Scroll className={`w-5 h-5 ${hasUpdateBadge ? 'text-rose-400 animate-bounce' : 'text-amber-400'} shrink-0 group-hover:scale-110 transition-transform`} />
              {hasUpdateBadge ? (
                <span className="absolute -top-1.5 -right-1.5 flex h-3.5 w-3.5 pointer-events-none" data-testid="shinobi-mail-icon-badge">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-80" />
                  <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-rose-600 border border-white/80 shadow-[0_0_8px_rgba(244,63,94,1)]" />
                </span>
              ) : unreadMailCount > 0 && (
                <span className="sm:hidden absolute -top-1 -right-1 flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-rose-600" />
                </span>
              )}
            </div>
            <span className={`text-xs font-semibold hidden sm:inline ${hasUpdateBadge ? 'text-rose-200 font-black' : 'text-zinc-200 group-hover:text-amber-300'}`}>
              Почта Конохи
            </span>
          </div>

          {hasUpdateBadge ? (
            <span className="flex items-center gap-1.5" data-testid="shinobi-mail-pulsing-badge">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-90" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,1)]" />
              </span>
              <span className="text-[9px] font-mono font-black px-2 py-0.5 rounded-full bg-gradient-to-r from-rose-600 via-red-600 to-rose-700 text-white shadow-[0_0_15px_rgba(244,63,94,0.9)] animate-pulse border border-rose-400/80 tracking-wider">
                {unreadMailCount > 1 ? `ПАТЧ (${unreadMailCount})` : 'ПАТЧ'}
              </span>
            </span>
          ) : unreadMailCount > 0 && (
            <span className="text-[10px] font-mono font-black px-1.5 py-0.5 rounded-full bg-rose-600 text-white shadow-md shadow-rose-600/60 animate-bounce">
              {unreadMailCount}
            </span>
          )}
        </button>

        {/* 6.8. Таблица рангов шиноби (100 уровней) */}
        <button
          type="button"
          onClick={onOpenRanks}
          title="Таблица 100 рангов и ступеней шиноби"
          className="w-full flex items-center justify-center sm:justify-start gap-2.5 px-2.5 py-2 rounded-xl hover:bg-white/10 text-zinc-300 hover:text-amber-400 transition cursor-pointer group"
        >
          <Crown className="w-5 h-5 text-amber-400 shrink-0 group-hover:scale-110 transition-transform" />
          <span className="text-xs font-semibold hidden sm:inline text-zinc-200 group-hover:text-amber-300">
            Ранги Шиноби
          </span>
        </button>

        {/* 6.9. Боевые Титулы (Достижения) */}
        <button
          type="button"
          onClick={onOpenTitles}
          title="Боевые титулы шиноби (Достижения)"
          className="w-full flex items-center justify-center sm:justify-start gap-2.5 px-2.5 py-2 rounded-xl hover:bg-white/10 text-zinc-300 hover:text-amber-400 transition cursor-pointer group"
        >
          <Award className="w-5 h-5 text-amber-400 shrink-0 group-hover:scale-110 transition-transform" />
          <span className="text-xs font-semibold hidden sm:inline text-zinc-200 group-hover:text-amber-300">
            Титулы
          </span>
        </button>

        {/* 6.95. Штаб Друзей & Зал Славы Конохи */}
        <button
          type="button"
          onClick={onOpenFriends}
          title="Штаб Друзей, личные чаты и Зал Славы (Таблица лидеров)"
          className="w-full flex items-center justify-center sm:justify-start gap-2.5 px-2.5 py-2 rounded-xl hover:bg-white/10 text-zinc-300 hover:text-cyan-400 transition cursor-pointer group"
        >
          <Trophy className="w-5 h-5 text-amber-400 shrink-0 group-hover:scale-110 transition-transform" />
          <span className="text-xs font-semibold hidden sm:inline text-zinc-200 group-hover:text-cyan-300">
            Друзья & Топ
          </span>
        </button>

        {/* 6.96. Клановая Система Конохи (Мой Клан) */}
        <button
          type="button"
          onClick={onOpenClan}
          title={userProfile?.clanName ? `Клан шиноби: «${userProfile.clanName}»` : "Клановая Система Конохи (Основание клана, гербы, закрытый чат и топ)"}
          className="w-full flex items-center justify-center sm:justify-start gap-2.5 px-2.5 py-2 rounded-xl hover:bg-white/10 text-zinc-300 hover:text-amber-400 transition cursor-pointer group"
        >
          <Shield className="w-5 h-5 text-amber-400 shrink-0 group-hover:scale-110 transition-transform" />
          <span className="text-xs font-semibold hidden sm:inline text-zinc-200 group-hover:text-amber-300 truncate">
            {userProfile?.clanName || 'Мой Клан'}
          </span>
        </button>

        {/* 6.965. Священное Додзюцу (3D Glass Orb) */}
        <button
          type="button"
          onClick={() => setIsEyeOverlayOpen(true)}
          title="Священное Додзюцу шиноби. Нажмите для 3D-инспекции и кинематографичной вспышки ока!"
          className="w-full flex items-center justify-center sm:justify-start gap-2.5 px-2.5 py-2 rounded-xl hover:bg-white/10 text-zinc-300 hover:text-cyan-400 transition cursor-pointer group"
        >
          <div className="shrink-0 flex items-center justify-center">
            <DojutsuBadgeMini 
              dojutsuId={activeDojutsuId}
              size={24}
            />
          </div>
          <span className="text-xs font-semibold hidden sm:inline text-zinc-200 group-hover:text-cyan-300 truncate">
            Око Шиноби
          </span>
        </button>

        {/* 6.97. Кастомизация: Аватарка & Рамка профиля */}
        {onOpenCustomization && (
          <button
            type="button"
            onClick={onOpenCustomization}
            title="Настроить аватарку (загрузить фото с ПК) и наградную боевую рамку"
            className="w-full flex items-center justify-center sm:justify-start gap-2.5 px-2.5 py-2 rounded-xl hover:bg-purple-950/40 border border-purple-500/20 hover:border-purple-500/50 text-purple-300 transition cursor-pointer group"
          >
            <Palette className="w-5 h-5 text-purple-400 shrink-0 group-hover:scale-110 transition-transform" />
            <span className="text-xs font-semibold hidden sm:inline text-purple-200 group-hover:text-purple-100">
              Аватарка & Рамка
            </span>
          </button>
        )}

        {/* 6.98. ЭКСКЛЮЗИВ СОЗДАТЕЛЯ: Оповещение Системой (ТОЛЬКО ДЛЯ Кирилла askarovkiril5@gmail.com) */}
        {isDeveloperAccount(userProfile?.email) && onOpenDeveloperBroadcast && (
          <button
            type="button"
            onClick={onOpenDeveloperBroadcast}
            title="📢 Центр Оповещений Создателя: отправка системного сообщения и пакета обновления всем игрокам"
            className={`w-full flex items-center justify-center sm:justify-start gap-2.5 px-2.5 py-2 rounded-xl transition cursor-pointer group ${
              hasUpdateBadge
                ? 'bg-gradient-to-r from-amber-500/30 via-rose-600/30 to-purple-600/30 border-2 border-rose-400 text-amber-200 shadow-[0_0_20px_rgba(244,63,94,0.5)] animate-pulse'
                : 'bg-gradient-to-r from-amber-500/25 via-rose-500/20 to-purple-600/25 border border-amber-400/60 hover:border-amber-300 text-amber-300 shadow-lg shadow-amber-500/20 animate-pulse'
            }`}
          >
            <div className="relative">
              <Megaphone className="w-5 h-5 text-amber-300 shrink-0 group-hover:scale-125 transition-transform" />
              {hasUpdateBadge && (
                <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-rose-600" />
                </span>
              )}
            </div>
            <span className="text-xs font-black hidden sm:inline text-amber-200 group-hover:text-amber-100 uppercase tracking-tight">
              👑 Оповещение
            </span>
          </button>
        )}

        {/* 6.99. ЭКСКЛЮЗИВ: Коридор Разработчика (Кирилл - Хост Мост Антигравити) */}
        {(isDeveloperAccount(userProfile?.email) || playerName === 'Кирилл' || currentAccount?.name === 'Кирилл' || userProfile?.name === 'Кирилл') && onOpenDeveloperCorridor && (
          <button
            type="button"
            onClick={onOpenDeveloperCorridor}
            title="👑 Коридор Разработчика: Создание комнаты-моста через ваш ПК для совместной игры с друзьями через Антигравити"
            className={`w-full flex items-center justify-center sm:justify-start gap-2.5 px-2.5 py-2 rounded-xl transition cursor-pointer group ${
              isCorridorActive
                ? 'bg-gradient-to-r from-amber-500/30 via-orange-500/25 to-yellow-500/30 border border-amber-400 text-amber-300 shadow-lg shadow-amber-500/20'
                : 'bg-gradient-to-r from-amber-500/10 via-zinc-900 to-amber-950/20 border border-amber-500/30 text-amber-400 hover:border-amber-400/60'
            }`}
          >
            <Crown className={`w-5 h-5 text-amber-300 shrink-0 group-hover:scale-125 transition-transform ${isCorridorActive ? 'animate-pulse' : ''}`} />
            <div className="flex flex-col text-left overflow-hidden hidden sm:flex">
              <span className="text-[11px] font-black text-amber-200 uppercase tracking-tight truncate">
                👑 Коридор Хоста
              </span>
              <span className="text-[9px] font-mono text-emerald-400 truncate">
                {isCorridorActive ? '● Мост активен' : '○ Настроить мост'}
              </span>
            </div>
          </button>
        )}

        {/* 7. ИИ-Ведущий & Выбор модели Gemini */}
        <button
          type="button"
          onClick={onOpenAiModel}
          title={`ИИ-Ведущий: ${activeModel || 'Gemini 2.5 Pro'}`}
          className="w-full flex items-center justify-between gap-1 px-2.5 py-2 rounded-xl hover:bg-white/10 text-zinc-300 hover:text-amber-400 transition cursor-pointer group bg-zinc-900/40 border border-white/5"
        >
          <div className="flex items-center gap-2 overflow-hidden">
            <Bot className="w-4 h-4 text-amber-400 shrink-0 group-hover:scale-110 transition-transform" />
            <span className="text-[11px] font-bold hidden sm:inline text-zinc-200 group-hover:text-amber-300 truncate">
              {activeModel === 'gemini-3.8-flash' ? 'Gemini 3.8 Flash' :
               activeModel === 'gemini-2.5-pro' ? 'Gemini 2.5 Pro' :
               activeModel === 'gemini-2.0-flash' ? 'Gemini 2.0 Flash' :
               activeModel === 'offline-tactical' ? 'Офлайн Движок 0.3.3' :
               (activeModel ? activeModel.replace('gemini-', 'Gemini ') : 'Gemini 3.8 Flash')}
            </span>
          </div>
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse hidden sm:block shrink-0" />
        </button>

        {/* Разделитель */}
        <div className="h-[1px] w-full bg-white/10 my-1" />

        {/* 7.5. Быстрый аудиоплеер (Опенинги: Кайдзю №8, Наруто, Клевер) */}
        <div className="w-full bg-gradient-to-r from-zinc-900/90 via-zinc-950 to-zinc-900/80 p-2 rounded-xl border border-white/10 shadow-sm flex items-center justify-between gap-1 group">
          <button
            type="button"
            onClick={() => audioManager.togglePlay()}
            title={audioState.isPlaying && !audioState.isMuted ? 'Пауза саундтрека' : 'Включить музыку (Кайдзю №8 / Наруто / Клевер)'}
            className="flex items-center gap-1.5 text-zinc-300 hover:text-amber-300 cursor-pointer overflow-hidden text-left flex-1 min-w-0"
          >
            {audioState.isPlaying && !audioState.isMuted ? (
              <Volume2 className="w-4 h-4 text-amber-400 animate-pulse shrink-0" />
            ) : (
              <VolumeX className="w-4 h-4 text-zinc-500 shrink-0 group-hover:text-amber-400/70" />
            )}
            <span className="text-[10px] font-bold hidden sm:inline truncate text-amber-300/90">
              {AUDIO_TRACKS.find(t => t.id === audioState.currentTrackId)?.name?.split('—')[0]?.replace(/^[^\s]+\s/, '') || 'Кайдзю №8'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => audioManager.playNextTrack()}
            title="Следующий опенинг"
            className="p-1 rounded hover:bg-white/10 text-zinc-400 hover:text-amber-400 transition cursor-pointer shrink-0"
          >
            <SkipForward className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* 8. Настройки оформления */}
        <button
          type="button"
          onClick={onOpenSettings}
          title="Настройки темы и оформления"
          className="w-full flex items-center justify-center sm:justify-start gap-2.5 px-2.5 py-2 rounded-xl hover:bg-white/10 text-zinc-400 hover:text-amber-400 transition cursor-pointer group"
        >
          <Settings className="w-4 h-4 text-zinc-400 group-hover:text-amber-400 shrink-0 group-hover:rotate-45 transition-transform" />
          <span className="text-xs font-medium hidden sm:inline text-zinc-400 group-hover:text-zinc-200">
            Настройки
          </span>
        </button>

        {/* 6. Быстрый полный экран */}
        {onToggleFullscreen && (
          <button
            type="button"
            onClick={onToggleFullscreen}
            title={isFullscreen ? "Выйти из полноэкранного режима (F11)" : "На весь экран (F11)"}
            className={`w-full flex items-center justify-center sm:justify-start gap-2.5 px-2.5 py-2 rounded-xl transition cursor-pointer group ${
              isFullscreen
                ? 'bg-amber-500/15 text-amber-300 border border-amber-500/40 shadow-sm'
                : 'hover:bg-white/10 text-zinc-400 hover:text-amber-400'
            }`}
          >
            {isFullscreen ? (
              <Minimize2 className="w-4 h-4 text-amber-400 shrink-0 group-hover:scale-110 transition-transform" />
            ) : (
              <Maximize2 className="w-4 h-4 text-zinc-400 group-hover:text-amber-400 shrink-0 group-hover:scale-110 transition-transform" />
            )}
            <span className="text-xs font-medium hidden sm:inline group-hover:text-zinc-200">
              {isFullscreen ? "В окно" : "Весь экран"}
            </span>
          </button>
        )}

      </div>

      {/* 3D Кинематографичная демонстрация Додзюцу при клике */}
      {isEyeOverlayOpen && (
        <EyeActivationOverlay
          isOpen={isEyeOverlayOpen}
          onClose={() => setIsEyeOverlayOpen(false)}
          dojutsuId={activeDojutsuId}
        />
      )}
    </aside>
  );
}
