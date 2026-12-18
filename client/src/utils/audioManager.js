import {cue,eyeCue} from './soundscape.mjs';
/**
 * audioManager.js
 * Комплексный звуковой движок боевой арены шиноби:
 * - Фоновый японский лоу-фай и эмбиент для лобби (сякухати, кото, колокольчики)
 * - Напряженная боевая тема с барабанами тайко для сражения
 * - Звуковые эффекты (SFX): складывание печатей, шаринган, гонг, клики
 * - Работает через Web Audio API: 100% автономно, без внешних лагов, кристально чистое звучание!
 */


// Функция надежного разрешения путей к аудио (поддерживает Electron file://, Web, localhost и продакшн)
export function resolveAudioUrl(url) {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('blob:') || url.startsWith('data:')) {
    return url;
  }
  const cleanPath = url.replace(/^(?:\.\/)+/, '').replace(/^\/+/, '');
  if (typeof window !== 'undefined' && window.location) {
    if (window.location.protocol === 'file:') {
      try {
        const baseHref = window.location.href.substring(0, window.location.href.lastIndexOf('/') + 1);
        return new URL(cleanPath, baseHref).href;
      } catch (e) {
        return './' + cleanPath;
      }
    } else {
      try {
        return new URL('/' + cleanPath, window.location.origin).href;
      } catch (e) {
        return '/' + cleanPath;
      }
    }
  }
  return '/' + cleanPath;
}

export const AUDIO_TRACKS = [
  {
    id: 'kaiju_abyss',
    type: 'battle',
    name: '👾 Кайдзю №8: Сезон 1 — Abyss (YUNGBLUD)',
    desc: 'Легендарный Опенинг 1 сезона Кайдзю №8 с мощным оригинальным вокалом!',
    icon: '👾',
    url: 'audio/kaiju_abyss.mp3',
    hasVocals: true
  },
  {
    id: 'kaiju_s2_opening',
    type: 'battle',
    name: '⚡ Кайдзю №8: Сезон 2 — You Can\'t Run From Yourself (AURORA)',
    desc: 'Официальный Опенинг 2 сезона Кайдзю №8 от AURORA!',
    icon: '⚡',
    url: 'audio/kaiju_s2_opening.mp3',
    hasVocals: true
  },
  {
    id: 'kaiju_s2_russian',
    type: 'battle',
    name: '🎙️ Кайдзю №8: Сезон 2 — Опенинг (Русский кавер)',
    desc: 'Превосходная русская кавер-версия опенинга 2 сезона Кайдзю №8 (MarieBibika)!',
    icon: '🇷🇺',
    url: 'audio/kaiju_s2_russian.mp3',
    hasVocals: true
  },
  {
    id: 'mha_the_day',
    type: 'battle',
    name: '💥 Моя Геройская Академия — THE DAY (Porno Graffitti)',
    desc: 'Легендарный Опенинг 1 Моей Геройской Академии с оригинальным вокалом!',
    icon: '⚡',
    url: 'audio/mha_the_day.mp3',
    hasVocals: true
  },
  {
    id: 'mha_you_say_run',
    type: 'battle',
    name: '🔥 Моя Геройская Академия — You Say Run (OST)',
    desc: 'Главный эпичный боевой саундтрек всех битв Академии!',
    icon: '💥',
    url: 'audio/mha_you_say_run.mp3',
    hasVocals: false
  },
  {
    id: 'bc_black_rover',
    type: 'battle',
    name: '🍀 Black Clover — Black Rover (Vickeblanka)',
    desc: 'Опенинг 3 Чёрного Клевера с вокалом! Взрывной рок-драйв',
    icon: '🍀',
    url: 'audio/black_rover.mp3',
    hasVocals: true
  },
  {
    id: 'bc_black_catcher',
    type: 'battle',
    name: '🗡️ Black Clover — Black Catcher (Vickeblanka)',
    desc: 'Опенинг 10 Чёрного Клевера с вокалом! Легендарный эпик',
    icon: '🗡️',
    url: 'audio/black_catcher.mp3',
    hasVocals: true
  },
  {
    id: 'naruto_diver',
    type: 'battle',
    name: '🍥 Naruto Shippuden — Diver (NICO)',
    desc: 'Опенинг 8 Наруто с вокалом (Diver)',
    icon: '🌊',
    url: 'audio/naruto_shippuden_diver.mp3',
    hasVocals: true
  },
  {
    id: 'demon_lord_2099_hollow',
    name: 'Повелитель демонов 2099 — Hollow',
    desc: 'Shiyui · Опенинг',
    icon: '🌃',
    type: 'battle',
    url: 'audio/shiyui_hollow.mp3',
    hasVocals: true
  }
];

class AudioManager {
  constructor() {
    this.ctx = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.masterGain = null;
    this.htmlAudio = null;

    // Состояние
    this.isPlaying = false;
    this.currentMode = 'battle';
    this.currentTrackId = 'mha_the_day'; // По умолчанию Моя Геройская Академия!
    this.playbackMode = 'repeat-all'; // 'repeat-one' | 'repeat-all' | 'shuffle'
    this.volume = 0.50;
    this.sfxVolume = 0.55;
    this.voiceVolume = 0.90;
    this.isMuted = false;
    this.sfxEnabled = true;
    this.voiceEnabled = true;
    this.currentTime = 0;
    this.duration = 0;

    // Таймеры процедурного генератора
    this.loopTimer = null;
    this.activeNodes = [];

    // Одиночный аудиоплеер для голосов и эффектов техник (защита от наложения)
    this.activeVoiceAudio = null;
    this.voiceLastPlayTime = 0;

    // Слушатели изменений для React-компонентов
    this.listeners = new Set();

    // Загрузка сохраненных настроек
    try {
      const savedVol = localStorage.getItem('naruto_music_volume');
      if (savedVol !== null) this.volume = parseFloat(savedVol);

      const savedSfxVol = localStorage.getItem('naruto_sfx_volume');
      if (savedSfxVol !== null) this.sfxVolume = parseFloat(savedSfxVol);

      const savedVoiceVol = localStorage.getItem('naruto_voice_volume');
      if (savedVoiceVol !== null) this.voiceVolume = parseFloat(savedVoiceVol);

      const savedMute = localStorage.getItem('naruto_music_muted');
      if (savedMute !== null) this.isMuted = savedMute === 'true';

      const savedSfx = localStorage.getItem('naruto_sfx_enabled');
      if (savedSfx !== null) this.sfxEnabled = savedSfx !== 'false';

      const savedVoice = localStorage.getItem('naruto_voice_enabled');
      if (savedVoice !== null) this.voiceEnabled = savedVoice !== 'false';

      const savedTrack = localStorage.getItem('naruto_current_track');
      if (savedTrack && AUDIO_TRACKS.some(t => t.id === savedTrack)) {
        this.currentTrackId = savedTrack;
      }

      const savedMode = localStorage.getItem('naruto_playback_mode');
      if (savedMode && ['repeat-one', 'repeat-all', 'shuffle'].includes(savedMode)) {
        this.playbackMode = savedMode;
      }
    } catch (e) {}
  }

  subscribe(callback) {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  notify() {
    this.listeners.forEach(cb => cb({
      isPlaying: this.isPlaying,
      currentMode: this.currentMode,
      currentTrackId: this.currentTrackId,
      playbackMode: this.playbackMode,
      volume: this.volume,
      sfxVolume: this.sfxVolume,
      voiceVolume: this.voiceVolume,
      isMuted: this.isMuted,
      sfxEnabled: this.sfxEnabled,
      voiceEnabled: this.voiceEnabled,
      currentTime: this.currentTime,
      duration: this.duration
    }));
  }

  initAudioContext() {
    if (!this.ctx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return null;
      this.ctx = new AudioContextClass();

      // Мастер-шина
      this.masterGain = this.ctx.createGain();
      this.masterGain.connect(this.ctx.destination);

      // Шина музыки
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.isMuted ? 0 : this.volume;
      this.musicGain.connect(this.masterGain);

      // Шина звуковых эффектов
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxEnabled ? this.sfxVolume : 0;
      this.sfxGain.connect(this.masterGain);

      // Шина голосов техник (Anime Voice Lines)
      this.voiceGain = this.ctx.createGain();
      this.voiceGain.gain.value = this.voiceEnabled ? this.voiceVolume : 0;
      this.voiceGain.connect(this.masterGain);
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    return this.ctx;
  }

  // Включение / выключение воспроизведения
  togglePlay() {
    if (this.isPlaying && !this.isMuted) {
      this.stop();
    } else {
      if (this.isMuted) this.setMuted(false);
      if (this.volume <= 0.05) this.setVolume(0.5);
      this.play(this.currentMode);
    }
  }

  // Запуск музыки (уважая пользовательский статус mute)
  play(mode = 'lobby', trackId = null) {
    this.initAudioContext();

    if (typeof this.volume !== 'number' || isNaN(this.volume) || this.volume <= 0.05) {
      this.volume = 0.65;
      try { localStorage.setItem('naruto_music_volume', '0.65'); } catch (e) {}
    }
    if (this.musicGain) {
      this.musicGain.gain.value = this.isMuted ? 0 : this.volume;
    }

    this.currentMode = mode;
    if (trackId) {
      this.currentTrackId = trackId;
      try { localStorage.setItem('naruto_current_track', trackId); } catch (e) {}
    } else {
      // Автоматический выбор трека под текущий режим
      if (mode === 'battle') {
        if (!this.currentTrackId || this.currentTrackId === 'lobby_konoha' || this.currentTrackId === 'lobby_temple') {
          this.currentTrackId = 'bc_black_rover';
        }
      } else if (mode === 'lobby') {
        if (!this.currentTrackId) {
          this.currentTrackId = 'bc_black_catcher';
        }
      }
    }

    this.stopSynthesizer();
    if (this.htmlAudio) {
      try { this.htmlAudio.pause(); this.htmlAudio = null; } catch (e) {}
    }

    this.isPlaying = true;

    const trackObj = AUDIO_TRACKS.find(t => t.id === this.currentTrackId) || AUDIO_TRACKS[0];

    this.currentTime = this.duration = 0;
    // Если у трека есть MP3-файл (Black Clover / Naruto / MHA с вокалом)
    if (trackObj && trackObj.url) {
      try {
        const resolvedUrl = resolveAudioUrl(trackObj.url);
        const audio = new Audio(resolvedUrl);
        audio.preload = 'auto';
        audio.loop = (this.playbackMode === 'repeat-one');
        audio.volume = this.isMuted ? 0 : this.volume;
        audio.muted = this.isMuted;
        audio.ontimeupdate = () => {
          this.currentTime = audio.currentTime || 0;
          this.duration = audio.duration || 0;
          this.notify();
        };
        audio.onloadedmetadata = () => {
          this.duration = audio.duration || 0;
          this.notify();
        };
        audio.onended = () => {
          this.handleTrackEnded();
        };
        audio.onerror = (e) => {
          if (audio !== this.htmlAudio) return;
          console.warn('[Audio] Error loading audio track:', resolvedUrl, audio.error);
          if (!audio._retried) {
            audio._retried = true;
            // Попытка альтернативного относительного пути
            audio.src = './' + trackObj.url.replace(/^\/+/, '');
            audio.load();
            audio.play().catch(() => this.startBattleSynth());
            return;
          }
          this.startBattleSynth();
        };

        this.htmlAudio = audio;
        const playPromise = audio.play();
        if (playPromise !== undefined) {
          playPromise.catch(err => {
            console.warn('[Audio] HTML5 audio play error:', err);
            // Если браузер заблокировал автовоспроизведение до первого клика — снимем блокировку при первом клике/нажатии
            if (err.name === 'NotAllowedError') {
              const onFirstGesture = () => {
                if (this.isPlaying && this.htmlAudio && this.htmlAudio.paused) {
                  this.htmlAudio.play().catch(() => {});
                }
                window.removeEventListener('click', onFirstGesture);
                window.removeEventListener('keydown', onFirstGesture);
                window.removeEventListener('touchstart', onFirstGesture);
              };
              window.addEventListener('click', onFirstGesture, { once: true, passive: true });
              window.addEventListener('keydown', onFirstGesture, { once: true, passive: true });
              window.addEventListener('touchstart', onFirstGesture, { once: true, passive: true });
            }
          });
        }
      } catch (err) {
        console.warn('[Audio] Failed to initialize Audio element:', err);
      }
    } else {
      this.startBattleSynth();
    }

    this.notify();
  }

  // Обработка окончания трека по выбранному режиму
  handleTrackEnded() {
    if (this.playbackMode === 'repeat-one') {
      if (this.htmlAudio) {
        this.htmlAudio.currentTime = 0;
        this.htmlAudio.play().catch(() => {});
      }
    } else if (this.playbackMode === 'shuffle') {
      this.playNextTrack(true);
    } else {
      // 'repeat-all'
      this.playNextTrack(false);
    }
  }

  // Смена режима воспроизведения ('repeat-one' | 'repeat-all' | 'shuffle')
  setPlaybackMode(mode) {
    if (!['repeat-one', 'repeat-all', 'shuffle'].includes(mode)) return;
    this.playbackMode = mode;
    if (this.htmlAudio) {
      this.htmlAudio.loop = (mode === 'repeat-one');
    }
    try {
      localStorage.setItem('naruto_playback_mode', mode);
    } catch (e) {}
    this.notify();
  }

  // Следующий трек (с учётом режима или принудительно)
  playNextTrack(forceShuffle = null) {
    const shouldShuffle = forceShuffle !== null ? forceShuffle : (this.playbackMode === 'shuffle');
    const currentIndex = AUDIO_TRACKS.findIndex(t => t.id === this.currentTrackId);
    let nextTrack = null;

    if (shouldShuffle) {
      if (AUDIO_TRACKS.length <= 1) {
        nextTrack = AUDIO_TRACKS[0];
      } else {
        const available = AUDIO_TRACKS.filter(t => t.id !== this.currentTrackId);
        nextTrack = available[Math.floor(Math.random() * available.length)];
      }
    } else {
      const nextIdx = (currentIndex + 1) % AUDIO_TRACKS.length;
      nextTrack = AUDIO_TRACKS[nextIdx];
    }

    if (nextTrack) {
      this.play(this.currentMode, nextTrack.id);
    }
  }

  // Предыдущий трек
  playPrevTrack() {
    // Если трек играет дольше 3 секунд, сбрасываем в начало этого же трека
    if (this.htmlAudio && this.htmlAudio.currentTime > 3) {
      this.htmlAudio.currentTime = 0;
      this.currentTime = 0;
      this.notify();
      return;
    }

    const currentIndex = AUDIO_TRACKS.findIndex(t => t.id === this.currentTrackId);
    const prevIdx = (currentIndex - 1 + AUDIO_TRACKS.length) % AUDIO_TRACKS.length;
    const prevTrack = AUDIO_TRACKS[prevIdx];
    if (prevTrack) {
      this.play(this.currentMode, prevTrack.id);
    }
  }

  // Перемотка музыки на указанную секунду
  seek(seconds) {
    if (this.htmlAudio) {
      const target = Math.max(0, Math.min(this.htmlAudio.duration || 0, seconds));
      this.htmlAudio.currentTime = target;
      this.currentTime = target;
      this.notify();
    }
  }

  // Остановка музыки
  stop() {
    this.stopSynthesizer();
    if (this.htmlAudio) {
      try {
        this.htmlAudio.pause();
        this.htmlAudio.currentTime = 0;
      } catch (e) {}
      this.htmlAudio = null;
    }
    this.currentTime = 0;
    this.isPlaying = false;
    this.notify();
  }

  stopSynthesizer() {
    if (this.loopTimer) {
      clearInterval(this.loopTimer);
      this.loopTimer = null;
    }
    this.activeNodes.forEach(node => {
      try { node.stop(); node.disconnect(); } catch (e) {}
    });
    this.activeNodes = [];
  }

  // Установка громкости музыки
  setVolume(val) {
    this.volume = Math.max(0, Math.min(1, val));
    if (this.musicGain) {
      this.musicGain.gain.value = this.isMuted ? 0 : this.volume;
    }
    if (this.htmlAudio) {
      this.htmlAudio.volume = this.isMuted ? 0 : this.volume;
    }
    try { localStorage.setItem('naruto_music_volume', this.volume.toString()); } catch (e) {}
    this.notify();
  }

  // Мутирование
  setMuted(muted) {
    this.isMuted = muted;
    if (this.musicGain) {
      this.musicGain.gain.value = this.isMuted ? 0 : this.volume;
    }
    if (this.htmlAudio) {
      this.htmlAudio.volume = this.isMuted ? 0 : this.volume;
      this.htmlAudio.muted = this.isMuted;
    }
    try { localStorage.setItem('naruto_music_muted', this.isMuted ? 'true' : 'false'); } catch (e) {}
    this.notify();
  }

  // Включение / выключение SFX
  setSfxEnabled(enabled) {
    this.sfxEnabled = enabled;
    if (this.sfxGain) {
      this.sfxGain.gain.value = this.sfxEnabled ? this.sfxVolume : 0;
    }
    try { localStorage.setItem('naruto_sfx_enabled', this.sfxEnabled ? 'true' : 'false'); } catch (e) {}
    this.notify();
  }

  setSfxVolume(val) {
    this.sfxVolume = Math.max(0, Math.min(1, val));
    if (this.sfxGain && this.sfxEnabled) {
      this.sfxGain.gain.value = this.sfxVolume;
    }
    try { localStorage.setItem('naruto_sfx_volume', this.sfxVolume.toString()); } catch (e) {}
    this.notify();
  }

  setVoiceVolume(val) {
    this.voiceVolume = Math.max(0, Math.min(1, val));
    if (this.voiceGain && this.voiceEnabled) {
      this.voiceGain.gain.value = this.voiceVolume;
    }
    try { localStorage.setItem('naruto_voice_volume', this.voiceVolume.toString()); } catch (e) {}
    this.notify();
  }

  setVoiceEnabled(enabled) {
    this.voiceEnabled = Boolean(enabled);
    if (this.voiceGain) {
      this.voiceGain.gain.value = this.voiceEnabled ? this.voiceVolume : 0;
    }
    try { localStorage.setItem('naruto_voice_enabled', this.voiceEnabled ? 'true' : 'false'); } catch (e) {}
    this.notify();
  }

  /**
   * Остановка любого активного звука или голоса техники.
   * Полностью сбрасывает HTML5 Audio и Web SpeechSynthesis, предотвращая наложение звуков.
   */
  stopJutsuVoice() {
    if (this.activeVoiceAudio) {
      try {
        this.activeVoiceAudio.pause();
        this.activeVoiceAudio.currentTime = 0;
        this.activeVoiceAudio.src = '';
      } catch (_) {}
      this.activeVoiceAudio = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch (_) {}
    }
  }

  /**
   * Воспроизведение аутентичного боевого выкрика техники (Anime Voice Line)
   * или чистого звукового эффекта (Pure SFX).
   * Гарантирует абсолютное отсутствие наложений (Singleton audio tracking) и мгновенную смену звуков.
   */
  playJutsuVoice(voiceData) {
    if (!voiceData || !this.voiceEnabled || this.voiceVolume <= 0.01) return;

    // Защита от дребезга при повторных быстрых кликах (менее 90ms)
    const nowTs = Date.now();
    if (nowTs - this.voiceLastPlayTime < 90) return;
    this.voiceLastPlayTime = nowTs;

    // Мгновенно глушим предыдущий голос/эффект перед запуском нового (никаких наложений!)
    this.stopJutsuVoice();

    this.initAudioContext();
    const voiceVol = Math.max(0, Math.min(1, this.voiceVolume * 1.15));

    // СЛОЙ 1: Воспроизведение студийного аудиофайла (сэйю или чистый SFX)
    if (voiceData.audioUrl) {
      try {
        const fullUrl = resolveAudioUrl(voiceData.audioUrl);
        const audio = new window.Audio(fullUrl);
        audio.volume = voiceVol;
        this.activeVoiceAudio = audio;

        audio.onended = () => {
          if (this.activeVoiceAudio === audio) {
            this.activeVoiceAudio = null;
          }
        };
        audio.onerror = () => {
          if (this.activeVoiceAudio === audio) {
            this.activeVoiceAudio = null;
          }
        };

        const playPromise = audio.play();
        if (playPromise !== undefined) {
          playPromise.catch((err) => {
            console.warn('[Audio] Audio playback failed:', voiceData.key, err);
            if (this.activeVoiceAudio === audio) {
              this.activeVoiceAudio = null;
            }
            if (voiceData.type !== 'sfx') {
              this.fallbackJapaneseSpeech(voiceData, voiceVol);
            }
          });
          return;
        }
      } catch (e) {
        if (voiceData.type !== 'sfx') {
          this.fallbackJapaneseSpeech(voiceData, voiceVol);
        }
        return;
      }
    } else if (voiceData.type !== 'sfx') {
      this.fallbackJapaneseSpeech(voiceData, voiceVol);
    }
  }

  /**
   * СЛОЙ 2 & 3: Запасной японский речевой синтезатор + Кинематографичный саб-бас чакры
   * Гарантирует живой голос на японском языке без визгливых электронных писков
   */
  fallbackJapaneseSpeech(voiceData, volume = 0.8) {
    // 1. Кинематографический саб-басовый толчок чакры (глубокий низ 45-55 Гц)
    this.playChakraSubImpact(voiceData.element);

    // 2. Японский речевой синтез (Web Speech Synthesis API)
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const textToSpeak = voiceData.kanji 
          ? voiceData.kanji.replace(/[『』]/g, '') 
          : (voiceData.romaji || voiceData.jutsuName);

        const utterance = new SpeechSynthesisUtterance(textToSpeak);
        
        // Поиск японского голоса
        const voices = window.speechSynthesis.getVoices();
        const jaVoice = voices.find(v => v.lang.startsWith('ja') || v.lang === 'ja_JP' || v.name.includes('Japanese'));
        if (jaVoice) {
          utterance.voice = jaVoice;
          utterance.lang = 'ja-JP';
        } else {
          utterance.lang = 'ja-JP';
        }

        // Интонационная настройка под характер персонажа
        const charName = String(voiceData.character || '').toLowerCase();
        if (charName.includes('наруто') || charName.includes('рок ли') || charName.includes('гай')) {
          utterance.pitch = 1.25;
          utterance.rate = 1.15;
        } else if (charName.includes('саске') || charName.includes('итачи') || charName.includes('пейн') || charName.includes('мадара')) {
          utterance.pitch = 0.85;
          utterance.rate = 0.95;
        } else {
          utterance.pitch = 1.0;
          utterance.rate = 1.05;
        }

        utterance.volume = Math.min(1, volume * 1.2);
        window.speechSynthesis.speak(utterance);
      } catch (e) {
        console.warn('[Audio] Speech synthesis fallback error:', e);
      }
    }
  }


  playChakraSubImpact() {
    if (this.ctx && this.voiceGain && this.voiceEnabled) cue(this.ctx,this.voiceGain,'impact');
  }

  startLobbySynth(){ this.startScore('lobby'); }
  startBattleSynth(){ this.startScore('battle'); }
  startScore(mode) {
    if(!this.ctx || !this.isPlaying || this.currentMode!==mode) return;
    this.stopSynthesizer();
    let beat=0;
    const notes=[146.83,220,261.63,196,164.81,146.83,110,130.81];
    this.loopTimer=setInterval(()=>{
      if(!this.isPlaying || this.currentMode!==mode)return;
      const key=mode==='battle' && beat%2===0?'drum':'pluck:'+notes[Math.floor(beat/(mode==='battle'?2:1))%notes.length];
      this.activeNodes.push(cue(this.ctx,this.musicGain,key));
      if(this.activeNodes.length>6)this.activeNodes.shift();
      beat++;
    },mode==='battle'?540:1600);
  }

  playSfx(type) {
    if(!this.sfxEnabled)return;
    if(type==='eye')return this.playEyeSound();
    const ctx=this.initAudioContext();
    if(!ctx)return;
    if(this.lastCue===type && ctx.currentTime-this.lastTime<.09)return;
    this.lastCue=type;
    this.lastTime=ctx.currentTime;
    this.effects??=[];
    if(this.effects.length>=4)this.effects.shift().stop();
    this.effects.push(cue(ctx,this.sfxGain,type));
  }
  playTempleBell(){this.playSfx('temple_bell');}
  playNotificationBell(){this.playSfx('notification');}
  playEyeSound(id='sharingan_3',family,pattern) {
    if(!this.sfxEnabled)return;
    const ctx=this.initAudioContext();
    if(!ctx)return;
    this.eyeSource?.stop();
    this.eyeSource=cue(ctx,this.sfxGain,eyeCue(id,family,pattern));
  }
}
export const audioManager=new AudioManager();
