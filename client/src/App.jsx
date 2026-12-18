import {Appearance,readLook} from './components/Finale';
import {rankCaption} from './data/shinobiRanksData';
import BattleArena from './components/BattleArena';
import React, { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import { 
  Send, Loader2, Play, Users, Swords, Crown, Sparkles, 
  ChevronDown, Compass, Zap, Shield, User, Backpack,
  Volume2, VolumeX, Bot, Music, Copy, Check, Share2, Plus, 
  ArrowRightLeft, ShieldAlert, UserPlus, Users2, BookOpen, Lock, Unlock, Trophy, X, Download,
  ArrowDownToLine, CheckCircle2, Scroll
} from 'lucide-react';
import './lobby.css';
import TitleMedal, {RankInsignia} from './components/TitleMedal';
import {Pencil, Shuffle} from 'lucide-react';
import TopMenu from './components/TopMenu';
import SettingsModal, { initTheme, applyTheme } from './components/SettingsModal';
import RulesModal from './components/RulesModal';
import { editLoadout } from './utils/techniques';
import JutsuBookModal from './components/JutsuBookModal';
import MyArsenalModal from './components/MyArsenalModal';
import SecretProfileDrawer from './components/SecretProfileDrawer';
import CharacterCreatorModal from './components/CharacterCreatorModal';
import BattleChronicleModal from './components/BattleChronicleModal';
import ShinobiRanksModal from './components/ShinobiRanksModal';
import ShinobiMailModal from './components/ShinobiMailModal';
import TitlesModal from './components/TitlesModal';
import FriendsModal from './components/FriendsModal';
import ShinobiProfileModal from './components/ShinobiProfileModal';
import ClanModal from './components/ClanModal';
import EyeActivationOverlay from './components/EyeActivationOverlay';
import AvatarFrameSelectorModal from './components/AvatarFrameSelectorModal';
import DeveloperAnnouncementModal from './components/DeveloperAnnouncementModal';
import DeveloperCorridorModal from './components/DeveloperCorridorModal';
import { getPlayerFrameById, isDeveloperAccount } from './data/playerFramesData';
import { Frame3D } from './components/common/Artifact3D';
import { TITLES_DATA } from './data/titlesData';

import defaultJutsuData from './data/jutsuData.json';
import { audioManager, AUDIO_TRACKS } from './utils/audioManager';
import { notificationManager, downloadGameArchive, CLIENT_VERSION } from './utils/notificationManager';
import { OFFICIAL_ONLINE_SERVER, getBackendUrl, BACKEND_URL } from './utils/config';
import { getVoiceForJutsu } from './data/jutsuVoiceData';

export const CANONICAL_BOTS = [
  {
    id: 'sasuke',
    name: 'Учиха Саске',
    title: 'Последний гений Учиха',
    avatar: '⚡',
    badge: 'Чидори & Шаринган',
    desc: 'Молниеносные рывки с Чидори, фехтование мечом Кусанаги и Огненный шар.'
  },
  {
    id: 'itachi',
    name: 'Учиха Итачи',
    title: 'Теневой гений Учиха',
    avatar: '👁️',
    badge: 'Аматерасу & Цукуёми',
    desc: 'Мастер иллюзий, вороньи клоны, черный несгораемый огонь и Сусаноо.'
  },
  {
    id: 'minato',
    name: 'Намикадзе Минато',
    title: 'Жёлтая Молния Конохи',
    avatar: '⚡',
    badge: 'Бог Грома (34 м/с)',
    desc: 'Сверхзвуковые броски кунаев, телепортация за спину и сокрушительный Расенган.'
  },
  {
    id: 'naruto',
    name: 'Узумаки Наруто',
    title: 'Режим Отшельника',
    avatar: '🍥',
    badge: 'Расенсюрикен & Клоны',
    desc: 'Колоссальный запас чакры (1.8 млн), армия теневых клонов и Сеннин Мод.'
  },
  {
    id: 'kakashi',
    name: 'Хатаке Какаши',
    title: 'Копирующий Ниндзя',
    avatar: '🐕',
    badge: 'Райкири & Камуи',
    desc: 'Стена грязи, призыв 8 псов, пространственное искажение Камуи и Райкири.'
  },
  {
    id: 'random',
    name: 'Случайный шиноби',
    title: 'Испытание судьбы',
    avatar: '🎲',
    badge: 'Случайный выбор',
    desc: 'ИИ случайным образом выберет одного из легендарных шиноби для дуэли.'
  }
];

// Two crossed kunai and a training mask. The outer rings share the colour of the mode.
function ModeCrest({training = false}) {
  return <img className="mode-crest" draggable={false} alt=""
    src={training ? './insignia/mode-training.png' : './insignia/mode-duel.png'} />;
}

const trainingCrests = {
  sasuke: ['uchiha', '#ac98fe'], itachi: ['anbu','#ff8178'], minato: ['hokage','#ffd477'],
  naruto: ['uzumaki','#ffa663'], kakashi: ['hatake','#91ccff'], random: [null,'#74e2cb']
};

function TrainingCrest({id}) {
  const [emblem, color] = trainingCrests[id];
  return <span className="dojo-crest" style={{'--crest':color}} aria-hidden="true">
    {emblem ? <img src={`./clans/emblem_${emblem}_mlbb.png`} alt="" /> : <Shuffle/>}
  </span>;
}

export const ROOM_PREFIXES = ['KONOHA', 'CHIDORI', 'SHINOBI', 'RASENGAN', 'AMATERASU', 'HOKAGE', 'RAIKIRI', 'SUSANOO'];
export const generateRandomRoomCode = () => {
  const prefix = ROOM_PREFIXES[Math.floor(Math.random() * ROOM_PREFIXES.length)];
  const num = Math.floor(100 + Math.random() * 900);
  return `${prefix}-${num}`;
};

// Backend URL configured from single source of truth (client/src/utils/config.js)
export default function App() {
  const [showLook,setShowLook]=useState(false);
  const [scene,setScene]=useState(null);
  const [socket, setSocket] = useState(null);
  
  // Комната и статус (с поддержкой URL параметра ?room=...)
  const [roomId, setRoomId] = useState(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const r = params.get('room');
      if (r && r.trim()) return r.trim().toUpperCase();
    }
    return sessionStorage.getItem('arena_room') || generateRandomRoomCode();
  });
  useEffect(() => { sessionStorage.setItem('arena_room', roomId); }, [roomId]);
  // Режим битвы: '1v1' | '2v2'
  const [battleMode, setBattleMode] = useState('1v1');
  const [maxPlayers, setMaxPlayers] = useState(2);
  const [myTeam, setMyTeam] = useState('blue');
  const [playersList, setPlayersList] = useState([]);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCodeOnly, setCopiedCodeOnly] = useState(false);
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [autoFillBots, setAutoFillBots] = useState(true);
  const [lobbyNotification, setLobbyNotification] = useState(null);

  // Кастомное досье созданного шиноби (Клан, стихии, боевой архетип)
  const [customNinja, setCustomNinja] = useState(() => {
    try {
      const saved = localStorage.getItem('naruto_custom_ninja');
      return saved ? JSON.parse(saved) : null;
    } catch (e) {
      return null;
    }
  });

  // Уникальный ID шиноби в браузере (гарантирует сохранение слота и карточки при F5)
  const [scores,setScores]=useState([]);
  const [playerId] = useState(() => {
    let id = localStorage.getItem('naruto_player_id');
    if (!id) {
      id = 'shinobi_' + Math.random().toString(36).substring(2, 9) + '_' + Date.now().toString(36);
      localStorage.setItem('naruto_player_id', id);
    }
    return id;
  });
  // 9. Ввод имени персонажа: сохраняем и читаем из localStorage (по умолчанию Вова и Кирилл)
  const [playerName, setPlayerName] = useState(() => {
    return localStorage.getItem('naruto_player_name') || 'Шиноби ' + playerId.slice(-4).toUpperCase();
  });
  const [isDeveloperCorridorOpen, setIsDeveloperCorridorOpen] = useState(false);
  const [isCorridorActive, setIsCorridorActive] = useState(false);
  const [corridorHost, setCorridorHost] = useState(null);
  const [corridorState, setCorridorState] = useState('off');
  const [aiThinkingStage, setAiThinkingStage] = useState({ isThinking: false });
  const [currentAccount, setCurrentAccount] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('naruto_google_accounts') || '[]');
      return saved[0] || null;
    } catch {
      return null;
    }
  });
  const [userProfile, setUserProfile] = useState(() => {
    try {
      const saved = localStorage.getItem('naruto_user_profile');
      if (saved) return JSON.parse(saved);
    } catch {}
    return {
      level: 1,
      currentWinsInLevel: 0,
      winsRequiredForNextLevel: 1,
      progressPercent: 0,
      rank: { title: 'Студент Академии Ниндзя', stage: 'Академия', symbol: '学', icon: '🎓', color: '#94a3b8' },
      stats: {
        pvp: { battlesPlayed: 0, battlesWon: 0, battlesLost: 0, winrate: 0 },
        ai: { battlesPlayed: 0, battlesWon: 0, battlesLost: 0, winrate: 0 }
      },
      activeTitle: null,
      googleConnected: false
    };
  });
  const [isConnected, setIsConnected] = useState(false);
  const [isHost, setIsHost] = useState(true);
  const [gameVersion, setGameVersion] = useState(() => {
    const v = localStorage.getItem('naruto_game_version');
    return (v === '0.3.2' || v === '0.3.3') ? v : '0.3.3';
  });
  const [roomStatus, setRoomStatus] = useState(() => {
    const s = localStorage.getItem('naruto_room_status');
    return (s === 'LOBBY' || s === 'BATTLE' || s === 'FINISHED') ? s : 'LOBBY';
  });
  const [playerCount, setPlayerCount] = useState(1);
  const [roundNumber, setRoundNumber] = useState(() => {
    const r = localStorage.getItem('naruto_round_number');
    const parsed = r ? parseInt(r, 10) : 1;
    return isNaN(parsed) ? 1 : parsed;
  });

  // Секретный профиль (выдается сервером только при старте дуэли)
  const [botsOnly,setBotsOnly] = useState(false);
  const [profile, setProfile] = useState(() => {
    try {
      const savedStatus = localStorage.getItem('naruto_room_status');
      if (savedStatus !== 'BATTLE') return null;
      const p = localStorage.getItem('naruto_character_profile');
      if (!p) return null;
      const parsed = JSON.parse(p);
      return parsed && typeof parsed === 'object' ? parsed : null;
    } catch {
      return null;
    }
  });

  // 8. Пул выбранных 30 техник бойца (Арсенал)
  const [selectedJutsuIds, setSelectedJutsuIds] = useState(() => {
    try {
      const saved = localStorage.getItem('naruto_selected_jutsu');
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  });

  // Фиксация боевого арсенала (подтверждение техник перед дуэлью)
  const [isArsenalLocked, setIsArsenalLocked] = useState(() => {
    return localStorage.getItem('naruto_arsenal_locked') === 'true';
  });

  // Ход боя и Чат (сохраняется при F5)
  const [messages, setMessages] = useState(() => {
    try {
      const m = localStorage.getItem('naruto_chat_messages');
      const parsed = m ? JSON.parse(m) : [];
      return Array.isArray(parsed) ? parsed.filter(item => item && typeof item === 'object') : [];
    } catch {
      return [];
    }
  });
  const [inputText, setInputText] = useState('');
  const [isActionLocked, setIsActionLocked] = useState(false);

  // Арсенал считается заблокированным ТОЛЬКО если:
  // 1) Игрок сам подтвердил выбор (isArsenalLocked), ИЛИ
  // 2) В бою уже отправлен скрытый ход в раунде 1 (isActionLocked), ИЛИ
  // 3) Бой уже перешел во 2-й раунд или дальше (roundNumber > 1)
  const effectiveArsenalLocked = isArsenalLocked || (roomStatus === 'BATTLE' && (roundNumber > 1 || isActionLocked));

  // Возможность разблокировать/редактировать арсенал (в лобби или в раунде 1 до отправки хода)
  const canUnlockArsenal = roomStatus === 'LOBBY' || (roomStatus === 'BATTLE' && roundNumber === 1 && !isActionLocked);

  // Модальные окна
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isRulesOpen, setIsRulesOpen] = useState(false);
  const [catalog, setCatalog] = useState(defaultJutsuData);
  const profileQueue = useRef(Promise.resolve());
  const syncLoadout = (email, next) => {
    const body = JSON.stringify({ email, selectedJutsuIds: next, sessionToken: getAuthSessionToken() });
    profileQueue.current = profileQueue.current.then(() => fetch(BACKEND_URL + '/api/user/profile', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body
    })).catch(() => {});
  };
  const [isJutsuOpen, setIsJutsuOpen] = useState(false);
  const [isArsenalOpen, setIsArsenalOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isCreatorOpen, setIsCreatorOpen] = useState(false);
  const [isChronicleOpen, setIsChronicleOpen] = useState(false);
  const [isRanksOpen, setIsRanksOpen] = useState(false);
  const [isMailOpen, setIsMailOpen] = useState(false);
  const [isTitlesOpen, setIsTitlesOpen] = useState(false);
  const [friendsTab,setFriendsTab]=useState('friends');
  const [isFriendsOpen, setIsFriendsOpen] = useState(false);
  const [isClanOpen, setIsClanOpen] = useState(false);
  const [isCustomizationOpen, setIsCustomizationOpen] = useState(false);
  const [isDevBroadcastOpen, setIsDevBroadcastOpen] = useState(false);
  const [opponentEyeOverlay, setOpponentEyeOverlay] = useState(null);
  const [incomingVoiceShout, setIncomingVoiceShout] = useState(null);

  // Автоматическое скрытие баннера выкрика техники через 3.2 секунды
  useEffect(() => {
    if (!incomingVoiceShout) return;
    const timer = setTimeout(() => {
      setIncomingVoiceShout(null);
    }, 3200);
    return () => clearTimeout(timer);
  }, [incomingVoiceShout]);
  const [isPersonalProfileOpen, setIsPersonalProfileOpen] = useState(false);
  const [profileInitialTab, setProfileInitialTab] = useState('STATS');
  const [profileInitialAuthMode, setProfileInitialAuthMode] = useState('login');

  const handleOpenAccountModal = (mode = 'login') => {
    setProfileInitialTab('ACCOUNT');
    setProfileInitialAuthMode(mode);
    setIsPersonalProfileOpen(true);
  };

  const [activeTitleId, setActiveTitleId] = useState(() => {
    return localStorage.getItem('naruto_active_title_id') || null;
  });
  const [unlockedTitleIds, setUnlockedTitleIds] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('naruto_unlocked_titles') || '[]');
      return Array.isArray(saved) && saved.length > 0 ? saved : ['first_step'];
    } catch {
      return ['first_step'];
    }
  });

  const handleSelectTitle = (titleId) => {
    setActiveTitleId(titleId);
    if (titleId) {
      localStorage.setItem('naruto_active_title_id', titleId);
    } else {
      localStorage.removeItem('naruto_active_title_id');
    }
    const titleObj = TITLES_DATA.find(t => t.id === titleId);
    const updated = {
      ...userProfile,
      activeTitle: titleObj ? titleObj.name : null
    };
    setUserProfile(updated);
    try {
      localStorage.setItem('naruto_user_profile', JSON.stringify(updated));
    } catch (e) {}

    // Синхронизация с сервером (привязка к почте)
    try {
      const emailToSync = currentAccount?.email || userProfile?.email;
      fetch(`${BACKEND_URL}/api/user/profile`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: emailToSync || null,
          identifier: emailToSync || playerName,
          name: playerName,
          activeTitle: titleObj ? titleObj.name : null,
          activeTitleId: titleId,
          unlockedTitles: unlockedTitleIds,
          sessionToken: getAuthSessionToken()
        })
      }).catch(() => {});
    } catch (e) {}
  };

  const [unreadMailCount, setUnreadMailCount] = useState(() => notificationManager.getUnreadCount());
  const [hasUpdateBadge, setHasUpdateBadge] = useState(() => notificationManager.hasUnreadUpdate());
  const [selectedMailModalId, setSelectedMailModalId] = useState(null);

  const [activeUpdateNotice, setActiveUpdateNotice] = useState(null);
  const [updateDownloading, setUpdateDownloading] = useState(false);
  const [updateError, setUpdateError] = useState('');
  const mailboxAccount = currentAccount?.email || userProfile?.email || null;

  useEffect(() => {
    const syncMailbox = () => {
      setUnreadMailCount(notificationManager.getUnreadCount());
      setHasUpdateBadge(notificationManager.hasUnreadUpdate());
      setActiveUpdateNotice(notificationManager.computeCumulativeUpdateNotice());
    };
    notificationManager.setAccount(mailboxAccount);
    syncMailbox();
    return notificationManager.subscribe(syncMailbox);
  }, [mailboxAccount]);

  const handleDismissUpdateNotice = version => {
    notificationManager.setLastSeenVersion(version);
    setUpdateError('');
  };

  const handleOpenUpdateMail = mailId => {
    setSelectedMailModalId(mailId);
    setIsMailOpen(true);
    setUpdateError('');
  };

  const handleQuickDownloadUpdate = async patch => {
    try {
      setUpdateDownloading(true);
      setUpdateError('');
      await downloadGameArchive({ version: patch.version, backendUrl: BACKEND_URL });
      handleOpenUpdateMail(patch.mailId);
    } catch (err) {
      setUpdateError(err.message || 'Не удалось начать загрузку.');
    } finally {
      setUpdateDownloading(false);
    }
  };

  const [arsenalViewMode, setArsenalViewMode] = useState(() => {
    try {
      return localStorage.getItem('naruto_arsenal_mode') || 'DRAWER';
    } catch (e) {
      return 'DRAWER';
    }
  });

  const inCombat = roomStatus === 'BATTLE';
  const draftRef = useRef(null);
  const tool = isArsenalOpen?'Арсенал':isJutsuOpen?'Книга техник':isRulesOpen?'Правила':null;
  function toggleTool(name) {
    const next=tool===name?null:name;
    setIsRulesOpen(next==='Правила');
    setIsArsenalOpen(next==='Арсенал');
    setIsJutsuOpen(next==='Книга техник');
    if(inCombat)setIsProfileOpen(false);
  }
  const libraryFilters = useRef({});
  const libraryOpen = isJutsuOpen || isArsenalOpen;
  useEffect(() => {
    if (!libraryOpen) {
      libraryFilters.current = {};
      return;
    }
    const controller = new AbortController();
    fetch(getBackendUrl() + '/api/jutsu', {signal: controller.signal})
      .then(response => response.ok ? response.json() : null)
      .then(data => {
        if (Array.isArray(data) && data.length && data.every(j => Number.isInteger(j?.id) && j.name)) {
          const updates = new Map(data.map(j => [j.id, j]));
          setCatalog(defaultJutsuData.map(j => updates.get(j.id) || j));
        }
      }).catch(() => {}); // Локальная книга доступна и без сети.
    return () => controller.abort();
  }, [libraryOpen]);

  const handleToggleArsenalMode = (mode) => {
    setArsenalViewMode(mode);
    try {
      localStorage.setItem('naruto_arsenal_mode', mode);
    } catch (e) {}
  };

  const creatorInitialData = React.useMemo(
    () => ({ name: playerName, clan: customNinja?.clan || profile?.clan }),
    [playerName, customNinja?.clan, profile?.clan]
  );

  const getAuthSessionToken = () => {
    try {
      return JSON.parse(localStorage.getItem('naruto_auth_session') || 'null')?.sessionToken || null;
    } catch {
      return null;
    }
  };

  const handleClanJoined = (clanData) => {
    if (!clanData) return;
    const updated = {
      ...userProfile,
      clanId: clanData.id,
      clanName: clanData.name,
      clanEmblemId: clanData.emblemId,
      clanRole: clanData.creatorKey === (currentAccount?.email || userProfile?.email || playerName) ? 'leader' : 'member'
    };
    setUserProfile(updated);
    try {
      localStorage.setItem('naruto_user_profile', JSON.stringify(updated));
    } catch (e) {}
    if (socket && clanData.id) {
      socket.emit('join_clan_room', { clanId: clanData.id });
    }
    setIsClanOpen(true);
  };

  const handleDemonstrateEyeToOpponent = ({ dojutsuId, dojutsuName, pattern }) => {
    if (!socket || !roomId) return;
    socket.emit('show_dojutsu_to_opponent', {
      roomId,
      dojutsuId,
      dojutsuName,
      pattern,
      senderName: playerName || 'Шиноби'
    });
    addMessage({
      id: Math.random().toString(),
      type: 'system',
      text: `👁️ Вы продемонстрировали сопернику пробуждение своего Додзюцу: «${dojutsuName || 'Глаз'}»!`,
      time: getCurrentTime()
    });
  };



  // Инициализация кастомного фона и темы
  useEffect(() => {
    initTheme();
  }, []);

  // Автоматическое восстановление защищённого аккаунта и настроек оформления при запуске/обновлении
  useEffect(() => {
    try {
      const savedSessionRaw = localStorage.getItem('naruto_auth_session');
      if (savedSessionRaw) {
        const { email, sessionToken } = JSON.parse(savedSessionRaw);
        if (email && sessionToken) {
          fetch(`${BACKEND_URL}/api/user/verify-session`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, sessionToken })
          })
            .then(res => res.json())
            .then(data => {
              if (data.success && data.user) {
                const acc = {
                  id: `acc_${data.user.email}`,
                  email: data.user.email,
                  name: data.user.name || playerName,
                  avatar: data.user.avatar || '🍥',
                  frameId: data.user.frameId || 'frame_academy',
                  isDeveloper: !!data.user.isDeveloper
                };
                setCurrentAccount(acc);
                try { localStorage.setItem('naruto_google_accounts', JSON.stringify([acc])); } catch {}

                if (data.profile) {
                  setUserProfile(data.profile);
                  try { localStorage.setItem('naruto_user_profile', JSON.stringify(data.profile)); } catch {}
                  if (data.profile.name) {
                    setPlayerName(data.profile.name);
                    try { localStorage.setItem('naruto_player_name', data.profile.name); } catch {}
                  }
                  if (Array.isArray(data.profile.selectedJutsuIds) && data.profile.selectedJutsuIds.length > 0) {
                    setSelectedJutsuIds(data.profile.selectedJutsuIds);
                    try { localStorage.setItem('naruto_selected_jutsu', JSON.stringify(data.profile.selectedJutsuIds)); } catch {}
                  }
                  if (data.profile.customNinja) {
                    setCustomNinja(data.profile.customNinja);
                    try { localStorage.setItem('naruto_custom_ninja', JSON.stringify(data.profile.customNinja)); } catch {}
                  }
                  if (Array.isArray(data.profile.unlockedTitles) && data.profile.unlockedTitles.length > 0) {
                    setUnlockedTitleIds(data.profile.unlockedTitles);
                    try { localStorage.setItem('naruto_unlocked_titles', JSON.stringify(data.profile.unlockedTitles)); } catch {}
                  }
                  if (data.profile.activeTitleId) {
                    setActiveTitleId(data.profile.activeTitleId);
                    try { localStorage.setItem('naruto_active_title_id', data.profile.activeTitleId); } catch {}
                  }
                }

                if (data.themeSettings && typeof data.themeSettings === 'object') {
                  applyTheme(data.themeSettings);
                }
              } else {
                localStorage.removeItem('naruto_auth_session');
              }
            })
            .catch(() => {});
        }
      }
    } catch (e) {
      console.warn('Session verification failed:', e);
    }
  }, []);

  // Подхватываем пропущенные письма после повторного подключения и смены аккаунта.
  useEffect(() => {
    const controller = new AbortController();
    const refresh = () => {
      const load = async (url, receive) => {
        try {
          const res = await fetch(BACKEND_URL + url, { signal: controller.signal, cache: 'no-store' });
          if (!res.ok) return;
          const data = await res.json();
          if (!controller.signal.aborted) receive(data);
        } catch (err) {
          if (!controller.signal.aborted) console.warn('Почта временно недоступна', err.message);
        }
      };
      load('/api/system/announcements', list => {
        if (Array.isArray(list)) list.forEach(item => notificationManager.receiveAnnouncement(item));
      });
      load('/api/updates/latest?fromVersion=' + CLIENT_VERSION, data => notificationManager.addGameUpdateNotification(data));
    };
    refresh();
    socket?.on('connect', refresh);
    return () => {
      controller.abort();
      socket?.off('connect', refresh);
    };
  }, [mailboxAccount, socket]);

  // Статус и переключение полноэкранного режима
  const [isFullscreen, setIsFullscreen] = useState(() => {
    return !!(typeof document !== 'undefined' && (document.fullscreenElement || document.webkitFullscreenElement));
  });

  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(!!(document.fullscreenElement || document.webkitFullscreenElement));
    };

    document.addEventListener('fullscreenchange', handleFsChange);
    document.addEventListener('webkitfullscreenchange', handleFsChange);

    return () => {
      document.removeEventListener('fullscreenchange', handleFsChange);
      document.removeEventListener('webkitfullscreenchange', handleFsChange);
    };
  }, []);

  // Переключение полноэкранного режима
  const handleToggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && !document.webkitFullscreenElement) {
        if (document.documentElement.requestFullscreen) {
          await document.documentElement.requestFullscreen();
        } else if (document.documentElement.webkitRequestFullscreen) {
          await document.documentElement.webkitRequestFullscreen();
        }
      } else {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if (document.webkitExitFullscreen) {
          await document.webkitExitFullscreen();
        }
      }
    } catch (err) {
      console.warn('Fullscreen toggle failed:', err);
    }
  };

  // Состояние тренировочных дуэлей с ИИ-ботами
  const [selectedBotId, setSelectedBotId] = useState('sasuke');
  const [activeBotInfo, setActiveBotInfo] = useState(null);
  const [activeLobbyTab, setActiveLobbyTab] = useState('pvp'); // 'pvp' | 'bot'

  // Состояние звука и подписка на audioManager
  const [audioState, setAudioState] = useState({
    isPlaying: audioManager.isPlaying,
    currentMode: audioManager.currentMode,
    currentTrackId: audioManager.currentTrackId,
    volume: audioManager.volume,
    isMuted: audioManager.isMuted
  });

  useEffect(() => {
    return audioManager.subscribe((state) => {
      setAudioState({ ...state });
    });
  }, []);

  const chosenOpponent = CANONICAL_BOTS.find(b => b.id === selectedBotId) || CANONICAL_BOTS[0];
  const equippedTitle = TITLES_DATA.find(t => t.id === activeTitleId) || TITLES_DATA.find(t => t.name === userProfile?.activeTitle);

  const handleStartBotBattle = (botId) => {
    if (!socket) return;
    const chosenBot = CANONICAL_BOTS.find(b => b.id === botId) || CANONICAL_BOTS[0];
    setActiveBotInfo(chosenBot);
    audioManager.playSfx('gong');
    audioManager.play('battle');
    socket.emit('start_bot_battle', {
      roomId,
      botId,
      playerName: playerName || 'Шиноби',
      playerId,
      gameVersion,
      customNinja
    });
  };

  const handleReturnToLobby = () => {
    if (socket) {
      socket.emit('reset_to_lobby', { roomId });
    }
    setRoomStatus('LOBBY');
    setIsActionLocked(false);
    setActiveBotInfo(null);
    setProfile(null);
    setIsArsenalLocked(false);
    try {
      localStorage.removeItem('naruto_character_profile');
      localStorage.setItem('naruto_room_status', 'LOBBY');
      localStorage.removeItem('naruto_arsenal_locked');
    } catch (e) {}
    audioManager.play('lobby');
  };

  const toggleAudio = () => {
    if (audioState.isPlaying && !audioState.isMuted) {
      audioManager.stop();
    } else {
      if (audioManager.isMuted) audioManager.setMuted(false);
      if (audioManager.volume <= 0.05) audioManager.setVolume(0.5);
      audioManager.play(roomStatus === 'BATTLE' ? 'battle' : 'lobby');
    }
  };

  const addMessage = (msg) => {
    const enriched = {
      ...msg,
      timestamp: msg?.timestamp || Date.now(),
      time: msg?.time || getCurrentTime()
    };
    setMessages(prev => [...prev, enriched]);
  };

  const getCurrentTime = () => {
    return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  // Форматирование времени сообщения по местному часовому поясу игрока
  const formatMsgLocalTime = (m) => {
    if (m?.timestamp) {
      const d = new Date(m.timestamp);
      if (!isNaN(d.getTime())) {
        return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      }
    }
    return m?.time || getCurrentTime();
  };

  // Синхронизированные актуальные ссылки для сокет-колбэков (предотвращение stale closures)
  const playerNameRef = useRef(playerName);
  const userProfileRef = useRef(userProfile);
  const roundNumberRef = useRef(roundNumber);
  const battleModeRef = useRef(battleMode);
  const activeBotInfoRef = useRef(activeBotInfo);
  const unlockedTitleIdsRef = useRef(unlockedTitleIds);
  const currentAccountRef = useRef(currentAccount);
  const roomIdRef = useRef(roomId);
  const myTeamRef = useRef(myTeam);
  const customNinjaRef = useRef(customNinja);

  useEffect(() => { playerNameRef.current = playerName; }, [playerName]);
  useEffect(() => { userProfileRef.current = userProfile; }, [userProfile]);
  useEffect(() => { roundNumberRef.current = roundNumber; }, [roundNumber]);
  useEffect(() => { battleModeRef.current = battleMode; }, [battleMode]);
  useEffect(() => { activeBotInfoRef.current = activeBotInfo; }, [activeBotInfo]);
  useEffect(() => { unlockedTitleIdsRef.current = unlockedTitleIds; }, [unlockedTitleIds]);
  useEffect(() => { currentAccountRef.current = currentAccount; }, [currentAccount]);
  useEffect(() => { roomIdRef.current = roomId; }, [roomId]);
  useEffect(() => { myTeamRef.current = myTeam; }, [myTeam]);
  useEffect(() => { customNinjaRef.current = customNinja; }, [customNinja]);

  // Проверка и открытие новых боевых титулов (достижений)
  const checkAndUnlockTitles = (currentProf, ctx = {}) => {
    const currentUnlocked = unlockedTitleIdsRef.current || [];
    const newlyUnlocked = [];
    TITLES_DATA.forEach(title => {
      if (!currentUnlocked.includes(title.id)) {
        if (title.unlockCheck && title.unlockCheck(currentProf, ctx)) {
          newlyUnlocked.push(title);
        }
      }
    });

    if (newlyUnlocked.length > 0) {
      const updatedIds = [...currentUnlocked, ...newlyUnlocked.map(t => t.id)];
      setUnlockedTitleIds(updatedIds);
      unlockedTitleIdsRef.current = updatedIds;
      try {
        localStorage.setItem('naruto_unlocked_titles', JSON.stringify(updatedIds));
      } catch {}

      newlyUnlocked.forEach(t => {
        addMessage({
          id: Math.random().toString(),
          type: 'system',
          text: `🎖️ Открыт Боевой Титул: ${t.name} [Ранг ${t.rank}]! Экипируйте его во вкладке «Титулы».`,
          time: getCurrentTime()
        });
        notificationManager.addTitleUnlockedNotification({
          titleName: t.name,
          titleRank: t.rank,
          description: t.desc
        });
      });

      // Синхронизация с сервером
      try {
        fetch(`${BACKEND_URL}/api/user/profile`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            identifier: currentAccountRef.current?.email || playerNameRef.current,
            unlockedTitles: updatedIds,
            sessionToken: getAuthSessionToken()
          })
        }).catch(() => {});
      } catch {}
    }
  };

  // Подключение к Socket.io
  useEffect(() => {
    let rejoinKey = localStorage.getItem('naruto_rejoin');
    if (!rejoinKey) {
      rejoinKey = Array.from(crypto.getRandomValues(new Uint32Array(6))).join('-');
      localStorage.setItem('naruto_rejoin', rejoinKey);
    }
    const s = io(BACKEND_URL, {
      auth: { rejoinKey },
      transports: ['websocket', 'polling']
    });

    s.on('connect', () => {
      setIsConnected(true);
      const curRoom = roomIdRef.current || roomId || 'KONOHA-777';
      const curName = playerNameRef.current || playerName || 'Шиноби';
      const curTeam = myTeamRef.current || myTeam || 'blue';
      const curNinja = customNinjaRef.current || customNinja || null;
      const curAcc = currentAccountRef.current || currentAccount;
      const curProf = userProfileRef.current || userProfile;

      s.emit('join_battle', { 
        roomId: curRoom, 
        playerName: curName, 
        playerId, 
        team: curTeam, 
        customNinja: curNinja,
        accountEmail: curAcc?.email || curProf?.email || null,
        avatar: curProf?.avatar || '🍥',
        frameId: curProf?.frameId || 'frame_academy'
      });
      s.emit('register_shinobi', {
        identifier: curAcc?.email || curProf?.email || curName
      });
      if (curProf?.clanId) {
        s.emit('join_clan_room', { clanId: curProf.clanId });
      }
      // ⚡ При первичном подключении или переподключении немедленно запрашиваем проверку обновлений
      let seenVer = '1.0.0';
      try {
        seenVer = localStorage.getItem('naruto_last_seen_version') || '1.0.0';
      } catch {}
      s.emit('check_game_update', seenVer);
    });

    s.on('disconnect', () => {
      setIsConnected(false);
      setIsCorridorActive(false);
      setCorridorState("off");
      setAiThinkingStage({isThinking:false});
    });

    s.on('connect_error', () => {
      setIsConnected(false);
      setIsCorridorActive(false);
      setCorridorState("off");
      setAiThinkingStage({isThinking:false});
    });

    s.on('player_joined_toast', (data) => {
      if (data && data.playerId !== playerId) {
        audioManager.playSfx('seal');
        setLobbyNotification({
          type: 'join',
          text: `🥷 Шиноби ${data.playerName} присоединился к комнате!`,
          time: Date.now()
        });
        setTimeout(() => setLobbyNotification(null), 6000);
      }
    });

    s.on('joined_room_info', (data) => {
      if(data.status==='LOBBY')s.emit('fighter_look',{roomId:roomIdRef.current,look:readLook()});
      setIsHost(data.isHost);
      setRoundNumber(data.roundNumber || 1);
      setGameVersion(data.gameVersion);
      setRoomStatus(data.status);
      setPlayerCount(data.playerCount);
      if (data.battleMode) setBattleMode(data.battleMode);
      if (data.maxPlayers) setMaxPlayers(data.maxPlayers);
      if (data.playersList) setPlayersList(data.playersList);
      if (data.team) setMyTeam(data.team);
    });

    s.on('room_state_update', (data) => {
      if(data.scene)setScene(data.scene);
      setGameVersion(data.gameVersion);
      setPlayerCount(data.playerCount);
      setRoomStatus(data.status);
      if (data.battleMode) setBattleMode(data.battleMode);
      if (data.maxPlayers) setMaxPlayers(data.maxPlayers);
      if (data.playersList) {
        setPlayersList(data.playersList);
        const me = data.playersList.find(p => p.id === playerId);
        if (me && typeof me.isHost === 'boolean') {
          setIsHost(me.isHost);
          if (me.team) setMyTeam(me.team);
        }
      }
      if (data.hostPlayerId) {
        setIsHost(data.hostPlayerId === playerId);
      }
      if (data.isCorridorActive !== undefined) setIsCorridorActive(Boolean(data.isCorridorActive));
      if (data.corridorHost !== undefined) setCorridorHost(data.corridorHost);
      setCorridorState(data.corridorState || 'off');
      setAiThinkingStage({isThinking:Boolean(data.isResolving)});
    });

    s.on('host_migrated', (data) => {
      if (data && data.newHostPlayerId) {
        setIsHost(data.newHostPlayerId === playerId);
      }
    });

    s.on('ai_thinking_stage', (stageData) => {
      setAiThinkingStage(stageData || { isThinking: false });
    });

    s.on('corridor_status_updated', ({ isCorridorActive: act, corridorHost: hst, corridorState: state }) => {
      setCorridorState(state || "off");
      setIsCorridorActive(Boolean(act));
      setCorridorHost(hst || null);
    });

    s.on('arsenal_checked', ({ids, valid, fill}) => {
      setIsArsenalLocked(Boolean(valid));
      localStorage.setItem('naruto_arsenal_locked', String(Boolean(valid)));
      if (fill || !valid) {
        setSelectedJutsuIds(ids);
        localStorage.setItem('naruto_selected_jutsu',JSON.stringify(ids));
        const email = currentAccountRef.current?.email || userProfileRef.current?.email;
        if (valid && fill && email) {
          syncLoadout(email, ids);
        }
      }
    });

    s.on('action_state', ({locked, draft, botsOnly}) => {
      if (typeof botsOnly==='boolean') setBotsOnly(botsOnly);
      setIsActionLocked(Boolean(locked));
      if (draft) setInputText(draft);
    });

    s.on('team_updated', ({ playerId: pId, team }) => {
      if (pId === playerId) {
        setMyTeam(team);
      }
    });

    s.on('version_changed', ({ version }) => {
      setGameVersion(version);
    });

    const receiveUpdate = payload => {
      if (payload && notificationManager.addGameUpdateNotification(payload)) audioManager.playSfx('notification');
    };
    s.on('game_update_available', receiveUpdate);
    s.on('latest_update_info', receiveUpdate);
    s.on('system_announcement', ann => {
      if (notificationManager.receiveAnnouncement(ann)) audioManager.playSfx('bell');
    });

    // Системные сообщения в чат
    s.on('system_message', ({ text }) => {
      addMessage({
        id: Math.random().toString(),
        type: 'system',
        text,
        time: getCurrentTime()
      });
    });

    // Фаза 1: Получение секретной карточки персонажа
    s.on('private_character_assigned', (charData) => {
      setProfile(charData);
      try {
        localStorage.setItem('naruto_character_profile', JSON.stringify(charData));
      } catch (e) {}
      setIsProfileOpen(false);
    });

    s.on('battle_started', ({ scene,gameVersion: ver, roundNumber: round, isBotBattle, botName, botTitle, botAvatar }) => {
      setScene(scene);setInputText('');setMessages([]);setIsChronicleOpen(false);setShowLook(false);
      setScores([]);
      setIsProfileOpen(false);
      setIsArsenalOpen(false); setIsRulesOpen(false); setIsJutsuOpen(false);
      setRoomStatus('BATTLE');
      setGameVersion(ver);
      setRoundNumber(round || 1);
      setIsActionLocked(false);
      // При старте битвы арсенал открыт для настройки перед раундом 1
      setIsArsenalLocked(false);
      try {
        localStorage.removeItem('naruto_arsenal_locked');
      } catch (e) {}
      if (isBotBattle) {
        const found = CANONICAL_BOTS.find(b => b.name === botName || b.title === botTitle);
        setActiveBotInfo(found || { name: botName || 'ИИ-Бот', title: botTitle || 'Шиноби', avatar: botAvatar || '🤖' });
      } else {
        setActiveBotInfo(null);
      }
      audioManager.play('battle');
      audioManager.playSfx('gong');
    });

    // Фаза 2: Блокировка хода
    s.on('action_locked', () => {
      setInputText('');
      setIsActionLocked(true);
      audioManager.playSfx('lock');
    });

    // Фаза 3: Раскрытие ходов игроков (с поддержкой 1v1 и 2v2)
    s.on('actions_revealed', ({ revealed }) => {
      audioManager.playSfx('seal');
      revealed.forEach((item) => {
        const isMine = item.senderId === s.id || item.senderId === playerId;
        addMessage({
          id: Math.random().toString(),
          type: isMine ? 'player' : 'opponent',
          authorName: isMine ? 'Вы' : item.authorName,
          text: item.text,
          team: item.team,
          time: getCurrentTime()
        });
      });
    });

    // Фаза 3: Литературный вердикт или вступительное описание ИИ Мастера
    s.on('gm_round_narrative', ({ scene,roundNumber: rNum, narrative, whySo, isOpening, isFighterCard, fighterName, team }) => {
      if(scene)setScene(scene);
      let authorName = `ИИ Ведущий (Раунд ${rNum})`;
      if (isFighterCard) {
        authorName = `📜 Свиток шиноби: ${fighterName || 'Боец'}`;
      } else if (isOpening) {
        authorName = 'Гейм-Мастер (Арена боя и открытие)';
      }
      addMessage({
        id: Math.random().toString(),
        type: 'gm',
        authorName,
        text: narrative + (whySo ? `\n\n${whySo}` : ''),
        round:rNum,scene,isOpening: !!isOpening,
        isFighterCard: !!isFighterCard,
        team,
        time: getCurrentTime()
      });
    });

    // Обновление секретных параметров (только своих!)
    s.on('private_profile_update', (updatedProfile) => {
      setProfile(updatedProfile);
      try {
        localStorage.setItem('naruto_character_profile', JSON.stringify(updatedProfile));
      } catch (e) {}
    });

    s.on('next_round_ready', ({ roundNumber: nextRound, botsOnly }) => {
      setBotsOnly(Boolean(botsOnly));
      setRoundNumber(nextRound);
      setIsActionLocked(false);
      setInputText('');
    });

    s.on('battle_finished', ({text,reports,ending})=>{
      if(ending)setScene(ending);setIsRulesOpen(false);setIsArsenalOpen(false);setIsJutsuOpen(false);setIsProfileOpen(false);
      setRoomStatus('FINISHED');
      setIsActionLocked(true);
      setScores(Array.isArray(reports)?reports:[]);
      addMessage({id:Math.random().toString(), type:'system', text:'🏆 '+(text || 'Сражение завершено!'),time:getCurrentTime()});
    });

    s.on('account_battle_awarded', report=>{
      if(!report?.profile)return;
      const {profile:updated,isWinner,isPvp,isDraw,xpGain,mmrDelta,rounds,opponentName}=report;
      setUserProfile(updated);
      try {localStorage.setItem('naruto_user_profile',JSON.stringify(updated));} catch {}
      const resultText=isDraw?'Ничья':isWinner?'Победа':'Поражение';
      const summary=resultText+' · +'+xpGain+' XP'+(isPvp?' · '+(mmrDelta>0?'+':'')+(mmrDelta??0)+' MMR':' · тренировка');
      addMessage({id:Math.random().toString(),type:'system',text:summary,time:getCurrentTime()});
      notificationManager.addBattleReport({opponentName,resultText,isPvp,isWinner,roundCount:rounds || roundNumberRef.current,
        level:updated.level,rankTitle:updated.rank?.title,xpGain,totalXp:updated.totalXp,mmr:updated.mmr,mmrDelta});
      if(report.leveledUp || report.rankPromoted)notificationManager.addHokagePromotion({newRank:updated.rank?.title,level:updated.level});
      checkAndUnlockTitles(updated,{isPvp,isWinner,flawless:report.flawless,usedGenjutsu:report.usedDojutsu,
        rounds:rounds || roundNumberRef.current,battleMode:battleModeRef.current,clanLevel:report.clanLevel});
    });

    // Демонстрация додзюцу от оппонента в бою
    s.on('opponent_dojutsu_shown', (data) => {
      setOpponentEyeOverlay(data);
      if (data?.family) {
        audioManager.playEyeSound(data.family);
      }
      addMessage({
        id: Math.random().toString(),
        type: 'system',
        text: `👁️ ${data?.senderName || 'Оппонент'} активировал и продемонстрировал вам свое Додзюцу: «${data?.dojutsuName || 'Глаз'}»!`,
        time: getCurrentTime()
      });
    });

    // 🔊 Боевой каст в дуэли (PvP Sync Anime Voice Lines)
    s.on('opponent_jutsu_voice_shout', (data) => {
      const pvpVoiceEnabled = localStorage.getItem('naruto_pvp_voice_cast_enabled') !== 'false';
      if (!pvpVoiceEnabled) return;

      const voice = data?.voiceData;
      if (!voice) return;

      // Воспроизведение оригинального выкрика (файлом или Web Audio синтезом)
      audioManager.playJutsuVoice(voice);

      // Включаем кинематографичный оверлей боевого клича на экране
      setIncomingVoiceShout({
        senderName: data.senderName || 'Оппонент',
        voice
      });

      addMessage({
        id: Math.random().toString(),
        type: 'system',
        text: `🔊 ${data.senderName || 'Соперник'} применяет ${voice.kanji} «${voice.name || voice.jutsuName}» (${voice.romaji})!`,
        time: getCurrentTime()
      });
    });

    // Получение свитка приглашения в Клан в реальном времени
    s.on('clan_invite_received', (invite) => {
      notificationManager.addClanInvitationNotification(invite);
      audioManager.playSfx('seal');
      addMessage({
        id: Math.random().toString(),
        type: 'system',
        text: `🏯 Получен свиток с приглашением в Клан «${invite?.clanName || 'Клан'}» от Главы ${invite?.fromName || 'шиноби'}! Проверьте «Почту Конохи».`,
        time: getCurrentTime()
      });
    });

    // Уведомление об обновлении данных клана
    s.on('clan_updated', (updatedClan) => {
      if (updatedClan) {
        setUserProfile(prev => {
          const next = {
            ...prev,
            clanId: updatedClan.id,
            clanName: updatedClan.name,
            clanEmblemId: updatedClan.emblemId
          };
          try { localStorage.setItem('naruto_user_profile', JSON.stringify(next)); } catch (e) {}
          return next;
        });
      }
    });

    // Уведомление о роспуске клана
    s.on('clan_disbanded', () => {
      setUserProfile(prev => {
        const copy = { ...prev };
        delete copy.clanId;
        delete copy.clanName;
        delete copy.clanEmblemId;
        delete copy.clanRole;
        try { localStorage.setItem('naruto_user_profile', JSON.stringify(copy)); } catch (e) {}
        return copy;
      });
      addMessage({
        id: Math.random().toString(),
        type: 'system',
        text: `🏛️ Ваш клан был распущен Главой клана.`,
        time: getCurrentTime()
      });
    });

    // Уведомление о выходе участника из клана
    s.on('clan_member_left', (data) => {
      const myKey = currentAccountRef.current?.email || userProfileRef.current?.email || playerNameRef.current;
      if (data?.userKey && myKey && String(data.userKey).toLowerCase() === String(myKey).toLowerCase()) {
        setUserProfile(prev => {
          const copy = { ...prev };
          delete copy.clanId;
          delete copy.clanName;
          delete copy.clanEmblemId;
          delete copy.clanRole;
          try { localStorage.setItem('naruto_user_profile', JSON.stringify(copy)); } catch (e) {}
          return copy;
        });
      }
      if (data?.memberName || data?.userKey) {
        addMessage({
          id: Math.random().toString(),
          type: 'system',
          text: `🏛️ Шиноби ${data.memberName || data.userKey} покинул ряды клана.`,
          time: getCurrentTime()
        });
      }
    });

    // Сброс комнаты обратно в лобби
    s.on('lobby_reset_complete', () => {
      setScene(null);setActiveBotInfo(null);setInputText('');setBotsOnly(false);setIsChronicleOpen(false);setIsProfileOpen(false);
      setRoomStatus('LOBBY');
      setRoundNumber(1);
      setIsActionLocked(false);
      setIsArsenalLocked(false);
      setProfile(null);
      try {
        localStorage.removeItem('naruto_character_profile');
        localStorage.removeItem('naruto_arsenal_locked');
      } catch (e) {}
      addMessage({
        id: Math.random().toString(),
        type: 'system',
        text: `🔄 Комната возвращена в лобби. Бойцы готовы к новому сражению!`,
        time: getCurrentTime()
      });
    });

    // Перезапуск сервера
    s.on('server_restarting', (data) => {
      addMessage({
        id: Math.random().toString(),
        type: 'system',
        text: data?.message || '♻️ Сервер перезапускается для обновления. Переподключение произойдёт автоматически...',
        time: getCurrentTime()
      });
    });

    setSocket(s);

    return () => {
      s.removeAllListeners();
      s.disconnect();
    };
  }, []);



  // Сохранение профиля в localStorage при любых изменениях
  useEffect(() => {
    try {
      if (profile) {
        localStorage.setItem('naruto_character_profile', JSON.stringify(profile));
      }
    } catch (e) {}
  }, [profile]);

  // Сохранение истории чата в localStorage
  useEffect(() => {
    try {
      localStorage.setItem('naruto_chat_messages', JSON.stringify(messages));
    } catch (e) {}
  }, [messages]);

  // Сохранение статуса комнаты и раунда
  useEffect(() => {
    try {
      localStorage.setItem('naruto_room_status', roomStatus);
      localStorage.setItem('naruto_round_number', roundNumber.toString());
      localStorage.setItem('naruto_game_version', gameVersion);
    } catch (e) {}
  }, [roomStatus, roundNumber, gameVersion]);

  // 9. ОБНОВЛЕНИЕ ИМЕНИ БОЙЦА
  const handleNameChange = (newName) => {
    setPlayerName(newName);
    try {
      localStorage.setItem('naruto_player_name', newName);
    } catch (e) {}
  };

  const commitPlayerName = (nameToCommit) => {
    const finalName = (nameToCommit !== undefined ? nameToCommit : playerName).trim();
    if (!finalName) return;
    if (socket) {
      socket.emit('update_player_name', { roomId, playerName: finalName, playerId });
    }
    const emailToSync = currentAccount?.email || userProfile?.email;
    if (emailToSync) {
      fetch(`${BACKEND_URL}/api/user/profile`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailToSync, name: finalName, sessionToken: getAuthSessionToken() })
      }).catch(() => {});
    }
  };

  // 8. ДОБАВЛЕНИЕ / УДАЛЕНИЕ ТЕХНИКИ ИЗ АРСЕНАЛА 30 СЛОТОВ
  const saveLoadout = (next) => {
    if (effectiveArsenalLocked || next === selectedJutsuIds) return;
    setSelectedJutsuIds(next);
    try {
      localStorage.setItem('naruto_selected_jutsu', JSON.stringify(next));
    } catch {}
    const email = currentAccount?.email || userProfile?.email;
    if (!email) return;
    syncLoadout(email, next);
  };
  const toggleSelectJutsu = (id, outgoing) => saveLoadout(editLoadout(selectedJutsuIds, id, outgoing));
  const clearArsenal = () => saveLoadout([]);

  // Подтверждение и блокировка арсенала техник
  const handleConfirmArsenal = (fill = false) => {
    if (!socket?.connected || effectiveArsenalLocked) return;
    socket.emit('confirm_arsenal', {roomId, selectedJutsuIds, fill:fill === true});
  };

  // Разблокировка арсенала (доступна в лобби и в раунде 1 до отправки скрытого действия)
  const handleUnlockArsenal = () => {
    if (roomStatus === 'BATTLE' && (roundNumber > 1 || isActionLocked)) {
      alert('⚠️ Во время активного боя изменять состав арсенала строго запрещено регламентом дуэли!');
      return;
    }
    setIsArsenalLocked(false);
    try {
      localStorage.setItem('naruto_arsenal_locked', 'false');
    } catch (e) {}
  };

  const handleSelectActionToInput = (actionText) => {
    if(isActionLocked || profile?.dead)return;
    const editor=draftRef.current;
    const start=editor?.selectionStart??inputText.length, end=editor?.selectionEnd??start;
    const left=inputText.slice(0,start), right=inputText.slice(end);
    const before=!left || /\s$/.test(left)?'':/[.,!?…:]$/.test(left)?' ':', ';
    const insert=before+actionText+(right && !/^[\s.,!?:]/.test(right)?' ':'');
    if(left.length+insert.length+right.length>1500){
      addMessage({type:'system',id:Date.now(),text:'Техника не помещается в ход. Сократите текст до 1500 символов.',time:getCurrentTime()});
      return;
    }
    setInputText(left+insert+right);
    requestAnimationFrame(()=>{
      editor?.focus({preventScroll:true});
      editor?.setSelectionRange(start+insert.length,start+insert.length);
      if(editor && !right)editor.scrollTop=editor.scrollHeight;
    });
  };

  // Ручной запрос карточки персонажа с сервера
  const handleRequestCard = () => {
    if (socket) {
      socket.emit('request_character_card', { roomId, playerId });
    }
  };

  // ПЕРЕКЛЮЧЕНИЕ ВЕРСИИ ИГРЫ
  const changeVersion = (newVer) => {
    if (!isHost || roomStatus !== 'LOBBY') return;
    if (socket) {
      socket.emit('set_game_version', { roomId, version: newVer });
    }
  };

  // СОХРАНЕНИЕ КАСТОМНОГО ДОСЬЕ ШИНОБИ (КЛАН, СТИХИИ, АРХЕТИП)
  const handleSaveCustomNinja = (ninjaData) => {
    setCustomNinja(ninjaData);
    try {
      window.dispatchEvent(new Event('naruto_custom_ninja_updated'));
    } catch {}
    if (ninjaData.name) {
      setPlayerName(ninjaData.name);
    }
    if (socket) {
      socket.emit('update_custom_ninja', { roomId, playerId, customNinja: ninjaData });
      if (ninjaData.name) {
        socket.emit('update_player_name', { roomId, playerName: ninjaData.name, playerId });
      }
    }
    const emailToSync = currentAccount?.email || userProfile?.email;
    if (emailToSync) {
      fetch(`${BACKEND_URL}/api/user/profile`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          email: emailToSync, 
          customNinja: ninjaData,
          name: ninjaData.name || playerName,
          sessionToken: getAuthSessionToken()
        })
      }).catch(() => {});
    }
  };

  // СОЗДАНИЕ НОВОЙ КОМНАТЫ
  const handleCreateRoom = (customCode) => {
    const newCode = customCode || generateRandomRoomCode();
    setRoomId(newCode);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('room', newCode);
      window.history.pushState({}, '', url.toString());
    }
    if (socket) {
      socket.emit('join_battle', { 
        roomId: newCode, 
        playerName, 
        playerId, 
        team: myTeam, 
        customNinja,
        accountEmail: currentAccount?.email || userProfile?.email || null,
        avatar: userProfile?.avatar || '🍥',
        frameId: userProfile?.frameId || 'frame_academy'
      });
    }
  };

  const copyWithFallback = (text, onSuccess, label) => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text)
        .then(onSuccess)
        .catch(() => fallbackExecCopy(text, onSuccess, label));
    } else {
      fallbackExecCopy(text, onSuccess, label);
    }
  };

  const fallbackExecCopy = (text, onSuccess, label) => {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      if (ok) {
        onSuccess();
        return;
      }
    } catch {}
    addMessage({
      id: Math.random().toString(),
      type: 'system',
      text: `📋 ${label}: ${text}`,
      time: getCurrentTime()
    });
  };

  // КОПИРОВАНИЕ ПРЯМОЙ ССЫЛКИ ДЛЯ ДРУГА
  const handleCopyInviteLink = () => {
    const baseHost = (BACKEND_URL && BACKEND_URL.startsWith('http') && !BACKEND_URL.includes('localhost') && !BACKEND_URL.includes('127.0.0.1'))
      ? BACKEND_URL
      : (typeof window !== 'undefined' && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1' && window.location.protocol.startsWith('http'))
        ? window.location.origin
        : BACKEND_URL || OFFICIAL_ONLINE_SERVER;
    const inviteUrl = `${baseHost.replace(/\/+$/, '')}/?room=${encodeURIComponent(roomId || 'KONOHA-777')}`;
    const copySuccess = () => {
      setCopiedLink(true);
      audioManager.playSfx('seal');
      setTimeout(() => setCopiedLink(false), 2500);
    };
    copyWithFallback(inviteUrl, copySuccess, 'Прямая ссылка на комнату');
  };

  // КОПИРОВАНИЕ ТОЛЬКО КОДА КОМНАТЫ
  const handleCopyCodeOnly = () => {
    const code = roomId || 'KONOHA-777';
    copyWithFallback(code, () => {
      setCopiedCodeOnly(true);
      audioManager.playSfx('seal');
      setTimeout(() => setCopiedCodeOnly(false), 2000);
    }, 'Код комнаты');
  };

  // ВХОД В КОМНАТУ ПО КОДУ
  const handleJoinByCode = (e) => {
    if (e) e.preventDefault();
    let raw = (joinCodeInput || '').trim();
    if (!raw) return;

    // Умное извлечение кода комнаты:
    // Поддерживает чистый код "RASENGAN-776", "KONOHA-777"
    // Поддерживает полные URL "http://localhost:4000/?room=RASENGAN-776", "https://naruto-rpg-zn0h.onrender.com/?room=RASENGAN-776"
    // Извлекает параметр ?room= независимо от регистра и протокола
    let extractedCode = raw;
    try {
      if (raw.includes('?')) {
        const query = raw.split('?')[1];
        const params = new URLSearchParams(query);
        const pRoom = params.get('room') || params.get('ROOM') || params.get('Room');
        if (pRoom) extractedCode = pRoom;
      } else if (raw.startsWith('http://') || raw.startsWith('https://')) {
        const urlObj = new URL(raw);
        const pRoom = urlObj.searchParams.get('room') || urlObj.searchParams.get('ROOM');
        if (pRoom) {
          extractedCode = pRoom;
        } else {
          const parts = urlObj.pathname.split('/').filter(Boolean);
          if (parts.length > 0) extractedCode = parts[parts.length - 1];
        }
      }
    } catch {}
    // Очистка от остаточных префиксов
    extractedCode = extractedCode.replace(/.*[?&]room=/i, '').replace(/^\/+|\/+$/g, '').trim().toUpperCase();
    if (!extractedCode) return;

    if (!socket || !isConnected) {
      audioManager.playSfx('click');
      setLobbyNotification({
        type: 'error',
        text: '⚠️ Подключение к онлайн-серверу... Если сервер пробуждается, подождите 10-15 сек и нажмите «Войти» снова или проверьте Настройки ⚙️.',
        time: Date.now()
      });
      setTimeout(() => setLobbyNotification(null), 7000);
      return;
    }

    setRoomId(extractedCode);
    setJoinCodeInput(extractedCode);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('room', extractedCode);
      window.history.pushState({}, '', url.toString());
    }
    socket.emit('join_battle', { 
      roomId: extractedCode, 
      playerName, 
      playerId, 
      team: myTeam, 
      customNinja,
      accountEmail: currentAccount?.email || userProfile?.email || null,
      avatar: userProfile?.avatar || '🍥',
      frameId: userProfile?.frameId || 'frame_academy'
    });
    audioManager.playSfx('click');
    setLobbyNotification({
      type: 'info',
      text: `⛩️ Переход в комнату «${extractedCode}»... Синхронизация с сервером.`,
      time: Date.now()
    });
    setTimeout(() => setLobbyNotification(null), 4000);
  };

  // ПЕРЕКЛЮЧЕНИЕ КОМАНДЫ (СИНИЕ / КРАСНЫЕ)
  const handleSwitchTeam = (targetTeam) => {
    const nextTeam = targetTeam || (myTeam === 'blue' ? 'red' : 'blue');
    setMyTeam(nextTeam);
    if (socket) {
      socket.emit('switch_team', { roomId, playerId, team: nextTeam });
    }
  };

  // ПЕРЕКЛЮЧЕНИЕ РЕЖИМА БОЯ (1v1 vs 2v2)
  const handleSetBattleMode = (mode) => {
    if (!isHost || roomStatus !== 'LOBBY') return;
    if (socket) {
      socket.emit('set_battle_mode', { roomId, mode });
    }
  };

  // Старт дуэли или командного боя 2на2
  const handleStartBattle = () => {
    if (socket) {
      socket.emit('update_player_name', { roomId, playerName, playerId });
      socket.emit('start_battle', { roomId, autoFillBots });
    }
  };

  // 🔊 Воспроизведение и трансляция боевого клича техники сопернику (PvP Sync)
  const handleCastJutsuVoice = (voiceData) => {
    if (!voiceData) return;
    // Локальное звучание
    audioManager.playJutsuVoice(voiceData);

    // Если включена трансляция боевого клича
    const myVoiceCastEnabled = localStorage.getItem('naruto_my_voice_cast_enabled') !== 'false';
    if (myVoiceCastEnabled && socket && roomId && roomStatus !== 'BATTLE') {
      socket.emit('cast_jutsu_voice_shout', {
        roomId,
        senderName: playerName || 'Шиноби',
        voiceData
      });
    }
  };

  // Отправка скрытого действия
  const handleSendAction = (e) => {
    e.preventDefault();
    if (!inputText.trim() || isActionLocked || aiThinkingStage.isThinking || corridorState === 'pairing' || !socket?.connected || roomStatus !== 'BATTLE') return;

    if (roundNumber === 1 && selectedJutsuIds.length !== 30 && !isArsenalLocked) {
      if(!isArsenalOpen)toggleTool('Арсенал');
      return;
    }
    const actionTextTrimmed = inputText.trim();

    // 🔊 Авто-распознавание легендарной техники в тексте хода и выкрик боевого клича
    const myVoiceCastEnabled = localStorage.getItem('naruto_my_voice_cast_enabled') !== 'false';
    if (myVoiceCastEnabled) {
      const detectedVoice = getVoiceForJutsu(null, actionTextTrimmed);
      if (detectedVoice) {
        audioManager.playJutsuVoice(detectedVoice);
      }
    }

    if (!isArsenalLocked && roundNumber === 1) handleConfirmArsenal();

    socket.emit('submit_hidden_action', {
      roomId,
      actionText: actionTextTrimmed
    });

  };

  // Синхронизация профиля и всех данных аккаунта с сервером при смене аккаунта или имени
  useEffect(() => {
    const identifier = currentAccount?.email || playerName || 'Кирилл';
    fetch(`${BACKEND_URL}/api/user/profile/${encodeURIComponent(identifier)}`)
      .then(res => res.json())
      .then(data => {
        if (data && data.level) {
          setUserProfile(data);
          try {
            localStorage.setItem('naruto_user_profile', JSON.stringify(data));
          } catch {}

          // Восстанавливаем сохраненный арсенал, кастомного шиноби и титулы с сервера
          if (Array.isArray(data.selectedJutsuIds) && data.selectedJutsuIds.length > 0) {
            setSelectedJutsuIds(prev => prev.length === 0 ? data.selectedJutsuIds : prev);
          }
          if (data.customNinja) {
            setCustomNinja(prev => prev ? prev : data.customNinja);
          }
          if (Array.isArray(data.unlockedTitles) && data.unlockedTitles.length > 0) {
            setUnlockedTitleIds(data.unlockedTitles);
          }
          if (data.activeTitleId) {
            setActiveTitleId(data.activeTitleId);
          }
        }
      })
      .catch(() => {});
  }, [currentAccount, playerName]);

  // Полное сохранение всех данных аккаунта в облако (почту)
  const handleSyncAccount = async (extraData = {}) => {
    const emailToUse = extraData.email || currentAccount?.email || userProfile?.email;
    if (!emailToUse) return null;

    const payload = {
      email: emailToUse,
      name: extraData.name || playerName || 'Шиноби',
      selectedJutsuIds,
      customNinja,
      activeTitleId,
      unlockedTitles: unlockedTitleIds,
      stats: userProfile?.stats,
      googleConnected: true,
      sessionToken: getAuthSessionToken(),
      ...extraData
    };

    try {
      const res = await fetch(`${BACKEND_URL}/api/user/profile`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (data?.profile) {
        setUserProfile(data.profile);
        try { localStorage.setItem('naruto_user_profile', JSON.stringify(data.profile)); } catch {}
      }
      return data?.profile;
    } catch (e) {
      console.warn('Sync failed (offline/local fallback):', e);
      return userProfile;
    }
  };

  // Привязка почты или вход по почте с защитой паролем
  const handleLinkEmail = async (email, mode = 'save') => {
    if (!email || !email.includes('@')) {
      return { success: false, error: 'Введите корректный адрес электронной почты' };
    }
    const cleanEmail = email.trim().toLowerCase();

    // Защита от входа без пароля: запрещаем загружать чужой или свой защищённый профиль без пароля!
    if (mode === 'load') {
      return { 
        success: false, 
        requirePassword: true, 
        error: 'Вход в существующий аккаунт требует ввода пароля. Пожалуйста, используйте форму «Войти в существующий аккаунт».' 
      };
    }

    try {
      // Сохранение и привязка текущих данных к этой почте
      const acc = {
        id: `acc_${cleanEmail}`,
        email: cleanEmail,
        name: playerName || 'Кирилл',
        avatar: '🍥'
      };
      setCurrentAccount(acc);
      try { localStorage.setItem('naruto_google_accounts', JSON.stringify([acc])); } catch {}

      const savedProf = await handleSyncAccount({
        email: cleanEmail,
        name: playerName || 'Кирилл',
        googleConnected: true
      });


      notificationManager.setAccount(cleanEmail);
      notificationManager.addSystemNotice({
        title: 'Почта привязана к аккаунту',
        body: `Аккаунт успешно сохранен под почтой ${cleanEmail}! Все победы, уровень, 30 техник арсенала и титулы надежно зафиксированы.`
      });

      return { success: true, profile: savedProf };
    } catch (err) {
      console.error('Error linking email:', err);
      return { success: false, error: err.message };
    }
  };

  const handleUnlinkEmail = () => {
    setCurrentAccount(null);
    try {
      localStorage.removeItem('naruto_google_accounts');
      localStorage.removeItem('naruto_auth_session');
      const updated = { ...userProfile, email: null, googleConnected: false };
      setUserProfile(updated);
      localStorage.setItem('naruto_user_profile', JSON.stringify(updated));
    } catch {}
  };

  // Регистрация защищенного аккаунта шиноби с паролем (с полной офлайн/локальной поддержкой)
  const handleRegisterAccount = async ({ email, password, confirmPassword, name }) => {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanName = (name || playerName || 'Шиноби').trim();

    try {
      const res = await fetch(`${BACKEND_URL}/api/user/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: cleanEmail,
          password,
          confirmPassword,
          name: cleanName,
          profileData: {
            ...userProfile,
            name: cleanName,
            selectedJutsuIds,
            customNinja,
            activeTitleId,
            unlockedTitles: unlockedTitleIds
          }
        })
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const data = await res.json();
      if (data.success && data.user) {
        const acc = {
          id: `acc_${data.user.email}`,
          email: data.user.email,
          name: data.user.name || cleanName,
          avatar: data.user.avatar || userProfile?.avatar || '🍥',
          frameId: data.user.frameId || userProfile?.frameId || 'frame_academy',
          isDeveloper: !!data.user.isDeveloper
        };
        setCurrentAccount(acc);
        try { localStorage.setItem('naruto_google_accounts', JSON.stringify([acc])); } catch {}
        if (data.sessionToken) {
          try {
            localStorage.setItem('naruto_auth_session', JSON.stringify({
              email: data.user.email,
              sessionToken: data.sessionToken
            }));
          } catch {}
        }
        if (data.profile) {
          setUserProfile(data.profile);
          try { localStorage.setItem('naruto_user_profile', JSON.stringify(data.profile)); } catch {}
        }
        if (data.themeSettings && typeof data.themeSettings === 'object') {
          applyTheme(data.themeSettings);
        }
        audioManager.playSfx('seal');
        notificationManager.setAccount(cleanEmail);
        notificationManager.addNotification({
          category: 'village',
          title: 'Защищённый аккаунт зарегистрирован',
          sender: 'Канцелярия Конохи',
          content: `Поздравляем, ${data.user.name}! Ваш аккаунт защищён личным паролем. Все победы, ранг и открытые рамки сохраняются на сервере.`
        });
        return { success: true, message: '✅ Аккаунт успешно зарегистрирован на сервере Конохи!' };
      }
      return { success: false, error: data.error || 'Ошибка при регистрации' };
    } catch (err) {
      console.warn('Backend server unreachable during registration, saving locally:', err);

      if (isDeveloperAccount(cleanEmail)) return {success:false,error:'Для входа создателя нужен сервер игры.'};
      // OFFLINE / STANDALONE ACC REGISTRATION
      const localAcc = {
        id: `acc_${cleanEmail}`,
        email: cleanEmail,
        name: cleanName,
        avatar: userProfile?.avatar || '🍥',
        frameId: userProfile?.frameId || 'frame_academy',
        isDeveloper: isDeveloperAccount(cleanEmail),
        isOffline: true,
        passwordHash: btoa(unescape(encodeURIComponent(password)))
      };

      try {
        const existing = JSON.parse(localStorage.getItem('naruto_local_accounts') || '[]');
        if (existing.some(a => a.email === cleanEmail)) return {success:false,error:'Локальный аккаунт уже существует.'};
        const filtered = existing.filter(a => a.email !== cleanEmail);
        filtered.push(localAcc);
        localStorage.setItem('naruto_local_accounts', JSON.stringify(filtered));
      } catch {}

      setCurrentAccount(localAcc);
      try { localStorage.setItem('naruto_google_accounts', JSON.stringify([localAcc])); } catch {}

      const updatedProfile = {
        ...(userProfile || {}),
        email: cleanEmail,
        name: cleanName,
        selectedJutsuIds,
        customNinja,
        activeTitleId,
        unlockedTitles: unlockedTitleIds
      };
      setUserProfile(updatedProfile);
      try { localStorage.setItem('naruto_user_profile', JSON.stringify(updatedProfile)); } catch {}
      try { localStorage.setItem('naruto_player_name', cleanName); } catch {}
      setPlayerName(cleanName);

      audioManager.playSfx('seal');
      notificationManager.setAccount(cleanEmail);
      notificationManager.addNotification({
        category: 'village',
        title: 'Локальный аккаунт зарегистрирован',
        sender: 'Канцелярия Конохи',
        content: `Шиноби ${cleanName}! Ваш аккаунт успешно создан и сохранён на этом компьютере. Все рамки, победы и арсенал зафиксированы!`
      });

      return { 
        success: true, 
        isOffline: true,
        message: '✅ Аккаунт успешно создан и защищён на этом компьютере! (Офлайн-режим: прогресс сохранён)'
      };
    }
  };

  // Вход в защищенный аккаунт по почте и паролю (с офлайн/локальной поддержкой)
  const handleLoginAccount = async ({ email, password }) => {
    const cleanEmail = String(email || '').trim().toLowerCase();

    try {
      const res = await fetch(`${BACKEND_URL}/api/user/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail, password })
      });

      if (!res.ok && res.status >= 500) {
        throw new Error(`HTTP ${res.status}`);
      }

      const data = await res.json();
      if (data.success && data.user) {
        const acc = {
          id: `acc_${data.user.email}`,
          email: data.user.email,
          name: data.user.name || playerName,
          avatar: data.user.avatar || '🍥',
          frameId: data.user.frameId || 'frame_academy',
          isDeveloper: !!data.user.isDeveloper
        };
        setCurrentAccount(acc);
        try { localStorage.setItem('naruto_google_accounts', JSON.stringify([acc])); } catch {}
        if (data.sessionToken) {
          try {
            localStorage.setItem('naruto_auth_session', JSON.stringify({
              email: data.user.email,
              sessionToken: data.sessionToken
            }));
          } catch {}
        }

        if (data.profile) {
          setUserProfile(data.profile);
          try { localStorage.setItem('naruto_user_profile', JSON.stringify(data.profile)); } catch {}
          if (data.profile.name) {
            setPlayerName(data.profile.name);
            try { localStorage.setItem('naruto_player_name', data.profile.name); } catch {}
          }
          if (Array.isArray(data.profile.selectedJutsuIds) && data.profile.selectedJutsuIds.length > 0) {
            setSelectedJutsuIds(data.profile.selectedJutsuIds);
            try { localStorage.setItem('naruto_selected_jutsu', JSON.stringify(data.profile.selectedJutsuIds)); } catch {}
          }
          if (data.profile.customNinja) {
            setCustomNinja(data.profile.customNinja);
            try { localStorage.setItem('naruto_custom_ninja', JSON.stringify(data.profile.customNinja)); } catch {}
          }
          if (Array.isArray(data.profile.unlockedTitles) && data.profile.unlockedTitles.length > 0) {
            setUnlockedTitleIds(data.profile.unlockedTitles);
            try { localStorage.setItem('naruto_unlocked_titles', JSON.stringify(data.profile.unlockedTitles)); } catch {}
          }
          if (data.profile.activeTitleId) {
            setActiveTitleId(data.profile.activeTitleId);
            try { localStorage.setItem('naruto_active_title_id', data.profile.activeTitleId); } catch {}
          }
        }
        if (data.themeSettings && typeof data.themeSettings === 'object') {
          applyTheme(data.themeSettings);
        }
        audioManager.playSfx('seal');
        notificationManager.setAccount(cleanEmail);
        notificationManager.addNotification({
          category: 'village',
          title: 'Вход в аккаунт Конохи',
          sender: 'Канцелярия Конохи',
          content: `С возвращением, ${data.user.name}! Все техники арсенала (${data.profile?.selectedJutsuIds?.length || 0}/30), победы и титулы успешно загружены.`
        });
        return { success: true, message: '✅ Успешный вход в защищённый аккаунт! Все данные загружены.' };
      }
      return { success: false, error: data.error || 'Неверный адрес почты или пароль' };
    } catch (err) {
      console.warn('Backend server unreachable during login, checking local accounts:', err);

      try {
        const localAccounts = JSON.parse(localStorage.getItem('naruto_local_accounts') || '[]');
        let found = localAccounts.find(a => a.email === cleanEmail);

        // Offline login requires a previously registered local account.
        if (found?.passwordHash && !isDeveloperAccount(cleanEmail)) {
          const expectedHash = btoa(unescape(encodeURIComponent(password)));
          if (found.passwordHash && found.passwordHash !== expectedHash) {
            return { success: false, error: 'Неверный пароль для этого локального аккаунта!' };
          }
          notificationManager.setAccount(cleanEmail);
          setCurrentAccount(found);
          try { localStorage.setItem('naruto_google_accounts', JSON.stringify([found])); } catch {}

          const savedProf = localStorage.getItem('naruto_user_profile');
          if (savedProf) {
            try {
              const parsed = JSON.parse(savedProf);
              if (parsed.email !== cleanEmail) throw Error('Другой аккаунт');
              setUserProfile(parsed);
              if (parsed.name) {
                setPlayerName(parsed.name);
                localStorage.setItem('naruto_player_name', parsed.name);
              }
            } catch {}
          }
          audioManager.playSfx('seal');
          return { 
            success: true, 
            isOffline: true,
            message: `✅ Вход выполнен успешно! Профиль «${found.name}» загружен из памяти устройства.`
          };
        }
      } catch (e) {}

      return { 
        success: false, 
        error: 'Сервер недоступен, а локальный аккаунт с этой почтой не найден. Переключитесь на «2. Создать новый аккаунт», чтобы сохранить прогресс!' 
      };
    }
  };

  // Смена и уникальное закрепление никнейма за игроком
  const handleChangePlayerName = async (newName) => {
    try {
      const email = currentAccount?.email || userProfile?.email;
      const res = await fetch(`${BACKEND_URL}/api/user/change-name`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, newName, sessionToken: getAuthSessionToken() })
      });
      const data = await res.json();
      if (data.error) {
        return { success: false, error: data.error };
      }
      if (data.success) {
        setPlayerName(data.name);
        try { localStorage.setItem('naruto_player_name', data.name); } catch {}
        if (data.profile) {
          setUserProfile(data.profile);
          try { localStorage.setItem('naruto_user_profile', JSON.stringify(data.profile)); } catch {}
        }
        if (currentAccount) {
          const updatedAcc = { ...currentAccount, name: data.name };
          setCurrentAccount(updatedAcc);
          try { localStorage.setItem('naruto_google_accounts', JSON.stringify([updatedAcc])); } catch {}
        }
        if (socket && isConnected) {
          socket.emit('update_player_name', {
            roomId,
            playerId,
            newName: data.name
          });
        }
        audioManager.playSfx('seal');
        notificationManager.addNotification({
          category: 'village',
          title: 'Никнейм закреплён',
          sender: 'Канцелярия Конохи',
          content: `Ваш никнейм успешно изменён на «${data.name}» и персонально закреплён за вами в Зале Славы Конохи!`
        });
        return { success: true, name: data.name };
      }
      return { success: false, error: 'Неизвестная ошибка смены никнейма' };
    } catch (err) {
      console.error('Change player name error:', err);
      return { success: false, error: err.message };
    }
  };

  const handleSelectAccount = (account) => {
    const sessionRaw = localStorage.getItem('naruto_auth_session');
    if (sessionRaw) {
      try {
        const { email } = JSON.parse(sessionRaw);
        if (email === account?.email) {
          setCurrentAccount(account);
          return;
        }
      } catch {}
    }
    handleOpenAccountModal('login');
  };

  return (
    <div 
      data-combat={inCombat || undefined} data-tool={inCombat && tool || undefined}
      className="relative flex h-screen w-screen overflow-hidden select-none bg-cover bg-center font-sans"
      style={{ backgroundImage: 'var(--app-bg-image)' }}
    >
      {/* Затемняющий слой для контраста (настраивается в настройках) */}
      <div 
        className="absolute inset-0 bg-black pointer-events-none transition-opacity duration-300"
        style={{ opacity: 'var(--bg-overlay-opacity, 0.55)' }}
      />

      {/* Верхнее меню слева: вертикальные иконки сверху вниз */}
      {showLook&&<Appearance close={()=>setShowLook(false)} save={look=>socket?.emit('fighter_look',{roomId,look})}/>}
      <TopMenu onAppearance={()=>setShowLook(true)} battle={inCombat} activeTool={tool}
        onOpenRules={()=>toggleTool('Правила')}
        onOpenJutsu={()=>toggleTool('Книга техник')}
        onOpenArsenal={()=>toggleTool('Арсенал')}
        onOpenCreator={() => setIsCreatorOpen(true)}
        onToggleProfile={()=>{if(inCombat && tool)toggleTool(tool);setIsProfileOpen(prev => !prev);}}
        onOpenChronicle={() => setIsChronicleOpen(true)}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenRanks={() => setIsRanksOpen(true)}
        onOpenMail={() => setIsMailOpen(true)}
        onOpenTitles={() => setIsTitlesOpen(true)}
        onOpenFriends={()=>{setFriendsTab('friends');setIsFriendsOpen(true);}}
        onOpenClan={() => setIsClanOpen(true)}
        onOpenPersonalProfile={() => setIsPersonalProfileOpen(true)}
        onOpenCustomization={() => setIsCustomizationOpen(true)}
        onOpenDeveloperBroadcast={() => setIsDevBroadcastOpen(true)}
        onOpenDeveloperCorridor={() => setIsDeveloperCorridorOpen(true)}
        isCorridorActive={isCorridorActive}
        playerName={playerName}
        onOpenAccountModal={handleOpenAccountModal}
        currentAccount={currentAccount}
        activeTitle={TITLES_DATA.find(t => t.id === activeTitleId)?.name || userProfile?.activeTitle || null}
        unreadMailCount={unreadMailCount}
        hasUpdateBadge={hasUpdateBadge}
        userProfile={userProfile}
        onToggleFullscreen={handleToggleFullscreen}
        isFullscreen={isFullscreen}
        hasProfile={!!profile}
        hasMessages={messages.length > 0}
        arsenalCount={selectedJutsuIds.length}
        isProfileOpen={isProfileOpen}
        isArsenalOpen={isArsenalOpen}
      />

      {/* БОКОВОЙ АРСЕНАЛ (если открыт и в режиме боковой панели DRAWER - не перекрывает чат и поле ввода) */}
      {isArsenalOpen && (inCombat || arsenalViewMode === 'DRAWER') && (
        <MyArsenalModal
          isOpen={true}
          viewMode="DRAWER"
          gameVersion={gameVersion}
          onToggleViewMode={handleToggleArsenalMode}
          onClose={() => setIsArsenalOpen(false)}
          selectedJutsuIds={selectedJutsuIds}
          allJutsu={catalog} filterCache={libraryFilters}
          onRemoveJutsu={(id) => toggleSelectJutsu(id)}
          onClearArsenal={clearArsenal}
          onOpenJutsuBook={() => {
            setIsArsenalOpen(false);
            setIsJutsuOpen(true);
          }}
          onSelectActionToInput={handleSelectActionToInput}
          clanAutoJutsu={profile?.autoJutsu || []}
          isArsenalLocked={effectiveArsenalLocked}
          canUnlock={canUnlockArsenal}
          onConfirmArsenal={handleConfirmArsenal}
          onUnlockArsenal={handleUnlockArsenal}
          roomStatus={roomStatus}
          onCastVoice={handleCastJutsuVoice}
        />
      )}

      {/* ЦЕНТРАЛЬНАЯ ЗОНА: Главный экран, Арена и Battle Log (автоматически сжимается без наложения) */}
      <main className="arena-main relative z-10 flex flex-col flex-1 min-w-0">
        <header className="arena-header glass-panel">
          <div className="arena-status">
            <span className="signal" data-connected={isConnected} role="status"
              aria-label={isConnected ? 'Сервер подключён' : 'Подключение к серверу'}
              title={isConnected ? 'Сервер подключён' : 'Подключение к серверу'} />
            <h1>{roomStatus === 'LOBBY' ? 'Арена Конохи' : roomStatus === 'FINISHED' ? 'Итоги боя' : battleMode === '2v2' ? 'Бой 2 на 2' : 'Дуэль'}</h1>
            {roomStatus === 'BATTLE' && (
              <>
                <span>Раунд {roundNumber}</span>
                {battleMode === '2v2' && <span className={myTeam === 'blue' ? 'text-blue-300' : 'text-red-300'}>{myTeam === 'blue' ? 'Синие' : 'Красные'}</span>}
                {activeBotInfo && <span className="truncate">{activeBotInfo.avatar} {activeBotInfo.name}</span>}
              </>
            )}
            {isCorridorActive && (
              <button type="button" onClick={() => setIsDeveloperCorridorOpen(true)} className="arena-corridor"
                title={corridorHost ? 'Коридор подключён · ' + corridorHost : 'Коридор подключён'}>
                <Crown size={14}/> Коридор
              </button>
            )}
          </div>
          <div className="arena-controls">
            <label className="arena-version">
              <select aria-label="Версия правил" disabled={!isHost || roomStatus !== 'LOBBY'} value={gameVersion} onChange={e => changeVersion(e.target.value)}>
                <option value="0.3.2">0.3.2 Базовая</option>
                <option value="0.3.3">0.3.3 Тактическая</option>
              </select>
              <ChevronDown size={14}/>
            </label>
            <button type="button" className="arena-volume" onClick={toggleAudio}
              title={audioState.isPlaying && !audioState.isMuted ? 'Выключить музыку' : 'Включить музыку'}>
              {audioState.isPlaying && !audioState.isMuted ? <Volume2 size={16}/> : <VolumeX size={16}/>}
            </button>
            <span className="arena-count"><Users size={14}/>{playerCount}/{maxPlayers}</span>
            <button type="button" onClick={handleCopyInviteLink} title="Скопировать ссылку на комнату" className="arena-copy">
              <span className="truncate">{roomId || 'Комната'}</span> {copiedLink ? <Check size={14}/> : <Copy size={14}/>}
            </button>
            {roomStatus !== 'LOBBY' && (
              <button type="button" onClick={handleReturnToLobby} title="Завершить дуэль и выйти в лобби" className="arena-exit">В лобби</button>
            )}
          </div>
        </header>

        {roomStatus === 'LOBBY' ? (
          <div className="arena-lobby dojo glass-panel flex-1 min-h-0 overflow-y-auto">
            <section className="arena-hero" data-scenery="moon" aria-label="Ваш шиноби">
              <div className="arena-identity">
                <button type="button" onClick={() => setIsCustomizationOpen(true)}
                  className="hero-avatar relative cursor-pointer group shrink-0 flex items-center justify-center"
                  title="Изменить аватар и рамку" aria-label="Изменить аватар и рамку">
                    {/* Мягкий рассеянный фоновый свет под подиумом */}
                    <div className="absolute -inset-5 rounded-full bg-amber-500/20 blur-xl pointer-events-none group-hover:bg-amber-500/35 transition duration-500" />
                    
                    {(() => {
                      const userFrame = getPlayerFrameById(userProfile?.frameId, userProfile);
                      const av = userProfile?.avatar || '🍥';
                      const isImg = (av.startsWith('data:') || av.startsWith('http://') || av.startsWith('https://'));
                      const avContent = isImg ? (
                        <img src={av} alt="Avatar" className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-4xl drop-shadow-md">{av}</span>
                      );
                      if (userFrame && typeof userFrame.renderFrame === 'function') {
                        return (
                          <Frame3D
                            frame={userFrame}
                            avatarContent={avContent}
                            sizeClass="w-16 h-16 sm:w-18 sm:h-18"
                            interactive={true}
                            idleFloat={true}
                            maxTilt={16}
                          />
                        );
                      }
                      return (
                        <div 
                          className={`w-14 h-14 rounded-2xl flex items-center justify-center relative overflow-hidden transition-all duration-300 group-hover:scale-105 border ${userFrame.borderClass} ${userFrame.glowClass}`}
                          style={userFrame.style || {}}
                        >
                          {avContent}
                          {userFrame.badge && (
                            <span className="absolute bottom-0 right-0 text-[10px] leading-none bg-black/85 px-1 py-0.5 rounded-tl border-t border-l border-white/20">
                              {userFrame.badge}
                            </span>
                          )}
                        </div>
                      );
                    })()}

                </button>
                <div className="min-w-0">
                  <button type="button" className="hero-rank" onClick={() => setIsRanksOpen(true)} title="Посмотреть ранги">
                    <RankInsignia level={userProfile?.level || 1} mini/>
                    {isDeveloperAccount(currentAccount?.email || userProfile?.email) && <Crown size={15} aria-label="Создатель"/>}
                    <span>{rankCaption(userProfile) || 'Студент Академии'}</span> · Ур. {userProfile?.level || 1}
                  </button>
                  <label className="hero-name" title="Изменить имя бойца">
                    <input type="text" value={playerName} aria-label="Имя бойца"
                      onChange={e => handleNameChange(e.target.value)} onBlur={() => commitPlayerName()}
                      onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); } }}
                      placeholder="Введите имя"/>
                    <Pencil size={15}/>
                  </label>
                  <p className="hero-meta">
                    {[customNinja?.clan || profile?.clan, customNinja?.elements?.join(' + '), customNinja?.archetype, 'Побед ' + (userProfile?.battlesWon || 0)].filter(Boolean).join(' · ')}
                  </p>
                  <div className="hero-progress">
                    <progress aria-label="Прогресс уровня" max="100" value={userProfile?.progressPercent || 0}/>
                    <span>{userProfile?.currentXpInLevel || 0} / {userProfile?.xpRequiredForNextLevel || 400} XP</span>
                  </div>
                </div>
              </div>
              <div className="hero-actions">
                {equippedTitle && <button type="button" className="hero-title-medal" onClick={() => setIsTitlesOpen(true)}>
                  <TitleMedal title={equippedTitle}/>{equippedTitle.name}
                </button>}
                <button type="button" onClick={() => setIsPersonalProfileOpen(true)}><Trophy size={15}/>Профиль</button>
                <button type="button" onClick={() => setIsCreatorOpen(true)}><UserPlus size={15}/>Досье</button>
                <button type="button" onClick={() => setIsArsenalOpen(true)}><Swords size={15}/>Арсенал {selectedJutsuIds.length}/30</button>
              </div>
            </section>
            <div className="arena-modes" role="group" aria-label="Режим игры">
              <button type="button" aria-pressed={activeLobbyTab === 'pvp'}
                onClick={() => { setActiveLobbyTab('pvp'); audioManager.playSfx('click'); }}>
                <ModeCrest/>
                <span>Против игрока<small>Дуэль или бой команд</small></span>
                <CheckCircle2 size={18}/>
              </button>
              <button type="button" aria-pressed={activeLobbyTab === 'bot'}
                onClick={() => { setActiveLobbyTab('bot'); audioManager.playSfx('click'); }}>
                <ModeCrest training/>
                <span>Против ИИ<small>Одиночная тренировка</small></span>
                <CheckCircle2 size={18}/>
              </button>
            </div>

            {/* 3. КОНТЕНТ ВКЛАДКИ PVP: С ДРУГОМ (С КОМНАТАМИ И РЕЖИМОМ 2НА2) */}
            {activeLobbyTab === 'pvp' && (
              <div className="dojo-pvp">
                <section className="room-panel" aria-label="Комната">
                  <div className="dojo-heading">
                    <h2>Ваша комната</h2>
                    {isConnected ? <span className="dojo-live">{playerCount} из {maxPlayers} в сети</span> :
                      <button type="button" onClick={() => setIsSettingsOpen(true)}>Сменить сервер</button>}
                  </div>
                  <button type="button" className="dojo-code" onClick={handleCopyCodeOnly} title="Скопировать код комнаты">
                    <strong>{roomId}</strong>
                    {copiedCodeOnly ? <><Check size={16}/>Скопировано</> : <><Copy size={16}/>Копировать</>}
                  </button>
                  <div className="arena-invites">
                    <button type="button" onClick={handleCopyInviteLink} title="Скопировать ссылку на комнату">
                      {copiedLink ? <Check size={16}/> : <Share2 size={16}/>}
                      {copiedLink ? 'Скопировано' : 'Ссылка для друга'}
                    </button>
                    <button type="button" onClick={() => handleCreateRoom()} title="Создать комнату с новым кодом">
                      <Plus size={16}/>Новая комната
                    </button>
                  </div>
                  {lobbyNotification && <div role="status" className="dojo-note" data-kind={lobbyNotification.type}>
                    {lobbyNotification.text}
                    <button type="button" aria-label="Закрыть уведомление" onClick={() => setLobbyNotification(null)}><X size={16}/></button>
                  </div>}
                  <form onSubmit={handleJoinByCode}>
                    <label htmlFor="dojo-room">Войти в другую комнату</label>
                    <div>
                      <input id="dojo-room" type="text" value={joinCodeInput} onChange={e => setJoinCodeInput(e.target.value)}
                        placeholder="Код или ссылка" aria-label="Код или ссылка на комнату"/>
                      <button type="submit" disabled={!joinCodeInput.trim()}>Войти</button>
                    </div>
                    <small>Для входа по коду выберите тот же сервер, что и друг.</small>
                  </form>
                </section>

                <section className="dojo-options" aria-label="Настройки боя">
                  <div className="dojo-heading"><h2>Формат боя</h2>{!isHost && <span>Выбирает хост</span>}</div>
                  <div className="dojo-pair">
                    <button type="button" disabled={!isHost} aria-pressed={battleMode === '1v1'} onClick={() => handleSetBattleMode('1v1')}>
                      <Swords/>Дуэль <b>1 × 1</b>
                    </button>
                    <button type="button" disabled={!isHost} aria-pressed={battleMode === '2v2'} onClick={() => handleSetBattleMode('2v2')}>
                      <Users2/>Команды <b>2 × 2</b>
                    </button>
                  </div>
                  <p>{battleMode === '1v1' ? 'Оба хода скрыты до конца раунда. Мастер оценивает их одновременно.' : 'Четыре бойца. Свободные места можно заполнить союзниками и соперниками под управлением ИИ.'}</p>
                  <h2>Правила</h2>
                  <div className="dojo-pair">
                    <button type="button" disabled={!isHost} aria-pressed={gameVersion === '0.3.2'} onClick={() => changeVersion('0.3.2')}>
                      <Zap/>Базовые <b>0.3.2</b>
                    </button>
                    <button type="button" disabled={!isHost} aria-pressed={gameVersion === '0.3.3'} onClick={() => changeVersion('0.3.3')}>
                      <Compass/>Тактические <b>0.3.3</b>
                    </button>
                  </div>
                  <p>{gameVersion === '0.3.2' ? 'Мастер учитывает взаимодействие техник и расход чакры без точного расчёта расстояний.' : 'На исход влияют дистанция, скорость и траектория полёта техник.'}</p>
                </section>

                {/* 3.3-A. ВИТРИНА ПРОТИВОСТОЯНИЯ 1 НА 1 (PVP 1v1 MATCH ARENA) */}
                {battleMode === '1v1' && (
                  <div className="dojo-lineup space-y-3">
                    <div className="flex items-center justify-between border-b border-white/10 pb-3">
                      <span className="text-xs font-bold text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
                        <Swords className="w-4 h-4 text-amber-400" /> Участники дуэли
                      </span>
                      <span className={`text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full border ${
                        playersList.length >= 2 
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50 animate-pulse' 
                          : 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                      }`}>
                        {playersList.length >= 2 ? 'Оба бойца в комнате' : 'Ожидаем соперника'}
                      </span>
                    </div>

                    {(() => {
                      const bluePlayer = playersList.find(p => p.team === 'blue') || (myTeam === 'blue' ? { id: playerId, name: playerName, team: 'blue', isHost: true, avatar: userProfile?.avatar || '🍥', frameId: userProfile?.frameId } : null);
                      const redPlayer = playersList.find(p => p.team === 'red') || (myTeam === 'red' ? { id: playerId, name: playerName, team: 'red', isHost: false, avatar: userProfile?.avatar || '🥷', frameId: userProfile?.frameId } : null);

                      const renderSlotAvatar = (player, defaultEmoji, defaultBorder) => {
                        const isMe = player?.id === playerId;
                        const av = (isMe ? (userProfile?.avatar || player?.avatar) : player?.avatar) || defaultEmoji;
                        const isImg = typeof av === 'string' && (av.startsWith('data:') || av.startsWith('http://') || av.startsWith('https://') || av.startsWith('/'));
                        const avContent = isImg ? (
                          <img src={av} alt={player?.name || 'Avatar'} className="w-full h-full object-cover rounded-xl" />
                        ) : (
                          <span className="text-xl sm:text-2xl drop-shadow-md select-none">{av}</span>
                        );
                        const frameId = (isMe ? (userProfile?.frameId || player?.frameId) : player?.frameId) || 'frame_academy';
                        const playerFrame = getPlayerFrameById(frameId, isMe ? userProfile : player);

                        return (
                          <div 
                            onClick={isMe ? () => setIsCustomizationOpen(true) : undefined}
                            className={`relative shrink-0 flex items-center justify-center mx-6 my-3 ${isMe ? 'cursor-pointer group' : ''}`}
                            title={isMe ? 'Нажмите, чтобы настроить аватарку и 3D-рамку' : (playerFrame?.name || 'Шиноби')}
                          >
                            {playerFrame && typeof playerFrame.renderFrame === 'function' ? (
                              <Frame3D
                                frame={playerFrame}
                                avatarContent={avContent}
                                sizeClass="w-12 h-12 sm:w-14 sm:h-14"
                                interactive={true}
                                idleFloat={false}
                                maxTilt={12}
                              />
                            ) : (
                              <div className={`w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-black/70 border ${defaultBorder} flex items-center justify-center shrink-0 shadow-inner overflow-hidden relative`}>
                                {avContent}
                              </div>
                            )}
                          </div>
                        );
                      };

                      return (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
                          {/* Слот Синих (Игрок 1 / Хост) */}
                          <div className="p-3.5 rounded-2xl bg-gradient-to-r from-blue-950/40 to-zinc-900/60 border border-blue-500/40 flex items-center gap-3.5 shadow-md">
                            {renderSlotAvatar(bluePlayer, '🍥', 'border-blue-400/40')}
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <span className="text-xs sm:text-sm font-black text-blue-200 truncate">
                                  {bluePlayer?.name || 'Игрок 1 (Синий)'}
                                </span>
                                <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-blue-500/30 text-blue-300 font-mono">
                                  {bluePlayer?.id === playerId ? 'ВЫ' : 'ХОСТ'}
                                </span>
                              </div>
                              <span className="text-[10px] text-zinc-400 font-mono block mt-0.5">
                                Синие · Готов к дуэли
                              </span>
                            </div>
                            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-sm shadow-emerald-400 shrink-0" title="В сети" />
                          </div>

                          {/* Слот Красных (Игрок 2 / Соперник) */}
                          {redPlayer ? (
                            <div className="p-3.5 rounded-2xl bg-gradient-to-r from-red-950/40 to-zinc-900/60 border border-red-500/40 flex items-center gap-3.5 shadow-md animate-fadeIn">
                              {renderSlotAvatar(redPlayer, '🥷', 'border-red-400/40')}
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2">
                                  <span className="text-xs sm:text-sm font-black text-red-200 truncate">
                                    {redPlayer.name}
                                  </span>
                                  <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-red-500/30 text-red-300 font-mono">
                                    {redPlayer.id === playerId ? 'ВЫ' : 'СОПЕРНИК'}
                                  </span>
                                </div>
                                <span className="text-[10px] text-emerald-400 font-mono block mt-0.5 font-bold">
                                  Красные · Готов к дуэли
                                </span>
                              </div>
                              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-sm shadow-emerald-400 animate-pulse shrink-0" title="В сети" />
                            </div>
                          ) : (
                            <div className="p-3.5 rounded-2xl bg-zinc-900/40 border border-dashed border-amber-500/40 flex items-center gap-3">
                              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-xl shrink-0 text-amber-400 animate-pulse mx-2.5 my-1">
                                <UserPlus/>
                              </div>
                              <div className="min-w-0 flex-1">
                                <span className="text-xs font-bold text-amber-300 block">
                                  Пригласите друга
                                </span>
                                <p className="text-[10px] text-zinc-400 line-clamp-1">
                                  Код комнаты <strong className="text-amber-200 font-mono">{roomId}</strong>
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={handleCopyCodeOnly}
                                className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 font-mono text-[10px] font-bold transition border border-amber-500/40 cursor-pointer shrink-0"
                              >
                                {copiedCodeOnly ? 'Скопирован!' : 'Код комнаты'}
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                )}

                {/* 3.3. КОМАНДНАЯ СЕТКА (В РЕЖИМЕ 2v2) */}
                {battleMode === '2v2' && (
                  <div className="dojo-lineup space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-zinc-200 uppercase tracking-wider flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-cyan-400" /> Состав команд
                      </span>
                      <span className="text-[11px] text-zinc-400 font-mono">
                        Ваша команда: <b className={myTeam === 'blue' ? 'text-blue-400' : 'text-red-400'}>
                          {myTeam === 'blue' ? '🔵 Синие' : '🔴 Красные'}
                        </b>
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                      {/* КОМАНДА СИНИХ */}
                      <div className="bg-blue-950/30 border border-blue-500/40 rounded-xl p-3 space-y-2.5">
                        <div className="flex items-center justify-between border-b border-blue-500/20 pb-2">
                          <span className="font-bold text-xs text-blue-300 flex items-center gap-1.5">
                            🔵 Команда Синих (Лист)
                          </span>
                          {myTeam === 'blue' ? (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-500 text-black">
                              ВЫ ЗДЕСЬ
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleSwitchTeam('blue')}
                              className="px-2.5 py-0.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-[10px] font-bold transition cursor-pointer"
                            >
                              Вступить ➜
                            </button>
                          )}
                        </div>

                        {/* Слоты Синих */}
                        <div className="space-y-1.5 text-xs">
                          {(() => {
                            const bluePlayers = playersList.filter(p => p.team === 'blue');
                            // Если список пуст, но я синий, показываем себя
                            const displayed = bluePlayers.length > 0 ? bluePlayers : (myTeam === 'blue' ? [{ id: playerId, name: playerName, isHost: true, avatar: userProfile?.avatar || '🍥', frameId: userProfile?.frameId }] : []);

                            const renderMiniSlotAvatar = (p, defaultEmoji = '🥋') => {
                              const isMe = p?.id === playerId;
                              const av = (isMe ? (userProfile?.avatar || p?.avatar) : p?.avatar) || defaultEmoji;
                              const isImg = typeof av === 'string' && (av.startsWith('data:') || av.startsWith('http://') || av.startsWith('https://') || av.startsWith('/'));
                              if (isImg) {
                                return (
                                  <span className="w-5 h-5 rounded-md overflow-hidden shrink-0 border border-blue-400/40 inline-flex items-center justify-center">
                                    <img src={av} alt="Avatar" className="w-full h-full object-cover" />
                                  </span>
                                );
                              }
                              return <span className="select-none">{av}</span>;
                            };

                            return (
                              <>
                                <div className="bg-black/40 border border-blue-500/20 rounded-lg p-2 flex items-center justify-between">
                                  <span className="text-zinc-200 font-medium flex items-center gap-1.5 min-w-0">
                                    {renderMiniSlotAvatar(displayed[0], '🥋')}
                                    <span className="truncate">{displayed[0]?.name || (myTeam === 'blue' ? playerName : 'Слот 1 (Ожидание шиноби)')}</span>
                                    {(displayed[0]?.id === playerId || (myTeam === 'blue' && !displayed[0])) && (
                                      <span className="text-[9px] bg-blue-500/30 text-blue-300 px-1.5 py-0.2 rounded font-bold shrink-0">ВЫ</span>
                                    )}
                                  </span>
                                  <span className="text-[10px] font-mono text-zinc-400 shrink-0">Слот #1</span>
                                </div>

                                <div className="bg-black/40 border border-blue-500/20 rounded-lg p-2 flex items-center justify-between">
                                  <span className="text-zinc-300 font-medium flex items-center gap-1.5 min-w-0">
                                    {renderMiniSlotAvatar(displayed[1], '🥋')}
                                    <span className="truncate">
                                      {displayed[1]?.name || (autoFillBots ? '🤖 Союзник ИИ-Бот (или друг)' : 'Свободный слот союзника')}
                                    </span>
                                    {displayed[1]?.id === playerId && (
                                      <span className="text-[9px] bg-blue-500/30 text-blue-300 px-1.5 py-0.2 rounded font-bold shrink-0">ВЫ</span>
                                    )}
                                  </span>
                                  <span className="text-[10px] font-mono text-zinc-400 shrink-0">Слот #2</span>
                                </div>
                              </>
                            );
                          })()}
                        </div>
                      </div>

                      {/* КОМАНДА КРАСНЫХ */}
                      <div className="bg-red-950/30 border border-red-500/40 rounded-xl p-3 space-y-2.5">
                        <div className="flex items-center justify-between border-b border-red-500/20 pb-2">
                          <span className="font-bold text-xs text-red-300 flex items-center gap-1.5">
                            🔴 Команда Красных (Соперники)
                          </span>
                          {myTeam === 'red' ? (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-500 text-black">
                              ВЫ ЗДЕСЬ
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleSwitchTeam('red')}
                              className="px-2.5 py-0.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-[10px] font-bold transition cursor-pointer"
                            >
                              Вступить ➜
                            </button>
                          )}
                        </div>

                        {/* Слоты Красных */}
                        <div className="space-y-1.5 text-xs">
                          {(() => {
                            const redPlayers = playersList.filter(p => p.team === 'red');
                            const displayed = redPlayers.length > 0 ? redPlayers : (myTeam === 'red' ? [{ id: playerId, name: playerName, isHost: true, avatar: userProfile?.avatar || '🥷', frameId: userProfile?.frameId }] : []);

                            const renderMiniSlotAvatar = (p, defaultEmoji = '🥷') => {
                              const isMe = p?.id === playerId;
                              const av = (isMe ? (userProfile?.avatar || p?.avatar) : p?.avatar) || defaultEmoji;
                              const isImg = typeof av === 'string' && (av.startsWith('data:') || av.startsWith('http://') || av.startsWith('https://') || av.startsWith('/'));
                              if (isImg) {
                                return (
                                  <span className="w-5 h-5 rounded-md overflow-hidden shrink-0 border border-red-400/40 inline-flex items-center justify-center">
                                    <img src={av} alt="Avatar" className="w-full h-full object-cover" />
                                  </span>
                                );
                              }
                              return <span className="select-none">{av}</span>;
                            };

                            return (
                              <>
                                <div className="bg-black/40 border border-red-500/20 rounded-lg p-2 flex items-center justify-between">
                                  <span className="text-zinc-200 font-medium flex items-center gap-1.5 min-w-0">
                                    {renderMiniSlotAvatar(displayed[0], '🥷')}
                                    <span className="truncate">
                                      {displayed[0]?.name || (myTeam === 'red' ? playerName : (autoFillBots ? '🤖 Враг ИИ-Бот (или друг)' : 'Слот соперника #1'))}
                                    </span>
                                    {(displayed[0]?.id === playerId || (myTeam === 'red' && !displayed[0])) && (
                                      <span className="text-[9px] bg-red-500/30 text-red-300 px-1.5 py-0.2 rounded font-bold shrink-0">ВЫ</span>
                                    )}
                                  </span>
                                  <span className="text-[10px] font-mono text-zinc-400 shrink-0">Слот #3</span>
                                </div>

                                <div className="bg-black/40 border border-red-500/20 rounded-lg p-2 flex items-center justify-between">
                                  <span className="text-zinc-300 font-medium flex items-center gap-1.5 min-w-0">
                                    {renderMiniSlotAvatar(displayed[1], '🥷')}
                                    <span className="truncate">
                                      {displayed[1]?.name || (autoFillBots ? '🤖 Враг ИИ-Бот (или друг)' : 'Слот соперника #2')}
                                    </span>
                                    {displayed[1]?.id === playerId && (
                                      <span className="text-[9px] bg-red-500/30 text-red-300 px-1.5 py-0.2 rounded font-bold shrink-0">ВЫ</span>
                                    )}
                                  </span>
                                  <span className="text-[10px] font-mono text-zinc-400 shrink-0">Слот #4</span>
                                </div>
                              </>
                            );
                          })()}
                        </div>
                      </div>
                    </div>

                    {/* Галочка дополнения ботами для Кооператива */}
                    <div className="pt-2 border-t border-white/10 flex items-center justify-between">
                      <label className="flex items-center gap-2 cursor-pointer text-xs text-zinc-300">
                        <input
                          type="checkbox"
                          checked={autoFillBots}
                          onChange={(e) => setAutoFillBots(e.target.checked)}
                          className="w-4 h-4 rounded text-amber-500 bg-zinc-900 border-white/20 focus:ring-amber-500 cursor-pointer"
                        />
                        <span className="font-semibold text-zinc-200">
                          Заполнить свободные места бойцами ИИ
                        </span>
                      </label>
                      <span className="text-[10px] text-amber-400 font-mono hidden sm:inline">
                        (Саске, Итачи, Какаши, Минато)
                      </span>
                    </div>
                  </div>
                )}

                <button type="button" className="dojo-launch"
                  disabled={!isHost || !isConnected || corridorState === 'pairing'}
                  onClick={handleStartBattle}>
                  <Play size={17} fill="currentColor"/>
                  {!isConnected ? 'Подключение к серверу…' : !isHost ? 'Бой начнёт хост комнаты' : corridorState === 'pairing' ?
                    'Ждём подтверждения Antigravity' : battleMode === '2v2' ? 'Начать командный бой' : 'Начать дуэль'}
                </button>
              </div>
            )}

            {activeLobbyTab === 'bot' && (
              <div className="training-panel">
                <div className="dojo-heading">
                  <h2>Выберите соперника</h2>
                  <span>{isCorridorActive ? 'Antigravity' : 'ИИ делает ход втайне'}</span>
                </div>
                <div className="dojo-roster" role="group" aria-label="Выбор соперника">
                  {CANONICAL_BOTS.map(bot => (
                    <button key={bot.id} type="button" aria-pressed={selectedBotId === bot.id}
                      onClick={() => { setSelectedBotId(bot.id); audioManager.playSfx('click'); }}>
                      <TrainingCrest id={bot.id}/>
                      <strong>{bot.name}</strong>
                      <small>{bot.badge}</small>
                      {selectedBotId === bot.id && <CheckCircle2 size={16}/>}
                    </button>
                  ))}
                </div>
                <div className="dojo-opponent" aria-live="polite">
                  <TrainingCrest id={chosenOpponent.id}/>
                  <div>
                    <small>{chosenOpponent.title}</small>
                    <h3>{chosenOpponent.name}</h3>
                    <p>{chosenOpponent.desc}</p>
                  </div>
                </div>
                {(!isHost || playerCount > 1) && (
                  <div className="dojo-private">
                    Для тренировки нужна отдельная комната.
                    <button type="button" onClick={() => handleCreateRoom()}><Plus size={16}/>Создать комнату</button>
                  </div>
                )}
                <button type="button" className="dojo-launch" onClick={() => handleStartBotBattle(selectedBotId)}
                  disabled={!isHost || !isConnected || corridorState === 'pairing' || playerCount > 1}>
                  <Swords size={20}/>{!isConnected ? 'Подключение к серверу…' : corridorState === 'pairing' ? 'Ждём подтверждения Antigravity' : 'Начать тренировку'}
                </button>
              </div>
            )}

            <div className="dojo-audio">
              <Music size={17}/>
              <span>{AUDIO_TRACKS.find(t => t.id === audioState.currentTrackId)?.name || 'Саундтрек'}</span>
              <button type="button" onClick={toggleAudio}>
                {audioState.isPlaying && !audioState.isMuted ? <><Volume2 size={16}/>Пауза</> : <><VolumeX size={16}/>Включить</>}
              </button>
              <button type="button" onClick={() => setIsSettingsOpen(true)}>Выбрать трек</button>
            </div>
          </div>
        ) : (
          /* ========================================================= */
          /* БОЕВАЯ АРЕНА (РЕЖИМ BATTLE / FINISHED): ЧАТ + ПОЛЕ ВВОДА */
          /* ========================================================= */
          <BattleArena
            scene={scene} socket={socket} roomId={roomId} host={isHost}
            onReplay={()=>socket?.emit('new_game',{roomId})}
            fighter={profile} draftRef={draftRef}
            onDossier={()=>{if(tool)toggleTool(tool);setIsProfileOpen(v=>!v);}}
            dead={profile?.dead} botsOnly={botsOnly}
            onWatch={()=>socket?.emit('watch_bot_round',{roomId,round:roundNumber})}
            round={roundNumber} finished={roomStatus === 'FINISHED'} connected={isConnected}
            locked={isActionLocked} thinking={aiThinkingStage?.isThinking}
            corridor={isCorridorActive} pairing={corridorState === 'pairing'}
            count={selectedJutsuIds.length} sealed={effectiveArsenalLocked} canUnlock={canUnlockArsenal}
            onConfirm={handleConfirmArsenal} onUnlock={handleUnlockArsenal}
            onArsenal={()=>toggleTool('Арсенал')} onBook={()=>toggleTool('Книга техник')}
            messages={messages} formatTime={formatMsgLocalTime} scores={scores}
            playerId={playerId} playerName={playerName}
            onChronicle={() => setIsChronicleOpen(true)} onLeave={handleReturnToLobby}
            text={inputText} setText={setInputText} onSend={handleSendAction}
          />
        )}
      </main>

      {/* ВЫДВИЖНАЯ ПАНЕЛЬ: Мой секретный профиль */}
      <SecretProfileDrawer
        profile={profile}
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
        onSelectActionToInput={handleSelectActionToInput}
        onRequestCard={handleRequestCard}
        selectedJutsuIds={selectedJutsuIds}
        allJutsuList={defaultJutsuData}
        gameVersion={gameVersion}
        userProfile={userProfile}
        currentAccount={currentAccount}
        onOpenPersonalProfile={() => setIsPersonalProfileOpen(true)}
        onDemonstrateToOpponent={handleDemonstrateEyeToOpponent}
      />

      {/* МОДАЛЬНЫЕ ОКНА */}
      <RulesModal docked={inCombat} 
        isOpen={isRulesOpen} 
        onClose={() => setIsRulesOpen(false)} 
        currentVersion={gameVersion}
      />

      <JutsuBookModal 
        isOpen={isJutsuOpen}
        allJutsu={catalog} filterCache={libraryFilters}
        onClose={() => setIsJutsuOpen(false)} 
        gameVersion={gameVersion}
        selectedJutsuIds={selectedJutsuIds}
        onToggleSelectJutsu={toggleSelectJutsu}
        onOpenArsenal={() => {
          setIsJutsuOpen(false);
          setIsArsenalOpen(true);
        }}
        isArsenalLocked={effectiveArsenalLocked}
        canUnlock={canUnlockArsenal}
        onConfirmArsenal={handleConfirmArsenal}
        onUnlockArsenal={handleUnlockArsenal}
        roomStatus={roomStatus}
        onCastVoice={handleCastJutsuVoice}
      />

      {/* 8. МОДАЛЬНОЕ ОКНО: Мой Боевой Арсенал (по центру, только когда выбран режим MODAL) */}
      {isArsenalOpen && !inCombat && arsenalViewMode === 'MODAL' && (
        <MyArsenalModal
          isOpen={true}
          viewMode="MODAL"
          gameVersion={gameVersion}
          onToggleViewMode={handleToggleArsenalMode}
          onClose={() => setIsArsenalOpen(false)}
          selectedJutsuIds={selectedJutsuIds}
          allJutsu={catalog} filterCache={libraryFilters}
          onRemoveJutsu={(id) => toggleSelectJutsu(id)}
          onClearArsenal={clearArsenal}
          onOpenJutsuBook={() => {
            setIsArsenalOpen(false);
            setIsJutsuOpen(true);
          }}
          onSelectActionToInput={handleSelectActionToInput}
          clanAutoJutsu={profile?.autoJutsu || []}
          isArsenalLocked={effectiveArsenalLocked}
          canUnlock={canUnlockArsenal}
          onConfirmArsenal={handleConfirmArsenal}
          onUnlockArsenal={handleUnlockArsenal}
          roomStatus={roomStatus}
          onCastVoice={handleCastJutsuVoice}
        />
      )}

      <SettingsModal 
        isOpen={isSettingsOpen} 
        onClose={() => setIsSettingsOpen(false)} 
        backendUrl={BACKEND_URL}
      />

      {/* 9. МОДАЛЬНОЕ ОКНО: Конструктор своего шиноби */}
      <CharacterCreatorModal
        isOpen={isCreatorOpen}
        onClose={() => setIsCreatorOpen(false)}
        initialData={creatorInitialData}
        onSave={handleSaveCustomNinja}
      />

      {/* 10. МОДАЛЬНОЕ ОКНО: Летопись боя шиноби (Чтение и экспорт фанфика) */}
      <BattleChronicleModal scene={scene} playerId={playerId}
        isOpen={isChronicleOpen}
        onClose={() => setIsChronicleOpen(false)}
        messages={messages}
        profile={profile}
        battleMode={battleMode}
        roomId={roomId}
        gameVersion={gameVersion}
        playerName={playerName}
      />

      <DeveloperCorridorModal
        key={roomId}
        isOpen={isDeveloperCorridorOpen}
        onClose={() => setIsDeveloperCorridorOpen(false)}
        roomId={roomId}
        socket={socket}
        isHost={isHost}
        state={corridorState}
        host={corridorHost}
      />

      {/* 12. МОДАЛЬНОЕ ОКНО: Таблица 100 рангов шиноби */}
      <ShinobiRanksModal
        currentXp={userProfile?.currentXpInLevel}
        requiredXp={userProfile?.xpRequiredForNextLevel || 400}
        isOpen={isRanksOpen}
        onClose={() => setIsRanksOpen(false)}
        currentLevel={userProfile?.level || 1}
        currentRank={userProfile?.rank?.title || 'Студент Академии Ниндзя'}
      />

      {/* 13. МОДАЛЬНОЕ ОКНО: Почтовая служба Конохи (Свиток уведомлений) */}
      <ShinobiMailModal
        isOpen={isMailOpen}
        onClose={() => {
          setIsMailOpen(false);
          setSelectedMailModalId(null);
        }}
        backendUrl={BACKEND_URL}
        userProfile={userProfile}
        playerName={playerName}
        onClanJoined={handleClanJoined}
        isInBattle={roomStatus === 'BATTLE'}
        initialMailId={selectedMailModalId}
      />

      {/* 14. МОДАЛЬНОЕ ОКНО: Боевые Титулы (Достижения) */}
      <TitlesModal
        isOpen={isTitlesOpen}
        onClose={() => setIsTitlesOpen(false)}
        userProfile={userProfile}
        activeTitleId={activeTitleId}
        unlockedTitleIds={unlockedTitleIds}
        onSelectTitle={handleSelectTitle}
      />

      {/* 15. МОДАЛЬНОЕ ОКНО: Штаб Друзей & Зал Славы Конохи */}
      <FriendsModal initialTab={friendsTab}
        isOpen={isFriendsOpen}
        onClose={() => setIsFriendsOpen(false)}
        userProfile={userProfile}
        playerName={playerName}
        backendUrl={BACKEND_URL}
        socket={socket}
        onOpenClan={() => {
          setIsFriendsOpen(false);
          setIsClanOpen(true);
        }}
        onJoinRoom={(code) => {
          setRoomId(code);
          if (socket) {
            socket.emit('join_battle', {
              roomId: code,
              playerName,
              playerId,
              customNinja,
              accountEmail: currentAccount?.email || userProfile?.email || null,
              avatar: userProfile?.avatar || '🍥',
              frameId: userProfile?.frameId || 'frame_academy'
            });
          }
        }}
      />

      {/* 16. МОДАЛЬНОЕ ОКНО: Личный Профиль Шиноби (Победы, Винрейт, Титулы & Облачный Аккаунт) */}
      <ShinobiProfileModal
        onEditNinja={()=>{setIsPersonalProfileOpen(false);setIsCreatorOpen(true);}}
        onOpenArsenal={()=>{setIsPersonalProfileOpen(false);setIsArsenalOpen(true);}}
        isOpen={isPersonalProfileOpen}
        onClose={() => setIsPersonalProfileOpen(false)}
        initialTab={profileInitialTab}
        initialAuthMode={profileInitialAuthMode}
        userProfile={userProfile}
        playerName={playerName}
        currentAccount={currentAccount}
        activeTitleId={activeTitleId}
        unlockedTitleIds={unlockedTitleIds}
        onSelectTitle={handleSelectTitle}
        onOpenLeaderboard={() => {
          setIsPersonalProfileOpen(false);
          setFriendsTab('leaderboard');
          setIsFriendsOpen(true);
        }}
        onOpenRanks={() => {
          setIsPersonalProfileOpen(false);
          setIsRanksOpen(true);
        }}
        onLinkEmail={handleLinkEmail}
        onUnlinkEmail={handleUnlinkEmail}
        onSyncAccount={handleSyncAccount}
        onRegisterAccount={handleRegisterAccount}
        onLoginAccount={handleLoginAccount}
        onChangePlayerName={handleChangePlayerName}
        onOpenCustomization={() => setIsCustomizationOpen(true)}
        onOpenDeveloperBroadcast={() => setIsDevBroadcastOpen(true)}
        selectedJutsuCount={selectedJutsuIds.length}
        hasCustomNinja={Boolean(customNinja)}
      />

      {/* 17. МОДАЛЬНОЕ ОКНО: Клановая Система Конохи (Кланы и Клановые Войны) */}
      <ClanModal key={userProfile?.email || userProfile?.name || playerName}
        isOpen={isClanOpen}
        onClose={() => setIsClanOpen(false)}
        userProfile={userProfile}
        playerName={playerName}
        backendUrl={BACKEND_URL}
        socket={socket}
      />

      {/* 17.5. МОДАЛЬНОЕ ОКНО: Кастомизация аватарки (загрузка фото с ПК / пресеты) и наградные боевые рамки */}
      <AvatarFrameSelectorModal
        isOpen={isCustomizationOpen}
        onClose={() => setIsCustomizationOpen(false)}
        userProfile={userProfile}
        currentAccount={currentAccount}
        onSaveProfile={(updated) => {
          setUserProfile(prev => {
            const merged = { ...(prev || {}), ...updated };
            try {
              localStorage.setItem('naruto_user_profile', JSON.stringify(merged));
            } catch (e) {}
            return merged;
          });
          setCurrentAccount(prev => {
            if (!prev) return prev;
            const updatedAcc = { ...prev, ...updated };
            try {
              localStorage.setItem('naruto_google_accounts', JSON.stringify([updatedAcc]));
            } catch (e) {}
            return updatedAcc;
          });
          handleSyncAccount({
            avatar: updated.avatar,
            frameId: updated.frameId
          });
          if (socket && roomId) {
            socket.emit('update_player_avatar', {
              roomId,
              playerId,
              avatar: updated.avatar,
              frameId: updated.frameId
            });
          }
        }}
      />

      {/* 17.6. МОДАЛЬНОЕ ОКНО: Оповещение Системой (ТОЛЬКО ДЛЯ Кирилла askarovkiril5@gmail.com) */}
      <DeveloperAnnouncementModal
        isOpen={isDevBroadcastOpen}
        onClose={() => setIsDevBroadcastOpen(false)}
        socket={socket}
        backendUrl={BACKEND_URL}
        developerEmail={currentAccount?.email || userProfile?.email || ''}
        sessionToken={getAuthSessionToken()}
        developerName={playerName || 'Шиноби'}
      />

      {/* 18. ПОЛНОЭКРАННЫЙ КИНЕМАТОГРАФИЧНЫЙ ОВЕРЛЕЙ: Демонстрация Додзюцу Соперника */}
      {opponentEyeOverlay && (
        <EyeActivationOverlay
          isOpen={Boolean(opponentEyeOverlay)}
          onClose={() => setOpponentEyeOverlay(null)}
          dojutsuId={opponentEyeOverlay.dojutsuId}
          opponentName={opponentEyeOverlay.senderName}
          initialPattern={opponentEyeOverlay.pattern}
          autoDismissMs={5500}
        />
      )}

      {/* 19. КИНЕМАТОГРАФИЧНЫЙ БОЕВОЙ БАННЕР ВЫКРИКА ТЕХНИКИ В ДУЭЛИ (PvP Sync) */}
      {incomingVoiceShout && (
        <div 
          onClick={() => setIncomingVoiceShout(null)}
          className="fixed inset-x-0 top-14 z-50 flex items-center justify-center p-4 pointer-events-none animate-fadeIn cursor-pointer"
        >
          <div 
            className="pointer-events-auto max-w-xl w-full rounded-3xl p-5 sm:p-6 backdrop-blur-2xl border-2 shadow-2xl relative overflow-hidden transition-all duration-300 transform scale-100 hover:scale-[1.02]"
            style={{
              backgroundColor: 'rgba(5, 5, 12, 0.95)',
              borderColor: incomingVoiceShout.voice.glowColor || '#00f5ff',
              boxShadow: `0 0 60px ${incomingVoiceShout.voice.glowColor}55, inset 0 0 30px ${incomingVoiceShout.voice.glowColor}30`
            }}
          >
            {/* Декоративные световые вспышки */}
            <div 
              className="absolute -top-12 -left-12 w-44 h-44 rounded-full blur-3xl opacity-35 pointer-events-none"
              style={{ backgroundColor: incomingVoiceShout.voice.glowColor }}
            />
            <div 
              className="absolute -bottom-12 -right-12 w-44 h-44 rounded-full blur-3xl opacity-35 pointer-events-none"
              style={{ backgroundColor: incomingVoiceShout.voice.glowColor }}
            />

            <div className="relative z-10 flex items-center justify-between gap-4">
              <div className="min-w-0">
                {/* Отправитель и бейдж ранга */}
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="text-[10px] sm:text-xs font-black tracking-widest uppercase px-2.5 py-0.5 rounded-full bg-white/10 text-zinc-300 border border-white/20">
                    ⚡ {incomingVoiceShout.senderName} объявляет каст:
                  </span>
                  <span 
                    className="text-[10px] font-bold font-mono px-2 py-0.5 rounded-full border"
                    style={{ 
                      borderColor: incomingVoiceShout.voice.glowColor,
                      color: incomingVoiceShout.voice.glowColor,
                      backgroundColor: 'rgba(0,0,0,0.6)'
                    }}
                  >
                    {incomingVoiceShout.voice.badge}
                  </span>
                </div>

                {/* Огромные каллиграфические кандзи и выкрик ромадзи */}
                <div className="flex items-baseline gap-3 my-1">
                  <span 
                    className="text-3xl sm:text-5xl font-black tracking-wider drop-shadow-lg font-serif"
                    style={{ 
                      color: incomingVoiceShout.voice.glowColor,
                      textShadow: `0 0 25px ${incomingVoiceShout.voice.glowColor}`
                    }}
                  >
                    {incomingVoiceShout.voice.kanji}
                  </span>
                  <span className="text-xl sm:text-3xl font-black text-white italic tracking-wide">
                    {incomingVoiceShout.voice.romaji}
                  </span>
                </div>

                {/* Цитата и персонаж */}
                <p className="text-xs sm:text-sm text-zinc-300 italic font-medium mt-1">
                  {incomingVoiceShout.voice.quote}
                </p>
                <span className="text-[10px] text-zinc-400 font-mono mt-1 block">
                  Техника персонажа: <span className="text-amber-300 font-bold">{incomingVoiceShout.voice.character}</span>
                </span>
              </div>

              {/* Звуковая пульсирующая иконка */}
              <div 
                className="w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 border shadow-lg animate-pulse"
                style={{ 
                  backgroundColor: `${incomingVoiceShout.voice.glowColor}25`,
                  borderColor: incomingVoiceShout.voice.glowColor,
                  color: incomingVoiceShout.voice.glowColor
                }}
              >
                <span className="text-2xl">🔊</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 20. ПЛАВАЮЩИЙ БАННЕР-УВЕДОМЛЕНИЕ О ВЫХОДЕ ОБНОВЛЕНИЯ ИГРЫ */}
      {/* ⚡ ПЛАВАЮЩИЙ HUD-БАННЕР ОБНОВЛЕНИЯ ИГРЫ (Floating Notification Toast) */}
      {activeUpdateNotice && !isMailOpen && roomStatus !== 'BATTLE' && (
        <aside 
          role="alert"
          aria-live="polite"
          data-testid="game-update-banner"
          className="fixed top-3 sm:top-4 right-3 sm:right-6 z-[9999] max-w-md w-[calc(100vw-1.5rem)] sm:w-auto animate-fadeIn select-none pointer-events-auto shadow-2xl"
        >
          <div className="relative overflow-hidden rounded-3xl bg-zinc-950/95 backdrop-blur-2xl border-2 border-rose-500/80 p-4 sm:p-5 shadow-[0_0_40px_rgba(244,63,94,0.45)] text-zinc-100 flex flex-col gap-3 group">
            
            {/* Неоновый фон с градиентными аурами */}
            <div className="absolute -top-12 -right-12 w-36 h-36 bg-rose-600/30 rounded-full blur-2xl pointer-events-none group-hover:bg-rose-500/40 transition-all duration-500" />
            <div className="absolute -bottom-8 -left-8 w-28 h-28 bg-amber-500/15 rounded-full blur-xl pointer-events-none" />

            {/* Шапка HUD-тоста */}
            <div className="flex items-start justify-between gap-3 relative z-10">
              <div className="flex items-center gap-3">
                <div className="relative flex items-center justify-center shrink-0">
                  <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-rose-600/30 to-orange-500/20 border border-rose-500/60 flex items-center justify-center text-2xl shadow-inner animate-pulse">
                    ⚡
                  </div>
                  <span className="absolute -top-1 -right-1 flex h-3 w-3">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-rose-600" />
                  </span>
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono font-black uppercase tracking-wider text-rose-300">
                      Обновление v{activeUpdateNotice.version}
                    </span>
                    <span className="text-[9px] font-mono font-bold px-1.5 py-0.2 rounded bg-rose-500/25 text-rose-200 border border-rose-500/50">
                      ПАТЧ
                    </span>
                    <span className="text-[10px] font-mono font-bold text-amber-400 flex items-center gap-0.5">
                      {activeUpdateNotice.size}
                    </span>
                  </div>
                  <h4 className="text-xs sm:text-sm font-black text-white leading-snug mt-0.5">
                    {activeUpdateNotice.title}
                  </h4>
                </div>
              </div>

              <button
                type="button"
                data-testid="close-update-banner"
                aria-label="Закрыть оповещение"
                onClick={() => handleDismissUpdateNotice(activeUpdateNotice?.version)}
                className="p-1.5 rounded-xl text-zinc-400 hover:text-white hover:bg-white/10 transition cursor-pointer shrink-0"
                title="Скрыть оповещение"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Имя архива */}
            <div className="text-[11px] text-zinc-300 leading-normal relative z-10 flex items-center justify-between gap-2 bg-black/50 px-3 py-1.5 rounded-xl border border-white/5 font-mono text-[10px]">
              <span className="text-zinc-400 truncate">
                {activeUpdateNotice.archiveName || 'Naruto_RPG_Игра_для_Друзей.zip'}
              </span>
              <span className="text-emerald-400 font-bold shrink-0">
                ● Готово к скачиванию
              </span>
            </div>

            {/* Кнопки действий */}
            <div className="flex items-center gap-2.5 pt-0.5 relative z-10">
              <button
                type="button"
                data-testid="download-update-button"
                disabled={updateDownloading}
                onClick={() => handleQuickDownloadUpdate(activeUpdateNotice)}
                className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-rose-600 via-orange-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 text-white font-black text-xs transition flex items-center justify-center gap-2 cursor-pointer shadow-[0_0_20px_rgba(244,63,94,0.4)] active:scale-95 disabled:opacity-50"
              >
                <ArrowDownToLine className={`w-3.5 h-3.5 ${updateDownloading ? 'animate-bounce' : ''}`} />
                <span>{updateDownloading ? '⏳ Загрузка...' : `Скачать ZIP`}</span>
              </button>

              <button
                type="button"
                data-testid="open-mail-update-button"
                onClick={() => handleOpenUpdateMail(activeUpdateNotice.mailId)}
                className="py-2.5 px-3.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-white/10 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer hover:border-amber-400/50 hover:text-amber-300"
                title="Открыть подробности обновления в Свитке Почты Конохи"
              >
                <Scroll className="w-3.5 h-3.5 text-amber-400" />
                <span>Прочитать</span>
              </button>
            </div>

            {updateError && <p role="alert" className="text-xs text-rose-200">{updateError}</p>}
          </div>
        </aside>
      )}
    </div>
  );
}
