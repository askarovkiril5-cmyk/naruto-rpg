const fs = require('fs');
const path = require('path');

const filePath = path.resolve('client/src/data/playerFramesData.jsx');
let content = fs.readFileSync(filePath, 'utf8');

const framesConfig = [
  {
    id: 'frame_academy',
    alt: 'Дерево Академии Листа 3D Frame',
    img: './frames/frame_academy_mlbb.png',
    glow: 'top-[-8%] left-1/2 -translate-x-1/2 w-4 h-3 rounded-full bg-emerald-500/70 blur-[3px] animate-pulse'
  },
  {
    id: 'frame_genin',
    alt: 'Сталь Протектора Генина 3D Frame',
    img: './frames/frame_genin_mlbb.png',
    glow: 'top-[-8%] left-1/2 -translate-x-1/2 w-4 h-3 rounded-full bg-sky-400/70 blur-[3px] animate-pulse'
  },
  {
    id: 'frame_chunin',
    alt: 'Броня Жилета Чунина 3D Frame',
    img: './frames/frame_chunin_mlbb.png',
    glow: 'bottom-[-8%] left-1/2 -translate-x-1/2 w-4 h-3 rounded-full bg-emerald-400/70 blur-[3px] animate-pulse'
  },
  {
    id: 'frame_jonin',
    alt: 'Крылья Бога Грома Джонина 3D Frame',
    img: './frames/frame_jonin_mlbb.png',
    glow: 'top-[-8%] left-1/2 -translate-x-1/2 w-5 h-4 rounded-full bg-blue-400/80 blur-[4px] animate-pulse'
  },
  {
    id: 'frame_anbu',
    alt: 'Фарфоровая Маска АНБУ Лиса 3D Frame',
    img: './frames/frame_anbu_mlbb.png',
    glow: 'top-[-8%] left-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-rose-500/80 blur-[4px] animate-pulse'
  }
];

framesConfig.forEach(cfg => {
  // Regex to find the frame block by id and replace its renderFrame
  const blockRegex = new RegExp(`(id:\\s*['"]${cfg.id}['"][\\s\\S]*?renderFrame:\\s*\\(avatarContent[^)]*\\)\\s*=>\\s*\\([\\s\\S]*?)(<svg[\\s\\S]*?<\\/svg>)([\\s\\S]*?\\n\\s*\\}\\s*,)`, 'm');
  
  const replacement = (match, before, svg, after) => {
    const newRender = `{/* 2. НАСТОЯЩИЙ ФОТОРЕАЛИСТИЧНЫЙ 3D CGI MLBB СЛОЙ РАМКИ */}
        <img 
          src="${cfg.img}"
          alt="${cfg.alt}"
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
          <div className="absolute ${cfg.glow}" />
        </div>`;
    
    return before + newRender + after;
  };

  if (blockRegex.test(content)) {
    content = content.replace(blockRegex, replacement);
    console.log(`Updated 3D MLBB layer for: ${cfg.id}`);
  } else {
    console.warn(`Could not match block for: ${cfg.id}`);
  }
});

fs.writeFileSync(filePath, content, 'utf8');
console.log('playerFramesData.jsx updated successfully!');
