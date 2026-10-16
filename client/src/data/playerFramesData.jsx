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
          onError={(e) => {
            // Если PNG загружается или отсутствует, скрываем битую картинку
            e.currentTarget.style.display = 'none';
          }}
        />

        {/* 3. НАВЕСНОЙ 3D SVG ВЕКТОРНЫЙ СЛОЙ ШЕДЕВРА */}
        <svg 
          viewBox="-35 -35 170 170" 
          className="absolute pointer-events-none overflow-visible"
          style={{ 
            left: '-35%', 
            top: '-35%', 
            width: '170%', 
            height: '170%', 
            transform: 'translateZ(20px)' 
          }}
        >
          <defs>
            
      <linearGradient id="fr_ai_w_wood" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#d97706" />
        <stop offset="40%" stopColor="#92400e" />
        <stop offset="80%" stopColor="#451a03" />
        <stop offset="100%" stopColor="#1e0c03" />
      </linearGradient>
      <linearGradient id="fr_ai_w_bronze" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#fef08a" />
        <stop offset="35%" stopColor="#ca8a04" />
        <stop offset="75%" stopColor="#78350f" />
        <stop offset="100%" stopColor="#291103" />
      </linearGradient>
      <filter id="fr_ai_w_drop" x="-30%" y="-30%" width="160%" height="160%">
        <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#000000" floodOpacity="0.85" />
      </filter>
    
          </defs>
          
      <rect x="-6" y="-6" width="112" height="112" rx="26" fill="none" stroke="#ca8a04" strokeWidth="4" opacity="0.3" filter="blur(6px)" />
    
          <rect 
            x="2" y="2" width="96" height="96" rx="20" 
            fill="none" 
            stroke="url(#fr_ai_w_wood)" 
            strokeWidth="9.5" 
          />
          <rect 
            x="5.5" y="5.5" width="89" height="89" rx="17" 
            fill="none" 
            stroke="url(#fr_ai_w_bronze)" 
            strokeWidth="1.2" 
            opacity="0.85" 
          />
          
      {/* 4 Медные шестерни по углам */}
      <g fill="url(#fr_ai_w_bronze)" filter="url(#fr_ai_w_drop)">
        <circle cx="5" cy="5" r="9" stroke="#451a03" strokeWidth="1" />
        <circle cx="5" cy="5" r="4" fill="#1e0c03" />
        <circle cx="95" cy="5" r="9" stroke="#451a03" strokeWidth="1" />
        <circle cx="95" cy="5" r="4" fill="#1e0c03" />
        <circle cx="5" cy="95" r="9" stroke="#451a03" strokeWidth="1" />
        <circle cx="5" cy="95" r="4" fill="#1e0c03" />
        <circle cx="95" cy="95" r="9" stroke="#451a03" strokeWidth="1" />
        <circle cx="95" cy="95" r="4" fill="#1e0c03" />
      </g>
      {/* Топ: Заводной Т-образный ключ марионеточника (вынос 26px) */}
      <g transform="translate(50, -14)" filter="url(#fr_ai_w_drop)">
        <rect x="-4" y="4" width="8" height="22" rx="2" fill="url(#fr_ai_w_bronze)" stroke="#451a03" strokeWidth="1" />
        <circle cx="-16" cy="4" r="8" fill="url(#fr_ai_w_bronze)" stroke="#451a03" strokeWidth="1.2" />
        <circle cx="-16" cy="4" r="3.5" fill="#1e0c03" />
        <circle cx="16" cy="4" r="8" fill="url(#fr_ai_w_bronze)" stroke="#451a03" strokeWidth="1.2" />
        <circle cx="16" cy="4" r="3.5" fill="#1e0c03" />
        <rect x="-16" y="0" width="32" height="8" rx="2" fill="url(#fr_ai_w_bronze)" stroke="#451a03" strokeWidth="1.2" />
      </g>
      {/* Низ: Бамбуковые колокольчики с красными нитями */}
      <g transform="translate(50, 102)" filter="url(#fr_ai_w_drop)">
        <circle cx="-14" cy="4" r="4" fill="#ca8a04" stroke="#451a03" strokeWidth="0.8" />
        <line x1="-14" y1="4" x2="-14" y2="15" stroke="#ef4444" strokeWidth="1.5" />
        <circle cx="14" cy="4" r="4" fill="#ca8a04" stroke="#451a03" strokeWidth="0.8" />
        <line x1="14" y1="4" x2="14" y2="15" stroke="#ef4444" strokeWidth="1.5" />
      </g>
    
        </svg>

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
          onError={(e) => {
            // Если PNG загружается или отсутствует, скрываем битую картинку
            e.currentTarget.style.display = 'none';
          }}
        />

        {/* 3. НАВЕСНОЙ 3D SVG ВЕКТОРНЫЙ СЛОЙ ШЕДЕВРА */}
        <svg 
          viewBox="-35 -35 170 170" 
          className="absolute pointer-events-none overflow-visible"
          style={{ 
            left: '-35%', 
            top: '-35%', 
            width: '170%', 
            height: '170%', 
            transform: 'translateZ(20px)' 
          }}
        >
          <defs>
            
      <linearGradient id="fr_ai_st_metal" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#f8fafc" />
        <stop offset="25%" stopColor="#94a3b8" />
        <stop offset="70%" stopColor="#334155" />
        <stop offset="100%" stopColor="#0f172a" />
      </linearGradient>
      <linearGradient id="fr_ai_st_cyan" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#e0f2fe" />
        <stop offset="40%" stopColor="#38bdf8" />
        <stop offset="80%" stopColor="#0284c7" />
        <stop offset="100%" stopColor="#082f49" />
      </linearGradient>
      <filter id="fr_ai_st_glow" x="-30%" y="-30%" width="160%" height="160%">
        <feDropShadow dx="0" dy="0" stdDeviation="6" floodColor="#38bdf8" floodOpacity="0.8" />
      </filter>
    
          </defs>
          
      <rect x="-8" y="-8" width="116" height="116" rx="28" fill="none" stroke="#0284c7" strokeWidth="4" opacity="0.4" filter="blur(8px)" />
    
          <rect 
            x="2" y="2" width="96" height="96" rx="20" 
            fill="none" 
            stroke="url(#fr_ai_st_metal)" 
            strokeWidth="9.5" 
          />
          <rect 
            x="5.5" y="5.5" width="89" height="89" rx="17" 
            fill="none" 
            stroke="url(#fr_ai_st_cyan)" 
            strokeWidth="1.2" 
            opacity="0.85" 
          />
          
      {/* 4 Угловых стальных зубчатых диска со спицами */}
      <g fill="url(#fr_ai_st_metal)" stroke="#0f172a" strokeWidth="1" filter="drop-shadow(0 3px 6px rgba(0,0,0,0.8))">
        <circle cx="4" cy="4" r="11" />
        <circle cx="4" cy="4" r="5" fill="#0284c7" />
        <circle cx="96" cy="4" r="11" />
        <circle cx="96" cy="4" r="5" fill="#0284c7" />
        <circle cx="4" cy="96" r="11" />
        <circle cx="4" cy="96" r="5" fill="#0284c7" />
        <circle cx="96" cy="96" r="11" />
        <circle cx="96" cy="96" r="5" fill="#0284c7" />
      </g>
      {/* Натянутые нити чакры по бокам (вынос 20px) */}
      <g stroke="#38bdf8" strokeWidth="1.2" opacity="0.9" filter="url(#fr_ai_st_glow)">
        <line x1="-12" y1="20" x2="-2" y2="80" />
        <line x1="-18" y1="35" x2="-6" y2="65" />
        <line x1="112" y1="20" x2="102" y2="80" />
        <line x1="118" y1="35" x2="106" y2="65" />
      </g>
      {/* Топ: Вращающийся четырехконечный стальной кунай-вентилятор (вынос 22px) */}
      <g transform="translate(50, -12)" filter="url(#fr_ai_st_glow)">
        <circle cx="0" cy="0" r="7" fill="url(#fr_ai_st_cyan)" stroke="#ffffff" strokeWidth="1" />
        <polygon points="0,-16 4,-4 -4,-4" fill="url(#fr_ai_st_metal)" stroke="#38bdf8" strokeWidth="1" />
        <polygon points="16,0 4,4 4,-4" fill="url(#fr_ai_st_metal)" stroke="#38bdf8" strokeWidth="1" />
        <polygon points="0,16 4,4 -4,4" fill="url(#fr_ai_st_metal)" stroke="#38bdf8" strokeWidth="1" />
        <polygon points="-16,0 -4,4 -4,-4" fill="url(#fr_ai_st_metal)" stroke="#38bdf8" strokeWidth="1" />
      </g>
    
        </svg>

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
          onError={(e) => {
            // Если PNG загружается или отсутствует, скрываем битую картинку
            e.currentTarget.style.display = 'none';
          }}
        />

        {/* 3. НАВЕСНОЙ 3D SVG ВЕКТОРНЫЙ СЛОЙ ШЕДЕВРА */}
        <svg 
          viewBox="-35 -35 170 170" 
          className="absolute pointer-events-none overflow-visible"
          style={{ 
            left: '-35%', 
            top: '-35%', 
            width: '170%', 
            height: '170%', 
            transform: 'translateZ(20px)' 
          }}
        >
          <defs>
            
      <linearGradient id="fr_ai_p_lacquer" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#fda4af" />
        <stop offset="30%" stopColor="#e11d48" />
        <stop offset="70%" stopColor="#881337" />
        <stop offset="100%" stopColor="#4c0519" />
      </linearGradient>
      <linearGradient id="fr_ai_p_gold" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#fef08a" />
        <stop offset="40%" stopColor="#eab308" />
        <stop offset="80%" stopColor="#854d0e" />
        <stop offset="100%" stopColor="#422006" />
      </linearGradient>
      <linearGradient id="fr_ai_p_poison" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#f472b6" />
        <stop offset="50%" stopColor="#c026d3" />
        <stop offset="100%" stopColor="#581c87" />
      </linearGradient>
      <filter id="fr_ai_p_glow" x="-30%" y="-30%" width="160%" height="160%">
        <feDropShadow dx="0" dy="0" stdDeviation="8" floodColor="#e11d48" floodOpacity="0.85" />
      </filter>
    
          </defs>
          
      <rect x="-8" y="-8" width="116" height="116" rx="28" fill="none" stroke="#be123c" strokeWidth="5" opacity="0.45" filter="blur(8px)" />
    
          <rect 
            x="2" y="2" width="96" height="96" rx="20" 
            fill="none" 
            stroke="url(#fr_ai_p_lacquer)" 
            strokeWidth="10" 
          />
          <rect 
            x="5.5" y="5.5" width="89" height="89" rx="17" 
            fill="none" 
            stroke="url(#fr_ai_p_gold)" 
            strokeWidth="1.2" 
            opacity="0.85" 
          />
          
      {/* 4 Свитка призыва за спиной (вынос 26px) */}
      <g filter="url(#fr_ai_p_glow)">
        <rect x="-24" y="10" width="12" height="32" rx="3" fill="#e2e8f0" stroke="#881337" strokeWidth="1.2" transform="rotate(-15 -24 10)" />
        <rect x="-24" y="55" width="12" height="32" rx="3" fill="#e2e8f0" stroke="#881337" strokeWidth="1.2" transform="rotate(15 -24 55)" />
        <rect x="112" y="10" width="12" height="32" rx="3" fill="#e2e8f0" stroke="#881337" strokeWidth="1.2" transform="rotate(15 112 10)" />
        <rect x="112" y="55" width="12" height="32" rx="3" fill="#e2e8f0" stroke="#881337" strokeWidth="1.2" transform="rotate(-15 112 55)" />
      </g>
      {/* Топ: Ядовитое лезвие хвоста Скорпиона Сасори (вынос 28px) */}
      <g transform="translate(50, -18)" filter="url(#fr_ai_p_glow)">
        <path d="M 0,-10 C 12,0 20,14 18,24 C 0,16 -18,24 -18,24 C -20,14 -12,0 0,-10 Z" fill="url(#fr_ai_p_lacquer)" stroke="url(#fr_ai_p_gold)" strokeWidth="1.4" />
        <polygon points="0,-16 6,-6 -6,-6" fill="url(#fr_ai_p_poison)" stroke="#ffffff" strokeWidth="0.8" />
        <circle cx="0" cy="8" r="4.5" fill="url(#fr_ai_p_poison)" stroke="url(#fr_ai_p_gold)" strokeWidth="1" />
      </g>
      {/* Низ: Сердце марионетки с цилиндром кандзи Сасори 蠍 */}
      <g transform="translate(50, 102)" filter="url(#fr_ai_p_glow)">
        <rect x="-16" y="-5" width="32" height="18" rx="6" fill="#180208" stroke="url(#fr_ai_p_lacquer)" strokeWidth="1.6" />
        <circle cx="0" cy="4" r="5" fill="url(#fr_ai_p_poison)" stroke="url(#fr_ai_p_gold)" strokeWidth="1" />
      </g>
    
        </svg>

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
          onError={(e) => {
            // Если PNG загружается или отсутствует, скрываем битую картинку
            e.currentTarget.style.display = 'none';
          }}
        />

        {/* 3. НАВЕСНОЙ 3D SVG ВЕКТОРНЫЙ СЛОЙ ШЕДЕВРА */}
        <svg 
          viewBox="-35 -35 170 170" 
          className="absolute pointer-events-none overflow-visible"
          style={{ 
            left: '-35%', 
            top: '-35%', 
            width: '170%', 
            height: '170%', 
            transform: 'translateZ(20px)' 
          }}
        >
          <defs>
            
      <linearGradient id="fr_ai_c_porcelain" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="35%" stopColor="#f1f5f9" />
        <stop offset="70%" stopColor="#cbd5e1" />
        <stop offset="100%" stopColor="#64748b" />
      </linearGradient>
      <linearGradient id="fr_ai_c_lavender" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#f5d0fe" />
        <stop offset="40%" stopColor="#c084fc" />
        <stop offset="80%" stopColor="#7e22ce" />
        <stop offset="100%" stopColor="#3b0764" />
      </linearGradient>
      <linearGradient id="fr_ai_c_gold" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#fffbeb" />
        <stop offset="30%" stopColor="#fde047" />
        <stop offset="70%" stopColor="#ca8a04" />
        <stop offset="100%" stopColor="#713f12" />
      </linearGradient>
      <filter id="fr_ai_c_glow" x="-30%" y="-30%" width="160%" height="160%">
        <feDropShadow dx="0" dy="0" stdDeviation="9" floodColor="#c084fc" floodOpacity="0.9" />
      </filter>
    
          </defs>
          
      <rect x="-8" y="-8" width="116" height="116" rx="28" fill="none" stroke="#9333ea" strokeWidth="5" opacity="0.45" filter="blur(9px)" />
    
          <rect 
            x="2" y="2" width="96" height="96" rx="20" 
            fill="none" 
            stroke="url(#fr_ai_c_porcelain)" 
            strokeWidth="10" 
          />
          <rect 
            x="5.5" y="5.5" width="89" height="89" rx="17" 
            fill="none" 
            stroke="url(#fr_ai_c_gold)" 
            strokeWidth="1.2" 
            opacity="0.85" 
          />
          
      {/* 3 Парящих печати Санбо Кюкай по бокам и верху (вынос 26px) */}
      <g filter="url(#fr_ai_c_glow)">
        {/* Топ-центр: Фарфоровая маска мудрости с золотыми рогами */}
        <g transform="translate(50, -18)">
          <path d="M 0,-12 C 14,-2 18,12 16,22 C 0,16 -16,16 -16,22 C -18,12 -14,-2 0,-12 Z" fill="url(#fr_ai_c_porcelain)" stroke="url(#fr_ai_c_gold)" strokeWidth="1.5" />
          <polygon points="0,-16 3,-8 -3,-8" fill="url(#fr_ai_c_gold)" stroke="#713f12" strokeWidth="0.8" />
          <circle cx="-6" cy="4" r="2.5" fill="#3b0764" />
          <circle cx="6" cy="4" r="2.5" fill="#3b0764" />
          <circle cx="0" cy="12" r="2" fill="url(#fr_ai_c_gold)" />
        </g>
        {/* Левая печать чакры */}
        <g transform="translate(-22, 45) rotate(-18)">
          <rect x="-6" y="-14" width="12" height="28" rx="3" fill="#ffffff" stroke="url(#fr_ai_c_lavender)" strokeWidth="1.4" />
          <circle cx="0" cy="0" r="3" fill="url(#fr_ai_c_gold)" />
        </g>
        {/* Правая печать чакры */}
        <g transform="translate(122, 45) rotate(18)">
          <rect x="-6" y="-14" width="12" height="28" rx="3" fill="#ffffff" stroke="url(#fr_ai_c_lavender)" strokeWidth="1.4" />
          <circle cx="0" cy="0" r="3" fill="url(#fr_ai_c_gold)" />
        </g>
      </g>
      {/* Низ: Золотая подвеска Белого Механизма Чиё */}
      <g transform="translate(50, 102)" filter="url(#fr_ai_c_glow)">
        <polygon points="0,-4 14,8 0,20 -14,8" fill="url(#fr_ai_c_gold)" stroke="#713f12" strokeWidth="1.2" />
        <circle cx="0" cy="8" r="3.5" fill="url(#fr_ai_c_lavender)" />
      </g>
    
        </svg>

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
          onError={(e) => {
            // Если PNG загружается или отсутствует, скрываем битую картинку
            e.currentTarget.style.display = 'none';
          }}
        />

        {/* 3. НАВЕСНОЙ 3D SVG ВЕКТОРНЫЙ СЛОЙ ШЕДЕВРА */}
        <svg 
          viewBox="-35 -35 170 170" 
          className="absolute pointer-events-none overflow-visible"
          style={{ 
            left: '-35%', 
            top: '-35%', 
            width: '170%', 
            height: '170%', 
            transform: 'translateZ(20px)' 
          }}
        >
          <defs>
            
      <linearGradient id="fr_ai_m_titanium" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#475569" />
        <stop offset="30%" stopColor="#1e293b" />
        <stop offset="70%" stopColor="#0f172a" />
        <stop offset="100%" stopColor="#020617" />
      </linearGradient>
      <linearGradient id="fr_ai_m_gold" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="25%" stopColor="#fef08a" />
        <stop offset="60%" stopColor="#f59e0b" />
        <stop offset="100%" stopColor="#78350f" />
      </linearGradient>
      <linearGradient id="fr_ai_m_plasma" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#e0f2fe" />
        <stop offset="40%" stopColor="#38bdf8" />
        <stop offset="80%" stopColor="#2563eb" />
        <stop offset="100%" stopColor="#1e1b4b" />
      </linearGradient>
      <filter id="fr_ai_m_glow" x="-30%" y="-30%" width="160%" height="160%">
        <feDropShadow dx="0" dy="0" stdDeviation="10" floodColor="#f59e0b" floodOpacity="0.95" />
      </filter>
    
          </defs>
          
      <rect x="-10" y="-10" width="120" height="120" rx="30" fill="none" stroke="#f59e0b" strokeWidth="6" opacity="0.5" filter="blur(10px)" />
    
          <rect 
            x="2" y="2" width="96" height="96" rx="20" 
            fill="none" 
            stroke="url(#fr_ai_m_titanium)" 
            strokeWidth="10.5" 
          />
          <rect 
            x="5.5" y="5.5" width="89" height="89" rx="17" 
            fill="none" 
            stroke="url(#fr_ai_m_gold)" 
            strokeWidth="1.2" 
            opacity="0.85" 
          />
          
      {/* 9 Механических титановых хвостов с соплами плазмы (вынос 30px) */}
      <g filter="url(#fr_ai_m_glow)">
        {/* Левые хвосты */}
        <path d="M 0,25 C -18,12 -30,0 -32,-14 C -22,-6 -12,8 0,18" fill="url(#fr_ai_m_titanium)" stroke="url(#fr_ai_m_plasma)" strokeWidth="1.5" />
        <path d="M -2,50 C -22,42 -34,30 -35,18 C -25,24 -14,35 -2,44" fill="url(#fr_ai_m_titanium)" stroke="url(#fr_ai_m_plasma)" strokeWidth="1.5" />
        <path d="M 0,75 C -18,78 -30,88 -32,104 C -22,96 -12,88 0,82" fill="url(#fr_ai_m_titanium)" stroke="url(#fr_ai_m_plasma)" strokeWidth="1.5" />
        {/* Правые хвосты */}
        <path d="M 100,25 C 118,12 130,0 132,-14 C 122,-6 112,8 100,18" fill="url(#fr_ai_m_titanium)" stroke="url(#fr_ai_m_plasma)" strokeWidth="1.5" />
        <path d="M 102,50 C 122,42 134,30 135,18 C 125,24 114,35 102,44" fill="url(#fr_ai_m_titanium)" stroke="url(#fr_ai_m_plasma)" strokeWidth="1.5" />
        <path d="M 100,75 C 118,78 130,88 132,104 C 122,96 112,88 100,82" fill="url(#fr_ai_m_titanium)" stroke="url(#fr_ai_m_plasma)" strokeWidth="1.5" />
      </g>
      {/* Топ: Ядро Сингулярности Меха-Курамы с лазерным прицелом (вынос 28px) */}
      <g transform="translate(50, -18)" filter="url(#fr_ai_m_glow)">
        <polygon points="0,-16 16,0 12,18 -12,18 -16,0" fill="url(#fr_ai_m_titanium)" stroke="url(#fr_ai_m_gold)" strokeWidth="1.8" />
        <circle cx="0" cy="2" r="8" fill="url(#fr_ai_m_plasma)" stroke="#ffffff" strokeWidth="1.2" />
        <circle cx="0" cy="2" r="3.5" fill="#ffffff" />
        <line x1="-12" y1="2" x2="12" y2="2" stroke="#ef4444" strokeWidth="0.8" />
        <line x1="0" y1="-10" x2="0" y2="14" stroke="#ef4444" strokeWidth="0.8" />
      </g>
      {/* Низ: Выхлопные сопла фотонного реактора */}
      <g transform="translate(50, 104)" filter="url(#fr_ai_m_glow)">
        <rect x="-18" y="-6" width="36" height="14" rx="3" fill="url(#fr_ai_m_titanium)" stroke="url(#fr_ai_m_gold)" strokeWidth="1.4" />
        <circle cx="-9" cy="1" r="3" fill="url(#fr_ai_m_plasma)" />
        <circle cx="0" cy="1" r="3" fill="url(#fr_ai_m_plasma)" />
        <circle cx="9" cy="1" r="3" fill="url(#fr_ai_m_plasma)" />
      </g>
    
        </svg>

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
          onError={(e) => {
            // Если PNG загружается или отсутствует, скрываем битую картинку
            e.currentTarget.style.display = 'none';
          }}
        />

        {/* 3. НАВЕСНОЙ 3D SVG ВЕКТОРНЫЙ СЛОЙ ШЕДЕВРА */}
        <svg 
          viewBox="-35 -35 170 170" 
          className="absolute pointer-events-none overflow-visible"
          style={{ 
            left: '-35%', 
            top: '-35%', 
            width: '170%', 
            height: '170%', 
            transform: 'translateZ(20px)' 
          }}
        >
          <defs>
            
      <linearGradient id="fr_blitz_gold" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="30%" stopColor="#fef08a" />
        <stop offset="70%" stopColor="#eab308" />
        <stop offset="100%" stopColor="#854d0e" />
      </linearGradient>
      <linearGradient id="fr_blitz_steel" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#f8fafc" />
        <stop offset="40%" stopColor="#94a3b8" />
        <stop offset="100%" stopColor="#1e293b" />
      </linearGradient>
      <filter id="fr_blitz_glow" x="-30%" y="-30%" width="160%" height="160%">
        <feDropShadow dx="0" dy="0" stdDeviation="8" floodColor="#fde047" floodOpacity="0.9" />
      </filter>
    
          </defs>
          
      <rect x="-8" y="-8" width="116" height="116" rx="28" fill="none" stroke="#eab308" strokeWidth="5" opacity="0.45" filter="blur(8px)" />
    
          <rect 
            x="2" y="2" width="96" height="96" rx="20" 
            fill="none" 
            stroke="url(#fr_blitz_gold)" 
            strokeWidth="9.5" 
          />
          <rect 
            x="5.5" y="5.5" width="89" height="89" rx="17" 
            fill="none" 
            stroke="#ffffff" 
            strokeWidth="1.2" 
            opacity="0.85" 
          />
          
      {/* Скрещенные трехзубчатые кунаи Минато вверху (вынос 28px) */}
      <g transform="translate(50, -16)" filter="url(#fr_blitz_glow)">
        {/* Левый кунай */}
        <g transform="rotate(-35)">
          <polygon points="0,-16 4,4 -4,4" fill="url(#fr_blitz_steel)" stroke="#ffffff" strokeWidth="1" />
          <polygon points="-8,-6 -3,2 -3,-6" fill="url(#fr_blitz_steel)" stroke="#ffffff" strokeWidth="0.8" />
          <polygon points="8,-6 3,2 3,-6" fill="url(#fr_blitz_steel)" stroke="#ffffff" strokeWidth="0.8" />
          <rect x="-2" y="4" width="4" height="14" fill="#ca8a04" />
        </g>
        {/* Правый кунай */}
        <g transform="rotate(35)">
          <polygon points="0,-16 4,4 -4,4" fill="url(#fr_blitz_steel)" stroke="#ffffff" strokeWidth="1" />
          <polygon points="-8,-6 -3,2 -3,-6" fill="url(#fr_blitz_steel)" stroke="#ffffff" strokeWidth="0.8" />
          <polygon points="8,-6 3,2 3,-6" fill="url(#fr_blitz_steel)" stroke="#ffffff" strokeWidth="0.8" />
          <rect x="-2" y="4" width="4" height="14" fill="#ca8a04" />
        </g>
        {/* Развевающаяся бирка печати Хирайшина */}
        <rect x="-6" y="8" width="12" height="18" fill="#fef08a" stroke="#854d0e" strokeWidth="0.8" />
        <line x1="-3" y1="12" x2="3" y2="12" stroke="#000000" strokeWidth="1.2" />
        <line x1="-3" y1="16" x2="3" y2="16" stroke="#000000" strokeWidth="1.2" />
        <line x1="-3" y1="20" x2="3" y2="20" stroke="#000000" strokeWidth="1.2" />
      </g>
      {/* Молнии Хирайшина по углам рамки */}
      <g stroke="#ffffff" strokeWidth="1.5" fill="none" filter="url(#fr_blitz_glow)">
        <polyline points="-14,30 -6,45 -16,55 -8,70" />
        <polyline points="114,30 106,45 116,55 108,70" />
      </g>
    
        </svg>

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
          onError={(e) => {
            // Если PNG загружается или отсутствует, скрываем битую картинку
            e.currentTarget.style.display = 'none';
          }}
        />

        {/* 3. НАВЕСНОЙ 3D SVG ВЕКТОРНЫЙ СЛОЙ ШЕДЕВРА */}
        <svg 
          viewBox="-35 -35 170 170" 
          className="absolute pointer-events-none overflow-visible"
          style={{ 
            left: '-35%', 
            top: '-35%', 
            width: '170%', 
            height: '170%', 
            transform: 'translateZ(20px)' 
          }}
        >
          <defs>
            
      <linearGradient id="fr_one_blade" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="40%" stopColor="#fda4af" />
        <stop offset="80%" stopColor="#e11d48" />
        <stop offset="100%" stopColor="#4c0519" />
      </linearGradient>
      <linearGradient id="fr_one_steel" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="30%" stopColor="#e2e8f0" />
        <stop offset="70%" stopColor="#475569" />
        <stop offset="100%" stopColor="#0f172a" />
      </linearGradient>
      <filter id="fr_one_glow" x="-30%" y="-30%" width="160%" height="160%">
        <feDropShadow dx="0" dy="0" stdDeviation="10" floodColor="#f43f5e" floodOpacity="0.95" />
      </filter>
    
          </defs>
          
      <rect x="-8" y="-8" width="116" height="116" rx="28" fill="none" stroke="#f43f5e" strokeWidth="5" opacity="0.45" filter="blur(8px)" />
    
          <rect 
            x="2" y="2" width="96" height="96" rx="20" 
            fill="none" 
            stroke="url(#fr_one_steel)" 
            strokeWidth="10" 
          />
          <rect 
            x="5.5" y="5.5" width="89" height="89" rx="17" 
            fill="none" 
            stroke="url(#fr_one_blade)" 
            strokeWidth="1.2" 
            opacity="0.85" 
          />
          
      {/* Диагональный разрез катаны белого света через всю рамку (вынос 30px) */}
      <g filter="url(#fr_one_glow)">
        <line x1="-25" y1="-25" x2="125" y2="125" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" />
        <line x1="-25" y1="-25" x2="125" y2="125" stroke="#f43f5e" strokeWidth="6" opacity="0.6" strokeLinecap="round" />
      </g>
      {/* Топ-право: Рукоять самурайской катаны цуба с обмоткой цами */}
      <g transform="translate(112, -12) rotate(45)" filter="url(#fr_one_glow)">
        <rect x="-5" y="-18" width="10" height="24" rx="2" fill="#0f172a" stroke="url(#fr_one_blade)" strokeWidth="1.2" />
        <ellipse cx="0" cy="8" rx="8" ry="4" fill="url(#fr_one_blade)" stroke="#ffffff" strokeWidth="1" />
      </g>
      {/* Центр: Вспышка критического удара 1-Hit Kill */}
      <g transform="translate(50, 50)" filter="url(#fr_one_glow)">
        <polygon points="0,-14 3,-3 14,0 3,3 0,14 -3,3 -14,0 -3,-3" fill="#ffffff" />
      </g>
    
        </svg>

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
          onError={(e) => {
            // Если PNG загружается или отсутствует, скрываем битую картинку
            e.currentTarget.style.display = 'none';
          }}
        />

        {/* 3. НАВЕСНОЙ 3D SVG ВЕКТОРНЫЙ СЛОЙ ШЕДЕВРА */}
        <svg 
          viewBox="-35 -35 170 170" 
          className="absolute pointer-events-none overflow-visible"
          style={{ 
            left: '-35%', 
            top: '-35%', 
            width: '170%', 
            height: '170%', 
            transform: 'translateZ(20px)' 
          }}
        >
          <defs>
            
      <linearGradient id="fr_flaw_diamond" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="30%" stopColor="#a7f3d0" />
        <stop offset="70%" stopColor="#10b981" />
        <stop offset="100%" stopColor="#064e3b" />
      </linearGradient>
      <linearGradient id="fr_flaw_plat" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="40%" stopColor="#e2e8f0" />
        <stop offset="80%" stopColor="#64748b" />
        <stop offset="100%" stopColor="#1e293b" />
      </linearGradient>
      <filter id="fr_flaw_glow" x="-30%" y="-30%" width="160%" height="160%">
        <feDropShadow dx="0" dy="0" stdDeviation="8" floodColor="#10b981" floodOpacity="0.85" />
      </filter>
    
          </defs>
          
      <rect x="-8" y="-8" width="116" height="116" rx="28" fill="none" stroke="#10b981" strokeWidth="5" opacity="0.45" filter="blur(8px)" />
    
          <rect 
            x="2" y="2" width="96" height="96" rx="20" 
            fill="none" 
            stroke="url(#fr_flaw_plat)" 
            strokeWidth="10" 
          />
          <rect 
            x="5.5" y="5.5" width="89" height="89" rx="17" 
            fill="none" 
            stroke="url(#fr_flaw_diamond)" 
            strokeWidth="1.2" 
            opacity="0.85" 
          />
          
      {/* 4 Несокрушимых граненых изумрудных угла */}
      <g fill="url(#fr_flaw_diamond)" stroke="#ffffff" strokeWidth="1" filter="url(#fr_flaw_glow)">
        <polygon points="0,0 14,0 0,14" />
        <polygon points="100,0 86,0 100,14" />
        <polygon points="0,100 14,100 0,86" />
        <polygon points="100,100 86,100 100,86" />
      </g>
      {/* Топ: Кристальный щит Абсолютной Защиты (вынос 26px) */}
      <g transform="translate(50, -18)" filter="url(#fr_flaw_glow)">
        <polygon points="0,-16 18,-4 14,16 0,24 -14,16 -18,-4" fill="url(#fr_flaw_diamond)" stroke="#ffffff" strokeWidth="1.5" />
        <polygon points="0,-10 10,-2 8,10 0,16 -8,10 -10,-2" fill="#ffffff" opacity="0.6" />
        <circle cx="0" cy="4" r="3.5" fill="#ffffff" />
      </g>
    
        </svg>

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
          onError={(e) => {
            // Если PNG загружается или отсутствует, скрываем битую картинку
            e.currentTarget.style.display = 'none';
          }}
        />

        {/* 3. НАВЕСНОЙ 3D SVG ВЕКТОРНЫЙ СЛОЙ ШЕДЕВРА */}
        <svg 
          viewBox="-35 -35 170 170" 
          className="absolute pointer-events-none overflow-visible"
          style={{ 
            left: '-35%', 
            top: '-35%', 
            width: '170%', 
            height: '170%', 
            transform: 'translateZ(20px)' 
          }}
        >
          <defs>
            
      <linearGradient id="fr_byak_blood" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#fca5a5" />
        <stop offset="35%" stopColor="#ef4444" />
        <stop offset="70%" stopColor="#991b1b" />
        <stop offset="100%" stopColor="#450a0a" />
      </linearGradient>
      <linearGradient id="fr_byak_gold" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#fef08a" />
        <stop offset="50%" stopColor="#eab308" />
        <stop offset="100%" stopColor="#713f12" />
      </linearGradient>
      <linearGradient id="fr_byak_violet" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#d8b4fe" />
        <stop offset="50%" stopColor="#9333ea" />
        <stop offset="100%" stopColor="#3b0764" />
      </linearGradient>
      <filter id="fr_byak_glow" x="-30%" y="-30%" width="160%" height="160%">
        <feDropShadow dx="0" dy="0" stdDeviation="8" floodColor="#ef4444" floodOpacity="0.85" />
      </filter>
    
          </defs>
          
      <rect x="-8" y="-8" width="116" height="116" rx="28" fill="none" stroke="#ef4444" strokeWidth="5" opacity="0.45" filter="blur(8px)" />
    
          <rect 
            x="2" y="2" width="96" height="96" rx="20" 
            fill="none" 
            stroke="url(#fr_byak_blood)" 
            strokeWidth="10" 
          />
          <rect 
            x="5.5" y="5.5" width="89" height="89" rx="17" 
            fill="none" 
            stroke="url(#fr_byak_gold)" 
            strokeWidth="1.2" 
            opacity="0.85" 
          />
          
      {/* Ветвящиеся линии Регенерации Бьякуго по периметру */}
      <g stroke="url(#fr_byak_gold)" strokeWidth="1.6" fill="none" filter="url(#fr_byak_glow)">
        <path d="M 10,0 Q 25,-12 40,0 T 70,0" />
        <path d="M 0,20 Q -14,35 0,50 T 0,80" />
        <path d="M 100,20 Q 114,35 100,50 T 100,80" />
        <path d="M 20,100 Q 35,114 50,100 T 80,100" />
      </g>
      {/* Топ: Фиолетовый ромб Печати Силы Сотни (вынос 26px) */}
      <g transform="translate(50, -16)" filter="url(#fr_byak_glow)">
        <polygon points="0,-16 12,0 0,16 -12,0" fill="url(#fr_byak_violet)" stroke="#ffffff" strokeWidth="1.4" />
        <polygon points="0,-10 7,0 0,10 -7,0" fill="#ffffff" opacity="0.5" />
      </g>
    
        </svg>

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
          alt="Несокрушимый Авангард (5 Streak) 3D Frame"
          className="absolute pointer-events-none select-none max-w-none drop-shadow-[0_8px_16px_rgba(0,0,0,0.95)]"
          style={{ 
            left: '50%', 
            top: '50%', 
            width: '215%', 
            height: '215%', 
            transform: 'translate(-50%, -50%) translateZ(25px)' 
          }}
          onError={(e) => {
            // Если PNG загружается или отсутствует, скрываем битую картинку
            e.currentTarget.style.display = 'none';
          }}
        />

        {/* 3. НАВЕСНОЙ 3D SVG ВЕКТОРНЫЙ СЛОЙ ШЕДЕВРА */}
        <svg 
          viewBox="-35 -35 170 170" 
          className="absolute pointer-events-none overflow-visible"
          style={{ 
            left: '-35%', 
            top: '-35%', 
            width: '170%', 
            height: '170%', 
            transform: 'translateZ(20px)' 
          }}
        >
          <defs>
            
      <linearGradient id="fr_strk_gold" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#fffbeb" />
        <stop offset="35%" stopColor="#f59e0b" />
        <stop offset="70%" stopColor="#b45309" />
        <stop offset="100%" stopColor="#451a03" />
      </linearGradient>
      <linearGradient id="fr_strk_fire" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#fef08a" />
        <stop offset="40%" stopColor="#f97316" />
        <stop offset="80%" stopColor="#dc2626" />
        <stop offset="100%" stopColor="#7f1d1d" />
      </linearGradient>
      <filter id="fr_strk_glow" x="-30%" y="-30%" width="160%" height="160%">
        <feDropShadow dx="0" dy="0" stdDeviation="8" floodColor="#f97316" floodOpacity="0.9" />
      </filter>
    
          </defs>
          
      <rect x="-8" y="-8" width="116" height="116" rx="28" fill="none" stroke="#f97316" strokeWidth="5" opacity="0.45" filter="blur(8px)" />
    
          <rect 
            x="2" y="2" width="96" height="96" rx="20" 
            fill="none" 
            stroke="url(#fr_strk_gold)" 
            strokeWidth="9.5" 
          />
          <rect 
            x="5.5" y="5.5" width="89" height="89" rx="17" 
            fill="none" 
            stroke="url(#fr_strk_fire)" 
            strokeWidth="1.2" 
            opacity="0.85" 
          />
          
      {/* 2 Пылающих факела по верхним углам (вынос 24px) */}
      <g filter="url(#fr_strk_glow)">
        <g transform="translate(-10, -10)">
          <polygon points="0,15 10,15 8,28 2,28" fill="#451a03" stroke="url(#fr_strk_gold)" strokeWidth="1" />
          <path d="M 5,14 Q 12,4 5,-6 Q -2,4 5,14" fill="url(#fr_strk_fire)" />
        </g>
        <g transform="translate(100, -10)">
          <polygon points="0,15 10,15 8,28 2,28" fill="#451a03" stroke="url(#fr_strk_gold)" strokeWidth="1" />
          <path d="M 5,14 Q 12,4 5,-6 Q -2,4 5,14" fill="url(#fr_strk_fire)" />
        </g>
      </g>
      {/* Топ: Золотой лавровый венок и эмблема цифры 5 */}
      <g transform="translate(50, -14)" filter="url(#fr_strk_glow)">
        <circle cx="0" cy="0" r="10" fill="url(#fr_strk_gold)" stroke="#ffffff" strokeWidth="1.2" />
        <circle cx="0" cy="0" r="7" fill="#78350f" />
        <circle cx="0" cy="0" r="4.5" fill="url(#fr_strk_fire)" />
      </g>
    
        </svg>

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
          alt="Ночной Мотылёк: Восьмые Врата (10 Streak) 3D Frame"
          className="absolute pointer-events-none select-none max-w-none drop-shadow-[0_8px_16px_rgba(0,0,0,0.95)]"
          style={{ 
            left: '50%', 
            top: '50%', 
            width: '215%', 
            height: '215%', 
            transform: 'translate(-50%, -50%) translateZ(25px)' 
          }}
          onError={(e) => {
            // Если PNG загружается или отсутствует, скрываем битую картинку
            e.currentTarget.style.display = 'none';
          }}
        />

        {/* 3. НАВЕСНОЙ 3D SVG ВЕКТОРНЫЙ СЛОЙ ШЕДЕВРА */}
        <svg 
          viewBox="-35 -35 170 170" 
          className="absolute pointer-events-none overflow-visible"
          style={{ 
            left: '-35%', 
            top: '-35%', 
            width: '170%', 
            height: '170%', 
            transform: 'translateZ(20px)' 
          }}
        >
          <defs>
            
      <linearGradient id="fr_guy_blood" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#fca5a5" />
        <stop offset="30%" stopColor="#ef4444" />
        <stop offset="70%" stopColor="#991b1b" />
        <stop offset="100%" stopColor="#450a0a" />
      </linearGradient>
      <linearGradient id="fr_guy_dragon" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="30%" stopColor="#f87171" />
        <stop offset="70%" stopColor="#dc2626" />
        <stop offset="100%" stopColor="#7f1d1d" />
      </linearGradient>
      <filter id="fr_guy_glow" x="-30%" y="-30%" width="160%" height="160%">
        <feDropShadow dx="0" dy="0" stdDeviation="12" floodColor="#dc2626" floodOpacity="0.95" />
      </filter>
    
          </defs>
          
      <rect x="-10" y="-10" width="120" height="120" rx="30" fill="none" stroke="#dc2626" strokeWidth="6" opacity="0.55" filter="blur(10px)" />
    
          <rect 
            x="2" y="2" width="96" height="96" rx="20" 
            fill="none" 
            stroke="url(#fr_guy_blood)" 
            strokeWidth="10.5" 
          />
          <rect 
            x="5.5" y="5.5" width="89" height="89" rx="17" 
            fill="none" 
            stroke="url(#fr_guy_dragon)" 
            strokeWidth="1.2" 
            opacity="0.85" 
          />
          
      {/* Голова красного Дракона Ночного Гая вверху (вынос 30px) */}
      <g transform="translate(50, -20)" filter="url(#fr_guy_glow)">
        <path d="M 0,-18 C 18,-8 26,6 20,22 C 0,14 -20,14 -20,22 C -26,6 -18,-8 0,-18 Z" fill="url(#fr_guy_dragon)" stroke="#ffffff" strokeWidth="1.5" />
        {/* Клыки дракона */}
        <polygon points="-8,18 -5,26 -2,18" fill="#ffffff" />
        <polygon points="2,18 5,26 8,18" fill="#ffffff" />
        {/* Горящие рубиновые глаза */}
        <circle cx="-8" cy="2" r="3" fill="#ffffff" stroke="#7f1d1d" strokeWidth="0.8" />
        <circle cx="8" cy="2" r="3" fill="#ffffff" stroke="#7f1d1d" strokeWidth="0.8" />
      </g>
      {/* Клубящийся красный пар Врат Смерти по бокам */}
      <g stroke="url(#fr_guy_blood)" strokeWidth="2.5" fill="none" opacity="0.85" filter="url(#fr_guy_glow)">
        <path d="M -16,30 Q -28,50 -16,70" />
        <path d="M 116,30 Q 128,50 116,70" />
      </g>
    
        </svg>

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
          onError={(e) => {
            // Если PNG загружается или отсутствует, скрываем битую картинку
            e.currentTarget.style.display = 'none';
          }}
        />

        {/* 3. НАВЕСНОЙ 3D SVG ВЕКТОРНЫЙ СЛОЙ ШЕДЕВРА */}
        <svg 
          viewBox="-35 -35 170 170" 
          className="absolute pointer-events-none overflow-visible"
          style={{ 
            left: '-35%', 
            top: '-35%', 
            width: '170%', 
            height: '170%', 
            transform: 'translateZ(20px)' 
          }}
        >
          <defs>
            
      <linearGradient id="fr_kyu_plasma" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#fdba74" />
        <stop offset="40%" stopColor="#ea580c" />
        <stop offset="80%" stopColor="#9a3412" />
        <stop offset="100%" stopColor="#431407" />
      </linearGradient>
      <linearGradient id="fr_kyu_bone" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="50%" stopColor="#fed7aa" />
        <stop offset="100%" stopColor="#7c2d12" />
      </linearGradient>
      <filter id="fr_kyu_glow" x="-30%" y="-30%" width="160%" height="160%">
        <feDropShadow dx="0" dy="0" stdDeviation="11" floodColor="#ea580c" floodOpacity="0.9" />
      </filter>
    
          </defs>
          
      <rect x="-10" y="-10" width="120" height="120" rx="30" fill="none" stroke="#ea580c" strokeWidth="6" opacity="0.5" filter="blur(10px)" />
    
          <rect 
            x="2" y="2" width="96" height="96" rx="20" 
            fill="none" 
            stroke="url(#fr_kyu_plasma)" 
            strokeWidth="10.5" 
          />
          <rect 
            x="5.5" y="5.5" width="89" height="89" rx="17" 
            fill="none" 
            stroke="url(#fr_kyu_bone)" 
            strokeWidth="1.2" 
            opacity="0.85" 
          />
          
      {/* Костяной череп Лиса 4-хвостов вверху (вынос 28px) */}
      <g transform="translate(50, -18)" filter="url(#fr_kyu_glow)">
        <path d="M 0,-16 C 16,-6 22,10 18,22 C 0,16 -18,16 -18,22 C -22,10 -16,-6 0,-16 Z" fill="url(#fr_kyu_bone)" stroke="#431407" strokeWidth="1.5" />
        <polygon points="-7,16 -4,24 -1,16" fill="#ffffff" />
        <polygon points="1,16 4,24 7,16" fill="#ffffff" />
        {/* Глаза лиса */}
        <ellipse cx="-7" cy="4" rx="3" ry="1.5" fill="#fef08a" stroke="#431407" strokeWidth="0.8" />
        <ellipse cx="7" cy="4" rx="3" ry="1.5" fill="#fef08a" stroke="#431407" strokeWidth="0.8" />
      </g>
      {/* Бурлящие пузыри черной чакры по бокам */}
      <g fill="#180202" stroke="#ea580c" strokeWidth="1" filter="url(#fr_kyu_glow)">
        <circle cx="-16" cy="30" r="5" />
        <circle cx="-20" cy="55" r="7" />
        <circle cx="116" cy="30" r="5" />
        <circle cx="120" cy="55" r="7" />
      </g>
    
        </svg>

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
          onError={(e) => {
            // Если PNG загружается или отсутствует, скрываем битую картинку
            e.currentTarget.style.display = 'none';
          }}
        />

        {/* 3. НАВЕСНОЙ 3D SVG ВЕКТОРНЫЙ СЛОЙ ШЕДЕВРА */}
        <svg 
          viewBox="-35 -35 170 170" 
          className="absolute pointer-events-none overflow-visible"
          style={{ 
            left: '-35%', 
            top: '-35%', 
            width: '170%', 
            height: '170%', 
            transform: 'translateZ(20px)' 
          }}
        >
          <defs>
            
      <linearGradient id="fr_iza_silver" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="35%" stopColor="#cbd5e1" />
        <stop offset="70%" stopColor="#475569" />
        <stop offset="100%" stopColor="#0f172a" />
      </linearGradient>
      <linearGradient id="fr_iza_ruby" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#fca5a5" />
        <stop offset="40%" stopColor="#dc2626" />
        <stop offset="80%" stopColor="#7f1d1d" />
        <stop offset="100%" stopColor="#180202" />
      </linearGradient>
      <filter id="fr_iza_glow" x="-30%" y="-30%" width="160%" height="160%">
        <feDropShadow dx="0" dy="0" stdDeviation="10" floodColor="#9333ea" floodOpacity="0.9" />
      </filter>
    
          </defs>
          
      <rect x="-10" y="-10" width="120" height="120" rx="30" fill="none" stroke="#9333ea" strokeWidth="6" opacity="0.5" filter="blur(10px)" />
    
          <rect 
            x="2" y="2" width="96" height="96" rx="20" 
            fill="none" 
            stroke="url(#fr_iza_silver)" 
            strokeWidth="10.5" 
          />
          <rect 
            x="5.5" y="5.5" width="89" height="89" rx="17" 
            fill="none" 
            stroke="url(#fr_iza_ruby)" 
            strokeWidth="1.2" 
            opacity="0.85" 
          />
          
      {/* Око Вечного Мангекё Шарингана вверху (вынос 28px) */}
      <g transform="translate(50, -18)" filter="url(#fr_iza_glow)">
        <circle cx="0" cy="0" r="14" fill="url(#fr_iza_silver)" stroke="#ffffff" strokeWidth="1.2" />
        <circle cx="0" cy="0" r="11" fill="url(#fr_iza_ruby)" />
        {/* Узор Мангекё Итачи / Саске */}
        <path d="M 0,-8 C 4,-2 4,2 0,8 C -4,2 -4,-2 0,-8 Z" fill="#000000" />
        <path d="M -8,0 C -2,4 2,4 8,0 C 2,-4 -2,-4 -8,0 Z" fill="#000000" />
        <circle cx="0" cy="0" r="3" fill="#000000" stroke="#ffffff" strokeWidth="0.6" />
      </g>
      {/* Черные перья ворона гендзюцу по углам */}
      <g fill="#09090b" stroke="#9333ea" strokeWidth="1" filter="url(#fr_iza_glow)">
        <path d="M -15,20 C -25,12 -30,28 -15,35 Z" />
        <path d="M 115,20 C 125,12 130,28 115,35 Z" />
      </g>
    
        </svg>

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
