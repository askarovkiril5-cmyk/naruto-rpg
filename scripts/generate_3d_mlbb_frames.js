const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');

app.disableHardwareAcceleration();

const outDir = path.join(__dirname, '..', 'client', 'public', 'frames');
const distDir = path.join(__dirname, '..', 'client', 'dist', 'frames');

// 13 High-end 3D MLBB Frame Definitions with PBR Bevels and Multi-planar Sculpting
const FRAMES = [
  // 1. Деревянный Манекен Каракури
  {
    id: 'frame_ai_wood',
    name: 'Деревянный Манекен Каракури',
    rarityColor: '#ca8a04',
    defs: `
      <linearGradient id="wood_chassis" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#d97706" />
        <stop offset="25%" stop-color="#b45309" />
        <stop offset="60%" stop-color="#78350f" />
        <stop offset="90%" stop-color="#451a03" />
        <stop offset="100%" stop-color="#1e0c03" />
      </linearGradient>
      <linearGradient id="brass_bevel" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#fef08a" />
        <stop offset="20%" stop-color="#facc15" />
        <stop offset="50%" stop-color="#ca8a04" />
        <stop offset="80%" stop-color="#854d0e" />
        <stop offset="100%" stop-color="#291103" />
      </linearGradient>
      <linearGradient id="cyan_string" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#38bdf8" />
        <stop offset="50%" stop-color="#00e5ff" />
        <stop offset="100%" stop-color="#38bdf8" />
      </linearGradient>
      <filter id="pbr_shadow" x="-30%" y="-30%" width="160%" height="160%">
        <feDropShadow dx="0" dy="4" stdDeviation="3.5" flood-color="#000000" flood-opacity="0.9" />
        <feDropShadow dx="0" dy="-1" stdDeviation="0.8" flood-color="#fef08a" flood-opacity="0.3" />
      </filter>
    `,
    svgContent: `
      <!-- Backplate: Heavy Wood Chassis with 3D Chamfer -->
      <rect x="3" y="3" width="94" height="94" rx="22" fill="none" stroke="url(#wood_chassis)" stroke-width="11" filter="drop-shadow(0 4px 8px rgba(0,0,0,0.9))" />
      <!-- Middle Stepped Brass Inlay -->
      <rect x="7" y="7" width="86" height="86" rx="18" fill="none" stroke="url(#brass_bevel)" stroke-width="2.5" />
      <rect x="8.5" y="8.5" width="83" height="83" rx="16" fill="none" stroke="#1e0c03" stroke-width="1" />
      <rect x="9.5" y="9.5" width="81" height="81" rx="15" fill="none" stroke="url(#brass_bevel)" stroke-width="0.8" stroke-dasharray="3 2" />

      <!-- 4 Corner Brass Karakuri Gears -->
      <g fill="url(#brass_bevel)" stroke="#451a03" stroke-width="1" filter="url(#pbr_shadow)">
        <circle cx="8" cy="8" r="9" />
        <circle cx="8" cy="8" r="4" fill="#1e0c03" />
        <circle cx="8" cy="8" r="1.5" fill="#fef08a" />
        <circle cx="92" cy="8" r="9" />
        <circle cx="92" cy="8" r="4" fill="#1e0c03" />
        <circle cx="92" cy="8" r="1.5" fill="#fef08a" />
        <circle cx="8" cy="92" r="9" />
        <circle cx="8" cy="92" r="4" fill="#1e0c03" />
        <circle cx="8" cy="92" r="1.5" fill="#fef08a" />
        <circle cx="92" cy="92" r="9" />
        <circle cx="92" cy="92" r="4" fill="#1e0c03" />
        <circle cx="92" cy="92" r="1.5" fill="#fef08a" />
      </g>

      <!-- Glowing Cyan Chakra Puppet Strings -->
      <g stroke="url(#cyan_string)" stroke-width="1.2" opacity="0.85" filter="drop-shadow(0 0 4px #00e5ff)">
        <line x1="8" y1="17" x2="8" y2="83" />
        <line x1="92" y1="17" x2="92" y2="83" />
      </g>

      <!-- Top: 3D Puppet Master Winding T-Key (Breakout -24px) -->
      <g transform="translate(50, -12)" filter="url(#pbr_shadow)">
        <rect x="-4" y="4" width="8" height="20" rx="2" fill="url(#brass_bevel)" stroke="#451a03" stroke-width="1.2" />
        <circle cx="-16" cy="4" r="8" fill="url(#brass_bevel)" stroke="#451a03" stroke-width="1.4" />
        <circle cx="-16" cy="4" r="3.5" fill="#1e0c03" />
        <circle cx="16" cy="4" r="8" fill="url(#brass_bevel)" stroke="#451a03" stroke-width="1.4" />
        <circle cx="16" cy="4" r="3.5" fill="#1e0c03" />
        <rect x="-16" y="0" width="32" height="8" rx="2.5" fill="url(#brass_bevel)" stroke="#451a03" stroke-width="1.4" />
        <circle cx="0" cy="4" r="2.5" fill="#00e5ff" filter="drop-shadow(0 0 3px #00e5ff)" />
      </g>

      <!-- Bottom: Fuinjutsu Talisman Medallion with Red Cinnabar Seal (+18px breakout) -->
      <g transform="translate(50, 96)" filter="url(#pbr_shadow)">
        <polygon points="-16,-4 16,-4 12,18 -12,18" fill="url(#wood_chassis)" stroke="url(#brass_bevel)" stroke-width="1.2" />
        <circle cx="0" cy="7" r="5" fill="#991b1b" stroke="#fef08a" stroke-width="0.8" />
        <circle cx="0" cy="7" r="2" fill="#fef08a" />
      </g>
    `
  },

  // 2. Стальной Механизм Марионеточника
  {
    id: 'frame_ai_steel',
    name: 'Стальной Механизм Марионеточника',
    rarityColor: '#38bdf8',
    defs: `
      <linearGradient id="steel_chassis" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#ffffff" />
        <stop offset="25%" stop-color="#cbd5e1" />
        <stop offset="50%" stop-color="#64748b" />
        <stop offset="75%" stop-color="#334155" />
        <stop offset="100%" stop-color="#0f172a" />
      </linearGradient>
      <linearGradient id="steel_cyan" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#e0f2fe" />
        <stop offset="30%" stop-color="#38bdf8" />
        <stop offset="70%" stop-color="#0284c7" />
        <stop offset="100%" stop-color="#082f49" />
      </linearGradient>
      <filter id="steel_shadow" x="-30%" y="-30%" width="160%" height="160%">
        <feDropShadow dx="0" dy="4" stdDeviation="3.5" flood-color="#000000" flood-opacity="0.95" />
        <feDropShadow dx="-1" dy="-1" stdDeviation="0.8" flood-color="#ffffff" flood-opacity="0.4" />
      </filter>
    `,
    svgContent: `
      <!-- Heavy Beveled Damascus Steel Armor -->
      <rect x="3" y="3" width="94" height="94" rx="20" fill="none" stroke="url(#steel_chassis)" stroke-width="11" filter="drop-shadow(0 5px 10px rgba(0,0,0,0.95))" />
      <rect x="7.5" y="7.5" width="85" height="85" rx="16" fill="none" stroke="url(#steel_cyan)" stroke-width="2.5" />
      <rect x="9.5" y="9.5" width="81" height="81" rx="14" fill="none" stroke="#0284c7" stroke-width="1" stroke-dasharray="4 2" />

      <!-- 4 Corner High-Tech Saw Blades & Hydraulic Pistons -->
      <g fill="url(#steel_chassis)" stroke="#0f172a" stroke-width="1" filter="url(#steel_shadow)">
        <circle cx="6" cy="6" r="11" />
        <circle cx="6" cy="6" r="5" fill="#0284c7" />
        <circle cx="6" cy="6" r="2" fill="#e0f2fe" />
        <circle cx="94" cy="6" r="11" />
        <circle cx="94" cy="6" r="5" fill="#0284c7" />
        <circle cx="94" cy="6" r="2" fill="#e0f2fe" />
        <circle cx="6" cy="94" r="11" />
        <circle cx="6" cy="94" r="5" fill="#0284c7" />
        <circle cx="6" cy="94" r="2" fill="#e0f2fe" />
        <circle cx="94" cy="94" r="11" />
        <circle cx="94" cy="94" r="5" fill="#0284c7" />
        <circle cx="94" cy="94" r="2" fill="#e0f2fe" />
      </g>

      <!-- Side Razor Kunai Wings -->
      <g fill="url(#steel_chassis)" stroke="#0284c7" stroke-width="1" filter="url(#steel_shadow)">
        <polygon points="-8,40 2,46 2,54 -8,60 -14,50" />
        <polygon points="108,40 98,46 98,54 108,60 114,50" />
      </g>

      <!-- Top: 4-Blade Steel Rotor Turbine (-20px) -->
      <g transform="translate(50, -10)" filter="url(#steel_shadow)">
        <circle cx="0" cy="0" r="8" fill="url(#steel_cyan)" stroke="#ffffff" stroke-width="1.2" />
        <polygon points="0,-16 4,-4 -4,-4" fill="url(#steel_chassis)" stroke="#38bdf8" stroke-width="1" />
        <polygon points="16,0 4,4 4,-4" fill="url(#steel_chassis)" stroke="#38bdf8" stroke-width="1" />
        <polygon points="0,16 4,4 -4,4" fill="url(#steel_chassis)" stroke="#38bdf8" stroke-width="1" />
        <polygon points="-16,0 -4,4 -4,-4" fill="url(#steel_chassis)" stroke="#38bdf8" stroke-width="1" />
        <circle cx="0" cy="0" r="3" fill="#ffffff" filter="drop-shadow(0 0 4px #38bdf8)" />
      </g>
    `
  },

  // 3. Красный Секрет: 100 Марионеток Сасори
  {
    id: 'frame_ai_puppet_master',
    name: 'Красный Секрет: 100 Марионеток Сасори',
    rarityColor: '#f43f5e',
    defs: `
      <linearGradient id="sasori_lacquer" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#f43f5e" />
        <stop offset="35%" stop-color="#be123c" />
        <stop offset="70%" stop-color="#881337" />
        <stop offset="100%" stop-color="#2a040d" />
      </linearGradient>
      <linearGradient id="sasori_gold" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#ffffff" />
        <stop offset="25%" stop-color="#fde047" />
        <stop offset="60%" stop-color="#ca8a04" />
        <stop offset="100%" stop-color="#78350f" />
      </linearGradient>
      <filter id="sasori_shadow" x="-30%" y="-30%" width="160%" height="160%">
        <feDropShadow dx="0" dy="4" stdDeviation="4" flood-color="#000000" flood-opacity="0.95" />
        <feDropShadow dx="0" dy="-1" stdDeviation="1" flood-color="#fda4af" flood-opacity="0.5" />
      </filter>
    `,
    svgContent: `
      <!-- Deep Crimson Urushi Lacquer Armor -->
      <rect x="3" y="3" width="94" height="94" rx="22" fill="none" stroke="url(#sasori_lacquer)" stroke-width="11" filter="drop-shadow(0 5px 12px rgba(0,0,0,0.95))" />
      <rect x="7" y="7" width="86" height="86" rx="18" fill="none" stroke="url(#sasori_gold)" stroke-width="2.5" />
      <rect x="9.5" y="9.5" width="81" height="81" rx="15" fill="none" stroke="#be123c" stroke-width="1.2" />

      <!-- 4 Summoning Scroll Cylinders on Corners -->
      <g fill="url(#sasori_gold)" stroke="#881337" stroke-width="1" filter="url(#sasori_shadow)">
        <rect x="-2" y="-2" width="16" height="16" rx="4" fill="url(#sasori_lacquer)" stroke="url(#sasori_gold)" stroke-width="1.5" />
        <circle cx="6" cy="6" r="3" fill="#f43f5e" />
        <rect x="86" y="-2" width="16" height="16" rx="4" fill="url(#sasori_lacquer)" stroke="url(#sasori_gold)" stroke-width="1.5" />
        <circle cx="94" cy="6" r="3" fill="#f43f5e" />
        <rect x="-2" y="86" width="16" height="16" rx="4" fill="url(#sasori_lacquer)" stroke="url(#sasori_gold)" stroke-width="1.5" />
        <circle cx="6" cy="94" r="3" fill="#f43f5e" />
        <rect x="86" y="86" width="16" height="16" rx="4" fill="url(#sasori_lacquer)" stroke="url(#sasori_gold)" stroke-width="1.5" />
        <circle cx="94" cy="94" r="3" fill="#f43f5e" />
      </g>

      <!-- Top: Puppet Master Hands Weaving Chakra (-22px) -->
      <g transform="translate(50, -12)" filter="url(#sasori_shadow)">
        <ellipse cx="0" cy="0" rx="18" ry="8" fill="url(#sasori_lacquer)" stroke="url(#sasori_gold)" stroke-width="1.5" />
        <circle cx="0" cy="0" r="4" fill="#f43f5e" filter="drop-shadow(0 0 6px #f43f5e)" />
        <path d="M -14,2 C -20,-8 -26,4 -30,-4" fill="none" stroke="#f43f5e" stroke-width="1.5" filter="drop-shadow(0 0 4px #f43f5e)" />
        <path d="M 14,2 C 20,-8 26,4 30,-4" fill="none" stroke="#f43f5e" stroke-width="1.5" filter="drop-shadow(0 0 4px #f43f5e)" />
      </g>

      <!-- Bottom: Sasori Mechanical Heart Core Relic (+18px) -->
      <g transform="translate(50, 96)" filter="url(#sasori_shadow)">
        <polygon points="-14,-4 14,-4 8,16 -8,16" fill="url(#sasori_lacquer)" stroke="url(#sasori_gold)" stroke-width="1.4" />
        <circle cx="0" cy="6" r="5" fill="#be123c" stroke="#fde047" stroke-width="1" />
        <text x="0" y="9" font-size="7" font-weight="900" text-anchor="middle" fill="#ffffff" font-family="sans-serif">蠍</text>
      </g>
    `
  },

  // 4. Белый Механизм Тикамацу
  {
    id: 'frame_ai_chikamatsu',
    name: 'Белый Механизм Тикамацу',
    rarityColor: '#e0f2fe',
    defs: `
      <linearGradient id="chika_porcelain" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#ffffff" />
        <stop offset="35%" stop-color="#f8fafc" />
        <stop offset="70%" stop-color="#e2e8f0" />
        <stop offset="100%" stop-color="#94a3b8" />
      </linearGradient>
      <linearGradient id="chika_plat" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#ffffff" />
        <stop offset="40%" stop-color="#cbd5e1" />
        <stop offset="80%" stop-color="#64748b" />
        <stop offset="100%" stop-color="#334155" />
      </linearGradient>
      <filter id="chika_shadow" x="-30%" y="-30%" width="160%" height="160%">
        <feDropShadow dx="0" dy="4" stdDeviation="4" flood-color="#000000" flood-opacity="0.95" />
        <feDropShadow dx="-1" dy="-1" stdDeviation="1" flood-color="#ffffff" flood-opacity="0.6" />
      </filter>
    `,
    svgContent: `
      <!-- Glazed Alabaster Porcelain Armor Plates -->
      <rect x="3" y="3" width="94" height="94" rx="22" fill="none" stroke="url(#chika_porcelain)" stroke-width="11" filter="drop-shadow(0 6px 14px rgba(0,0,0,0.95))" />
      <rect x="7.5" y="7.5" width="85" height="85" rx="17" fill="none" stroke="url(#chika_plat)" stroke-width="2.2" />
      <rect x="9.5" y="9.5" width="81" height="81" rx="15" fill="none" stroke="#38bdf8" stroke-width="1" stroke-dasharray="3 2" />

      <!-- Top: Twin Japanese Noh Puppet Masks (-22px) -->
      <g transform="translate(50, -12)" filter="url(#chika_shadow)">
        <polygon points="-24,6 0,-14 24,6 0,16" fill="url(#chika_porcelain)" stroke="url(#chika_plat)" stroke-width="1.4" />
        <circle cx="0" cy="1" r="5" fill="#38bdf8" filter="drop-shadow(0 0 6px #38bdf8)" />
        <circle cx="0" cy="1" r="2" fill="#ffffff" />
      </g>

      <!-- Bottom: Sanbu Kyukai Vacuum Vortex Medallion (+18px) -->
      <g transform="translate(50, 96)" filter="url(#chika_shadow)">
        <circle cx="0" cy="5" r="12" fill="url(#chika_porcelain)" stroke="url(#chika_plat)" stroke-width="1.5" />
        <circle cx="0" cy="5" r="6" fill="#0f172a" stroke="#38bdf8" stroke-width="1" />
        <circle cx="0" cy="5" r="2.5" fill="#38bdf8" filter="drop-shadow(0 0 4px #38bdf8)" />
      </g>
    `
  },

  // 5. Сингулярность Меха-Курамы
  {
    id: 'frame_ai_mecha_kurama',
    name: 'Сингулярность Меха-Курамы',
    rarityColor: '#f97316',
    defs: `
      <linearGradient id="mk_tungsten" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#475569" />
        <stop offset="35%" stop-color="#1e293b" />
        <stop offset="70%" stop-color="#0f172a" />
        <stop offset="100%" stop-color="#020617" />
      </linearGradient>
      <linearGradient id="mk_plasma" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#ffedd5" />
        <stop offset="30%" stop-color="#fb923c" />
        <stop offset="70%" stop-color="#ea580c" />
        <stop offset="100%" stop-color="#7c2d12" />
      </linearGradient>
      <filter id="mk_shadow" x="-30%" y="-30%" width="160%" height="160%">
        <feDropShadow dx="0" dy="4" stdDeviation="4.5" flood-color="#000000" flood-opacity="0.95" />
        <feDropShadow dx="0" dy="0" stdDeviation="6" flood-color="#ea580c" flood-opacity="0.8" />
      </filter>
    `,
    svgContent: `
      <!-- Matte Tungsten Cybernetic Armor -->
      <rect x="3" y="3" width="94" height="94" rx="22" fill="none" stroke="url(#mk_tungsten)" stroke-width="11" filter="drop-shadow(0 6px 14px rgba(0,0,0,0.95))" />
      <rect x="7" y="7" width="86" height="86" rx="18" fill="none" stroke="url(#mk_plasma)" stroke-width="2.5" />
      <rect x="9" y="9" width="82" height="82" rx="16" fill="none" stroke="#ea580c" stroke-width="1.2" />

      <!-- Side Plasma Thruster Tails -->
      <g fill="url(#mk_plasma)" stroke="#7c2d12" stroke-width="1" filter="url(#mk_shadow)">
        <polygon points="-12,24 -4,30 -6,44 -16,40" />
        <polygon points="-14,56 -4,60 -6,74 -18,70" />
        <polygon points="112,24 104,30 106,44 116,40" />
        <polygon points="114,56 104,60 106,74 118,70" />
      </g>

      <!-- Top: Mecha Fox Skull Jaw & Bijuu Singularity Sphere (-24px) -->
      <g transform="translate(50, -12)" filter="url(#mk_shadow)">
        <polygon points="-24,10 -12,-8 12,-8 24,10 0,6" fill="url(#mk_tungsten)" stroke="url(#mk_plasma)" stroke-width="1.5" />
        <!-- Miniature Bijuu Singularity -->
        <circle cx="0" cy="-4" r="8" fill="#180424" stroke="#ea580c" stroke-width="1.5" />
        <circle cx="0" cy="-4" r="4" fill="#ea580c" filter="drop-shadow(0 0 8px #ffedd5)" />
      </g>

      <!-- Bottom: Turbine Chakra Conduits (+18px) -->
      <g transform="translate(50, 96)" filter="url(#mk_shadow)">
        <polygon points="-18,-4 18,-4 12,14 -12,14" fill="url(#mk_tungsten)" stroke="url(#mk_plasma)" stroke-width="1.4" />
        <circle cx="0" cy="5" r="5" fill="#ea580c" filter="drop-shadow(0 0 6px #fb923c)" />
      </g>
    `
  },

  // 6. Блиц-Удар Жёлтой Молнии
  {
    id: 'frame_blitz_lightning',
    name: 'Блиц-Удар Жёлтой Молнии',
    rarityColor: '#facc15',
    defs: `
      <linearGradient id="blitz_gold" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#ffffff" />
        <stop offset="25%" stop-color="#fef08a" />
        <stop offset="55%" stop-color="#facc15" />
        <stop offset="85%" stop-color="#ca8a04" />
        <stop offset="100%" stop-color="#713f12" />
      </linearGradient>
      <filter id="blitz_shadow" x="-30%" y="-30%" width="160%" height="160%">
        <feDropShadow dx="0" dy="4" stdDeviation="4" flood-color="#000000" flood-opacity="0.9" />
        <feDropShadow dx="0" dy="0" stdDeviation="6" flood-color="#facc15" flood-opacity="0.85" />
      </filter>
    `,
    svgContent: `
      <!-- Electrum Gold Aerodynamic Chassis -->
      <rect x="3" y="3" width="94" height="94" rx="20" fill="none" stroke="url(#blitz_gold)" stroke-width="11" filter="drop-shadow(0 5px 12px rgba(0,0,0,0.95))" />
      <rect x="7" y="7" width="86" height="86" rx="16" fill="none" stroke="#ffffff" stroke-width="2" opacity="0.9" />
      <rect x="9" y="9" width="82" height="82" rx="14" fill="none" stroke="#facc15" stroke-width="1.2" />

      <!-- Jagged Lightning Bolts -->
      <path d="M -10,30 L 2,40 L -6,52 L 4,64" fill="none" stroke="#ffffff" stroke-width="2" filter="url(#blitz_shadow)" />
      <path d="M 110,30 L 98,40 L 106,52 L 96,64" fill="none" stroke="#ffffff" stroke-width="2" filter="url(#blitz_shadow)" />

      <!-- Top: Tri-Pronged Flying Thunder God Kunai (-22px) -->
      <g transform="translate(50, -12)" filter="url(#blitz_shadow)">
        <polygon points="0,-18 7,6 -7,6" fill="url(#blitz_gold)" stroke="#ffffff" stroke-width="1.2" />
        <polygon points="-12,2 -4,6 -6,14 -14,10" fill="url(#blitz_gold)" />
        <polygon points="12,2 4,6 6,14 14,10" fill="url(#blitz_gold)" />
        <circle cx="0" cy="1" r="3" fill="#ffffff" filter="drop-shadow(0 0 5px #fef08a)" />
      </g>
    `
  },

  // 7. Абсолютный Ваншот: Иайдо
  {
    id: 'frame_oneshot_iaido',
    name: 'Абсолютный Ваншот: Иайдо',
    rarityColor: '#f43f5e',
    defs: `
      <linearGradient id="iaido_blade" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#ffffff" />
        <stop offset="30%" stop-color="#fda4af" />
        <stop offset="70%" stop-color="#e11d48" />
        <stop offset="100%" stop-color="#4c0519" />
      </linearGradient>
      <linearGradient id="iaido_gold" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#fef08a" />
        <stop offset="50%" stop-color="#eab308" />
        <stop offset="100%" stop-color="#713f12" />
      </linearGradient>
      <filter id="iaido_shadow" x="-30%" y="-30%" width="160%" height="160%">
        <feDropShadow dx="0" dy="4" stdDeviation="4" flood-color="#000000" flood-opacity="0.95" />
        <feDropShadow dx="0" dy="0" stdDeviation="6" flood-color="#f43f5e" flood-opacity="0.85" />
      </filter>
    `,
    svgContent: `
      <!-- Folded Tamahagane Steel with Hamon Wave -->
      <rect x="3" y="3" width="94" height="94" rx="20" fill="none" stroke="url(#iaido_blade)" stroke-width="11" filter="drop-shadow(0 6px 14px rgba(0,0,0,0.95))" />
      <rect x="7" y="7" width="86" height="86" rx="16" fill="none" stroke="url(#iaido_gold)" stroke-width="2" />
      <rect x="9" y="9" width="82" height="82" rx="14" fill="none" stroke="#e11d48" stroke-width="1.2" />

      <!-- Diagonal Slash Vacuum Cleave Across Frame (-20px to 120px) -->
      <line x1="-12" y1="-8" x2="112" y2="108" stroke="#ffffff" stroke-width="2" filter="url(#iaido_shadow)" />

      <!-- Top-Left: Golden Katana Tsuba & Hilt (-20px) -->
      <g transform="translate(14, -6)" filter="url(#iaido_shadow)">
        <ellipse cx="0" cy="0" rx="12" ry="7" fill="url(#iaido_gold)" stroke="#4c0519" stroke-width="1.2" />
        <circle cx="0" cy="0" r="3" fill="#e11d48" />
      </g>
    `
  },

  // 8. Стальная Воля (Flawless)
  {
    id: 'frame_flawless_iron',
    name: 'Стальная Воля (Flawless)',
    rarityColor: '#38bdf8',
    defs: `
      <linearGradient id="iron_chrome" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#ffffff" />
        <stop offset="25%" stop-color="#e2e8f0" />
        <stop offset="55%" stop-color="#94a3b8" />
        <stop offset="80%" stop-color="#475569" />
        <stop offset="100%" stop-color="#0f172a" />
      </linearGradient>
      <filter id="iron_shadow" x="-30%" y="-30%" width="160%" height="160%">
        <feDropShadow dx="0" dy="4" stdDeviation="4" flood-color="#000000" flood-opacity="0.95" />
        <feDropShadow dx="-1" dy="-1" stdDeviation="0.8" flood-color="#ffffff" flood-opacity="0.7" />
      </filter>
    `,
    svgContent: `
      <!-- Flawless Mirror Aerospace Titanium Chassis -->
      <rect x="3" y="3" width="94" height="94" rx="20" fill="none" stroke="url(#iron_chrome)" stroke-width="11" filter="drop-shadow(0 6px 14px rgba(0,0,0,0.95))" />
      <rect x="7" y="7" width="86" height="86" rx="16" fill="none" stroke="#38bdf8" stroke-width="2.5" />
      <rect x="9.5" y="9.5" width="81" height="81" rx="14" fill="none" stroke="#ffffff" stroke-width="1" />

      <!-- 4 Bastion Hexagonal Corner Plates -->
      <g fill="url(#iron_chrome)" stroke="#0f172a" stroke-width="1.2" filter="url(#iron_shadow)">
        <polygon points="0,0 16,0 12,12 0,16" />
        <circle cx="6" cy="6" r="2" fill="#38bdf8" />
        <polygon points="100,0 84,0 88,12 100,16" />
        <circle cx="94" cy="6" r="2" fill="#38bdf8" />
        <polygon points="0,100 16,100 12,88 0,84" />
        <circle cx="6" cy="94" r="2" fill="#38bdf8" />
        <polygon points="100,100 84,100 88,88 100,84" />
        <circle cx="94" cy="94" r="2" fill="#38bdf8" />
      </g>

      <!-- Top: Imposing Aegis Bastion Crest (-20px) -->
      <g transform="translate(50, -12)" filter="url(#iron_shadow)">
        <polygon points="-16,-6 16,-6 10,14 0,20 -10,14" fill="url(#iron_chrome)" stroke="#38bdf8" stroke-width="1.5" />
        <circle cx="0" cy="5" r="5" fill="#0284c7" stroke="#ffffff" stroke-width="1" />
        <circle cx="0" cy="5" r="2" fill="#ffffff" />
      </g>
    `
  },

  // 9. Печать Бьякуго: Возрождение
  {
    id: 'frame_byakugou_clutch',
    name: 'Печать Бьякуго: Возрождение',
    rarityColor: '#d946ef',
    defs: `
      <linearGradient id="byak_obsidian" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#3b0764" />
        <stop offset="40%" stop-color="#1e1b4b" />
        <stop offset="80%" stop-color="#0f0728" />
        <stop offset="100%" stop-color="#020008" />
      </linearGradient>
      <linearGradient id="byak_chakra" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#fae8ff" />
        <stop offset="30%" stop-color="#e879f9" />
        <stop offset="70%" stop-color="#c026d3" />
        <stop offset="100%" stop-color="#701a75" />
      </linearGradient>
      <filter id="byak_shadow" x="-30%" y="-30%" width="160%" height="160%">
        <feDropShadow dx="0" dy="4" stdDeviation="4" flood-color="#000000" flood-opacity="0.95" />
        <feDropShadow dx="0" dy="0" stdDeviation="6" flood-color="#d946ef" flood-opacity="0.85" />
      </filter>
    `,
    svgContent: `
      <!-- Fractured Obsidian Battle Armor -->
      <rect x="3" y="3" width="94" height="94" rx="20" fill="none" stroke="url(#byak_obsidian)" stroke-width="11" filter="drop-shadow(0 6px 14px rgba(0,0,0,0.95))" />
      <rect x="7" y="7" width="86" height="86" rx="16" fill="none" stroke="url(#byak_chakra)" stroke-width="2.5" />
      <rect x="9.5" y="9.5" width="81" height="81" rx="14" fill="none" stroke="#fae8ff" stroke-width="1" />

      <!-- Kintsugi Surging Violet Veins -->
      <path d="M 6,30 Q 14,45 6,65" fill="none" stroke="url(#byak_chakra)" stroke-width="2" filter="url(#byak_shadow)" />
      <path d="M 94,30 Q 86,45 94,65" fill="none" stroke="url(#byak_chakra)" stroke-width="2" filter="url(#byak_shadow)" />

      <!-- Top: Floating Rhomboid Byakugou Diamond Crest (-22px) -->
      <g transform="translate(50, -12)" filter="url(#byak_shadow)">
        <polygon points="0,-16 12,0 0,16 -12,0" fill="url(#byak_chakra)" stroke="#ffffff" stroke-width="1.5" />
        <circle cx="0" cy="0" r="3" fill="#ffffff" filter="drop-shadow(0 0 6px #fae8ff)" />
      </g>
    `
  },

  // 10. Несокрушимый Авангард (5 Streak)
  {
    id: 'frame_streak_unbroken',
    name: 'Несокрушимый Авангард',
    rarityColor: '#f59e0b',
    defs: `
      <linearGradient id="unb_gold" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#ffffff" />
        <stop offset="25%" stop-color="#fef08a" />
        <stop offset="55%" stop-color="#f59e0b" />
        <stop offset="85%" stop-color="#b45309" />
        <stop offset="100%" stop-color="#451a03" />
      </linearGradient>
      <linearGradient id="unb_ruby" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#fecdd3" />
        <stop offset="40%" stop-color="#f43f5e" />
        <stop offset="80%" stop-color="#9f1239" />
        <stop offset="100%" stop-color="#4c0519" />
      </linearGradient>
      <filter id="unb_shadow" x="-30%" y="-30%" width="160%" height="160%">
        <feDropShadow dx="0" dy="4" stdDeviation="4" flood-color="#000000" flood-opacity="0.95" />
        <feDropShadow dx="0" dy="-1" stdDeviation="1" flood-color="#fef08a" flood-opacity="0.6" />
      </filter>
    `,
    svgContent: `
      <!-- Paladin Heavy Aegis Gold Armor -->
      <rect x="3" y="3" width="94" height="94" rx="22" fill="none" stroke="url(#unb_gold)" stroke-width="11" filter="drop-shadow(0 6px 14px rgba(0,0,0,0.95))" />
      <rect x="7" y="7" width="86" height="86" rx="18" fill="none" stroke="#451a03" stroke-width="2.5" />
      <rect x="9" y="9" width="82" height="82" rx="16" fill="none" stroke="url(#unb_gold)" stroke-width="1.2" stroke-dasharray="4 2" />

      <!-- 4 Flank Rubies -->
      <g fill="url(#unb_ruby)" stroke="#fef08a" stroke-width="1" filter="url(#unb_shadow)">
        <polygon points="6,26 12,32 6,38 0,32" />
        <polygon points="6,62 12,68 6,74 0,68" />
        <polygon points="94,26 100,32 94,38 88,32" />
        <polygon points="94,62 100,68 94,74 88,68" />
      </g>

      <!-- Top Apex: Master 5th Ruby & Chevron Victory Crest (-22px) -->
      <g transform="translate(50, -12)" filter="url(#unb_shadow)">
        <polygon points="-18,-4 18,-4 12,14 0,22 -12,14" fill="url(#unb_gold)" stroke="#451a03" stroke-width="1.5" />
        <polygon points="0,-1 8,7 0,15 -8,7" fill="url(#unb_ruby)" stroke="#ffffff" stroke-width="1.2" />
        <circle cx="0" cy="7" r="2.5" fill="#ffffff" filter="drop-shadow(0 0 5px #fecdd3)" />
      </g>
    `
  },

  // 11. Ночной Мотылёк: Восьмые Врата (10 Streak)
  {
    id: 'frame_streak_night_guy',
    name: 'Ночной Мотылёк: Восьмые Врата',
    rarityColor: '#ef4444',
    defs: `
      <linearGradient id="ng_steam" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#fee2e2" />
        <stop offset="25%" stop-color="#ef4444" />
        <stop offset="65%" stop-color="#b91c1c" />
        <stop offset="100%" stop-color="#450a0a" />
      </linearGradient>
      <linearGradient id="ng_magma" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#fef08a" />
        <stop offset="40%" stop-color="#f97316" />
        <stop offset="100%" stop-color="#dc2626" />
      </linearGradient>
      <filter id="ng_shadow" x="-30%" y="-30%" width="160%" height="160%">
        <feDropShadow dx="0" dy="4" stdDeviation="4.5" flood-color="#000000" flood-opacity="0.95" />
        <feDropShadow dx="0" dy="0" stdDeviation="8" flood-color="#ef4444" flood-opacity="0.9" />
      </filter>
    `,
    svgContent: `
      <!-- Fractured Scorched Obsidian Armor -->
      <rect x="3" y="3" width="94" height="94" rx="20" fill="none" stroke="#1c1917" stroke-width="11" filter="drop-shadow(0 6px 14px rgba(0,0,0,0.95))" />
      <rect x="7" y="7" width="86" height="86" rx="16" fill="none" stroke="url(#ng_steam)" stroke-width="2.8" />
      <rect x="9.5" y="9.5" width="81" height="81" rx="14" fill="none" stroke="url(#ng_magma)" stroke-width="1.2" />

      <!-- Coiled Dragon of Boiling Blood Vapor (Top-Right Breakout -24px) -->
      <g transform="translate(68, -12)" filter="url(#ng_shadow)">
        <polygon points="-10,14 10,-6 24,6 4,22" fill="url(#ng_steam)" stroke="#ffffff" stroke-width="1.2" />
        <circle cx="10" cy="2" r="3.5" fill="#fef08a" filter="drop-shadow(0 0 6px #fef08a)" />
      </g>

      <!-- Bottom Impact Crater Lava Burst (+18px) -->
      <g transform="translate(50, 96)" filter="url(#ng_shadow)">
        <polygon points="-22,-4 22,-4 16,14 0,22 -16,14" fill="#1c1917" stroke="url(#ng_magma)" stroke-width="1.4" />
        <circle cx="0" cy="8" r="6" fill="url(#ng_steam)" filter="drop-shadow(0 0 6px #f97316)" />
      </g>
    `
  },

  // 12. Гнев Девятихвостого Лиса
  {
    id: 'frame_kyuubi_wrath',
    name: 'Гнев Девятихвостого Лиса',
    rarityColor: '#f97316',
    defs: `
      <linearGradient id="kyuubi_cloak" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#fef08a" />
        <stop offset="25%" stop-color="#fb923c" />
        <stop offset="65%" stop-color="#ea580c" />
        <stop offset="100%" stop-color="#7c2d12" />
      </linearGradient>
      <linearGradient id="kyuubi_bone" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#ffffff" />
        <stop offset="40%" stop-color="#fde047" />
        <stop offset="80%" stop-color="#d97706" />
        <stop offset="100%" stop-color="#451a03" />
      </linearGradient>
      <filter id="kyuubi_shadow" x="-30%" y="-30%" width="160%" height="160%">
        <feDropShadow dx="0" dy="4" stdDeviation="4.5" flood-color="#000000" flood-opacity="0.95" />
        <feDropShadow dx="0" dy="0" stdDeviation="8" flood-color="#ea580c" flood-opacity="0.9" />
      </filter>
    `,
    svgContent: `
      <!-- Cursed Torii Gate Heavy Iron Frame -->
      <rect x="3" y="3" width="94" height="94" rx="22" fill="none" stroke="#18181b" stroke-width="11" filter="drop-shadow(0 6px 14px rgba(0,0,0,0.95))" />
      <rect x="7" y="7" width="86" height="86" rx="18" fill="none" stroke="url(#kyuubi_cloak)" stroke-width="2.8" />
      <rect x="9.5" y="9.5" width="81" height="81" rx="15" fill="none" stroke="#f97316" stroke-width="1.2" />

      <!-- Nine Swirling Chakra Tail Tips on Perimeter -->
      <g fill="url(#kyuubi_cloak)" stroke="#7c2d12" stroke-width="1" filter="url(#kyuubi_shadow)">
        <polygon points="-12,20 -4,26 -6,40 -16,36" />
        <polygon points="-14,60 -4,64 -6,78 -18,74" />
        <polygon points="112,20 104,26 106,40 116,36" />
        <polygon points="114,60 104,64 106,78 118,74" />
      </g>

      <!-- Top: Horned Carved Ivory Kitsune Skull Mask (-24px) -->
      <g transform="translate(50, -12)" filter="url(#kyuubi_shadow)">
        <polygon points="-18,10 -10,-8 10,-8 18,10 0,16" fill="url(#kyuubi_bone)" stroke="#451a03" stroke-width="1.4" />
        <circle cx="-5" cy="2" r="2.5" fill="#ef4444" />
        <circle cx="5" cy="2" r="2.5" fill="#ef4444" />
      </g>

      <!-- Bottom: Condensed Bijuu Dama in Iron Claws (+18px) -->
      <g transform="translate(50, 96)" filter="url(#kyuubi_shadow)">
        <circle cx="0" cy="5" r="9" fill="#180424" stroke="url(#kyuubi_cloak)" stroke-width="1.5" />
        <circle cx="0" cy="5" r="4.5" fill="#ea580c" filter="drop-shadow(0 0 6px #ea580c)" />
      </g>
    `
  },

  // 13. Вечный Мангекё: Изанаги
  {
    id: 'frame_izanagi_mangekyo',
    name: 'Вечный Мангекё: Изанаги',
    rarityColor: '#a855f7',
    defs: `
      <linearGradient id="iza_obsidian" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#ffffff" />
        <stop offset="35%" stop-color="#cbd5e1" />
        <stop offset="70%" stop-color="#475569" />
        <stop offset="100%" stop-color="#0f172a" />
      </linearGradient>
      <linearGradient id="iza_ruby" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#fca5a5" />
        <stop offset="35%" stop-color="#dc2626" />
        <stop offset="75%" stop-color="#991b1b" />
        <stop offset="100%" stop-color="#180202" />
      </linearGradient>
      <filter id="iza_shadow" x="-30%" y="-30%" width="160%" height="160%">
        <feDropShadow dx="0" dy="4" stdDeviation="4.5" flood-color="#000000" flood-opacity="0.95" />
        <feDropShadow dx="0" dy="0" stdDeviation="8" flood-color="#a855f7" flood-opacity="0.9" />
      </filter>
    `,
    svgContent: `
      <!-- Platinum White-Gold & Obsidian Celestial Medallion -->
      <rect x="3" y="3" width="94" height="94" rx="22" fill="none" stroke="url(#iza_obsidian)" stroke-width="11" filter="drop-shadow(0 6px 14px rgba(0,0,0,0.95))" />
      <rect x="7" y="7" width="86" height="86" rx="18" fill="none" stroke="url(#iza_ruby)" stroke-width="2.5" />
      <rect x="9.5" y="9.5" width="81" height="81" rx="15" fill="none" stroke="#a855f7" stroke-width="1.2" />

      <!-- Side Raven Feathers -->
      <g fill="#09090b" stroke="#a855f7" stroke-width="1" filter="url(#iza_shadow)">
        <path d="M -15,30 C -25,20 -30,40 -15,48 Z" />
        <path d="M 115,30 C 125,20 130,40 115,48 Z" />
      </g>

      <!-- Top: Eternal Mangekyo Sharingan Eye (-24px) -->
      <g transform="translate(50, -12)" filter="url(#iza_shadow)">
        <circle cx="0" cy="0" r="14" fill="url(#iza_obsidian)" stroke="#ffffff" stroke-width="1.4" />
        <circle cx="0" cy="0" r="11" fill="url(#iza_ruby)" />
        <path d="M 0,-8 C 4,-2 4,2 0,8 C -4,2 -4,-2 0,-8 Z" fill="#000000" />
        <path d="M -8,0 C -2,4 2,4 8,0 C 2,-4 -2,-4 -8,0 Z" fill="#000000" />
        <circle cx="0" cy="0" r="3" fill="#000000" stroke="#ffffff" stroke-width="0.8" />
      </g>

      <!-- Bottom: Blind Pearlescent Izanagi Orb Sealed in Gold Kintsugi (+18px) -->
      <g transform="translate(50, 96)" filter="url(#iza_shadow)">
        <circle cx="0" cy="5" r="12" fill="#f8fafc" stroke="#fde047" stroke-width="1.5" />
        <line x1="-8" y1="5" x2="8" y2="5" stroke="#fde047" stroke-width="2" />
        <circle cx="0" cy="5" r="3" fill="#cbd5e1" />
      </g>
    `
  }
];

function buildFrameHtml(f) {
  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <style>
          * { box-sizing: border-box; }
          html, body {
            margin: 0; padding: 0;
            width: 512px; height: 512px;
            background: transparent;
            overflow: hidden;
            display: flex; align-items: center; justify-content: center;
          }
          svg {
            width: 512px; height: 512px;
            display: block;
            filter: drop-shadow(0 16px 32px rgba(0,0,0,0.92));
          }
        </style>
      </head>
      <body>
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="-28 -28 156 156" fill="none">
          <defs>
            ${f.defs}
          </defs>
          ${f.svgContent}
        </svg>
      </body>
    </html>
  `;
}

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 512,
    height: 512,
    show: false,
    transparent: true,
    frame: false,
    webPreferences: { offscreen: true }
  });

  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
  if (!fs.existsSync(distDir)) fs.mkdirSync(distDir, { recursive: true });

  for (const f of FRAMES) {
    const fileName = `${f.id}_mlbb.png`;
    const targetFile = path.join(outDir, fileName);
    const distFile = path.join(distDir, fileName);

    const html = buildFrameHtml(f);
    await win.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html));
    await new Promise(r => setTimeout(r, 150));

    const image = await win.capturePage();
    const pngBuffer = image.toPNG();
    fs.writeFileSync(targetFile, pngBuffer);
    fs.writeFileSync(distFile, pngBuffer);
    console.log(`[GENERATED 3D FRAME]: ${f.id} -> ${fileName} (${pngBuffer.length} bytes)`);
  }

  console.log('Successfully generated all 13 3D MLBB frames in both public and dist directories!');
  app.quit();
});
