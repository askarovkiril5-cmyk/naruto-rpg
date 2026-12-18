import React, { useState, useEffect, useRef } from 'react';
import { 
  X, Image, Sliders, Palette, RotateCcw, Maximize2, Minimize2, 
  Check, Trash2, Upload, Sparkles, Monitor, Sun, ExternalLink,
  Eye, CheckCircle2, AlertCircle, Volume2, VolumeX, Music, Play, Pause, Globe,
  Repeat, Repeat1, Shuffle, SkipBack, SkipForward, Mic, Radio, Download
} from 'lucide-react';
import { audioManager, AUDIO_TRACKS } from '../utils/audioManager';
import { getVoiceForJutsu } from '../data/jutsuVoiceData';
import { downloadGameArchive } from '../utils/notificationManager';
import { OFFICIAL_ONLINE_SERVER, LOCAL_DEV_SERVER, getBackendUrl } from '../utils/config';

export const DEFAULT_SETTINGS = {
  bgImage: './moon-village.jpg',
  bgOverlayOpacity: 0.55,
  panelOpacity: 0.85,
  playerBubbleBg: '#1e3a8a',
  opponentBubbleBg: '#4c1d95',
  gmBubbleBg: '#18181b',
  gmBubbleText: '#fef08a',
};

// Готовые атмосферных фонов в стиле Наруто / Япония
export const PRESET_WALLPAPERS = [
  {
    id: 'moon_village',
    name: 'Лунная деревня',
    desc: 'Тёплые огни над долиной в тумане',
    url: './moon-village.jpg',
    preview: './moon-village.jpg'
  },
  {
    id: 'valley_of_the_end',
    name: 'Перевал на закате',
    desc: 'Горная тропа в вечернем свете',
    url: './arena.svg',
    preview: './arena.svg'
  },
  {
    id: 'konoha_sunset',
    name: 'Закат в Конохе',
    desc: 'Деревня Скрытого Листа',
    url: 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?q=80&w=1920&auto=format&fit=crop',
    preview: 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?q=80&w=400&auto=format&fit=crop'
  },
  {
    id: 'blood_moon',
    name: 'Кровавая Луна',
    desc: 'Вечное Цукуёми / Клан Учиха',
    url: 'https://images.unsplash.com/photo-1532767153582-b1a0e5145009?q=80&w=1920&auto=format&fit=crop',
    preview: 'https://images.unsplash.com/photo-1532767153582-b1a0e5145009?q=80&w=400&auto=format&fit=crop'
  },
  {
    id: 'rain_village',
    name: 'Деревня Дождя',
    desc: 'Амегакуре / Башни Пейна',
    url: 'https://images.unsplash.com/photo-1514565131-fce0801e5785?q=80&w=1920&auto=format&fit=crop',
    preview: 'https://images.unsplash.com/photo-1514565131-fce0801e5785?q=80&w=400&auto=format&fit=crop'
  },
  {
    id: 'forest_of_death',
    name: 'Лес Смерти',
    desc: 'Древние деревья и водопад',
    url: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?q=80&w=1920&auto=format&fit=crop',
    preview: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?q=80&w=400&auto=format&fit=crop'
  },
  {
    id: 'fiery_dawn',
    name: 'Огненный Рассвет',
    desc: 'Эпичные облака шиноби',
    url: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?q=80&w=1920&auto=format&fit=crop',
    preview: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?q=80&w=400&auto=format&fit=crop'
  },
  {
    id: 'cyber_arena',
    name: 'Тёмная Арена',
    desc: 'Глубокий минималистичный фон',
    url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=1920&auto=format&fit=crop',
    preview: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=400&auto=format&fit=crop'
  },
  {
    id: 'neon_shrine',
    name: 'Неоновые Врата Тории',
    desc: 'Ночной кибер-стиль',
    url: 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?q=80&w=1920&auto=format&fit=crop',
    preview: 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?q=80&w=400&auto=format&fit=crop'
  }
];

// Очистка и нормализация URL изображения
export function cleanImageUrl(url) {
  if (!url || typeof url !== 'string') return '';
  let cleaned = url.trim();
  if (cleaned.startsWith('url(') && cleaned.endsWith(')')) {
    cleaned = cleaned.slice(4, -1).trim();
    if (
      (cleaned.startsWith('"') && cleaned.endsWith('"')) ||
      (cleaned.startsWith("'") && cleaned.endsWith("'"))
    ) {
      cleaned = cleaned.slice(1, -1).trim();
    }
  }
  return cleaned;
}

// Сжатие пользовательского изображения через Canvas до разумного размера (~150-250KB)
// Это предотвращает QuotaExceededError в localStorage и гарантирует моментальную загрузку
function compressImage(file, maxWidth = 1920, maxHeight = 1080, quality = 0.82) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('Выбранный файл не является изображением'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Не удалось прочитать файл'));
    reader.onload = (e) => {
      const img = new window.Image();
      img.onerror = () => reject(new Error('Не удалось открыть изображение'));
      img.onload = () => {
        let width = img.width;
        let height = img.height;

        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Не удалось создать canvas'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);

        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(dataUrl);
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
}

let themeSyncTimer = null;

// Синхронизация настроек темы с облаком на сервере Конохи (с дебаунсом)
export function syncThemeToServer(theme) {
  if (themeSyncTimer) clearTimeout(themeSyncTimer);
  themeSyncTimer = setTimeout(() => {
    try {
      const sessionRaw = localStorage.getItem('naruto_auth_session');
      if (sessionRaw) {
        const { email, sessionToken } = JSON.parse(sessionRaw);
        if (email && sessionToken) {
          fetch(`${getBackendUrl()}/api/user/theme-settings`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, sessionToken, themeSettings: theme })
          }).catch(() => {});
        }
      }
    } catch (e) {}
  }, 600);
}

// Применение CSS-переменных к документу
export function applyTheme(theme, { skipSync = false } = {}) {
  if (!theme || typeof theme !== 'object') return;
  const root = document.documentElement;
  const rawBg = theme.bgImage || DEFAULT_SETTINGS.bgImage;
  const cleanBg = cleanImageUrl(rawBg);

  root.style.setProperty('--app-bg-image', `url("${cleanBg}")`);
  root.style.setProperty('--bg-overlay-opacity', (theme.bgOverlayOpacity ?? DEFAULT_SETTINGS.bgOverlayOpacity).toString());
  root.style.setProperty('--panel-opacity', (theme.panelOpacity ?? DEFAULT_SETTINGS.panelOpacity).toString());
  root.style.setProperty('--player-bubble-bg', theme.playerBubbleBg || DEFAULT_SETTINGS.playerBubbleBg);
  root.style.setProperty('--opponent-bubble-bg', theme.opponentBubbleBg || DEFAULT_SETTINGS.opponentBubbleBg);
  root.style.setProperty('--gm-bubble-bg', theme.gmBubbleBg || DEFAULT_SETTINGS.gmBubbleBg);
  root.style.setProperty('--gm-bubble-text', theme.gmBubbleText || DEFAULT_SETTINGS.gmBubbleText);

  try {
    localStorage.setItem('naruto_custom_theme', JSON.stringify({
      ...theme,
      bgImage: cleanBg
    }));
  } catch (e) {
    console.warn('LocalStorage error while saving theme:', e);
  }

  if (!skipSync) {
    syncThemeToServer(theme);
  }
}

// Инициализация темы при первой загрузке
export function initTheme() {
  try {
    const saved = localStorage.getItem('naruto_custom_theme');
    if (saved) {
      const parsed = JSON.parse(saved);
      applyTheme(parsed, { skipSync: true });
      return parsed;
    }
  } catch (e) {}
  applyTheme(DEFAULT_SETTINGS, { skipSync: true });
  return DEFAULT_SETTINGS;
}


const pages = [
  ['theme','Оформление',Image],
  ['sound','Звук',Volume2],
  ['music','Музыка',Music],
  ['chat','Чат',Palette],
  ['network','Сеть',Globe],
];

function Scene({settings, children}) {
  return (
    <div className="prefs-scene">
      <img key={settings.bgImage} src={settings.bgImage} alt="" onError={e=>{e.currentTarget.hidden=true}}/>
      <div className="prefs-shade" style={{opacity:settings.bgOverlayOpacity ?? .55}}/>
      {children}
    </div>
  );
}

function SceneSlider({label,icon:Icon,value,min,max,step,onChange}) {
  return <label className="prefs-slider">
    <span><Icon size={16}/>{label}<output>{Math.round(value*100)}%</output></span>
    <input type="range" min={min} max={max} step={step} value={value} aria-label={label}
      style={{'--fill':(value-min)/(max-min)*100+'%'}} onChange={e=>onChange(e.target.valueAsNumber)}/>
  </label>;
}

export default function SettingsModal({ isOpen, onClose, backendUrl }) {
  const [page,setPage] = useState('theme');
  const dialog = useRef(null);
  const scroller = useRef(null);
  useEffect(()=>{
    if (!isOpen) return;
    const el = dialog.current;
    el.showModal();
    return () => el.close();
  },[isOpen]);
  function selectPage(id) {
    setPage(id);
    scroller.current.scrollTop = 0;
  }

  const [settings, setSettings] = useState(() => {
    try {
      const saved = localStorage.getItem('naruto_custom_theme');
      return saved ? {...DEFAULT_SETTINGS,...JSON.parse(saved)} : DEFAULT_SETTINGS;
    } catch {
      return DEFAULT_SETTINGS;
    }
  });

  const [urlInput, setUrlInput] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [isProcessingFile, setIsProcessingFile] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const fileInputRef = useRef(null);

  // Статус полноэкранного режима
  const [isFullscreen, setIsFullscreen] = useState(() => {
    return !!(document.fullscreenElement || document.webkitFullscreenElement);
  });

  // Отслеживание изменений Fullscreen API (включая клавиши F11 и Esc)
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

function formatTime(sec) {
  if (isNaN(sec) || sec <= 0) return '00:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

  // Состояние аудио
  const [audioState, setAudioState] = useState({
    isPlaying: audioManager.isPlaying,
    currentMode: audioManager.currentMode,
    currentTrackId: audioManager.currentTrackId,
    playbackMode: audioManager.playbackMode || 'repeat-all',
    volume: audioManager.volume,
    sfxVolume: audioManager.sfxVolume,
    voiceVolume: audioManager.voiceVolume !== undefined ? audioManager.voiceVolume : 0.90,
    isMuted: audioManager.isMuted,
    sfxEnabled: audioManager.sfxEnabled,
    voiceEnabled: audioManager.voiceEnabled !== undefined ? audioManager.voiceEnabled : true,
    currentTime: audioManager.currentTime || 0,
    duration: audioManager.duration || 0
  });

  // Настройки синхронизации боевых выкриков техник (Anime Voice Lines & PvP Sync)
  const [pvpVoiceEnabled, setPvpVoiceEnabled] = useState(() => {
    try {
      return localStorage.getItem('naruto_pvp_voice_cast_enabled') !== 'false';
    } catch {
      return true;
    }
  });

  const [myVoiceCastEnabled, setMyVoiceCastEnabled] = useState(() => {
    try {
      return localStorage.getItem('naruto_my_voice_cast_enabled') !== 'false';
    } catch {
      return true;
    }
  });

  const handleTogglePvpVoice = (val) => {
    setPvpVoiceEnabled(val);
    try {
      localStorage.setItem('naruto_pvp_voice_cast_enabled', val ? 'true' : 'false');
    } catch {}
  };

  const handleToggleMyVoiceCast = (val) => {
    setMyVoiceCastEnabled(val);
    try {
      localStorage.setItem('naruto_my_voice_cast_enabled', val ? 'true' : 'false');
    } catch {}
  };

  useEffect(() => {
    return audioManager.subscribe((state) => {
      setAudioState({ ...state });
    });
  }, []);

  useEffect(() => {
    if (isOpen) setServerUrlInput(localStorage.getItem('naruto_server_ip') || '');
  }, [isOpen]);

  // Синхронизация urlInput при открытии окна
  useEffect(() => {
    if (isOpen) {
      if (settings.bgImage && !settings.bgImage.startsWith('data:')) {
        setUrlInput(settings.bgImage);
      } else {
        setUrlInput('');
      }
      setUploadError('');
      setSavedSuccess(false);

    }
  }, [isOpen, settings.bgImage]);

  const [serverUrlInput, setServerUrlInput] = useState('');
  const [serverUrlSuccess, setServerUrlSuccess] = useState(false);

  const handleSaveServerUrl = () => {
    const trimmed = serverUrlInput.trim();
    if (trimmed) {
      localStorage.setItem('naruto_server_ip', trimmed);
    } else {
      localStorage.removeItem('naruto_server_ip');
    }
    setServerUrlSuccess(true);
    setTimeout(() => {
      window.location.reload();
    }, 800);
  };

  const [isDownloadingArchive, setIsDownloadingArchive] = useState(false);
  const [downloadArchiveSuccess, setDownloadArchiveSuccess] = useState(false);

  const effectiveBackendUrl = (
    backendUrl || 
    serverUrlInput || 
    (typeof window !== 'undefined' && window.location.protocol !== 'file:' && window.location.origin) || 
    OFFICIAL_ONLINE_SERVER
  ).replace(/\/+$/, '');

  const handleDownloadArchive = async (e) => {
    e?.preventDefault();
    try {
      setIsDownloadingArchive(true);
      audioManager.playSfx('click');
      await downloadGameArchive({
        downloadUrl: '/api/updates/download',
        archiveName: 'Naruto_RPG_Игра_для_Друзей.zip',
        backendUrl: effectiveBackendUrl
      });
      audioManager.playSfx('notification');
      setDownloadArchiveSuccess(true);
      setTimeout(() => setDownloadArchiveSuccess(false), 4000);
    } catch (err) {
      console.error('[SettingsModal] Ошибка скачивания архива обновления:', err);
    } finally {
      setIsDownloadingArchive(false);
    }
  };

  // Применяем CSS при любом изменении settings
  useEffect(() => {
    applyTheme(settings);
  }, [settings]);

  if (!isOpen) return null;

  // Переключение полноэкранного режима
  const toggleFullscreen = async () => {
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

  // Загрузка локального файла с ПК
  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsProcessingFile(true);
      setUploadError('');
      const compressedDataUrl = await compressImage(file, 1920, 1080, 0.82);
      setSettings(prev => ({
        ...prev,
        bgImage: compressedDataUrl
      }));
      setUrlInput('');
    } catch (err) {
      setUploadError(err.message || 'Ошибка обработки изображения');
    } finally {
      setIsProcessingFile(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  // Применение ссылки на картинку из интернета
  const handleApplyUrl = (e) => {
    e?.preventDefault();
    const cleaned = cleanImageUrl(urlInput);
    if (!cleaned) return;

    setSettings(prev => ({
      ...prev,
      bgImage: cleaned
    }));
    setUploadError('');
  };

  // Выбор предустановленного фона
  const handleSelectPreset = (presetUrl) => {
    setSettings(prev => ({
      ...prev,
      bgImage: presetUrl
    }));
    setUrlInput(presetUrl);
    setUploadError('');
  };

  // Удаление локальной картинки / возврат к дефолту
  const handleResetToDefaultBg = () => {
    setSettings(prev => ({
      ...prev,
      bgImage: DEFAULT_SETTINGS.bgImage
    }));
    setUrlInput(DEFAULT_SETTINGS.bgImage);
    setUploadError('');
  };

  // Полный сброс всех настроек
  const handleResetAll = () => {
    if (confirm('Сбросить все настройки оформления к стандартным?')) {
      setSettings(DEFAULT_SETTINGS);
      setUrlInput(DEFAULT_SETTINGS.bgImage);
      setUploadError('');
      applyTheme(DEFAULT_SETTINGS);
    }
  };

  // Сохранение и закрытие
  const handleSaveAndClose = () => {
    applyTheme(settings);
    setSavedSuccess(true);
    setTimeout(() => {
      onClose();
    }, 350);
  };

  const isLocalImageActive = settings.bgImage?.startsWith('data:');

  const sceneName = PRESET_WALLPAPERS.find(p=>p.url===settings.bgImage)?.name || 'Свой фон';
  const track = AUDIO_TRACKS.find(t=>t.id===audioState.currentTrackId);
  const panelColor = 'rgba(12,17,26,'+(settings.panelOpacity ?? .85)+')';
  return (
    <dialog ref={dialog} className="prefs" aria-labelledby="prefs-title"
      onCancel={e=>{e.preventDefault();onClose()}}>
      <header className="prefs-head">
        <span aria-hidden="true"><Sliders size={20}/></span>
        <h2 id="prefs-title">Настройки</h2>
        <button type="button" aria-label="Закрыть настройки" onClick={onClose}><X size={20}/></button>
      </header>
      <nav className="prefs-nav" aria-label="Разделы настроек">
        {pages.map(([id,name,Icon])=><button key={id} type="button" aria-pressed={page===id}
          aria-controls="prefs-content" onClick={()=>selectPage(id)}>
          <Icon size={17}/>{name}
        </button>)}
      </nav>
      <div className="prefs-scroll" id="prefs-content" ref={scroller}>
        {page==='theme' && <section className="prefs-page">
          <div className="prefs-overview">
            <Scene settings={settings}>
              <div className="prefs-sample" style={{backgroundColor:panelColor}}>
                <small>Текущий фон</small><strong>{sceneName}</strong>
              </div>
            </Scene>
            <div className="prefs-adjust">
              <SceneSlider icon={Sun} label="Затемнение фона" value={settings.bgOverlayOpacity ?? .55}
                min={.05} max={.9} step={.05} onChange={bgOverlayOpacity=>setSettings(prev=>({...prev,bgOverlayOpacity}))}/>
              <SceneSlider icon={Sliders} label="Плотность панелей" value={settings.panelOpacity ?? .85}
                min={.2} max={.98} step={.01} onChange={panelOpacity=>setSettings(prev=>({...prev,panelOpacity}))}/>
              <button type="button" className="prefs-screen" onClick={toggleFullscreen} aria-pressed={isFullscreen}>
                {isFullscreen?<Minimize2 size={16}/>:<Maximize2 size={16}/>}
                {isFullscreen?'Выйти из полного экрана':'Во весь экран'}
              </button>
            </div>
          </div>
          <div>
            <h3 className="prefs-heading">Фон арены</h3>
            <div className="prefs-scenes">
              {PRESET_WALLPAPERS.map(preset=>{
                const chosen = settings.bgImage===preset.url;
                return <button type="button" key={preset.id} aria-pressed={chosen}
                  title={preset.desc} onClick={()=>handleSelectPreset(preset.url)}>
                  <img src={preset.preview} loading="lazy" alt="" onError={e=>{e.currentTarget.hidden=true}}/>
                  <span>{preset.name}</span>
                  {chosen && <i><Check size={14} strokeWidth={3}/></i>}
                </button>
              })}
            </div>
          </div>
          {/* 3. ЗАГРУЗКА СВОЕГО ИЗОБРАЖЕНИЯ (С ПК ИЛИ ПО ССЫЛКЕ) */}
          <div className="space-y-3 border-t border-white/10 pt-4">
            <label className="text-xs font-bold text-zinc-200 uppercase tracking-wider flex items-center gap-2">
              <Image className="w-4 h-4 text-cyan-400" /> Своё изображение
            </label>

            {/* Карточка статуса локального изображения */}
            {isLocalImageActive && (
              <div className="bg-cyan-950/40 border border-cyan-500/40 rounded-xl p-3 flex items-center justify-between gap-3 shadow-inner">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-10 h-10 rounded-lg overflow-hidden border border-cyan-500/50 shrink-0 bg-black">
                    <img src={settings.bgImage} alt="Превью" className="w-full h-full object-cover" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-xs font-bold text-cyan-300 flex items-center gap-1.5 truncate">
                      <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                      Загружено фото с вашего компьютера
                    </span>
                    <span className="text-[10px] text-zinc-400 block truncate">
                      Автоматически оптимизировано для плавной работы без зависаний.
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleResetToDefaultBg}
                  className="px-2.5 py-1.5 rounded-lg bg-red-950/60 hover:bg-red-900/80 text-red-300 border border-red-800/40 text-xs font-bold transition flex items-center gap-1 shrink-0 cursor-pointer"
                  title="Удалить локальное фото и вернуть стандартный фон"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Сбросить</span>
                </button>
              </div>
            )}

            {/* Кнопка загрузки с ПК */}
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isProcessingFile}
                className="rounded-xl bg-zinc-900 hover:bg-zinc-800 px-4 py-2.5 text-xs font-bold text-zinc-200 transition border border-white/15 hover:border-amber-400/50 flex items-center gap-2 cursor-pointer shadow-md"
              >
                <Upload className="w-4 h-4 text-amber-400" />
                <span>{isProcessingFile ? 'Обработка и сжатие...' : 'Выбрать файл'}</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                className="hidden"
              />
              <span className="text-[11px] text-zinc-400">
                Поддерживаются любые форматы: JPG, PNG, WebP (любой размер).
              </span>
            </div>

            {uploadError && (
              <div className="flex items-center gap-1.5 text-xs text-rose-400 bg-rose-950/40 p-2 rounded-lg border border-rose-800/40">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{uploadError}</span>
              </div>
            )}

            {/* Поле ввода прямой ссылки (URL) */}
            <form onSubmit={handleApplyUrl} className="flex gap-2 items-center pt-1">
              <input
                type="text" aria-label="Ссылка на фон"
                placeholder="Или вставьте прямую ссылку (URL) на картинку из интернета..."
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                className="flex-1 rounded-xl bg-zinc-900 border border-zinc-700/70 px-3.5 py-2 text-xs text-zinc-200 placeholder-zinc-500 outline-none focus:border-amber-500 transition shadow-inner"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-bold text-amber-300 border border-amber-500/30 transition cursor-pointer shrink-0"
              >
                Применить URL
              </button>
            </form>
          </div>


        </section>}
        {page==='sound' && <section className="prefs-page">
          <div className="prefs-box space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-500/40 flex items-center justify-center text-cyan-400 shrink-0">
                  <Volume2 className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-xs sm:text-sm font-bold text-cyan-300 uppercase tracking-wide">
                      Громкость и эффекты
                    </h3>
                    <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${
                      audioState.isPlaying && !audioState.isMuted
                        ? 'bg-emerald-950 text-emerald-300 border-emerald-500/50' 
                        : 'bg-zinc-800 text-zinc-400 border-zinc-700'
                    }`}>
                      {audioState.isPlaying && !audioState.isMuted ? 'ИГРАЕТ' : 'ВЫКЛЮЧЕНА'}
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-400 mt-0.5">
                    Настройте громкость музыки, эффектов и голосов по отдельности.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => audioManager.togglePlay()}
                  className={`px-4 py-2 rounded-xl font-bold text-xs flex items-center gap-1.5 transition cursor-pointer shadow-md ${
                    audioState.isPlaying && !audioState.isMuted
                      ? 'bg-cyan-600 hover:bg-cyan-500 text-white'
                      : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-white/10'
                  }`}
                >
                  {audioState.isPlaying && !audioState.isMuted ? (
                    <>
                      <Pause className="w-3.5 h-3.5" />
                      <span>Пауза</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Включить музыку</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Громкость музыки, SFX и Голоса техник */}
            <div className="prefs-mix grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-semibold text-zinc-300 flex items-center gap-1">
                    <Music className="w-3.5 h-3.5 text-cyan-400" /> Музыка:
                  </span>
                  <span className="font-mono text-cyan-400 font-bold">
                    {Math.round(audioState.volume * 100)}%
                  </span>
                </div>
                <input
                  type="range" aria-label="Музыка"
                  min="0"
                  max="1"
                  step="0.05"
                  value={audioState.volume}
                  onChange={(e) => audioManager.setVolume(parseFloat(e.target.value))}
                  className="w-full accent-cyan-500 cursor-pointer h-2 bg-zinc-800 rounded-lg"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-semibold text-zinc-300 flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 text-amber-400" /> Эффекты (SFX):
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      audioManager.playSfx('seal');
                    }}
                    className="text-[10px] text-amber-400 hover:text-amber-300 underline cursor-pointer"
                  >
                    Тест
                  </button>
                </div>
                <input
                  type="range" aria-label="Эффекты"
                  min="0"
                  max="1"
                  step="0.05"
                  value={audioState.sfxVolume}
                  onChange={(e) => audioManager.setSfxVolume(parseFloat(e.target.value))}
                  className="w-full accent-amber-500 cursor-pointer h-2 bg-zinc-800 rounded-lg"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-semibold text-zinc-300 flex items-center gap-1">
                    <Mic className="w-3.5 h-3.5 text-cyan-300" /> Голос техник:
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      audioManager.playJutsuVoice(getVoiceForJutsu(57));
                    }}
                    className="text-[10px] text-cyan-400 hover:text-cyan-300 underline cursor-pointer"
                  >
                    Чидори ⚡
                  </button>
                </div>
                <input
                  type="range" aria-label="Озвучка техник"
                  min="0"
                  max="1"
                  step="0.05"
                  value={audioState.voiceVolume !== undefined ? audioState.voiceVolume : 0.9}
                  onChange={(e) => audioManager.setVoiceVolume(parseFloat(e.target.value))}
                  className="w-full accent-cyan-400 cursor-pointer h-2 bg-zinc-800 rounded-lg"
                />
              </div>
            </div>

            {/* 🔊 БОЕВЫЕ ВЫКРИКИ ТЕХНИК И СИНХРОНИЗАЦИЯ В ДУЭЛИ (PVP VOICE SYNC) */}
            <div className="prefs-voice space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-cyan-500/20 border border-cyan-400/40 flex items-center justify-center text-cyan-300">
                    <Mic className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-cyan-300 uppercase tracking-wider flex items-center gap-1.5">
                      <span>Озвучка техник</span>
                      <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 font-mono">
                        PvP Sync
                      </span>
                    </h4>
                    <p className="text-[10px] text-zinc-400">
                      Прослушайте реплики и выберите, кто будет слышать их в дуэли.
                    </p>
                  </div>
                </div>

                {/* Быстрое включение/отключение всего голоса */}
                <button
                  type="button"
                  onClick={() => audioManager.setVoiceEnabled(!audioState.voiceEnabled)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer flex items-center gap-1.5 self-start sm:self-auto ${
                    audioState.voiceEnabled
                      ? 'bg-cyan-500/20 text-cyan-300 border-cyan-400/40 hover:bg-cyan-500/30'
                      : 'bg-zinc-800 text-zinc-500 border-white/10 hover:text-zinc-300'
                  }`}
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>{audioState.voiceEnabled ? 'Озвучка активна' : 'Озвучка отключена'}</span>
                </button>
              </div>

              {/* Переключатели PvP Sync */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                {/* 1. Слышать боевые выкрики соперника */}
                <label className="flex items-start gap-2.5 p-2.5 rounded-xl bg-black/40 border border-white/5 hover:border-cyan-500/30 transition cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pvpVoiceEnabled}
                    onChange={(e) => handleTogglePvpVoice(e.target.checked)}
                    className="mt-0.5 w-4 h-4 rounded accent-cyan-500 cursor-pointer"
                  />
                  <div className="min-w-0">
                    <span className="text-xs font-bold text-zinc-200 block">
                      Слышать техники соперника
                    </span>
                    <span className="text-[10px] text-zinc-400 leading-tight block mt-0.5">
                      Во время атаки соперника прозвучит название техники и появится её кандзи.
                    </span>
                  </div>
                </label>

                {/* 2. Озвучивать мои техники для соперника */}
                <label className="flex items-start gap-2.5 p-2.5 rounded-xl bg-black/40 border border-white/5 hover:border-cyan-500/30 transition cursor-pointer">
                  <input
                    type="checkbox"
                    checked={myVoiceCastEnabled}
                    onChange={(e) => handleToggleMyVoiceCast(e.target.checked)}
                    className="mt-0.5 w-4 h-4 rounded accent-cyan-500 cursor-pointer"
                  />
                  <div className="min-w-0">
                    <span className="text-xs font-bold text-zinc-200 block">
                      Отправлять мой боевой клич сопернику
                    </span>
                    <span className="text-[10px] text-zinc-400 leading-tight block mt-0.5">
                      Соперник услышит название вашей техники и увидит её кандзи.
                    </span>
                  </div>
                </label>
              </div>

              {/* Быстрое прослушивание боевых кличей легендарных техник */}
              <div className="pt-2 border-t border-white/5">
                <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block mb-1.5">
                  Примеры озвучки
                </span>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => audioManager.playJutsuVoice(getVoiceForJutsu(57))}
                    className="px-2 py-1 rounded-lg bg-cyan-950/60 hover:bg-cyan-900/80 text-cyan-300 border border-cyan-500/40 text-[11px] font-bold transition flex items-center gap-1 cursor-pointer active:scale-95"
                  >
                    <span>⚡ 『千鳥』 Chidori!</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => audioManager.playJutsuVoice(getVoiceForJutsu(94))}
                    className="px-2 py-1 rounded-lg bg-blue-950/60 hover:bg-blue-900/80 text-blue-300 border border-blue-500/40 text-[11px] font-bold transition flex items-center gap-1 cursor-pointer active:scale-95"
                  >
                    <span>🌀 『螺旋丸』 Rasengan!</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => audioManager.playJutsuVoice(getVoiceForJutsu(null, 'Синра Тэнсэй'))}
                    className="px-2 py-1 rounded-lg bg-purple-950/60 hover:bg-purple-900/80 text-purple-300 border border-purple-500/40 text-[11px] font-bold transition flex items-center gap-1 cursor-pointer active:scale-95"
                  >
                    <span>👑 『神羅天征』 Shinra Tensei!</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => audioManager.playJutsuVoice(getVoiceForJutsu(null, 'Аматэрасу'))}
                    className="px-2 py-1 rounded-lg bg-red-950/60 hover:bg-red-900/80 text-red-300 border border-red-500/40 text-[11px] font-bold transition flex items-center gap-1 cursor-pointer active:scale-95"
                  >
                    <span>🔥 『天照』 Amaterasu!</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => audioManager.playJutsuVoice(getVoiceForJutsu(null, 'Камуи'))}
                    className="px-2 py-1 rounded-lg bg-indigo-950/60 hover:bg-indigo-900/80 text-indigo-300 border border-indigo-500/40 text-[11px] font-bold transition flex items-center gap-1 cursor-pointer active:scale-95"
                  >
                    <span>👁️ 『神威』 Kamui!</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => audioManager.playJutsuVoice(getVoiceForJutsu(8))}
                    className="px-2 py-1 rounded-lg bg-amber-950/60 hover:bg-amber-900/80 text-amber-300 border border-amber-500/40 text-[11px] font-bold transition flex items-center gap-1 cursor-pointer active:scale-95"
                  >
                    <span>👥 『影分身』 Bunshin!</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => audioManager.playJutsuVoice(getVoiceForJutsu(59))}
                    className="px-2 py-1 rounded-lg bg-sky-950/60 hover:bg-sky-900/80 text-sky-300 border border-sky-500/40 text-[11px] font-bold transition flex items-center gap-1 cursor-pointer active:scale-95"
                  >
                    <span>⚡ SFX: Нагаси</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => audioManager.playJutsuVoice(getVoiceForJutsu(173))}
                    className="px-2 py-1 rounded-lg bg-orange-950/60 hover:bg-orange-900/80 text-orange-300 border border-orange-500/40 text-[11px] font-bold transition flex items-center gap-1 cursor-pointer active:scale-95"
                  >
                    <span>🔥 SFX: Пламя</span>
                  </button>
                </div>
              </div>
            </div>

          </div>
        </section>}
        {page==='music' && <section className="prefs-page">
          <div className="prefs-track">
            <Music size={25}/><div><small>{audioState.isPlaying && !audioState.isMuted?'Сейчас играет':'Выбранный трек'}</small>
            <strong>{track?.name || 'Музыка арены'}</strong></div>
            <button type="button" aria-label={audioState.isPlaying && !audioState.isMuted?"Пауза":"Включить музыку"} onClick={()=>audioManager.togglePlay()}>
              {audioState.isPlaying && !audioState.isMuted?<Pause size={19}/>:<Play size={19}/>}
            </button>
          </div>
            {/* Перемотка музыки (Timeline scrubber) */}
            <div className="space-y-2 pt-2 border-t border-white/5 bg-black/40 p-3 rounded-xl border border-white/5">
              <div className="flex justify-between items-center text-xs">
                <span className="font-semibold text-zinc-300 flex items-center gap-1.5">
                  <Music className="w-3.5 h-3.5 text-cyan-400" /> Позиция трека
                </span>
                <span className="font-mono text-cyan-400 font-bold text-xs">
                  {formatTime(audioState.currentTime)} / {formatTime(audioState.duration)}
                </span>
              </div>
              
              <input
                type="range" aria-label="Позиция трека"
                min="0"
                max={audioState.duration > 0 ? audioState.duration : 100}
                step="0.5"
                value={audioState.currentTime || 0}
                disabled={!audioState.duration || audioState.duration <= 0}
                onChange={(e) => audioManager.seek(parseFloat(e.target.value))}
                className="w-full accent-cyan-400 cursor-pointer h-2 bg-zinc-800 rounded-lg disabled:opacity-40"
              />

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-0.5">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => audioManager.playPrevTrack()}
                    className="px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-[11px] font-semibold transition cursor-pointer flex items-center gap-1 border border-white/5 hover:border-cyan-500/40"
                    title="Предыдущий трек"
                  >
                    <SkipBack className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Пред.</span>
                  </button>
                  <button
                    type="button"
                    disabled={!audioState.duration}
                    onClick={() => audioManager.seek(Math.max(0, (audioState.currentTime || 0) - 10))}
                    className="px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 disabled:opacity-40 text-zinc-300 text-[11px] font-semibold transition cursor-pointer flex items-center gap-1"
                  >
                    <span>⏪ -10с</span>
                  </button>
                </div>

                <span className="text-[10px] text-zinc-400 font-medium">
                  {audioState.isPlaying && !audioState.isMuted ? '🎵 Воспроизведение' : '⏸️ Пауза'}
                </span>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={!audioState.duration}
                    onClick={() => audioManager.seek(Math.min(audioState.duration || 0, (audioState.currentTime || 0) + 10))}
                    className="px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 disabled:opacity-40 text-zinc-300 text-[11px] font-semibold transition cursor-pointer flex items-center gap-1"
                  >
                    <span>+10с ⏩</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => audioManager.playNextTrack()}
                    className="px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-[11px] font-semibold transition cursor-pointer flex items-center gap-1 border border-white/5 hover:border-cyan-500/40"
                    title="Следующий трек"
                  >
                    <span>След.</span>
                    <SkipForward className="w-3.5 h-3.5 text-cyan-400" />
                  </button>
                </div>
              </div>
            </div>

            {/* РЕЖИМ ВОСПРОИЗВЕДЕНИЯ (ЗАЦИКЛИТЬ / ПО КРУГУ / В РАЗНОБОЙ) */}
            <div className="space-y-2 pt-1 border-t border-white/5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-zinc-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-cyan-400" /> Воспроизведение
                </span>
                <span className="text-[10px] text-zinc-400 font-mono">
                  {audioState.playbackMode === 'repeat-one' && '🔂 Зациклен один трек'}
                  {audioState.playbackMode === 'repeat-all' && '🔁 Все треки по очереди'}
                  {audioState.playbackMode === 'shuffle' && '🔀 Случайный порядок'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {/* 1. Зациклить один трек */}
                <button
                  type="button"
                  onClick={() => audioManager.setPlaybackMode('repeat-one')}
                  className={`p-2.5 rounded-xl border text-left transition flex items-center gap-2.5 cursor-pointer relative overflow-hidden ${
                    audioState.playbackMode === 'repeat-one'
                      ? 'border-cyan-400 bg-cyan-950/60 shadow-lg shadow-cyan-500/20 ring-1 ring-cyan-400/50'
                      : 'border-white/10 bg-black/40 hover:bg-white/5 text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                    audioState.playbackMode === 'repeat-one' 
                      ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/40' 
                      : 'bg-zinc-800 text-zinc-400'
                  }`}>
                    <Repeat1 className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <span className={`text-xs font-bold block truncate ${
                      audioState.playbackMode === 'repeat-one' ? 'text-cyan-300' : 'text-zinc-200'
                    }`}>
                      Зациклить трек
                    </span>
                    <span className="text-[10px] text-zinc-400 block truncate">
                      Повтор одного трека
                    </span>
                  </div>
                  {audioState.playbackMode === 'repeat-one' && (
                    <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-cyan-400 shadow-sm shadow-cyan-400 animate-pulse" />
                  )}
                </button>

                {/* 2. По кругу треки */}
                <button
                  type="button"
                  onClick={() => audioManager.setPlaybackMode('repeat-all')}
                  className={`p-2.5 rounded-xl border text-left transition flex items-center gap-2.5 cursor-pointer relative overflow-hidden ${
                    audioState.playbackMode === 'repeat-all'
                      ? 'border-amber-400 bg-amber-950/60 shadow-lg shadow-amber-500/20 ring-1 ring-amber-400/50'
                      : 'border-white/10 bg-black/40 hover:bg-white/5 text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                    audioState.playbackMode === 'repeat-all' 
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-400/40' 
                      : 'bg-zinc-800 text-zinc-400'
                  }`}>
                    <Repeat className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <span className={`text-xs font-bold block truncate ${
                      audioState.playbackMode === 'repeat-all' ? 'text-amber-300' : 'text-zinc-200'
                    }`}>
                      По кругу все
                    </span>
                    <span className="text-[10px] text-zinc-400 block truncate">
                      По порядку из списка
                    </span>
                  </div>
                  {audioState.playbackMode === 'repeat-all' && (
                    <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-amber-400 shadow-sm shadow-amber-400 animate-pulse" />
                  )}
                </button>

                {/* 3. Вразнобой (Shuffle) */}
                <button
                  type="button"
                  onClick={() => audioManager.setPlaybackMode('shuffle')}
                  className={`p-2.5 rounded-xl border text-left transition flex items-center gap-2.5 cursor-pointer relative overflow-hidden ${
                    audioState.playbackMode === 'shuffle'
                      ? 'border-purple-400 bg-purple-950/60 shadow-lg shadow-purple-500/20 ring-1 ring-purple-400/50'
                      : 'border-white/10 bg-black/40 hover:bg-white/5 text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                    audioState.playbackMode === 'shuffle' 
                      ? 'bg-purple-500/20 text-purple-300 border border-purple-400/40' 
                      : 'bg-zinc-800 text-zinc-400'
                  }`}>
                    <Shuffle className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <span className={`text-xs font-bold block truncate ${
                      audioState.playbackMode === 'shuffle' ? 'text-purple-300' : 'text-zinc-200'
                    }`}>
                      В разнобой
                    </span>
                    <span className="text-[10px] text-zinc-400 block truncate">
                      Случайный выбор
                    </span>
                  </div>
                  {audioState.playbackMode === 'shuffle' && (
                    <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-purple-400 shadow-sm shadow-purple-400 animate-pulse" />
                  )}
                </button>
              </div>
            </div>

            {/* Выбор трека */}
            <div className="space-y-2 pt-1 border-t border-white/5">
              <span className="text-[11px] font-bold text-zinc-300 uppercase tracking-wider block">
                Список треков
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {AUDIO_TRACKS.map((t) => {
                  const isCurrent = audioState.currentTrackId === t.id;
                  return (
                    <button
                      key={t.id} aria-pressed={isCurrent}
                      type="button"
                      onClick={() => {
                        if (audioManager.isMuted) audioManager.setMuted(false);
                        if (audioManager.volume <= 0.05) audioManager.setVolume(0.5);
                        audioManager.play(t.type, t.id);
                      }}
                      className={`p-2.5 rounded-xl border text-left transition flex items-center justify-between cursor-pointer ${
                        isCurrent
                          ? 'border-cyan-400 bg-cyan-950/50 shadow-sm'
                          : 'border-white/5 bg-black/30 hover:border-white/20'
                      }`}
                    >
                      <div className="min-w-0 pr-2">
                        <span className="text-xs font-bold text-zinc-100 flex items-center gap-1.5 truncate">
                          <span>{t.icon}</span>
                          <span>{t.name}</span>
                        </span>
                        <span className="text-[10px] text-zinc-400 truncate block">
                          {t.desc}
                        </span>
                      </div>
                      {isCurrent && (
                        <span className="w-2 h-2 rounded-full bg-cyan-400 shrink-0 shadow-sm shadow-cyan-400 animate-pulse" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

        </section>}
        {page==='chat' && <section className="prefs-page">
          <Scene settings={settings}>
            <div className="prefs-chat" style={{backgroundColor:panelColor}}>
              <p style={{background:settings.gmBubbleBg,color:settings.gmBubbleText}}>Ведущий · Над ареной сгущается туман.</p>
              <p style={{background:settings.opponentBubbleBg}}>Соперник · Создаю теневого клона.</p>
              <p style={{background:settings.playerBubbleBg}}>Вы · Отступаю к реке.</p>
            </div>
          </Scene>
          {/* 6. ЦВЕТА СООБЩЕНИЙ В ЧАТЕ */}
          <div className="space-y-2.5 border-t border-white/10 pt-4">
            <label className="text-xs font-bold text-zinc-200 uppercase tracking-wider flex items-center gap-2">
              <Palette className="w-4 h-4 text-amber-400" /> Цвета сообщений
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              
              {/* Мой ход */}
              <div className="bg-zinc-900/70 p-3 rounded-xl border border-white/5">
                <span className="text-[11px] text-zinc-300 block mb-1.5 font-semibold">Мой ход</span>
                <div className="flex items-center gap-2">
                  <input
                    type="color" aria-label="Мой ход"
                    value={settings.playerBubbleBg}
                    onChange={(e) => setSettings({ ...settings, playerBubbleBg: e.target.value })}
                    className="w-8 h-8 rounded-lg cursor-pointer bg-transparent border-none"
                  />
                  <span className="text-xs font-mono text-zinc-300">{settings.playerBubbleBg}</span>
                </div>
              </div>

              {/* Ход оппонента */}
              <div className="bg-zinc-900/70 p-3 rounded-xl border border-white/5">
                <span className="text-[11px] text-zinc-300 block mb-1.5 font-semibold">Ход противника</span>
                <div className="flex items-center gap-2">
                  <input
                    type="color" aria-label="Ход противника"
                    value={settings.opponentBubbleBg}
                    onChange={(e) => setSettings({ ...settings, opponentBubbleBg: e.target.value })}
                    className="w-8 h-8 rounded-lg cursor-pointer bg-transparent border-none"
                  />
                  <span className="text-xs font-mono text-zinc-300">{settings.opponentBubbleBg}</span>
                </div>
              </div>

              {/* ИИ Ведущий */}
              <div className="bg-zinc-900/70 p-3 rounded-xl border border-white/5">
                <span className="text-[11px] text-zinc-300 block mb-1.5 font-semibold">Ведущий</span>
                <div className="flex items-center gap-2">
                  <input
                    type="color" aria-label="Ведущий"
                    value={settings.gmBubbleBg}
                    onChange={(e) => setSettings({ ...settings, gmBubbleBg: e.target.value })}
                    className="w-8 h-8 rounded-lg cursor-pointer bg-transparent border-none"
                  />
                  <span className="text-xs font-mono text-zinc-300">{settings.gmBubbleBg}</span>
                </div>
              </div>

            </div>
          </div>

        </section>}
        {page==='network' && <section className="prefs-page">
          <div className="prefs-box space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-500/15 border border-blue-500/40 flex items-center justify-center text-blue-400 shrink-0">
                  <Globe className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-xs sm:text-sm font-bold text-blue-300 uppercase tracking-wide flex items-center gap-2">
                    Сервер игры
                  </h3>
                  <p className="text-[11px] text-zinc-400 mt-0.5">
                    При выборе сервера или применении адреса игра перезагрузится.
                  </p>
                </div>
              </div>

              {/* Бейдж текущего активного адреса */}
              <div className="prefs-address flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-blue-900/40 border border-blue-500/40 text-[11px] font-mono text-blue-200">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>{effectiveBackendUrl.replace(/^https?:\/\//, '')}</span>
              </div>
            </div>

            {/* Быстрые пресеты серверов в 1 клик */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setServerUrlInput(OFFICIAL_ONLINE_SERVER);
                  localStorage.setItem('naruto_server_ip', OFFICIAL_ONLINE_SERVER);
                  setServerUrlSuccess(true);
                  setTimeout(() => window.location.reload(), 600);
                }}
                className="px-3 py-2 rounded-xl bg-blue-600/25 hover:bg-blue-600/40 border border-blue-400/40 hover:border-blue-400 text-left transition flex items-center justify-between cursor-pointer group"
              >
                <div>
                  <div className="text-xs font-bold text-blue-200 flex items-center gap-1.5">
                    <span>🌐 Онлайн-сервер (Render)</span>
                    <span className="text-[9px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-1.5 py-0.2 rounded-full">Основной</span>
                  </div>
                  <div className="text-[10px] text-zinc-400 font-mono mt-0.5 truncate">
                    naruto-rpg-zn0h.onrender.com
                  </div>
                </div>
                <Check className="w-4 h-4 text-blue-300 opacity-60 group-hover:opacity-100 transition" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setServerUrlInput(LOCAL_DEV_SERVER);
                  localStorage.setItem('naruto_server_ip', LOCAL_DEV_SERVER);
                  setServerUrlSuccess(true);
                  setTimeout(() => window.location.reload(), 600);
                }}
                className="px-3 py-2 rounded-xl bg-zinc-800/40 hover:bg-zinc-800/80 border border-white/10 hover:border-zinc-500 text-left transition flex items-center justify-between cursor-pointer group"
              >
                <div>
                  <div className="text-xs font-bold text-zinc-300 flex items-center gap-1.5">
                    <span>💻 Локальный сервер хоста</span>
                  </div>
                  <div className="text-[10px] text-zinc-500 font-mono mt-0.5">
                    http://localhost:4000
                  </div>
                </div>
                <Check className="w-4 h-4 text-zinc-400 opacity-60 group-hover:opacity-100 transition" />
              </button>
            </div>

            {/* Ручной ввод адреса */}
            <div className="flex flex-col sm:flex-row gap-2 pt-1">
              <input
                type="text" aria-label="Адрес сервера"
                placeholder="https://naruto-rpg-zn0h.onrender.com или адрес сервера"
                value={serverUrlInput}
                onChange={(e) => setServerUrlInput(e.target.value)}
                className="flex-1 bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-xs text-zinc-200 focus:outline-none focus:border-blue-500/60 font-mono"
              />
              <button
                type="button"
                onClick={handleSaveServerUrl}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs transition cursor-pointer flex items-center justify-center gap-1.5 shrink-0 shadow-md"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Применить адрес</span>
              </button>
            </div>

            {serverUrlSuccess && (
              <div className="text-[11px] text-emerald-400 flex items-center gap-1 font-mono">
                <CheckCircle2 className="w-3.5 h-3.5" /> Адрес сервера сохранён! Перезагрузка страницы...
              </div>
            )}

            {/* Быстрое скачивание актуальной версии игры с сервера */}
            <div className="pt-2 border-t border-white/5 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] text-zinc-300">
                Архив игры для друзей
              </span>
              <a
                href={`${effectiveBackendUrl}/api/updates/download`}
                download="Naruto_RPG_Игра_для_Друзей.zip"
                target="_blank"
                rel="noreferrer"
                onClick={handleDownloadArchive}
                className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-[11px] transition flex items-center gap-1.5 cursor-pointer shadow-md active:scale-95 disabled:opacity-50"
              >
                <Download className={`w-3.5 h-3.5 ${isDownloadingArchive ? 'animate-bounce' : ''}`} />
                <span>{downloadArchiveSuccess ? 'Скачивание началось' : 'Скачать ZIP'}</span>
              </a>
            </div>
          </div>

        </section>}
      </div>
      <footer className="prefs-footer">
        <button type="button" onClick={handleResetAll} title="Вернуть стандартный фон и цвета">
          <RotateCcw size={15}/>Сбросить оформление
        </button>
        <button className="prefs-save" type="button" onClick={handleSaveAndClose} disabled={savedSuccess}>
          <Check size={17}/>{savedSuccess?'Сохранено':'Сохранить'}
        </button>
      </footer>
    </dialog>
  );
}
