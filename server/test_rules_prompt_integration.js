const assert = require('assert');
const fs = require('fs');
const path = require('path');
const rulesManager = require('./rulesManager');
const aiController = require('./aiController');
const { precalculateTacticalPhysics } = require('./tacticalCombatEngine');

console.log('================================================================');
console.log('=== ТЕСТЫ ИНТЕГРАЦИИ ПРАВИЛ И СИСТЕМНЫХ ПРОМПТОВ AI GM (TASK 2) ===');
console.log('================================================================\n');

let totalTests = 0;
let passedTests = 0;

function runTest(testName, fn) {
  totalTests++;
  try {
    fn();
    console.log(`[PASS] ${testName}`);
    passedTests++;
  } catch (err) {
    console.error(`[FAIL] ${testName}`);
    console.error(err);
  }
}

// --------------------------------------------------------------------------
// ГРУППА 1: КЭШИРОВАНИЕ И ВАЛИДАЦИЯ ПРИ СТАРТЕ (rulesManager.js)
// --------------------------------------------------------------------------

runTest('1.1. rulesManager автоматически кэширует обе версии правил на старте', () => {
  const cache = rulesManager.rulesCache;
  assert.ok(cache.has('0.3.2'), 'Кэш должен содержать ключ "0.3.2"');
  assert.ok(cache.has('0.3.3'), 'Кэш должен содержать ключ "0.3.3"');
  assert.ok(cache.has('v0.3.2'), 'Кэш должен содержать ключ "v0.3.2"');
  assert.ok(cache.has('v0.3.3'), 'Кэш должен содержать ключ "v0.3.3"');
  assert.ok(cache.has('Naruto_GM_Prompt_v0_3_2_Base.md'), 'Кэш должен содержать имя файла 0.3.2');
  assert.ok(cache.has('Naruto_GM_Prompt_v0_3_3_Tactical.md'), 'Кэш должен содержать имя файла 0.3.3');
});

runTest('1.2. Тексты в кэше полные, необрезанные (> 80 КБ) и совпадают с исходными файлами на диске', () => {
  const disk032 = fs.readFileSync(path.join(rulesManager.RULES_DIR, 'Naruto_GM_Prompt_v0_3_2_Base.md'), 'utf-8');
  const disk033 = fs.readFileSync(path.join(rulesManager.RULES_DIR, 'Naruto_GM_Prompt_v0_3_3_Tactical.md'), 'utf-8');

  const cached032 = rulesManager.getRulesContent('0.3.2');
  const cached033 = rulesManager.getRulesContent('0.3.3');

  assert.strictEqual(cached032, disk032, 'Кэш 0.3.2 должен байт-в-байт совпадать с файлом Naruto_GM_Prompt_v0_3_2_Base.md');
  assert.strictEqual(cached033, disk033, 'Кэш 0.3.3 должен байт-в-байт совпадать с файлом Naruto_GM_Prompt_v0_3_3_Tactical.md');
  assert.ok(cached032.length > 80000, `Длина 0.3.2 должна быть > 80000 (факт: ${cached032.length})`);
  assert.ok(cached033.length > 80000, `Длина 0.3.3 должна быть > 80000 (факт: ${cached033.length})`);
});

runTest('1.3. Отчет валидации при старте успешен (valid === true, 0 ошибок) для обеих версий', () => {
  const report = rulesManager.getValidationReport();
  assert.strictEqual(report.valid, true, 'Валидация при старте должна быть успешной');
  assert.strictEqual(report.errors.length, 0, 'Не должно быть ошибок валидации');

  const v32 = report.versions['0.3.2'];
  const v33 = report.versions['0.3.3'];

  assert.ok(v32, 'В отчете должна присутствовать версия 0.3.2');
  assert.ok(v33, 'В отчете должна присутствовать версия 0.3.3');
  assert.strictEqual(v32.valid, true, 'Версия 0.3.2 должна быть валидной');
  assert.strictEqual(v33.valid, true, 'Версия 0.3.3 должна быть валидной');

  // Проверка фич 0.3.2
  assert.strictEqual(v32.features.hasClashMath, true, '0.3.2 должна содержать формулы Clash (D=1..S=5)');
  assert.strictEqual(v32.features.hasRule72a, true, '0.3.2 должна содержать правило 7.2.а (Нервы)');
  assert.strictEqual(v32.features.hasRule72b, true, '0.3.2 должна содержать правило 7.2.б (Тело)');
  assert.strictEqual(v32.features.noMeterSprintClutter, true, '0.3.2 не должна содержать мусора метров бега/шага в статусе');

  // Проверка фич 0.3.3
  assert.strictEqual(v33.features.hasMovementMetrics, true, '0.3.3 должна содержать блок движения «шаг + удар»');
  assert.strictEqual(v33.features.hasRangeClasses, true, '0.3.3 должна содержать классы дальности [К][Б][С][Д][О]');
  assert.strictEqual(v33.features.hasProjectileSpeeds, true, '0.3.3 должна содержать физические скорости снарядов');
  assert.strictEqual(v33.features.hasMeterStatusFormatting, true, '0.3.3 должна содержать статус «бег ... м / шаг+удар ... м»');
});

runTest('1.4. rulesManager.normalizeVersion корректно нормализует варианты написания версий', () => {
  assert.strictEqual(rulesManager.normalizeVersion('0.3.2'), '0.3.2');
  assert.strictEqual(rulesManager.normalizeVersion('v0.3.2'), '0.3.2');
  assert.strictEqual(rulesManager.normalizeVersion('0.3.2 Базовая'), '0.3.2');
  assert.strictEqual(rulesManager.normalizeVersion('base'), '0.3.2');

  assert.strictEqual(rulesManager.normalizeVersion('0.3.3'), '0.3.3');
  assert.strictEqual(rulesManager.normalizeVersion('v0.3.3'), '0.3.3');
  assert.strictEqual(rulesManager.normalizeVersion('0.3.3 Тактическая'), '0.3.3');
  assert.strictEqual(rulesManager.normalizeVersion('tactical'), '0.3.3');
  assert.strictEqual(rulesManager.normalizeVersion(null), '0.3.3');
  assert.strictEqual(rulesManager.normalizeVersion(undefined), '0.3.3');
});

// --------------------------------------------------------------------------
// ГРУППА 2: ВЕРСИЯ 0.3.2 В aiController.js И tacticalCombatEngine.js
// --------------------------------------------------------------------------

runTest('2.1. aiController.loadPromptForVersion("0.3.2") возвращает полный текст базовых правил', () => {
  const prompt032 = aiController.loadPromptForVersion('0.3.2');
  assert.ok(prompt032.includes('# РОЛЬ'), 'Промпт 0.3.2 должен содержать заголовок РОЛЬ');
  assert.ok(prompt032.includes('СТОЛКНОВЕНИЕ ТЕХНИК (clash)'), 'Промпт 0.3.2 должен содержать формулу clash');
  assert.ok(prompt032.includes('D=1, C=2, B=3, A=4, S=5'), 'Промпт 0.3.2 должен содержать ранговые числа clash');
  assert.ok(prompt032.includes('а) Нервы: эффективная реакция = база (мс) × (1 − Предвидение)'), 'Промпт 0.3.2 должен содержать правило 7.2.а');
  assert.ok(prompt032.includes('б) Тело: сравни текущие Скорости. Атакующий быстрее больше чем в 2 раза'), 'Промпт 0.3.2 должен содержать правило 7.2.б');

  // В промпте 0.3.2 шаблон статуса не содержит метража бега и шага
  const statusTemplate032 = prompt032.match(/4\)\s*В конце даёшь СТАТУС:[\s\S]*?4а\)/)?.[0] || '';
  assert.ok(!statusTemplate032.includes('бег ... м / шаг+удар ... м'), 'Шаблон статуса в 0.3.2 не должен содержать скобок бега/шага');
  assert.ok(statusTemplate032.includes('Скорость ... м/с / Реакция ... мс'), 'Шаблон статуса в 0.3.2 должен быть чистым: Скорость ... м/с');
});

runTest('2.2. buildRoundPrompts для room.gameVersion = "0.3.2" загружает полный текст 0.3.2 и формирует базовый вердикт', () => {
  const room032 = {
    id: 'room-32-test',
    gameVersion: '0.3.2',
    battleMode: '1v1',
    distance: 30,
    roundNumber: 1,
    terrain: { name: 'Долина Завершения', modifiers: 'Вода +25%' },
    players: new Map([
      ['p1', { id: 'p1', name: 'Саске', character: { clan: 'Учиха', speed: 24, baseSpeed: 24, reaction: 150, chakra: 600000 } }],
      ['p2', { id: 'p2', name: 'Наруто', character: { clan: 'Удзумаки', speed: 20, baseSpeed: 20, reaction: 180, chakra: 800000 } }]
    ]),
    pendingActions: new Map([
      ['p1', 'Чидори'],
      ['p2', 'Расенган']
    ])
  };

  const { systemPrompt, userPrompt } = aiController.buildRoundPrompts(room032);

  // 1. Системный промпт — полный текст 0.3.2
  assert.strictEqual(systemPrompt, rulesManager.getRulesContent('0.3.2'), 'Системный промпт должен точно совпадать с 0.3.2');
  assert.ok(systemPrompt.length > 80000, 'Системный промпт 0.3.2 должен быть полным и необрезанным');

  // 2. Карточка бойца 0.3.2 без метража бега/шага
  assert.ok(userPrompt.includes('- Физическая Скорость: 24 м/с (Базовая: 24 м/с)'), 'Карточка Саске должна быть без скобок бега/шага');
  assert.ok(!userPrompt.includes('бег 24 м / шаг+удар 12 м'), 'В карточке 0.3.2 не должно быть бег 24 м / шаг+удар 12 м');

  // 3. Блок вердикта: Базовый регламент с Clash Math
  assert.ok(userPrompt.includes('=== ⚡ СТРОГИЙ СУДЕЙСКИЙ ВЕРДИКТ РАЗДЕЛА 7 (РЕГЛАМЕНТ 0.3.2 БАЗОВЫЙ) ==='), 'Должен быть вердикт 0.3.2 БАЗОВЫЙ');
  assert.ok(userPrompt.includes('СТОЛКНОВЕНИЕ ТЕХНИК (CLASH):'), 'Вердикт 0.3.2 должен содержать clash формулы');
  assert.ok(userPrompt.includes('Шаг 1: D=1, C=2, B=3, A=4, S=5.'), 'Вердикт 0.3.2 должен содержать ранговые веса');

  // 4. Инструкция к статусу: БЕЗ скобок бега и шага
  assert.ok(userPrompt.includes('РЕГЛАМЕНТ 0.3.2 БАЗОВЫЙ'), 'Должна быть инструкция по статусу 0.3.2');
  assert.ok(userPrompt.includes('ВНИМАНИЕ: Для версии 0.3.2 статус оформляется строго БЕЗ скобок бега и шага, только чистая Скорость ... м/с!'), 'Требование чистого статуса 0.3.2');

  // 5. Инструкция whySo для 0.3.2
  assert.ok(userPrompt.includes('⚖ Почему так (Регламент 0.3.2 Базовый):'), 'Обоснование должно требовать Регламент 0.3.2');
});

runTest('2.3. precalculateTacticalPhysics при gameVersion = "0.3.2" исключает баллистику времени и классы дальности [К][Б][С][Д][О]', () => {
  const p1 = { id: 'p1', name: 'Итачи', character: { clan: 'Учиха', speed: 22, reaction: 140, predvidenie: 40 } };
  const p2 = { id: 'p2', name: 'Кисаме', character: { clan: 'Хошигаки', speed: 18, reaction: 190, predvidenie: 0 } };
  const room = { distance: 30, gameVersion: '0.3.2' };

  const physics = precalculateTacticalPhysics({
    room,
    p1,
    p2,
    p1Action: 'Катон: Великий огненный шар',
    p2Action: 'Суйтон: Водяная волна',
    gameVersion: '0.3.2'
  });

  assert.strictEqual(physics.isTactical, false, 'isTactical должен быть false для 0.3.2');
  assert.strictEqual(physics.gameVersion, '0.3.2', 'gameVersion должен быть 0.3.2');
  assert.ok(physics.promptBlock.includes('РЕГЛАМЕНТ 0.3.2 БАЗОВЫЙ'), 'Блок должен быть 0.3.2 БАЗОВЫЙ');
  assert.ok(!physics.promptBlock.includes('Время подлёта = 30м / 35 м/с'), 'В 0.3.2 не должно быть формулы времени подлёта');
  assert.ok(!physics.promptBlock.includes('КЛАССЫ ДАЛЬНОСТИ ТЕХНИК:'), 'В 0.3.2 не должно быть метровых классов дальности');
});

// --------------------------------------------------------------------------
// ГРУППА 3: ВЕРСИЯ 0.3.3 В aiController.js И tacticalCombatEngine.js
// --------------------------------------------------------------------------

runTest('3.1. aiController.loadPromptForVersion("0.3.3") возвращает полный текст тактических правил', () => {
  const prompt033 = aiController.loadPromptForVersion('0.3.3');
  assert.ok(prompt033.includes('# РОЛЬ'), 'Промпт 0.3.3 должен содержать заголовок РОЛЬ');
  assert.ok(prompt033.includes('ВРЕМЯ, ДВИЖЕНИЕ И ДИСТАНЦИЯ:'), 'Промпт 0.3.3 должен содержать блок ВРЕМЯ, ДВИЖЕНИЕ И ДИСТАНЦИЯ');
  assert.ok(prompt033.includes('ДАЛЬНОСТЬ И СКОРОСТЬ ТЕХНИК:'), 'Промпт 0.3.3 должен содержать блок ДАЛЬНОСТЬ И СКОРОСТЬ ТЕХНИК');
  assert.ok(prompt033.includes('[К] контакт — до 3 м'), 'Промпт 0.3.3 должен содержать класс [К]');
  assert.ok(prompt033.includes('Молния 80 м/с, Ветер 60 м/с, Огонь 35 м/с, Вода 25 м/с, Земля 15 м/с'), 'Промпт 0.3.3 должен содержать скорости стихий');
  assert.ok(prompt033.includes('бег ... м / шаг+удар ... м'), 'Промпт 0.3.3 должен содержать формат бег/шаг+удар в статусе');
});

runTest('3.2. buildRoundPrompts для room.gameVersion = "0.3.3" загружает полный текст 0.3.3 и формирует тактический вердикт', () => {
  const room033 = {
    id: 'room-33-test',
    gameVersion: '0.3.3',
    battleMode: '1v1',
    distance: 30,
    roundNumber: 1,
    terrain: { name: 'Долина Завершения', modifiers: 'Вода +25%' },
    players: new Map([
      ['p1', { id: 'p1', name: 'Саске', character: { clan: 'Учиха', speed: 24, baseSpeed: 24, reaction: 150, chakra: 600000 } }],
      ['p2', { id: 'p2', name: 'Наруто', character: { clan: 'Удзумаки', speed: 20, baseSpeed: 20, reaction: 180, chakra: 800000 } }]
    ]),
    pendingActions: new Map([
      ['p1', 'Чидори'],
      ['p2', 'Расенган']
    ])
  };

  const { systemPrompt, userPrompt } = aiController.buildRoundPrompts(room033);

  // 1. Системный промпт — полный текст 0.3.3
  assert.strictEqual(systemPrompt, rulesManager.getRulesContent('0.3.3'), 'Системный промпт должен точно совпадать с 0.3.3');
  assert.ok(systemPrompt.length > 80000, 'Системный промпт 0.3.3 должен быть полным и необрезанным');

  // 2. Карточка бойца 0.3.3 содержит шаг+удар
  assert.ok(userPrompt.includes('бег 24 м / шаг+удар 12 м'), 'В карточке 0.3.3 Саске должен быть метрический расчет: бег 24 м / шаг+удар 12 м');

  // 3. Блок тактической физики
  assert.ok(userPrompt.includes('=== ⚡ СТРОГИЙ ФИЗИЧЕСКИЙ ВЕРДИКТ РАЗДЕЛА 7 (РЕГЛАМЕНТ 0.3.3 ТАКТИЧЕСКИЙ) ==='), 'Должен быть вердикт 0.3.3 ТАКТИЧЕСКИЙ');
  assert.ok(userPrompt.includes('ТОЧНЫЙ РАСЧЕТ ДАЛЬНОСТЕЙ И БАЛЛИСТИКИ В ЭТОМ РАУНДЕ:'), 'Должен быть расчет баллистики');
  assert.ok(userPrompt.includes('КЛАССЫ ДАЛЬНОСТИ:'), 'Должны быть классы дальности');
  assert.ok(userPrompt.includes('СКОРОСТИ СНАРЯДОВ ДЛЯ ВРЕМЕНИ ПОДЛЁТА:'), 'Должны быть скорости снарядов');

  // 4. Инструкция к статусу: ОБЯЗАТЕЛЬНО бег X м / шаг+удар Y м
  assert.ok(userPrompt.includes('РЕГЛАМЕНТ 0.3.3 ТАКТИЧЕСКИЙ'), 'Должен быть регламент 0.3.3 в образце');
  assert.ok(userPrompt.includes('ВНИМАНИЕ: Для версии 0.3.3 в строке Скорости ОБЯЗАТЕЛЬНО указывать \'бег X м / шаг+удар Y м\'!'), 'Обязательное форматирование бег/шаг в статусе');

  // 5. Инструкция whySo для 0.3.3
  assert.ok(userPrompt.includes('⚖ Почему так (Регламент 0.3.3 Тактический):'), 'Обоснование должно требовать Регламент 0.3.3');
});

runTest('3.3. precalculateTacticalPhysics при gameVersion = "0.3.3" точно рассчитывает баллистику и физические ограничения дальности', () => {
  const p1 = { id: 'p1', name: 'Саске', character: { clan: 'Учиха', speed: 24, reaction: 150, predvidenie: 30 } };
  const p2 = { id: 'p2', name: 'Наруто', character: { clan: 'Удзумаки', speed: 20, reaction: 180, predvidenie: 0 } };

  // Тест А: Дистанция 20м (в пределах дальности техники класса [С])
  const roomInRange = { distance: 20, gameVersion: '0.3.3' };
  const physicsInRange = precalculateTacticalPhysics({
    room: roomInRange,
    p1,
    p2,
    p1Action: 'Катон: Огненный шар (#35)',
    p2Action: 'уклоняется рывком',
    gameVersion: '0.3.3'
  });

  assert.strictEqual(physicsInRange.isTactical, true, 'isTactical должен быть true для 0.3.3');
  assert.strictEqual(physicsInRange.gameVersion, '0.3.3', 'gameVersion должен быть 0.3.3');
  assert.ok(physicsInRange.promptBlock.includes('РЕГЛАМЕНТ 0.3.3 ТАКТИЧЕСКИЙ'), 'Блок должен быть 0.3.3 ТАКТИЧЕСКИЙ');
  assert.ok(physicsInRange.promptBlock.includes('🎯 БАЛЛИСТИКА: Время подлёта = 20м / 35 м/с = 0.571с (571мс)'), 'Должна быть точная формула баллистики');

  // Тест Б: Дистанция 35м (превышение дальности класса [С] 25м)
  const roomOutOfRange = { distance: 35, gameVersion: '0.3.3' };
  const physicsOutOfRange = precalculateTacticalPhysics({
    room: roomOutOfRange,
    p1,
    p2,
    p1Action: 'Катон: Огненный шар (#35)',
    p2Action: 'уклоняется рывком',
    gameVersion: '0.3.3'
  });
  assert.ok(physicsOutOfRange.promptBlock.includes('ЦЕЛЬ ВНЕ ДАЛЬНОСТИ! Дистанция 35м > 25м'), 'Должно быть физическое ограничение дальности техники');
});

// --------------------------------------------------------------------------
// ГРУППА 4: ДИНАМИЧЕСКОЕ ПЕРЕКЛЮЧЕНИЕ МЕЖДУ 0.3.2 И 0.3.3 В КОМНАТЕ
// --------------------------------------------------------------------------

runTest('4.1. Переключение room.gameVersion динамически переключает и промпт, и форматирование статуса', () => {
  const room = {
    id: 'room-switch-test',
    gameVersion: '0.3.2',
    battleMode: '1v1',
    distance: 30,
    roundNumber: 1,
    terrain: { name: 'Арена' },
    players: new Map([
      ['p1', { id: 'p1', name: 'Воин 1', character: { speed: 20, reaction: 160 } }],
      ['p2', { id: 'p2', name: 'Воин 2', character: { speed: 20, reaction: 160 } }]
    ]),
    pendingActions: new Map()
  };

  // Проверка 0.3.2
  const res32 = aiController.buildRoundPrompts(room);
  assert.strictEqual(res32.systemPrompt, rulesManager.getRulesContent('0.3.2'), 'Для 0.3.2 должен отдаваться промпт 0.3.2');
  assert.ok(res32.userPrompt.includes('РЕГЛАМЕНТ 0.3.2 БАЗОВЫЙ'), 'Для 0.3.2 должен формироваться базовый регламент');
  assert.ok(!res32.userPrompt.includes('бег 20 м / шаг+удар 10 м'), 'В 0.3.2 не должно быть скобок бега/шага в карточке');

  // Переключаем на 0.3.3
  room.gameVersion = '0.3.3';
  const res33 = aiController.buildRoundPrompts(room);
  assert.strictEqual(res33.systemPrompt, rulesManager.getRulesContent('0.3.3'), 'После переключения на 0.3.3 должен отдаваться промпт 0.3.3');
  assert.ok(res33.userPrompt.includes('РЕГЛАМЕНТ 0.3.3 ТАКТИЧЕСКИЙ'), 'Для 0.3.3 должен формироваться тактический регламент');
  assert.ok(res33.userPrompt.includes('бег 20 м / шаг+удар 10 м'), 'В 0.3.3 должны появиться метрики бег 20 м / шаг+удар 10 м');
});

runTest('4.2. Режим 2v2 строго соблюдает регламент версий (0.3.2 без скобок бега/шага vs 0.3.3 с метриками)', () => {
  const room2v2 = {
    id: 'room-2v2-test',
    gameVersion: '0.3.2',
    battleMode: '2v2',
    distance: 30,
    roundNumber: 1,
    terrain: { name: 'Долина Завершения' },
    players: new Map([
      ['p1', { id: 'p1', name: 'Саске', team: 'blue', character: { speed: 24, reaction: 150 } }],
      ['p2', { id: 'p2', name: 'Наруто', team: 'blue', character: { speed: 20, reaction: 180 } }],
      ['p3', { id: 'p3', name: 'Мадара', team: 'red', character: { speed: 26, reaction: 130 } }],
      ['p4', { id: 'p4', name: 'Хаширама', team: 'red', character: { speed: 25, reaction: 140 } }]
    ]),
    pendingActions: new Map()
  };

  const res32 = aiController.buildRoundPrompts(room2v2);
  assert.strictEqual(res32.systemPrompt, rulesManager.getRulesContent('0.3.2'));
  assert.ok(res32.userPrompt.includes('РЕГЛАМЕНТ 0.3.2 БАЗОВЫЙ'));
  assert.ok(res32.userPrompt.includes('Для версии 0.3.2 статус оформляется строго БЕЗ скобок бега и шага'));
  assert.ok(!res32.userPrompt.includes('бег 24 м / шаг+удар 12 м'));

  room2v2.gameVersion = '0.3.3';
  const res33 = aiController.buildRoundPrompts(room2v2);
  assert.strictEqual(res33.systemPrompt, rulesManager.getRulesContent('0.3.3'));
  assert.ok(res33.userPrompt.includes('РЕГЛАМЕНТ 0.3.3 ТАКТИЧЕСКИЙ'));
  assert.ok(res33.userPrompt.includes('Для версии 0.3.3 обязательно выводи \'бег X м / шаг+удар Y м\''));
  assert.ok(res33.userPrompt.includes('бег 24 м / шаг+удар 12 м'));
});

runTest('4.3. Автономный движок (offline) генерирует статус строго по версии: 0.3.2 без скобок, 0.3.3 с метриками', () => {
  const { resolve1v1TacticalBattle } = require('./tacticalCombatEngine');

  const room32 = {
    id: 'offline-32',
    gameVersion: '0.3.2',
    distance: 30,
    roundNumber: 1,
    terrain: { name: 'Лес' }
  };
  const p1 = { id: 'p1', name: 'Боец А', character: { speed: 20, baseSpeed: 20, reaction: 160, chakra: 500000, totalChakraSpent: 0 } };
  const p2 = { id: 'p2', name: 'Боец Б', character: { speed: 20, baseSpeed: 20, reaction: 160, chakra: 500000, totalChakraSpent: 0 } };

  const out32 = resolve1v1TacticalBattle(room32, p1, p2, 'маневрирует', 'маневрирует');
  assert.ok(out32.narrative.includes('Скорость 20 м/с / Реакция'), 'В 0.3.2 статус не должен содержать скобок бега/шага');
  assert.ok(!out32.narrative.includes('бег 20 м / шаг+удар 10 м'), 'В 0.3.2 не должно быть скобок бега/шага');
  assert.ok(out32.whySo.includes('Регламент 0.3.2 Базовый'), 'В 0.3.2 whySo должен содержать Регламент 0.3.2 Базовый');

  const room33 = {
    id: 'offline-33',
    gameVersion: '0.3.3',
    distance: 30,
    roundNumber: 1,
    terrain: { name: 'Лес' }
  };
  const out33 = resolve1v1TacticalBattle(room33, p1, p2, 'маневрирует', 'маневрирует');
  assert.ok(out33.narrative.includes('Скорость 20 м/с (бег 20 м / шаг+удар 10 м)'), 'В 0.3.3 статус обязан содержать бег 20 м / шаг+удар 10 м');
  assert.ok(out33.whySo.includes('Регламент 0.3.3 Тактический'), 'В 0.3.3 whySo должен содержать Регламент 0.3.3 Тактический');
});

// --------------------------------------------------------------------------
// ИТОГИ
// --------------------------------------------------------------------------

console.log('\n================================================================');
console.log(`ИТОГИ ТЕСТИРОВАНИЯ: ${passedTests} из ${totalTests} тестов успешно пройдено.`);
console.log('================================================================\n');

if (passedTests !== totalTests) {
  process.exit(1);
}
