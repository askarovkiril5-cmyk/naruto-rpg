const assert = require('node:assert/strict');
const path = require('node:path');
const bundle = require('../client/node_modules/esbuild').buildSync({
  stdin:{resolveDir:path.resolve(__dirname,'../client/src'),loader:'jsx',contents:`
    import React from 'react';
    import {renderToStaticMarkup} from 'react-dom/server';
    import Book from './components/JutsuBookModal';
    import Arsenal from './components/MyArsenalModal';
    import data from './data/jutsuData.json';
    export * from './utils/techniques';
    export {data};
    export function preview(arsenal,props) {
      const Page = arsenal ? Arsenal : Book;
      return renderToStaticMarkup(<Page isOpen allJutsu={data} {...props}/>);
    }
  `},platform:'node',bundle:true,write:false,define:{'import.meta.env':'{"DEV":true}'}
}).outputFiles[0].text;
const mod={exports:{}};
new Function('module','exports','require','document','globalThis',bundle)(mod,mod.exports,require,{},{});
const {editLoadout,findTechniques,indexTechniques,defaults,categoryFilters,preview,data}=mod.exports;
const ids=Array.from({length:30},(_,i)=>i+1);
assert.equal(editLoadout(ids,40),ids);
assert.deepEqual(editLoadout(ids,40,3),[1,2,40,...ids.slice(3)]);
assert.equal(editLoadout(ids,1,3),ids);
assert.equal(editLoadout(ids,40,37),ids);
assert.equal(editLoadout(ids,1).length,29);
for (const n of [177,178,179,180,181,182,249]) assert.deepEqual(editLoadout([],n),[]);
assert.deepEqual(editLoadout([250],251),[250,251]);
for (const version of ['0.3.2','0.3.3']) {
  const items=indexTechniques(data,version);
  const find=patch=>findTechniques(items,{...defaults,...patch},ids,[4,5],false);
  assert.equal(find({scope:'selected'}).length,30);
  assert.equal(find({scope:'free'}).length,214);
  assert.deepEqual(find({query:'№4 Кай',starred:true}).map(j=>j.id),[4]);
  assert.equal(find({query:'#1'}).length,1);
  for(const f of categoryFilters) assert.ok(find({category:f.value}).length,f.label);
  assert.deepEqual(find({query:'серьезное ранение',category:'МЕДИЦИН'}).map(j=>j.id),[127,145,147,152]);
  assert.ok(!items.find(j=>j.id===50).treatment.length);
  for(const arsenal of [true,false]){
    const html=preview(arsenal,{selectedJutsuIds:[145,151,152],gameVersion:version,viewMode:'DRAWER'});
    assert.ok(html.includes('Частично лечит «B — серьёзное ранение»'));
    assert.ok(html.includes('Стабилизирует «S — критическое ранение»'));
    assert.ok(html.includes('Полностью лечит «B — серьёзное ранение»'));
  }
  const prices=find({sort:'asc'}).map(j=>j.price??Infinity);
  assert.deepEqual(prices,[...prices].sort((a,b)=>a-b));
}
const book=preview(false,{selectedJutsuIds:ids});
assert.equal((book.match(/<article/g)||[]).length,251);
assert.ok(book.includes('Заменить'));
const drawer=preview(true,{selectedJutsuIds:ids,viewMode:'DRAWER',isArsenalLocked:true});
assert.ok(drawer.includes('<aside') && drawer.includes('В ход') && !drawer.includes('Убрать из арсенала'));
assert.equal((drawer.match(/<article/g)||[]).length,30);
assert.ok(preview(true,{}).includes('Арсенал пока пуст'));
assert.ok(!preview(false,{isArsenalLocked:true}).includes('В арсенал<'));
console.log('OK: selection, replacement, both rule versions, filters, book, locked drawer and empty arsenal');
