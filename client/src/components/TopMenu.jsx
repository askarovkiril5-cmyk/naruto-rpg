import {rankCaption} from '../data/shinobiRanksData';
import React, { useState, useEffect } from 'react';
import { 
  BookOpen, Scroll, UserCheck, Settings, Swords, LogIn, Menu, X, ChevronRight,
  Maximize2, Minimize2, UserPlus, FileText, Award, Mail, Users, Trophy,
  Volume2, VolumeX, SkipForward, Megaphone, Palette, RadioTower, Shield
} from 'lucide-react';
import { audioManager, AUDIO_TRACKS } from '../utils/audioManager';
import { isDeveloperAccount } from '../data/playerFramesData';
import DojutsuBadgeMini from './DojutsuBadgeMini';
import EyeActivationOverlay from './EyeActivationOverlay';

export default function TopMenu({ onAppearance,battle, activeTool, 
  onOpenRules, 
  onOpenJutsu, 
  onOpenArsenal, 
  onToggleProfile, 
  onOpenCreator,
  onOpenChronicle,
  onOpenSettings,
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
  playerName = 'Шиноби',
  onOpenAccountModal,
  currentAccount,
  activeTitle,
  unreadMailCount = 0,
  hasUpdateBadge = false,
  userProfile,
  hasProfile,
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

  const readSavedNinja = () => {
    try {
      return JSON.parse(localStorage.getItem('naruto_custom_ninja')) || null;
    } catch {
      return null;
    }
  };
  const [savedNinja, setSavedNinja] = useState(readSavedNinja);

  useEffect(() => {
    const syncCustomNinja = () => setSavedNinja(readSavedNinja());
    window.addEventListener('storage', syncCustomNinja);
    window.addEventListener('naruto_custom_ninja_updated', syncCustomNinja);
    syncCustomNinja();
    return () => {
      window.removeEventListener('storage', syncCustomNinja);
      window.removeEventListener('naruto_custom_ninja_updated', syncCustomNinja);
    };
  }, [userProfile?.dojutsuId, hasProfile]);

  const rawEyeId = userProfile?.dojutsuId || savedNinja?.dojutsuList?.[0] || savedNinja?.dojutsuId || (
    savedNinja?.dojutsu && !savedNinja.dojutsu.includes('auto') && !savedNinja.dojutsu.includes('none')
      ? savedNinja.dojutsu.split(' + ')[0]
      : 'sharingan_3'
  );
  const activeDojutsuId = (rawEyeId === 'auto' || rawEyeId === 'none') ? 'sharingan_3' : rawEyeId;

  const dialog = React.useRef(null);
  const canBroadcast = isDeveloperAccount(userProfile?.email) || isDeveloperAccount(currentAccount?.email);
  const account = currentAccount?.email || userProfile?.email;
  const playing = audioState.isPlaying && !audioState.isMuted;
  const mailBadge = hasUpdateBadge ? 'Патч' : unreadMailCount > 0 ? unreadMailCount : null;
  const openProfile = onOpenPersonalProfile || onOpenRanks;
  const track = AUDIO_TRACKS.find(t => t.id === audioState.currentTrackId)?.name;

  // Native modal provides focus containment, Esc and return to the menu button.
  const [collapsed,setCollapsed]=useState(false);
  const [mobile, setMobile] = useState(() => window.matchMedia('(max-width: 900px)').matches);
  useEffect(() => {
    const query = window.matchMedia('(max-width: 900px)');
    const resize = () => setMobile(query.matches);
    query.addEventListener('change', resize);
    return () => query.removeEventListener('change', resize);
  }, []);

  function launch(action) {
    dialog.current?.close();
    action?.();
  }

  function entry(Icon, name, action, { badge, active, hint, attention } = {}) {
    if (!action) return null;
    return (
      <button type="button" className="rail-entry" title={hint || name}
        data-active={active || undefined} onClick={() => launch(action)}>
        <Icon size={17} aria-hidden="true" />
        <span>{name}</span>
        {badge != null && <b data-alert={attention || undefined}>{badge}</b>}
      </button>
    );
  }

  const panel = (
    <nav className="rail-body" aria-label="Меню шиноби">
      <div className="rail-name">
        <span aria-hidden="true">忍</span>
        <div>Коноха<small>Арена шиноби</small></div>
        {mobile && <button type="button" aria-label="Закрыть меню" onClick={() => dialog.current?.close()}><X /></button>}
      </div>
      <div className="rail-scroll">
        <button type="button" className="rail-profile" onClick={() => launch(openProfile)}
          title={activeTitle || rankCaption(userProfile) || 'Профиль шиноби'}>
          <span className="flex items-center justify-between"><strong className="truncate">{playerName || 'Шиноби'}</strong><ChevronRight size={16}/></span>
          <span className="block truncate">{activeTitle || rankCaption(userProfile) || 'Студент Академии'}</span>
          <progress max="100" value={userProfile?.progressPercent || 0} aria-label="Прогресс уровня" />
          <span className="flex justify-between"><b>Ур. {userProfile?.level || 1}</b> {userProfile?.currentXpInLevel || 0} / {userProfile?.xpRequiredForNextLevel || 400} XP</span>
        </button>
        {!account && entry(LogIn, 'Войти в аккаунт', () => onOpenAccountModal ? onOpenAccountModal('login') : openProfile?.())}
        {entry(Mail, 'Почта', onOpenMail, { badge: mailBadge, attention: true, hint: hasUpdateBadge ? 'Доступно обновление' : 'Почта Конохи' })}
        {entry(RadioTower, 'Коридор', onOpenDeveloperCorridor, { active: isCorridorActive, badge: isCorridorActive ? 'Вкл' : null, hint: 'Подключение к чату Antigravity' })}
        {canBroadcast && entry(Megaphone, 'Оповещения', onOpenDeveloperBroadcast)}
        <h2>Сражение</h2>
        {entry(BookOpen, 'Правила', onOpenRules)}
        {entry(Scroll, 'Книга техник', onOpenJutsu)}
        {entry(Swords, 'Арсенал', onOpenArsenal, {active: isArsenalOpen, badge: arsenalCount + '/30'})}
        {entry(FileText, 'Летопись боя', onOpenChronicle)}
        <h2>Шиноби</h2>
        {entry(UserPlus, 'Мой шиноби', onOpenCreator)}
        {entry(Palette,'Внешность',onAppearance)}
        {entry(UserCheck, hasProfile ? 'Досье боя' : 'Профиль', hasProfile ? onToggleProfile : openProfile, {active: isProfileOpen})}
        <button className="rail-entry" type="button" onClick={() => launch(() => setIsEyeOverlayOpen(true))}>
          <DojutsuBadgeMini dojutsuId={activeDojutsuId} size={18} />
          Додзюцу
          <b>3D</b>
        </button>
        {entry(Palette, 'Облик', onOpenCustomization)}
        {entry(Award, 'Ранги', onOpenRanks)}
        {entry(Trophy, 'Титулы', onOpenTitles)}
        <h2>Деревня</h2>
        {entry(Users, 'Друзья', onOpenFriends)}
        {entry(Shield, userProfile?.clanName || 'Клан', onOpenClan)}
      </div>
      <div className="rail-tools">
        <div className="rail-track">
          <button type="button" onClick={() => audioManager.togglePlay()} title={playing ? 'Пауза' : 'Включить музыку'} aria-pressed={playing}>
            {playing ? <Volume2 size={16} /> : <VolumeX size={16} />}
            <span className="truncate">{track?.replace(/^[^\s]+\s/, '') || 'Музыка'}</span>
          </button>
          <button type="button" onClick={() => audioManager.playNextTrack()} title="Следующий трек"><SkipForward size={15}/></button>
        </div>
        <div className="flex items-center">
          {entry(Settings, 'Настройки', onOpenSettings)}
          {onToggleFullscreen && <button type="button" onClick={onToggleFullscreen} title={isFullscreen ? 'В окно' : 'На весь экран'}>
            {isFullscreen ? <Minimize2 size={16}/> : <Maximize2 size={16}/>}
          </button>}
        </div>
      </div>
    </nav>
  );

  return (
    <>
      {mobile || battle ? (
        <>
          {battle ? <nav className="war-rail" data-folded={collapsed} aria-label="Инструменты боя">
            <button title="Меню" onClick={()=>dialog.current?.showModal()}><Menu/><span>Меню</span></button>
            {[[Scroll,'Правила',onOpenRules],[BookOpen,'Книга техник',onOpenJutsu],[Swords,'Арсенал',onOpenArsenal]].map(([Icon,title,act])=>
              <button key={title} title={title} aria-label={title} aria-pressed={activeTool===title} onClick={act}><Icon/><span>{title}</span></button>)}
            <button className="war-fold" aria-expanded={!collapsed} title={collapsed?'Развернуть панель':'Свернуть панель'} onClick={()=>setCollapsed(v=>!v)}><ChevronRight/></button>
          </nav> : <nav className="arena-quickbar glass-panel" aria-label="Быстрые действия">
            <button type="button" onClick={() => dialog.current?.showModal()} aria-haspopup="dialog"><Menu size={18}/>Меню</button>
            <button type="button" onClick={onOpenArsenal} aria-label="Арсенал"><Swords size={18}/>{arsenalCount}/30</button>
            <button type="button" onClick={onOpenMail} aria-label={mailBadge ? 'Почта, ' + mailBadge : 'Почта'}><Mail size={18}/>{mailBadge}</button>
          </nav>}
          <dialog ref={dialog} className="arena-drawer" aria-label="Меню шиноби"
            onClick={event => { if (event.target === dialog.current) dialog.current.close(); }}>{panel}</dialog>
        </>
      ) : <aside className="arena-rail glass-panel">{panel}</aside>}
      {isEyeOverlayOpen && (
        <EyeActivationOverlay isOpen onClose={() => setIsEyeOverlayOpen(false)} dojutsuId={activeDojutsuId} />
      )}
    </>
  );
}
