const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '..', 'client', 'src', 'data', 'playerFramesData.jsx');
let content = fs.readFileSync(filePath, 'utf-8');

const FRAME_CONFIGS = [
  {
    id: 'frame_ai_wood',
    name: 'Деревянный Манекен Каракури',
    aura: 'from-amber-700 via-yellow-600 to-amber-950',
    gem: 'bg-cyan-400/90',
    gemBlur: 'blur-[3px]'
  },
  {
    id: 'frame_ai_steel',
    name: 'Стальной Механизм Марионеточника',
    aura: 'from-sky-700 via-cyan-600 to-slate-900',
    gem: 'bg-sky-400/90',
    gemBlur: 'blur-[3px]'
  },
  {
    id: 'frame_ai_puppet_master',
    name: 'Красный Секрет: 100 Марионеток Сасори',
    aura: 'from-rose-700 via-red-600 to-rose-950',
    gem: 'bg-rose-400/90',
    gemBlur: 'blur-[4px]'
  },
  {
    id: 'frame_ai_chikamatsu',
    name: 'Белый Механизм Тикамацу',
    aura: 'from-slate-200 via-sky-300 to-slate-800',
    gem: 'bg-sky-300/90',
    gemBlur: 'blur-[3px]'
  },
  {
    id: 'frame_ai_mecha_kurama',
    name: 'Сингулярность Меха-Курамы',
    aura: 'from-orange-600 via-red-600 to-zinc-950',
    gem: 'bg-amber-400/90',
    gemBlur: 'blur-[4px]'
  },
  {
    id: 'frame_blitz_lightning',
    name: 'Блиц-Удар Жёлтой Молнии',
    aura: 'from-yellow-400 via-amber-500 to-yellow-600',
    gem: 'bg-yellow-200/90',
    gemBlur: 'blur-[4px]'
  },
  {
    id: 'frame_oneshot_iaido',
    name: 'Абсолютный Ваншот: Иайдо',
    aura: 'from-rose-600 via-red-700 to-zinc-950',
    gem: 'bg-red-400/90',
    gemBlur: 'blur-[3px]'
  },
  {
    id: 'frame_flawless_iron',
    name: 'Стальная Воля (Flawless)',
    aura: 'from-cyan-400 via-blue-600 to-slate-900',
    gem: 'bg-cyan-300/90',
    gemBlur: 'blur-[3px]'
  },
  {
    id: 'frame_byakugou_clutch',
    name: 'Печать Бьякуго: Возрождение',
    aura: 'from-fuchsia-600 via-purple-700 to-violet-950',
    gem: 'bg-fuchsia-400/90',
    gemBlur: 'blur-[4px]'
  },
  {
    id: 'frame_streak_unbroken',
    name: 'Несокрушимый Авангард',
    aura: 'from-amber-400 via-yellow-500 to-amber-800',
    gem: 'bg-yellow-300/90',
    gemBlur: 'blur-[3px]'
  },
  {
    id: 'frame_streak_night_guy',
    name: 'Ночной Мотылёк: Восьмые Врата',
    aura: 'from-red-600 via-orange-600 to-stone-950',
    gem: 'bg-red-500/90',
    gemBlur: 'blur-[5px]'
  },
  {
    id: 'frame_kyuubi_wrath',
    name: 'Гнев Девятихвостого Лиса',
    aura: 'from-orange-600 via-amber-600 to-red-950',
    gem: 'bg-orange-400/90',
    gemBlur: 'blur-[5px]'
  },
  {
    id: 'frame_izanagi_mangekyo',
    name: 'Вечный Мангекё: Изанаги',
    aura: 'from-purple-600 via-fuchsia-700 to-indigo-950',
    gem: 'bg-red-600/90',
    gemBlur: 'blur-[4px]'
  }
];

for (const cfg of FRAME_CONFIGS) {
  // Regex to match from `renderFrame: (avatarContent` inside this frame up to the closing of renderFrame
  const frameStartPattern = new RegExp(`id:\\s*'${cfg.id}',[\\s\\S]*?renderFrame:\\s*\\(avatarContent[^)]*\\)\\s*=>\\s*\\([\\s\\S]*?\\n\\s*\\)\\s*\\n\\s*\\},`);
  
  const cleanRender = `renderFrame: (avatarContent, sizeClass = "w-16 h-16", extraBadge = null) => (
      <div 
        className={\`relative \${sizeClass} shrink-0 select-none flex items-center justify-center overflow-visible group\`}
        style={{ transformStyle: 'preserve-3d' }}
      >
        {/* 0. Фоновая 3D-аура */}
        <div 
          className="absolute -inset-4 rounded-full blur-xl opacity-75 animate-pulse pointer-events-none bg-gradient-to-r ${cfg.aura}"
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
          src="./frames/${cfg.id}_mlbb.png"
          alt="${cfg.name} 3D Frame"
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
          <div className="absolute top-[-9%] left-1/2 -translate-x-1/2 w-4 h-4 rounded-full ${cfg.gem} ${cfg.gemBlur} animate-pulse" />
        </div>

        {extraBadge}
      </div>
    )
  },`;

  const match = content.match(new RegExp(`(id:\\s*'${cfg.id}',[\\s\\S]*?)renderFrame:\\s*\\(avatarContent[^)]*\\)\\s*=>\\s*\\([\\s\\S]*?\\n\\s*\\)\\s*\\n\\s*\\},`));
  if (match) {
    const fullMatch = match[0];
    const prefix = match[1];
    content = content.replace(fullMatch, prefix + cleanRender);
    console.log(`[UPDATED]: ${cfg.id}`);
  } else {
    console.warn(`[FAILED TO MATCH]: ${cfg.id}`);
  }
}

fs.writeFileSync(filePath, content, 'utf-8');
console.log('Successfully updated playerFramesData.jsx with clean 3D MLBB rendering!');
