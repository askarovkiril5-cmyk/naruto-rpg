const assert = require('assert');
const {
  RANGE_LIMITS,
  RANGE_CLASSES,
  RANK_VALUES,
  ELEMENT_ADVANTAGES,
  getJutsuRangeInfo,
  calculateMovement,
  validateTechniqueReach,
  getTerrainBonus,
  getTerrainCostModifier,
  calculateJutsuClashPower,
  resolveJutsuClash,
  processRoundStartUpkeep,
  calculateJutsuCost,
  resolve1v1TacticalBattle
} = require('./tacticalCombatEngine');

console.log('================================================================');
console.log('=== ТАКТИЧЕСКИЙ ДВИЖОК NARUTO RPG: ТЕСТЫ МАТЕМАТИКИ И ФИЗИКИ ===');
console.log('================================================================\n');

let passedTests = 0;
let totalTests = 0;

function test(name, fn) {
  totalTests++;
  try {
    fn();
    console.log(`[PASS] ${name}`);
    passedTests++;
  } catch (err) {
    console.error(`[FAIL] ${name}`);
    console.error(err);
  }
}

// --------------------------------------------------------------------------
// 1. ТЕСТЫ КЛАССОВ ДАЛЬНОСТИ (РАЗДЕЛ 7, РЕГЛАМЕНТ 0.3.3)
// --------------------------------------------------------------------------
test('1.1. Лимиты классов дальности строго соответствуют канону 0.3.3', () => {
  assert.strictEqual(RANGE_LIMITS['К'], 3, '[К] Контакт должен быть <= 3м');
  assert.strictEqual(RANGE_LIMITS['Б'], 10, '[Б] Ближняя должна быть <= 10м');
  assert.strictEqual(RANGE_LIMITS['С'], 25, '[С] Средняя должна быть <= 25м');
  assert.strictEqual(RANGE_LIMITS['Д'], 40, '[Д] Дальняя должна быть <= 40м');
  assert.strictEqual(RANGE_LIMITS['О'], 50, '[О] В пределах видимости должна быть <= 50м');
});

test('1.2. Туман / Кирикакурэ снижает дальность техники [О] на 50% (до 25м)', () => {
  const ocularJutsu = { id: 993, name: 'Аматерасу', rangeTag: 'О' };
  const infoClear = getJutsuRangeInfo(ocularJutsu, false);
  assert.strictEqual(infoClear.maxDistance, 50, 'В ясную погоду дальность [О] = 50м');

  const infoMist = getJutsuRangeInfo(ocularJutsu, true);
  assert.strictEqual(infoMist.maxDistance, 25, 'В тумане дальность [О] должна быть уменьшена на 50% до 25м');
});

test('1.3. Расчет перемещения: спринт (полная скорость), шаг+удар (скорость/2), отскок (-max(6, скорость/2))', () => {
  const sprintMove = calculateMovement({ isSprint: true }, 24, 30);
  assert.strictEqual(sprintMove.moveDistance, 24, 'Спринт при скорости 24м/с дает перемещение 24м');

  const stepStrikeMove = calculateMovement({ primaryMelee: { name: 'Удар кунаем' } }, 24, 30);
  assert.strictEqual(stepStrikeMove.moveDistance, 12, 'Шаг+удар при скорости 24м/с дает перемещение 12м');

  const retreatMove = calculateMovement({ isRetreat: true }, 24, 30);
  assert.strictEqual(retreatMove.moveDistance, -12, 'Отскок при скорости 24м/с дает разрыв дистанции -12м');

  const slowRetreat = calculateMovement({ isRetreat: true }, 8, 30);
  assert.strictEqual(slowRetreat.moveDistance, -6, 'Отскок при низкой скорости дает минимальный разрыв -6м');
});

test('1.4. Проверка досягаемости [К] на 30м: шаг+удар не достает, спринт не достает, обоюдный рывок достает', () => {
  const meleeJutsu = { id: 25, name: 'Расенган', rangeTag: 'К' };
  const whySo = [];

  // Атакующий делает шаг+удар (12м), цель стоит на месте (0м) на дистанции 30м -> 18м > 3м -> НЕ ДОСТАЕТ
  const moveStep = { moveDistance: 12, description: 'Шаг+удар 12м' };
  const moveStationary = { moveDistance: 0, description: 'На месте 0м' };
  const res1 = validateTechniqueReach({
    attackerName: 'Наруто',
    defenderName: 'Саске',
    jutsu: meleeJutsu,
    currentDist: 30,
    attackerMove: moveStep,
    defenderMove: moveStationary,
    hasMist: false,
    whySoDetails: whySo
  });
  assert.strictEqual(res1.canReach, false, 'Шаг+удар на 30м не должен доставать до цели');
  assert.strictEqual(res1.effectiveDist, 18, 'Дистанция должна составить 18м');

  // Атакующий делает спринт (24м), цель стоит на месте (0м) на дистанции 30м -> 6м > 3м -> НЕ ДОСТАЕТ
  const moveSprint = { moveDistance: 24, description: 'Спринт 24м' };
  const res2 = validateTechniqueReach({
    attackerName: 'Наруто',
    defenderName: 'Саске',
    jutsu: meleeJutsu,
    currentDist: 30,
    attackerMove: moveSprint,
    defenderMove: moveStationary,
    hasMist: false,
    whySoDetails: whySo
  });
  assert.strictEqual(res2.canReach, false, 'Спринт одного бойца на 30м не достает до 3м (остается 6м)');
  assert.strictEqual(res2.effectiveDist, 6, 'Дистанция должна составить 6м');

  // Оба бегут навстречу (24м + 24м = 48м сближения на 30м) -> 0м <= 3м -> ДОСТАЕТ
  const res3 = validateTechniqueReach({
    attackerName: 'Наруто',
    defenderName: 'Саске',
    jutsu: meleeJutsu,
    currentDist: 30,
    attackerMove: moveSprint,
    defenderMove: moveSprint,
    hasMist: false,
    whySoDetails: whySo
  });
  assert.strictEqual(res3.canReach, true, 'Обоюдный рывок на 30м позволяет войти в контактный бой [К]');
  assert.strictEqual(res3.effectiveDist, 0, 'Дистанция сокращена до 0м');
});

// --------------------------------------------------------------------------
// 2. ТЕСТЫ СТРОГОЙ ФОРМУЛЫ СТОЛКНОВЕНИЯ CLASH (РАЗДЕЛ 7, 0.3.2 & 0.3.3)
// --------------------------------------------------------------------------
test('2.1. Точный расчет Силы техники с учетом ранга, усилений, круга стихий и ландшафта', () => {
  // Каноничный пример: Суйгадан (Вода, ранг B = 3) в Долине Завершения (Вода +25%)
  // против Катона (Огонь, ранг A = 4) в Долине Завершения (Огонь -20%)
  const terrainValley = { id: 'valley', name: 'Долина Завершения' };

  const waterJutsu = { id: 88, name: 'Суйтон: Суйгадан', rank: 'B', element: 'Вода' };
  const charWater = { elements: ['Вода'], eye: { techniqueAmp: 0 }, activeModes: '' };

  const fireJutsu = { id: 35, name: 'Катон: Гокакью', rank: 'A', element: 'Огонь' };
  const charFire = { elements: ['Огонь'], eye: { techniqueAmp: 0 }, activeModes: '' };

  // Вода против Огня в Долине Завершения:
  // rankNumber = 3
  // amp = 0
  // elemBonus = 0.25 (родная стихия) + 0.50 (преимущество по кругу) = 0.75
  // terrainBonus = +0.25 (Долина Завершения для воды)
  // elemPenalty = 0
  // Множитель = 1 + 0 + 0.75 + 0.25 - 0 = 2.0
  // Power = 3 * 2.0 = 6.00
  const powerWater = calculateJutsuClashPower(waterJutsu, charWater, 'Огонь', terrainValley);
  assert.strictEqual(powerWater.power, 6.0, 'Сила Суйтона ранга B в Долине против Огня должна быть ровно 6.00');

  // Огонь против Воды в Долине Завершения:
  // rankNumber = 4
  // amp = 0
  // elemBonus = 0.25 (родная стихия) + 0 (нет преимущества) = 0.25
  // terrainBonus = -0.20 (Долина Завершения для огня)
  // elemPenalty = -0.25 (слабость перед водой)
  // Множитель = 1 + 0 + 0.25 - 0.20 - 0.25 = 0.80
  // Power = 4 * 0.80 = 3.20
  const powerFire = calculateJutsuClashPower(fireJutsu, charFire, 'Вода', terrainValley);
  assert.strictEqual(powerFire.power, 3.2, 'Сила Катона ранга A в Долине против Воды должна быть 3.20');
});

test('2.2. Разрешение Clash: Разница >= 1.0 дает Полный Пробой (Full Break)', () => {
  const whySo = [];
  const terrainValley = { id: 'valley', name: 'Долина Завершения' };
  const p1 = { name: 'Тобирама' };
  const c1 = { elements: ['Вода'], eye: { techniqueAmp: 0 } };
  const j1 = { id: 88, name: 'Суйтон: Суйгадан', rank: 'B', element: 'Вода' };

  const p2 = { name: 'Мадара' };
  const c2 = { elements: ['Огонь'], eye: { techniqueAmp: 0 } };
  const j2 = { id: 35, name: 'Катон: Гокакью', rank: 'A', element: 'Огонь' };

  // Сила 6.0 против 3.2 -> разница 2.8 >= 1.0 -> FULL_BREAK
  const clashRes = resolveJutsuClash({ p1, j1, c1, p2, j2, c2, terrain: terrainValley, whySoDetails: whySo });
  assert.strictEqual(clashRes.outcome, 'FULL_BREAK', 'Разница 2.8 обязана приводить к FULL_BREAK');
  assert(clashRes.diff >= 1.0, 'Разница сил должна быть >= 1.0');
  assert(clashRes.p2Wound.includes('Тяжелый сокрушительный пробой'), 'Проигравший должен получить тяжелое ранение');
  assert.strictEqual(clashRes.p1Wound, null, 'Победитель не должен получить прямого урона');
});

test('2.3. Разрешение Clash: Разница 0.4–1.0 дает Частичный Прорыв (Partial Break)', () => {
  const whySo = [];
  const p1 = { name: 'Шиноби А' };
  const c1 = { elements: ['Огонь'], eye: { techniqueAmp: 0 } };
  const j1 = { id: 35, name: 'Катон: Драконий огонь', rank: 'B', element: 'Огонь' }; // 3 * (1 + 0.25) = 3.75

  const p2 = { name: 'Шиноби Б' };
  const c2 = { elements: ['Ветер'], eye: { techniqueAmp: 0 } };
  const j2 = { id: 25, name: 'Стихийный шар', rank: 'B', element: 'Чакра' }; // 3 * 1.0 = 3.00

  // 3.75 против 3.00 -> разница 0.75 -> строго PARTIAL_BREAK (0.4 <= diff < 1.0)
  const clashRes = resolveJutsuClash({ p1, j1, c1, p2, j2, c2, terrain: null, whySoDetails: whySo });
  assert.strictEqual(clashRes.outcome, 'PARTIAL_BREAK', 'Разница 0.75 обязана давать PARTIAL_BREAK');
  assert(clashRes.absDiff >= 0.4 && clashRes.absDiff < 1.0, 'Разница сил должна быть в диапазоне [0.4, 1.0)');
  assert(clashRes.p2Wound.includes('ослабленный прорыв') || clashRes.p2Wound.includes('Частичный'), 'Проигравший должен получить частичный урон');
});

test('2.4. Разрешение Clash: Разница < 0.4 дает Взаимное Рассеивание (Mutual Dissipation)', () => {
  const whySo = [];
  const p1 = { name: 'Итачи' };
  const c1 = { elements: ['Огонь'], eye: { techniqueAmp: 0 } };
  const j1 = { id: 35, name: 'Катон: Гокакью', rank: 'A', element: 'Огонь' }; // 4 * (1 + 0.25) = 5.00

  const p2 = { name: 'Саске' };
  const c2 = { elements: ['Огонь'], eye: { techniqueAmp: 0 } };
  const j2 = { id: 35, name: 'Катон: Гокакью', rank: 'A', element: 'Огонь' }; // 4 * (1 + 0.25) = 5.00

  // Одинаковый ранг A и одинаковая родная стихия -> разница 0.00 < 0.4 -> MUTUAL_DISSIPATION
  const clashRes = resolveJutsuClash({ p1, j1, c1, p2, j2, c2, terrain: null, whySoDetails: whySo });
  assert.strictEqual(clashRes.outcome, 'MUTUAL_DISSIPATION', 'Равные техники должны взаимно рассеиваться');
  assert(clashRes.absDiff < 0.4, 'Разница сил должна быть строго меньше 0.4');
  assert(clashRes.p1Wound.includes('Ссадины'), 'Урон должен быть только в виде поверхностных ссадин');
  assert(clashRes.p2Wound.includes('Ссадины'), 'Оба бойца получают лишь поверхностные ссадины');
});

// --------------------------------------------------------------------------
// 3. ТЕСТЫ ОРГАНИЧЕСКОЙ ЧАКРЫ, ПОДДЕРЖКИ ГЛАЗ И РЕЖИМОВ
// --------------------------------------------------------------------------
test('3.1. Поддержка додзюцу и режимов в начале раунда списывается корректно', () => {
  const whySo = [];
  const character = {
    chakra: 50000,
    eye: { id: 'mangekyo', name: 'Мангекё Шаринган', upkeepNumber: 10000 },
    isEyeActive: true,
    activeModes: 'Покров чакры'
  };

  // Мангекё (10 000) + Покров чакры (8 000) = 18 000 чакры поддержки
  const upkeep = processRoundStartUpkeep({ name: 'Саске' }, character, {}, whySo);
  assert.strictEqual(upkeep.totalUpkeep, 18000, 'Суммарная поддержка должна быть 18 000');
  assert.strictEqual(upkeep.reserveAfterUpkeep, 32000, 'Остаток резерва после поддержки: 32 000');
  assert.strictEqual(upkeep.eyeDeactivated, false, 'Глаз не должен отключиться');
});

test('3.2. Если чакры недостаточно на поддержку глаз, додзюцу отключается и предвидение сбрасывается', () => {
  const whySo = [];
  const character = {
    chakra: 5000,
    eye: { id: 'rinnegan', name: 'Риннеган', upkeepNumber: 12000 },
    isEyeActive: true,
    predvidenie: 60
  };

  const upkeep = processRoundStartUpkeep({ name: 'Нагато' }, character, {}, whySo);
  assert.strictEqual(upkeep.eyeDeactivated, true, 'Глаз должен деактивироваться при нехватке чакры');
  assert.strictEqual(character.isEyeActive, false, 'isEyeActive должно стать false');
  assert.strictEqual(character.predvidenie, 0, 'Предвидение должно обнулиться');
  assert.strictEqual(upkeep.totalUpkeep, 0, 'Чакру на неподдержанный глаз списывать нельзя');
});

test('3.3. Если чакры недостаточно на заявленную технику, техника срывается («искры гаснут»)', () => {
  const room = { gameVersion: '0.3.3', distance: 10, terrain: null };
  const p1 = {
    id: 'p1',
    name: 'Какаши',
    character: {
      chakra: 5000, // всего 5000 чакры
      baseSpeed: 24,
      baseReaction: 150,
      elements: ['Молния'],
      eye: { id: 'sharingan', name: 'Шаринган', upkeepNumber: 2000 }
    }
  };
  const p2 = {
    id: 'p2',
    name: 'Забуза',
    character: {
      chakra: 80000,
      baseSpeed: 24,
      baseReaction: 150,
      elements: ['Вода']
    }
  };

  // Какаши тратит 2000 на Шаринган, остается 3000. Райкири (#60) стоит 15 000 чакры -> не хватает!
  const res = resolve1v1TacticalBattle(room, p1, p2, 'Активирую #60 Райкири и бью в упор', 'Маневрирую и держу дистанцию');
  assert(res.whySo.includes('НЕДОСТАТОК ЧАКРЫ') || res.narrative.includes('искры чакры лишь жалко вспыхивают и гаснут'), 'Должно зафиксировать срыв техники из-за нехватки чакры');
});

// --------------------------------------------------------------------------
// 4. ТЕСТ СКИДОК НА ЧАКРУ (КЛАН УЗУМАКИ -30%, СТИХИЯ -20%, ПЛАЩ #223 -10%, ЛАНДШАФТ)
// --------------------------------------------------------------------------
test('4.1. Скидки на чакру: Узумаки (-30% на печати), родная стихия (-20%), ландшафт', () => {
  const sealJutsu = { id: 180, name: 'Печать четырех символов', cost: 10000, category: 'ФУИНДЗЮЦУ (ПЕЧАТИ)' };
  const uzumakiChar = { clan: 'Узумаки', elements: ['Вода'] };
  const costSeal = calculateJutsuCost(sealJutsu, uzumakiChar, null);
  assert.strictEqual(costSeal, 7000, 'Узумаки получает -30% на фуиндзюцу (7000 вместо 10000)');

  const waterJutsu = { id: 89, name: 'Суйтон: Режущий поток', cost: 10000, element: 'Вода' };
  const terrainValley = { id: 'valley', name: 'Долина Завершения' };
  // Родная стихия -20% + Долина Завершения -20% = -40% (6000 вместо 10000)
  const costWater = calculateJutsuCost(waterJutsu, uzumakiChar, terrainValley);
  assert.strictEqual(costWater, 6000, 'Родная стихия + Долина Завершения дают суммарную скидку -40% (6000 вместо 10000)');
});

// --------------------------------------------------------------------------
// 5. ИТОГОВЫЙ ТЕСТ ПОЛНОГО СИМУЛЯЦИОННОГО ЦИКЛА 1v1
// --------------------------------------------------------------------------
test('5.1. Полное разрешение раунда 1v1 генерирует каноничный статус-блок и корректные дельты чакры', () => {
  const room = { gameVersion: '0.3.3', distance: 25, terrain: { id: 'canyon', name: 'Скалистый каньон' } };
  const p1 = {
    id: 'p1',
    name: 'Итачи',
    character: {
      chakra: 90000,
      baseSpeed: 25,
      baseReaction: 130,
      predvidenie: 50,
      eye: { id: 'mangekyo', name: 'Мангекё Шаринган', upkeepNumber: 10000 },
      isEyeActive: true,
      elements: ['Огонь']
    }
  };
  const p2 = {
    id: 'p2',
    name: 'Кисаме',
    character: {
      chakra: 120000,
      baseSpeed: 22,
      baseReaction: 160,
      elements: ['Вода']
    }
  };

  const res = resolve1v1TacticalBattle(room, p1, p2, 'Применяю #35 Катон: Гокакью', 'Применяю #88 Суйтон: Суйгадан');

  assert(res.narrative.includes('════ ТЕКУЩИЙ СТАТУС БОЙЦОВ ПОСЛЕ РАУНДА ════'), 'Сюжет должен содержать каноничный статус-блок');
  assert(res.narrative.includes('бег') && res.narrative.includes('шаг+удар'), 'Для 0.3.3 статус-блок обязан содержать (бег ... / шаг+удар ...)');
  assert(typeof res.p1ChakraChange === 'number' && res.p1ChakraChange < 0, 'p1ChakraChange должен быть отрицательным числом');
  assert(typeof res.p2ChakraChange === 'number' && res.p2ChakraChange < 0, 'p2ChakraChange должен быть отрицательным числом');
  assert(res.remainingChakra1 < 90000, 'Остаток чакры p1 должен уменьшиться');
  assert(res.remainingChakra2 < 120000, 'Остаток чакры p2 должен уменьшиться');
  assert(res.whySo.includes('⚖ Почему так (Регламент 0.3.3 Тактический):'), 'whySo должен иметь префикс регламента 0.3.3');
});

console.log('\n================================================================');
console.log(`ИТОГИ ТЕСТИРОВАНИЯ: ${passedTests} из ${totalTests} тестов успешно пройдено.`);
console.log('================================================================');

if (passedTests === totalTests) {
  process.exit(0);
} else {
  process.exit(1);
}
