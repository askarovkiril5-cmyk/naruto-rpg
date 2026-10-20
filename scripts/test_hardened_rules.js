const {
  resolve1v1TacticalBattle,
  evaluateTacticalDefense,
  getFighterTacticalCapabilities,
  validateArsenalPrerequisites,
  ALL_JUTSU
} = require('../server/tacticalCombatEngine');

console.log('=== ЗАПУСК ПРОВЕРОЧНЫХ ТЕСТОВ СТРОГИХ ПРАВИЛ 0.3.2 И 0.3.3 ===\n');

let passedTests = 0;
let totalTests = 0;

function assert(condition, testName) {
  totalTests++;
  if (condition) {
    console.log(`[PASS] ${testName}`);
    passedTests++;
  } else {
    console.error(`[FAIL] ${testName}`);
  }
}

// -----------------------------------------------------------------------------
// ТЕСТ 1: БЛИЦ И ПРАВИЛО 7.2.б (75 м/с и 39 мс против 34 м/с и 220 мс)
// Кирилл: «почему персонаж со скоростью в 34м/с и реакцией 220мс спокойно реагирует на 75м/с и реакции 39мс?»
// Проверяем: защитник имеет #1 Каварими и #7 Сюнсин. При ratio = 75/34 = 2.21x >= 2.0x уклонение и Каварими ЗАПРЕЩЕНЫ!
// -----------------------------------------------------------------------------
console.log('--- ТЕСТ 1: Блиц и запрет уклонения / Каварими (75 м/с vs 34 м/с) ---');
const attacker1 = {
  name: 'Блиц-Атакующий',
  character: {
    clan: 'Учиха',
    speed: 75,
    baseSpeed: 75,
    reaction: 39,
    baseReaction: 39,
    predvidenie: 0,
    chakra: 100000
  }
};
const defender1 = {
  name: 'Медленный-Защитник',
  character: {
    clan: 'Коноха',
    speed: 34,
    baseSpeed: 34,
    reaction: 220,
    baseReaction: 220,
    predvidenie: 0,
    chakra: 100000
  },
  selectedJutsuIds: [1, 7, 229] // Каварими (#1), Сюнсин (#7), Стальной прием (#229)
};

const capDef1 = getFighterTacticalCapabilities(defender1, defender1.character, { modes: [], foundJutsu: [] });
const defRes1 = evaluateTacticalDefense({
  defender: defender1,
  defenderChar: defender1.character,
  defenderCap: capDef1,
  effReactSecDef: 0.22,
  predDef: 0,
  speedDef: 34,
  attacker: attacker1,
  attackerChar: attacker1.character,
  attackerCap: { reactiveCounter: [], reactiveMobility: [], genjutsuCounter: [], allAvailable: [] },
  effReactSecAtk: 0.039,
  predAtk: 0,
  speedAtk: 75,
  incomingAttack: { id: 34, name: 'Прыжок-атака', rank: 'B', category: 'ТАЙДЗЮЦУ' },
  attackType: 'MELEE',
  currentDist: 2,
  deliverySec: 0.039,
  whySoDetails: []
});

assert(defRes1.defended === false, 'Блиц 75 м/с против 34 м/с: defended === false (уклонение запрещено)');
assert(defRes1.mobilityTriggered === null, 'Блиц: #1 Каварими не спасает тело от блица >= 2.0x');
assert(defRes1.counterTriggered === null, 'Блиц: физические парирования не срабатывают');
assert(defRes1.defenderWound && defRes1.defenderWound.includes('Тяжелое'), 'Блиц: зафиксировано прямое тяжелое ранение');

// -----------------------------------------------------------------------------
// ТЕСТ 2: ТЕХНИКА [К] ВНЕ ДОСЯГАЕМОСТИ (Расенган с 35 метров без спринта)
// -----------------------------------------------------------------------------
console.log('\n--- ТЕСТ 2: Проверка досягаемости [К] (Расенган с 35м) ---');
const room2 = {
  gameVersion: '0.3.3',
  distance: 35,
  terrain: { id: 'valley', name: 'Долина Завершения' }
};
const p1_reach = {
  name: 'Наруто',
  character: { clan: 'Удзумаки', speed: 20, baseSpeed: 20, reaction: 160, baseReaction: 160, chakra: 100000 },
  selectedJutsuIds: [6] // Расенган [К]
};
const p2_reach = {
  name: 'Саске',
  character: { clan: 'Учиха', speed: 22, baseSpeed: 22, reaction: 150, baseReaction: 150, chakra: 100000 },
  selectedJutsuIds: [7]
};

const battleRes2 = resolve1v1TacticalBattle(room2, p1_reach, p2_reach, 'Применяю Расенган', 'Стоит на месте');
assert(battleRes2.whySo.includes('ВНЕ ДОСЯГАЕМОСТИ'), 'Расенган с 35м: цель вне зоны досягаемости техники [К]');
assert(p2_reach.character.wounds === 'Без повреждений', 'Расенган с 35м: Саске не получает урона');
assert(battleRes2.newDistance > 3, 'Расенган с 35м: итоговая дистанция осталась больше 3м');

// -----------------------------------------------------------------------------
// ТЕСТ 3: ИСТОЩЕНИЕ ЧАКРЫ (Попытка применить A-ранг при недостатке резерва)
// -----------------------------------------------------------------------------
console.log('\n--- ТЕСТ 3: Срыв техники при нехватке чакры ---');
const room3 = {
  gameVersion: '0.3.3',
  distance: 10,
  terrain: { id: 'valley', name: 'Долина Завершения' }
};
const p1_exhaust = {
  name: 'Истощенный Ниндзя',
  character: { clan: 'Коноха', speed: 20, baseSpeed: 20, reaction: 160, baseReaction: 160, chakra: 3000 }, // 3 000 чакры
  selectedJutsuIds: [89] // Режущий поток (15 000 чакры)
};
const p2_target = {
  name: 'Оппонент',
  character: { clan: 'Коноха', speed: 20, baseSpeed: 20, reaction: 160, baseReaction: 160, chakra: 50000 },
  selectedJutsuIds: []
};

const battleRes3 = resolve1v1TacticalBattle(room3, p1_exhaust, p2_target, 'Использую Режущий поток (#89)', 'Ожидает');
assert(battleRes3.whySo.includes('НЕДОСТАТОК ЧАКРЫ') || battleRes3.whySo.includes('гаснут'), 'Техника стоимостью 15 000 срывается при 3 000 чакры');
assert(p2_target.character.wounds === 'Без повреждений', 'Оппонент не получает повреждений от сорванной техники');

// -----------------------------------------------------------------------------
// ТЕСТ 4: ОТСУТСТВИЕ МУТАЦИИ БАЗОВЫХ СТАТОВ ЗА 5 РАУНДОВ
// -----------------------------------------------------------------------------
console.log('\n--- ТЕСТ 4: Стабильность baseReaction и baseSpeed на протяжении 5 раундов ---');
const room4 = {
  gameVersion: '0.3.3',
  distance: 20,
  terrain: { id: 'forest', name: 'Лес Конохи' }
};
const p1_multi = {
  name: 'Шиноби-Тестер',
  character: { clan: 'Учиха', speed: 25, baseSpeed: 25, reaction: 150, baseReaction: 150, predvidenie: 40, chakra: 200000 },
  selectedJutsuIds: [1]
};
const p2_multi = {
  name: 'Спарринг-Партнер',
  character: { clan: 'Хьюга', speed: 24, baseSpeed: 24, reaction: 160, baseReaction: 160, predvidenie: 30, chakra: 200000 },
  selectedJutsuIds: [1]
};

for (let r = 1; r <= 5; r++) {
  resolve1v1TacticalBattle(room4, p1_multi, p2_multi, 'Маневрирует', 'Маневрирует');
}

assert(p1_multi.character.baseReaction === 150, 'baseReaction p1 строго сохранен как 150мс после 5 раундов');
assert(p1_multi.character.baseSpeed === 25, 'baseSpeed p1 строго сохранен как 25 м/с после 5 раундов');
assert(p1_multi.character.reaction === 90, 'Динамическая реакция p1 = 150 * (1 - 0.4) = 90мс (без экспоненциального затухания)');

// -----------------------------------------------------------------------------
// ТЕСТ 5: КАНОНИЧНЫЙ ИММУНИТЕТ К ЦУКУЁМИ
// -----------------------------------------------------------------------------
console.log('\n--- ТЕСТ 5: Иммунитет к Цукуёми (ВМШ / Риннеган / Бьякуган) vs обычный боец ---');
const emsDefender = {
  name: 'Саске ВМШ',
  character: { eye: { id: 'ems', name: 'Вечный Мангёкё Шаринган' }, chakra: 100000 }
};
const byakuganDefender = {
  name: 'Неджи',
  character: { eye: { id: 'byakugan', name: 'Бьякуган' }, chakra: 100000 }
};
const regularDefender = {
  name: 'Обычный Шиноби',
  character: { eye: { id: 'none', name: 'Без додзюцу' }, chakra: 100000 },
  selectedJutsuIds: [4, 230] // Имеет Кай (#4) и Разрыв иллюзии (#230)
};
const capReg = getFighterTacticalCapabilities(regularDefender, regularDefender.character, { modes: [], foundJutsu: [] });

const resEms = evaluateTacticalDefense({
  defender: emsDefender, defenderChar: emsDefender.character, defenderCap: { reactiveCounter: [], reactiveMobility: [], genjutsuCounter: [] },
  effReactSecDef: 0.05, predDef: 60, speedDef: 30,
  attacker: { name: 'Итачи' }, attackerChar: {}, attackerCap: {}, effReactSecAtk: 0.04, predAtk: 60, speedAtk: 30,
  incomingAttack: { id: 993, name: 'Цукуёми', rank: 'S' }, attackType: 'GENJUTSU', whySoDetails: []
});
assert(resEms.defended === true, 'ВМШ: 100% иммунитет к Цукуёми');

const resByakugan = evaluateTacticalDefense({
  defender: byakuganDefender, defenderChar: byakuganDefender.character, defenderCap: { reactiveCounter: [], reactiveMobility: [], genjutsuCounter: [] },
  effReactSecDef: 0.08, predDef: 30, speedDef: 25,
  attacker: { name: 'Итачи' }, attackerChar: {}, attackerCap: {}, effReactSecAtk: 0.04, predAtk: 60, speedAtk: 30,
  incomingAttack: { id: 993, name: 'Цукуёми', rank: 'S' }, attackType: 'GENJUTSU', whySoDetails: []
});
assert(resByakugan.defended === true, 'Бьякуган: избегает взгляда Цукуёми через 360° обзор');

const resReg = evaluateTacticalDefense({
  defender: regularDefender, defenderChar: regularDefender.character, defenderCap: capReg,
  effReactSecDef: 0.15, predDef: 0, speedDef: 20,
  attacker: { name: 'Итачи' }, attackerChar: {}, attackerCap: {}, effReactSecAtk: 0.04, predAtk: 60, speedAtk: 30,
  incomingAttack: { id: 993, name: 'Цукуёми', rank: 'S' }, attackType: 'GENJUTSU', whySoDetails: []
});
assert(resReg.defended === false, 'Обычный боец с Кай (#4) и #230: Цукуёми НЕ снимается, получает ментальный коллапс');

// -----------------------------------------------------------------------------
// ТЕСТ 6: ВАЛИДАЦИЯ ТРЕБОВАНИЙ АРСЕНАЛА
// -----------------------------------------------------------------------------
console.log('\n--- ТЕСТ 6: Валидация требований арсенала техники ---');
const charNoLightning = { clan: 'Коноха', elements: ['Огонь'] };
const valRes = validateArsenalPrerequisites(charNoLightning, [216, 144, 6]); // 216 требует Молнию, 144 требует Удзумаки, 6 (Расенган) общедоступен
assert(!valRes.validIds.includes(216), 'Райтон но Ёрой (#216) отклонен для персонажа без Молнии');
assert(!valRes.validIds.includes(144), 'Цепи чакры (#144) отклонены для персонажа не из клана Удзумаки');
assert(valRes.validIds.includes(6), 'Расенган (#6) разрешен');
assert(valRes.rejected.length === 2, 'Зафиксировано ровно 2 отклонения');

console.log(`\n========================================`);
console.log(`ИТОГ ТЕСТИРОВАНИЯ: ${passedTests}/${totalTests} тестов успешно пройдено!`);
console.log(`========================================`);
