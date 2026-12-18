import {SearchBox,NoResults,clean} from './ShinobiPanel';
import React, { useState, useRef } from 'react';
import { 
  X, Check, Lock, Upload, Image, Sparkles, Award, Shield, RefreshCw, Scan, ChevronLeft, ChevronRight
} from 'lucide-react';
import { 
  PLAYER_FRAMES, 
  getPlayerFrameById, 
  isDeveloperAccount 
} from '../data/playerFramesData';
import { Frame3D } from './common/Artifact3D';
import { audioManager } from '../utils/audioManager';

function FrameInspector({ initialId, avatar, onClose }) {
  const dialog = useRef(null);
  const [index, setIndex] = useState(() => Math.max(0, PLAYER_FRAMES.findIndex(frame => frame.id === initialId)));
  const [zoom, setZoom] = useState(100);
  const frame = PLAYER_FRAMES[index];
  const turn = direction => {
    setIndex(i => (i + direction + PLAYER_FRAMES.length) % PLAYER_FRAMES.length);
    setZoom(100);
  };
  React.useEffect(() => {
    const node = dialog.current;
    node.showModal();
    return () => node.close();
  }, []);
  return (
    <dialog ref={dialog} aria-label="Осмотр наградных рамок"
      className="m-auto w-[min(95vw,44rem)] max-h-[94dvh] overflow-auto rounded-3xl bg-zinc-950 text-zinc-100 border border-white/15 backdrop:bg-black/85"
      onCancel={event => { event.preventDefault(); onClose(); }}
      onKeyDown={event => {
        event.stopPropagation();
        if (event.target.tagName === 'INPUT') return;
        if (event.key === 'ArrowLeft') turn(-1);
        if (event.key === 'ArrowRight') turn(1);
      }}>
      <header className="flex items-center justify-between p-4 sm:px-6 border-b border-white/10">
        <div aria-live="polite">
          <span className="font-mono text-xs tracking-widest" style={{color:frame.rarityColor}}>
            РАМКИ · {index+1} / {PLAYER_FRAMES.length}
          </span>
          <h3 className="font-bold text-lg">{frame.name}</h3>
        </div>
        <button type="button" aria-label="Закрыть осмотр" className="rounded-full p-3 hover:bg-white/10" onClick={onClose}><X size={20} /></button>
      </header>
      <div className="relative overflow-hidden flex justify-center items-center"
        style={{ background:`radial-gradient(circle, ${frame.rarityColor}40, transparent 68%)` }}>
        <button type="button" aria-label="Предыдущая рамка" className="absolute left-2 p-2 sm:p-3 rounded-full bg-black/75 hover:bg-zinc-800 z-10" onClick={() => turn(-1)}><ChevronLeft /></button>
        <div data-relic-zone="" className="flex items-center justify-center w-full h-[min(85vw,55vh,34rem)] touch-none cursor-grab">
          <div style={{transform:`scale(${zoom/100})`}} className="transition-transform motion-reduce:transition-none">
            <Frame3D frame={frame} avatarContent={avatar} maxTilt={22}
              sizeClass="w-[min(33vw,22vh,14rem)] aspect-square [&_span]:text-6xl" />
          </div>
        </div>
        <button type="button" aria-label="Следующая рамка" className="absolute right-2 p-2 sm:p-3 rounded-full bg-black/75 hover:bg-zinc-800 z-10" onClick={() => turn(1)}><ChevronRight /></button>
      </div>
      <footer className="p-4 sm:px-6 border-t border-white/10 text-sm">
        <label className="flex gap-4 items-center">
          Масштаб
          <input className="min-w-0 flex-1 accent-amber-400" type="range" min="80" max="185" step="5" value={zoom} onChange={event => setZoom(Number(event.target.value))} />
          <span className="font-mono w-12 text-right">{zoom}%</span>
        </label>
        <p className="mt-3 text-zinc-300">{frame.requirementText}</p>
      </footer>
    </dialog>
  );
}

export default function AvatarFrameSelectorModal({
  isOpen,
  onClose,
  currentAvatar,
  currentFrameId,
  userProfile,
  currentAccount,
  onSaveCustomization,
  onSaveProfile
}) {
  const profileToUse = userProfile || currentAccount;
  const initialAvatar = currentAvatar || profileToUse?.avatar || '🍥';
  const initialFrameId = currentFrameId || profileToUse?.frameId || 'frame_academy';
  const [selectedAvatar, setSelectedAvatar] = useState(initialAvatar);
  const [selectedFrameId, setSelectedFrameId] = useState(initialFrameId);
  const [inspectId, setInspectId] = useState(null);
  const [activeCategory, setActiveCategory] = useState('all');
  const [customImageError, setCustomImageError] = useState('');
  const fileInputRef = useRef(null);
  const [query,setQuery]=useState('');
  const [access,setAccess]=useState('');
  const reset=()=>{setQuery('');setAccess('');setActiveCategory('all');};
  // Синхронизация при открытии модального окна
  React.useEffect(() => {
    if (isOpen) {
      const av = currentAvatar || userProfile?.avatar || currentAccount?.avatar || '🍥';
      const fr = currentFrameId || userProfile?.frameId || currentAccount?.frameId || 'frame_academy';
      setSelectedAvatar(av);
      setSelectedFrameId(fr);
      setInspectId(null);
    }
  }, [isOpen, currentAvatar, currentFrameId, userProfile?.avatar, userProfile?.frameId, currentAccount?.avatar, currentAccount?.frameId]);

  if (!isOpen) return null;

  const isDev = isDeveloperAccount(userProfile?.email || currentAccount?.email);
  const activeFrame = getPlayerFrameById(selectedFrameId, userProfile || currentAccount);
  const unlocked=frame=>frame.isCreatorExclusive ? isDev : Boolean(frame.checkUnlocked(profileToUse));
  const frames=PLAYER_FRAMES.filter(frame=>
    (activeCategory==='all' || (frame.category || 'pvp')===activeCategory) &&
    (!access || unlocked(frame)===(access==='open')) &&
    clean([frame.name, frame.badge, frame.requirementText].join(' ')).includes(clean(query))
  );
  const dirty=initialAvatar!==selectedAvatar || selectedFrameId!==initialFrameId;
  // Обработка загрузки файла с картинкой
  const handleFileUpload = (e) => {
    setCustomImageError('');
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setCustomImageError('Пожалуйста, выберите файл изображения (PNG, JPG, WebP)!');
      return;
    }

    if (file.size > 8 * 1024 * 1024) {
      setCustomImageError('Файл слишком большой! Максимальный размер: 8 МБ.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new window.Image();
      img.onload = () => {
        // Оптимизируем размер через canvas до 256x256 для идеальной скорости и сохранения
        const canvas = document.createElement('canvas');
        const size = 256;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');

        // Квадратный кроп по центру
        const minSide = Math.min(img.width, img.height);
        const startX = (img.width - minSide) / 2;
        const startY = (img.height - minSide) / 2;

        ctx.drawImage(img, startX, startY, minSide, minSide, 0, 0, size, size);
        const dataUrl = canvas.toDataURL('image/webp', 0.88);

        setSelectedAvatar(dataUrl);
        audioManager.playSfx('seal');
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  };

  const handleSave = () => {
    if (selectedFrameId!==initialFrameId && (activeFrame.id!==selectedFrameId || !unlocked(activeFrame))) return;
    audioManager.playSfx('lock');
    const saveFn = onSaveCustomization || onSaveProfile;
    if (saveFn) {
      saveFn({
        avatar: selectedAvatar,
        frameId: selectedFrameId
      });
    }
    onClose();
  };

  // Рендеринг содержимого аватара (эмодзи или картинка)
  const renderAvatarContent = (av) => {
    if (!av) return <span className="text-2xl">🍥</span>;
    if (av.startsWith('data:') || av.startsWith('http://') || av.startsWith('https://') || av.startsWith('/') || av.startsWith('./') || av.startsWith('blob:')) {
      return (
        <img 
          src={av} 
          alt="Avatar" 
          className="w-full h-full object-cover"
        />
      );
    }
    return <span className="text-2xl sm:text-3xl">{av}</span>;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-3 sm:p-5 select-none animate-fadeIn">
      {inspectId && <FrameInspector initialId={inspectId} avatar={renderAvatarContent(selectedAvatar)} onClose={() => setInspectId(null)} />}
      <div className="sn-sheet sn-frames w-full max-w-5xl rounded-3xl border border-white/10 bg-zinc-950/98 p-4 sm:p-6 shadow-2xl text-zinc-100 flex flex-col max-h-[92vh] overflow-hidden">
        
        {/* ШАПКА */}
        <div className="flex items-center justify-between border-b border-white/10 pb-4 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 text-xl shadow-inner">
              <Sparkles className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-black tracking-wide text-zinc-100 uppercase">
                  Облик шиноби
                </h2>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40">
                  Аватар и рамка
                </span>
              </div>
              <p className="text-[11px] text-zinc-400 mt-0.5">
                Примеряй рамки перед сохранением. Значок в углу открывает 3D-просмотр.
              </p>
            </div>
          </div>

          <button 
            type="button"
            onClick={onClose} 
            className="p-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white transition cursor-pointer border border-white/5"
            title="Закрыть"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* ТЕЛО МОДАЛКИ */}
        <div className="flex-1 overflow-y-auto py-4 space-y-6 scrollbar-thin">
          
          {/* БЛОК ЖИВОГО ПРЕДПРОСМОТРА */}
          <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-r from-zinc-900 via-zinc-950 to-zinc-900 border border-white/10 flex flex-col sm:flex-row items-center justify-between gap-6 shadow-xl">
            <div className="flex items-center gap-6 sm:gap-8 min-w-0">
              {/* Живой 3D-рендер рамки с аватаром на подиуме - просторный контейнер с запасом под крылья */}
              <div className="w-32 h-32 sm:w-36 sm:h-36 shrink-0 flex items-center justify-center relative overflow-visible">
                <Frame3D
                  frame={activeFrame}
                  avatarContent={renderAvatarContent(selectedAvatar)}
                  sizeClass="w-16 h-16 sm:w-18 sm:h-18"
                  interactive={true}
                  idleFloat={true}
                  maxTilt={18}
                />
              </div>

              <div className="space-y-1">
                <span className="text-[10px] font-mono text-zinc-400 block uppercase tracking-wider">
                {dirty?'Примерка':'Текущий облик'}
                </span>
                <h3 className="text-base sm:text-lg font-black text-white flex items-center gap-2">
                  <span>{userProfile?.name || 'Шиноби Листа'}</span>
                </h3>
                <div className="flex flex-wrap items-center gap-2 mt-1">
                  <span 
                    className="text-xs font-bold px-2.5 py-0.5 rounded-full border shadow-sm"
                    style={{ 
                      borderColor: `${activeFrame.rarityColor}80`, 
                      color: activeFrame.rarityColor, 
                      backgroundColor: `${activeFrame.rarityColor}18` 
                    }}
                  >
                    Рамка: {activeFrame.name}
                  </span>
                  {selectedAvatar.startsWith('data:') && (
                    <span className="text-[10px] font-mono bg-cyan-950 text-cyan-300 border border-cyan-500/40 px-2.5 py-0.5 rounded-full">
                      Своя картинка
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-2 w-full sm:w-auto">
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileUpload} 
                accept="image/*" 
                className="hidden" 
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold text-xs transition flex items-center justify-center gap-2 shadow-md shadow-cyan-600/30 cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                <span>Загрузить аватар</span>
              </button>

              {selectedAvatar?.startsWith('data:') && (
                <button
                  type="button"
                  onClick={() => {
                    audioManager.playSfx('click');
                    setSelectedAvatar('🍥');
                  }}
                  className="w-full sm:w-auto px-3.5 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white text-xs font-bold transition flex items-center justify-center gap-1.5 border border-white/10 cursor-pointer"
                  title="Сбросить загруженную картинку"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-zinc-400" />
                  <span>Сбросить</span>
                </button>
              )}
            </div>
          </div>

          {customImageError && (
            <div className="p-3 rounded-xl bg-red-950/60 border border-red-500/40 text-xs text-red-300">
              {customImageError}
            </div>
          )}

          {/* 2. Коллекция рамок */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-1">
              <span className="text-xs font-bold text-zinc-300 uppercase font-mono flex items-center gap-1.5">
                <Award className="w-4 h-4 text-amber-400" />
                <span>Коллекция рамок</span>
              </span>
              <span className="text-[10px] text-amber-400 font-mono font-bold bg-amber-500/10 px-2.5 py-1 rounded-full border border-amber-500/30">
                Открыто {PLAYER_FRAMES.filter(unlocked).length} из {PLAYER_FRAMES.length}
              </span>
            </div>

            <div className="sn-tools">
              <SearchBox label="Название или условие" value={query} change={setQuery}/>
              <select value={access} onChange={e=>setAccess(e.target.value)} aria-label="Доступность рамки">
                <option value="">Все рамки</option><option value="open">Открытые</option><option value="closed">Закрытые</option>
              </select>
            </div>
            <div className="flex flex-wrap items-center gap-2 pb-1">
              {[
                {id:'all',label:'Все категории'}, {id:'elements',label:'Стихии'}, {id:'legends',label:'Легенды'}, {id:'pvp',label:'PvP'}, {id:'ai',label:'ИИ'}, {id:'special',label:'Особые'}
              ].map(cat => (
                <button
                  key={cat.id}
                  type="button"
                  aria-pressed={activeCategory === cat.id}
                  onClick={() => {
                    audioManager?.playSfx?.('click');
                    setActiveCategory(cat.id);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer border ${
                    activeCategory === cat.id
                      ? 'bg-amber-500/20 text-amber-300 border-amber-500/50 shadow-md'
                      : 'bg-zinc-900/80 text-zinc-400 hover:text-white border-white/5 hover:border-white/10'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {!frames.length && <NoResults reset={reset}/>}
              {frames.map(frame=>{
                const isUnlocked=unlocked(frame);
                const isEquipped = initialFrameId===frame.id;
                const isSelected = selectedFrameId === frame.id;

                return (
                  <div
                    key={frame.id}
                    onClick={() => {
                      if (!isUnlocked) return setInspectId(frame.id);
                      audioManager.playSfx('click');
                      setSelectedFrameId(frame.id);
                    }}
                    className={`p-4 rounded-3xl border transition-all duration-300 relative flex flex-col justify-between group cursor-pointer ${
                      isEquipped && isSelected
                        ? 'bg-gradient-to-b from-zinc-900 via-amber-950/40 to-zinc-900 border-amber-400 ring-2 ring-amber-400/50 shadow-xl shadow-amber-500/10'
                        : isSelected
                        ? 'bg-zinc-900 border-amber-400/80 ring-1 ring-amber-400/40 shadow-lg'
                        : isUnlocked
                        ? 'bg-zinc-900/80 border-white/10 hover:border-amber-400/50 hover:bg-zinc-900 shadow-md hover:shadow-lg hover:-translate-y-0.5'
                        : 'bg-zinc-950/80 border-white/5 hover:border-white/25'
                    }`}
                  >
                    <button type="button" className="absolute top-3 right-3 z-20 rounded-full p-2 bg-black/75 border border-white/15 text-zinc-200 hover:text-amber-300"
                      aria-label={`Осмотреть рамку «${frame.name}»`} title="Рассмотреть в 3D"
                      onClick={event => { event.stopPropagation(); setInspectId(frame.id); }}>
                      <Scan size={18} />
                    </button>
                    {/* 1. Подиум 3D-рамки сверху с безопасным пространством под 3D-элементы */}
                    <div className="w-full h-32 flex items-center justify-center relative overflow-visible my-1 select-none">
                      {/* Мягкое фоновое сияние под цвет редкости */}
                      <div 
                        className="absolute w-28 h-28 rounded-full blur-2xl opacity-20 pointer-events-none transition-opacity duration-300 group-hover:opacity-40"
                        style={{ backgroundColor: frame.rarityColor }}
                      />
                      <Frame3D
                        frame={frame}
                        avatarContent={renderAvatarContent(selectedAvatar)}
                        sizeClass="w-14 h-14 sm:w-16 sm:h-16"
                        interactive={true}
                        idleFloat={isSelected || isEquipped}
                        maxTilt={15}
                      />
                    </div>

                    {/* 2. Текстовый информационный блок внизу — на всю ширину карточки, БЕЗ ОБРЕЗКИ И НАЛОЖЕНИЙ! */}
                    <div className="w-full space-y-2 mt-2 pt-3 border-t border-white/10">
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="text-sm font-black text-white leading-snug">
                          {frame.name}
                        </h4>
                        {frame.isCreatorExclusive ? (
                          <span className="text-[9px] font-mono font-black uppercase px-2 py-0.5 rounded bg-yellow-500/20 text-yellow-300 border border-yellow-500/40 shadow-sm shrink-0">
                            👑 Творец
                          </span>
                        ) : (
                          <span 
                            className="text-[10px] font-bold px-2 py-0.5 rounded shrink-0 border"
                            style={{ 
                              color: frame.rarityColor, 
                              borderColor: `${frame.rarityColor}50`,
                              backgroundColor: `${frame.rarityColor}15`
                            }}
                          >
                            {frame.rarity}
                          </span>
                        )}
                      </div>

                      {/* Условие получения — полный разборчивый текст */}
                      <p className="text-xs text-zinc-300 font-sans leading-relaxed min-h-[32px]">
                        {frame.requirementText}
                      </p>

                      {/* Прогресс и кнопка надеть */}
                      <div className="pt-2 flex items-center justify-between gap-2 border-t border-white/5">
                        <span className={`text-xs font-mono ${isUnlocked ? 'text-emerald-400 font-bold' : 'text-zinc-400'}`}>
                          {frame.progressText(profileToUse)}
                        </span>

                          {isUnlocked ? (
                            isSelected ? (
                            <span className="text-xs font-bold text-amber-300 bg-amber-950/70 px-3 py-1 rounded-full border border-amber-500/50 flex items-center gap-1.5 shadow-md">
                                <Check className="w-4 h-4"/> {isEquipped?'Надето':'Выбрано'}
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                audioManager.playSfx('seal');
                                setSelectedFrameId(frame.id);
                              }}
                              className="text-xs font-bold text-zinc-100 hover:text-white bg-amber-600 hover:bg-amber-500 px-3.5 py-1 rounded-full border border-amber-400/50 transition-all duration-200 cursor-pointer shadow-md hover:scale-105 active:scale-95"
                            >Примерить
                            </button>
                          )
                        ) : (
                          <span className="text-xs font-mono text-zinc-500 flex items-center gap-1.5 bg-zinc-950/90 px-2.5 py-1 rounded-full border border-white/5">
                            <Lock className="w-3.5 h-3.5 text-zinc-600" /> Закрыто
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

        </div>

        {/* ФУТЕР С КНОПКОЙ СОХРАНЕНИЯ */}
        <div className="border-t border-white/10 pt-4 flex items-center justify-between gap-3 shrink-0">
          <div className="sn-selection">
            <button className="sn-btn" title="Посмотреть выбранную рамку в 3D" onClick={()=>setInspectId(selectedFrameId)}>
              <Scan size={16}/>{activeFrame.name}
            </button>
            {dirty && <button className="sn-btn" onClick={()=>{setSelectedFrameId(initialFrameId);setSelectedAvatar(initialAvatar);}}>Отменить</button>}
          </div>

          <button
            type="button"
            onClick={handleSave}
            className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-600 to-orange-500 hover:from-amber-500 hover:to-orange-400 text-white font-black text-xs transition shadow-lg shadow-amber-600/30 cursor-pointer active:scale-95"
          >
            Сохранить облик
          </button>
        </div>

      </div>
    </div>
  );
}
