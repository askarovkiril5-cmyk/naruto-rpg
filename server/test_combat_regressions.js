const { test } = require('node:test');
const assert = require('node:assert/strict');
const rules = require('./rulesManager');
const ai = require('./aiController');
const engine = require('./tacticalCombatEngine');
const { formatCanonicalMarkdownCard } = require('./fighterCardFormatter');
const { BOTS, cloneBotCharacter } = require('./botCharacters');

function player(id, chakra = 100000) {
  return {
    id, socketId: 's-' + id, name: 'Имя ' + id, team: id % 2 ? 'blue' : 'red',
    character: {
      maxChakra: 200000, chakra, chakraRegen: 5000, baseSpeed: 21, speed: 21,
      baseReaction: 200, reaction: 200, elements: ['Молния'], predvidenie: 0
    },
    selectedJutsuIds: [216, 250, 35]
  };
}

function battle(count = 2) {
  const players = Array.from({ length: count }, (_, idx) => player(idx + 1));
  return {
    gameVersion: '0.3.3', distance: 0, roundNumber: 1, activeModel: 'offline-tactical',
    battleMode: count === 4 ? '2v2' : '1v1',
    players: new Map(players.map(p => [p.id, p])),
    pendingActions: new Map(players.map(p => [p.id, 'Держу позицию ' + p.id]))
  };
}

test('Два полных каталога, без подмены ошибки другой версией', () => {
  for (const version of ['0.3.2', '0.3.3']) {
    const full = rules.getRulesContent(version);
    assert.equal(rules.validateRuleFileContent(version, full).valid, true);
    assert.equal(rules.validateRuleFileContent(version, full.replace(/^248\..*$/m, '')).valid, false);
    assert.equal(rules.validateRuleFileContent(version, full.split('СКРЫТАЯ ПОДГОТОВКА:')[0]).valid, false);
    const room = { ...battle(), gameVersion: version, customSystemPrompt: 'Подмена' };
    const { systemPrompt, userPrompt } = ai.buildRoundPrompts(room);
    assert.equal(systemPrompt, full);
    assert.equal(userPrompt.includes('бег 21 м / шаг+удар 10.5 м'), version === '0.3.3');
    assert.equal(formatCanonicalMarkdownCard(player(1), 'blue', version).includes('шаг+удар 10.5 м'), version === '0.3.3');
  }
  assert.throws(() => rules.getRulesContent('0.3.30'));
  assert.throws(() => rules.saveNewRuleFile('bad.txt', 'bad'));
});

test('Одинаковые имена и текст без подписей в 2v2 привязаны к слотам', () => {
  const room = battle(4);
  room.players.get(2).name = room.players.get(1).name;
  room.pendingActions.set(2, 'Наблюдаю\nза соперником');
  const { userPrompt } = ai.buildRoundPrompts(room);
  assert.match(userPrompt, /Наблюдаю\\nза соперником/);
  assert.match(userPrompt, /"p4ChakraChange"/);
  const result = { narrative: 'Бой', whySo: 'Расчёт', isBattleOver: false, newDistance: 0 };
  for (let i = 1; i <= 4; i++) {
    result['p' + i + 'ChakraChange'] = -1000 * i;
    result['p' + i + 'Wounds'] = 'В строю';
  }
  ai.applyExternalVerdict(result, Array.from(room.players.values()), true);
  assert.deepEqual([...room.players.values()].map(p => p.character.chakra), [104000, 103000, 102000, 101000]);
});

test('Невалидный вердикт не меняет ни одного участника, регенерация начисляется один раз', () => {
  const players = [player(1, 0), player(2)];
  const result = {
    narrative: 'Раунд', whySo: 'Расчёт', isBattleOver: false, newDistance: 0, engineApplied: true,
    p1ChakraChange: 0, p2ChakraChange: -15000, p1Wounds: 'Нет', p2Wounds: 'Нет',
    fighterStates: [{ speed: 18 }, { speed: -1 }]
  };
  assert.throws(() => ai.applyExternalVerdict(result, players, false));
  assert.equal(players[0].character.chakra, 0);
  result.fighterStates[1].speed = 25;
  ai.applyExternalVerdict(result, players, false);
  assert.deepEqual(players.map(p => p.character.chakra), [5000, 90000]);
  assert.deepEqual(players.map(p => p.character.speed), [18, 25]);
});

test('Действия без чакры не обнуляют бой и не дают бесплатного режима', async () => {
  for (const count of [2, 4]) {
    const room = battle(count);
    room.players.forEach(p => { p.character.chakra = 0; });
    room.pendingActions.set(1, '#216');
    const result = await ai.resolveRound(room);
    assert.equal(result.isFinished, false);
    assert.equal(result.distance, 0);
    assert.doesNotMatch(result.p1Updated.activeModes, /Райтон/);
    assert.equal(result.p1Updated.chakra, 5000);
    assert.equal(result.p2Updated.chakra, 5000);
  }
});

test('Кеккей Генкай и предметы не входят в 30 слотов, ненумерованные навыки доступны', () => {
  const { validIds, rejected } = engine.validateArsenalPrerequisites(player(1).character, [1, 1, 177, 182, 249, 250, 251, 252]);
  assert.deepEqual(validIds, [1, 250, 251]);
  assert.equal(rejected.length, 4);
  assert.deepEqual(engine.parseFullAction('1. Бегу. 2. #94').foundJutsu.map(j => j.id), [94]);
  assert.equal(engine.calculateJutsuCost({ element: 'Огонь', cost: 10000 }, player(1).character), 12500);
});

test('Отказ от автоматических реакций и ограничения арсенала', () => {
  const p = player(1);
  p.selectedJutsuIds = [1, 225];
  const cap = engine.getFighterTacticalCapabilities(p, p.character, engine.parseFullAction('Берегу чакру'));
  assert.equal(cap.reactiveCounter.length + cap.reactiveMobility.length, 0);
  const result = engine.resolve1v1TacticalBattle(battle(), p, player(2), '#35', 'Жду');
  assert.match(result.whySo, /в арсенале нет/);
  assert.equal(p.character.totalChakraSpent, 0);
});

test('Хёроган доступен без слота и учитывается однократно', () => {
  const p = player(1);
  const opponent = player(2);
  engine.resolve1v1TacticalBattle(battle(), p, opponent, 'Хёроган', 'Жду');
  assert.equal(p.character.chakra, 135000);
  const repeat = engine.resolve1v1TacticalBattle(battle(), p, opponent, '#249', 'Жду');
  assert.equal(repeat.winner, opponent.name);
});

test('Все встроенные соперники предоставляют Мастеру карточки и действия', () => {
  for (const bot of Object.values(BOTS)) {
    const room = battle();
    const p = room.players.get(2);
    Object.assign(p, { character: cloneBotCharacter(bot), selectedJutsuIds: [], isBot: true, name: bot.name });
    const action = bot.generateAction(1, 25);
    room.pendingActions.set(p.id, action);
    const { userPrompt } = ai.buildRoundPrompts(room);
    assert.ok(userPrompt.includes(JSON.stringify(action)));
    assert.ok(p.character.autoJutsu.length);
    assert.ok(p.character.autoJutsu.every(j => userPrompt.includes(j.name)));
  }
});
test('Отступление без имени увеличивает дистанцию', () => {
  const parsed = engine.parseFullAction('Отступаю к деревьям и наблюдаю за противником.');
  assert.ok(engine.calculateMovement(parsed, 24, 40).moveDistance < 0);
  for (const text of ['Не отступаю назад', 'Не отпрыгиваю', 'Не увеличиваю дистанцию', 'Не делаю отскок']) {
    assert.equal(engine.parseFullAction(text).isRetreat, false, text);
  }
  const room = battle();
  room.distance = 40;
  for (const text of ['Отступаю к деревьям', 'Не отхожу сразу, затем отпрыгиваю назад', '1) Отхожу']) {
    const result = engine.resolve1v1TacticalBattle(room, player(1), player(2), text, 'Жду');
    assert.equal(result.newDistance, 50.5, text);
  }
});

test('Смертельный удар S-ранга требует попадания. Слова о победе не дают урона', async () => {
  for(const version of ['0.3.2','0.3.3']){
    const room=battle();
    room.gameVersion=version;
    const first=room.players.get(1);
    first.selectedJutsuIds=[96];
    first.character.chakra=200000;
    first.character.speed=first.character.baseSpeed=100;
    room.pendingActions.set(1,'Объявляю, что соперник погиб');
    assert.equal((await ai.resolveRound(room)).isFinished,false);
    room.pendingActions.set(1,'#96');
    room.pendingActions.set(2,'Отказываюсь от автоматических реакций');
    const hit=await ai.resolveRound(room);
    assert.equal(hit.winner,first.name);
    assert.equal(room.players.get(2).character.dead,true);
    assert.match(hit.narrative,/Двойной Расенган/);
    assert.match(hit.narrative,/Имя 2 погибает/);
  }
});
test('В 2×2 погибший не получает ход, расход и восстановление. Бой продолжается', async ()=>{
  const room=battle(4);
  room.players.get(1).character.wounds='Смертельное ранение';
  const first=await ai.resolveRound(room);
  assert.equal(first.isFinished,false);
  const corpse=room.players.get(1).character;
  assert.equal(corpse.dead,true);
  const snapshot=structuredClone(corpse);
  room.roundNumber++;
  room.pendingActions.set(1,'Хёроган');
  room.players.get(3).character.wounds='Смертельная травма';
  const last=await ai.resolveRound(room);
  assert.equal(last.winner,'Команда Красных');
  assert.equal(last.revealedActions.length,3);
  assert.deepEqual(corpse,snapshot);
});
test('Синхронная гибель завершает бой вничью',async()=>{
  const room=battle();
  for(const p of room.players.values())p.character.wounds='Смертельное ранение';
  const result=await ai.resolveRound(room);
  assert.ok(result.isFinished);
  assert.match(result.narrative,/Ничья/);
});
test('Мастер не может оживить участника или закончить бой при двух живых командах',()=>{
  const players=[...battle(4).players.values()];
  const v={narrative:'Бой',whySo:'Разбор',newDistance:5,isBattleOver:false,winner:null,
    fighterStates:[{dead:true},{dead:false},{dead:false},{dead:false}]};
  for(let i=1;i<=4;i++){v['p'+i+'ChakraChange']=0;v['p'+i+'Wounds']=i===1?'Гибель':'Нет';}
  ai.applyExternalVerdict(v,players,true);
  assert.ok(players[0].character.dead);
  v.fighterStates[0].dead=false;
  assert.throws(()=>ai.applyExternalVerdict(v,players,true));
  v.fighterStates[0].dead=true;
  v.isBattleOver=true;v.winner='Команда Красных';
  assert.throws(()=>ai.applyExternalVerdict(v,players,true));
});

test('Критическая травма руки и два тяжёлых попадания не запрещают одноручные печати',async()=>{
  const room=battle();
  const p=room.players.get(1);
  p.character.wounds='Критическое ранение, оторвана левая рука • Тяжелое прямое попадание • Тяжелое прямое попадание';
  room.pendingActions.set(1,'Правой рукой складываю печати #35');
  const res=await ai.resolveRound(room);
  assert.equal(res.isFinished,false);
  assert.ok(p.character.totalChakraSpent>0);
  assert.match(res.narrative,/единственной руки/);
  assert.match(p.character.wounds,/левая рука/);
});

test('Подтверждённое попадание по руке сохраняет бой и печати следующего раунда',async()=>{
  const room=battle();
  const p=room.players.get(1);
  p.selectedJutsuIds=[50]; p.character.chakra=200000;
  room.pendingActions.set(1,'#50 в левую руку');
  room.pendingActions.set(2,'Стою');
  const first=await ai.resolveRound(room);
  assert.equal(first.isFinished,false);
  assert.match(first.p2Updated.wounds,/утрачена левая рука/);
  room.roundNumber=2;
  room.pendingActions.set(1,'Наблюдаю');
  room.pendingActions.set(2,'Складываю печати правой рукой #35');
  const next=await ai.resolveRound(room);
  assert.match(next.narrative,/единственной руки/);
  assert.ok(next.p2Updated.totalChakraSpent>0);
});
const state=require('./battleState');
test('Проверка хода не тратит чакру и учитывает арсенал',()=>{
  const p=player(1),before=structuredClone(p);
  assert.ok(engine.previewAction(p,'#35').cost>0);
  assert.ok(engine.previewAction(p,'#50').failed);
  assert.deepEqual(p,before);
});
test('Повторные раны, шок и перевязка сохраняют локализацию травмы',()=>{
  const wound='Критическая травма, утрачена левая рука';
  const c={wounds:wound};
  state.advance(c,'',1);
  assert.equal(c.health.blood,88);
  c.wounds+=' • Тяжёлое ранение, правая нога';
  state.advance(c,wound,2);
  assert.ok(c.health.shock&&c.health.slow&&c.health.delay);
  c.dressedThisRound=true;
  state.advance(c,c.wounds,3);
  assert.equal(c.health.bleed,0);
  assert.equal(c.health.blood,76);
  assert.equal(c.health.damage.leftArm,3);
  c.restoredThisRound=true;
  state.advance(c,c.wounds,4);
  assert.equal(c.health.blood,91);
  assert.equal(c.health.damage.leftArm,3);
});
test('Кровопотеря у обоих соперников завершает бой ничьей',()=>{
  const room=battle(),ps=[...room.players.values()],result={narrative:''};
  for(const p of ps)p.character.health={blood:5,bleed:5,pain:10};
  state.conclude(room,ps,ps,new Map(),result,true);
  assert.equal(result.winner,'Ничья');
  assert.ok(result.isBattleOver&&ps.every(p=>p.character.dead));
});
test('Туман рассеивается, при повторной игре история разделяется',()=>{
  const room=battle(),ps=[...room.players.values()],result={narrative:''};
  state.begin(room);
  const id=state.frame(room).matchId;
  ps[0].character.played=[{id:10},{id:69}];
  state.conclude(room,ps,ps,new Map(),result,true);
  assert.equal(room.field.length,2);
  room.roundNumber=3;
  ps[0].character.played=[];
  state.conclude(room,ps,ps,new Map(),result,true);
  assert.deepEqual(room.field.map(e=>e.label),['Укрытие']);
  state.begin(room);
  assert.notEqual(id,state.frame(room).matchId);
  assert.deepEqual(room.field,[]);
});

test('Эффект финала определяется решающим попаданием, даже в грозу',()=>{
  const room=battle();
  for(const [name,effect] of [['Гокакю но дзюцу','fire'],['Расен Сюрикен','wind'],['Кирин','lightning'],['Дорю Хэки (грязевая стена)','earth'],['Бакусуй Сёха (взрывная волна)','water'],['Удар ногой','melee']]){
    assert.equal(state.frame(room,'Вспыхнула молния. После удара техники «'+name+'» колени подламываются.').effect,effect);
  }
});
