import React from 'react';

/**
 * clanEmblemsData.jsx
 * Элитная коллекция императорских гербов и медальонов кланов (Kamon 3D Masterpiece Edition):
 * Стандарт детализации кинематографической иконки игры (icon.png):
 * - [0] Корона чакры (Corona & Lightning Arcs) - вырывается за пределы обода (overflow="visible")
 * - [1] Чеканный трехмерный золотой обод с 12 заклепками
 * - [2] Кованая пластина протектора из титана со следами сражений (Battle Scars & Hex Bolts)
 * - [3] Двухкомпонентный вихревой диск Инь-Ян (темный титан + клановый цветной лак)
 * - [4] Сакральные узоры и рельефная фаска
 * - [5] Скульптурный 3D-символ клана с металлической фаской (feDropShadow)
 * - [6] Центральное фотонное око со звездой-бликом (Lens Flare Star)
 * - [7] Купольный софтбокс-блик стекла и контурный рефлекс Френеля
 */

export const CLAN_EMBLEMS = [
  {
    id: 'emblem_uchiha',
    name: 'Герб Учиха (Огненный Веер & Томоэ)',
    kanji: 'うちは',
    element: 'FIRE',
    elementBadge: '🔥 Катон & Шаринган',
    themeColor: '#ef4444',
    bgGradient: 'from-rose-950 via-zinc-950 to-red-950',
    borderColor: 'border-red-500/50',
    glowColor: 'shadow-red-500/40',
    defaultMotto: 'Тот, кто владеет пламенем, разгоняет тьму!',
    desc: 'Легендарный церемониальный веер Учиха Гунбай из кости и рубинового шелка. Окаймлен золотыми томоэ Шарингана, кованой пластиной с боевыми шрамами и ревущей огненной короной Катона.',
    
    imageSrc: './clans/emblem_uchiha_mlbb.png',
    renderSvg: (className = "w-12 h-12") => (
      <img 
        src="./clans/emblem_uchiha_mlbb.png" 
        alt="Герб Учиха (Огненный Веер & Томоэ)" 
        className={`${className} object-contain pointer-events-none select-none drop-shadow-[0_6px_14px_rgba(0,0,0,0.85)]`} 
      />
    ),
  },
  {
    id: 'emblem_uzumaki',
    name: 'Герб Удзумаки (Алая Спираль & Фуиндзюцу)',
    kanji: 'うずまき',
    element: 'SEALING',
    elementBadge: '🌀 Фуиндзюцу & Жизнь',
    themeColor: '#f97316',
    bgGradient: 'from-orange-950 via-zinc-950 to-red-950',
    borderColor: 'border-orange-500/50',
    glowColor: 'shadow-orange-500/40',
    defaultMotto: 'Воля водоворота никогда не угаснет!',
    desc: 'Священный вихрь Удзусио: кованый золотой обод, цепи чакры Конго Фуса, 4 священные печати Сики Фудзин и раскаленное ядро жизненной силы.',
    
    imageSrc: './clans/emblem_uzumaki_mlbb.png',
    renderSvg: (className = "w-12 h-12") => (
      <img 
        src="./clans/emblem_uzumaki_mlbb.png" 
        alt="Герб Удзумаки (Алая Спираль & Фуиндзюцу)" 
        className={`${className} object-contain pointer-events-none select-none drop-shadow-[0_6px_14px_rgba(0,0,0,0.85)]`} 
      />
    ),
  },
  {
    id: 'emblem_senju',
    name: 'Герб Сенджу (Ваджра & Древо Мокутона)',
    kanji: '千手',
    element: 'WOOD',
    elementBadge: '🌿 Мокутон & Асура',
    themeColor: '#10b981',
    bgGradient: 'from-emerald-950 via-zinc-950 to-green-950',
    borderColor: 'border-emerald-500/50',
    glowColor: 'shadow-emerald-500/40',
    defaultMotto: 'Воля Огня пускает корни глубоко в сердце!',
    desc: 'Священный скипетр Ваджра клана Сенджу из древней бронзы и золота. Обвит живыми побегами священного древа Мокутон с ограненным изумрудом чакры Асуры.',
    
    imageSrc: './clans/emblem_senju_mlbb.png',
    renderSvg: (className = "w-12 h-12") => (
      <img 
        src="./clans/emblem_senju_mlbb.png" 
        alt="Герб Сенджу (Ваджра & Древо Мокутона)" 
        className={`${className} object-contain pointer-events-none select-none drop-shadow-[0_6px_14px_rgba(0,0,0,0.85)]`} 
      />
    ),
  },
  {
    id: 'emblem_hyuga',
    name: 'Герб Хьюга (8 Триграмм Багуа & Дзюкэн)',
    kanji: '日向',
    element: 'BYAKUGAN',
    elementBadge: '👁️ Бьякуган & Дзюкэн',
    themeColor: '#c084fc',
    bgGradient: 'from-purple-950 via-zinc-950 to-indigo-950',
    borderColor: 'border-purple-500/50',
    glowColor: 'shadow-purple-500/40',
    defaultMotto: 'Всеведущий взор не знает слепых зон!',
    desc: 'Священная мандала Багуа: 8 триграмм поля 64 ладоней, перламутровое пламя Мягкого кулака и вращающийся знак Тайцзи (Инь-Ян).',
    
    imageSrc: './clans/emblem_hyuga_mlbb.png',
    renderSvg: (className = "w-12 h-12") => (
      <img 
        src="./clans/emblem_hyuga_mlbb.png" 
        alt="Герб Хьюга (8 Триграмм Багуа & Дзюкэн)" 
        className={`${className} object-contain pointer-events-none select-none drop-shadow-[0_6px_14px_rgba(0,0,0,0.85)]`} 
      />
    ),
  },
  {
    id: 'emblem_tenrai',
    name: 'Герб Тэнрай (Небесный Трезубец & Барабаны Райдзина)',
    kanji: '天雷',
    element: 'LIGHTNING',
    elementBadge: '⚡ Райтон & Райдзин',
    themeColor: '#06b6d4',
    bgGradient: 'from-cyan-950 via-zinc-950 to-blue-950',
    borderColor: 'border-cyan-500/50',
    glowColor: 'shadow-cyan-500/40',
    defaultMotto: 'Скорость мысли, удар небесного грома!',
    desc: 'Священный трезубец бога грома Райдзина с тремя барабанами Томоэ и высокочастотными разрядами Райтона.',
    
    imageSrc: './clans/emblem_tenrai_mlbb.png',
    renderSvg: (className = "w-12 h-12") => (
      <img 
        src="./clans/emblem_tenrai_mlbb.png" 
        alt="Герб Тэнрай (Небесный Трезубец & Барабаны Райдзина)" 
        className={`${className} object-contain pointer-events-none select-none drop-shadow-[0_6px_14px_rgba(0,0,0,0.85)]`} 
      />
    ),
  },
  {
    id: 'emblem_shinkai',
    name: 'Герб Синкай (Водный Дракон & Око Аойган)',
    kanji: '深海',
    element: 'WATER',
    elementBadge: '🌊 Суйтон & Аойган',
    themeColor: '#0ea5e9',
    bgGradient: 'from-blue-950 via-zinc-950 to-teal-950',
    borderColor: 'border-blue-500/50',
    glowColor: 'shadow-blue-500/40',
    defaultMotto: 'Вода принимает любую форму и сокрушает скалы!',
    desc: 'Герб повелителей бездны: чеканный золотой обод, пенные гребни Водного Дракона Суйрюдан и лазурная жемчужина Аойгана.',
    
    imageSrc: './clans/emblem_shinkai_mlbb.png',
    renderSvg: (className = "w-12 h-12") => (
      <img 
        src="./clans/emblem_shinkai_mlbb.png" 
        alt="Герб Синкай (Водный Дракон & Око Аойган)" 
        className={`${className} object-contain pointer-events-none select-none drop-shadow-[0_6px_14px_rgba(0,0,0,0.85)]`} 
      />
    ),
  },
  {
    id: 'emblem_kingan',
    name: 'Герб Кинган (Золотое Око & Раскол Уязвимостей)',
    kanji: '金眼',
    element: 'EARTH',
    elementBadge: '💎 Дотон & Кинган',
    themeColor: '#eab308',
    bgGradient: 'from-amber-950 via-zinc-950 to-yellow-950',
    borderColor: 'border-yellow-500/50',
    glowColor: 'shadow-yellow-500/40',
    defaultMotto: 'В любой несокрушимой броне есть роковая трещина!',
    desc: 'Октаэдрическая призма анализа слабых мест клана Кинган: золотые призматические лучи и алмазное око прозрения.',
    
    imageSrc: './clans/emblem_kingan_mlbb.png',
    renderSvg: (className = "w-12 h-12") => (
      <img 
        src="./clans/emblem_kingan_mlbb.png" 
        alt="Герб Кинган (Золотое Око & Раскол Уязвимостей)" 
        className={`${className} object-contain pointer-events-none select-none drop-shadow-[0_6px_14px_rgba(0,0,0,0.85)]`} 
      />
    ),
  },
  {
    id: 'emblem_nara',
    name: 'Герб Нара (Оленьи Рога & Теневой Компас)',
    kanji: '奈良',
    element: 'SHADOW',
    elementBadge: '🦌 Тень Каге & Инь',
    themeColor: '#84cc16',
    bgGradient: 'from-lime-950 via-zinc-950 to-neutral-950',
    borderColor: 'border-lime-500/50',
    glowColor: 'shadow-lime-500/40',
    defaultMotto: 'Тень подчиняет тело, разум предвидит сотню ходов!',
    desc: 'Ветвистые золотые оленьи рога священного леса Нара с черным обсидиановым компасом Теневого подражания.',
    
    imageSrc: './clans/emblem_nara_mlbb.png',
    renderSvg: (className = "w-12 h-12") => (
      <img 
        src="./clans/emblem_nara_mlbb.png" 
        alt="Герб Нара (Оленьи Рога & Теневой Компас)" 
        className={`${className} object-contain pointer-events-none select-none drop-shadow-[0_6px_14px_rgba(0,0,0,0.85)]`} 
      />
    ),
  },
  {
    id: 'emblem_akimichi',
    name: 'Герб Акимичи (Кандзи Сёку & Крылья Бабочки)',
    kanji: '秋道',
    element: 'YANG',
    elementBadge: '🦋 Ян & Бабочка Чоджи',
    themeColor: '#f43f5e',
    bgGradient: 'from-rose-950 via-zinc-950 to-pink-950',
    borderColor: 'border-rose-500/50',
    glowColor: 'shadow-rose-500/40',
    defaultMotto: 'Калории обращаются в сокрушительную мощь!',
    desc: 'Бронированный щит богатырей Акимичи: золотой каллиграфический кандзи 『食』 (Пища) и сияющие крылья бабочки чакры.',
    
    imageSrc: './clans/emblem_akimichi_mlbb.png',
    renderSvg: (className = "w-12 h-12") => (
      <img 
        src="./clans/emblem_akimichi_mlbb.png" 
        alt="Герб Акимичи (Кандзи Сёку & Крылья Бабочки)" 
        className={`${className} object-contain pointer-events-none select-none drop-shadow-[0_6px_14px_rgba(0,0,0,0.85)]`} 
      />
    ),
  },
  {
    id: 'emblem_yamanaka',
    name: 'Герб Яманака (Цветок Хаги & Пси-Око)',
    kanji: '山中',
    element: 'MIND',
    elementBadge: '🌸 Телепатия & Синтенсин',
    themeColor: '#a855f7',
    bgGradient: 'from-purple-950 via-zinc-950 to-fuchsia-950',
    borderColor: 'border-purple-500/50',
    glowColor: 'shadow-purple-500/40',
    defaultMotto: 'Чужой разум открыт перед истинным мастером!',
    desc: 'Священный цветок клевера Хаги: концентрические телепатические кольца Синтенсин но Дзюцу и ядро ментального проникновения.',
    
    imageSrc: './clans/emblem_yamanaka_mlbb.png',
    renderSvg: (className = "w-12 h-12") => (
      <img 
        src="./clans/emblem_yamanaka_mlbb.png" 
        alt="Герб Яманака (Цветок Хаги & Пси-Око)" 
        className={`${className} object-contain pointer-events-none select-none drop-shadow-[0_6px_14px_rgba(0,0,0,0.85)]`} 
      />
    ),
  },
  {
    id: 'emblem_aburame',
    name: 'Герб Абурамэ (Скарабей Кикайчу & Соты)',
    kanji: '油女',
    element: 'INSECTS',
    elementBadge: '🪲 Кикайчу & Хитин',
    themeColor: '#14b8a6',
    bgGradient: 'from-teal-950 via-zinc-950 to-emerald-950',
    borderColor: 'border-teal-500/50',
    glowColor: 'shadow-teal-500/40',
    defaultMotto: 'Тихий рой поглощает чакру без остатка.',
    desc: 'Хитиновый скарабей Кикайчу в золотой оправе с сотовой решеткой поглощения чакры.',
    
    imageSrc: './clans/emblem_aburame_mlbb.png',
    renderSvg: (className = "w-12 h-12") => (
      <img 
        src="./clans/emblem_aburame_mlbb.png" 
        alt="Герб Абурамэ (Скарабей Кикайчу & Соты)" 
        className={`${className} object-contain pointer-events-none select-none drop-shadow-[0_6px_14px_rgba(0,0,0,0.85)]`} 
      />
    ),
  },
  {
    id: 'emblem_inuzuka',
    name: 'Герб Инузука (Алые Клыки & Оттиск Лапы)',
    kanji: '犬塚',
    element: 'BEAST',
    elementBadge: '🐾 Звериный Нинкен & Гацуга',
    themeColor: '#ea580c',
    bgGradient: 'from-amber-950 via-zinc-950 to-red-950',
    borderColor: 'border-orange-600/50',
    glowColor: 'shadow-orange-600/40',
    defaultMotto: 'Два тела — одно сердце дикого зверя!',
    desc: 'Священные алые клыки на щеках шиноби Инузука с золотым оттиском лапы нинкена и диким огнем чакры.',
    
    imageSrc: './clans/emblem_inuzuka_mlbb.png',
    renderSvg: (className = "w-12 h-12") => (
      <img 
        src="./clans/emblem_inuzuka_mlbb.png" 
        alt="Герб Инузука (Алые Клыки & Оттиск Лапы)" 
        className={`${className} object-contain pointer-events-none select-none drop-shadow-[0_6px_14px_rgba(0,0,0,0.85)]`} 
      />
    ),
  },
  {
    id: 'emblem_sarutobi',
    name: 'Герб Сарутоби (Посох Энмы & 5 Стихий)',
    kanji: '猿飛',
    element: 'ALL_FIVE',
    elementBadge: '🔥 5 Стихий & Король Обезьян',
    themeColor: '#f59e0b',
    bgGradient: 'from-amber-950 via-zinc-950 to-orange-950',
    borderColor: 'border-amber-500/50',
    glowColor: 'shadow-amber-500/40',
    defaultMotto: 'Листья Конохи взмывают в небо, огонь освещает деревню!',
    desc: 'Алмазный несокрушимый шест царя обезьян Энмы с 5 стихийными цветными сферами чакры.',
    
    imageSrc: './clans/emblem_sarutobi_mlbb.png',
    renderSvg: (className = "w-12 h-12") => (
      <img 
        src="./clans/emblem_sarutobi_mlbb.png" 
        alt="Герб Сарутоби (Посох Энмы & 5 Стихий)" 
        className={`${className} object-contain pointer-events-none select-none drop-shadow-[0_6px_14px_rgba(0,0,0,0.85)]`} 
      />
    ),
  },
  {
    id: 'emblem_hatake',
    name: 'Герб Хатакэ (Белый Клык & Скрещенные Танто)',
    kanji: 'はたけ',
    element: 'LIGHTNING',
    elementBadge: '⚔️ Белый Клык & Райкири',
    themeColor: '#cbd5e1',
    bgGradient: 'from-slate-900 via-zinc-950 to-blue-950',
    borderColor: 'border-slate-400/50',
    glowColor: 'shadow-slate-400/40',
    defaultMotto: 'Тот, кто предает друзей — хуже мусора!',
    desc: 'Скрещенные фамильные клинки Белого Клыка Конохи (Хатакэ Сакумо) с искрящимся серебряным лезвием чакры Райтона.',
    
    imageSrc: './clans/emblem_hatake_mlbb.png',
    renderSvg: (className = "w-12 h-12") => (
      <img 
        src="./clans/emblem_hatake_mlbb.png" 
        alt="Герб Хатакэ (Белый Клык & Скрещенные Танто)" 
        className={`${className} object-contain pointer-events-none select-none drop-shadow-[0_6px_14px_rgba(0,0,0,0.85)]`} 
      />
    ),
  },
  {
    id: 'emblem_hokage',
    name: 'Императорский Герб Хокаге (Воля Огня)',
    kanji: '火影',
    element: 'FIRE',
    elementBadge: '🔥 Высшая Воля Огня Конохи',
    themeColor: '#ef4444',
    bgGradient: 'from-red-950 via-zinc-950 to-amber-950',
    borderColor: 'border-red-500/80',
    glowColor: 'shadow-red-500/60',
    defaultMotto: 'Пока горят листья дерева, пламя озаряет деревню!',
    desc: 'Императорский герб лидеров Конохи: золотая шляпа Хокаге, священный кандзи 『火』 и ревущее вечное пламя Воли Огня.',
    
    imageSrc: './clans/emblem_hokage_mlbb.png',
    renderSvg: (className = "w-12 h-12") => (
      <img 
        src="./clans/emblem_hokage_mlbb.png" 
        alt="Императорский Герб Хокаге (Воля Огня)" 
        className={`${className} object-contain pointer-events-none select-none drop-shadow-[0_6px_14px_rgba(0,0,0,0.85)]`} 
      />
    ),
  },
  {
    id: 'emblem_anbu',
    name: 'Герб Спецподразделения АНБУ',
    kanji: '暗部',
    element: 'SHADOW',
    elementBadge: '🎭 Тайные Операции Конохи',
    themeColor: '#f43f5e',
    bgGradient: 'from-zinc-950 via-rose-950 to-black',
    borderColor: 'border-rose-500/60',
    glowColor: 'shadow-rose-500/50',
    defaultMotto: 'Безымянные тени, хранящие покой Конохи в ночи.',
    desc: 'Фарфоровая маска Лиса Кицунэ специального подразделения тайных операций Конохи с алыми ритуальными знаками.',
    
    imageSrc: './clans/emblem_anbu_mlbb.png',
    renderSvg: (className = "w-12 h-12") => (
      <img 
        src="./clans/emblem_anbu_mlbb.png" 
        alt="Герб Спецподразделения АНБУ" 
        className={`${className} object-contain pointer-events-none select-none drop-shadow-[0_6px_14px_rgba(0,0,0,0.85)]`} 
      />
    ),
  },
  {
    id: 'emblem_otsutsuki',
    name: 'Герб Клана Ооцуцуки (Божественное Древо & Рога)',
    kanji: '大筒木',
    element: 'DIVINE',
    elementBadge: '🌕 Божественная Чакра & Риннеган',
    themeColor: '#e2e8f0',
    bgGradient: 'from-purple-950 via-zinc-950 to-slate-900',
    borderColor: 'border-purple-400/60',
    glowColor: 'shadow-purple-400/50',
    defaultMotto: 'Мы — боги, пожинающие плоды миров во вселенной.',
    desc: 'Священные лунные рога прародителей чакры Ооцуцуки с золотым оком Риннегана и 9 томоэ.',
    
    imageSrc: './clans/emblem_otsutsuki_mlbb.png',
    renderSvg: (className = "w-12 h-12") => (
      <img 
        src="./clans/emblem_otsutsuki_mlbb.png" 
        alt="Герб Клана Ооцуцуки (Божественное Древо & Рога)" 
        className={`${className} object-contain pointer-events-none select-none drop-shadow-[0_6px_14px_rgba(0,0,0,0.85)]`} 
      />
    ),
  },
  {
    id: 'emblem_kazekage',
    name: 'Герб Казекаге (Песчаная Тыква & Кандзи Ай)',
    kanji: '風影',
    element: 'SAND',
    elementBadge: '⏳ Золотой Песок & Дзитон',
    themeColor: '#d97706',
    bgGradient: 'from-amber-950 via-zinc-950 to-stone-900',
    borderColor: 'border-amber-600/60',
    glowColor: 'shadow-amber-600/50',
    defaultMotto: 'Песок защищает того, чье сердце познало любовь.',
    desc: 'Песчаная тыква Гаары Хётан с выгравированным алым кандзи 『愛』 (Любовь) и бурей золотого песка.',
    
    imageSrc: './clans/emblem_kazekage_mlbb.png',
    renderSvg: (className = "w-12 h-12") => (
      <img 
        src="./clans/emblem_kazekage_mlbb.png" 
        alt="Герб Казекаге (Песчаная Тыква & Кандзи Ай)" 
        className={`${className} object-contain pointer-events-none select-none drop-shadow-[0_6px_14px_rgba(0,0,0,0.85)]`} 
      />
    ),
  },
  {
    id: 'emblem_creator_genesis',
    name: '👑 Герб Создателя: Око Сотворения и Единства Всех Кланов',
    kanji: '創世',
    element: 'ALL',
    elementBadge: '👑 СОЗДАТЕЛЬ ИГРЫ • КИРИЛЛ • ВСЕ СТИХИИ',
    themeColor: '#facc15',
    bgGradient: 'from-amber-950 via-zinc-950 to-purple-950',
    borderColor: 'border-yellow-400/90',
    glowColor: 'shadow-yellow-400/70',
    defaultMotto: 'Тот, кто сотворил этот мир, объединил пламя, молнию и волю всех кланов воедино!',
    desc: 'Священный первородный герб Создателя и Архитектора мира шиноби (Кирилла). Синтезирует величайшие реликвии: рубиновый Гунбай Учиха, Спираль Удзумаки, Ветви Мокутона Сэндзю, 8 Триграмм Хьюга, барабаны Райдзина, 9 парящих сфер Гудодама и Око Ринне-Шарингана под золотой Короной Творца 『創世』.',
    isCreatorExclusive: true,
    developerEmail: 'askarovkiril5@gmail.com',
    imageSrc: './clans/emblem_creator_genesis_mlbb.png',
    renderSvg: (className = "w-12 h-12") => (
      <img 
        src="./clans/emblem_creator_genesis_mlbb.png" 
        alt="👑 Герб Создателя: Око Сотворения и Единства Всех Кланов" 
        className={`${className} object-contain pointer-events-none select-none drop-shadow-[0_6px_14px_rgba(0,0,0,0.85)]`} 
      />
    ),
  },
];

export const DEVELOPER_EMAIL = 'askarovkiril5@gmail.com';

export function isDeveloperAccount(email) {
  if (!email) return false;
  return String(email).trim().toLowerCase() === DEVELOPER_EMAIL;
}

export function getClanEmblemById(id) {
  if (!id) return CLAN_EMBLEMS[0];
  const found = CLAN_EMBLEMS.find(e => e.id === id);
  return found || CLAN_EMBLEMS[0];
}
