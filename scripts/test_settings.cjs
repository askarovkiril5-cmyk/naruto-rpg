const path=require('node:path');
const fs=require('node:fs');
const assert=require('node:assert/strict');
const client=path.resolve(__dirname,'../client');
const entry=path.join(client,'src/components/SettingsModal.jsx');
// Render each tab without a display, audio device, network request or saved account.
const code=fs.readFileSync(entry,'utf8').replace("useState('theme')","useState(globalThis.initialPage)");
const bundle=require('../client/node_modules/esbuild').buildSync({
  stdin:{resolveDir:path.dirname(entry),loader:'jsx',contents:code+`
    import { renderToStaticMarkup } from 'react-dom/server';
    export function preview(initialPage){
      globalThis.initialPage=initialPage;
      return renderToStaticMarkup(<SettingsModal isOpen onClose={()=>{}} backendUrl="https://example.org"/>);
    }
  `},
  platform:'node',bundle:true,write:false,define:{'import.meta.env':'{"DEV":true}'}
}).outputFiles[0].text;
const mod={exports:{}};
new Function('module','exports','require','document','globalThis',bundle)(mod,mod.exports,require,{},{});
for (const [page,marker] of Object.entries({
  theme:'Плотность панелей',sound:'Озвучка техник',music:'Список треков',chat:'Цвета сообщений',network:'Сервер игры'
})){
 const html=mod.exports.preview(page);
 assert.ok(html.includes(marker),page);
 assert.equal((html.match(/aria-controls="prefs-content"/g)||[]).length,5);
 assert.equal((html.match(/class="prefs-page"/g)||[]).length,1);
 assert.match(html,/Сохранить/);
 assert.match(html,/Сбросить оформление/);
 assert.doesNotMatch(html,/undefined|NaN/);
 if(page==='theme') {
   assert.equal((html.match(/loading="lazy"/g)||[]).length,mod.exports.PRESET_WALLPAPERS.length);
   assert.match(html,/Во весь экран/);
   assert.match(html,/type="file"/);
 }
 if(page==='music'){
   assert.match(html,/Повелитель демонов 2099 — Hollow/);
   assert.doesNotMatch(html,/<iframe/);
 }
 if(page==='music')assert.doesNotMatch(html,/Добавить аудио|Заменить запись|type="file"/);
 if(page==='chat')assert.equal((html.match(/type="color"/g)||[]).length,3);
 if(page==='network')assert.match(html,/example.org/);
 console.log(page,'OK');
}
