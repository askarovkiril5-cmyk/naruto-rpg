/**
 * dojutsuShaderData.js
 * UNIFIED 3D PBR PHYSICAL GLASS ORB (DŌJUTSU RELIC) DATA DEFINITIONS & REGISTRY
 * Standard: MLBB Masterpiece / AAA Photorealistic Optical Shader
 * 
 * Physical Constants:
 * - Crown/Borosilicate Glass IOR: 1.54 (Schlick F0 = 0.04523)
 * - Primary Key Light: 5500K Correlated Color Temperature (warm daylight white #FFF7EA)
 * - Secondary Rim Reflex: Ground bounce / kicker reflection at 135° (lower-right)
 * - Iris Plane Depth: Z = -15px behind front corneal dome
 * - Chromatic Dispersion: Abbe number Vd = 58.6 (Spectral split: Red 1.532, Green 1.540, Violet 1.549)
 */

export const OPTICAL_CONSTANTS = {
  GLASS_IOR: 1.54,
  SCHLICK_F0: Math.pow((1.54 - 1.0) / (1.54 + 1.0), 2), // ~0.04523
  KEYLIGHT_5500K: '#FFF7EA',
  KEYLIGHT_5500K_HALO: '#FFE7D0',
  KEYLIGHT_ANGLE_RAD: (-45 * Math.PI) / 180, // upper-left light source
  SECONDARY_REFLEX_ANGLE_RAD: (135 * Math.PI) / 180, // lower-right rim reflex
  IRIS_DEPTH_Z: -15, // px behind front dome
  MAGNIFICATION_FACTOR: 1.14, // plano-convex thick lens magnification
  CAUSTIC_OFFSET_ANGLE: 138, // internal caustic flare convergence angle (deg)
  ABBE_NUMBER: 58.6,
  DISPERSION_COLORS: {
    RED: '#ff3b56',
    GREEN: '#22d3ee',
    VIOLET: '#a855f7',
    WHITE: '#ffffff'
  },
  AO_SOCKET: {
    CONTACT_SHADOW: 'rgba(0, 0, 0, 0.95)',
    PENUMBRA_SHADOW: 'rgba(5, 0, 10, 0.85)',
    BLUR_PX: 28,
    OFFSET_Y_PX: 16
  }
};

/**
 * Schlick Fresnel approximation for physical glass (IOR 1.54)
 * @param {number} cosTheta Cosine of angle between surface normal and view ray
 * @returns {number} Reflectance ratio [0.0452, 1.0]
 */
export function calculateSchlickFresnel(cosTheta, ior = OPTICAL_CONSTANTS.GLASS_IOR) {
  const f0 = Math.pow((ior - 1.0) / (ior + 1.0), 2);
  const clampedCos = Math.max(0, Math.min(1, cosTheta));
  return f0 + (1.0 - f0) * Math.pow(1.0 - clampedCos, 5);
}

/**
 * FULL CANONICAL DŌJUTSU RELIC REGISTRY (ALL CANONICAL MODELS)
 */
export const DOJUTSU_REGISTRY = {
  // =========================================================================
  // 1. SHARINGAN (1, 2, 3 TOMOE) — RUBY CORE & GOLDEN PRONGS
  // =========================================================================
  sharingan_1: {
    id: 'sharingan_1',
    family: 'Sharingan',
    name: 'Шаринган (1 томоэ)',
    nameEn: 'Sharingan (1-Tomoe Awakening)',
    kanji: '写輪眼 一巴',
    owner: 'Клан Учиха (Пробуждение)',
    tomoeCount: 1,
    rubyCore: true,
    goldenProngs: true,
    stromePalette: [
      { offset: '0%', color: '#ff2d3d' },
      { offset: '28%', color: '#dc0517' },
      { offset: '58%', color: '#99000e' },
      { offset: '82%', color: '#4a0006' },
      { offset: '96%', color: '#180002' },
      { offset: '100%', color: '#050001' }
    ],
    fiberColor: '#ff5c6a',
    prongColor: '#fbbf24',
    prongGlow: 'rgba(251, 191, 36, 0.75)',
    fresnelColor: '#ff8a93',
    causticGlow: '#ff1738',
    causticIntensity: 0.85,
    dispersionColor: '#ff4d6d',
    bgAura: 'rgba(239, 68, 68, 0.65)',
    desc: 'Первичное пробуждение додзюцу клана Учиха. 1 томоэ на алом куполе с золотыми замками-зубцами (golden prongs) и рубиновым ядром.'
  },
  sharingan_2: {
    id: 'sharingan_2',
    family: 'Sharingan',
    name: 'Шаринган (2 томоэ)',
    nameEn: 'Sharingan (2-Tomoe Development)',
    kanji: '写輪眼 二巴',
    owner: 'Клан Учиха (Копирование)',
    tomoeCount: 2,
    rubyCore: true,
    goldenProngs: true,
    stromePalette: [
      { offset: '0%', color: '#ff2838' },
      { offset: '30%', color: '#d60012' },
      { offset: '60%', color: '#92000d' },
      { offset: '84%', color: '#440005' },
      { offset: '96%', color: '#160002' },
      { offset: '100%', color: '#040001' }
    ],
    fiberColor: '#ff4f5e',
    prongColor: '#f59e0b',
    prongGlow: 'rgba(245, 158, 11, 0.8)',
    fresnelColor: '#ff7b85',
    causticGlow: '#ff1234',
    causticIntensity: 0.9,
    dispersionColor: '#ff3366',
    bgAura: 'rgba(239, 68, 68, 0.7)',
    desc: 'Ступень развития: 2 симметричных томоэ под 180°, прецизионное копирование стихийных техник и золотые зажимы фокуса.'
  },
  sharingan_3: {
    id: 'sharingan_3',
    family: 'Sharingan',
    name: 'Шаринган (3 томоэ)',
    nameEn: 'Sharingan (3-Tomoe Mastery)',
    kanji: '写輪眼 三巴',
    owner: 'Клан Учиха (Мастерство)',
    tomoeCount: 3,
    rubyCore: true,
    goldenProngs: true,
    stromePalette: [
      { offset: '0%', color: '#ff2030' },
      { offset: '28%', color: '#ce0010' },
      { offset: '62%', color: '#88000a' },
      { offset: '85%', color: '#3e0004' },
      { offset: '96%', color: '#120001' },
      { offset: '100%', color: '#020000' }
    ],
    fiberColor: '#ff4252',
    prongColor: '#eab308',
    prongGlow: 'rgba(234, 179, 8, 0.85)',
    fresnelColor: '#ff6f7a',
    causticGlow: '#ff0a2e',
    causticIntensity: 0.95,
    dispersionColor: '#ff1a53',
    bgAura: 'rgba(239, 68, 68, 0.8)',
    desc: 'Завершенное мастерство базового Шарингана: триада томоэ (0°, 120°, 240°), золотая корона крепления зрачка, шкала фокуса 48 делений.'
  },

  // =========================================================================
  // 2. MANGEKYO TOP-5 CANONICAL MODELS
  // =========================================================================
  itachi: {
    id: 'itachi',
    family: 'Mangekyo',
    pattern: 'itachi',
    name: 'Мангёкё Итачи (Казагурума)',
    nameEn: 'Itachi Mangekyo Sharingan',
    kanji: '万華鏡写輪眼 鼬',
    owner: 'Итачи Учиха',
    stromePalette: [
      { offset: '0%', color: '#ff1a2b' },
      { offset: '32%', color: '#cc0010' },
      { offset: '64%', color: '#850008' },
      { offset: '86%', color: '#3a0003' },
      { offset: '96%', color: '#110001' },
      { offset: '100%', color: '#020000' }
    ],
    fiberColor: '#ff3d4e',
    fresnelColor: '#ff6673',
    causticGlow: '#ff0526',
    causticIntensity: 0.96,
    dispersionColor: '#ff1447',
    bgAura: 'rgba(220, 38, 38, 0.85)',
    desc: 'Каноническая Казагурума (ветряная мельница) с 3 закрученными органическими лопастями-серпами, открытым алым зрачком и Аматэрасу.'
  },
  sasuke_ms: {
    id: 'sasuke_ms',
    family: 'Mangekyo',
    pattern: 'sasuke_ms',
    name: 'Мангёкё Саске (Чоку-Томоэ)',
    nameEn: 'Sasuke Mangekyo Sharingan',
    kanji: '万華鏡写輪眼 佐助',
    owner: 'Саске Учиха',
    inverted: true,
    stromePalette: [
      { offset: '0%', color: '#050508' },
      { offset: '40%', color: '#07070a' },
      { offset: '75%', color: '#030305' },
      { offset: '95%', color: '#000000' },
      { offset: '100%', color: '#000000' }
    ],
    fiberColor: '#ff2838',
    fresnelColor: '#ff6675',
    causticGlow: '#b91c1c',
    causticIntensity: 0.82,
    dispersionColor: '#e11d48',
    bgAura: 'rgba(185, 28, 28, 0.85)',
    desc: 'Инвертированная 6-конечная прямая звезда Чоку-Томоэ (прямое томоэ) на обсидиановом зеркале с лепестками алого пламени Энтон.'
  },
  madara_ms: {
    id: 'madara_ms',
    family: 'Mangekyo',
    pattern: 'madara_ms',
    name: 'Мангёкё Мадары (Трилистник)',
    nameEn: 'Madara Mangekyo Sharingan',
    kanji: '万華鏡写輪眼 斑',
    owner: 'Мадара Учиха',
    stromePalette: [
      { offset: '0%', color: '#ff2032' },
      { offset: '30%', color: '#c90012' },
      { offset: '62%', color: '#82000a' },
      { offset: '85%', color: '#380004' },
      { offset: '96%', color: '#100001' },
      { offset: '100%', color: '#020000' }
    ],
    fiberColor: '#ff4758',
    fresnelColor: '#ff707c',
    causticGlow: '#ff0f30',
    causticIntensity: 0.95,
    dispersionColor: '#ff1f54',
    bgAura: 'rgba(225, 29, 72, 0.85)',
    desc: 'Монолитный трилистник с 3 взаимосвязанными кольцевыми томоэ, алыми окнами-апертурами и изолированным зрачком. Абсолютное Сусаноо.'
  },
  kamui: {
    id: 'kamui',
    family: 'Mangekyo',
    pattern: 'kamui',
    name: 'Камуи Обито (Сингулярность)',
    nameEn: 'Obito / Kakashi Kamui',
    kanji: '万華鏡写輪眼 神威',
    owner: 'Обито Учиха / Какаши Хатаке',
    stromePalette: [
      { offset: '0%', color: '#ff1c2e' },
      { offset: '30%', color: '#c4000f' },
      { offset: '60%', color: '#7e0009' },
      { offset: '84%', color: '#340003' },
      { offset: '95%', color: '#0f0001' },
      { offset: '100%', color: '#020000' }
    ],
    fiberColor: '#ff4051',
    fresnelColor: '#ff6876',
    causticGlow: '#e11d48',
    causticIntensity: 0.94,
    dispersionColor: '#f43f5e',
    bgAura: 'rgba(225, 29, 72, 0.85)',
    desc: 'Вихревая воронка сингулярности: 3 хищных клыка-крюка, закручивающихся внутрь пространственно-временного горизонта событий.'
  },
  shisui: {
    id: 'shisui',
    family: 'Mangekyo',
    pattern: 'shisui',
    name: 'Мангёкё Шисуи (Котоамацуками)',
    nameEn: 'Shisui Kotoamatsukami',
    kanji: '万華鏡写輪眼 止水',
    owner: 'Шисуи Учиха',
    stromePalette: [
      { offset: '0%', color: '#ff2636' },
      { offset: '32%', color: '#cb0011' },
      { offset: '62%', color: '#84000a' },
      { offset: '85%', color: '#390004' },
      { offset: '96%', color: '#110001' },
      { offset: '100%', color: '#020000' }
    ],
    fiberColor: '#ff4d5d',
    fresnelColor: '#ff7582',
    causticGlow: '#ff1435',
    causticIntensity: 0.95,
    dispersionColor: '#ff295e',
    bgAura: 'rgba(239, 68, 68, 0.85)',
    desc: '4-лопастной аэродинамический сюрикен Котоамацуками под 45° с оптической центральной мишенью (алое кольцо + точечный зрачок).'
  },

  // =========================================================================
  // 3. BYAKUGAN (MOON-PEARL TRANSLUCENT CRYSTAL & BAGUA 64 PALMS)
  // =========================================================================
  byakugan_clarity: {
    id: 'byakugan_1',
    family: 'Byakugan',
    pattern: 'byakugan_1',
    name: 'Бьякуган (Око Ясности 360°)',
    nameEn: 'Byakugan (Clarity Stage 1)',
    kanji: '白眼 明鏡',
    owner: 'Клан Хьюга',
    pearlGlass: true,
    stromePalette: [
      { offset: '0%', color: '#ffffff' },
      { offset: '22%', color: '#f8faff' },
      { offset: '50%', color: '#e0ecff' },
      { offset: '76%', color: '#bcd7ff' },
      { offset: '94%', color: '#8cb7ff' },
      { offset: '100%', color: '#4a85f6' }
    ],
    fiberColor: '#ffffff',
    fresnelColor: '#e0f2fe',
    causticGlow: '#38bdf8',
    causticIntensity: 0.92,
    dispersionColor: '#38bdf8',
    bgAura: 'rgba(147, 197, 253, 0.7)',
    desc: 'Лунно-жемчужный полупрозрачный кристалл с круговым обзором 360°, фокусным кольцом и 4 осевыми кардинальными маркерами.'
  },
  byakugan_tenketsu: {
    id: 'byakugan_2',
    family: 'Byakugan',
    pattern: 'byakugan_2',
    name: 'Бьякуган (Сеть Кейракукей)',
    nameEn: 'Byakugan (Tenketsu Vision Stage 2)',
    kanji: '白眼 経絡系',
    owner: 'Клан Хьюга',
    pearlGlass: true,
    stromePalette: [
      { offset: '0%', color: '#ffffff' },
      { offset: '24%', color: '#f5f9ff' },
      { offset: '52%', color: '#dbeafe' },
      { offset: '78%', color: '#b2d3fe' },
      { offset: '94%', color: '#7eb1fe' },
      { offset: '100%', color: '#3b82f6' }
    ],
    fiberColor: '#ffffff',
    fresnelColor: '#bae6fd',
    causticGlow: '#0284c7',
    causticIntensity: 0.94,
    dispersionColor: '#00e5ff',
    bgAura: 'rgba(147, 197, 253, 0.75)',
    desc: 'Пульсирующие лазурные нити чакры Кейракукей и 16 сияющих узлов Тэнкэцу вокруг двойного кольца глубины.'
  },
  byakugan_bagua: {
    id: 'byakugan_3',
    family: 'Byakugan',
    pattern: 'byakugan_3',
    name: 'Бьякуган (Поле Багуа 64 ладоней)',
    nameEn: 'Byakugan (Bagua 64 Palms Stage 3)',
    kanji: '白眼 八卦六十四掌',
    owner: 'Клан Хьюга (Мастерство Дзюкэн)',
    pearlGlass: true,
    stromePalette: [
      { offset: '0%', color: '#ffffff' },
      { offset: '25%', color: '#f8faff' },
      { offset: '55%', color: '#dbeafe' },
      { offset: '80%', color: '#bfdbfe' },
      { offset: '95%', color: '#93c5fd' },
      { offset: '100%', color: '#3b82f6' }
    ],
    fiberColor: '#ffffff',
    fresnelColor: '#e0f2fe',
    causticGlow: '#0284c7',
    causticIntensity: 0.96,
    dispersionColor: '#38bdf8',
    bgAura: 'rgba(147, 197, 253, 0.8)',
    desc: 'Высшее поле Хаккэ: ровно 3 концентрических кольца, 8 Сакральных Триграмм Багуа (八卦), центральный символ Тайцзи Инь-Ян.'
  },

  // =========================================================================
  // 5. RINNEGAN & RINNE-SHARINGAN (COSMIC RIPPLE SPHERES)
  // =========================================================================
  rinnegan: {
    id: 'rinnegan',
    family: 'Rinnegan',
    pattern: 'rinnegan',
    name: 'Риннеган Шести Путей',
    nameEn: 'Rinnegan of Six Paths',
    kanji: '輪廻眼 六道',
    owner: 'Мудрец Шести Путей / Пейн / Нагато',
    stromePalette: [
      { offset: '0%', color: '#faf5ff' },
      { offset: '22%', color: '#e9d5ff' },
      { offset: '52%', color: '#c084fc' },
      { offset: '76%', color: '#7e22ce' },
      { offset: '94%', color: '#3b0764' },
      { offset: '100%', color: '#120221' }
    ],
    fiberColor: '#e9d5ff',
    fresnelColor: '#d8b4fe',
    causticGlow: '#9333ea',
    causticIntensity: 0.95,
    dispersionColor: '#c084fc',
    bgAura: 'rgba(192, 132, 252, 0.8)',
    desc: 'Глубокая космическая сфера с 6 концентрическими гравитационными кольцами Шести Путей и сингулярным темным зрачком.'
  },
  rinnegan_sasuke: {
    id: 'rinnegan_sasuke',
    family: 'Rinnegan',
    pattern: 'sasuke',
    name: 'Риннеган Саске (Аменотедзикара)',
    nameEn: 'Sasuke 6-Tomoe Rinnegan',
    kanji: '輪廻眼 佐助 六巴',
    owner: 'Саске Учиха',
    stromePalette: [
      { offset: '0%', color: '#faf5ff' },
      { offset: '24%', color: '#ebd5ff' },
      { offset: '54%', color: '#c084fc' },
      { offset: '78%', color: '#7e22ce' },
      { offset: '94%', color: '#3b0764' },
      { offset: '100%', color: '#130222' }
    ],
    fiberColor: '#e9d5ff',
    fresnelColor: '#d8b4fe',
    causticGlow: '#a855f7',
    causticIntensity: 0.95,
    dispersionColor: '#c084fc',
    bgAura: 'rgba(192, 132, 252, 0.85)',
    desc: 'Ровно 6 томоэ на 2 внутренних кольцах фиолетовой космической сферы (3 на r=46, 3 со сдвигом 60° на r=62). Аменотедзикара.'
  },
  rinne_sharingan: {
    id: 'rinne_sharingan',
    family: 'Rinnegan',
    pattern: 'rinne_sharingan',
    name: 'Ринне-Шаринган (Кагуя / 9 томоэ)',
    nameEn: 'Rinne-Sharingan (9-Tomoe Infinite Tsukuyomi)',
    kanji: '輪廻写輪眼 九巴',
    owner: 'Кагуя Ооцуцуки / Мадара Учиха',
    rubyCore: true,
    stromePalette: [
      { offset: '0%', color: '#ff2234' },
      { offset: '28%', color: '#cc0011' },
      { offset: '60%', color: '#88000b' },
      { offset: '84%', color: '#3e0004' },
      { offset: '95%', color: '#130001' },
      { offset: '100%', color: '#030000' }
    ],
    fiberColor: '#ff4d5e',
    fresnelColor: '#ff7b88',
    causticGlow: '#ff0f31',
    causticIntensity: 0.98,
    dispersionColor: '#ff2055',
    bgAura: 'rgba(239, 68, 68, 0.9)',
    desc: 'Канонический первородный глаз Ооцуцуки: 4 концентрических кольца на алом куполе и ровно 9 томоэ (3 кольца по 3 томоэ).'
  },

  // =========================================================================
  // 6. TENSEIGAN (CYAN-AZURE 8-PETAL CELESTIAL FLOWER)
  // =========================================================================
  tenseigan: {
    id: 'byakugan_awakened',
    family: 'Tenseigan',
    pattern: 'tenseigan',
    name: 'Тэнсэйган (Цветок Реинкарнации)',
    nameEn: 'Tenseigan (Otsutsuki Celestial Flower)',
    kanji: '転生眼 羽村',
    owner: 'Хамура Ооцуцуки / Тонери',
    celestialFlower: true,
    stromePalette: [
      { offset: '0%', color: '#ffffff' },
      { offset: '20%', color: '#c8f9ff' },
      { offset: '50%', color: '#00d4ff' },
      { offset: '78%', color: '#0066cc' },
      { offset: '95%', color: '#002666' },
      { offset: '100%', color: '#000f2e' }
    ],
    fiberColor: '#38bdf8',
    fresnelColor: '#7dd3fc',
    causticGlow: '#00e5ff',
    causticIntensity: 0.98,
    dispersionColor: '#00f5ff',
    bgAura: 'rgba(0, 212, 255, 0.85)',
    desc: 'Божественный 8-лепестковый цветок чакры Хамуры Ооцуцуки. Сапфировые лезвия, сверкающие лучи и 8 орбитальных звезд.'
  },

  // =========================================================================
  // 7. IKADZUTIGAN (GOLDEN & CYAN TESLA LIGHTNING ARCS)
  // =========================================================================
  ikadzutigan_1: {
    id: 'ikadzutigan_1',
    family: 'Ikadzutigan',
    pattern: 'ikadzutigan_1',
    name: 'Икадзутиган (1 разряд / Статика)',
    nameEn: 'Ikadzutigan (Dielectric Spark)',
    kanji: '雷眼 電離',
    owner: 'Клан Тэнрай (Райдзин)',
    stromePalette: [
      { offset: '0%', color: '#e0f2fe' },
      { offset: '18%', color: '#38bdf8' },
      { offset: '42%', color: '#9333ea' },
      { offset: '72%', color: '#3b0764' },
      { offset: '92%', color: '#150228' },
      { offset: '100%', color: '#04000a' }
    ],
    fiberColor: '#00ffff',
    fresnelColor: '#00ffff',
    causticGlow: '#00e5ff',
    causticIntensity: 0.92,
    dispersionColor: '#a855f7',
    bgAura: 'rgba(56, 189, 248, 0.75)',
    desc: 'Ионизационные кольца предпробоя и главный ствол молнии Райдзина с искровым конденсатором на острие.'
  },
  ikadzutigan_2: {
    id: 'ikadzutigan_2',
    family: 'Ikadzutigan',
    pattern: 'ikadzutigan_2',
    name: 'Икадзутиган (2 дуги / Дуговой ток Тесла)',
    nameEn: 'Ikadzutigan (Tesla Resonant Arcs)',
    kanji: '雷眼 雙弧',
    owner: 'Клан Тэнрай',
    stromePalette: [
      { offset: '0%', color: '#e0f2fe' },
      { offset: '16%', color: '#38bdf8' },
      { offset: '38%', color: '#9333ea' },
      { offset: '70%', color: '#3b0764' },
      { offset: '90%', color: '#150228' },
      { offset: '100%', color: '#04000a' }
    ],
    fiberColor: '#00ffff',
    fresnelColor: '#38bdf8',
    causticGlow: '#00ffff',
    causticIntensity: 0.94,
    dispersionColor: '#c084fc',
    bgAura: 'rgba(56, 189, 248, 0.8)',
    desc: 'Высокочастотные дуговые плазменные мосты Тесла слева и справа, резонаторное кольцо и 2 зеркальные громовые ветви.'
  },
  ikadzutigan_3: {
    id: 'ikadzutigan_3',
    family: 'Ikadzutigan',
    pattern: 'ikadzutigan_3',
    name: 'Икадзутиган (3 клыка / Каскад Тесла)',
    nameEn: 'Ikadzutigan (Tri-Phase Delta Cascade)',
    kanji: '雷眼 雷刃',
    owner: 'Клан Тэнрай',
    stromePalette: [
      { offset: '0%', color: '#e0f2fe' },
      { offset: '14%', color: '#38bdf8' },
      { offset: '36%', color: '#9333ea' },
      { offset: '68%', color: '#3b0764' },
      { offset: '88%', color: '#150228' },
      { offset: '100%', color: '#04000a' }
    ],
    fiberColor: '#00ffff',
    fresnelColor: '#00ffff',
    causticGlow: '#38bdf8',
    causticIntensity: 0.96,
    dispersionColor: '#e879f9',
    bgAura: 'rgba(168, 85, 247, 0.85)',
    desc: 'Трехфазный Дельта-резонатор Райдзина: 3 громовых серпа-клыка, триграммы Грома Чжэнь (☳) и паутина коронного пробоя.'
  },
  ikadzutigan_awakened: {
    id: 'ikadzutigan_awakened',
    family: 'Ikadzutigan',
    pattern: 'ikadzutigan_awakened',
    name: 'Икадзутиган (Высший Райдзин / Чёрная Молния)',
    nameEn: 'Ikadzutigan Awakened (Kuroraiton Singularity)',
    kanji: '雷眼 神変 黒雷',
    owner: 'Клан Тэнрай (Божественная форма)',
    stromePalette: [
      { offset: '0%', color: '#ffffff' },
      { offset: '12%', color: '#00ffff' },
      { offset: '30%', color: '#7e22ce' },
      { offset: '65%', color: '#2e0854' },
      { offset: '88%', color: '#0d0118' },
      { offset: '100%', color: '#020005' }
    ],
    fiberColor: '#00ffff',
    fresnelColor: '#00ffff',
    causticGlow: '#00f5ff',
    causticIntensity: 0.98,
    dispersionColor: '#c084fc',
    bgAura: 'rgba(56, 189, 248, 0.9)',
    desc: 'Октаграмма Райдзина, 4 кардинальных разряда Черной Молнии Курорайтон, 4 священных барабана с золотыми томоэ и плазменное ядро.'
  },

  // =========================================================================
  // 7. AOIGAN (OCEANIC SHINKAI VORTEX & ABYSSAL ARMOR)
  // =========================================================================
  aoigan_1: {
    id: 'aoigan_1',
    family: 'Aoigan',
    pattern: 'aoigan_1',
    name: 'Аойган (1 капля)',
    nameEn: 'Aoigan (1-Drop Hydro Accord)',
    kanji: '青眼 一滴',
    owner: 'Клан Синкай',
    stromePalette: [
      { offset: '0%', color: '#e0f7fa' },
      { offset: '25%', color: '#22d3ee' },
      { offset: '55%', color: '#0891b2' },
      { offset: '80%', color: '#0e7490' },
      { offset: '95%', color: '#083344' },
      { offset: '100%', color: '#021820' }
    ],
    fiberColor: '#67e8f9',
    fresnelColor: '#a5f3fc',
    causticGlow: '#06b6d4',
    causticIntensity: 0.94,
    dispersionColor: '#22d3ee',
    bgAura: 'rgba(6, 182, 212, 0.85)',
    desc: 'Лазурное око клана Синкай 1 ступени: гидродинамическое восприятие и разгон нервной проводимости.'
  },
  aoigan_2: {
    id: 'aoigan_2',
    family: 'Aoigan',
    pattern: 'aoigan_2',
    name: 'Аойган (2 капли)',
    nameEn: 'Aoigan (2-Drop Fluid Current)',
    kanji: '青眼 雙滴',
    owner: 'Клан Синкай',
    stromePalette: [
      { offset: '0%', color: '#e0f7fa' },
      { offset: '24%', color: '#06b6d4' },
      { offset: '55%', color: '#0284c7' },
      { offset: '80%', color: '#0369a1' },
      { offset: '95%', color: '#082f49' },
      { offset: '100%', color: '#021820' }
    ],
    fiberColor: '#38bdf8',
    fresnelColor: '#7dd3fc',
    causticGlow: '#0284c7',
    causticIntensity: 0.95,
    dispersionColor: '#38bdf8',
    bgAura: 'rgba(2, 132, 199, 0.85)',
    desc: '2 лазурные капли: ускорение синапсов и чтение встречных водных и физических ударов.'
  },
  aoigan_3: {
    id: 'aoigan_3',
    family: 'Aoigan',
    pattern: 'aoigan_3',
    name: 'Аойган (3 капли / Водоворот)',
    nameEn: 'Aoigan (3-Drop Maelstrom)',
    kanji: '青眼 三滴',
    owner: 'Клан Синкай',
    stromePalette: [
      { offset: '0%', color: '#ecfeff' },
      { offset: '22%', color: '#06b6d4' },
      { offset: '54%', color: '#0284c7' },
      { offset: '80%', color: '#075985' },
      { offset: '95%', color: '#0c4a6e' },
      { offset: '100%', color: '#02141e' }
    ],
    fiberColor: '#00e5ff',
    fresnelColor: '#67e8f9',
    causticGlow: '#00d4ff',
    causticIntensity: 0.96,
    dispersionColor: '#00f5ff',
    bgAura: 'rgba(6, 182, 212, 0.9)',
    desc: '3 капли водоворота Синкай: максимальное гидроускорение.'
  },
  aoigan_awakened: {
    id: 'aoigan_awakened',
    family: 'Aoigan',
    pattern: 'aoigan_awakened',
    name: 'Аойган (Глубинная Бездна / Доспех Глубин)',
    nameEn: 'Aoigan Awakened (Abyssal Sovereign)',
    kanji: '青眼 深淵 魚鱗鎧',
    owner: 'Клан Синкай (Пробужденный)',
    stromePalette: [
      { offset: '0%', color: '#ffffff' },
      { offset: '20%', color: '#22d3ee' },
      { offset: '50%', color: '#0284c7' },
      { offset: '78%', color: '#1e3a8a' },
      { offset: '94%', color: '#0f172a' },
      { offset: '100%', color: '#020617' }
    ],
    fiberColor: '#67e8f9',
    fresnelColor: '#38bdf8',
    causticGlow: '#00e5ff',
    causticIntensity: 0.98,
    dispersionColor: '#00f5ff',
    bgAura: 'rgba(6, 182, 212, 0.95)',
    desc: '6 чешуйчатых лепестков Бездны Гёрин но Ёрой, сапфировый вихрь и абсолютная сверхзвуковая реакция.'
  },

  // =========================================================================
  // 8. KINGAN (GOLDEN CLEAVING PRISM)
  // =========================================================================
  kingan_1: {
    id: 'kingan_1',
    family: 'Kingan',
    pattern: 'kingan_1',
    name: 'Кинган (1 кольцо фокуса)',
    nameEn: 'Kingan (Golden Calibration 1)',
    kanji: '金眼 一輪',
    owner: 'Золотой Клан',
    stromePalette: [
      { offset: '0%', color: '#fffbeb' },
      { offset: '25%', color: '#fde047' },
      { offset: '55%', color: '#ca8a04' },
      { offset: '78%', color: '#854d0e' },
      { offset: '94%', color: '#451a03' },
      { offset: '100%', color: '#1c0a00' }
    ],
    fiberColor: '#fef08a',
    fresnelColor: '#fef08a',
    causticGlow: '#facc15',
    causticIntensity: 0.94,
    dispersionColor: '#f59e0b',
    bgAura: 'rgba(250, 204, 21, 0.75)',
    desc: 'Золотое рассекающее око 1 ступени: калибровка фокуса на узлах чакры.'
  },
  kingan_2: {
    id: 'kingan_2',
    family: 'Kingan',
    pattern: 'kingan_2',
    name: 'Кинган (2 кольца анализа)',
    nameEn: 'Kingan (Golden Calibration 2)',
    kanji: '金眼 二輪',
    owner: 'Золотой Клан',
    stromePalette: [
      { offset: '0%', color: '#fffbeb' },
      { offset: '24%', color: '#facc15' },
      { offset: '54%', color: '#ca8a04' },
      { offset: '78%', color: '#854d0e' },
      { offset: '94%', color: '#451a03' },
      { offset: '100%', color: '#1c0a00' }
    ],
    fiberColor: '#fef08a',
    fresnelColor: '#fef08a',
    causticGlow: '#facc15',
    causticIntensity: 0.95,
    dispersionColor: '#f59e0b',
    bgAura: 'rgba(250, 204, 21, 0.8)',
    desc: '2 золотых кольца: анализ швов и узлов чакры.'
  },
  kingan_3: {
    id: 'kingan_3',
    family: 'Kingan',
    pattern: 'kingan_3',
    name: 'Кинган (3 кольца рассечения)',
    nameEn: 'Kingan (Golden Calibration 3)',
    kanji: '金眼 三輪',
    owner: 'Золотой Клан',
    stromePalette: [
      { offset: '0%', color: '#ffffff' },
      { offset: '22%', color: '#fde047' },
      { offset: '52%', color: '#eab308' },
      { offset: '76%', color: '#a16207' },
      { offset: '94%', color: '#542a06' },
      { offset: '100%', color: '#1e0c01' }
    ],
    fiberColor: '#ffffff',
    fresnelColor: '#fef08a',
    causticGlow: '#facc15',
    causticIntensity: 0.96,
    dispersionColor: '#fbbf24',
    bgAura: 'rgba(250, 204, 21, 0.85)',
    desc: '3 золотых кольца с клинописными рунами печатей.'
  },
  kingan_awakened: {
    id: 'kingan_awakened',
    family: 'Kingan',
    pattern: 'kingan_awakened',
    name: 'Кинган (Печать разрушения)',
    nameEn: 'Kingan (Golden Sovereign Sovereign)',
    kanji: '金眼 破滅印',
    owner: 'Золотой Клан (Пробужденный)',
    stromePalette: [
      { offset: '0%', color: '#ffffff' },
      { offset: '22%', color: '#fef08a' },
      { offset: '52%', color: '#eab308' },
      { offset: '78%', color: '#a16207' },
      { offset: '94%', color: '#542a06' },
      { offset: '100%', color: '#1e0c01' }
    ],
    fiberColor: '#ffffff',
    fresnelColor: '#fef08a',
    causticGlow: '#facc15',
    causticIntensity: 0.98,
    dispersionColor: '#fbbf24',
    bgAura: 'rgba(250, 204, 21, 0.9)',
    desc: 'Октагональная призма Золотого Суверена с 4 перекрестными лазерами разрушения техник.'
  }
};

// Aliases for direct ID indexing
DOJUTSU_REGISTRY.byakugan_1 = DOJUTSU_REGISTRY.byakugan_clarity;
DOJUTSU_REGISTRY.byakugan_2 = DOJUTSU_REGISTRY.byakugan_tenketsu;
DOJUTSU_REGISTRY.byakugan_3 = DOJUTSU_REGISTRY.byakugan_bagua;
DOJUTSU_REGISTRY.byakugan_awakened = DOJUTSU_REGISTRY.tenseigan;
DOJUTSU_REGISTRY.rinnegan_awakened = DOJUTSU_REGISTRY.rinnegan_sasuke;

/**
 * Resolver for finding shader config from pattern/family/stageId
 */
export function getDojutsuShaderConfig(pattern = '', family = '', stageId = '') {
  const p = String(pattern || '').toLowerCase();
  const f = String(family || '').toLowerCase();
  const s = String(stageId || '').toLowerCase();

  // Direct ID check
  if (DOJUTSU_REGISTRY[s]) return DOJUTSU_REGISTRY[s];
  if (DOJUTSU_REGISTRY[p]) return DOJUTSU_REGISTRY[p];

  // Specific canonical matches
  if (p === 'itachi' || s === 'itachi') return DOJUTSU_REGISTRY.itachi;
  if (p === 'sasuke_ms' || s === 'sasuke_ms' || p === 'sasuke' || s === 'sasuke') return DOJUTSU_REGISTRY.sasuke_ms;
  if (p === 'madara_ms' || s === 'madara_ms' || p === 'madara' || s === 'madara') return DOJUTSU_REGISTRY.madara_ms;
  if (p === 'kamui' || s === 'kamui') return DOJUTSU_REGISTRY.kamui;
  if (p === 'shisui' || s === 'shisui') return DOJUTSU_REGISTRY.shisui;

  // Rinne-Sharingan
  if (p.includes('rinne_sharingan') || s.includes('rinne_sharingan') || p === 'kaguya') return DOJUTSU_REGISTRY.rinne_sharingan;

  // Rinnegan
  if (p.includes('sasuke') && (f.includes('rinne') || s.includes('rinne'))) return DOJUTSU_REGISTRY.rinnegan_sasuke;
  if (s === 'rinnegan_awakened' || p === 'rinnegan_awakened') return DOJUTSU_REGISTRY.rinnegan_sasuke;
  if (f.includes('rinne') || s.includes('rinne')) return DOJUTSU_REGISTRY.rinnegan;

  // Tenseigan
  if (s === 'byakugan_awakened' || p === 'tensei' || p === 'tenseigan' || f.includes('tensei')) return DOJUTSU_REGISTRY.tenseigan;

  // Byakugan stages
  if (s === 'byakugan_3' || p === 'byakugan_3') return DOJUTSU_REGISTRY.byakugan_bagua;
  if (s === 'byakugan_2' || p === 'byakugan_2') return DOJUTSU_REGISTRY.byakugan_tenketsu;
  if (s === 'byakugan_1' || p === 'byakugan_1' || f.includes('byakugan')) return DOJUTSU_REGISTRY.byakugan_clarity;

  // Aoigan stages
  if (s === 'aoigan_awakened' || p === 'aoigan_awakened') return DOJUTSU_REGISTRY.aoigan_awakened;
  if (s === 'aoigan_3' || p === 'aoigan_3') return DOJUTSU_REGISTRY.aoigan_3;
  if (s === 'aoigan_2' || p === 'aoigan_2') return DOJUTSU_REGISTRY.aoigan_2;
  if (s.includes('aoigan') || p.includes('aoigan') || f.includes('aoigan') || f.includes('синкай')) return DOJUTSU_REGISTRY.aoigan_1;

  // Ikadzutigan stages
  if (s === 'ikadzutigan_awakened' || p === 'ikadzutigan_awakened') return DOJUTSU_REGISTRY.ikadzutigan_awakened;
  if (s === 'ikadzutigan_3' || p === 'ikadzutigan_3') return DOJUTSU_REGISTRY.ikadzutigan_3;
  if (s === 'ikadzutigan_2' || p === 'ikadzutigan_2') return DOJUTSU_REGISTRY.ikadzutigan_2;
  if (s.includes('ikadzutigan') || p.includes('ikadzutigan') || f.includes('ikadzutigan') || f.includes('тэнрай')) return DOJUTSU_REGISTRY.ikadzutigan_1;

  // Kingan stages
  if (s === 'kingan_awakened' || p === 'kingan_awakened') return DOJUTSU_REGISTRY.kingan_awakened;
  if (s === 'kingan_3' || p === 'kingan_3') return DOJUTSU_REGISTRY.kingan_3;
  if (s === 'kingan_2' || p === 'kingan_2') return DOJUTSU_REGISTRY.kingan_2;
  if (s.includes('kingan') || p.includes('kingan') || f.includes('kingan')) return DOJUTSU_REGISTRY.kingan_1;

  // Sharingan stages
  if (s === 'sharingan_1' || p === 'sharingan_1') return DOJUTSU_REGISTRY.sharingan_1;
  if (s === 'sharingan_2' || p === 'sharingan_2') return DOJUTSU_REGISTRY.sharingan_2;
  if (s === 'sharingan_3' || p === 'sharingan_3') return DOJUTSU_REGISTRY.sharingan_3;
  if (s === 'mangekyo' || p === 'mangekyo' || f.includes('mangekyo') || f.includes('sharingan')) return DOJUTSU_REGISTRY.sasuke_ms;

  return DOJUTSU_REGISTRY.sharingan_3;
}
