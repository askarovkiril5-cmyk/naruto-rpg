import React from 'react';

/**
 * playerFramesData.jsx
 * Каталог наградных рамок за боевые достижения (Achievement Frames).
 * Выполнены по высшему стандарту Mobile Legends: Bang Bang (MLBB Masterpiece Edition):
 * - Чистый нативный контейнер аватара (100% четкость и яркость, без перекрытий!)
 * - Скульптурный силуэтный вынос (viewBox="-35 -35 170 170", overflow-visible)
 * - Настоящие 3D-артефакты: шляпа Хокаге, маска АНБУ, драконьи крылья, рога они Сусаноо, корона Творца
 * - Живые SVG-анимации: вращающиеся сферы Гудодама, молнии Райкири, дым трубки, пульсирующие рубины
 */

export const DEVELOPER_EMAIL = 'askarovkiril5@gmail.com';

export function isDeveloperAccount(email) {
  if (!email) return false;
  return String(email).trim().toLowerCase() === DEVELOPER_EMAIL;
}

export const PLAYER_FRAMES = [
  // =========================================================================
  // 1. Дерево Академии Листа
  // =========================================================================
  {
    id: 'frame_academy',
    name: 'Дерево Академии Листа',
    tier: 1,
    rarity: 'Обычная (Warrior)',
    rarityColor: '#94a3b8',
    requirementText: 'Доступна всем новобранцам Конохи',
    checkUnlocked: () => true,
    progressText: () => "Разблокировано",
    badge: '🍃 Академия',
    borderClass: 'border-emerald-600/70',
    glowClass: 'shadow-md shadow-emerald-900/30',
    
    renderFrame: (avatarContent, sizeClass = "w-16 h-16", extraBadge = null) => (
      <div 
        className={`relative ${sizeClass} shrink-0 select-none flex items-center justify-center overflow-visible group`}
        style={{ transformStyle: 'preserve-3d' }}
      >
        {/* 1. Слой АВАТАРА (Полноразмерный, глубокий, кристально четкий) */}
        <div 
          className="absolute inset-[3px] rounded-2xl overflow-hidden bg-gradient-to-br from-zinc-900 via-zinc-950 to-black flex items-center justify-center shadow-inner"
          style={{ transform: 'translateZ(0px)' }}
        >
          {avatarContent}
          {/* Внутренняя тень фаски посадки аватара */}
          <div className="absolute inset-0 rounded-2xl shadow-[inset_0_2px_8px_rgba(0,0,0,0.85)] pointer-events-none" />
        </div>

        {/* 2. Навесной 3D SVG ОВЕРЛЕЙ (Никогда не перекрывает аватар, fill="none"!) */}
        {/* 2. НАСТОЯЩИЙ ФОТОРЕАЛИСТИЧНЫЙ 3D CGI MLBB СЛОЙ РАМКИ */}
        <img 
          src="./frames/frame_academy_mlbb.png"
          alt="Дерево Академии Листа 3D Frame"
          className="absolute pointer-events-none select-none max-w-none drop-shadow-[0_8px_16px_rgba(0,0,0,0.95)]"
          style={{ 
            left: '50%', 
            top: '50%', 
            width: '215%', 
            height: '215%', 
            transform: 'translate(-50%, -50%) translateZ(25px)' 
          }}
        />

        {/* 3. Живой световой блик */}
        <div 
          className="absolute inset-0 pointer-events-none overflow-visible"
          style={{ transform: 'translateZ(32px)' }}
        >
          <div className="absolute top-[-8%] left-1/2 -translate-x-1/2 w-4 h-3 rounded-full bg-emerald-500/70 blur-[3px] animate-pulse" />
        </div>

        {extraBadge}
      </div>
    )
  },
  // =========================================================================
  // 2. Сталь Протектора Генина
  // =========================================================================
  {
    id: 'frame_genin',
    name: 'Сталь Протектора Генина',
    tier: 2,
    rarity: 'Редкая (Elite)',
    rarityColor: '#38bdf8',
    requirementText: '3 победы в PvP дуэлях',
    checkUnlocked: (p) => (p?.stats?.pvp?.battlesWon || p?.battlesWon || 0) >= 3,
    progressText: (p) => `${Math.min(3, p?.stats?.pvp?.battlesWon || p?.battlesWon || 0)} / 3 побед`,
    badge: '⚡ Генин',
    borderClass: 'border-sky-400',
    glowClass: 'shadow-lg shadow-sky-500/35',
    
    renderFrame: (avatarContent, sizeClass = "w-16 h-16", extraBadge = null) => (
      <div 
        className={`relative ${sizeClass} shrink-0 select-none flex items-center justify-center overflow-visible group`}
        style={{ transformStyle: 'preserve-3d' }}
      >
        {/* 1. Слой АВАТАРА (Полноразмерный, глубокий, кристально четкий) */}
        <div 
          className="absolute inset-[3px] rounded-2xl overflow-hidden bg-gradient-to-br from-zinc-900 via-zinc-950 to-black flex items-center justify-center shadow-inner"
          style={{ transform: 'translateZ(0px)' }}
        >
          {avatarContent}
          {/* Внутренняя тень фаски посадки аватара */}
          <div className="absolute inset-0 rounded-2xl shadow-[inset_0_2px_8px_rgba(0,0,0,0.85)] pointer-events-none" />
        </div>

        {/* 2. Навесной 3D SVG ОВЕРЛЕЙ (Никогда не перекрывает аватар, fill="none"!) */}
        {/* 2. НАСТОЯЩИЙ ФОТОРЕАЛИСТИЧНЫЙ 3D CGI MLBB СЛОЙ РАМКИ */}
        <img 
          src="./frames/frame_genin_mlbb.png"
          alt="Сталь Протектора Генина 3D Frame"
          className="absolute pointer-events-none select-none max-w-none drop-shadow-[0_8px_16px_rgba(0,0,0,0.95)]"
          style={{ 
            left: '50%', 
            top: '50%', 
            width: '215%', 
            height: '215%', 
            transform: 'translate(-50%, -50%) translateZ(25px)' 
          }}
        />

        {/* 3. Живой световой блик */}
        <div 
          className="absolute inset-0 pointer-events-none overflow-visible"
          style={{ transform: 'translateZ(32px)' }}
        >
          <div className="absolute top-[-8%] left-1/2 -translate-x-1/2 w-4 h-3 rounded-full bg-sky-400/70 blur-[3px] animate-pulse" />
        </div>

        {extraBadge}
      </div>
    )
  },
  // =========================================================================
  // 3. Броня Жилета Чунина
  // =========================================================================
  {
    id: 'frame_chunin',
    name: 'Броня Жилета Чунина',
    tier: 3,
    rarity: 'Мастер (Master)',
    rarityColor: '#10b981',
    requirementText: '7 побед в PvP дуэлях',
    checkUnlocked: (p) => (p?.stats?.pvp?.battlesWon || p?.battlesWon || 0) >= 7,
    progressText: (p) => `${Math.min(7, p?.stats?.pvp?.battlesWon || p?.battlesWon || 0)} / 7 побед`,
    badge: '📜 Чунин',
    borderClass: 'border-emerald-500',
    glowClass: 'shadow-lg shadow-emerald-500/40',
    
    renderFrame: (avatarContent, sizeClass = "w-16 h-16", extraBadge = null) => (
      <div 
        className={`relative ${sizeClass} shrink-0 select-none flex items-center justify-center overflow-visible group`}
        style={{ transformStyle: 'preserve-3d' }}
      >
        {/* 1. Слой АВАТАРА (Полноразмерный, глубокий, кристально четкий) */}
        <div 
          className="absolute inset-[3px] rounded-2xl overflow-hidden bg-gradient-to-br from-zinc-900 via-zinc-950 to-black flex items-center justify-center shadow-inner"
          style={{ transform: 'translateZ(0px)' }}
        >
          {avatarContent}
          {/* Внутренняя тень фаски посадки аватара */}
          <div className="absolute inset-0 rounded-2xl shadow-[inset_0_2px_8px_rgba(0,0,0,0.85)] pointer-events-none" />
        </div>

        {/* 2. Навесной 3D SVG ОВЕРЛЕЙ (Никогда не перекрывает аватар, fill="none"!) */}
        {/* 2. НАСТОЯЩИЙ ФОТОРЕАЛИСТИЧНЫЙ 3D CGI MLBB СЛОЙ РАМКИ */}
        <img 
          src="./frames/frame_chunin_mlbb.png"
          alt="Броня Жилета Чунина 3D Frame"
          className="absolute pointer-events-none select-none max-w-none drop-shadow-[0_8px_16px_rgba(0,0,0,0.95)]"
          style={{ 
            left: '50%', 
            top: '50%', 
            width: '215%', 
            height: '215%', 
            transform: 'translate(-50%, -50%) translateZ(25px)' 
          }}
        />

        {/* 3. Живой световой блик */}
        <div 
          className="absolute inset-0 pointer-events-none overflow-visible"
          style={{ transform: 'translateZ(32px)' }}
        >
          <div className="absolute bottom-[-8%] left-1/2 -translate-x-1/2 w-4 h-3 rounded-full bg-emerald-400/70 blur-[3px] animate-pulse" />
        </div>

        {extraBadge}
      </div>
    )
  },
  // =========================================================================
  // 4. Крылья Бога Грома Джонина
  // =========================================================================
  {
    id: 'frame_jonin',
    name: 'Крылья Бога Грома Джонина',
    tier: 4,
    rarity: 'Грандмастер (Grandmaster)',
    rarityColor: '#60a5fa',
    requirementText: '15 побед в PvP дуэлях',
    checkUnlocked: (p) => (p?.stats?.pvp?.battlesWon || p?.battlesWon || 0) >= 15,
    progressText: (p) => `${Math.min(15, p?.stats?.pvp?.battlesWon || p?.battlesWon || 0)} / 15 побед`,
    badge: '⚡ Джонин',
    borderClass: 'border-blue-400',
    glowClass: 'shadow-xl shadow-blue-500/50',
    
    renderFrame: (avatarContent, sizeClass = "w-16 h-16", extraBadge = null) => (
      <div 
        className={`relative ${sizeClass} shrink-0 select-none flex items-center justify-center overflow-visible group`}
        style={{ transformStyle: 'preserve-3d' }}
      >
        {/* 1. Слой АВАТАРА (Полноразмерный, глубокий, кристально четкий) */}
        <div 
          className="absolute inset-[3px] rounded-2xl overflow-hidden bg-gradient-to-br from-zinc-900 via-zinc-950 to-black flex items-center justify-center shadow-inner"
          style={{ transform: 'translateZ(0px)' }}
        >
          {avatarContent}
          {/* Внутренняя тень фаски посадки аватара */}
          <div className="absolute inset-0 rounded-2xl shadow-[inset_0_2px_8px_rgba(0,0,0,0.85)] pointer-events-none" />
        </div>

        {/* 2. Навесной 3D SVG ОВЕРЛЕЙ (Никогда не перекрывает аватар, fill="none"!) */}
        {/* 2. НАСТОЯЩИЙ ФОТОРЕАЛИСТИЧНЫЙ 3D CGI MLBB СЛОЙ РАМКИ */}
        <img 
          src="./frames/frame_jonin_mlbb.png"
          alt="Крылья Бога Грома Джонина 3D Frame"
          className="absolute pointer-events-none select-none max-w-none drop-shadow-[0_8px_16px_rgba(0,0,0,0.95)]"
          style={{ 
            left: '50%', 
            top: '50%', 
            width: '215%', 
            height: '215%', 
            transform: 'translate(-50%, -50%) translateZ(25px)' 
          }}
        />

        {/* 3. Живой световой блик */}
        <div 
          className="absolute inset-0 pointer-events-none overflow-visible"
          style={{ transform: 'translateZ(32px)' }}
        >
          <div className="absolute top-[-8%] left-1/2 -translate-x-1/2 w-5 h-4 rounded-full bg-blue-400/80 blur-[4px] animate-pulse" />
        </div>

        {extraBadge}
      </div>
    )
  },
  // =========================================================================
  // 5. Фарфоровая Маска АНБУ Лиса
  // =========================================================================
  {
    id: 'frame_anbu',
    name: 'Фарфоровая Маска АНБУ Лиса',
    tier: 5,
    rarity: 'Эпическая (Epic)',
    rarityColor: '#f43f5e',
    requirementText: '25 побед в PvP дуэлях',
    checkUnlocked: (p) => (p?.stats?.pvp?.battlesWon || p?.battlesWon || 0) >= 25,
    progressText: (p) => `${Math.min(25, p?.stats?.pvp?.battlesWon || p?.battlesWon || 0)} / 25 побед`,
    badge: '🎭 АНБУ',
    borderClass: 'border-rose-500',
    glowClass: 'shadow-xl shadow-rose-600/50',
    
    renderFrame: (avatarContent, sizeClass = "w-16 h-16", extraBadge = null) => (
      <div 
        className={`relative ${sizeClass} shrink-0 select-none flex items-center justify-center overflow-visible group`}
        style={{ transformStyle: 'preserve-3d' }}
      >
        {/* 1. Слой АВАТАРА (Полноразмерный, глубокий, кристально четкий) */}
        <div 
          className="absolute inset-[3px] rounded-2xl overflow-hidden bg-gradient-to-br from-zinc-900 via-zinc-950 to-black flex items-center justify-center shadow-inner"
          style={{ transform: 'translateZ(0px)' }}
        >
          {avatarContent}
          {/* Внутренняя тень фаски посадки аватара */}
          <div className="absolute inset-0 rounded-2xl shadow-[inset_0_2px_8px_rgba(0,0,0,0.85)] pointer-events-none" />
        </div>

        {/* 2. Навесной 3D SVG ОВЕРЛЕЙ (Никогда не перекрывает аватар, fill="none"!) */}
        {/* 2. НАСТОЯЩИЙ ФОТОРЕАЛИСТИЧНЫЙ 3D CGI MLBB СЛОЙ РАМКИ */}
        <img 
          src="./frames/frame_anbu_mlbb.png"
          alt="Фарфоровая Маска АНБУ Лиса 3D Frame"
          className="absolute pointer-events-none select-none max-w-none drop-shadow-[0_8px_16px_rgba(0,0,0,0.95)]"
          style={{ 
            left: '50%', 
            top: '50%', 
            width: '215%', 
            height: '215%', 
            transform: 'translate(-50%, -50%) translateZ(25px)' 
          }}
        />

        {/* 3. Живой световой блик */}
        <div 
          className="absolute inset-0 pointer-events-none overflow-visible"
          style={{ transform: 'translateZ(32px)' }}
        >
          <div className="absolute top-[-8%] left-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-rose-500/80 blur-[4px] animate-pulse" />
        </div>

        {extraBadge}
      </div>
    )
  },
  // =========================================================================
  // 6. Жабий Мудрец Горы Мёбоку
  // =========================================================================
  {
    id: 'frame_sannin',
    name: 'Жабий Мудрец Горы Мёбоку',
    tier: 6,
    rarity: 'Легендарная (Legend)',
    rarityColor: '#f97316',
    requirementText: '40 побед в PvP дуэлях',
    checkUnlocked: (p) => (p?.stats?.pvp?.battlesWon || p?.battlesWon || 0) >= 40,
    progressText: (p) => `${Math.min(40, p?.stats?.pvp?.battlesWon || p?.battlesWon || 0)} / 40 побед`,
    badge: '🐸 Саннин',
    borderClass: 'border-orange-500',
    glowClass: 'shadow-2xl shadow-orange-500/50',
    
    renderFrame: (avatarContent, sizeClass = "w-16 h-16", extraBadge = null) => (
      <div 
        className={`relative ${sizeClass} shrink-0 select-none flex items-center justify-center overflow-visible group`}
        style={{ transformStyle: 'preserve-3d' }}
      >
        {/* 0. Фоновая аура */}
        <div 
          className="absolute -inset-4 rounded-full blur-xl opacity-75 animate-pulse pointer-events-none bg-gradient-to-r from-emerald-700 via-amber-600 to-stone-800"
          style={{ transform: 'translateZ(-10px)' }}
        />

        {/* 1. Слой АВАТАРА (Полноразмерный, глубокий, кристально четкий) */}
        <div 
          className="absolute inset-[3px] rounded-2xl overflow-hidden bg-gradient-to-br from-zinc-900 via-zinc-950 to-black flex items-center justify-center shadow-inner"
          style={{ transform: 'translateZ(0px)' }}
        >
          {avatarContent}
          {/* Посадочная внутренняя тень фаски */}
          <div className="absolute inset-0 rounded-2xl shadow-[inset_0_2px_8px_rgba(0,0,0,0.9)] pointer-events-none" />
        </div>

        {/* 2. НАСТОЯЩИЙ ФОТОРЕАЛИСТИЧНЫЙ 3D CGI MLBB СЛОЙ РАМКИ */}
        <img 
          src="./frames/frame_sannin_mlbb.png"
          alt="Жабий Мудрец Горы Мёбоку 3D Frame"
          className="absolute pointer-events-none select-none max-w-none drop-shadow-[0_8px_16px_rgba(0,0,0,0.95)]"
          style={{ 
            left: '50%', 
            top: '50%', 
            width: '215%', 
            height: '215%', 
            transform: 'translate(-50%, -50%) translateZ(25px)' 
          }}
        />

        {/* 3. Живой световой блик/рубин */}
        
        <div 
          className="absolute inset-0 pointer-events-none overflow-visible"
          style={{ transform: 'translateZ(32px)' }}
        >
          <div className="absolute bottom-[-10%] left-1/2 -translate-x-1/2 w-4 h-3 rounded-full bg-amber-500/70 blur-[3px] animate-pulse" />
        </div>
    

        {extraBadge}
      </div>
    )
  },
  // =========================================================================
  // 7. Астральный Шлем Сусаноо Войны
  // =========================================================================
  {
    id: 'frame_susanoo',
    name: 'Астральный Шлем Сусаноо Войны',
    tier: 7,
    rarity: 'Мифическая (Mythic)',
    rarityColor: '#a855f7',
    requirementText: '60 побед в PvP дуэлях',
    checkUnlocked: (p) => (p?.stats?.pvp?.battlesWon || p?.battlesWon || 0) >= 60,
    progressText: (p) => `${Math.min(60, p?.stats?.pvp?.battlesWon || p?.battlesWon || 0)} / 60 побед`,
    badge: '🟣 Сусаноо',
    borderClass: 'border-purple-500',
    glowClass: 'shadow-2xl shadow-purple-600/60',
    
    renderFrame: (avatarContent, sizeClass = "w-16 h-16", extraBadge = null) => (
      <div 
        className={`relative ${sizeClass} shrink-0 select-none flex items-center justify-center overflow-visible group`}
        style={{ transformStyle: 'preserve-3d' }}
      >
        {/* 0. Фоновая аура */}
        <div 
          className="absolute -inset-4 rounded-full blur-xl opacity-75 animate-pulse pointer-events-none bg-gradient-to-b from-fuchsia-600 via-purple-700 to-indigo-900"
          style={{ transform: 'translateZ(-10px)' }}
        />

        {/* 1. Слой АВАТАРА (Полноразмерный, глубокий, кристально четкий) */}
        <div 
          className="absolute inset-[3px] rounded-2xl overflow-hidden bg-gradient-to-br from-zinc-900 via-zinc-950 to-black flex items-center justify-center shadow-inner"
          style={{ transform: 'translateZ(0px)' }}
        >
          {avatarContent}
          {/* Посадочная внутренняя тень фаски */}
          <div className="absolute inset-0 rounded-2xl shadow-[inset_0_2px_8px_rgba(0,0,0,0.9)] pointer-events-none" />
        </div>

        {/* 2. НАСТОЯЩИЙ ФОТОРЕАЛИСТИЧНЫЙ 3D CGI MLBB СЛОЙ РАМКИ */}
        <img 
          src="./frames/frame_susanoo_mlbb.png"
          alt="Астральный Шлем Сусаноо Войны 3D Frame"
          className="absolute pointer-events-none select-none max-w-none drop-shadow-[0_8px_16px_rgba(0,0,0,0.95)]"
          style={{ 
            left: '50%', 
            top: '50%', 
            width: '236%', 
            height: '236%', 
            transform: 'translate(-50%, -50%) translateZ(25px)' 
          }}
        />

        {/* 3. Живой световой блик/рубин */}
        
        <div 
          className="absolute inset-0 pointer-events-none overflow-visible"
          style={{ transform: 'translateZ(32px)' }}
        >
          <div className="absolute top-[-16%] left-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-fuchsia-400/80 blur-[2px] animate-pulse" />
        </div>
    

        {extraBadge}
      </div>
    )
  },
  // =========================================================================
  // 8. Ветвистые Рога Мудреца
  // =========================================================================
  {
    id: 'frame_sage',
    name: 'Ветвистые Рога Мудреца',
    tier: 8,
    rarity: 'Мифическая Слава (Mythic Glory)',
    rarityColor: '#eab308',
    requirementText: '80 побед в PvP дуэлях',
    checkUnlocked: (p) => (p?.stats?.pvp?.battlesWon || p?.battlesWon || 0) >= 80,
    progressText: (p) => `${Math.min(80, p?.stats?.pvp?.battlesWon || p?.battlesWon || 0)} / 80 побед`,
    badge: '👑 Мудрец',
    borderClass: 'border-yellow-400',
    glowClass: 'shadow-2xl shadow-yellow-500/60',
    
    renderFrame: (avatarContent, sizeClass = "w-16 h-16", extraBadge = null) => (
      <div 
        className={`relative ${sizeClass} shrink-0 select-none flex items-center justify-center overflow-visible group`}
        style={{ transformStyle: 'preserve-3d' }}
      >
        {/* 0. Фоновая аура */}
        <div 
          className="absolute -inset-4 rounded-full blur-xl opacity-75 animate-pulse pointer-events-none bg-gradient-to-br from-emerald-600 via-amber-500 to-orange-600"
          style={{ transform: 'translateZ(-10px)' }}
        />

        {/* 1. Слой АВАТАРА (Полноразмерный, глубокий, кристально четкий) */}
        <div 
          className="absolute inset-[3px] rounded-2xl overflow-hidden bg-gradient-to-br from-zinc-900 via-zinc-950 to-black flex items-center justify-center shadow-inner"
          style={{ transform: 'translateZ(0px)' }}
        >
          {avatarContent}
          {/* Посадочная внутренняя тень фаски */}
          <div className="absolute inset-0 rounded-2xl shadow-[inset_0_2px_8px_rgba(0,0,0,0.9)] pointer-events-none" />
        </div>

        {/* 2. НАСТОЯЩИЙ ФОТОРЕАЛИСТИЧНЫЙ 3D CGI MLBB СЛОЙ РАМКИ */}
        <img 
          src="./frames/frame_sage_mlbb.png"
          alt="Ветвистые Рога Мудреца 3D Frame"
          className="absolute pointer-events-none select-none max-w-none drop-shadow-[0_8px_16px_rgba(0,0,0,0.95)]"
          style={{ 
            left: '50%', 
            top: '50%', 
            width: '224%', 
            height: '224%', 
            transform: 'translate(-50%, -50%) translateZ(25px)' 
          }}
        />

        {/* 3. Живой световой блик/рубин */}
        
        <div 
          className="absolute inset-0 pointer-events-none overflow-visible"
          style={{ transform: 'translateZ(32px)' }}
        >
          <div className="absolute top-[-18%] left-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-yellow-400/75 blur-[3px] animate-pulse" />
        </div>
    

        {extraBadge}
      </div>
    )
  },
  // =========================================================================
  // 9. Гравитация Шести Путей Риннегана
  // =========================================================================
  {
    id: 'frame_rinnegan',
    name: 'Гравитация Шести Путей Риннегана',
    tier: 9,
    rarity: 'Бессмертная (Immortal)',
    rarityColor: '#c084fc',
    requirementText: '110 побед в PvP дуэлях',
    checkUnlocked: (p) => (p?.stats?.pvp?.battlesWon || p?.battlesWon || 0) >= 110,
    progressText: (p) => `${Math.min(110, p?.stats?.pvp?.battlesWon || p?.battlesWon || 0)} / 110 побед`,
    badge: '🌀 Риннеган',
    borderClass: 'border-fuchsia-500',
    glowClass: 'shadow-2xl shadow-fuchsia-600/70',
    
    renderFrame: (avatarContent, sizeClass = "w-16 h-16", extraBadge = null) => (
      <div 
        className={`relative ${sizeClass} shrink-0 select-none flex items-center justify-center overflow-visible group`}
        style={{ transformStyle: 'preserve-3d' }}
      >
        {/* 0. Фоновая аура */}
        <div 
          className="absolute -inset-4 rounded-full blur-xl opacity-75 animate-pulse pointer-events-none bg-gradient-to-tr from-purple-800 via-violet-600 to-indigo-900"
          style={{ transform: 'translateZ(-10px)' }}
        />

        {/* 1. Слой АВАТАРА (Полноразмерный, глубокий, кристально четкий) */}
        <div 
          className="absolute inset-[3px] rounded-2xl overflow-hidden bg-gradient-to-br from-zinc-900 via-zinc-950 to-black flex items-center justify-center shadow-inner"
          style={{ transform: 'translateZ(0px)' }}
        >
          {avatarContent}
          {/* Посадочная внутренняя тень фаски */}
          <div className="absolute inset-0 rounded-2xl shadow-[inset_0_2px_8px_rgba(0,0,0,0.9)] pointer-events-none" />
        </div>

        {/* 2. НАСТОЯЩИЙ ФОТОРЕАЛИСТИЧНЫЙ 3D CGI MLBB СЛОЙ РАМКИ */}
        <img 
          src="./frames/frame_rinnegan_mlbb.png"
          alt="Гравитация Шести Путей Риннегана 3D Frame"
          className="absolute pointer-events-none select-none max-w-none drop-shadow-[0_8px_16px_rgba(0,0,0,0.95)]"
          style={{ 
            left: '50%', 
            top: '50%', 
            width: '236%', 
            height: '236%', 
            transform: 'translate(-50%, -50%) translateZ(25px)' 
          }}
        />

        {/* 3. Живой световой блик/рубин */}
        
        <div 
          className="absolute inset-0 pointer-events-none overflow-visible"
          style={{ transform: 'translateZ(32px)' }}
        >
          <div className="absolute top-[-22%] left-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-purple-500/70 blur-[4px] animate-pulse" />
        </div>
    

        {extraBadge}
      </div>
    )
  },
  // =========================================================================
  // 10. Священный Венец Хокаге Листа
  // =========================================================================
  {
    id: 'frame_hokage',
    name: 'Священный Венец Хокаге Листа',
    tier: 10,
    rarity: 'Хокаге (Hokage)',
    rarityColor: '#ef4444',
    requirementText: '150 побед в PvP дуэлях',
    checkUnlocked: (p) => (p?.stats?.pvp?.battlesWon || p?.battlesWon || 0) >= 150,
    progressText: (p) => `${Math.min(150, p?.stats?.pvp?.battlesWon || p?.battlesWon || 0)} / 150 побед`,
    badge: '🔥 Хокаге',
    borderClass: 'border-red-500',
    glowClass: 'shadow-2xl shadow-red-600/70',
    
    renderFrame: (avatarContent, sizeClass = "w-16 h-16", extraBadge = null) => (
      <div 
        className={`relative ${sizeClass} shrink-0 select-none flex items-center justify-center overflow-visible group`}
        style={{ transformStyle: 'preserve-3d' }}
      >
        {/* 0. Фоновая аура */}
        <div 
          className="absolute -inset-4 rounded-full blur-xl opacity-75 animate-pulse pointer-events-none bg-gradient-to-t from-red-600 via-amber-500 to-yellow-400"
          style={{ transform: 'translateZ(-10px)' }}
        />

        {/* 1. Слой АВАТАРА (Полноразмерный, глубокий, кристально четкий) */}
        <div 
          className="absolute inset-[3px] rounded-2xl overflow-hidden bg-gradient-to-br from-zinc-900 via-zinc-950 to-black flex items-center justify-center shadow-inner"
          style={{ transform: 'translateZ(0px)' }}
        >
          {avatarContent}
          {/* Посадочная внутренняя тень фаски */}
          <div className="absolute inset-0 rounded-2xl shadow-[inset_0_2px_8px_rgba(0,0,0,0.9)] pointer-events-none" />
        </div>

        {/* 2. НАСТОЯЩИЙ ФОТОРЕАЛИСТИЧНЫЙ 3D CGI MLBB СЛОЙ РАМКИ */}
        <img 
          src="./frames/frame_hokage_mlbb.png"
          alt="Священный Венец Хокаге Листа 3D Frame"
          className="absolute pointer-events-none select-none max-w-none drop-shadow-[0_8px_16px_rgba(0,0,0,0.95)]"
          style={{ 
            left: '50%', 
            top: '50%', 
            width: '218%', 
            height: '218%', 
            transform: 'translate(-50%, -50%) translateZ(25px)' 
          }}
        />

        {/* 3. Живой световой блик/рубин */}
        
        <div 
          className="absolute inset-0 pointer-events-none overflow-visible"
          style={{ transform: 'translateZ(32px)' }}
        >
          <div className="absolute top-[-15%] left-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-amber-400/80 blur-[2px] animate-pulse" />
        </div>
    

        {extraBadge}
      </div>
    )
  },
  // =========================================================================
  // 11. 👑 Венец Творца (Genesis Creator)
  // =========================================================================
  {
    id: 'frame_creator_genesis',
    name: '👑 Венец Творца (Genesis Creator)',
    tier: 11,
    rarity: 'Создатель Мира (Genesis)',
    rarityColor: '#fbbf24',
    requirementText: 'Священный артефакт Создателя игры (Кирилл)',
    checkUnlocked: (p) => isDeveloperAccount(p?.email),
    progressText: (p) => isDeveloperAccount(p?.email) ? "👑 Создатель игры подтверждён" : "🔒 Эксклюзив Создателя игры",
    badge: '👑 Творец',
    borderClass: 'border-yellow-400',
    glowClass: 'shadow-[0_0_40px_rgba(250,204,21,0.9)]',
    isCreatorExclusive: true,
    renderFrame: (avatarContent, sizeClass = "w-16 h-16", extraBadge = null) => (
      <div 
        className={`relative ${sizeClass} shrink-0 select-none flex items-center justify-center overflow-visible group`}
        style={{ transformStyle: 'preserve-3d' }}
      >
        {/* 0. Фоновая аура */}
        <div 
          className="absolute -inset-4 rounded-full blur-xl opacity-75 animate-pulse pointer-events-none bg-gradient-to-r from-amber-500 via-rose-500 to-cyan-500"
          style={{ transform: 'translateZ(-10px)' }}
        />

        {/* 1. Слой АВАТАРА (Полноразмерный, глубокий, кристально четкий) */}
        <div 
          className="absolute inset-[3px] rounded-2xl overflow-hidden bg-gradient-to-br from-zinc-900 via-zinc-950 to-black flex items-center justify-center shadow-inner"
          style={{ transform: 'translateZ(0px)' }}
        >
          {avatarContent}
          {/* Посадочная внутренняя тень фаски */}
          <div className="absolute inset-0 rounded-2xl shadow-[inset_0_2px_8px_rgba(0,0,0,0.9)] pointer-events-none" />
        </div>

        {/* 2. НАСТОЯЩИЙ ФОТОРЕАЛИСТИЧНЫЙ 3D CGI MLBB СЛОЙ РАМКИ */}
        <img 
          src="./frames/frame_creator_genesis_mlbb.png"
          alt="👑 Венец Творца (Genesis Creator) 3D Frame"
          className="absolute pointer-events-none select-none max-w-none drop-shadow-[0_8px_16px_rgba(0,0,0,0.95)]"
          style={{ 
            left: '50%', 
            top: '50%', 
            width: '236%', 
            height: '236%', 
            transform: 'translate(-50%, -49.5%) translateZ(25px)' 
          }}
        />

        {/* 3. Живой световой блик/рубин */}
        
        <div 
          className="absolute inset-0 pointer-events-none overflow-visible"
          style={{ transform: 'translateZ(35px)' }}
        >
          <div className="absolute top-[-21%] left-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-red-500/70 blur-[3px] animate-pulse" />
        </div>
    

        {extraBadge}
      </div>
    )
  },
  // =========================================================================
  // 20. Деревянный Манекен Каракури
  // =========================================================================
  {
    id: 'frame_ai_wood',
    name: 'Деревянный Манекен Каракури',
    tier: 20,
    category: 'ai',
    rarity: 'Обычная (Classic)',
    rarityColor: '#a16207',
    requirementText: '10 побед в спаррингах против ИИ',
    checkUnlocked: (p) => (p?.stats?.ai?.battlesWon || 0) >= 10,
    progressText: (p) => `${Math.min(10, p?.stats?.ai?.battlesWon || 0)} / 10 побед над ИИ`,
    badge: '🤖 Манекен',
    borderClass: 'border-amber-700',
    glowClass: 'shadow-md shadow-amber-900/40',
    renderFrame: (avatarContent, sizeClass = "w-16 h-16", extraBadge = null) => (
      <div 
        className={`relative ${sizeClass} shrink-0 select-none flex items-center justify-center overflow-visible group`}
        style={{ transformStyle: 'preserve-3d' }}
      >
        {/* 0. Фоновая 3D-аура */}
        <div 
          className="absolute -inset-4 rounded-full blur-xl opacity-75 animate-pulse pointer-events-none bg-gradient-to-r from-amber-700 via-yellow-600 to-amber-950"
          style={{ transform: 'translateZ(-10px)' }}
        />

        {/* 1. Слой АВАТАРА (Полноразмерный, глубокий, кристально четкий) */}
        <div 
          className="absolute inset-[3px] rounded-2xl overflow-hidden bg-gradient-to-br from-zinc-900 via-zinc-950 to-black flex items-center justify-center shadow-inner"
          style={{ transform: 'translateZ(0px)' }}
        >
          {avatarContent}
          <div className="absolute inset-0 rounded-2xl shadow-[inset_0_2px_8px_rgba(0,0,0,0.85)] pointer-events-none" />
        </div>

        {/* 2. НАСТОЯЩИЙ ФОТОРЕАЛИСТИЧНЫЙ 3D CGI MLBB СЛОЙ РАМКИ */}
        <img 
          src="./frames/frame_ai_wood_mlbb.png"
          alt="Деревянный Манекен Каракури 3D Frame"
          className="absolute pointer-events-none select-none max-w-none drop-shadow-[0_8px_16px_rgba(0,0,0,0.95)]"
          style={{ 
            left: '50%', 
            top: '50%', 
            width: '215%', 
            height: '215%', 
            transform: 'translate(-50%, -50%) translateZ(25px)' 
          }}
        />

        {/* 3. Живой световой блик/рубин */}
        <div 
          className="absolute inset-0 pointer-events-none overflow-visible"
          style={{ transform: 'translateZ(32px)' }}
        >
          <div className="absolute top-[-9%] left-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-cyan-400/90 blur-[3px] animate-pulse" />
        </div>

        {extraBadge}
      </div>
    )
  },
  // =========================================================================
  // 21. Стальной Механизм Марионеточника
  // =========================================================================
  {
    id: 'frame_ai_steel',
    name: 'Стальной Механизм Марионеточника',
    tier: 21,
    category: 'ai',
    rarity: 'Особая (Elite)',
    rarityColor: '#38bdf8',
    requirementText: '20 побед в спаррингах против ИИ',
    checkUnlocked: (p) => (p?.stats?.ai?.battlesWon || 0) >= 20,
    progressText: (p) => `${Math.min(20, p?.stats?.ai?.battlesWon || 0)} / 20 побед над ИИ`,
    badge: '⚙️ Механизм',
    borderClass: 'border-sky-500',
    glowClass: 'shadow-lg shadow-sky-600/40',
    renderFrame: (avatarContent, sizeClass = "w-16 h-16", extraBadge = null) => (
      <div 
        className={`relative ${sizeClass} shrink-0 select-none flex items-center justify-center overflow-visible group`}
        style={{ transformStyle: 'preserve-3d' }}
      >
        {/* 0. Фоновая 3D-аура */}
        <div 
          className="absolute -inset-4 rounded-full blur-xl opacity-75 animate-pulse pointer-events-none bg-gradient-to-r from-sky-700 via-cyan-600 to-slate-900"
          style={{ transform: 'translateZ(-10px)' }}
        />

        {/* 1. Слой АВАТАРА (Полноразмерный, глубокий, кристально четкий) */}
        <div 
          className="absolute inset-[3px] rounded-2xl overflow-hidden bg-gradient-to-br from-zinc-900 via-zinc-950 to-black flex items-center justify-center shadow-inner"
          style={{ transform: 'translateZ(0px)' }}
        >
          {avatarContent}
          <div className="absolute inset-0 rounded-2xl shadow-[inset_0_2px_8px_rgba(0,0,0,0.85)] pointer-events-none" />
        </div>

        {/* 2. НАСТОЯЩИЙ ФОТОРЕАЛИСТИЧНЫЙ 3D CGI MLBB СЛОЙ РАМКИ */}
        <img 
          src="./frames/frame_ai_steel_mlbb.png"
          alt="Стальной Механизм Марионеточника 3D Frame"
          className="absolute pointer-events-none select-none max-w-none drop-shadow-[0_8px_16px_rgba(0,0,0,0.95)]"
          style={{ 
            left: '50%', 
            top: '50%', 
            width: '215%', 
            height: '215%', 
            transform: 'translate(-50%, -50%) translateZ(25px)' 
          }}
        />

        {/* 3. Живой световой блик/рубин */}
        <div 
          className="absolute inset-0 pointer-events-none overflow-visible"
          style={{ transform: 'translateZ(32px)' }}
        >
          <div className="absolute top-[-9%] left-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-sky-400/90 blur-[3px] animate-pulse" />
        </div>

        {extraBadge}
      </div>
    )
  },
  // =========================================================================
  // 22. Красный Секрет: 100 Марионеток Сасори
  // =========================================================================
  {
    id: 'frame_ai_puppet_master',
    name: 'Красный Секрет: 100 Марионеток Сасори',
    tier: 22,
    category: 'ai',
    rarity: 'Специальная (Special)',
    rarityColor: '#ec4899',
    requirementText: '30 побед в спаррингах против ИИ',
    checkUnlocked: (p) => (p?.stats?.ai?.battlesWon || 0) >= 30,
    progressText: (p) => `${Math.min(30, p?.stats?.ai?.battlesWon || 0)} / 30 побед над ИИ`,
    badge: '🎭 100 Кукол',
    borderClass: 'border-rose-600',
    glowClass: 'shadow-xl shadow-rose-600/50',
    renderFrame: (avatarContent, sizeClass = "w-16 h-16", extraBadge = null) => (
      <div 
        className={`relative ${sizeClass} shrink-0 select-none flex items-center justify-center overflow-visible group`}
        style={{ transformStyle: 'preserve-3d' }}
      >
        {/* 0. Фоновая 3D-аура */}
        <div 
          className="absolute -inset-4 rounded-full blur-xl opacity-75 animate-pulse pointer-events-none bg-gradient-to-r from-rose-700 via-red-600 to-rose-950"
          style={{ transform: 'translateZ(-10px)' }}
        />

        {/* 1. Слой АВАТАРА (Полноразмерный, глубокий, кристально четкий) */}
        <div 
          className="absolute inset-[3px] rounded-2xl overflow-hidden bg-gradient-to-br from-zinc-900 via-zinc-950 to-black flex items-center justify-center shadow-inner"
          style={{ transform: 'translateZ(0px)' }}
        >
          {avatarContent}
          <div className="absolute inset-0 rounded-2xl shadow-[inset_0_2px_8px_rgba(0,0,0,0.85)] pointer-events-none" />
        </div>

        {/* 2. НАСТОЯЩИЙ ФОТОРЕАЛИСТИЧНЫЙ 3D CGI MLBB СЛОЙ РАМКИ */}
        <img 
          src="./frames/frame_ai_puppet_master_mlbb.png"
          alt="Красный Секрет: 100 Марионеток Сасори 3D Frame"
          className="absolute pointer-events-none select-none max-w-none drop-shadow-[0_8px_16px_rgba(0,0,0,0.95)]"
          style={{ 
            left: '50%', 
            top: '50%', 
            width: '215%', 
            height: '215%', 
            transform: 'translate(-50%, -50%) translateZ(25px)' 
          }}
        />

        {/* 3. Живой световой блик/рубин */}
        <div 
          className="absolute inset-0 pointer-events-none overflow-visible"
          style={{ transform: 'translateZ(32px)' }}
        >
          <div className="absolute top-[-9%] left-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-rose-400/90 blur-[4px] animate-pulse" />
        </div>

        {extraBadge}
      </div>
    )
  },
  // =========================================================================
  // 23. Белый Механизм Тикамацу
  // =========================================================================
  {
    id: 'frame_ai_chikamatsu',
    name: 'Белый Механизм Тикамацу',
    tier: 23,
    category: 'ai',
    rarity: 'Эпическая (Epic)',
    rarityColor: '#a855f7',
    requirementText: '40 побед в спаррингах против ИИ',
    checkUnlocked: (p) => (p?.stats?.ai?.battlesWon || 0) >= 40,
    progressText: (p) => `${Math.min(40, p?.stats?.ai?.battlesWon || 0)} / 40 побед над ИИ`,
    badge: '🕊️ Тикамацу',
    borderClass: 'border-purple-400',
    glowClass: 'shadow-2xl shadow-purple-500/60',
    renderFrame: (avatarContent, sizeClass = "w-16 h-16", extraBadge = null) => (
      <div 
        className={`relative ${sizeClass} shrink-0 select-none flex items-center justify-center overflow-visible group`}
        style={{ transformStyle: 'preserve-3d' }}
      >
        {/* 0. Фоновая 3D-аура */}
        <div 
          className="absolute -inset-4 rounded-full blur-xl opacity-75 animate-pulse pointer-events-none bg-gradient-to-r from-slate-200 via-sky-300 to-slate-800"
          style={{ transform: 'translateZ(-10px)' }}
        />

        {/* 1. Слой АВАТАРА (Полноразмерный, глубокий, кристально четкий) */}
        <div 
          className="absolute inset-[3px] rounded-2xl overflow-hidden bg-gradient-to-br from-zinc-900 via-zinc-950 to-black flex items-center justify-center shadow-inner"
          style={{ transform: 'translateZ(0px)' }}
        >
          {avatarContent}
          <div className="absolute inset-0 rounded-2xl shadow-[inset_0_2px_8px_rgba(0,0,0,0.85)] pointer-events-none" />
        </div>

        {/* 2. НАСТОЯЩИЙ ФОТОРЕАЛИСТИЧНЫЙ 3D CGI MLBB СЛОЙ РАМКИ */}
        <img 
          src="./frames/frame_ai_chikamatsu_mlbb.png"
          alt="Белый Механизм Тикамацу 3D Frame"
          className="absolute pointer-events-none select-none max-w-none drop-shadow-[0_8px_16px_rgba(0,0,0,0.95)]"
          style={{ 
            left: '50%', 
            top: '50%', 
            width: '215%', 
            height: '215%', 
            transform: 'translate(-50%, -50%) translateZ(25px)' 
          }}
        />

        {/* 3. Живой световой блик/рубин */}
        <div 
          className="absolute inset-0 pointer-events-none overflow-visible"
          style={{ transform: 'translateZ(32px)' }}
        >
          <div className="absolute top-[-9%] left-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-sky-300/90 blur-[3px] animate-pulse" />
        </div>

        {extraBadge}
      </div>
    )
  },
  // =========================================================================
  // 24. Сингулярность Меха-Курамы
  // =========================================================================
  {
    id: 'frame_ai_mecha_kurama',
    name: 'Сингулярность Меха-Курамы',
    tier: 24,
    category: 'ai',
    rarity: 'Коллекционная (Collector)',
    rarityColor: '#f59e0b',
    requirementText: '50 побед в спаррингах против ИИ',
    checkUnlocked: (p) => (p?.stats?.ai?.battlesWon || 0) >= 50,
    progressText: (p) => `${Math.min(50, p?.stats?.ai?.battlesWon || 0)} / 50 побед над ИИ`,
    badge: '⚡ Сингулярность',
    borderClass: 'border-amber-400',
    glowClass: 'shadow-[0_0_35px_rgba(245,158,11,0.85)]',
    renderFrame: (avatarContent, sizeClass = "w-16 h-16", extraBadge = null) => (
      <div 
        className={`relative ${sizeClass} shrink-0 select-none flex items-center justify-center overflow-visible group`}
        style={{ transformStyle: 'preserve-3d' }}
      >
        {/* 0. Фоновая 3D-аура */}
        <div 
          className="absolute -inset-4 rounded-full blur-xl opacity-75 animate-pulse pointer-events-none bg-gradient-to-r from-orange-600 via-red-600 to-zinc-950"
          style={{ transform: 'translateZ(-10px)' }}
        />

        {/* 1. Слой АВАТАРА (Полноразмерный, глубокий, кристально четкий) */}
        <div 
          className="absolute inset-[3px] rounded-2xl overflow-hidden bg-gradient-to-br from-zinc-900 via-zinc-950 to-black flex items-center justify-center shadow-inner"
          style={{ transform: 'translateZ(0px)' }}
        >
          {avatarContent}
          <div className="absolute inset-0 rounded-2xl shadow-[inset_0_2px_8px_rgba(0,0,0,0.85)] pointer-events-none" />
        </div>

        {/* 2. НАСТОЯЩИЙ ФОТОРЕАЛИСТИЧНЫЙ 3D CGI MLBB СЛОЙ РАМКИ */}
        <img 
          src="./frames/frame_ai_mecha_kurama_mlbb.png"
          alt="Сингулярность Меха-Курамы 3D Frame"
          className="absolute pointer-events-none select-none max-w-none drop-shadow-[0_8px_16px_rgba(0,0,0,0.95)]"
          style={{ 
            left: '50%', 
            top: '50%', 
            width: '215%', 
            height: '215%', 
            transform: 'translate(-50%, -50%) translateZ(25px)' 
          }}
        />

        {/* 3. Живой световой блик/рубин */}
        <div 
          className="absolute inset-0 pointer-events-none overflow-visible"
          style={{ transform: 'translateZ(32px)' }}
        >
          <div className="absolute top-[-9%] left-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-amber-400/90 blur-[4px] animate-pulse" />
        </div>

        {extraBadge}
      </div>
    )
  },
  // =========================================================================
  // 30. Блиц-Удар Жёлтой Молнии
  // =========================================================================
  {
    id: 'frame_blitz_lightning',
    name: 'Блиц-Удар Жёлтой Молнии',
    tier: 30,
    category: 'special',
    rarity: 'Специальная (Special)',
    rarityColor: '#eab308',
    requirementText: 'Одержать победу за 3 раунда или быстрее',
    checkUnlocked: (p) => { const r = p?.stats?.pvp?.fastestWinRounds; return r !== null && r !== undefined && r > 0 && r <= 3; },
    progressText: (p) => p?.stats?.pvp?.fastestWinRounds ? `Рекорд: ${p.stats.pvp.fastestWinRounds} раунд(ов)` : "Побед за ≤3 раунда ещё нет",
    badge: '⚡ Жёлтая Молния',
    borderClass: 'border-yellow-400',
    glowClass: 'shadow-xl shadow-yellow-500/60',
    renderFrame: (avatarContent, sizeClass = "w-16 h-16", extraBadge = null) => (
      <div 
        className={`relative ${sizeClass} shrink-0 select-none flex items-center justify-center overflow-visible group`}
        style={{ transformStyle: 'preserve-3d' }}
      >
        {/* 0. Фоновая 3D-аура */}
        <div 
          className="absolute -inset-4 rounded-full blur-xl opacity-75 animate-pulse pointer-events-none bg-gradient-to-r from-yellow-400 via-amber-500 to-yellow-600"
          style={{ transform: 'translateZ(-10px)' }}
        />

        {/* 1. Слой АВАТАРА (Полноразмерный, глубокий, кристально четкий) */}
        <div 
          className="absolute inset-[3px] rounded-2xl overflow-hidden bg-gradient-to-br from-zinc-900 via-zinc-950 to-black flex items-center justify-center shadow-inner"
          style={{ transform: 'translateZ(0px)' }}
        >
          {avatarContent}
          <div className="absolute inset-0 rounded-2xl shadow-[inset_0_2px_8px_rgba(0,0,0,0.85)] pointer-events-none" />
        </div>

        {/* 2. НАСТОЯЩИЙ ФОТОРЕАЛИСТИЧНЫЙ 3D CGI MLBB СЛОЙ РАМКИ */}
        <img 
          src="./frames/frame_blitz_lightning_mlbb.png"
          alt="Блиц-Удар Жёлтой Молнии 3D Frame"
          className="absolute pointer-events-none select-none max-w-none drop-shadow-[0_8px_16px_rgba(0,0,0,0.95)]"
          style={{ 
            left: '50%', 
            top: '50%', 
            width: '215%', 
            height: '215%', 
            transform: 'translate(-50%, -50%) translateZ(25px)' 
          }}
        />

        {/* 3. Живой световой блик/рубин */}
        <div 
          className="absolute inset-0 pointer-events-none overflow-visible"
          style={{ transform: 'translateZ(32px)' }}
        >
          <div className="absolute top-[-9%] left-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-yellow-200/90 blur-[4px] animate-pulse" />
        </div>

        {extraBadge}
      </div>
    )
  },
  // =========================================================================
  // 31. Абсолютный Ваншот: Иайдо
  // =========================================================================
  {
    id: 'frame_oneshot_iaido',
    name: 'Абсолютный Ваншот: Иайдо',
    tier: 31,
    category: 'special',
    rarity: 'Коллекционная (Collector)',
    rarityColor: '#f43f5e',
    requirementText: 'Сокрушить противника за 1 раунд',
    checkUnlocked: (p) => p?.stats?.pvp?.fastestWinRounds === 1,
    progressText: (p) => p?.stats?.pvp?.fastestWinRounds === 1 ? "⚔️ Ваншот достигнут!" : "Рекорд пока > 1 раунда",
    badge: '⚔️ Ваншот',
    borderClass: 'border-rose-500',
    glowClass: 'shadow-[0_0_30px_rgba(244,63,94,0.85)]',
    renderFrame: (avatarContent, sizeClass = "w-16 h-16", extraBadge = null) => (
      <div 
        className={`relative ${sizeClass} shrink-0 select-none flex items-center justify-center overflow-visible group`}
        style={{ transformStyle: 'preserve-3d' }}
      >
        {/* 0. Фоновая 3D-аура */}
        <div 
          className="absolute -inset-4 rounded-full blur-xl opacity-75 animate-pulse pointer-events-none bg-gradient-to-r from-rose-600 via-red-700 to-zinc-950"
          style={{ transform: 'translateZ(-10px)' }}
        />

        {/* 1. Слой АВАТАРА (Полноразмерный, глубокий, кристально четкий) */}
        <div 
          className="absolute inset-[3px] rounded-2xl overflow-hidden bg-gradient-to-br from-zinc-900 via-zinc-950 to-black flex items-center justify-center shadow-inner"
          style={{ transform: 'translateZ(0px)' }}
        >
          {avatarContent}
          <div className="absolute inset-0 rounded-2xl shadow-[inset_0_2px_8px_rgba(0,0,0,0.85)] pointer-events-none" />
        </div>

        {/* 2. НАСТОЯЩИЙ ФОТОРЕАЛИСТИЧНЫЙ 3D CGI MLBB СЛОЙ РАМКИ */}
        <img 
          src="./frames/frame_oneshot_iaido_mlbb.png"
          alt="Абсолютный Ваншот: Иайдо 3D Frame"
          className="absolute pointer-events-none select-none max-w-none drop-shadow-[0_8px_16px_rgba(0,0,0,0.95)]"
          style={{ 
            left: '50%', 
            top: '50%', 
            width: '215%', 
            height: '215%', 
            transform: 'translate(-50%, -50%) translateZ(25px)' 
          }}
        />

        {/* 3. Живой световой блик/рубин */}
        <div 
          className="absolute inset-0 pointer-events-none overflow-visible"
          style={{ transform: 'translateZ(32px)' }}
        >
          <div className="absolute top-[-9%] left-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-red-400/90 blur-[3px] animate-pulse" />
        </div>

        {extraBadge}
      </div>
    )
  },
  // =========================================================================
  // 32. Стальная Воля (Flawless)
  // =========================================================================
  {
    id: 'frame_flawless_iron',
    name: 'Стальная Воля (Flawless)',
    tier: 32,
    category: 'special',
    rarity: 'Эпическая (Epic)',
    rarityColor: '#10b981',
    requirementText: 'Победа без единого ранения (0 повреждений за весь бой)',
    checkUnlocked: (p) => (p?.stats?.pvp?.flawlessWins || p?.flawlessWins || 0) >= 1,
    progressText: (p) => `Безупречных побед: ${p?.stats?.pvp?.flawlessWins || p?.flawlessWins || 0}`,
    badge: '💎 Flawless',
    borderClass: 'border-emerald-400',
    glowClass: 'shadow-xl shadow-emerald-500/60',
    renderFrame: (avatarContent, sizeClass = "w-16 h-16", extraBadge = null) => (
      <div 
        className={`relative ${sizeClass} shrink-0 select-none flex items-center justify-center overflow-visible group`}
        style={{ transformStyle: 'preserve-3d' }}
      >
        {/* 0. Фоновая 3D-аура */}
        <div 
          className="absolute -inset-4 rounded-full blur-xl opacity-75 animate-pulse pointer-events-none bg-gradient-to-r from-cyan-400 via-blue-600 to-slate-900"
          style={{ transform: 'translateZ(-10px)' }}
        />

        {/* 1. Слой АВАТАРА (Полноразмерный, глубокий, кристально четкий) */}
        <div 
          className="absolute inset-[3px] rounded-2xl overflow-hidden bg-gradient-to-br from-zinc-900 via-zinc-950 to-black flex items-center justify-center shadow-inner"
          style={{ transform: 'translateZ(0px)' }}
        >
          {avatarContent}
          <div className="absolute inset-0 rounded-2xl shadow-[inset_0_2px_8px_rgba(0,0,0,0.85)] pointer-events-none" />
        </div>

        {/* 2. НАСТОЯЩИЙ ФОТОРЕАЛИСТИЧНЫЙ 3D CGI MLBB СЛОЙ РАМКИ */}
        <img 
          src="./frames/frame_flawless_iron_mlbb.png"
          alt="Стальная Воля (Flawless) 3D Frame"
          className="absolute pointer-events-none select-none max-w-none drop-shadow-[0_8px_16px_rgba(0,0,0,0.95)]"
          style={{ 
            left: '50%', 
            top: '50%', 
            width: '215%', 
            height: '215%', 
            transform: 'translate(-50%, -50%) translateZ(25px)' 
          }}
        />

        {/* 3. Живой световой блик/рубин */}
        <div 
          className="absolute inset-0 pointer-events-none overflow-visible"
          style={{ transform: 'translateZ(32px)' }}
        >
          <div className="absolute top-[-9%] left-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-cyan-300/90 blur-[3px] animate-pulse" />
        </div>

        {extraBadge}
      </div>
    )
  },
  // =========================================================================
  // 33. Печать Бьякуго: Возрождение
  // =========================================================================
  {
    id: 'frame_byakugou_clutch',
    name: 'Печать Бьякуго: Возрождение',
    tier: 33,
    category: 'special',
    rarity: 'Эпическая (Epic)',
    rarityColor: '#ef4444',
    requirementText: 'Победа в состоянии Тяжёлых или Критических ранений',
    checkUnlocked: (p) => (p?.stats?.pvp?.clutchWins || p?.clutchWins || 0) >= 1,
    progressText: (p) => `Побед на волоске: ${p?.stats?.pvp?.clutchWins || p?.clutchWins || 0}`,
    badge: '🩸 Бьякуго',
    borderClass: 'border-red-500',
    glowClass: 'shadow-xl shadow-red-600/60',
    renderFrame: (avatarContent, sizeClass = "w-16 h-16", extraBadge = null) => (
      <div 
        className={`relative ${sizeClass} shrink-0 select-none flex items-center justify-center overflow-visible group`}
        style={{ transformStyle: 'preserve-3d' }}
      >
        {/* 0. Фоновая 3D-аура */}
        <div 
          className="absolute -inset-4 rounded-full blur-xl opacity-75 animate-pulse pointer-events-none bg-gradient-to-r from-fuchsia-600 via-purple-700 to-violet-950"
          style={{ transform: 'translateZ(-10px)' }}
        />

        {/* 1. Слой АВАТАРА (Полноразмерный, глубокий, кристально четкий) */}
        <div 
          className="absolute inset-[3px] rounded-2xl overflow-hidden bg-gradient-to-br from-zinc-900 via-zinc-950 to-black flex items-center justify-center shadow-inner"
          style={{ transform: 'translateZ(0px)' }}
        >
          {avatarContent}
          <div className="absolute inset-0 rounded-2xl shadow-[inset_0_2px_8px_rgba(0,0,0,0.85)] pointer-events-none" />
        </div>

        {/* 2. НАСТОЯЩИЙ ФОТОРЕАЛИСТИЧНЫЙ 3D CGI MLBB СЛОЙ РАМКИ */}
        <img 
          src="./frames/frame_byakugou_clutch_mlbb.png"
          alt="Печать Бьякуго: Возрождение 3D Frame"
          className="absolute pointer-events-none select-none max-w-none drop-shadow-[0_8px_16px_rgba(0,0,0,0.95)]"
          style={{ 
            left: '50%', 
            top: '50%', 
            width: '215%', 
            height: '215%', 
            transform: 'translate(-50%, -50%) translateZ(25px)' 
          }}
        />

        {/* 3. Живой световой блик/рубин */}
        <div 
          className="absolute inset-0 pointer-events-none overflow-visible"
          style={{ transform: 'translateZ(32px)' }}
        >
          <div className="absolute top-[-9%] left-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-fuchsia-400/90 blur-[4px] animate-pulse" />
        </div>

        {extraBadge}
      </div>
    )
  },
  // =========================================================================
  // 34. Несокрушимый Авангард (5 Streak)
  // =========================================================================
  {
    id: 'frame_streak_unbroken',
    name: 'Несокрушимый Авангард (5 Streak)',
    tier: 34,
    category: 'special',
    rarity: 'Специальная (Special)',
    rarityColor: '#f97316',
    requirementText: 'Серия из 5 побед подряд в PvP',
    checkUnlocked: (p) => Math.max(p?.stats?.pvp?.maxWinStreak || 0, p?.stats?.pvp?.currentWinStreak || 0) >= 5,
    progressText: (p) => `Макс. серия: ${Math.max(p?.stats?.pvp?.maxWinStreak || 0, p?.stats?.pvp?.currentWinStreak || 0)} / 5 побед`,
    badge: '🔥 5 Побед',
    borderClass: 'border-orange-500',
    glowClass: 'shadow-xl shadow-orange-500/60',
    renderFrame: (avatarContent, sizeClass = "w-16 h-16", extraBadge = null) => (
      <div 
        className={`relative ${sizeClass} shrink-0 select-none flex items-center justify-center overflow-visible group`}
        style={{ transformStyle: 'preserve-3d' }}
      >
        {/* 0. Фоновая 3D-аура */}
        <div 
          className="absolute -inset-4 rounded-full blur-xl opacity-75 animate-pulse pointer-events-none bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-800"
          style={{ transform: 'translateZ(-10px)' }}
        />

        {/* 1. Слой АВАТАРА (Полноразмерный, глубокий, кристально четкий) */}
        <div 
          className="absolute inset-[3px] rounded-2xl overflow-hidden bg-gradient-to-br from-zinc-900 via-zinc-950 to-black flex items-center justify-center shadow-inner"
          style={{ transform: 'translateZ(0px)' }}
        >
          {avatarContent}
          <div className="absolute inset-0 rounded-2xl shadow-[inset_0_2px_8px_rgba(0,0,0,0.85)] pointer-events-none" />
        </div>

        {/* 2. НАСТОЯЩИЙ ФОТОРЕАЛИСТИЧНЫЙ 3D CGI MLBB СЛОЙ РАМКИ */}
        <img 
          src="./frames/frame_streak_unbroken_mlbb.png"
          alt="Несокрушимый Авангард 3D Frame"
          className="absolute pointer-events-none select-none max-w-none drop-shadow-[0_8px_16px_rgba(0,0,0,0.95)]"
          style={{ 
            left: '50%', 
            top: '50%', 
            width: '215%', 
            height: '215%', 
            transform: 'translate(-50%, -50%) translateZ(25px)' 
          }}
        />

        {/* 3. Живой световой блик/рубин */}
        <div 
          className="absolute inset-0 pointer-events-none overflow-visible"
          style={{ transform: 'translateZ(32px)' }}
        >
          <div className="absolute top-[-9%] left-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-yellow-300/90 blur-[3px] animate-pulse" />
        </div>

        {extraBadge}
      </div>
    )
  },
  // =========================================================================
  // 35. Ночной Мотылёк: Восьмые Врата (10 Streak)
  // =========================================================================
  {
    id: 'frame_streak_night_guy',
    name: 'Ночной Мотылёк: Восьмые Врата (10 Streak)',
    tier: 35,
    category: 'special',
    rarity: 'Мифическая (Mythic)',
    rarityColor: '#dc2626',
    requirementText: 'Серия из 10 побед подряд в PvP (Легенда Врат)',
    checkUnlocked: (p) => Math.max(p?.stats?.pvp?.maxWinStreak || 0, p?.stats?.pvp?.currentWinStreak || 0) >= 10,
    progressText: (p) => `Макс. серия: ${Math.max(p?.stats?.pvp?.maxWinStreak || 0, p?.stats?.pvp?.currentWinStreak || 0)} / 10 побед`,
    badge: '🐉 Восьмые Врата',
    borderClass: 'border-red-600',
    glowClass: 'shadow-[0_0_35px_rgba(220,38,38,0.9)]',
    renderFrame: (avatarContent, sizeClass = "w-16 h-16", extraBadge = null) => (
      <div 
        className={`relative ${sizeClass} shrink-0 select-none flex items-center justify-center overflow-visible group`}
        style={{ transformStyle: 'preserve-3d' }}
      >
        {/* 0. Фоновая 3D-аура */}
        <div 
          className="absolute -inset-4 rounded-full blur-xl opacity-75 animate-pulse pointer-events-none bg-gradient-to-r from-red-600 via-orange-600 to-stone-950"
          style={{ transform: 'translateZ(-10px)' }}
        />

        {/* 1. Слой АВАТАРА (Полноразмерный, глубокий, кристально четкий) */}
        <div 
          className="absolute inset-[3px] rounded-2xl overflow-hidden bg-gradient-to-br from-zinc-900 via-zinc-950 to-black flex items-center justify-center shadow-inner"
          style={{ transform: 'translateZ(0px)' }}
        >
          {avatarContent}
          <div className="absolute inset-0 rounded-2xl shadow-[inset_0_2px_8px_rgba(0,0,0,0.85)] pointer-events-none" />
        </div>

        {/* 2. НАСТОЯЩИЙ ФОТОРЕАЛИСТИЧНЫЙ 3D CGI MLBB СЛОЙ РАМКИ */}
        <img 
          src="./frames/frame_streak_night_guy_mlbb.png"
          alt="Ночной Мотылёк: Восьмые Врата 3D Frame"
          className="absolute pointer-events-none select-none max-w-none drop-shadow-[0_8px_16px_rgba(0,0,0,0.95)]"
          style={{ 
            left: '50%', 
            top: '50%', 
            width: '215%', 
            height: '215%', 
            transform: 'translate(-50%, -50%) translateZ(25px)' 
          }}
        />

        {/* 3. Живой световой блик/рубин */}
        <div 
          className="absolute inset-0 pointer-events-none overflow-visible"
          style={{ transform: 'translateZ(32px)' }}
        >
          <div className="absolute top-[-9%] left-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-red-500/90 blur-[5px] animate-pulse" />
        </div>

        {extraBadge}
      </div>
    )
  },
  // =========================================================================
  // 36. Гнев Девятихвостого Лиса
  // =========================================================================
  {
    id: 'frame_kyuubi_wrath',
    name: 'Гнев Девятихвостого Лиса',
    tier: 36,
    category: 'special',
    rarity: 'Коллекционная (Collector)',
    rarityColor: '#ea580c',
    requirementText: 'Одержать победу, активировав Покров Девятихвостого Лиса',
    checkUnlocked: (p) => (p?.stats?.pvp?.kyuubiWins || p?.kyuubiWins || 0) >= 1,
    progressText: (p) => (p?.stats?.pvp?.kyuubiWins || p?.kyuubiWins || 0) >= 1 ? "🦊 Сила Лиса пробуждена" : "Побед с Покровом: 0",
    badge: '🦊 Покров Кьюби',
    borderClass: 'border-orange-600',
    glowClass: 'shadow-[0_0_35px_rgba(234,88,12,0.85)]',
    renderFrame: (avatarContent, sizeClass = "w-16 h-16", extraBadge = null) => (
      <div 
        className={`relative ${sizeClass} shrink-0 select-none flex items-center justify-center overflow-visible group`}
        style={{ transformStyle: 'preserve-3d' }}
      >
        {/* 0. Фоновая 3D-аура */}
        <div 
          className="absolute -inset-4 rounded-full blur-xl opacity-75 animate-pulse pointer-events-none bg-gradient-to-r from-orange-600 via-amber-600 to-red-950"
          style={{ transform: 'translateZ(-10px)' }}
        />

        {/* 1. Слой АВАТАРА (Полноразмерный, глубокий, кристально четкий) */}
        <div 
          className="absolute inset-[3px] rounded-2xl overflow-hidden bg-gradient-to-br from-zinc-900 via-zinc-950 to-black flex items-center justify-center shadow-inner"
          style={{ transform: 'translateZ(0px)' }}
        >
          {avatarContent}
          <div className="absolute inset-0 rounded-2xl shadow-[inset_0_2px_8px_rgba(0,0,0,0.85)] pointer-events-none" />
        </div>

        {/* 2. НАСТОЯЩИЙ ФОТОРЕАЛИСТИЧНЫЙ 3D CGI MLBB СЛОЙ РАМКИ */}
        <img 
          src="./frames/frame_kyuubi_wrath_mlbb.png"
          alt="Гнев Девятихвостого Лиса 3D Frame"
          className="absolute pointer-events-none select-none max-w-none drop-shadow-[0_8px_16px_rgba(0,0,0,0.95)]"
          style={{ 
            left: '50%', 
            top: '50%', 
            width: '215%', 
            height: '215%', 
            transform: 'translate(-50%, -50%) translateZ(25px)' 
          }}
        />

        {/* 3. Живой световой блик/рубин */}
        <div 
          className="absolute inset-0 pointer-events-none overflow-visible"
          style={{ transform: 'translateZ(32px)' }}
        >
          <div className="absolute top-[-9%] left-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-orange-400/90 blur-[5px] animate-pulse" />
        </div>

        {extraBadge}
      </div>
    )
  },
  // =========================================================================
  // 37. Вечный Мангекё: Изанаги
  // =========================================================================
  {
    id: 'frame_izanagi_mangekyo',
    name: 'Вечный Мангекё: Изанаги',
    tier: 37,
    category: 'special',
    rarity: 'Легендарная (Legend)',
    rarityColor: '#9333ea',
    requirementText: 'Применить 30 техник Гендзюцу или Глазных Додзюцу',
    checkUnlocked: (p) => (p?.stats?.pvp?.dojutsuUsed || p?.dojutsuUsed || 0) >= 30,
    progressText: (p) => `${Math.min(30, p?.stats?.pvp?.dojutsuUsed || p?.dojutsuUsed || 0)} / 30 техник Додзюцу`,
    badge: '👁️ Изанаги',
    borderClass: 'border-purple-600',
    glowClass: 'shadow-[0_0_35px_rgba(147,51,234,0.85)]',
    renderFrame: (avatarContent, sizeClass = "w-16 h-16", extraBadge = null) => (
      <div 
        className={`relative ${sizeClass} shrink-0 select-none flex items-center justify-center overflow-visible group`}
        style={{ transformStyle: 'preserve-3d' }}
      >
        {/* 0. Фоновая 3D-аура */}
        <div 
          className="absolute -inset-4 rounded-full blur-xl opacity-75 animate-pulse pointer-events-none bg-gradient-to-r from-purple-600 via-fuchsia-700 to-indigo-950"
          style={{ transform: 'translateZ(-10px)' }}
        />

        {/* 1. Слой АВАТАРА (Полноразмерный, глубокий, кристально четкий) */}
        <div 
          className="absolute inset-[3px] rounded-2xl overflow-hidden bg-gradient-to-br from-zinc-900 via-zinc-950 to-black flex items-center justify-center shadow-inner"
          style={{ transform: 'translateZ(0px)' }}
        >
          {avatarContent}
          <div className="absolute inset-0 rounded-2xl shadow-[inset_0_2px_8px_rgba(0,0,0,0.85)] pointer-events-none" />
        </div>

        {/* 2. НАСТОЯЩИЙ ФОТОРЕАЛИСТИЧНЫЙ 3D CGI MLBB СЛОЙ РАМКИ */}
        <img 
          src="./frames/frame_izanagi_mangekyo_mlbb.png"
          alt="Вечный Мангекё: Изанаги 3D Frame"
          className="absolute pointer-events-none select-none max-w-none drop-shadow-[0_8px_16px_rgba(0,0,0,0.95)]"
          style={{ 
            left: '50%', 
            top: '50%', 
            width: '215%', 
            height: '215%', 
            transform: 'translate(-50%, -50%) translateZ(25px)' 
          }}
        />

        {/* 3. Живой световой блик/рубин */}
        <div 
          className="absolute inset-0 pointer-events-none overflow-visible"
          style={{ transform: 'translateZ(32px)' }}
        >
          <div className="absolute top-[-9%] left-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-red-600/90 blur-[4px] animate-pulse" />
        </div>

        {extraBadge}
      </div>
    )
  },
];

export function getPlayerFrameById(frameId, userProfile = null) {
  const isDev = isDeveloperAccount(userProfile?.email);
  if (frameId === 'frame_creator_genesis' && !isDev) {
    return PLAYER_FRAMES[0];
  }
  const found = PLAYER_FRAMES.find(f => f.id === frameId);
  return found || PLAYER_FRAMES[0];
}
