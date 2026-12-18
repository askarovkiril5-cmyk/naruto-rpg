const {markDead,fatalHit,scene,isArmLoss,locateWound}=require('./combatScene');
/**
 * =======================================================================
 * 🥋 TACTICAL COMBAT ENGINE (NARUTO RPG v0.3.3 & v0.3.2)
 * Каноничное тактическое ИИ-судейство по регламенту правил:
 * 
 * 1. Многослойный парсинг действий (1-3 действия за раунд):
 *    - Режимы и покровы ([Я], [Режим]: #214 Покров чакры, #216 Райтон но Ёрой, #217 Врата, #223 Плащ, Сусаноо, Додзюцу)
 *    - Тактическая подготовка / метки (#9 Хирайсин-метки, #5 кибаку, #14 клоны, #10 туман)
 *    - Оружие и экипировка (катана, меч, сюрикены #22)
 *    - Перемещение и скорости (спринт, рывок, отскок, сближение на скорости)
 *    - Ближний контактный бой ([К]: #94 Расенган, #57 Чидори, #11 Коноха Сэмпу, #201 Дзюкэн, удары оружием)
 *    - Дальнобойные снаряды ([С], [Д]: #35 Гокакю, #48 Ренкудан, #60 Гиан, #83 Суйрюдан)
 *    - Защитные барьеры и стены ([Защита]: #69 Дорюхэки, #84 Суйдзинхэки, #206 Кайтен, #114 Кэккай)
 *    - Реактивная мобильность ([М]: #1 Каварими, #7 Сюнсин, #9 Хирайсин при метке, #239 Отскок, #242 Мгновенный шаг)
 *    - Реактивные контратаки ([Р]: #991 Камуи, #281 Обратный разряд, #225 Каиши, #234 Клон-щит, #996 Прета)
 *    - Снятие иллюзий ([Г]: #4 Кай, #230 Разрыв иллюзии)
 * 
 * 2. Физика и правила Раздела 7:
 *    - Скорости снарядов: Молния 80, Ветер 60, Оружие 40, Огонь 35, Додзюцу 30, Вода 25, Земля 15 м/с
 *    - Баллистика t = S / V
 *    - Нервная проверка: t_react = react_ms * (1 - predvidenie/100) / 1000
 *    - В ближнем бою (до 3м): быстрее реагирует тот, у кого t_react меньше!
 *    - Проверка тела: отношение скоростей (>2.0, 1.5-2.0, <1.5)
 *    - Автоматическое срабатывание реактивных техник ([М] Хирайсин/Каварими, [Р] Камуи/контрудар)
 *    - Столкновение техник (Clash: Power = Rank * (1 + amp + elem)) — ТОЛЬКО для встречных атак!
 *    - Броня из чакры: Райтон но Ёрой (ранг A), Сусаноо (B/A/S), Покров чакры
 * 
 * 3. Кинематографичный 3-абзацный сюжет с РЕАЛЬНЫМИ ИМЕНАМИ и блок «⚖ Почему так»
 * =======================================================================
 */

// Модуль работает напрямую с загруженным массивом техник jutsuData.json

// Загрузка базы 251 техники
let ALL_JUTSU = [];
try {
  ALL_JUTSU = require('./jutsuData.json');
} catch (e) {
  try {
    ALL_JUTSU = require('../client/src/data/jutsuData.json');
  } catch (err) {
    console.warn('[TacticalEngine] Не удалось загрузить jutsuData.json');
    ALL_JUTSU = [];
  }
}

// Скорости снарядов и техник по Разделу 7 правил v0.3.3:
// - Молния: 80 м/с
// - Ветер: 60 м/с
// - Огонь: 35 м/с
// - Вода: 25 м/с
// - Земля: 15 м/с
// - Метательное оружие (кунаи / сюрикены): 40 м/с
// - Фокусное возгорание Аматерасу / техники глаз: 30 м/с
// - [К] контакт: мгновенно (0 м/с)
const PROJECTILE_SPEEDS = {
  LIGHTNING: 80, // Молния 80 м/с
  WIND: 60,      // Ветер 60 м/с
  FIRE: 35,      // Огонь 35 м/с
  WATER: 25,     // Вода 25 м/с
  EARTH: 15,     // Земля 15 м/с
  WEAPON: 40,    // Метательное оружие / сюрикены / кунаи 40 м/с
  DOJUTSU: 30,   // Техники глаз / додзюцу 30 м/с
  AMATERASU: 30, // Фокусное возгорание Аматерасу 30 м/с
  CONTACT: 0     // Контактный ближний бой [К] (мгновенно при сближении)
};

// Классы дальности по Разделу 7 правил v0.3.3:
// [К] Contact (Контакт): <= 3м
// [Б] Short (Ближняя): <= 10м
// [С] Medium (Средняя): <= 25м
// [Д] Long (Дальняя): <= 40м
// [О] Line of sight (В пределах видимости): <= 50м
// [Я] Ultra-long (На себя / зона): > 50м
const RANGE_LIMITS = {
  'К': 3,
  'Б': 10,
  'С': 25,
  'Д': 40,
  'О': 50,
  'Я': Infinity
};

const RANGE_CLASSES = {
  'К': { tag: '[К]', name: 'Контакт', maxDistance: 3, maxDist: 3, desc: 'контакт до 3 м (<= 3м)', speed: PROJECTILE_SPEEDS.CONTACT },
  'Б': { tag: '[Б]', name: 'Ближняя', maxDistance: 10, maxDist: 10, desc: 'ближняя до 10 м (<= 10м)', speed: 35 },
  'С': { tag: '[С]', name: 'Средняя', maxDistance: 25, maxDist: 25, desc: 'средняя до 25 м (<= 25м)', speed: 35 },
  'Д': { tag: '[Д]', name: 'Дальняя', maxDistance: 40, maxDist: 40, desc: 'дальняя до 40 м (<= 40м)', speed: 35 },
  'О': { tag: '[О]', name: 'В пределах видимости', maxDistance: 50, maxDist: 50, desc: 'в пределах видимости до 50 м (<= 50м)', speed: 35 },
  'Я': { tag: '[Я]', name: 'На себя / зона', minDistance: 0, maxDistance: Infinity, maxDist: Infinity, desc: 'на себя / вокруг себя / на местности', speed: 0 }
};
RANGE_CLASSES['[К]'] = RANGE_CLASSES['К'];
RANGE_CLASSES['[Б]'] = RANGE_CLASSES['Б'];
RANGE_CLASSES['[С]'] = RANGE_CLASSES['С'];
RANGE_CLASSES['[Д]'] = RANGE_CLASSES['Д'];
RANGE_CLASSES['[О]'] = RANGE_CLASSES['О'];
RANGE_CLASSES['[Я]'] = RANGE_CLASSES['Я'];

/**
 * Определение тактического класса дальности по расстоянию (в метрах):
 * - <= 3м: [К] Контакт
 * - <= 10м: [Б] Ближняя
 * - <= 25м: [С] Средняя
 * - <= 40м: [Д] Дальняя
 * - <= 50м: [О] В пределах видимости
 * - > 50м: вне дальности
 */
function getRangeClassByDistance(dist) {
  const d = Math.max(0, Number(dist) || 0);
  if (d <= 3) return RANGE_CLASSES['К'];
  if (d <= 10) return RANGE_CLASSES['Б'];
  if (d <= 25) return RANGE_CLASSES['С'];
  if (d <= 40) return RANGE_CLASSES['Д'];
  if (d <= 50) return RANGE_CLASSES['О'];
  return { tag: '', name: 'Вне дальности', minDistance: 50, maxDistance: Infinity };
}

/**
 * Расчет времени уклонения (dodge time) для физического смещения с траектории атаки
 * dodgeTime = evasionDistance / speed
 * @param {number} speed - физическая скорость бойца в м/с
 * @param {number} evasionDistance - расстояние смещения тела (по умолчанию 1.0м)
 * @returns {number} время в секундах
 */
function calculateDodgeTime(speed, evasionDistance = 1.0) {
  const s = Math.max(1, Number(speed) || 20);
  const dist = Math.max(0.1, Number(evasionDistance) || 1.0);
  return Number((dist / s).toFixed(4));
}

/**
 * Расчет времени подлёта снаряда
 * Time = distance / projectileSpeed
 * @param {number} distance - дистанция в метрах
 * @param {number} projectileSpeed - скорость снаряда в м/с
 * @returns {number} время в секундах
 */
function calculateProjectileFlightTime(distance, projectileSpeed) {
  const d = Math.max(0, Number(distance) || 0);
  const s = Math.max(1, Number(projectileSpeed) || 35);
  return Number((d / s).toFixed(4));
}

/**
 * Проверка уклонения от дальнобойного снаряда по физике Раздела 7:
 * - Time = distance / projectileSpeed
 * - totalEvadeTime = defenderReaction + dodgeTime
 * - Если projectileTime > defenderReaction + dodgeTime -> цель УСПЕВАЕТ уклониться
 * - Иначе — FORCED HIT (принудительное попадание)!
 */
function evaluateProjectileEvasion({
  distance,
  projectileSpeed,
  defenderReactionSec,
  defenderSpeed,
  evasionDistance = 1.0,
  isSpatialReaction = false
}) {
  const flightTime = calculateProjectileFlightTime(distance, projectileSpeed);
  const dodgeTime = isSpatialReaction ? 0 : calculateDodgeTime(defenderSpeed, evasionDistance);
  const totalEvadeTime = Number((defenderReactionSec + dodgeTime).toFixed(4));
  const canEvade = flightTime > totalEvadeTime;

  return {
    flightTime,
    flightTimeMs: Math.round(flightTime * 1000),
    reactionSec: defenderReactionSec,
    reactionMs: Math.round(defenderReactionSec * 1000),
    dodgeTime,
    dodgeTimeMs: Math.round(dodgeTime * 1000),
    totalEvadeTime,
    totalEvadeTimeMs: Math.round(totalEvadeTime * 1000),
    canEvade,
    isForcedHit: !canEvade
  };
}

/**
 * Получить информацию о классе дальности техники (с поддержкой тумана)
 */
function getJutsuRangeInfo(jutsu, hasMist = false) {
  if (!jutsu) return { ...RANGE_CLASSES['С'], tag: '[С]', key: 'С', label: 'Средняя (до 25м)' };

  let tag = jutsu.rangeTag || '';
  const fullText = [
    jutsu.range || '',
    jutsu.range_v033 || '',
    (jutsu.tags || []).join(' '),
    (jutsu.tags_v033 || []).join(' '),
    jutsu.desc || '',
    jutsu.desc_v033 || '',
    jutsu.name || ''
  ].join(' ');

  if (!tag) {
    if (/\[К\]/i.test(fullText)) tag = 'К';
    else if (/\[Б\]/i.test(fullText)) tag = 'Б';
    else if (/\[С\]/i.test(fullText)) tag = 'С';
    else if (/\[Д\]/i.test(fullText)) tag = 'Д';
    else if (/\[О\]/i.test(fullText)) tag = 'О';
    else if (/\[Я\]/i.test(fullText)) tag = 'Я';
    else {
      const type = classifyJutsu(jutsu);
      if (type === 'MELEE_ATTACK') tag = 'К';
      else if (type === 'DEFENSE' || type === 'MODE' || type === 'SETUP') tag = 'Я';
      else if (type === 'SPECIAL_OCULAR') tag = 'О';
      else tag = 'С';
    }
  }

  tag = tag.replace(/[\[\]]/g, '').trim().toUpperCase() || 'С';

  let maxDist = RANGE_LIMITS[tag] !== undefined ? RANGE_LIMITS[tag] : 25;
  // Правило 7.5: Туман, метель и ливень уменьшают дальность [О] и прицельных техник (туман Кирикакурэ −50%)
  if (hasMist && tag === 'О') {
    maxDist = 25;
  }

  const base = RANGE_CLASSES[tag] || RANGE_CLASSES['С'];
  return {
    ...base,
    tag: `[${tag}]`,
    key: tag,
    maxDistance: maxDist,
    maxDist: maxDist,
    label: `${base.name} (${maxDist === Infinity ? 'радиус по описанию' : `до ${maxDist}м`})`
  };
}

// Круг стихий: кто кого побеждает
const ELEMENT_ADVANTAGES = {
  'Огонь': 'Ветер',
  'Ветер': 'Молния',
  'Молния': 'Земля',
  'Земля': 'Вода',
  'Вода': 'Огонь'
};

// Численные ранги для формулы столкновения
const RANK_VALUES = {
  'E': 0.5,
  'D': 1.0,
  'C': 2.0,
  'B': 3.0,
  'A': 4.0,
  'S': 5.0,
  'SS': 6.5
};

/**
 * Расчет перемещения бойца за раунд (по правилам v0.3.3 Раздел 7):
 * - Спринт / рывок: перемещение = speed * 1.0 (расходует 1 действие, каст дзюцу невозможен, если не указано иное)
 * - Шаг + удар: перемещение = speed * 0.5 (напр. при скорости 30 м/с -> макс. 15 м; при 24 м/с -> 12 м)
 * - Отскок / разрыв дистанции: −max(6, Math.round(speed * 0.5))
 * - На месте: 0 м
 */
function calculateMovement(parsedAction, speed, currentDist) {
  const spd = Number(speed) || 24;

  if (parsedAction.isRetreat) {
    const retreatDist = Math.max(6, spd * 0.5);
    return {
      moveDistance: -retreatDist,
      moveType: 'RETREAT',
      description: `Отскок / разрыв дистанции (−${retreatDist}м)`
    };
  }

  // Проверяем наличие атаки или техники (кроме мгновенных реакций #1, #4, #7, #9)
  const attacksOrJutsu = [
    ...(parsedAction.meleeAttacks || []),
    ...(parsedAction.rangedAttacks || []),
    ...(parsedAction.foundJutsu || []).filter(j => j.id !== 1 && j.id !== 4 && j.id !== 7 && j.id !== 9)
  ];
  const hasAttackOrJutsu = attacksOrJutsu.length > 0 || Boolean(parsedAction.primaryMelee);

  // Спринт: перемещение = speed * 1.0 (расходует 1 действие, каст дзюцу невозможен, если не указано иное)
  if (parsedAction.isSprint && !hasAttackOrJutsu) {
    return {
      moveDistance: spd,
      moveType: 'SPRINT',
      description: `Спринт на полной скорости (${spd}м, расходует 1 действие, каст дзюцу невозможен)`
    };
  }

  // Шаг + Удар (Step + Strike): перемещение = speed * 0.5
  // Если атакующий на 20м со скоростью 30м/с делает шаг+удар, макс. сближение 15м (дистанция 5м, всё ещё вне [К]!)
  if (hasAttackOrJutsu && (parsedAction.primaryMelee || parsedAction.isSprint || !parsedAction.rawText || /сближ|впер[её]д|подхожу|шаг/i.test(parsedAction.rawText))) {
    const stepDist = spd * 0.5;
    return {
      moveDistance: stepDist,
      moveType: 'STEP_STRIKE',
      description: `Шаг + удар (Скорость ÷ 2 = ${stepDist}м)`
    };
  }

  const rawLower = (parsedAction.rawText || '').toLowerCase();
  if (rawLower.includes('сближ') || rawLower.includes('вперед') || rawLower.includes('подхожу') || rawLower.includes('шаг')) {
    const stepDist = spd * 0.5;
    return {
      moveDistance: stepDist,
      moveType: 'STEP_APPROACH',
      description: `Тактическое сближение (Скорость ÷ 2 = ${stepDist}м)`
    };
  }

  if (parsedAction.isSprint) {
    return {
      moveDistance: spd,
      moveType: 'SPRINT',
      description: `Спринт на полной скорости (${spd}м, расходует 1 действие)`
    };
  }

  return {
    moveDistance: 0,
    moveType: 'STATIONARY',
    description: 'Остаётся на позиции (0м)'
  };
}

/**
 * Проверка досягаемости техники по классу дальности
 * Если техника объявлена вне досягаемости, она СТРОГО промахивается или срывается (урон 0)!
 */
function validateTechniqueReach({
  attackerName,
  defenderName,
  jutsu,
  currentDist,
  attackerMove,
  defenderMove,
  hasMist = false,
  whySoDetails
}) {
  const rangeInfo = getJutsuRangeInfo(jutsu, hasMist);

  if (rangeInfo.tag === '[Я]' || rangeInfo.tag === 'Я' || rangeInfo.maxDistance === Infinity) {
    return {
      canReach: true,
      effectiveDist: currentDist,
      rangeInfo,
      netCloser: (attackerMove?.moveDistance || 0) + (defenderMove?.moveDistance || 0),
      isOutOfReach: false
    };
  }

  const netCloser = (attackerMove?.moveDistance || 0) + (defenderMove?.moveDistance || 0);
  const effectiveDist = Math.max(0, currentDist - netCloser);
  const canReach = effectiveDist <= rangeInfo.maxDistance;

  if (!canReach) {
    if (whySoDetails) {
      whySoDetails.push(
        `ПРОВЕРКА ДАЛЬНОСТИ (0.3.3): ${attackerName} заявляет технику «${jutsu.name}» класса ${rangeInfo.tag} (${rangeInfo.label}). Исходная дистанция: ${currentDist}м. Перемещение ${attackerName}: ${attackerMove?.description || '0м'}. Перемещение ${defenderName}: ${defenderMove?.description || '0м'}. Дистанция в момент удара: ${effectiveDist}м. Так как ${effectiveDist}м > ${rangeInfo.maxDistance}м, цель ВНЕ ДОСЯГАЕМОСТИ — техника строго промахивается или срывается (урон 0)!`
      );
    }
  } else {
    if (whySoDetails) {
      whySoDetails.push(
        `ПРОВЕРКА ДАЛЬНОСТИ (0.3.3): «${jutsu.name}» ${rangeInfo.tag} (${rangeInfo.label}). Дистанция в момент удара: ${effectiveDist}м <= ${rangeInfo.maxDistance}м — цель В ЗОНЕ ДОСЯГАЕМОСТИ.`
      );
    }
  }

  return {
    canReach,
    effectiveDist,
    rangeInfo,
    netCloser,
    isOutOfReach: !canReach
  };
}

/**
 * Модификаторы силы стихий от ландшафта (Раздел 5 правил)
 */
function getTerrainBonus(terrain, element) {
  if (!terrain || !element) return 0;
  const tId = (terrain.id || '').toLowerCase();
  const tName = (terrain.name || '').toLowerCase();
  const elem = element.toLowerCase();

  // Долина Завершения (Вода +25%, Огонь -20%)
  if (tId === 'valley' || tName.includes('долина') || tName.includes('водопад')) {
    if (elem.includes('вода') || elem.includes('суйтон')) return 0.25;
    if (elem.includes('огонь') || elem.includes('катон')) return -0.20;
  }
  // Пустыня Страны Ветра (Ветер +20%, Вода -30%)
  if (tId === 'desert' || tName.includes('пустын')) {
    if (elem.includes('ветер') || elem.includes('фуутон')) return 0.20;
    if (elem.includes('вода') || elem.includes('суйтон')) return -0.30;
  }
  // Вековой Лес Конохи (Огонь +15%)
  if (tId === 'forest' || tName.includes('лес')) {
    if (elem.includes('огонь') || elem.includes('катон')) return 0.15;
  }
  // Побережье Страны Воды (Вода +30%, Молния +10%)
  if (tId === 'coast' || tName.includes('побереж')) {
    if (elem.includes('вода') || elem.includes('суйтон')) return 0.30;
    if (elem.includes('молния') || elem.includes('райтон')) return 0.10;
  }
  // Скалистый каньон Страны Земли (Земля +30%)
  if (tId === 'canyon' || tName.includes('каньон')) {
    if (elem.includes('земля') || elem.includes('дотон')) return 0.30;
  }
  // Дождливый Амегакурэ (Молния +25%, Вода +15%, Огонь -25%)
  if (tId === 'rain' || tName.includes('амегакур') || tName.includes('дожд')) {
    if (elem.includes('молния') || elem.includes('райтон')) return 0.25;
    if (elem.includes('вода') || elem.includes('суйтон')) return 0.15;
    if (elem.includes('огонь') || elem.includes('катон')) return -0.25;
  }
  // Снежное поле Страны Железа (Огонь -15%)
  if (tId === 'snow' || tName.includes('снеж')) {
    if (elem.includes('огонь') || elem.includes('катон')) return -0.15;
  }

  return 0;
}

/**
 * Модификаторы расхода чакры от ландшафта (Раздел 5 правил)
 */
function getTerrainCostModifier(terrain, element) {
  if (!terrain || !element) return 0;
  const tId = (terrain.id || '').toLowerCase();
  const tName = (terrain.name || '').toLowerCase();
  const elem = (element || '').toLowerCase();

  // Долина Завершения: Вода −20% расхода
  if (tId === 'valley' || tName.includes('долина') || tName.includes('водопад')) {
    if (elem.includes('вода') || elem.includes('суйтон')) return -0.20;
  }
  // Побережье Страны Воды: Вода −30% расхода
  if (tId === 'coast' || tName.includes('побереж')) {
    if (elem.includes('вода') || elem.includes('суйтон')) return -0.30;
  }
  // Скалистый каньон: Земля −20% расхода
  if (tId === 'canyon' || tName.includes('каньон')) {
    if (elem.includes('земля') || elem.includes('дотон')) return -0.20;
  }
  // Пустыня: Вода +50% расхода
  if (tId === 'desert' || tName.includes('пустын')) {
    if (elem.includes('вода') || elem.includes('суйтон')) return 0.50;
  }

  return 0;
}

/**
 * Строгий расчет Силы техники для формулы Clash (v0.3.2 & v0.3.3 Раздел 7):
 * Power = RankNumber * (1 + amp + elemBonus + terrainBonus - elemPenalty)
 */
function calculateJutsuClashPower(jutsu, character, opponentElement, terrain) {
  if (!jutsu) return { power: 0, rankNumber: 1, rank: 'D', amp: 0, elemBonus: 0, predisposition: 0, circleAdvantage: 0, terrainBonus: 0, elemPenalty: 0, element: 'Чакра' };

  let rawRank = String(jutsu.rank || 'C').toUpperCase().trim();
  let rank = rawRank;
  if (rawRank.startsWith('SS')) rank = 'SS';
  else if (rawRank.startsWith('S')) rank = 'S';
  else if (rawRank.startsWith('A')) rank = 'A';
  else if (rawRank.startsWith('B')) rank = 'B';
  else if (rawRank.startsWith('C')) rank = 'C';
  else if (rawRank.startsWith('D')) rank = 'D';
  else if (rawRank.startsWith('E')) rank = 'E';

  const rankNumber = RANK_VALUES[rank] !== undefined ? RANK_VALUES[rank] : (RANK_VALUES[rawRank] || 2.0);
  const jutsuElement = jutsu.element || (jutsu.category && jutsu.category.replace(/ДЗЮЦУ|СТИХИЯ|ТЕХНИКИ/gi, '').trim()) || 'Чакра';

  // amp = eyes + modes
  let amp = character.isEyeActive === false ? 0 : (character.eye?.techniqueAmp || 0) / 100;
  if (character.activeModes) {
    const modesStr = character.activeModes.toLowerCase();
    if (modesStr.includes('покров чакры')) amp += 0.10;
    if (modesStr.includes('плащ') && character.elements && character.elements.some(e => jutsuElement.toLowerCase().includes(e.toLowerCase()))) {
      amp += 0.15;
    }
    if (modesStr.includes('биджу') || modesStr.includes('джинчурики')) amp += 0.20;
    if (modesStr.includes('проклятая печать')) amp += 0.20;
    if (modesStr.includes('мудрец') || modesStr.includes('сеннин')) amp += 0.30;
  }
  if (character.techniqueAmp && typeof character.techniqueAmp === 'number') {
    amp += character.techniqueAmp / 100;
  }

  // elemBonus = predisposition (+0.25) + circle advantage (+0.50)
  let predisposition = 0;
  const elements = Array.isArray(character.elements)
    ? character.elements
    : (typeof character.elements === 'string'
      ? character.elements.split(/[,+\s]+/).filter(Boolean)
      : (character.element ? [character.element] : []));
  if (elements.some(e => jutsuElement.toLowerCase().includes(e.toLowerCase()))) {
    predisposition = 0.25;
  } else if (elements.length && Object.hasOwn(ELEMENT_ADVANTAGES, jutsuElement)) {
    predisposition = -0.15;
  }

  let circleAdvantage = 0;
  let elemPenalty = 0;
  if (opponentElement) {
    if (ELEMENT_ADVANTAGES[jutsuElement] === opponentElement) {
      circleAdvantage = 0.50;
    }
    if (ELEMENT_ADVANTAGES[opponentElement] === jutsuElement) {
      elemPenalty = 0.25;
    }
  }

  const elemBonus = predisposition + circleAdvantage;
  const terrainBonus = getTerrainBonus(terrain, jutsuElement);

  // Power = RankNumber * (1 + amp + elemBonus + terrainBonus - elemPenalty)
  const multiplier = Math.max(0.1, 1 + amp + elemBonus + terrainBonus - elemPenalty);
  const power = Number((rankNumber * multiplier).toFixed(2));

  return {
    power,
    rankNumber,
    rank,
    amp,
    elemBonus,
    predisposition,
    circleAdvantage,
    terrainBonus,
    elemPenalty,
    element: jutsuElement
  };
}

/**
 * Полное разрешение столкновения техник Clash (Раздел 7 правил v0.3.2 и v0.3.3):
 * - Разница >= 1.0 -> Full Break (превосходство, победившая техника пробивает и наносит остаточный урон)
 * - Разница 0.4 - 1.0 -> Partial Break (частичный пробой, ослабленный урон)
 * - Разница < 0.4 -> Mutual Dissipation (взаимное гашение)
 */
function resolveJutsuClash({ p1, j1, c1, p2, j2, c2, terrain, whySoDetails }) {
  const p1Elem = j1.element || c1.elements?.[0] || 'Чакра';
  const p2Elem = j2.element || c2.elements?.[0] || 'Чакра';

  const clash1 = calculateJutsuClashPower(j1, c1, p2Elem, terrain);
  const clash2 = calculateJutsuClashPower(j2, c2, p1Elem, terrain);

  const diff = Number((clash1.power - clash2.power).toFixed(2));
  const absDiff = Math.abs(diff);

  whySoDetails.push(
    `СТОЛКНОВЕНИЕ ТЕХНИК (CLASH): «${j1.name}» [Ранг ${clash1.rank}=${clash1.rankNumber}, amp=+${(clash1.amp*100).toFixed(0)}%, elemBonus=+${(clash1.elemBonus*100).toFixed(0)}% (предрасполож. ${(clash1.predisposition*100).toFixed(0)}% + круг ${(clash1.circleAdvantage*100).toFixed(0)}%), terrain=${clash1.terrainBonus >= 0 ? '+' : ''}${(clash1.terrainBonus*100).toFixed(0)}%, elemPenalty=-${(clash1.elemPenalty*100).toFixed(0)}% -> Сила: ${clash1.power.toFixed(2)}] против «${j2.name}» [Ранг ${clash2.rank}=${clash2.rankNumber}, amp=+${(clash2.amp*100).toFixed(0)}%, elemBonus=+${(clash2.elemBonus*100).toFixed(0)}% (предрасполож. ${(clash2.predisposition*100).toFixed(0)}% + круг ${(clash2.circleAdvantage*100).toFixed(0)}%), terrain=${clash2.terrainBonus >= 0 ? '+' : ''}${(clash2.terrainBonus*100).toFixed(0)}%, elemPenalty=-${(clash2.elemPenalty*100).toFixed(0)}% -> Сила: ${clash2.power.toFixed(2)}]. Разница: ${absDiff.toFixed(2)}.`
  );

  let p1Wound = null;
  let p2Wound = null;
  let narrative = '';
  let outcome = 'MUTUAL_DISSIPATION';

  if (absDiff >= 1.0) {
    outcome = 'FULL_BREAK';
    if (diff > 0) {
      whySoDetails.push(`Формула Clash: Разница сил ≥ 1.0 (${absDiff.toFixed(2)} >= 1.0) — ПОЛНЫЙ ПРОБОЙ (Превосходство, Full Break)! Техника «${j1.name}» шиноби ${p1.name} полностью пробивает вражескую атаку и наносит остаточный сокрушительный урон; техника «${j2.name}» гасится без следа.`);
      p2Wound = `Тяжелый сокрушительный пробой от техники «${j1.name}» (ранг ${j1.rank})`;
      narrative = `«${j1.name}» разрывает встречную технику «${j2.name}». За вспышкой уже не видно второй волны. ${p2.name} принимает её на себя.`;
    } else {
      whySoDetails.push(`Формула Clash: Разница сил ≥ 1.0 (${absDiff.toFixed(2)} >= 1.0) — ПОЛНЫЙ ПРОБОЙ (Превосходство, Full Break)! Техника «${j2.name}» шиноби ${p2.name} полностью пробивает вражескую атаку и наносит остаточный сокрушительный урон; техника «${j1.name}» гасится без следа.`);
      p1Wound = `Тяжелый сокрушительный пробой от техники «${j2.name}» (ранг ${j2.rank})`;
      narrative = `«${j2.name}» пробивает сердцевину техники «${j1.name}». Поток прорывается сквозь разрыв, и ${p1.name} попадает под удар.`;
    }
  } else if (absDiff >= 0.4) {
    outcome = 'PARTIAL_BREAK';
    if (diff > 0) {
      whySoDetails.push(`Формула Clash: Разница сил 0.4–1.0 (${absDiff.toFixed(2)}) — ЧАСТИЧНЫЙ ПРОБОЙ (Partial Break)! Техника «${j1.name}» шиноби ${p1.name} частично пробивает встречную атаку, нанося ослабленный урон (эффект на 1 ранг ниже); техника «${j2.name}» гасится.`);
      p2Wound = `Ощутимый секущий урон от частично прорвавшейся техники «${j1.name}» (частичный пробой, ослабленный прорыв)`;
      narrative = `«${j1.name}» теснит «${j2.name}». Сквозь встречный поток прорывается лишь тонкая кромка. ${p2.name} получает скользящее ранение.`;
    } else {
      whySoDetails.push(`Формула Clash: Разница сил 0.4–1.0 (${absDiff.toFixed(2)}) — ЧАСТИЧНЫЙ ПРОБОЙ (Partial Break)! Техника «${j2.name}» шиноби ${p2.name} частично пробивает встречную атаку, нанося ослабленный урон (эффект на 1 ранг ниже); техника «${j1.name}» гасится.`);
      p1Wound = `Ощутимый секущий урон от частично прорвавшейся техники «${j2.name}» (частичный пробой, ослабленный прорыв)`;
      narrative = `«${j2.name}» рассекает «${j1.name}», но большая часть силы уходит на прорыв. ${p1.name} получает скользящее ранение.`;
    }
  } else {
    outcome = 'MUTUAL_DISSIPATION';
    const leaderText = diff > 0 ? `(незначительный перевес «${j1.name}» ${clash1.power.toFixed(2)} vs ${clash2.power.toFixed(2)})` : (diff < 0 ? `(незначительный перевес «${j2.name}» ${clash2.power.toFixed(2)} vs ${clash1.power.toFixed(2)})` : '(абсолютное равенство сил)');
    whySoDetails.push(`Формула Clash: Разница сил < 0.4 (${absDiff.toFixed(2)} < 0.4) — ВЗАИМНОЕ ГАШЕНИЕ (Mutual Dissipation) ${leaderText}! Обе техники аннигилируют при прямом контакте; прямого урона нет, детонация осыпает обоих бойцов каменной крошкой.`);
    p1Wound = 'Ссадины от встречной волны взаимного гашения техник';
    p2Wound = 'Ссадины от встречной волны взаимного гашения техник';
    narrative = `Две техники на миг замирают в точке столкновения. Вспышка. Ударная волна бросает в лица бойцов каменную крошку. За ней уже ничего нет — обе атаки погасли.`;
  }

  return {
    outcome,
    diff,
    absDiff,
    clash1,
    clash2,
    p1Wound,
    p2Wound,
    narrative
  };
}

/**
 * Обработка поддержки додзюцу и режимов в начале раунда
 */
function processRoundStartUpkeep(player, character, parsedAction, whySoDetails) {
  const initChakra = Number(character.chakra ?? character.maxChakra ?? 100000);
  let totalUpkeep = 0;
  let eyeUpkeepPaid = 0;
  let modeUpkeepPaid = 0;
  const deactivatedModes = [];
  let eyeDeactivated = false;

  // 1. Поддержка Додзюцу (Глаз)
  const eye = character.eye;
  if (eye && character.isEyeActive !== false && eye.id !== 'none') {
    let eyeCost = 0;
    if (typeof eye.upkeepNumber === 'number') eyeCost = eye.upkeepNumber;
    else if (typeof eye.upkeep === 'string') {
      const num = parseInt(eye.upkeep.replace(/\D/g, ''), 10);
      eyeCost = isNaN(num) ? 0 : num;
    } else if (typeof eye.upkeep === 'number') {
      eyeCost = eye.upkeep;
    }

    if (eyeCost > 0) {
      if ((initChakra - totalUpkeep) >= eyeCost) {
        totalUpkeep += eyeCost;
        eyeUpkeepPaid = eyeCost;
        whySoDetails.push(`Поддержка додзюцу в начале раунда: ${eye.name} (−${eyeCost.toLocaleString('ru-RU')} чакры).`);
      } else {
        eyeDeactivated = true;
        character.isEyeActive = false;
        character.predvidenie = 0;
        whySoDetails.push(`Чакры (${initChakra}) недостаточно для поддержки глаз ${eye.name} (требуется ${eyeCost}): додзюцу принудительно отключено!`);
      }
    }
  }

  // 2. Поддержка ранее активных режимов
  const activeModesList = Array.isArray(character.activeModesList) ? character.activeModesList : [];
  const existingModeNames = typeof character.activeModes === 'string' ? character.activeModes : '';

  const MODE_DEFS = [
    { name: 'Покров чакры', id: 214, upkeep: 8000, speedBonus: 20 },
    { name: 'Режим мудреца', id: 215, upkeep: character.hasSenjutsu ? 10000 : 15000, speedBonus: 35 },
    { name: 'Райтон но Ёрой', id: 216, upkeep: 6000, speedBonus: 40 },
    { name: 'Хатимон Тонко', id: 217, upkeep: 10000, speedBonus: 40 },
    { name: 'Стихийный плащ', id: 223, upkeep: 4000, speedBonus: 0 },
    { name: 'Проклятая печать', id: 224, upkeep: 4000, speedBonus: 25 },
    { name: 'Сусаноо', id: 994, upkeep: 8000, speedBonus: 0 },
    { name: 'Покров Биджу', id: 998, upkeep: 10000, speedBonus: character.tails <= 2 ? 20 : character.tails <= 4 ? 40 : character.tails <= 7 ? 65 : 90 }
  ];

  const retainedModes = [];

  MODE_DEFS.forEach(mDef => {
    const wasActive = activeModesList.includes(mDef.id) || existingModeNames.includes(mDef.name);
    if (wasActive) {
      if ((initChakra - totalUpkeep) >= mDef.upkeep) {
        totalUpkeep += mDef.upkeep;
        modeUpkeepPaid += mDef.upkeep;
        retainedModes.push(mDef);
        whySoDetails.push(`Поддержка активного режима: «${mDef.name}» (−${mDef.upkeep.toLocaleString('ru-RU')} чакры).`);
      } else {
        deactivatedModes.push(mDef.name);
        whySoDetails.push(`Режим «${mDef.name}» истощается и спадает: недостаточно чакры для поддержки (${mDef.upkeep}/раунд)!`);
      }
    }
  });

  const reserveAfterUpkeep = Math.max(0, initChakra - totalUpkeep);

  return {
    initChakra,
    totalUpkeep,
    eyeUpkeepPaid,
    modeUpkeepPaid,
    reserveAfterUpkeep,
    eyeDeactivated,
    deactivatedModes,
    retainedModes
  };
}

/**
 * Классификация типа техники по канону книги
 */
function classifyJutsu(jutsu) {
  if (!jutsu) return 'UNKNOWN';
  const id = jutsu.id;
  const name = (jutsu.name || '').toLowerCase();
  const cat = (jutsu.category || '').toLowerCase();
  const tags = (jutsu.tags || []).join(' ').toLowerCase();
  const range = jutsu.range || '';

  // 1. Режимы и покровы ([Я], [Режим])
  if ((id >= 214 && id <= 224) || id === 74 || id === 994 || id === 998 ||
      tags.includes('[режим]') || tags.includes('усиление тела') || cat.includes('режимы') || name.includes('покров')) {
    return 'MODE';
  }
  // 2. Реактивная мобильность ([М])
  if (id === 1 || id === 7 || (id === 9 && !name.includes('бросок')) || (id >= 239 && id <= 245) ||
      id === 911 || id === 912 || tags.includes('[м]') || tags.includes('мобильность (уклонение)')) {
    return 'REACTIVE_MOBILITY';
  }
  // 3. Реактивные контратаки ([Р])
  if (id === 991 || id === 281 || (id >= 225 && id <= 238) || id === 251 || id === 996 || id === 997 ||
      tags.includes('[р]') || tags.includes('контратака') || name.includes('контрудар') || name.includes('редирект')) {
    return 'REACTIVE_COUNTER';
  }
  // 4. Защитные техники (стены, щиты, барьеры)
  if (id === 69 || id === 84 || id === 90 || id === 53 || id === 114 || id === 213 || id === 906 || id === 907 ||
      name.includes('стена') || name.includes('щит') || name.includes('барьер') || name.includes('купол') || name.includes('кайтен')) {
    return 'DEFENSE';
  }
  // 5. Тактическая подготовка / метки / клоны / туман
  if (id === 249 || id === 250 || id === 2 || id === 5 || id === 8 || id === 10 || id === 87 || id === 117 || id === 204 || id === 206 || id === 209 ||
      name.includes('клон') || name.includes('туман') || name.includes('печать') || name.includes('двойник')) {
    return 'SETUP';
  }
  // 6. Контактные удары ближнего боя ([К])
  if (id === 94 || id === 95 || id === 96 || id === 97 || id === 57 || id === 58 || id === 59 ||
      id === 11 || id === 12 || id === 14 || id === 22 || id === 33 || id === 202 || id === 205 || id === 210 || id === 212 ||
      id === 901 || id === 902 || id === 904 || id === 905 ||
      range.includes('[К]') || name.includes('расенган') || name.includes('чидори') || name.includes('райкири') || name.includes('кулак')) {
    return 'MELEE_ATTACK';
  }
  // 7. Глазные и пространственные абсолюты ([О])
  if (id === 992 || id === 993 || id === 995) {
    return 'SPECIAL_OCULAR';
  }
  // 8. Дальнобойные снаряды ([С], [Д], [О])
  if (range.includes('[С]') || range.includes('[Д]') || range.includes('[О]') ||
      id === 6 || id === 35 || id === 48 || id === 60 || id === 83 || id === 201 || id === 203 || id === 903 || id === 920) {
    return 'RANGED_ATTACK';
  }

  return 'ATTACK';
}

/**
 * Словарь ключевых корней для точного распознавания техник
 */
const COMMON_ROOTS = [
  { roots: ['каварими', 'подмен', 'замен'], id: 1 },
  { roots: ['бунсин', 'двойник', 'иллюзорн.*клон'], id: 2 },
  { roots: ['хэнгэ', 'превращен'], id: 3 },
  { roots: ['кай', 'рассеиван'], id: 4 },
  { roots: ['взрывн.*печат', 'кибаку'], id: 5 },
  { roots: ['сюнсин', 'телесн.*мерцан'], id: 7 },
  { roots: ['хирайсин', 'летящ.*бог.*гром'], id: 9 },
  { roots: ['кирикакурэ', 'туман'], id: 10 },
  { roots: ['коноха.*сэмпу', 'вихр.*лист'], id: 11 },
  { roots: ['омотэ.*рэнгэ', 'первичн.*лотос', 'лотос'], id: 12 },
  { roots: ['каге.*бунсин', 'теневое.*клонирован', 'теневы.*клон'], id: 8 },
  { roots: ['сюрикен.*каг', 'тенев.*сюрикен'], id: 6 },
  { roots: ['сюрикен', 'кунай', 'сенбон'], id: 920 },

  // Огонь
  { roots: ['гокакю', 'огненн.*шар', 'шар.*огн'], id: 35 },
  { roots: ['хосэнк', 'цвет.*феникс'], id: 36 },
  { roots: ['рюка', 'дракон.*плам', 'огненн.*дракон'], id: 37 },
  { roots: ['хайсэкисё', 'пепельн.*облак'], id: 38 },
  { roots: ['гока.*массицу', 'огненн.*волн'], id: 39 },
  { roots: ['огненн.*клинок'], id: 40 },
  { roots: ['огненн.*лавин'], id: 41 },
  { roots: ['огненн.*купол'], id: 43 },
  { roots: ['феникс.*бессмерти'], id: 45 },

  // Ветер
  { roots: ['дайтоппа', 'порыв.*ветр'], id: 47 },
  { roots: ['ренкудан', 'воздушн.*снаряд'], id: 48 },
  { roots: ['синкугёку', 'вакуумн.*сфер'], id: 49 },
  { roots: ['расен.*сюрикен', 'расенсюрикен'], id: 50 },
  { roots: ['серп.*ветр', 'кадзэ.*кама'], id: 51 },
  { roots: ['рассекающ.*поток'], id: 52 },
  { roots: ['щит.*вихр'], id: 53 },
  { roots: ['режущ.*вихр'], id: 56 },

  // Молния
  { roots: ['чидори', 'тидори'], id: 57 },
  { roots: ['райкири', 'ракири'], id: 58 },
  { roots: ['чидори.*нагаси', 'нагаси', 'поток.*молни'], id: 59 },
  { roots: ['гиан', 'ложная.*тьма', 'молниев.*копь'], id: 60 },
  { roots: ['кирин'], id: 61 },
  { roots: ['дзибаси', 'искров.*пол'], id: 62 },
  { roots: ['цепн.*молни'], id: 63 },
  { roots: ['молниев.*шаг'], id: 65 },
  { roots: ['клетк.*молни'], id: 67 },
  { roots: ['молниев.*прорыв'], id: 68 },
  { roots: ['райтон.*но.*ёрой', 'доспех.*молни', 'райтон.*ёрой'], id: 216 },
  { roots: ['покров.*чакр'], id: 214 },

  // Земля
  { roots: ['дорю.*хэк', 'грязев.*стен', 'землян.*стен', 'каменн.*стен'], id: 69 },
  { roots: ['ёми.*нума', 'топь.*ёми'], id: 70 },
  { roots: ['дорю.*тайга', 'поток.*земл'], id: 71 },
  { roots: ['доро.*домо', 'глинян.*тюрьм'], id: 72 },
  { roots: ['дзюкай.*коутан', 'лес.*землян.*колонн'], id: 73 },
  { roots: ['землян.*панцир'], id: 74 },
  { roots: ['обвал'], id: 75 },
  { roots: ['каменн.*кулак'], id: 76 },
  { roots: ['землян.*копь'], id: 79 },
  { roots: ['землян.*пик'], id: 80 },

  // Вода
  { roots: ['суйрюдан', 'водян.*дракон'], id: 83 },
  { roots: ['суйдзинхэк', 'водян.*стен', 'стена.*вод'], id: 84 },
  { roots: ['бакусуй.*сёха', 'взрывн.*волн.*вод'], id: 85 },
  { roots: ['суйгадан', 'водян.*клык'], id: 86 },
  { roots: ['мидзу.*бунсин', 'водян.*клон'], id: 87 },
  { roots: ['суйсёха', 'водян.*пул'], id: 88 },
  { roots: ['водян.*щит'], id: 90 },

  // Расенган
  { roots: ['расенган'], id: 94 },
  { roots: ['одама.*расенган', 'большой.*расенган'], id: 95 },
  { roots: ['двойн.*расенган'], id: 96 },
  { roots: ['расенган.*таран'], id: 97 },

  // Хьюга (используем непересекающиеся ID 901–907, чтобы не конфликтовать с Особыми атаками #201–#210)
  { roots: ['дзюкэн', 'мягк.*кулак', 'мягк.*ладон'], id: 901 },
  { roots: ['дзюхо.*сосикен', 'львин.*кулак'], id: 902 },
  { roots: ['хакк?е.*кусё', 'воздушн.*ладон', 'удар.*воздух'], id: 903 },
  { roots: ['64.*ладон', '64.*удар', 'рокудзюён'], id: 904 },
  { roots: ['128.*ладон', '128.*удар', 'хякунидзюхати'], id: 905 },
  { roots: ['кайтен', 'небесн.*вихр', 'вращающ.*купол'], id: 906 },
  { roots: ['заттай.*хаккэ', 'абсолютн.*сфер'], id: 907 },

  // Сюнрай (клановые техники с непересекающимися ID 911–912)
  { roots: ['мгновенн.*шаг.*сюнрай'], id: 911 },
  { roots: ['прорыв.*звуков.*барьер'], id: 912 },

  // Додзюцу
  { roots: ['камуи', 'kamui'], id: 991 },
  { roots: ['аматерасу', 'черн.*плам', 'amaterasu'], id: 992 },
  { roots: ['цукуёми', 'цукуеми', 'tsukuyomi'], id: 993 },
  { roots: ['сусаноо', 'susanoo'], id: 994 },
  { roots: ['синра', 'шинра', 'shinra'], id: 995 },
  { roots: ['прета', 'поглощен.*чакр'], id: 996 }
];

const SYNTHETIC_JUTSU_MAP = {
  901: { id: 901, name: 'Дзюкен: Мягкая ладонь', rank: 'C', cost: 3000, category: 'ХЬЮГА', range: '[К] Контакт (до 3м)', element: 'Чакра' },
  902: { id: 902, name: 'Дзюхо Сосикен (Кулаки львов)', rank: 'A', cost: 20000, category: 'ХЬЮГА', range: '[К] Контакт (до 3м)', element: 'Чакра' },
  903: { id: 903, name: 'Хаккэ Кусё (Воздушная ладонь)', rank: 'B', cost: 9000, category: 'ХЬЮГА', range: '[С] Средняя (до 25м)', element: 'Ветер', projectileSpeed: 60 },
  904: { id: 904, name: 'Хаккэ Рокудзюён Сё (64 удара небес)', rank: 'A', cost: 25000, category: 'ХЬЮГА', range: '[К] Контакт (до 3м)', element: 'Чакра' },
  905: { id: 905, name: 'Хаккэ Хякунидзюхати Сё (128 ударов небес)', rank: 'S', cost: 40000, category: 'ХЬЮГА', range: '[К] Контакт (до 3м)', element: 'Чакра' },
  906: { id: 906, name: 'Хаккэ Сё Кайтен (Небесный вихрь)', rank: 'B', cost: 12000, category: 'ХЬЮГА', range: '[Я] Вокруг себя', element: 'Чакра' },
  907: { id: 907, name: 'Заттай Хаккэ (Абсолютная сфера)', rank: 'S', cost: 35000, category: 'ХЬЮГА', range: '[Я] Вокруг себя', element: 'Чакра' },
  911: { id: 911, name: 'Мгновенный шаг (Сюнрай)', rank: 'C', cost: 3000, category: 'КЛАН', range: '[М] [Я]', element: 'Тело', isReactive: true, isMobility: true },
  912: { id: 912, name: 'Прорыв звукового барьера', rank: 'A', cost: 18000, category: 'КЛАН', range: '[М] [Я]', element: 'Тело', isReactive: true, isMobility: true },
  920: { id: 920, name: 'Бросок кунаев / сюрикенов', rank: 'D', cost: 1000, category: 'ОРУЖИЕ', range: '[С] Средняя (до 25м)', element: 'Оружие', projectileSpeed: 40 },
  991: { id: 991, name: 'Камуи', rank: 'A', cost: 40000, category: 'ДОДЗЮЦУ', range: '[Я] [Р]', element: 'Пространство' },
  992: { id: 992, name: 'Аматерасу', rank: 'S', cost: 60000, category: 'ДОДЗЮЦУ', range: '[О]', element: 'Огонь', projectileSpeed: 30 },
  993: { id: 993, name: 'Цукуёми', rank: 'S', cost: 80000, category: 'ГЕНДЗЮЦУ', range: '[О]', element: 'Иллюзия' },
  994: { id: 994, name: 'Сусаноо', rank: 'A', cost: 25000, category: 'ДОДЗЮЦУ', range: '[Я]', element: 'Чакра' },
  995: { id: 995, name: 'Синра Тэнсэй', rank: 'S', cost: 60000, category: 'РИННЕГАН', range: '[Я]', element: 'Гравитация' },
  996: { id: 996, name: 'Путь Преты', rank: 'A', cost: 15000, category: 'РИННЕГАН', range: '[Р]', element: 'Поглощение' }
};

/**
 * Полный многоуровневый парсер действий раунда
 */
function parseFullAction(text, character = {}) {
  const clean = (text || '').trim();
  const lower = clean.toLowerCase();

  const foundJutsu = [];

  // 1. Поиск по явным номерам #ID или №ID или техника ID или (ID)
  const idRegex = /(?:#|№|техник[аеуоы]\s*№?|дзюцу\s*№?|скилл\s*№?|номер\s*|id\s*|\()(\d{1,3})(?:\)|\b)/gi;
  let m;
  while ((m = idRegex.exec(clean)) !== null) {
    const id = parseInt(m[1], 10);
    const j = ALL_JUTSU.find(x => x.id === id);
    if (j && !foundJutsu.some(x => x.id === j.id)) foundJutsu.push(j);
  }

  // 2. Число в самом начале строки (напр. "94. Расенган")
  const leadingMatch = !/^[1-3][.)]\s/.test(clean) && clean.match(/^(\d{1,3})\b(?!\s*(?:м\b|метр|сек|мин|раунд|ход|хп|hp|ед|чакр|дм|см|км|%))/i);
  if (leadingMatch) {
    const id = parseInt(leadingMatch[1], 10);
    const j = ALL_JUTSU.find(x => x.id === id);
    if (j && !foundJutsu.some(x => x.id === j.id)) foundJutsu.push(j);
  }

  for (const [pattern, id] of [[/х[её]роган|военн\S* пилюл/i, 249], [/бьякуго/i, 250]]) {
    const item = ALL_JUTSU.find(j => j.id === id);
    if (item && pattern.test(lower) && !foundJutsu.some(j => j.id === id)) foundJutsu.push(item);
  }

  // 3. Поиск по корням названий техник
  for (const alias of COMMON_ROOTS) {
    for (const root of alias.roots) {
      const reg = new RegExp(root, 'i');
      if (reg.test(lower)) {
        if (SYNTHETIC_JUTSU_MAP[alias.id]) {
          if (!foundJutsu.some(x => x.id === alias.id)) {
            foundJutsu.push({ ...SYNTHETIC_JUTSU_MAP[alias.id] });
          }
        } else {
          const j = ALL_JUTSU.find(x => x.id === alias.id);
          if (j && !foundJutsu.some(x => x.id === j.id)) foundJutsu.push(j);
        }
        break;
      }
    }
  }

  // Распределение техник по тактическим категориям
  const modes = [];
  const reactiveMobility = [];
  const reactiveCounter = [];
  const defenses = [];
  const setups = [];
  const meleeAttacks = [];
  const rangedAttacks = [];
  let detectedElement = null;

  foundJutsu.forEach(j => {
    const type = classifyJutsu(j);
    if (type === 'MODE') modes.push(j);
    else if (type === 'REACTIVE_MOBILITY') reactiveMobility.push(j);
    else if (type === 'REACTIVE_COUNTER') reactiveCounter.push(j);
    else if (type === 'DEFENSE') defenses.push(j);
    else if (type === 'SETUP') setups.push(j);
    else if (type === 'MELEE_ATTACK') meleeAttacks.push(j);
    else if (type === 'RANGED_ATTACK') rangedAttacks.push(j);
    else if (type === 'SPECIAL_OCULAR') {
      if (j.id === 995) defenses.push(j);
      else rangedAttacks.push(j);
    } else {
      meleeAttacks.push(j);
    }

    const jCat = (j.category || '').toLowerCase();
    const jName = (j.name || '').toLowerCase();
    if (jCat.includes('огонь') || jName.includes('катон')) detectedElement = 'Огонь';
    else if (jCat.includes('вода') || jName.includes('суйтон')) detectedElement = 'Вода';
    else if (jCat.includes('молния') || jName.includes('райтон')) detectedElement = 'Молния';
    else if (jCat.includes('ветер') || jName.includes('фуутон')) detectedElement = 'Ветер';
    else if (jCat.includes('земля') || jName.includes('дотон')) detectedElement = 'Земля';
  });

  // Флаги экипировки и пространственных условий
  const hasHiraishinMark = lower.includes('под ноги') || lower.includes('метк') || lower.includes('кунай с формул') || lower.includes('разбрасыва') || lower.includes('трезуб');
  const hasWeapon = lower.includes('катан') || lower.includes('меч') || lower.includes('клинок') || lower.includes('оружие в рук') || lower.includes('достаю');
  const isSprint = lower.includes('бегу') || lower.includes('рывок') || lower.includes('спринт') || lower.includes('сокраща') || lower.includes('навстречу') || lower.includes('вперед');
  const movementText = lower.replace(
    /(?<!\p{L})не\s+(?:отступаю|отхожу|отбегаю|отпрыгиваю|отпрыгну|отступить|отойти|делаю\s+отскок|(?:разрываю|увеличиваю)\s+дистанцию|иду\s+назад)(?!\p{L})(?:\s+назад)?/gu, ' '
  );
  const isRetreat = /(?<!\p{L})(?:отступаю|отхожу|отбегаю|отступить|отойти|назад)(?!\p{L})|(?:разрываю|увеличиваю|разрыв)\s+дистанц|отскок|отпрыг/u.test(movementText);

  // Если игрок явно написал об уклонении или подмене текстом
  if ((lower.includes('каварими') || lower.includes('подмена') || lower.includes('замена')) && !reactiveMobility.some(x => x.id === 1)) {
    const kawarimi = ALL_JUTSU.find(x => x.id === 1);
    if (kawarimi) {
      reactiveMobility.push(kawarimi);
      foundJutsu.push(kawarimi);
    }
  }

  // Если поставил метку Хирайсина, техника #9 становится доступна как реактивная мобильность
  if (hasHiraishinMark && !reactiveMobility.some(x => x.id === 9)) {
    const hiraishin = ALL_JUTSU.find(x => x.id === 9);
    if (hiraishin) {
      reactiveMobility.push(hiraishin);
      if (!foundJutsu.some(x => x.id === 9)) foundJutsu.push(hiraishin);
    }
  }

  // Если у игрока не найдено явных техник, но описан удар/выпад/атака оружием или кулаком
  const isGenericMelee = lower.includes('удар') || lower.includes('атак') || lower.includes('выпад') || lower.includes('клин') || lower.includes('катан') || lower.includes('кулак') || lower.includes('сери');
  if (meleeAttacks.length === 0 && rangedAttacks.length === 0 && isGenericMelee) {
    const genericMeleeJutsu = { id: 999, name: 'Ближний выпад / Тайдзюцу', rank: 'C', cost: 2000, category: 'ТАЙДЗЮЦУ', range: '[К]', element: 'Физический' };
    meleeAttacks.push(genericMeleeJutsu);
    foundJutsu.push(genericMeleeJutsu);
  }

  return {
    rawText: clean,
    foundJutsu,
    modes,
    reactiveMobility,
    reactiveCounter,
    defenses,
    setups,
    meleeAttacks,
    rangedAttacks,
    primaryMelee: meleeAttacks[0] || null,
    primaryRanged: rangedAttacks[0] || null,
    primaryDefense: defenses[0] || null,
    hasHiraishinMark,
    hasWeapon,
    isSprint,
    isRetreat,
    detectedElement: detectedElement || (character.elements ? character.elements[0] : null)
  };
}

/**
 * Расчет скорости полета снаряда по Разделу 7 правил v0.3.3:
 * - Молния: 80 м/с
 * - Ветер: 60 м/с
 * - Огонь: 35 м/с
 * - Вода: 25 м/с
 * - Земля: 15 м/с
 * - Метательное оружие (кунаи / сюрикены / клинки): 40 м/с
 * - Фокусное возгорание Аматерасу / техники глаз: 30 м/с
 * - [К] контакт: мгновенно (0 м/с)
 */
function getJutsuProjectileSpeed(jutsu, element) {
  if (!jutsu) return 35;
  if (jutsu.projectileSpeed) return jutsu.projectileSpeed;
  const name = (jutsu.name || '').toLowerCase();
  const cat = (jutsu.category || '').toLowerCase();
  const range = String(jutsu.range || jutsu.range_v033 || '').toLowerCase();
  const elem = String(element || jutsu.element || '');

  // 1. Контактный ближний бой [К] (мгновенно при сближении)
  if (range.includes('[к]') || jutsu.rangeTag === 'К' || cat.includes('тайдзюцу') || name.includes('расенган')) {
    return PROJECTILE_SPEEDS.CONTACT;
  }

  // 2. Фокусное возгорание Аматерасу / техники додзюцу / глаз — 30 м/с
  if (name.includes('аматерасу') || name.includes('amaterasu') || jutsu.id === 992 || cat.includes('додзюцу') || cat.includes('глаз') || elem.includes('Додзюцу')) {
    return PROJECTILE_SPEEDS.AMATERASU || PROJECTILE_SPEEDS.DOJUTSU;
  }

  // 3. Молния (Райтон) — 80 м/с
  if (elem.includes('Молния') || name.includes('райтон') || name.includes('молни') || cat.includes('молни') || name.includes('тидори') || name.includes('чидори') || name.includes('lightning')) {
    return PROJECTILE_SPEEDS.LIGHTNING;
  }

  // 4. Ветер (Фуутон) — 60 м/с
  if (elem.includes('Ветер') || name.includes('фуутон') || name.includes('ветер') || cat.includes('ветер') || name.includes('кадзэ') || name.includes('wind')) {
    return PROJECTILE_SPEEDS.WIND;
  }

  // 5. Метательное оружие (кунаи / сюрикены / клинки / броски) — 40 м/с
  if (elem.includes('Оружие') || cat.includes('оружи') || name.includes('сюрикен') || name.includes('кунай') || name.includes('клинок') || name.includes('бросок') || name.includes('метательн') || name.includes('weapon') || name.includes('shuriken') || name.includes('kunai') || jutsu.id === 22 || jutsu.id === 32) {
    return PROJECTILE_SPEEDS.WEAPON;
  }

  // 6. Огонь (Катон) — 35 м/с
  if (elem.includes('Огонь') || name.includes('катон') || name.includes('огонь') || name.includes('плам') || cat.includes('огонь') || name.includes('гокакю') || name.includes('fire')) {
    return PROJECTILE_SPEEDS.FIRE;
  }

  // 7. Вода (Суйтон) — 25 м/с
  if (elem.includes('Вода') || name.includes('суйтон') || name.includes('вод') || cat.includes('вод') || name.includes('суйгадан') || name.includes('water')) {
    return PROJECTILE_SPEEDS.WATER;
  }

  // 8. Земля (Дотон) — 15 м/с
  if (elem.includes('Земля') || name.includes('дотон') || name.includes('земл') || cat.includes('земл') || name.includes('earth')) {
    return PROJECTILE_SPEEDS.EARTH;
  }

  return 35;
}

/**
 * Расчет органической стоимости чакры с учетом скидок стихии (-20%), клана Узумаки (-30%),
 * активного стихийного плаща (#223, -10%) и ландшафтных модификаторов (Раздел 5 правил)
 */
function calculateJutsuCost(jutsu, character = {}, terrain = null) {
  if (!jutsu) return 5000;
  if ([249, 250, 999].includes(jutsu.id)) return 0; // восстановление, обычная рукопашная
  let rawCost = 5000;
  if (typeof jutsu.cost === 'number') {
    rawCost = jutsu.cost;
  } else if (typeof jutsu.cost === 'string') {
    const parts = jutsu.cost.split(/[+,]/);
    const firstPart = parts[0] || jutsu.cost;
    const num = parseInt(firstPart.replace(/\D/g, ''), 10);
    rawCost = isNaN(num) ? 5000 : num;
  }

  let multiplier = 1.0;
  const elem = (jutsu.element || jutsu.category || '').toLowerCase();
  const jName = (jutsu.name || '').toLowerCase();

  // 1. Стихийная предрасположенность (-20%)
  if (character.elements && character.elements.some(e => elem.includes(e.toLowerCase()) || jName.includes(e.toLowerCase()))) {
    multiplier -= 0.20;
  } else if (['огонь', 'вода', 'молния', 'земля', 'ветер'].includes(elem)) {
    multiplier += 0.25;
  }

  // 2. Клан Удзумаки / Узумаки (-30% на печати / фуиндзюцу)
  const clanLower = (character.clan || '').toLowerCase();
  if ((clanLower.includes('узумаки') || clanLower.includes('удзумаки')) &&
      (elem.includes('печат') || elem.includes('фуин') || jName.includes('печат') || jName.includes('фуин'))) {
    multiplier -= 0.30;
  }

  // 3. Стихийный плащ (#223): -10% расхода для выбранной стихии
  if (character.activeModes && character.activeModes.includes('Плащ') && character.elements && character.elements.some(e => elem.includes(e.toLowerCase()))) {
    multiplier -= 0.10;
  }

  // 4. Ландшафтные модификаторы расхода чакры (Раздел 5)
  if (terrain) {
    multiplier += getTerrainCostModifier(terrain, elem);
  }

  return Math.max(500, Math.round(rawCost * Math.max(0.3, multiplier)));
}

/**
 * Сбор всех доступных техник бойца (30 из арсенала + клановые + глазные + заявка)
 * с классификацией на реактивную мобильность [М], контратаки [Р] и снятие гендзюцу [Г].
 */
function getFighterTacticalCapabilities(player, character, parsedAction) {
  const c = character || player?.character || {};
  const selectedIds = Array.isArray(player?.selectedJutsuIds) ? player.selectedJutsuIds : [];
  
  const allAvailable = [];
  const addedIds = new Set();

  const addJutsu = (j) => {
    if (!j || !j.id) return;
    if (!addedIds.has(j.id)) {
      addedIds.add(j.id);
      allAvailable.push(j);
    }
  };

  // 1. Из 30 выбранных техник арсенала
  selectedIds.forEach(id => {
    const numId = Number(id);
    const found = ALL_JUTSU.find(x => x.id === numId);
    if (found) addJutsu(found);
  });

  // 2. Бесплатные клановые дзюцу
  if (Array.isArray(c.autoJutsu)) {
    c.autoJutsu.forEach(j => addJutsu(j));
  }

  // 3. Глазные и клановые уникальные способности
  const eye = c.isEyeActive === false ? {} : (c.eye || {});
  const eyeName = (eye.name || '').toLowerCase();
  const eyeId = (eye.id || '').toLowerCase();
  const clan = (c.clan || '').toLowerCase();

  // Мангёкё / ВМШ: Камуи [Р]
  if (eyeId.includes('mangekyo') || eyeName.includes('мангёкё') || eyeName.includes('мангекё') || eyeName.includes('вмш')) {
    addJutsu({ id: 991, name: 'Камуи', rank: 'A', cost: 40000, category: 'ДОДЗЮЦУ', range: '[Я] [Р]', element: 'Пространство', isReactive: true, isCounter: true });
  }

  // Пробужденный Риннеган: Аменотедзикара [Р] [М]
  if (eyeId.includes('rinnegan_awakened') || (eyeName.includes('риннеган') && eyeName.includes('пробужд'))) {
    addJutsu({ id: 997, name: 'Аменотедзикара', rank: 'S', cost: 45000, category: 'РИННЕГАН', range: '[Р] [М] [О]', element: 'Пространство', isReactive: true, isMobility: true, isCounter: true });
  }

  // Риннеган: Путь Преты [Р]
  if (eyeId.includes('rinnegan') || eyeName.includes('риннеган')) {
    addJutsu({ id: 996, name: 'Путь Преты', rank: 'A', cost: 15000, category: 'РИННЕГАН', range: '[Р]', element: 'Поглощение', isReactive: true, isCounter: true });
  }

  // Икадзутиган / Тэнрай: Обратный разряд [Р]
  if (eyeId.includes('ikadzutigan') || eyeName.includes('икадзутиган') || clan.includes('тэнрай') || clan.includes('тенрай')) {
    addJutsu({ id: 281, name: 'Обратный разряд (Гяку Дэнрю)', rank: 'A', cost: 25000, category: 'КЛАН', range: '[Р] [К]', element: 'Молния', isReactive: true, isCounter: true });
  }

  // Сюнрай: Мгновенный шаг [М], Прорыв звукового барьера [М] (используем непересекающиеся ID 911–912)
  if (clan.includes('сюнрай')) {
    addJutsu({ id: 911, name: 'Мгновенный шаг (Сюнрай)', rank: 'C', cost: 3000, category: 'КЛАН', range: '[М] [Я]', element: 'Тело', isReactive: true, isMobility: true });
    addJutsu({ id: 912, name: 'Прорыв звукового барьера', rank: 'A', cost: 18000, category: 'КЛАН', range: '[М] [Я]', element: 'Тело', isReactive: true, isMobility: true });
  }

  // Хьюга / Бьякуган: Кайтен (ID 906, чтобы не конфликтовать с #206)
  if (eyeId.includes('byakugan') || eyeName.includes('бьякуган') || clan.includes('хьюга')) {
    addJutsu({ id: 906, name: 'Хаккэ Сё Кайтен (Небесный вихрь)', rank: 'B', cost: 12000, category: 'ХЬЮГА', range: '[Я]', element: 'Чакра' });
  }

  // 4. Что введено в раунде
  if (parsedAction && Array.isArray(parsedAction.foundJutsu)) {
    parsedAction.foundJutsu.forEach(j => addJutsu(j));
  }

  const reactiveMobility = [];
  const reactiveCounter = [];
  const genjutsuCounter = [];

  allAvailable.forEach(j => {
    const id = j.id;
    const cat = (j.category || '').toUpperCase();
    const tags = Array.isArray(j.tags) ? j.tags.join(' ') : (j.tags || '');
    const tags33 = Array.isArray(j.tags_v033) ? j.tags_v033.join(' ') : (j.tags_v033 || '');
    const allTags = (tags + ' ' + tags33).toUpperCase();
    const desc = ((j.desc || '') + ' ' + (j.desc_v033 || '')).toUpperCase();

    const isMob = id === 1 || id === 7 || id === 9 || id === 997 || id === 911 || id === 912 || (id >= 239 && id <= 245) ||
      cat.includes('МОБИЛЬНОСТЬ') || allTags.includes('[М]') || desc.includes('[М]') || j.isMobility;

    const isCtr = id === 991 || id === 281 || id === 996 || id === 997 || id === 251 || (id >= 225 && id <= 238) ||
      cat.includes('КОНТРАТАК') || allTags.includes('[Р]') || desc.includes('[Р]') || j.isCounter;

    const isGen = id === 4 || id === 230 || id === 236 || allTags.includes('[Г]') || desc.includes('[Г]');

    if (isMob) reactiveMobility.push(j);
    if (isCtr) reactiveCounter.push(j);
    if (isGen) genjutsuCounter.push(j);
  });

  const action = parsedAction?.rawText || '';
  const save = /берегу чакру|экономлю чакру|без авто(?:реакций|матических реакций)/i.test(action);
  return {
    allAvailable,
    reactiveMobility: save || /не (?:хочу )?уклоня|без уклон/i.test(action) ? [] : reactiveMobility,
    reactiveCounter: save || /не (?:хочу )?контратак|без контратак/i.test(action) ? [] : reactiveCounter,
    genjutsuCounter: save ? [] : genjutsuCounter
  };
}

/**
 * Тактическая оценка защиты и автоматического срабатывания реактивных техник [Р], [М], [Г]
 * Строго по Разделу 7 правил v0.3.3 / v0.3.2.
 */
function evaluateTacticalDefense({
  defender,
  defenderChar,
  defenderCap,
  effReactSecDef,
  predDef,
  speedDef,
  attacker,
  attackerChar,
  attackerCap,
  effReactSecAtk,
  predAtk,
  speedAtk,
  incomingAttack,
  attackType, // 'MELEE' | 'RANGED' | 'GENJUTSU'
  currentDist,
  deliverySec,
  whySoDetails
}) {
  const result = {
    defended: false,
    counterTriggered: null,
    mobilityTriggered: null,
    genjutsuCounterTriggered: null,
    chakraSpent: 0,
    defenderWound: null,
    attackerWound: null,
    distDelta: 0,
    narrativeNote: ''
  };

  const defName = defender.name;
  const atkName = attacker.name;
  const atkTechName = incomingAttack?.name || 'Атака';
  const atkRank = incomingAttack?.rank || 'B';

  // =========================================================================
  // 1. ГЕНДЗЮЦУ (ИЛЛЮЗИИ)
  // =========================================================================
  if (attackType === 'GENJUTSU') {
    whySoDetails.push(`Воздействие иллюзии: «${atkTechName}» от ${atkName} по ${defName}.`);
    
    // Пробуждённый Бьякуган: пассивно видит сквозь любое гендзюцу без затрат на Кай
    const eyeName = (defenderChar.eye?.name || '').toLowerCase();
    const eyeId = (defenderChar.eye?.id || '').toLowerCase();
    if ((eyeName.includes('пробужд') && eyeName.includes('бьякуган')) || eyeId.includes('byakugan_awakened')) {
      whySoDetails.push(`Пробуждённый Бьякуган ${defName} («Всеведущий взор») пассивно видит сквозь любое гендзюцу без затрат чакры! Иллюзия «${atkTechName}» рассеяна мгновенно.`);
      result.defended = true;
      result.narrativeNote = `Всеведущий взор Пробуждённого Бьякугана ${defName} мгновенно вскрывает иллюзорную природу техники, полностью игнорируя наваждение!`;
      return result;
    }

    // Пробуждённый Риннеган: невосприимчивость к гендзюцу ниже ранга A
    if ((eyeName.includes('риннеган') && eyeName.includes('пробужд')) || eyeId.includes('rinnegan_awakened')) {
      if (atkRank !== 'A' && atkRank !== 'S') {
        whySoDetails.push(`Пробуждённый Риннеган ${defName} обеспечивает иммунитет к иллюзиям ниже ранга A. Техника «${atkTechName}» не оказывает эффекта.`);
        result.defended = true;
        result.narrativeNote = `Риннеган ${defName} сияет высшей чакрой, рассеивая слабое гендзюцу без малейших усилий.`;
        return result;
      }
    }

    // 1. ПРОВЕРКА ЦУКУЁМИ (S) — КАТЕГОРИЧЕСКИ В ПЕРВУЮ ОЧЕРЕДЬ!
    // Никакой «Кай» (#4) и «Разрыв иллюзии» (#230) не работают против абсолютного оптического гендзюцу!
    const isTsukuyomi = incomingAttack?.id === 993 ||
                        atkTechName.toLowerCase().includes('цукуёми') ||
                        atkTechName.toLowerCase().includes('tsukuyomi');

    if (isTsukuyomi) {
      const eyeId = (defenderChar.eye?.id || '').toLowerCase();
      const eyeNameLower = (defenderChar.eye?.name || '').toLowerCase();
      const hasEmsOrRinnegan = eyeId.includes('ems') || eyeId.includes('rinnegan') ||
                               eyeNameLower.includes('вечный') || eyeNameLower.includes('риннеган');
      const hasByakugan = eyeId.includes('byakugan') || eyeNameLower.includes('бьякуган');
      const hasMs = eyeId.includes('mangekyo') || eyeNameLower.includes('мангёкё');

      if (hasEmsOrRinnegan) {
        whySoDetails.push(`ИММУНИТЕТ К ЦУКУЁМИ (Раздел 7): ${defName} обладает глазом высшего порядка (${defenderChar.eye.name}). 100% абсолютный иммунитет — иллюзорная структура отражается без вреда для рассудка.`);
        result.defended = true;
        result.narrativeNote = `Глаз ${defenderChar.eye.name} холодно отражает багровый морок Цукуёми: техника высшего оптического порядка бессильна перед истинным величием Додзюцу!`;
        return result;
      }

      if (hasByakugan) {
        whySoDetails.push(`ИММУНИТЕТ К ЦУКУЁМИ (Раздел 7): ${defName} использует круговой обзор Бьякугана (360°), не вступая в прямой зрительный контакт с глазами атакующего. Цукуёми не находит взгляда.`);
        result.defended = true;
        result.narrativeNote = `Бьякуган ${defName} контролирует всё поле боя на 360 градусов без прямого зрительного контакта: Цукуёми не находит вектора взгляда и бесследно рассеивается!`;
        return result;
      }

      if (hasMs) {
        whySoDetails.push(`СОПРОТИВЛЕНИЕ ЦУКУЁМИ (Раздел 7): Мангёкё Шаринган ${defName} выдерживает иллюзорное давление ценой жестокого перенапряжения зрительного нерва (истощение на 1 раунд, без потери сознания).`);
        result.defended = false;
        result.defenderWound = 'Тяжелое истощение сознания и глазное давление от Цукуёми (1 раунд)';
        result.narrativeNote = `Мангёкё Шаринган ${defName} мучительно кровоточит, удерживая сознание от полного краха в иллюзорном мире пыток!`;
        return result;
      }

      // Все остальные шиноби без высших глаз:
      whySoDetails.push(`ЦУКУЁМИ (S-ранг, Раздел 7): Абсолютное оптическое гендзюцу. Никакой «Кай» (#4) и «Разрыв иллюзии» (#230) не способны рассеять технику за пикосекунду ментальной пытки! Полный коллапс сознания на 2 раунда.`);
      result.defended = false;
      result.defenderWound = 'Коллапс сознания и ментальный паралич от Цукуёми (выбывает на 2 раунда)';
      result.narrativeNote = `Взгляд погружает ${defName} в багровый мир бесконечных пыток: за пикосекунду реального времени разум шиноби сокрушён, тело падает в глубочайший шок!`;
      return result;
    }

    // Для остальных обычных гендзюцу:
    // #236 Гендзюцу-отражение [Р] [Г] (18 000 чакры)
    const genReflect = defenderCap.genjutsuCounter.find(j => j.id === 236);
    if (genReflect) {
      const cost = calculateJutsuCost(genReflect, defenderChar);
      result.defended = true;
      result.genjutsuCounterTriggered = genReflect;
      result.chakraSpent = cost;
      result.attackerWound = `Дезориентация и шок от собственного отраженного гендзюцу «${atkTechName}»`;
      whySoDetails.push(`АВТОМАТИЧЕСКАЯ РЕАКЦИЯ [Р] [Г]: #236 «Гендзюцу-отражение» (${cost} чакры). ${defName} перехватывает импульс и отправляет иллюзию обратно в ${atkName}!`);
      result.narrativeNote = `Сконцентрировав чакру глаз, ${defName} техникой «Гендзюцу-отражение» разворачивает морок обратно в сознание ${atkName}, повергая атакующего в шок!`;
      return result;
    }

    // #230 Разрыв иллюзии (Гэнкай Хакай) [Р] [Г] (10 000 чакры)
    const genBreak = defenderCap.genjutsuCounter.find(j => j.id === 230);
    if (genBreak) {
      const cost = calculateJutsuCost(genBreak, defenderChar);
      result.defended = true;
      result.genjutsuCounterTriggered = genBreak;
      result.chakraSpent = cost;
      result.attackerWound = `Ушиб от встречного контрудара Разрыва иллюзии`;
      whySoDetails.push(`АВТОМАТИЧЕСКАЯ РЕАКЦИЯ [Р] [Г]: #230 «Разрыв иллюзии» (${cost} чакры). ${defName} разрушает чакро-канал иллюзии и наносит встречный физический удар по ${atkName}!`);
      result.narrativeNote = `Резким выбросом внутренней чакры ${defName} применяет «Разрыв иллюзии» (#230), вдребезги разбивая наваждение и проводя жесткий встречный контрудар!`;
      return result;
    }

    // #4 Кай (освобождение) [Г] (2 000 чакры)
    const kai = defenderCap.genjutsuCounter.find(j => j.id === 4);
    if (kai) {
      const cost = calculateJutsuCost(kai, defenderChar);
      result.defended = true;
      result.genjutsuCounterTriggered = kai;
      result.chakraSpent = cost;
      whySoDetails.push(`АВТОМАТИЧЕСКАЯ РЕАКЦИЯ [Г]: #4 «Кай» (${cost} чакры). ${defName} мгновенно складывает печать концентрации и сбивает чужую чакру до потери действия.`);
      result.narrativeNote = `Сложив пальцы в печать концентрации [Г] Кай, ${defName} сбивает ток внутренней чакры, мгновенно рассеивая иллюзорный морок «${atkTechName}».`;
      return result;
    }

    // Если нет способов снятия:
    whySoDetails.push(`${defName} не имеет в арсенале техник снятия [Г] (Кай, #230, #236) — иллюзия срабатывает в полном объеме!`);
    result.defended = false;
    result.defenderWound = `Подавлен техникой «${atkTechName}» (потеря концентрации и реакции)`;
    return result;
  }

  // =========================================================================
  // 2. БЛИЖНИЙ БОЙ (MELEE CONTACT)
  // =========================================================================
  if (attackType === 'MELEE') {
    let meleeTime;
    if (currentDist <= 3) {
      // Правило 7.2.а: В ближнем бою (до 3 м) время подлёта не считается: быстрее реагирует тот, у кого эффективная реакция меньше.
      meleeTime = effReactSecAtk;
      whySoDetails.push(`Ближний бой в упор (${currentDist}м): время удара определяется реакцией атакующего ${atkName} (~${(meleeTime * 1000).toFixed(0)}мс). Эффективная реакция ${defName}: ${(effReactSecDef * 1000).toFixed(0)}мс (Предвидение ${predDef}%).`);
    } else {
      // Сближение / рывок на дистанции: время рывка t = S / V
      const approachTime = deliverySec || (currentDist / Math.max(1, speedAtk));
      meleeTime = approachTime;
      whySoDetails.push(`Сближение для атаки ${atkName} (${speedAtk} м/с, ранг ${atkRank}) с дистанции ${currentDist}м: время подлёта/рывка ${currentDist}м / ${speedAtk} м/с = ${(approachTime * 1000).toFixed(0)}мс. Эффективная реакция ${defName}: ${(effReactSecDef * 1000).toFixed(0)}мс (Предвидение ${predDef}%).`);
    }

    const canReact = effReactSecDef <= meleeTime;

    if (!canReact) {
      whySoDetails.push(`🚨 ПРАВИЛО 7.2.а («НЕРВЫ»): Реакция ${defName} (${(effReactSecDef * 1000).toFixed(0)}мс) МЕДЛЕННЕЕ времени атаки (${(meleeTime * 1000).toFixed(0)}мс): нервный сигнал не успевает дойти до мышц — прямое попадание без шанса на уклонение!`);
      result.defended = false;
      result.defenderWound = `Тяжелое прямое попадание техники «${atkTechName}»`;
      result.narrativeNote = `${defName} даже не успевает поднять руки. Удар в упор сбивает дыхание.`;
      return result;
    }

    whySoDetails.push(`Правило 7.2.а («Нервы»): Реакция ${defName} (${(effReactSecDef * 1000).toFixed(0)}мс <= ${(meleeTime * 1000).toFixed(0)}мс) позволяет нервной системе зафиксировать угрозу до контакта.`);

    // 1) ПРОСТРАНСТВЕННО-ВРЕМЕННЫЕ ТЕХНИКИ (Игнорируют скорость физического тела)
    // 1.1) Аменотедзикара [Р] [М] (#997)
    const ameno = defenderCap.reactiveMobility.find(j => j.id === 997) || defenderCap.reactiveCounter.find(j => j.id === 997);
    if (ameno) {
      const cost = calculateJutsuCost(ameno, defenderChar);
      result.defended = true;
      result.counterTriggered = ameno;
      result.chakraSpent = cost;
      result.distDelta = 8;
      whySoDetails.push(`АВТОМАТИЧЕСКАЯ РЕАКЦИЯ [Р] [М]: #997 «Аменотедзикара» (${cost} чакры). Пространственная подмена тел за микросекунду до контакта — удар уходит в пустоту.`);
      result.narrativeNote = `Глаз Пробуждённого Риннегана ${defName} вспыхивает рябью томоэ: «Аменотедзикара» меняет положение тел в пространстве, и сокрушительный удар ${atkName} разносит пустую землю!`;
      return result;
    }

    // 1.2) Камуи [Р] (#991)
    const kamui = defenderCap.reactiveCounter.find(j => j.id === 991);
    if (kamui) {
      const cost = calculateJutsuCost(kamui, defenderChar);
      result.defended = true;
      result.counterTriggered = kamui;
      result.chakraSpent = cost;
      result.attackerWound = `Ранение от внезапного контрудара сквозь неосязаемость Камуи`;
      whySoDetails.push(`АВТОМАТИЧЕСКАЯ РЕАКЦИЯ [Р]: #991 «Камуи» (${cost} чакры). Пространственная неосязаемость: удар проходит насквозь через фантомный силуэт!`);
      result.narrativeNote = `Пространственный вихрь Мангёкё Шарингана переносит тело ${defName} в иное измерение: атака «${atkTechName}» проваливается сквозь призрачный корпус, а мгновенный встречный выпад рассекает плечо ${atkName}!`;
      return result;
    }

    // 1.3) Хирайсин [М] (#9) (при наличии метки)
    const hiraishin = defenderCap.reactiveMobility.find(j => j.id === 9);
    if (hiraishin) {
      const cost = calculateJutsuCost(hiraishin, defenderChar);
      result.defended = true;
      result.mobilityTriggered = hiraishin;
      result.chakraSpent = cost;
      result.distDelta = 12;
      whySoDetails.push(`АВТОМАТИЧЕСКАЯ РЕАКЦИЯ [М]: #9 «Хирайсин» (${cost} чакры). Пространственная телепортация к формуле Бога Грома уводит из-под удара.`);
      result.narrativeNote = `Ослепительная золотая вспышка Летящего Бога Грома разрезает пространство: телепортировавшись к пространственной формуле, ${defName} оставляет выпад «${atkTechName}» сотрясать пустоту!`;
      return result;
    }

    // 1.4) Изанаги (Переписывание реальности ценой ослепления глаза)
    const izanagi = defenderCap.allAvailable?.find(j => j.id === 'eye_izanagi_base' || j.id === 'eye_izanagi_ems' || (typeof j.name === 'string' && /и[дз]анаги/i.test(j.name))) ||
                    defenderChar.eye?.jutsu?.find(j => /и[дз]анаги/i.test(j.name || j.id || ''));
    if (izanagi && defenderChar.isEyeActive !== false && defenderChar.chakra >= 30000) {
      const cost = calculateJutsuCost(izanagi, defenderChar) || 50000;
      result.defended = true;
      result.counterTriggered = izanagi;
      result.chakraSpent = cost;
      result.distDelta = 10;
      result.izanagiTriggered = true;
      whySoDetails.push(`АВТОМАТИЧЕСКАЯ РЕАКЦИЯ [Р]: «Изанаги» (${cost} чакры). Киндзюцу переписывает саму реальность: смертельный выпад или блиц обращается в иллюзию ценой глаза!`);
      result.narrativeNote = `За миллисекунду до контакта зрачок Шарингана ${defName} белеет и слепнет: древнее киндзюцу «Изанаги» стирает ранение из ткани бытия, и ${defName} возникает невредимым в 10 метрах от ошеломленного ${atkName}!`;
      return result;
    }

    // 2) АКТИВНАЯ АБСОЛЮТНАЯ ЗАЩИТА (Сусаноо #994)
    if (defenderChar.activeModes?.includes('Сусаноо') || defenderCap.allAvailable.some(j => j.id === 994)) {
      result.defended = true;
      result.defenderWound = 'Удар отражен ребрами Сусаноо без вреда для тела';
      whySoDetails.push(`АБСОЛЮТНАЯ ЗАЩИТА: Доспех Сусаноо (#994) принимает кинетический удар на спектральные ребра чакры.`);
      result.narrativeNote = `Призрачные ребра Сусаноо вспыхивают колоссальной плотностью чакры: выпад «${atkTechName}» с гулким скрежетом разбивается о нерушимую броню!`;
      return result;
    }

    // 3) ПРОВЕРКА 7.2.б («ТЕЛО» / СООТНОШЕНИЕ ФИЗИЧЕСКИХ СКОРОСТЕЙ)
    // ВНИМАНИЕ: Обычные физические техники (#1 Каварими, #7 Сюнсин, #225, #226, #229) ТРЕБУЮТ ДВИЖЕНИЯ ТЕЛА!
    const speedRatio = speedAtk / Math.max(1, speedDef);
    whySoDetails.push(`Проверка 7.2.б («Тело»): Скорость атакующего ${speedAtk} м/с vs Скорость защитника ${speedDef} м/с (превышение в ${speedRatio.toFixed(2)} раз).`);

    if (speedRatio > 2.0) {
      whySoDetails.push(`🚨 ПРАВИЛО 7.2.б («ТЕЛО»): Атакующий быстрее более чем в 2 раза (${speedRatio.toFixed(2)}x > 2.0x, ${speedAtk} м/с против ${speedDef} м/с)! Полное уклонение КАТЕГОРИЧЕСКИ НЕВОЗМОЖНО. Обычные физические подмены (#1 Каварими), отскоки (#7 Сюнсин) и блоки (#229) не успевают за блицем — ПРЯМОЙ СОКРУШИТЕЛЬНЫЙ ПРОБОЙ!`);
      result.defended = false;
      result.defenderWound = `Тяжелое пробитие техникой «${atkTechName}» (тело физически не успевает уйти или подмениться при разнице скоростей ${speedRatio.toFixed(2)}x > 2.0x)`;
      result.narrativeNote = `${defName} замечает выпад и начинает разворот. Поздно. Ступня ещё не оторвалась от земли, а «${atkTechName}» уже бьёт в упор.`;
      return result;
    }

    if (speedRatio >= 1.5) {
      whySoDetails.push(`⚠️ ПРАВИЛО 7.2.б («ТЕЛО»): Атакующий быстрее в 1.5–2 раза (${speedRatio.toFixed(2)}x): возможен лишь частичный уход с линии удара с получением скользящего среза.`);
      result.defended = false;
      result.defenderWound = `Ощутимый скользящий срез от техники «${atkTechName}» (неполное уклонение)`;
      result.narrativeNote = `${defName} успевает только повернуться боком. «${atkTechName}» задевает по касательной.`;
      return result;
    }

    // Соотношение скоростей < 1.5x — физические техники и реактивное уклонение РАБОТАЮТ!

    // 4) Обратный разряд (Гяку Дэнрю) [Р] (#281)
    const gyaku = defenderCap.reactiveCounter.find(j => j.id === 281);
    if (gyaku) {
      const cost = calculateJutsuCost(gyaku, defenderChar);
      result.defended = true;
      result.counterTriggered = gyaku;
      result.chakraSpent = cost;
      result.attackerWound = `Онемение мышц и электрический шок от Обратного разряда (−30мс реакции)`;
      whySoDetails.push(`АВТОМАТИЧЕСКАЯ РЕАКЦИЯ [Р]: #281 «Обратный разряд» (${cost} чакры). При встречном контакте электростатический разряд парализует ${atkName}!`);
      result.narrativeNote = `Икадзутиган ${defName} выбрасывает встречную высоковольтную дугу: «Обратный разряд» пробивает проводящие пути ${atkName}, сковывая мышцы судорожным спазмом!`;
      return result;
    }

    // 5) Поглощение чакры [Р] (#251 или #996 Путь Преты)
    const absorb = defenderCap.reactiveCounter.find(j => j.id === 251 || j.id === 996);
    if (absorb) {
      const baseCost = 15000;
      const atkCost = calculateJutsuCost(incomingAttack, attackerChar);
      result.defended = true;
      result.counterTriggered = absorb;
      result.chakraSpent = Math.max(0, baseCost - atkCost); // Восстанавливает чакру
      whySoDetails.push(`АВТОМАТИЧЕСКАЯ РЕАКЦИЯ [Р]: «${absorb.name}». Ладони перехватывают выпад, впитывая ${atkCost} чакры атаки в резерв ${defName}!`);
      result.narrativeNote = `Выставив ладони с вихрем чакрового поглощения, ${defName} гасит импульс техники «${atkTechName}», без остатка втягивая чужую чакру в собственные каналы!`;
      return result;
    }

    // 6) Стальной приём [Р] (#229)
    const tekkon = defenderCap.reactiveCounter.find(j => j.id === 229);
    if (tekkon) {
      const cost = calculateJutsuCost(tekkon, defenderChar);
      result.defended = true;
      result.counterTriggered = tekkon;
      result.chakraSpent = cost;
      result.attackerWound = `Ушиб от кинетического рикошета Стального приёма`;
      result.distDelta = 4;
      whySoDetails.push(`АВТОМАТИЧЕСКАЯ РЕАКЦИЯ [Р]: #229 «Стальной приём» (${cost} чакры). Блок парирует мощный удар и возвращает отдачу в ${atkName}.`);
      result.narrativeNote = `Применив «Стальной приём» (#229), ${defName} глухим блоком гасит кинетический вектор и силовой волной отдачи отбрасывает ${atkName} назад!`;
      return result;
    }

    // 7) Каиши: контрудар [Р] (#225)
    const kaishi = defenderCap.reactiveCounter.find(j => j.id === 225);
    if (kaishi) {
      const cost = calculateJutsuCost(kaishi, defenderChar);
      result.defended = true;
      result.counterTriggered = kaishi;
      result.chakraSpent = cost;
      result.attackerWound = `Рассечение от встречного контрудара Каиши`;
      result.distDelta = 3;
      whySoDetails.push(`АВТОМАТИЧЕСКАЯ РЕАКЦИЯ [Р]: #225 «Каиши: контрудар» (${cost} чакры). Мгновенный ответный выпад сразу после парирования.`);
      result.narrativeNote = `Парировав выпад жестким блоком, ${defName} техникой «Каиши» (#225) в то же мгновение проводит разящий контрудар по открывшейся груди соперника!`;
      return result;
    }

    // 8) Встречный удар [Р] (#226)
    const mukae = defenderCap.reactiveCounter.find(j => j.id === 226);
    if (mukae) {
      const cost = calculateJutsuCost(mukae, defenderChar);
      result.defended = true;
      result.counterTriggered = mukae;
      result.chakraSpent = cost;
      result.attackerWound = `Сбитое дыхание от встречного удара`;
      whySoDetails.push(`АВТОМАТИЧЕСКАЯ РЕАКЦИЯ [Р]: #226 «Встречный удар» (${cost} чакры). Опережающий контрудар сбивает фазу атаки.`);
      result.narrativeNote = `Быстрым выпадом «Встречный удар» (#226) ${defName} сбивает баланс нападающего, заставляя ${atkName} отступить!`;
      return result;
    }

    // 9) Каварими [М] (#1)
    const kawarimi = defenderCap.reactiveMobility.find(j => j.id === 1);
    if (kawarimi) {
      const cost = calculateJutsuCost(kawarimi, defenderChar);
      result.defended = true;
      result.mobilityTriggered = kawarimi;
      result.chakraSpent = cost;
      result.distDelta = 8;
      whySoDetails.push(`АВТОМАТИЧЕСКАЯ РЕАКЦИЯ [М]: #1 «Каварими» (${cost} чакры). Тело подменено деревянным бруском за миллисекунду до контакта.`);
      result.narrativeNote = `Хлопок дыма возвещает о технике «Каварими»: сокрушительный удар «${atkTechName}» раскалывает сухой деревянный брусок, пока ${defName} уже смещается на выгодный рубеж!`;
      return result;
    }

    // 10) Мгновенный шаг / Прорыв звукового барьера (Сюнрай) [М] (#911, #912)
    const shunraiStep = defenderCap.reactiveMobility.find(j => j.id === 911 || j.id === 912);
    if (shunraiStep) {
      const cost = calculateJutsuCost(shunraiStep, defenderChar);
      result.defended = true;
      result.mobilityTriggered = shunraiStep;
      result.chakraSpent = cost;
      result.distDelta = 10;
      whySoDetails.push(`АВТОМАТИЧЕСКАЯ РЕАКЦИЯ [М]: «${shunraiStep.name}» (${cost} чакры). Сверхзвуковой микрорывок тела на предельной скорости оставляет ложный силуэт.`);
      result.narrativeNote = `Со звуковым хлопком «${shunraiStep.name}» ${defName} разрывает дистанцию на сверхзвуке, оставив ${atkName} атаковать остаточный силуэт!`;
      return result;
    }

    // 11) Аварийный свиток (#243) / Отскок (#239) / Сюнсин (#7) [М]
    const mobAny = defenderCap.reactiveMobility.find(j => j.id === 243 || j.id === 239 || j.id === 7 || (j.id >= 239 && j.id <= 245));
    if (mobAny) {
      const cost = calculateJutsuCost(mobAny, defenderChar);
      result.defended = true;
      result.mobilityTriggered = mobAny;
      result.chakraSpent = cost;
      result.distDelta = 6;
      whySoDetails.push(`АВТОМАТИЧЕСКАЯ РЕАКЦИЯ [М]: «${mobAny.name}» (${cost} чакры). Чистый тактический уход с вектора удара.`);
      result.narrativeNote = `Используя реактивный маневр «${mobAny.name}», ${defName} уходит с линии контакта, разрывая ближний бой!`;
      return result;
    }

    // 12) Райтон но Ёрой (#216)
    if (defenderChar.activeModes?.includes('Райтон') || defenderCap.allAvailable.some(j => j.id === 216)) {
      result.defended = true;
      result.defenderWound = 'Легкий ушиб сквозь покров молнии';
      result.attackerWound = 'Онемение мышц от электрического разряда Райтон но Ёрой';
      whySoDetails.push(`Покров «Райтон но Ёрой» (#216): электрическая броня ранга A рассеивает удар и бьет током по ${atkName}.`);
      result.narrativeNote = `Громовой доспех Райтон но Ёрой принимает кинетику удара на мерцающую броню, ударив ${atkName} встречной электрической дугой!`;
      return result;
    }

    // Соотношение скоростей < 1.5x — чистое уклонение возможно
    result.defended = true;
    whySoDetails.push(`Соотношение скоростей (${speedRatio.toFixed(2)}x < 1.5x) позволяет ${defName} чисто уйти с вектора атаки.`);
    result.narrativeNote = `${defName} убирает плечо с линии удара. «${atkTechName}» проходит мимо, едва коснувшись ткани.`;
    return result;
  }

  // =========================================================================
  // 3. ДАЛЬНОБОЙНАЯ БАЛЛИСТИКА (BALLISTIC EVASION)
  // =========================================================================
  if (attackType === 'RANGED') {
    const projSpeed = getJutsuProjectileSpeed(incomingAttack, incomingAttack.element);
    const tFlight = deliverySec || calculateProjectileFlightTime(currentDist, projSpeed);
    const tDodge = calculateDodgeTime(speedDef, 1.0);
    const totalEvadeTime = Number((effReactSecDef + tDodge).toFixed(4));

    whySoDetails.push(
      `Дальнобойная атака ${atkName}: «${atkTechName}» (ранг ${atkRank}, скорость снаряда: ${projSpeed} м/с). Дистанция: ${currentDist}м. ` +
      `Время подлёта: ${currentDist}м / ${projSpeed} м/с = ${tFlight.toFixed(3)}с (${Math.round(tFlight * 1000)}мс). ` +
      `Реакция ${defName}: ${(effReactSecDef * 1000).toFixed(0)}мс (Предвидение ${predDef}%) + Время уклонения: ${(tDodge * 1000).toFixed(0)}мс = ${(totalEvadeTime * 1000).toFixed(0)}мс.`
    );

    const canReact = tFlight >= effReactSecDef;

    if (!canReact) {
      whySoDetails.push(`Время подлёта (${Math.round(tFlight * 1000)}мс) МЕНЬШЕ нервной реакции (${(effReactSecDef * 1000).toFixed(0)}мс) — ${defName} не успевает отреагировать: ПРИНУДИТЕЛЬНОЕ ПОПАДАНИЕ (FORCED HIT)!`);
      result.defended = false;
      result.defenderWound = `Прямое сокрушительное попадание техники «${atkTechName}»`;
      result.narrativeNote = `${defName} видит лишь вспышку. Удар настигает раньше, чем тело успевает откликнуться.`;
      return result;
    }

    whySoDetails.push(`Время подлёта (${Math.round(tFlight * 1000)}мс) >= реакции (${(effReactSecDef * 1000).toFixed(0)}мс) — ${defName} успевает осознать вектор атаки!`);

    // Проверяем реактивные способности перехвата снарядов:

    // 0) Специфика абсолютного черного пламени Аматерасу (#992):
    const isAmaterasu = incomingAttack.id === 992 ||
                        atkTechName.toLowerCase().includes('аматерасу') ||
                        atkTechName.toLowerCase().includes('amaterasu');

    if (isAmaterasu) {
      // 0.1) Аменотедзикара [Р] [М] (#997)
      const ameno = defenderCap.reactiveMobility.find(j => j.id === 997) || defenderCap.reactiveCounter.find(j => j.id === 997);
      if (ameno) {
        const cost = calculateJutsuCost(ameno, defenderChar);
        result.defended = true;
        result.counterTriggered = ameno;
        result.chakraSpent = cost;
        whySoDetails.push(`АВТОМАТИЧЕСКАЯ РЕАКЦИЯ [Р] [М]: #997 «Аменотедзикара» (${cost} чакры). Пространственная замена уводит тело из точки фокуса взгляда Аматерасу.`);
        result.narrativeNote = `Вспышка Риннегана «Аменотедзикара» переносит ${defName} в сторону: черное пламя Аматерасу с шипением вспыхивает на пустом валуне!`;
        return result;
      }

      // 0.2) Камуи [Р] (#991)
      const kamui = defenderCap.reactiveCounter.find(j => j.id === 991);
      if (kamui) {
        const cost = calculateJutsuCost(kamui, defenderChar);
        result.defended = true;
        result.counterTriggered = kamui;
        result.chakraSpent = cost;
        whySoDetails.push(`АВТОМАТИЧЕСКАЯ РЕАКЦИЯ [Р]: #991 «Камуи» (${cost} чакры). Пространственный вихрь затягивает черное пламя в измерение Камуи!`);
        result.narrativeNote = `Вихрь Камуи закручивает воздух в спираль: черное пламя Аматерасу бесследно исчезает в межпространственной воронке до контакта с телом!`;
        return result;
      }

      // 0.3) Поглощение чакры Преты (#996, #251)
      const absorb = defenderCap.reactiveCounter.find(j => j.id === 251 || j.id === 996);
      if (absorb) {
        const atkCost = calculateJutsuCost(incomingAttack, attackerChar);
        result.defended = true;
        result.counterTriggered = absorb;
        result.chakraSpent = Math.max(0, 15000 - atkCost);
        whySoDetails.push(`АВТОМАТИЧЕСКАЯ РЕАКЦИЯ [Р]: «${absorb.name}». Путь Преты втягивает саму чакру черного пламени, предотвращая возгорание!`);
        result.narrativeNote = `Выставив ладони с вихрем чакрового поглощения, ${defName} гасит пламя Аматерасу, втягивая энергию техники в свой резерв!`;
        return result;
      }

      // 0.4) Сусаноо (Доспех #994)
      if (defenderChar.activeModes?.includes('Сусаноо') || defenderCap.allAvailable.some(j => j.id === 994)) {
        result.defended = true;
        result.defenderWound = 'Пламя Аматерасу осело на внешней броне Сусаноо (сброс горящей секции)';
        whySoDetails.push(`ПРАВИЛО АМАТЕРАСУ: Сусаноо ранга S принимает черное пламя на внешний каркас брони — ${defName} сбрасывает горящий чакровый щит без ожога тела.`);
        result.narrativeNote = `Черные языки Аматерасу вспыхивают на спектральной броне Сусаноо: ${defName} отсекает охваченную пламенем часть каркаса, сохраняя тело нетронутым!`;
        return result;
      }

      // 0.5) Доспехи чакры ранга <= A (Райтон но Ёрой #216, Плащ ветра #223, Покров Биджу)
      if (defenderChar.activeModes?.includes('Райтон') || defenderChar.activeModes?.includes('Плащ') || defenderChar.activeModes?.includes('Покров')) {
        result.defended = false;
        result.defenderWound = 'Черное пламя Аматерасу прожигает доспех чакры (доспех уничтожен, ожоги тела)';
        whySoDetails.push(`ПРАВИЛО АМАТЕРАСУ: Доспех чакры ранга A (Райтон но Ёрой/Покров) принимает удар, но черное пламя немедленно прожигает и уничтожает чакровый слой! Доспех развеян, цель получает ожоги.`);
        result.narrativeNote = `Черное пламя Аматерасу мгновенно охватывает мерцающий покров чакры ${defName}, с шипением сжигая саму броню: шиноби в последний миг срывает остатки испепеленного доспеха, получая тяжелые ожоги!`;
        return result;
      }

      // 0.6) Каварими [М] (#1) (подмена одежды/тела до возгорания плоти)
      const kawarimi = defenderCap.reactiveMobility.find(j => j.id === 1);
      if (kawarimi) {
        const cost = calculateJutsuCost(kawarimi, defenderChar);
        result.defended = true;
        result.mobilityTriggered = kawarimi;
        result.chakraSpent = cost;
        whySoDetails.push(`АВТОМАТИЧЕСКАЯ РЕАКЦИЯ [М]: #1 «Каварими» (${cost} чакры). Сброс горящей одежды/подмена за миллисекунду до возгорания плоти.`);
        result.narrativeNote = `Черное пламя воспламеняет сброшенный плащ и деревянный брусок (#1 Каварими): ${defName} вырывается из точки фокуса, оставив огонь догорать на камнях!`;
        return result;
      }

      // 0.7) Обычные барьеры (Дотон, Суйтон) и Кайтен — НЕ блокируют Аматерасу!
      whySoDetails.push(`ПРАВИЛО АМАТЕРАСУ: Обычные стены стихий и вращения чакры НЕ способны рассеять несгораемое черное пламя Додзюцу!`);
      result.defended = false;
      result.defenderWound = 'Неугасимое черное пламя Аматерасу охватывает тело (непрерывный ожог)';
      result.narrativeNote = `Фокус взгляда Мангёкё вспыхивает прямо на теле ${defName}: черное пламя Аматерасу охватывает плоть, пожирая саму материю!`;
      return result;
    }

    // 1) Аменотедзикара [Р] [М] (#997)
    const ameno = defenderCap.reactiveMobility.find(j => j.id === 997) || defenderCap.reactiveCounter.find(j => j.id === 997);
    if (ameno) {
      const cost = calculateJutsuCost(ameno, defenderChar);
      result.defended = true;
      result.counterTriggered = ameno;
      result.chakraSpent = cost;
      whySoDetails.push(`АВТОМАТИЧЕСКАЯ РЕАКЦИЯ [Р] [М]: #997 «Аменотедзикара» (${cost} чакры). Обмен местами в полете снаряда — техника летит в пустоту.`);
      result.narrativeNote = `Вспышка Риннегана «Аменотедзикара» переносит ${defName} в сторону от летящего снаряда, оставив «${atkTechName}» врезаться в пустой валун!`;
      return result;
    }

    // 2) Камуи [Р] (#991)
    const kamui = defenderCap.reactiveCounter.find(j => j.id === 991);
    if (kamui) {
      const cost = calculateJutsuCost(kamui, defenderChar);
      result.defended = true;
      result.counterTriggered = kamui;
      result.chakraSpent = cost;
      whySoDetails.push(`АВТОМАТИЧЕСКАЯ РЕАКЦИЯ [Р]: #991 «Камуи» (${cost} чакры). Пространственный перехват: снаряд в полете затянут в карман измерения Камуи!`);
      result.narrativeNote = `Пространственный барьер Камуи закручивает воздух в спираль: летящий снаряд «${atkTechName}» бесследно исчезает в межпространственной воронке!`;
      return result;
    }

    // 3) Поглощение чакры / Путь Преты (#996, #251) [Р]
    const absorb = defenderCap.reactiveCounter.find(j => j.id === 251 || j.id === 996);
    if (absorb) {
      const atkCost = calculateJutsuCost(incomingAttack, attackerChar);
      result.defended = true;
      result.counterTriggered = absorb;
      result.chakraSpent = Math.max(0, 15000 - atkCost);
      whySoDetails.push(`АВТОМАТИЧЕСКАЯ РЕАКЦИЯ [Р]: «${absorb.name}». Летящая стихийная техника поглощена барьером чакры (+${atkCost} восстановлено)!`);
      result.narrativeNote = `Выставив ладони вперед, ${defName} вбирает в себя всю мощь летящей техники «${atkTechName}», поглощая чакру до последней капли!`;
      return result;
    }

    // 4) Зеркальный редирект [Р] (#227)
    const redirect = defenderCap.reactiveCounter.find(j => j.id === 227);
    if (redirect) {
      const cost = calculateJutsuCost(redirect, defenderChar);
      result.defended = true;
      result.counterTriggered = redirect;
      result.chakraSpent = cost;
      result.attackerWound = `Ожоги/ранения от отраженной собственной техники «${atkTechName}»`;
      whySoDetails.push(`АВТОМАТИЧЕСКАЯ РЕАКЦИЯ [Р]: #227 «Зеркальный редирект» (${cost} чакры). Входящая техника перенаправлена обратно в ${atkName}!`);
      result.narrativeNote = `Применив «Зеркальный редирект» (#227), ${defName} чакровым вектором разворачивает поток «${atkTechName}» обратно в сторону ${atkName}!`;
      return result;
    }

    // 5) Отбитие оружия [Р] (#231)
    const deflectWp = defenderCap.reactiveCounter.find(j => j.id === 231);
    if (deflectWp && (incomingAttack.category?.includes('ОРУЖ') || incomingAttack.id === 6 || incomingAttack.id === 920)) {
      result.defended = true;
      result.counterTriggered = deflectWp;
      result.chakraSpent = 2000;
      whySoDetails.push(`АВТОМАТИЧЕСКАЯ РЕАКЦИЯ [Р]: #231 «Отбитие» (2 000 чакры). Оружие противника отбито сталью клинка.`);
      return result;
    }

    // 6) Каварими [М] (#1)
    const kawarimi = defenderCap.reactiveMobility.find(j => j.id === 1);
    if (kawarimi) {
      const cost = calculateJutsuCost(kawarimi, defenderChar);
      result.defended = true;
      result.mobilityTriggered = kawarimi;
      result.chakraSpent = cost;
      whySoDetails.push(`АВТОМАТИЧЕСКАЯ РЕАКЦИЯ [М]: #1 «Каварими» (${cost} чакры). Замена телом уводит из эпицентра взрыва.`);
      result.narrativeNote = `Взрыв снаряда разносит лишь подставленное бревно (#1 Каварими): ${defName} уже находится вне зоны поражения.`;
      return result;
    }

    // 7) Хирайсин [М] (#9)
    const hiraishin = defenderCap.reactiveMobility.find(j => j.id === 9);
    if (hiraishin) {
      const cost = calculateJutsuCost(hiraishin, defenderChar);
      result.defended = true;
      result.mobilityTriggered = hiraishin;
      result.chakraSpent = cost;
      result.distDelta = 10;
      whySoDetails.push(`АВТОМАТИЧЕСКАЯ РЕАКЦИЯ [М]: #9 «Хирайсин» (${cost} чакры). Мгновенный уход к формуле Летящего Бога Грома.`);
      return result;
    }

    // 8) Другие техники мобильности [М] (#239–245, Сюнсин #7)
    const anyMob = defenderCap.reactiveMobility.find(j => j.id === 7 || j.id === 243 || j.id === 239 || j.id === 240 || (j.id >= 239 && j.id <= 245));
    if (anyMob) {
      const cost = calculateJutsuCost(anyMob, defenderChar);
      result.defended = true;
      result.mobilityTriggered = anyMob;
      result.chakraSpent = cost;
      whySoDetails.push(`АВТОМАТИЧЕСКАЯ РЕАКЦИЯ [М]: «${anyMob.name}» (${cost} чакры). Уход с вектора подлёта.`);
      result.narrativeNote = `Используя реактивную мобильность «${anyMob.name}», ${defName} чисто смещается с траектории снаряда.`;
      return result;
    }

    // 9) Физический уход от снаряда (Проверка баллистики и уклонения Раздела 7):
    // Если время подлёта > реакция + время уклонения -> цель успевает уклониться; ИНАЧЕ -> FORCED HIT!
    const evasionCheck = evaluateProjectileEvasion({
      distance: currentDist,
      projectileSpeed: projSpeed,
      defenderReactionSec: effReactSecDef,
      defenderSpeed: speedDef,
      evasionDistance: 1.0,
      isSpatialReaction: false
    });

    if (!evasionCheck.canEvade) {
      result.defended = false;
      result.defenderWound = `Прямое попадание техники «${atkTechName}» (не хватило времени уклонения телом: подлёт ${evasionCheck.flightTimeMs}мс <= реакция+уклонение ${evasionCheck.totalEvadeTimeMs}мс)`;
      result.narrativeNote = `${defName} пытается уйти с линии атаки. До спасительного шага не хватает доли секунды — удар достигает цели.`;
      whySoDetails.push(
        `ПРИНУДИТЕЛЬНОЕ ПОПАДАНИЕ (FORCED HIT): Время подлёта (${evasionCheck.flightTimeMs}мс) <= Реакция + Время уклонения (${evasionCheck.totalEvadeTimeMs}мс). Тело ${defName} физически не успевает уйти с вектора атаки до попадания техники «${atkTechName}»!`
      );
      return result;
    }

    const projRatio = speedAtk / Math.max(1, speedDef);
    if (projRatio > 2.0) {
      result.defended = false;
      result.defenderWound = `Прямое попадание техники «${atkTechName}» (атакующий быстрее более чем вдвое)`;
      result.narrativeNote = `${defName} пытается уйти с линии атаки. До спасительного шага не хватает доли секунды — удар достигает цели.`;
      whySoDetails.push(`Скорость атакующего (${speedAtk} м/с) превышает скорость цели (${speedDef} м/с) более чем в 2 раза: уйти бегом невозможно, прямое попадание!`);
      return result;
    }

    if (projRatio >= 1.5) {
      result.defended = false;
      result.defenderWound = `Ощутимый скользящий урон от снаряда «${atkTechName}»`;
      result.narrativeNote = `${defName} отшатывается. Край снаряда всё же задевает цель.`;
      whySoDetails.push(`Скорость атакующего (${speedAtk} м/с) превосходит скорость цели (${speedDef} м/с) в 1,5–2 раза: возможно только частичное смещение.`);
      return result;
    }

    result.defended = true;
    whySoDetails.push(`Время подлёта (${evasionCheck.flightTimeMs}мс) > Реакция + Уклонение (${evasionCheck.totalEvadeTimeMs}мс): ${defName} чисто смещается с траектории снаряда «${atkTechName}».`);
    result.narrativeNote = `${defName} уходит в сторону. «${atkTechName}» врезается в землю там, где мгновение назад стояла цель.`;
    return result;
  }

  return result;
}

/**
 * Единый расчет активных режимов и их каноничной прибавки к скорости (Раздел 4 правил)
 */
function computeFighterModeSpeedBuff(parsedAction, rawLower, retainedModes, character = {}) {
  let bonusPercent = character.maxChakra > 0 && character.chakra <= character.maxChakra * 0.2 ? -15 : 0;
  if (character.chakra === 0) bonusPercent = -60;
  if (character.isEyeActive !== false) bonusPercent += Number(character.eye?.speedBonusPercent) || 0;
  const modeNames = [];

  (retainedModes || []).forEach(m => {
    if (m.speedBonus) bonusPercent += m.speedBonus;
    modeNames.push(m.speedBonus ? `${m.name} (+${m.speedBonus}% скор.)` : m.name);
  });

  if (parsedAction.modes.some(m => m.id === 216) || rawLower.includes('райтон но ёрой') || rawLower.includes('#216') || rawLower.includes('доспех молнии')) {
    if (!modeNames.some(n => n.includes('Райтон'))) {
      bonusPercent += 40;
      modeNames.push('Райтон но Ёрой (+40% скор.)');
    }
  }
  if (parsedAction.modes.some(m => m.id === 214) || rawLower.includes('покров чакры') || rawLower.includes('#214')) {
    if (!modeNames.some(n => n.includes('Покров чакры'))) {
      bonusPercent += 20;
      modeNames.push('Покров чакры (+20% скор.)');
    }
  }
  if (parsedAction.modes.some(m => m.id === 215) || rawLower.includes('режим мудреца') || rawLower.includes('#215') || rawLower.includes('сеннин')) {
    if (!modeNames.some(n => n.includes('мудреца'))) {
      bonusPercent += 35;
      modeNames.push('Режим мудреца (+35% скор.)');
    }
  }
  if (parsedAction.modes.some(m => m.id === 217) || rawLower.includes('врата') || rawLower.includes('#217') || rawLower.includes('хатимон')) {
    if (!modeNames.some(n => n.includes('Хатимон'))) {
      const gatesBonus = (rawLower.includes('6') || rawLower.includes('шест')) ? 140
        : (rawLower.includes('4') || rawLower.includes('5') || rawLower.includes('чет') || rawLower.includes('пят')) ? 80 : 40;
      bonusPercent += gatesBonus;
      modeNames.push(`Хатимон Тонко (+${gatesBonus}% скор.)`);
    }
  }
  if (parsedAction.modes.some(m => m.id === 223) || rawLower.includes('стихийный плащ') || rawLower.includes('#223')) {
    if (!modeNames.some(n => n.includes('Стихийный плащ'))) {
      modeNames.push('Стихийный плащ (+15% сила, −10% расход)');
    }
  }
  if (parsedAction.modes.some(m => m.id === 994) || rawLower.includes('сусаноо')) {
    if (!modeNames.some(n => n.includes('Сусаноо'))) {
      modeNames.push('Сусаноо (Доспех)');
    }
  }
  if (rawLower.includes('биджу') || rawLower.includes('джинчурики') || rawLower.includes('кьюби')) {
    if (!modeNames.some(n => n.includes('Биджу'))) {
      const tails = Number(character.tails) || 4;
      const tailBonus = tails <= 2 ? 20 : tails <= 4 ? 40 : tails <= 7 ? 65 : 90;
      bonusPercent += tailBonus;
      modeNames.push(`Покров Биджу (+${tailBonus}% скор.)`);
    }
  }
  if (parsedAction.modes.some(m => m.id === 224) || rawLower.includes('проклятая печать') || rawLower.includes('дзюин') || rawLower.includes('#224')) {
    if (!modeNames.some(n => n.includes('Проклятая печать'))) {
      const cmBonus = (rawLower.includes('уровень 2') || rawLower.includes('ур. 2') || rawLower.includes('ур.2') || rawLower.includes('2 ур')) ? 50 : 25;
      bonusPercent += cmBonus;
      modeNames.push(`Проклятая печать (+${cmBonus}% скор.)`);
    }
  }

  return { bonusPercent, modeNames };
}

/**
 * Единая защита от двойного применения синергетического штрафа x0.7 (Сюнрай/Тэнрай + Додзюцу)
 */
function resolveEffectivePredvidenie(character, isEyeDeactivated) {
  if (character?.health?.damage?.leftEye===3 && character?.health?.damage?.rightEye===3)return 0;
  if (isEyeDeactivated || character?.isEyeActive === false) return 0;
  let pred = Math.min(90, Number(character?.predvidenie ?? character?.eye?.predvidenie) || 0);
  const clan = character?.clan || '';
  const hasSynergyCapClan = clan.includes('Сюнрай') || clan.includes('Тэнрай') || clan.includes('Тенрай');
  // clanTemplates/dojutsuSystem уже хранят уменьшенное значение в predvidenie, а rawPredvidenie - исходное;
  // применяем 0.7 только если rawPredvidenie явно не было снижено!
  const rawPred = Number(character?.eye?.rawPredvidenie);
  const alreadyCapped = rawPred > 0 && pred < rawPred;
  if (hasSynergyCapClan && pred > 0 && !alreadyCapped && (!character?.eye?.rawPredvidenie || pred === rawPred)) {
    // Only cap if raw/direct test object didn't pass through calculateEffectiveStats
    if (character?.baseSpeed && !character?.clans) {
      pred = Math.round(pred * 0.7);
    }
  }
  return Math.min(90, pred);
}

/**
 * =========================================================================
 * ГЛАВНЫЙ МЕТОД: Разрешение тактического раунда 1v1
 * =========================================================================
 */
function limitReactions(cap, remaining, character) {
  const canPay = j => calculateJutsuCost(j, character) <= remaining;
  for (const key of ['reactiveCounter', 'reactiveMobility', 'genjutsuCounter']) {
    cap[key] = cap[key].filter(canPay);
  }
}

// Профиль с подтверждённым арсеналом не получает чужие техники из текста заявки.
function parseBattleAction(text, player, details) {
  const c = player.character || {};
  const parsed = parseFullAction(text, c);
  if (/^(?:перевязка|накладываю повязку)[.!]?$/i.test(text.trim())) {
    parsed.dressing=true;
    details.push('Перевязка занимает ход и останавливает прежнее кровотечение.');
    return parsed;
  }
  const damage=c.health?.damage||{};
  if (damage.leftArm===3 && damage.rightArm===3 && /печат[ьи]/i.test(text)) {
    details.push('Обе руки утрачены. Ручные печати недоступны.');
    return parseFullAction('',c);
  }
  if(c.health?.shock && parsed.foundJutsu.length>2){
    details.push('Болевой шок ограничивает концентрацию двумя техниками.');
    return parseFullAction('',c);
  }
  const selected = player.selectedJutsuIds;
  const allowed = new Set((selected || []).map(Number));
  const innate = (c.autoJutsu || []).map(j => String(j.name || '').toLowerCase());
  const invalid = parsed.foundJutsu.filter(j => j.id <= 251 && j.id !== 249 && Array.isArray(selected) &&
    !allowed.has(j.id) && !innate.includes(j.name.toLowerCase()));
  if (parsed.foundJutsu.some(j => j.id === 250) && c.chakra >= 130000) {
    details.push(`${player.name}: Бьякуго доступна при запасе ниже 130 000.`);
    return parseFullAction('', c);
  }
  if (invalid.length || parsed.foundJutsu.filter(j => j.id !== 250).length > 3) {
    const reason = invalid.length ? 'в арсенале нет ' + invalid.map(j => j.name).join(', ') : 'более трёх техник за раунд';
    details.push(`${player.name}: ${reason}. Заявка отклонена, чакра за неё не списана.`);
    return parseFullAction('', c);
  }
  return parsed;
}

function prepareRoundAction(player, text, terrain, details) {
  const c = player.character || {};
  let parsed = parseBattleAction(text, player, details);
  const upkeep = processRoundStartUpkeep(player, c, parsed, details);
  const modes = new Set([...upkeep.retainedModes, ...parsed.modes]
    .map(m => m.id).filter(id => id >= 214 && id <= 224));
  const cost = parsed.foundJutsu.reduce((sum, j) => sum + calculateJutsuCost(j, c, terrain), 0);
  const failed = cost > upkeep.reserveAfterUpkeep || modes.size > 3;
  if (failed) {
    details.push(modes.size > 3
      ? `${player.name}: допускается максимум три одновременных режима.`
      : `НЕДОСТАТОК ЧАКРЫ у ${player.name}: требуется ${cost}, доступно ${upkeep.reserveAfterUpkeep}.`);
    parsed = parseFullAction('', c);
  }
  const spent = failed ? 0 : cost;
  const cap = getFighterTacticalCapabilities(player, c, parsed);
  limitReactions(cap, upkeep.reserveAfterUpkeep - spent, c);
  c.played=parsed.foundJutsu.map(({id,name})=>({id,name}));
  c.dressedThisRound=!!parsed.dressing;
  c.restoredThisRound=parsed.foundJutsu.some(j=>[152,250].includes(j.id)) || c.healingRounds>0;
  if(c.health?.delay || c.health?.slow)details.push(player.name+' • травмы замедляют движение на '+c.health.slow+'%, задержка реакции +'+c.health.delay+'%.');
  return { parsed, cap, upkeep, spent, failed, cost };

}

function applyRecovery(character, parsed, reserve, details) {
  let restored = 0;
  if (parsed.foundJutsu.some(j => j.id === 249)) {
    if (character.usedHyoro) {
      character.incapacitated = true;
      details.push('Повторный приём Хёрогана приводит к выбыванию.');
      return 0;
    }
    character.usedHyoro = true;
    restored += 30000;
    details.push('Хёроган восстанавливает 30 000 чакры.');
  }
  if (parsed.foundJutsu.some(j => j.id === 250)) {
    character.healingRounds = 3;
    restored += 150000;
    details.push('Бьякуго восстанавливает 150 000 чакры и запускает регенерацию на 3 раунда.');
  }
  return Math.min(character.maxChakra ?? Infinity, reserve + restored);
}

function applyHealing(character, wounds) {
  if (character.incapacitated) return 'Смертельная перегрузка после повторного Хёрогана';
  if (!(character.healingRounds > 0) && !character.restoredThisRound) return wounds;
  character.healingRounds=Math.max(0,(character.healingRounds||0)-1);
  return wounds.split(' • ').filter(isArmLoss).join(' • ') || 'Без повреждений';
}

function mergeWounds(history, wound) {
  const clean = value => value && !/^(?:Без повреждений|В строю|В идеальной форме|Нет|Здоров)$/i.test(value);
  return [history, wound].filter(clean).join(' • ') || 'Без повреждений';
}

function fatalWound(wounds) {
  return String(wounds).split(' • ').some(w=>/^(?:смертельная перегрузка|смертельное ранение|смертельная травма|гибель)(?:[ .,]|$)/i.test(w.trim()));
}

function resolve1v1TacticalBattle(room, p1, p2, p1RawAction, p2RawAction) {
  if (!p1 && room?.players) {
    const list = Array.from(room.players.values());
    p1 = list[0] || { id: 'p1', name: 'Шиноби 1', character: {} };
    p2 = list[1] || { id: 'p2', name: 'Шиноби 2', character: {} };
    p1RawAction = p1RawAction || (room.pendingActions?.get(p1?.id) || room.pendingActions?.get(p1?.socketId)) || 'совершает тактический маневр';
    p2RawAction = p2RawAction || (room.pendingActions?.get(p2?.id) || room.pendingActions?.get(p2?.socketId)) || 'совершает тактический маневр';
  }
  const isTactical = !String(room?.gameVersion || '0.3.3').includes('0.3.2');
  const currentDist = Number(room?.distance ?? 35);
  const terrain = room?.terrain || null;
  const c1 = p1?.character || {};
  const c2 = p2?.character || {};

  const whySoDetails = [];
  const narrativeSnippets = [];
  const { parsed: a1, cap: cap1, upkeep: p1Upkeep, spent: p1JutsuSpent, failed: p1JutsuFailed } =
    prepareRoundAction(p1, p1RawAction, terrain, whySoDetails);
  const { parsed: a2, cap: cap2, upkeep: p2Upkeep, spent: p2JutsuSpent, failed: p2JutsuFailed } =
    prepareRoundAction(p2, p2RawAction, terrain, whySoDetails);
  const initChakra1 = p1Upkeep.initChakra;
  const initChakra2 = p2Upkeep.initChakra;
  const hasMist = room.field?.some(e=>e.label==='Туман') || terrain?.id === 'rain' || /дожд|туман/i.test(terrain?.name ?? '') ||
    [a1, a2].some(action => action.foundJutsu.some(j => j.id === 10));

  // 2. БАЗОВЫЕ И РЕЖИМНЫЕ СКОРОСТИ
  // =========================================================================
  if (!c1.baseSpeed) c1.baseSpeed = Number(c1.speed) || 24;
  if (!c2.baseSpeed) c2.baseSpeed = Number(c2.speed) || 24;
  let speed1 = injuredSpeed(c1);
  let speed2 = injuredSpeed(c2);

  const { bonusPercent: p1ModeSpeedBonus, modeNames: p1ModeNames } = computeFighterModeSpeedBuff(a1, a1.rawText.toLowerCase(), p1Upkeep.retainedModes, c1);
  const { bonusPercent: p2ModeSpeedBonus, modeNames: p2ModeNames } = computeFighterModeSpeedBuff(a2, a2.rawText.toLowerCase(), p2Upkeep.retainedModes, c2);

  // Применяем прибавку скорости от покровов
  if (p1ModeSpeedBonus !== 0) {
    speed1 = Math.round(speed1 * (1 + p1ModeSpeedBonus / 100));
  }
  if (p2ModeSpeedBonus !== 0) {
    speed2 = Math.round(speed2 * (1 + p2ModeSpeedBonus / 100));
  }

  // =========================================================================
  // 3. ВРЕМЯ РЕАКЦИИ И СИНЕРГЕТИЧЕСКИЙ ПОТОЛОК
  // =========================================================================
  const react1 = Number(c1.baseReaction) || Number(c1.reaction) || 160;
  const react2 = Number(c2.baseReaction) || Number(c2.reaction) || 160;
  if (!c1.baseReaction) c1.baseReaction = react1;
  if (!c2.baseReaction) c2.baseReaction = react2;

  const pred1 = resolveEffectivePredvidenie(c1, p1Upkeep.eyeDeactivated);
  const pred2 = resolveEffectivePredvidenie(c2, p2Upkeep.eyeDeactivated);

  const effReactSec1 = (react1 * (1 - pred1 / 100)) / 1000 * delayFactor(c1);
  const effReactSec2 = (react2 * (1 - pred2 / 100)) / 1000 * delayFactor(c2);

  // =========================================================================
  // 4. РАСЧЕТ ПЕРЕМЕЩЕНИЙ И ДИСТАНЦИЙ (Раздел 7 правил v0.3.3)
  // =========================================================================
  const move1 = calculateMovement(a1, speed1, currentDist);
  const move2 = calculateMovement(a2, speed2, currentDist);

  // =========================================================================
  // Проверка досягаемости после движения обоих участников.
  let p1CanReach = true;
  let p2CanReach = true;
  const p1PrimaryAttack = a1.primaryMelee || a1.primaryRanged;
  const p2PrimaryAttack = a2.primaryMelee || a2.primaryRanged;

  if (isTactical && p1PrimaryAttack && !p1JutsuFailed) {
    const reach1 = validateTechniqueReach({
      attackerName: p1.name,
      defenderName: p2.name,
      jutsu: p1PrimaryAttack,
      currentDist,
      attackerMove: move1,
      defenderMove: move2,
      hasMist,
      whySoDetails
    });
    p1CanReach = reach1.canReach;
  }

  if (isTactical && p2PrimaryAttack && !p2JutsuFailed) {
    const reach2 = validateTechniqueReach({
      attackerName: p2.name,
      defenderName: p1.name,
      jutsu: p2PrimaryAttack,
      currentDist,
      attackerMove: move2,
      defenderMove: move1,
      hasMist,
      whySoDetails
    });
    p2CanReach = reach2.canReach;
  }

  let newDistance = currentDist;
  let p1WoundDesc = 'Без повреждений';
  let p2WoundDesc = 'Без повреждений';
  let clashType = 'TACTICAL_MANEUVER';
  let p1ReactiveSpent = 0;
  let p2ReactiveSpent = 0;

  // =========================================================================
  // 7. ПРОВЕРКА ГЕНДЗЮЦУ В ЗАЯВКАХ
  // =========================================================================
  const p1Genjutsu = a1.foundJutsu.find(j => (j.category || '').includes('ГЕНДЗЮЦУ') || (j.tags || []).includes('[Г]') || j.id === 993 || (j.id >= 105 && j.id <= 113));
  const p2Genjutsu = a2.foundJutsu.find(j => (j.category || '').includes('ГЕНДЗЮЦУ') || (j.tags || []).includes('[Г]') || j.id === 993 || (j.id >= 105 && j.id <= 113));

  if (p1Genjutsu && p1CanReach && !p1JutsuFailed) {
    const genDef = evaluateTacticalDefense({
      defender: p2, defenderChar: c2, defenderCap: cap2, effReactSecDef: effReactSec2, predDef: pred2, speedDef: speed2,
      attacker: p1, attackerChar: c1, attackerCap: cap1, effReactSecAtk: effReactSec1, predAtk: pred1, speedAtk: speed1,
      incomingAttack: p1Genjutsu, attackType: 'GENJUTSU', currentDist, whySoDetails
    });
    p2ReactiveSpent += genDef.chakraSpent;
    if (genDef.defenderWound) p2WoundDesc = genDef.defenderWound;
    if (genDef.attackerWound) p1WoundDesc = genDef.attackerWound;
    if (genDef.narrativeNote) narrativeSnippets.push(genDef.narrativeNote);
  }

  if (p2Genjutsu && p2CanReach && !p2JutsuFailed) {
    const genDef = evaluateTacticalDefense({
      defender: p1, defenderChar: c1, defenderCap: cap1, effReactSecDef: effReactSec1, predDef: pred1, speedDef: speed1,
      attacker: p2, attackerChar: c2, attackerCap: cap2, effReactSecAtk: effReactSec2, predAtk: pred2, speedAtk: speed2,
      incomingAttack: p2Genjutsu, attackType: 'GENJUTSU', currentDist, whySoDetails
    });
    p1ReactiveSpent += genDef.chakraSpent;
    if (genDef.defenderWound) p1WoundDesc = genDef.defenderWound;
    if (genDef.attackerWound) p2WoundDesc = genDef.attackerWound;
    if (genDef.narrativeNote) narrativeSnippets.push(genDef.narrativeNote);
  }

  // =========================================================================
  // 8. СЦЕНАРИИ СТОЛКНОВЕНИЯ АТАК
  // =========================================================================
  const netClosing = move1.moveDistance + move2.moveDistance;
  const distAtContact = Math.max(0, currentDist - netClosing);
  const bothRush = (a1.isSprint || a1.primaryMelee) && (a2.isSprint || a2.primaryMelee);

  // СЦЕНАРИЙ А: ВСТРЕЧНЫЙ CLASH ДАЛЬНОБОЙНЫХ СНАРЯДОВ
  if (a1.primaryRanged && a2.primaryRanged && !p1JutsuFailed && !p2JutsuFailed && p1CanReach && p2CanReach) {
    clashType = 'RANGED_CLASH';
    const clashRes = resolveJutsuClash({
      p1, j1: a1.primaryRanged, c1,
      p2, j2: a2.primaryRanged, c2,
      terrain, whySoDetails
    });
    if (clashRes.p1Wound) p1WoundDesc = clashRes.p1Wound;
    if (clashRes.p2Wound) p2WoundDesc = clashRes.p2Wound;
    if (clashRes.narrative) narrativeSnippets.push(clashRes.narrative);
    newDistance = Math.max(0, currentDist - netClosing);
  }
  // СЦЕНАРИЙ Б: ВСТРЕЧНЫЙ CLASH В БЛИЖНЕМ БОЮ (РАСЕНГАН VS ТИДОРИ И Т.Д.)
  else if (a1.primaryMelee && a2.primaryMelee && !p1JutsuFailed && !p2JutsuFailed && distAtContact <= 3) {
    clashType = 'MELEE_CLASH';
    const clashRes = resolveJutsuClash({
      p1, j1: a1.primaryMelee, c1,
      p2, j2: a2.primaryMelee, c2,
      terrain, whySoDetails
    });
    if (clashRes.p1Wound) p1WoundDesc = clashRes.p1Wound;
    if (clashRes.p2Wound) p2WoundDesc = clashRes.p2Wound;
    if (clashRes.narrative) narrativeSnippets.push(clashRes.narrative);
    newDistance = Math.max(2, Math.min(distAtContact, 3));
  }
  // СЦЕНАРИЙ В: ОБОЮДНЫЙ РЫВОК / СБЛИЖЕНИЕ В БЛИЖНИЙ БОЙ
  else if (bothRush && distAtContact <= 3) {
    clashType = 'MELEE_ENGAGEMENT';
    const relSpeed = speed1 + speed2;
    const timeToMeet = (currentDist / relSpeed).toFixed(2);
    const meetDistFromP1 = Math.round(currentDist * (speed1 / relSpeed));

    whySoDetails.push(`Оба бойца срываются навстречу: ${p1.name} (${speed1} м/с) и ${p2.name} (${speed2} м/с). Относительная скорость: ${relSpeed} м/с. Время встречи: ${timeToMeet}с (точка контакта в ${meetDistFromP1}м от ${p1.name}).`);

    if (a2.primaryMelee && !p2JutsuFailed) {
      const defRes = evaluateTacticalDefense({
        defender: p1, defenderChar: c1, defenderCap: cap1, effReactSecDef: effReactSec1, predDef: pred1, speedDef: speed1,
        attacker: p2, attackerChar: c2, attackerCap: cap2, effReactSecAtk: effReactSec2, predAtk: pred2, speedAtk: speed2,
        incomingAttack: a2.primaryMelee, attackType: 'MELEE', currentDist: 1, deliverySec: Math.max(0.035, effReactSec2), whySoDetails
      });
      p1ReactiveSpent += defRes.chakraSpent;
      if (defRes.defenderWound) p1WoundDesc = defRes.defenderWound;
      if (defRes.attackerWound) p2WoundDesc = defRes.attackerWound;
      if (defRes.narrativeNote) narrativeSnippets.push(defRes.narrativeNote);
    }

    if (a1.primaryMelee && !p1JutsuFailed) {
      const defRes = evaluateTacticalDefense({
        defender: p2, defenderChar: c2, defenderCap: cap2, effReactSecDef: effReactSec2, predDef: pred2, speedDef: speed2,
        attacker: p1, attackerChar: c1, attackerCap: cap1, effReactSecAtk: effReactSec1, predAtk: pred1, speedAtk: speed1,
        incomingAttack: a1.primaryMelee, attackType: 'MELEE', currentDist: 1, deliverySec: Math.max(0.035, effReactSec1), whySoDetails
      });
      p2ReactiveSpent += defRes.chakraSpent;
      if (defRes.defenderWound) p2WoundDesc = defRes.defenderWound;
      if (defRes.attackerWound) p1WoundDesc = defRes.attackerWound;
      if (defRes.narrativeNote) narrativeSnippets.push(defRes.narrativeNote);
    }
    newDistance = Math.max(2, Math.min(distAtContact, 3));
  }
  // СЦЕНАРИЙ Г: АТАКА ПРОТИВ ЗАЩИТНОЙ ТЕХНИКИ / СТЕНЫ
  else if (p1PrimaryAttack && a2.primaryDefense && !p1JutsuFailed && p1CanReach) {
    clashType = 'ATTACK_VS_DEFENSE';
    const atkRank = RANK_VALUES[p1PrimaryAttack.rank] || 3;
    const defRank = RANK_VALUES[a2.primaryDefense.rank] || 2;
    let defBonus = 0;
    if (a2.detectedElement && ELEMENT_ADVANTAGES[a2.detectedElement] === a1.detectedElement) defBonus = 1;

    whySoDetails.push(`Атака «${p1PrimaryAttack.name}» (ранг ${p1PrimaryAttack.rank}=${atkRank}) против Защиты «${a2.primaryDefense.name}» (ранг ${a2.primaryDefense.rank}=${defRank}${defBonus ? ' +1 стихийное преимущество' : ''}).`);
    const effDef = defRank + defBonus;
    if (effDef >= atkRank) {
      whySoDetails.push(`Защита ${p2.name} полностью нейтрализует входящую атаку.`);
      narrativeSnippets.push(`Каменный/водяной щит «${a2.primaryDefense.name}» с монолитной надёжностью принимает удар «${p1PrimaryAttack.name}», полностью рассеивая кинетический импульс!`);
    } else {
      const rankDiff = atkRank - effDef;
      if (rankDiff === 1) {
        whySoDetails.push(`Атака превосходит защиту на 1 ранг: барьер разбит, удар доходит на 2 ранга слабее.`);
        p2WoundDesc = 'Легкие секущие ссадины сквозь треснувший барьер';
      } else if (rankDiff === 2) {
        whySoDetails.push(`Атака превосходит защиту на 2 ранга: барьер разбит, удар доходит на 1 ранг слабее.`);
        p2WoundDesc = `Ощутимый пробой от техники «${p1PrimaryAttack.name}» (на 1 ранг слабее)`;
      } else {
        whySoDetails.push(`Атака превосходит защиту на 3+ ранга: барьер сокрушен в пыль, полный урон.`);
        p2WoundDesc = `Тяжелое прямое попадание техники «${p1PrimaryAttack.name}» сквозь сокрушенный барьер`;
      }
    }
    newDistance = Math.max(5, currentDist - netClosing);
  } else if (p2PrimaryAttack && a1.primaryDefense && !p2JutsuFailed && p2CanReach) {
    clashType = 'ATTACK_VS_DEFENSE';
    const atkRank = RANK_VALUES[p2PrimaryAttack.rank] || 3;
    const defRank = RANK_VALUES[a1.primaryDefense.rank] || 2;
    let defBonus = 0;
    if (a1.detectedElement && ELEMENT_ADVANTAGES[a1.detectedElement] === a2.detectedElement) defBonus = 1;

    whySoDetails.push(`Атака «${p2PrimaryAttack.name}» (ранг ${p2PrimaryAttack.rank}=${atkRank}) против Защиты «${a1.primaryDefense.name}» (ранг ${a1.primaryDefense.rank}=${defRank}${defBonus ? ' +1 стихийное преимущество' : ''}).`);
    const effDef = defRank + defBonus;
    if (effDef >= atkRank) {
      whySoDetails.push(`Защита ${p1.name} полностью нейтрализует входящую атаку.`);
      narrativeSnippets.push(`Защитная преграда «${a1.primaryDefense.name}» выдерживает колоссальный натиск, гася атаку «${p2PrimaryAttack.name}»!`);
    } else {
      const rankDiff = atkRank - effDef;
      if (rankDiff === 1) {
        whySoDetails.push(`Атака превосходит защиту на 1 ранг: барьер разбит, удар доходит на 2 ранга слабее.`);
        p1WoundDesc = 'Легкие секущие ссадины сквозь треснувший барьер';
      } else if (rankDiff === 2) {
        whySoDetails.push(`Атака превосходит защиту на 2 ранга: барьер разбит, удар доходит на 1 ранг слабее.`);
        p1WoundDesc = `Ощутимый пробой от техники «${p2PrimaryAttack.name}» (на 1 ранг слабее)`;
      } else {
        whySoDetails.push(`Атака превосходит защиту на 3+ ранга: барьер сокрушен в пыль, полный урон.`);
        p1WoundDesc = `Тяжелое прямое попадание техники «${p2PrimaryAttack.name}» сквозь сокрушенный барьер`;
      }
    }
    newDistance = Math.max(5, currentDist - netClosing);
  }
  // СЦЕНАРИЙ Д: ОДНОСТОРОННИЕ АТАКИ, БАЛЛИСТИКА И РЕАКТИВНЫЕ ТАКТИЧЕСКИЕ ДЕЙСТВИЯ
  else {
    clashType = 'BALLISTIC_EVASION';

    // Атака P1
    if (p1PrimaryAttack && !p1JutsuFailed && p1CanReach) {
      if (a1.primaryRanged) {
        const defRes = evaluateTacticalDefense({
          defender: p2, defenderChar: c2, defenderCap: cap2, effReactSecDef: effReactSec2, predDef: pred2, speedDef: speed2,
          attacker: p1, attackerChar: c1, attackerCap: cap1, effReactSecAtk: effReactSec1, predAtk: pred1, speedAtk: speed1,
          incomingAttack: a1.primaryRanged, attackType: 'RANGED', currentDist, whySoDetails
        });
        p2ReactiveSpent += defRes.chakraSpent;
        if (defRes.defenderWound) p2WoundDesc = defRes.defenderWound;
        if (defRes.attackerWound) p1WoundDesc = defRes.attackerWound;
        if (defRes.narrativeNote) narrativeSnippets.push(defRes.narrativeNote);
      } else if (a1.primaryMelee) {
        const approachTime = currentDist / Math.max(1, speed1);
        const defRes = evaluateTacticalDefense({
          defender: p2, defenderChar: c2, defenderCap: cap2, effReactSecDef: effReactSec2, predDef: pred2, speedDef: speed2,
          attacker: p1, attackerChar: c1, attackerCap: cap1, effReactSecAtk: effReactSec1, predAtk: pred1, speedAtk: speed1,
          incomingAttack: a1.primaryMelee, attackType: 'MELEE', currentDist, deliverySec: approachTime, whySoDetails
        });
        p2ReactiveSpent += defRes.chakraSpent;
        if (defRes.defenderWound) p2WoundDesc = defRes.defenderWound;
        if (defRes.attackerWound) p1WoundDesc = defRes.attackerWound;
        if (defRes.narrativeNote) narrativeSnippets.push(defRes.narrativeNote);
      }
    }

    // Атака P2
    if (p2PrimaryAttack && !p2JutsuFailed && p2CanReach) {
      if (a2.primaryRanged) {
        const defRes = evaluateTacticalDefense({
          defender: p1, defenderChar: c1, defenderCap: cap1, effReactSecDef: effReactSec1, predDef: pred1, speedDef: speed1,
          attacker: p2, attackerChar: c2, attackerCap: cap2, effReactSecAtk: effReactSec2, predAtk: pred2, speedAtk: speed2,
          incomingAttack: a2.primaryRanged, attackType: 'RANGED', currentDist, whySoDetails
        });
        p1ReactiveSpent += defRes.chakraSpent;
        if (defRes.defenderWound) p1WoundDesc = defRes.defenderWound;
        if (defRes.attackerWound) p2WoundDesc = defRes.attackerWound;
        if (defRes.narrativeNote) narrativeSnippets.push(defRes.narrativeNote);
      } else if (a2.primaryMelee) {
        const approachTime = currentDist / Math.max(1, speed2);
        const defRes = evaluateTacticalDefense({
          defender: p1, defenderChar: c1, defenderCap: cap1, effReactSecDef: effReactSec1, predDef: pred1, speedDef: speed1,
          attacker: p2, attackerChar: c2, attackerCap: cap2, effReactSecAtk: effReactSec2, predAtk: pred2, speedAtk: speed2,
          incomingAttack: a2.primaryMelee, attackType: 'MELEE', currentDist, deliverySec: approachTime, whySoDetails
        });
        p1ReactiveSpent += defRes.chakraSpent;
        if (defRes.defenderWound) p1WoundDesc = defRes.defenderWound;
        if (defRes.attackerWound) p2WoundDesc = defRes.attackerWound;
        if (defRes.narrativeNote) narrativeSnippets.push(defRes.narrativeNote);
      }
    }

    newDistance = Math.max(0, currentDist - netClosing);
  }

  // =========================================================================
  // 9. ИТОГОВЫЙ РАСХОД ЧАКРЫ И ОБНОВЛЕНИЕ ПЕРСОНАЖЕЙ
  // =========================================================================
  const p1TotalSpent = p1Upkeep.totalUpkeep + p1JutsuSpent + p1ReactiveSpent;
  const p2TotalSpent = p2Upkeep.totalUpkeep + p2JutsuSpent + p2ReactiveSpent;

  let remainingChakra1 = applyRecovery(c1, a1, Math.max(0, initChakra1 - p1TotalSpent), whySoDetails);
  let remainingChakra2 = applyRecovery(c2, a2, Math.max(0, initChakra2 - p2TotalSpent), whySoDetails);

  // Восстановление обязательно и после рукопашного раунда с пустым резервом.
  if (!c1.incapacitated && Number(c1.chakraRegen) > 0) {
    remainingChakra1 = Math.min(c1.maxChakra || remainingChakra1 + Number(c1.chakraRegen), remainingChakra1 + Number(c1.chakraRegen));
  }
  if (!c2.incapacitated && Number(c2.chakraRegen) > 0) {
    remainingChakra2 = Math.min(c2.maxChakra || remainingChakra2 + Number(c2.chakraRegen), remainingChakra2 + Number(c2.chakraRegen));
  }

  const eye1Str = (c1.isEyeActive !== false && c1.eye && c1.eye.id !== 'none') ? `Глаза: ${c1.eye.name}` : null;
  const activeModes1Str = [eye1Str, ...p1ModeNames].filter(Boolean).join(' • ') || 'Базовое состояние';

  const eye2Str = (c2.isEyeActive !== false && c2.eye && c2.eye.id !== 'none') ? `Глаза: ${c2.eye.name}` : null;
  const activeModes2Str = [eye2Str, ...p2ModeNames].filter(Boolean).join(' • ') || 'Базовое состояние';

  const prior1=c1.wounds,prior2=c2.wounds;
  const hit1=locateWound(p1WoundDesc,p2PrimaryAttack,a2.rawText);
  const hit2=locateWound(p2WoundDesc,p1PrimaryAttack,a1.rawText);
  const lethal1 = !(c1.healingRounds>0) && fatalHit(hit1, p2PrimaryAttack);
  const lethal2 = !(c2.healingRounds>0) && fatalHit(hit2, p1PrimaryAttack);
  p1WoundDesc = applyHealing(c1, mergeWounds(c1.wounds, hit1));
  p2WoundDesc = applyHealing(c2, mergeWounds(c2.wounds, hit2));
  c1.speed = speed1;
  c1.reaction = Math.round(effReactSec1 * 1000);
  c1.wounds = p1WoundDesc;
  c1.activeModes = activeModes1Str;
  c1.chakra = remainingChakra1;
  c1.totalChakraSpent = (c1.totalChakraSpent || 0) + p1TotalSpent;

  c2.speed = speed2;
  c2.reaction = Math.round(effReactSec2 * 1000);
  c2.wounds = p2WoundDesc;
  c2.activeModes = activeModes2Str;
  c2.chakra = remainingChakra2;
  c2.totalChakraSpent = (c2.totalChakraSpent || 0) + p2TotalSpent;

  const isP1Exhausted = fatalWound(p1WoundDesc) || (lethal1 && p1WoundDesc !== "Без повреждений");
  const isP2Exhausted = fatalWound(p2WoundDesc) || (lethal2 && p2WoundDesc !== "Без повреждений");
  const isBattleOver = isP1Exhausted || isP2Exhausted;
  let winner = null;
  if (isBattleOver) {
    winner = isP1Exhausted && !isP2Exhausted ? p2.name : (isP2Exhausted && !isP1Exhausted ? p1.name : null);
  }

  // =========================================================================
  // 10. ГЕНЕРАЦИЯ КИНЕМАТОГРАФИЧНОГО ЛИТЕРАТУРНОГО СЮЖЕТА (1:1 ПО ЗОЛОТОМУ ЭТАЛОНУ)
  // =========================================================================
  if (isP1Exhausted) markDead(c1);
  if (isP2Exhausted) markDead(c2);
  const story = scene(room, [
    {player:p1,character:c1,priorWounds:prior1,newWound:hit1,parsed:a1,movement:move1,jutsuFailed:p1JutsuFailed,miss:!p1CanReach},
    {player:p2,character:c2,priorWounds:prior2,newWound:hit2,parsed:a2,movement:move2,jutsuFailed:p2JutsuFailed,miss:!p2CanReach}
  ], narrativeSnippets, newDistance, isBattleOver, winner);

  // КАНОНИЧНЫЙ СТАТУС-БЛОК ПО ОКОНЧАНИИ РАУНДА (Раздел 2 правил)
  const p1SpeedStatus = isTactical
    ? `Скорость ${speed1} м/с (бег ${speed1} м / шаг+удар ${speed1 / 2} м)`
    : `Скорость ${speed1} м/с`;
  const p2SpeedStatus = isTactical
    ? `Скорость ${speed2} м/с (бег ${speed2} м / шаг+удар ${speed2 / 2} м)`
    : `Скорость ${speed2} м/с`;

  const statusBlock = `════ ТЕКУЩИЙ СТАТУС БОЙЦОВ ПОСЛЕ РАУНДА ════
🥋 ${p1.name}: Чакра ${remainingChakra1.toLocaleString('ru-RU')} (потрачено в раунде: ${p1TotalSpent.toLocaleString('ru-RU')}, за бой: ${c1.totalChakraSpent.toLocaleString('ru-RU')}) / ${p1SpeedStatus} / Реакция ${Math.round(effReactSec1 * 1000)} мс (Предвидение ${pred1}%) / Ранения: ${c1.wounds} / Активные режимы и глаза: ${c1.activeModes}
🥋 ${p2.name}: Чакра ${remainingChakra2.toLocaleString('ru-RU')} (потрачено в раунде: ${p2TotalSpent.toLocaleString('ru-RU')}, за бой: ${c2.totalChakraSpent.toLocaleString('ru-RU')}) / ${p2SpeedStatus} / Реакция ${Math.round(effReactSec2 * 1000)} мс (Предвидение ${pred2}%) / Ранения: ${c2.wounds} / Активные режимы и глаза: ${c2.activeModes}
📏 Дистанция между бойцами: ${newDistance} метров.`;

  const fullNarrative = `${story}\n\n${statusBlock}`;
  const versionPrefix = isTactical ? '⚖ Почему так (Регламент 0.3.3 Тактический):' : '⚖ Почему так (Регламент 0.3.2 Базовый):';
  if (!whySoDetails.length) whySoDetails.push(`Манёвры и обычные действия. Дистанция ${currentDist} → ${newDistance} м.`);
  const whySoStr = `${versionPrefix} ${whySoDetails.join(' ')}`;

  return {
    narrative: fullNarrative,
    whySo: whySoStr,
    p1ChakraChange: -p1TotalSpent,
    p2ChakraChange: -p2TotalSpent,
    remainingChakra1,
    remainingChakra2,
    p1Wounds: c1.wounds,
    p2Wounds: c2.wounds,
    newDistance,
    isBattleOver,
    winner,
    engineApplied: true
  };
}

/**
 * Разрешение раунда командного боя 2v2 с точным расчетом тактических реакций [Р], [М], [Г]
 */
function resolve2v2TacticalBattle(room) {
  const players = Array.from(room.players.values());
  const blue = players.filter(p => p.team === 'blue');
  const red = players.filter(p => p.team === 'red');
  const blueTeam = blue.length > 0 ? blue : players.slice(0, 2);
  const redTeam = red.length > 0 ? red : players.slice(2, 4);

  const currentDist = Number(room?.distance ?? 35);
  const terrain = room.terrain || null;
  const isTactical = !String(room?.gameVersion || '0.3.3').includes('0.3.2');
  const chakraChanges = {};
  const wounds = {};
  const whySoList = [];
  const combatSnippets = [];


  const parsedPlayers = players.filter(p=>!p.character?.dead).map(p => {
    const act = room.pendingActions.get(p.id) || room.pendingActions.get(p.socketId) || 'маневрирует';

    const c = p.character || {};
    const { parsed, cap, upkeep: upkeepRes, spent: jutsuCost, failed: jutsuFailed } =
      prepareRoundAction(p, act, terrain, whySoList);
    const initChakra = upkeepRes.initChakra;

    if (p.character && !p.character.baseSpeed) p.character.baseSpeed = Number(p.character.speed) || 24;
    if (p.character && !p.character.baseReaction) p.character.baseReaction = Number(p.character.reaction) || 160;
    let speed = injuredSpeed(c);
    const react = Number(c.baseReaction) || 160;
    const pred = resolveEffectivePredvidenie(c, upkeepRes.eyeDeactivated);
    const effReactSec = (react * (1 - pred / 100)) / 1000 * delayFactor(c);

    // Учет покровов и режимов через единый хелпер
    const { bonusPercent: modeBonus, modeNames } = computeFighterModeSpeedBuff(parsed, parsed.rawText.toLowerCase(), upkeepRes.retainedModes, c);
    if (modeBonus !== 0) {
      speed = Math.round(speed * (1 + modeBonus / 100));
    }

    // Расчет перемещения
    const movement = calculateMovement(parsed, speed, currentDist);

    const eyeStr = (c.isEyeActive !== false && c.eye && c.eye.id !== 'none') ? `Глаза: ${c.eye.name}` : null;
    const activeModesStr = [eyeStr, ...modeNames].filter(Boolean).join(' • ') || 'Базовое состояние';

    return {
      player: p,
      character: c,
      act,
      parsed,
      cap,
      speed,
      react,
      pred,
      effReactSec,
      movement,
      initChakra,
      upkeep: upkeepRes.totalUpkeep,
      jutsuCost,
      reactiveSpent: 0,
      jutsuFailed,
      wound: 'В строю',
      activeModesStr
    };
  });

  // Реальное попарное разрешение столкновений команд (Синие vs Красные)
  const blueEntries = parsedPlayers.filter(e => blueTeam.includes(e.player));
  const redEntries = parsedPlayers.filter(e => redTeam.includes(e.player));
  const pairCount = Math.max(blueEntries.length, redEntries.length);

  for (let i = 0; i < pairCount; i++) {
    const b = blueEntries[i % blueEntries.length];
    const r = redEntries[i % redEntries.length];
    if (!b || !r) continue;

    const attack = (from, to) => {
      const jutsu = from.parsed.primaryMelee || from.parsed.primaryRanged;
      if (!jutsu || from.jutsuFailed || from.attacked) return null;
      from.attacked = true;
      if (isTactical && !validateTechniqueReach({
        attackerName: from.player.name, defenderName: to.player.name, jutsu, currentDist,
        attackerMove: from.movement, defenderMove: to.movement, hasMist: terrain?.id === 'rain' || room.field?.some(e=>e.label==='Туман'),
        whySoDetails: whySoList
      }).canReach) { from.miss = true; return null; }
      return jutsu;
    };
    const bAtk = attack(b, r);
    const rAtk = attack(r, b);

    if (bAtk && rAtk) {
      const clashRes = resolveJutsuClash({
        p1: b.player, j1: bAtk, c1: b.character,
        p2: r.player, j2: rAtk, c2: r.character,
        terrain, whySoDetails: whySoList
      });
      if (clashRes.p1Wound) b.wound = clashRes.p1Wound;
      if (clashRes.p2Wound) r.wound = clashRes.p2Wound;
      if (clashRes.narrative) combatSnippets.push(clashRes.narrative);
    } else if (bAtk) {
      const atkType = b.parsed.primaryMelee ? 'MELEE' : 'RANGED';
      const defRes = evaluateTacticalDefense({
        defender: r.player, defenderChar: r.character, defenderCap: r.cap,
        effReactSecDef: r.effReactSec, predDef: r.pred, speedDef: r.speed,
        attacker: b.player, attackerChar: b.character, attackerCap: b.cap,
        effReactSecAtk: b.effReactSec, predAtk: b.pred, speedAtk: b.speed,
        incomingAttack: bAtk, attackType: atkType, currentDist, whySoDetails: whySoList
      });
      r.reactiveSpent += defRes.chakraSpent || 0;
      defRes.defenderWound=locateWound(defRes.defenderWound,bAtk,b.act);
      if (defRes.defenderWound) { r.wound = mergeWounds(r.wound,defRes.defenderWound); r.lethal ||= fatalHit(defRes.defenderWound,bAtk); }
      if (defRes.attackerWound) b.wound = defRes.attackerWound;
      if (defRes.narrativeNote) combatSnippets.push(defRes.narrativeNote);
    } else if (rAtk) {
      const atkType = r.parsed.primaryMelee ? 'MELEE' : 'RANGED';
      const defRes = evaluateTacticalDefense({
        defender: b.player, defenderChar: b.character, defenderCap: b.cap,
        effReactSecDef: b.effReactSec, predDef: b.pred, speedDef: b.speed,
        attacker: r.player, attackerChar: r.character, attackerCap: r.cap,
        effReactSecAtk: r.effReactSec, predAtk: r.pred, speedAtk: r.speed,
        incomingAttack: rAtk, attackType: atkType, currentDist, whySoDetails: whySoList
      });
      b.reactiveSpent += defRes.chakraSpent || 0;
      defRes.defenderWound=locateWound(defRes.defenderWound,rAtk,r.act);
      if (defRes.defenderWound) { b.wound = mergeWounds(b.wound,defRes.defenderWound); b.lethal ||= fatalHit(defRes.defenderWound,rAtk); }
      if (defRes.attackerWound) r.wound = defRes.attackerWound;
      if (defRes.narrativeNote) combatSnippets.push(defRes.narrativeNote);
    }
  }

  // Финальный пересчёт чакры, регенерации и обновление статов в объектах character
  parsedPlayers.forEach(entry => {
    const p = entry.player;
    const totalRoundSpent = entry.upkeep + entry.jutsuCost + entry.reactiveSpent;
    let remainingChakra = applyRecovery(entry.character, entry.parsed, Math.max(0, entry.initChakra - totalRoundSpent), whySoList);
    if (!entry.character.incapacitated && Number(entry.character?.chakraRegen) > 0) {
      remainingChakra = Math.min(entry.character.maxChakra || remainingChakra + Number(entry.character.chakraRegen), remainingChakra + Number(entry.character.chakraRegen));
    }

    entry.priorWounds=entry.character.wounds;
    entry.newWound=entry.wound;
    if(entry.character.healingRounds>0) entry.lethal=false;
    entry.wound = applyHealing(entry.character, mergeWounds(entry.character?.wounds, entry.wound));
    entry.spent = totalRoundSpent;
    entry.remainingChakra = remainingChakra;

    if (p.character) {
      p.character.speed = entry.speed;
      p.character.reaction = Math.round(entry.effReactSec * 1000);
      p.character.activeModes = entry.activeModesStr;
      p.character.chakra = remainingChakra;
      p.character.wounds = entry.wound;
      p.character.totalChakraSpent = (p.character.totalChakraSpent || 0) + totalRoundSpent;
    }

    if (fatalWound(entry.wound) || (entry.lethal && entry.wound !== 'Без повреждений')) {
      markDead(entry.character);
      entry.wound = entry.character.wounds;
      entry.activeModesStr = 'Нет';
    }
    chakraChanges[p.name] = -totalRoundSpent;
    wounds[p.name] = entry.wound;
  });

  const blueAlive = parsedPlayers.filter(e => blueTeam.includes(e.player) && !e.character.dead);
  const redAlive = parsedPlayers.filter(e => redTeam.includes(e.player) && !e.character.dead);
  const isBattleOver = blueAlive.length === 0 || redAlive.length === 0;
  let winner = null;
  if (isBattleOver) {
    if (blueAlive.length > 0 && redAlive.length === 0) winner = 'Команда Синих';
    else if (redAlive.length > 0 && blueAlive.length === 0) winner = 'Команда Красных';
  }

  const avgClose = Math.round(parsedPlayers.reduce((sum, e) => sum + (e.movement.moveDistance || 0), 0) / Math.max(1, parsedPlayers.length));
  const newDistance = Math.max(0, currentDist - avgClose);

  const story = scene(room,parsedPlayers,combatSnippets,newDistance,isBattleOver,winner);

  // Каноничный статус-блок 2v2
  const statusRows = parsedPlayers.map(e => {
    const speedStr = isTactical
      ? `Скорость ${e.speed} м/с (бег ${e.speed} м / шаг+удар ${e.speed / 2} м)`
      : `Скорость ${e.speed} м/с`;
    return `🥋 ${e.player.name}: Чакра ${e.remainingChakra.toLocaleString('ru-RU')} (потрачено: ${e.spent.toLocaleString('ru-RU')}) / ${speedStr} / Реакция ${Math.round(e.effReactSec * 1000)} мс (Предвидение ${e.pred}%) / Ранения: ${e.wound} / Режимы: ${e.activeModesStr}`;
  }).join('\n');

  const statusBlock = `════ ТЕКУЩИЙ СТАТУС БОЙЦОВ ПОСЛЕ РАУНДА ════\n${statusRows}\n📏 Дистанция между командами: ${newDistance} метров.`;

  const narrative = `${story}\n\n${statusBlock}`;
  const versionHeader = isTactical ? '⚖ Почему так (Регламент 0.3.3 Тактический):' : '⚖ Почему так (Регламент 0.3.2 Базовый):';
  const whySo = `${versionHeader} Командный расчет (2v2). ${whySoList.join(' ')}`;

  const remainingChakraMap = {};
  parsedPlayers.forEach(e => {
    remainingChakraMap[e.player.name] = e.remainingChakra;
  });

  return {
    narrative,
    whySo,
    chakraChanges,
    remainingChakra: remainingChakraMap,
    wounds,
    p1ChakraChange: chakraChanges[players[0]?.name] || -20000,
    p2ChakraChange: chakraChanges[players[1]?.name] || -20000,
    newDistance,
    isBattleOver,
    winner,
    engineApplied: true
  };
}

/**
 * Прекалькуляция физических ограничений, баллистики и правил Раздела 7 (для ИИ-Ведущего)
 * Строго разделяет логику версии 0.3.2 (Базовая арена, формулы столкновений, без метровых классов)
 * и версии 0.3.3 (Точная тактическая физика, баллистика снарядов, классы [К][Б][С][Д][О], бег/шаг+удар).
 */
function precalculateTacticalPhysics({ room, p1, p2, p1Action, p2Action, gameVersion }) {
  const v = String(gameVersion || room?.gameVersion || '0.3.3').trim().toLowerCase();
  const effectiveVersion = (v.includes('0.3.2') || v.includes('base') || v.includes('базов')) ? '0.3.2' : '0.3.3';
  const isTactical = effectiveVersion === '0.3.3';
  const currentDist = Number(room?.distance ?? 30);

  const c1 = p1?.character || {};
  const c2 = p2?.character || {};

  const act1Text = p1Action || (room?.pendingActions?.get(p1?.id) || room?.pendingActions?.get(p1?.socketId)) || 'Бездействует';
  const act2Text = p2Action || (room?.pendingActions?.get(p2?.id) || room?.pendingActions?.get(p2?.socketId)) || 'Бездействует';

  const a1 = parseFullAction(act1Text, c1);
  const a2 = parseFullAction(act2Text, c2);

  // Оценка скоростей с учетом режимов
  let speed1 = Number(c1.speed) || Number(c1.baseSpeed) || 24;
  let speed2 = Number(c2.speed) || Number(c2.baseSpeed) || 24;

  const pred1 = resolveEffectivePredvidenie(c1, false);
  const pred2 = resolveEffectivePredvidenie(c2, false);
  const baseReact1 = Number(c1.baseReaction || c1.reaction || 150);
  const baseReact2 = Number(c2.baseReaction || c2.reaction || 150);
  const effReact1Ms = Math.round(baseReact1 * (1 - pred1 / 100));
  const effReact2Ms = Math.round(baseReact2 * (1 - pred2 / 100));
  const effReact1Sec = effReact1Ms / 1000;
  const effReact2Sec = effReact2Ms / 1000;

  const ratio1to2 = speed1 / Math.max(1, speed2);
  const ratio2to1 = speed2 / Math.max(1, speed1);

  const sprintDist1 = speed1;
  const sprintDist2 = speed2;
  const stepReach1 = speed1 / 2;
  const stepReach2 = speed2 / 2;

  // Правило 7.2.б (Тело)
  let rule72b = '';
  let canDodgeP1 = true;
  let canDodgeP2 = true;
  if (ratio1to2 > 2.0) {
    canDodgeP2 = false;
    rule72b = `🚨 ПРАВИЛО 7.2.б («ТЕЛО»): ${p1.name} быстрее ${p2.name} в ${ratio1to2.toFixed(2)} раз (> 2.0x, ${speed1} м/с против ${speed2} м/с)!
   Возможен блок или смягчение удара на ступень. Проверь условия специальных реакций.`;
  } else if (ratio2to1 > 2.0) {
    canDodgeP1 = false;
    rule72b = `🚨 ПРАВИЛО 7.2.б («ТЕЛО»): ${p2.name} быстрее ${p1.name} в ${ratio2to1.toFixed(2)} раз (> 2.0x, ${speed2} м/с против ${speed1} м/с)!
   Возможен блок или смягчение удара на ступень. Проверь условия специальных реакций.`;
  } else if (ratio1to2 >= 1.5) {
    rule72b = `⚠️ ПРАВИЛО 7.2.б («ТЕЛО»): ${p1.name} быстрее в ${ratio1to2.toFixed(2)} раз (1.5x–2.0x). Для ${p2.name} возможен ТОЛЬКО частичный уход с линии атаки с получением секущего скользящего урона!`;
  } else if (ratio2to1 >= 1.5) {
    rule72b = `⚠️ ПРАВИЛО 7.2.б («ТЕЛО»): ${p2.name} быстрее в ${ratio2to1.toFixed(2)} раз (1.5x–2.0x). Для ${p1.name} возможен ТОЛЬКО частичный уход с линии атаки с получением секущего скользящего урона!`;
  } else {
    rule72b = `✅ ПРАВИЛО 7.2.б («ТЕЛО»): Соотношение скоростей (${ratio1to2 >= 1 ? ratio1to2.toFixed(2) : ratio2to1.toFixed(2)}x < 1.5x). Полное физическое уклонение возможно при достаточной реакции.`;
  }

  // Правило 7.2.а (Нервы)
  let rule72a = '';
  const timeAppr1Ms = Math.round((currentDist / Math.max(1, speed1)) * 1000);
  const timeAppr2Ms = Math.round((currentDist / Math.max(1, speed2)) * 1000);

  if (currentDist <= 3) {
    if (effReact1Ms < effReact2Ms) {
      rule72a = `🚨 ПРАВИЛО 7.2.а («НЕРВЫ» В БЛИЖНЕМ БОЮ ДО 3М): Реакция ${p1.name} (${effReact1Ms}мс) быстрее реакции ${p2.name} (${effReact2Ms}мс).
   Удар ${p1.name} наносится ДО того, как нервный импульс ${p2.name} достигнет мышц! ${p2.name} не успевает отреагировать обычной техникой.`;
    } else if (effReact2Ms < effReact1Ms) {
      rule72a = `🚨 ПРАВИЛО 7.2.а («НЕРВЫ» В БЛИЖНЕМ БОЮ ДО 3М): Реакция ${p2.name} (${effReact2Ms}мс) быстрее реакции ${p1.name} (${effReact1Ms}мс).
   Удар ${p2.name} наносится ДО того, как нервный импульс ${p1.name} достигнет мышц! ${p1.name} не успевает отреагировать обычной техникой.`;
    } else {
      rule72a = `⚖ ПРАВИЛО 7.2.а («НЕРВЫ» В БЛИЖНЕМ БОЮ ДО 3М): Реакции бойцов равны (${effReact1Ms}мс). Синхронный контакт/размен.`;
    }
  } else {
    let lines = [];
    if (effReact2Ms > timeAppr1Ms) {
      lines.push(`🚨 ПРАВИЛО 7.2.а («НЕРВЫ» НА ДИСТАНЦИИ): При рывке ${p1.name} время сближения (${timeAppr1Ms}мс) МЕНЬШЕ реакции ${p2.name} (${effReact2Ms}мс). ${p2.name} НЕ УСПЕВАЕТ среагировать!`);
    }
    if (effReact1Ms > timeAppr2Ms) {
      lines.push(`🚨 ПРАВИЛО 7.2.а («НЕРВЫ» НА ДИСТАНЦИИ): При рывке ${p2.name} время сближения (${timeAppr2Ms}мс) МЕНЬШЕ реакции ${p1.name} (${effReact1Ms}мс). ${p1.name} НЕ УСПЕВАЕТ среагировать!`);
    }
    if (lines.length === 0) {
      lines.push(`✅ ПРАВИЛО 7.2.а («НЕРВЫ» НА ДИСТАНЦИИ): Время сближения рывком (${timeAppr1Ms}мс / ${timeAppr2Ms}мс) превышает время реакции обоих бойцов (${effReact1Ms}мс / ${effReact2Ms}мс). Бойцы успевают увидеть начало движения.`);
    }
    rule72a = lines.join('\n');
  }

  // Правило погони (0.3.3)
  let pursuitRule = '';
  if (ratio1to2 >= 1.5) {
    pursuitRule = `🏃 ПРАВИЛО ПОГОНИ И ОТРЫВА (Раздел 7, п. 6): Скорость ${p1.name} в ${ratio1to2.toFixed(2)}x выше. ${p1.name} сам решает, навязать контакт или разорвать дистанцию. ${p2.name} не может убежать или оторваться!`;
  } else if (ratio2to1 >= 1.5) {
    pursuitRule = `🏃 ПРАВИЛО ПОГОНИ И ОТРЫВА (Раздел 7, п. 6): Скорость ${p2.name} в ${ratio2to1.toFixed(2)}x выше. ${p2.name} сам решает, навязать контакт или разорвать дистанцию. ${p1.name} не может убежать или оторваться!`;
  } else {
    pursuitRule = `🏃 ПРАВИЛО ПОГОНИ И ОТРЫВА: Разница скоростей менее 1.5x — инициатива перемещения паритетная.`;
  }

  // Расчет баллистики и классов дальности техник (0.3.3)
  const jutsuDetails = [];
  const checkJutsuForFighter = (fighterName, targetName, actions, speedSelf, speedTarget, effReactTargetSec, reachSelf, sprintSelf) => {
    const attacks = [...actions.meleeAttacks, ...actions.rangedAttacks, ...actions.foundJutsu.filter(j => j.id !== 1 && j.id !== 4)];
    const uniqueAttacks = [];
    const seen = new Set();
    for (const at of attacks) {
      if (!seen.has(at.id)) {
        seen.add(at.id);
        uniqueAttacks.push(at);
      }
    }

    uniqueAttacks.forEach(j => {
      const rangeInfo = getJutsuRangeInfo(j);
      const projSpeed = getJutsuProjectileSpeed(j, j.element);
      const isOutOfRange = currentDist > rangeInfo.maxDistance;

      if (rangeInfo.tag === '[К]') {
        if (isOutOfRange) {
          const distAfterStep = Math.max(0, currentDist - reachSelf);
          if (distAfterStep > rangeInfo.maxDistance) {
            jutsuDetails.push(`• ${fighterName} заявляет контактную атаку «${j.name}» (Класс [К], контакт <= ${rangeInfo.maxDistance}м):
  ❌ ЦЕЛЬ ВНЕ ДОСЯГАЕМОСТИ! Дистанция: ${currentDist}м. Шаг+удар ${fighterName} покрывает ${reachSelf}м (Скорость ÷ 2), дистанция в момент удара: ${distAfterStep}м > ${rangeInfo.maxDistance}м (цель вне [К]!).
  ВЕРДИКТ: Техника СТРОГО ПРОМАХИВАЕТСЯ или СРЫВАЕТСЯ! Полный спринт (${sprintSelf}м) расходует действие и не позволяет применить дзюцу!`);
          } else {
            jutsuDetails.push(`• ${fighterName} заявляет контактную атаку «${j.name}» (Класс [К], контакт <= ${rangeInfo.maxDistance}м) с дистанции ${currentDist}м: сближение шагом+ударом (${reachSelf}м) позволяет войти в контакт (дистанция ${distAfterStep}м <= 3м).`);
          }
        } else {
          jutsuDetails.push(`• ${fighterName} применяет «${j.name}» (Класс [К], контакт <= ${rangeInfo.maxDistance}м): цель в зоне прямого контакта (${currentDist}м <= 3м). Удар мгновенный.`);
        }
      } else if (rangeInfo.tag === '[Я]') {
        jutsuDetails.push(`• ${fighterName} активирует «${j.name}» (Класс [Я], на себя / зона / поле боя).`);
      } else {
        if (isOutOfRange) {
          jutsuDetails.push(`• ${fighterName} применяет «${j.name}» (Класс ${rangeInfo.tag}, дальность <= ${rangeInfo.maxDistance}м):
  ❌ ЦЕЛЬ ВНЕ ДАЛЬНОСТИ! Дистанция ${currentDist}м > ${rangeInfo.maxDistance}м. ВЕРДИКТ: Техника СТРОГО ПРОМАХИВАЕТСЯ или СРЫВАЕТСЯ (урон 0)!`);
        } else {
          const evasionCheck = evaluateProjectileEvasion({
            distance: currentDist,
            projectileSpeed: projSpeed,
            defenderReactionSec: effReactTargetSec,
            defenderSpeed: speedTarget,
            evasionDistance: 1.0,
            isSpatialReaction: false
          });

          jutsuDetails.push(`• ${fighterName} запускает «${j.name}» (Класс ${rangeInfo.tag}, скорость техники: ${projSpeed} м/с):
  🎯 БАЛЛИСТИКА: Время подлёта = ${currentDist}м / ${projSpeed} м/с = ${evasionCheck.flightTime.toFixed(3)}с (${evasionCheck.flightTimeMs}мс).
  Реакция цели ${targetName} = ${evasionCheck.reactionMs}мс + Время уклонения телом (${speedTarget} м/с) = ${evasionCheck.dodgeTimeMs}мс (Всего: ${evasionCheck.totalEvadeTimeMs}мс).
  ВЕРДИКТ: ${evasionCheck.canEvade 
    ? `Время подлёта (${evasionCheck.flightTimeMs}мс) > (Реакция + Уклонение, ${evasionCheck.totalEvadeTimeMs}мс) — ${targetName} успевает среагировать. Проверь соотношение скоростей.`
    : `Уход на 1 м под вопросом. Проверь реакцию, блок и доступные специальные техники.`}`);
        }
      }
    });
  };

  if (isTactical) {
    checkJutsuForFighter(p1.name, p2.name, a1, speed1, speed2, effReact2Sec, stepReach1, sprintDist1);
    checkJutsuForFighter(p2.name, p1.name, a2, speed2, speed1, effReact1Sec, stepReach2, sprintDist2);
  }

  let promptBlock = '';
  if (isTactical) {
    promptBlock = `=== ⚡ СТРОГИЙ ФИЗИЧЕСКИЙ ВЕРДИКТ РАЗДЕЛА 7 (РЕГЛАМЕНТ 0.3.3 ТАКТИЧЕСКИЙ) ===
- Точная боевая дистанция: ${currentDist} метров.
- Физическая Скорость и мобильность бойцов (1 раунд ≈ 3с, 1 действие ≈ 1с):
  * ${p1.name}: Скорость ${speed1} м/с | Бег: ${sprintDist1} м/действие | Шаг+удар: ${stepReach1} м/действие | Эффективная Реакция: ${effReact1Ms} мс (${effReact1Sec.toFixed(3)}с, Предвидение ${pred1}%)
  * ${p2.name}: Скорость ${speed2} м/с | Бег: ${sprintDist2} м/действие | Шаг+удар: ${stepReach2} м/действие | Эффективная Реакция: ${effReact2Ms} мс (${effReact2Sec.toFixed(3)}с, Предвидение ${pred2}%)

ТОЧНЫЙ РАСЧЕТ ДАЛЬНОСТЕЙ И БАЛЛИСТИКИ В ЭТОМ РАУНДЕ:
${jutsuDetails.length > 0 ? jutsuDetails.join('\n') : '• Бойцы заявили маневрирование/базовые перемещения.'}

ОБЯЗАТЕЛЬНЫЕ ФИЗИЧЕСКИЕ ЗАКОНЫ РАЗДЕЛА 7 (КАТЕГОРИЧЕСКИ НЕЛЬЗЯ НАРУШАТЬ):
1. ${rule72b}
2. ${rule72a}
3. ${pursuitRule}
4. КЛАССЫ ДАЛЬНОСТИ:
   - [К] Контакт: <= 3м
   - [Б] Ближняя: <= 10м
   - [С] Средняя: <= 25м
   - [Д] Дальняя: <= 40м
   - [О] В пределах видимости: <= 50м
   - [Я] На себя / вокруг себя / на местности. Радиус определяется описанием техники.
5. ПЕРЕМЕЩЕНИЕ И ДОСЯГАЕМОСТЬ:
   - Спринт: перемещение = Скорость * 1.0 (расходует 1 действие, каст дзюцу невозможен, если не указано иное).
   - Шаг + Удар: перемещение = Скорость * 0.5. Если атакующий на 20м со скоростью 30 м/с делает шаг+удар, макс. сближение 15м (дистанция становится 5м, всё ещё вне [К]!).
   - Если техника объявлена вне досягаемости — техника СТРОГО ПРОМАХИВАЕТСЯ или СРЫВАЕТСЯ (урон 0).
6. СКОРОСТИ СНАРЯДОВ ДЛЯ ВРЕМЕНИ ПОДЛЁТА:
   - Молния: 80 м/с
   - Ветер: 60 м/с
   - Огонь: 35 м/с
   - Вода: 25 м/с
   - Земля: 15 м/с
   - Метательное оружие (кунаи / сюрикены): 40 м/с
   - Фокусное возгорание Аматерасу: 30 м/с
   - Контактный бой [К]: мгновенно
7. БАЛЛИСТИКА И ПРАВИЛО УКЛОНЕНИЯ:
   - Время подлёта = Дистанция / Скорость снаряда.
   - Сначала сравни время подлёта с эффективной реакцией. Затем сравни скорости бойцов. Учитывай возможность блока, площадь действия и специальные реакции.`;
  } else {
    promptBlock = `=== ⚡ СТРОГИЙ СУДЕЙСКИЙ ВЕРДИКТ РАЗДЕЛА 7 (РЕГЛАМЕНТ 0.3.2 БАЗОВЫЙ) ===
- Физическая Скорость бойцов: ${p1.name} = ${speed1} м/с | ${p2.name} = ${speed2} м/с.
- Эффективная Реакция: ${p1.name} = ${effReact1Ms} мс (Предвидение ${pred1}%) | ${p2.name} = ${effReact2Ms} мс (Предвидение ${pred2}%).
- Боевая дистанция арены: ${currentDist}м.

ОБЯЗАТЕЛЬНЫЕ ПРАВИЛА РАЗРЕШЕНИЯ БОЯ РАЗДЕЛА 7 (КАТЕГОРИЧЕСКИ НЕЛЬЗЯ НАРУШАТЬ):
1. ${rule72b}
2. ${rule72a}
3. СТОЛКНОВЕНИЕ ТЕХНИК (CLASH):
   Применяй формулу прямых встречных столкновений:
   - Шаг 1: D=1, C=2, B=3, A=4, S=5.
   - Шаг 2: Сила = РангЧисло × (1 + все % усиления − все % ослабления), стихийное преимущество +50% своей технике и ОДНОВРЕМЕННО -25% технике противника по кругу.
   - Шаг 3: Разница сил >= 1.0 — полный пробой; 0.4–1.0 — частичный прорыв (-1 ранг); < 0.4 — взаимное гашение со взрывом/дезориентацией.
4. РАНГИ ЗАЩИТЫ:
   Защита блокирует атаки до своего ранга включительно. Если ранг атаки выше:
   - на +1 — защита ломается, удар доходит на 2 ранга слабее;
   - на +2 — защита ломается, удар доходит на 1 ранг слабее;
   - на +3 и больше — защита ломается, удар доходит полностью.
5. АРЕННЫЙ РЕЖИМ 0.3.2:
   В данном режиме используются каноничные принципы базового баланса без жестких метровых классов [К]/[Б]/[С]/[Д]/[О] и без отображения формул бега/шага в статусе!`;
  }

  return {
    gameVersion: effectiveVersion,
    isTactical,
    currentDist,
    speed1,
    speed2,
    ratio1to2,
    ratio2to1,
    effReact1Ms,
    effReact2Ms,
    sprintDist1,
    sprintDist2,
    stepReach1,
    stepReach2,
    canDodgeP1,
    canDodgeP2,
    rule72a,
    rule72b,
    pursuitRule,
    jutsuDetails,
    promptBlock
  };
}

const isUzumakiClan = (c) => {
  const clanStr = String(c?.clan || '').toLowerCase();
  return clanStr.includes('удзумаки') || clanStr.includes('узумаки');
};

const JUTSU_REQUIREMENTS = {
  12: { text: 'Требует в сборке №217 (Открытие Врат)', check: (c, ids) => ids.includes(217), intraArsenal: true },
  98: { text: 'Требует предрасположенность к Огню И Ветру', check: (c) => (c?.elements || []).includes('Огонь') && (c?.elements || []).includes('Ветер') },
  99: { text: 'Требует предрасположенность к Воде И Молнии', check: (c) => (c?.elements || []).includes('Вода') && (c?.elements || []).includes('Молния') },
  100: { text: 'Требует предрасположенность к Земле И Огню', check: (c) => (c?.elements || []).includes('Земля') && (c?.elements || []).includes('Огонь') },
  101: { text: 'Требует предрасположенность к Земле И Огню', check: (c) => (c?.elements || []).includes('Земля') && (c?.elements || []).includes('Огонь') },
  102: { text: 'Требует предрасположенность к Ветру И Молнии', check: (c) => (c?.elements || []).includes('Ветер') && (c?.elements || []).includes('Молния') },
  103: { text: 'Требует предрасположенность к Воде И Земле', check: (c) => (c?.elements || []).includes('Вода') && (c?.elements || []).includes('Земля') },
  104: { text: 'Требует предрасположенность минимум к 2 стихиям', check: (c) => (c?.elements || []).length >= 2 },
  144: { text: 'Требует клан Удзумаки в родословной', check: (c) => isUzumakiClan(c) },
  167: { text: 'Требует клан Хьюга в родословной', check: (c) => (c?.clan || '').toLowerCase().includes('хьюга') },
  168: { text: 'Требует клан Учиха в родословной', check: (c) => (c?.clan || '').toLowerCase().includes('учиха') },
  169: { text: 'Требует клан Удзумаки в родословной', check: (c) => isUzumakiClan(c) },
  172: { text: 'Требует клан Хьюга в родословной', check: (c) => (c?.clan || '').toLowerCase().includes('хьюга') },
  173: { text: 'Требует клан Учиха в родословной', check: (c) => (c?.clan || '').toLowerCase().includes('учиха') },
  174: { text: 'Требует клан Удзумаки в родословной', check: (c) => isUzumakiClan(c) },
  216: { text: 'Требует предрасположенность к Молнии', check: (c) => (c?.elements || []).includes('Молния') },
  221: { text: 'Требует в сборке №138 (Марионеточный призыв)', check: (c, ids) => ids.includes(138), intraArsenal: true },
  222: { text: 'Требует в сборке №10 (Скрывающий туман)', check: (c, ids) => ids.includes(10), intraArsenal: true },
  223: { text: 'Требует предрасположенность хотя бы к 1 стихии', check: (c) => (c?.elements || []).length >= 1 },
  232: { text: 'Требует предрасположенность хотя бы к 1 стихии', check: (c) => (c?.elements || []).length >= 1 },
  238: { text: 'Требует минимум 2 додзюцу одновременно', check: (c) => Boolean(c?.eye?.isMultiEye || (Array.isArray(c?.eye?.activeEyes) && c.eye.activeEyes.length >= 2)) }
};

function validateArsenalPrerequisites(character, selectedJutsuIds) {
  const validIds = [];
  const rejected = [];
  const uniqueIds = [];
  // 250 и 251 — внутренние номера двух ненумерованных техник из раздела 6.
  for (const id of new Set((Array.isArray(selectedJutsuIds) ? selectedJutsuIds : []).map(Number))) {
    let reason;
    if (!Number.isInteger(id) || id < 1 || id > 251) reason = 'Неизвестный номер техники';
    else if (id >= 177 && id <= 182) reason = 'Кеккей Генкай выдаётся автоматически, не занимает слот';
    else if (id === 249) reason = 'Хёроган выдан всем и не занимает слот';
    else if (uniqueIds.length >= 30) reason = 'Не более 30 техник';
    if (reason) rejected.push({ id, reason });
    else uniqueIds.push(id);
  }

  for (const id of uniqueIds) {
    const req = JUTSU_REQUIREMENTS[id];
    // Если character еще не сгенерирован (подтверждение в лобби), проверяем только внутриарсенальные зависимости
    if (req && (character || req.intraArsenal) && !req.check(character, uniqueIds)) {
      rejected.push({ id, reason: req.text });
    } else {
      validIds.push(id);
    }
  }

  return { validIds, rejected };
}

function delayFactor(c){return 1+(c.health?.delay||0)/100;}
function injuredSpeed(c){return Math.round((Number(c.baseSpeed)||24)*(100-(c.health?.slow||0)))/100;}
function previewAction(player,text,terrain){
  const warnings=[];
  const {parsed,upkeep,cost,failed}=prepareRoundAction(structuredClone(player),text,terrain,warnings);
  const reasons=warnings.filter(t=>/отклонена|недоступны|концентрацию|допускается|НЕДОСТАТОК|доступна при/i.test(t));
  if(!parsed.foundJutsu.length && /#\d/.test(text) && !reasons.length && !failed)reasons.push('Проверьте номер техники.');
  return {cost,upkeep:upkeep.totalUpkeep,available:upkeep.reserveAfterUpkeep,failed:failed||!!reasons.length,warnings:reasons,names:parsed.foundJutsu.map(j=>j.name)};
}
module.exports = {
  previewAction,
  ALL_JUTSU,
  PROJECTILE_SPEEDS,
  RANGE_LIMITS,
  RANGE_CLASSES,
  ELEMENT_ADVANTAGES,
  RANK_VALUES,
  JUTSU_REQUIREMENTS,
  validateArsenalPrerequisites,
  getRangeClassByDistance,
  getJutsuRangeInfo,
  getJutsuProjectileSpeed,
  calculateDodgeTime,
  calculateProjectileFlightTime,
  evaluateProjectileEvasion,
  calculateMovement,
  validateTechniqueReach,
  getTerrainBonus,
  getTerrainCostModifier,
  calculateJutsuClashPower,
  resolveJutsuClash,
  processRoundStartUpkeep,
  precalculateTacticalPhysics,
  classifyJutsu,
  parseFullAction,
  calculateJutsuCost,
  getFighterTacticalCapabilities,
  evaluateTacticalDefense,
  resolve1v1TacticalBattle,
  resolve2v2TacticalBattle
};
