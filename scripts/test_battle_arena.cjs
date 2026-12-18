const path = require('node:path');
const assert = require('node:assert/strict');
const {buildSync, transformSync} = require('../client/node_modules/esbuild');
const source = path.resolve(__dirname, '../client/src');
transformSync(require('node:fs').readFileSync(path.join(source,'App.jsx'),'utf8'), {loader:'jsx'});
const bundle = buildSync({
  stdin:{resolveDir:source, loader:'jsx', contents:`
    import React from 'react';
    import { renderToStaticMarkup } from 'react-dom/server';
    import BattleArena from './components/BattleArena';
    const messages = [{type:'system',text:'Участник подключён'}, {type:'gm',authorName:'ИИ Ведущий (Раунд 1)',text:'Туман'},
      {type:'opponent',team:'red',authorName:'Враг',text:'Огонь'}, {type:'player',team:'blue',text:'Защита'}];
    export function render(props) {
      return renderToStaticMarkup(<BattleArena round={1} count={26} connected text="Приём" messages={messages}
        formatTime={()=> '13:15'} {...props}/>);
    }
  `},platform:'node',bundle:true,write:false,loader:{'.css':'empty'}
}).outputFiles[0].text;
const mod = {exports:{}};
new Function('module','exports','require',bundle)(mod,mod.exports,require);
const {render} = mod.exports;
const initial = render({});
for (const label of ['Участник подключён','Вердикт · Раунд 1','Огонь','Защита','Синие','Красные','Туман','13:15','Добрать до 30','Скрытый ход','5/1500']) {
  assert.ok(initial.includes(label),label);
}
assert.match(render({count:30}),/Подтвердить/);
assert.match(render({sealed:true, canUnlock:true}),/Изменить/);
assert.match(render({messages:[]}),/Арена готова/);
for (const props of [{locked:true},{connected:false},{thinking:true},{pairing:true},{text:' '},{text:'a'.repeat(1501)}]) {
  assert.match(render(props), /type="submit" disabled/);
}
assert.doesNotMatch(initial,/type="submit" disabled/);
const finished = render({finished:true,scores:[{playerId:'p',name:'Игрок', xpGain:150,isWinner:true}]});
assert.match(finished,/Летопись боя/);
assert.match(finished,/\+150/);
assert.doesNotMatch(finished,/<textarea/);
const status = render({messages:[{type:'gm', text:'Ветер\n════ ТЕКУЩИЙ СТАТУС БОЙЦОВ ПОСЛЕ РАУНДА ════\n🥋 Боец А\n📏 Дистанция 15 м\n⚖ Почему так: Уклонение'}]});
for (const label of ['Ветер', 'Состояние бойцов', 'Боец А', 'Дистанция 15 м', 'Почему так', 'Уклонение']) assert.ok(status.includes(label), label);
console.log('Battle arena UI states OK');
const rich = render({messages:[
  {type:'gm',text:'*Погода* — **Туман**'},
  {type:'system',text:'Шиноби • Арсенал 30/30 — 1, 3, 5'}
]});
assert.ok(rich.includes('<em>Погода</em> — <strong>Туман</strong>'));
assert.ok(rich.includes('<summary>Шиноби • Арсенал 30/30</summary>1, 3, 5'));
