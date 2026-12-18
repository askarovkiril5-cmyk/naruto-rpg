// Run with node scripts/test_relic_renderer.cjs after installing client deps.
// Exercise all fallback sizes without starting an Electron session or a server.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const client = path.resolve(__dirname, '../client');
const imageDecoder = require('../client/node_modules/pngjs').PNG;
const bundle = require('../client/node_modules/esbuild').buildSync({
  stdin:{resolveDir:client, loader:'jsx',contents:`
    import React from 'react';
    import {renderToStaticMarkup as render} from 'react-dom/server';
    import AvatarDrawer from './src/components/AvatarFrameSelectorModal';
    import EmblemDrawer from './src/components/common/ClanEmblemFullscreenModal';
    import {PLAYER_FRAMES} from './src/data/playerFramesData';
    export {getPlayerFrameById} from './src/data/playerFramesData';
    export {openings} from './src/data/frameOpenings.mjs';
    export const legends=PLAYER_FRAMES.filter(f=>f.category==='legends');
    export const elements=PLAYER_FRAMES.filter(f=>f.category==='elements');
    import {CLAN_EMBLEMS} from './src/data/clanEmblemsData';
    import {Frame3D, ClanEmblem3D} from './src/components/common/Artifact3D';
    import Glass, {MANGEKYO_LIST} from './src/components/GlassSharinganOrb';
    import {DOJUTSU_FAMILIES_META} from './src/components/EyeActivationOverlay';
    const stages = Object.values(DOJUTSU_FAMILIES_META).flatMap(({family,stages}) =>
      stages.flatMap(({id}) => (id === 'mangekyo' ? MANGEKYO_LIST.map(p => p.id)
        : id === 'rinnegan_awakened' ? ['sasuke','rinne_sharingan'] : [id])
        .map(pattern => ({family,stageId:id,pattern}))));
    export const avatarDrawer = render(<AvatarDrawer isOpen userProfile={{}} />);
    export const emblemDrawer = render(<EmblemDrawer isOpen />);
    export const eyes = stages.flatMap(props => [28,140,300].map(size =>
      [props.pattern,render(<Glass {...props} size={size} />)]));
    export const portraits = PLAYER_FRAMES.flatMap(frame =>
      ['w-10 h-10','w-16 h-16','w-56 h-56'].map(sizeClass =>
        render(<Frame3D frame={frame} sizeClass={sizeClass}
          avatarContent={<img alt="portrait" src="sample.jpg"/>} extraBadge={<span>Rank</span>}/>)));
    export const frames = PLAYER_FRAMES.map(frame => render(<Frame3D frame={frame} />));
    export const emblems = CLAN_EMBLEMS.map(emblem => render(<ClanEmblem3D emblem={emblem} />));
  `},
  bundle:true,loader:{'.jpg':'dataurl'},platform:'node',write:false,define:{'import.meta.env':'{"DEV":true}'}
}).outputFiles[0].text;
const mod = {exports:{}};
new Function('module','exports','require',bundle)(mod,mod.exports,require);
const {eyes,frames,emblems} = mod.exports;
assert.equal((mod.exports.avatarDrawer.match(/Осмотреть рамку/g)||[]).length,frames.length);
assert.match(mod.exports.emblemDrawer,/role="dialog"/);
assert.equal(eyes.length,81);
for(const [pattern,markup] of eyes) {
  assert.match(markup,/data-iris=/,pattern);
  // A JPEG payload can legitimately contain the base64 substring "NaN".
  const vector = markup.replace(/data:image\/jpeg;base64,[A-Za-z0-9+/=]+/g,'');
  assert.doesNotMatch(vector,/NaN|Infinity/,pattern);
  const design = vector.match(/data-design="([^"]+)"/)?.[1];
  if (!/^(kingan|aoigan|ikadzutigan)_/.test(pattern)) {
    const expected = pattern==='sasuke'?'rinnegan_sasuke':pattern==='byakugan_awakened'?'tenseigan':pattern;
    assert.equal(design,expected,pattern);
    const count = (vector.match(/data-tomoe=/g)||[]).length;
    assert.equal(count,pattern==='sasuke'?6:pattern==='rinne_sharingan'?9:
      pattern.startsWith('sharingan_')?Number(pattern.slice(-1)):0,pattern);
    if(design==='tenseigan') assert.equal((vector.match(/data-petal=/g)||[]).length,8);
    if(design.startsWith('rinne')) assert.equal((vector.match(/data-ripple=/g)||[]).length,4);
    assert.equal(markup.includes('data:image/jpeg;base64,'),!markup.includes('width="28"'),pattern);
  }
  const custom = pattern.match(/^(kingan|aoigan|ikadzutigan)_(1|2|3|awakened)$/);
  if (custom && !markup.includes('width="28"')) {
    const level = custom[2] === 'awakened' ? '4' : custom[2];
    assert.ok(markup.includes('data-element="'+custom[1]+'" data-level="'+level+'"'),pattern);
    assert.match(markup,/data:image\/jpeg;base64,\/9j/,pattern);
  }
  for(const [,ref] of markup.matchAll(/url\(#([^)]+)\)/g)) {
    assert.ok(markup.includes('id="'+ref+'"'),pattern+' missing '+ref);
  }
}
assert.equal(frames.length,35);
const {elements, getPlayerFrameById, openings} = mod.exports;
assert.equal(elements.length,5);
const {legends}=mod.exports;
assert.equal(legends.length,5);
const earned=(p,a)=>legends.filter(f=>f.checkUnlocked({stats:{pvp:{battlesWon:p},ai:{battlesWon:a}}})).map(f=>f.badge);
assert.deepEqual(earned(0,0),['Сакура']);
assert.deepEqual(earned(9,5),['Сакура','Барс']);
assert.deepEqual(earned(10,10),['Сакура','Барс','Ворон','Кои']);
assert.equal(earned(20,29).length,4);
assert.equal(earned(20,30).length,5);
assert.match(mod.exports.avatarDrawer, /Стихии/);
function available(pvp,ai) {
  const stats = {pvp:{battlesWon:pvp}, ai:{battlesWon:ai}};
  return elements.filter(f=>f.checkUnlocked({stats})).map(f=>f.badge);
}
assert.deepEqual(available(0,0),['Ветер','Вода']);
assert.deepEqual(available(1,0),['Ветер','Вода','Огонь']);
assert.deepEqual(available(0,1),['Ветер','Вода','Молния']);
assert.equal(available(2,2).length,4);
assert.equal(available(2,3).length,5);
const temporary = fs.mkdtempSync(path.join(require('node:os').tmpdir(),'frame-test-'));
const oldDir = process.env.DATA_DIR;
try {
  process.env.DATA_DIR = temporary;
  const storage = require('../server/storageManager');
  for (const frame of [...elements,...legends]) {
    const name = 'FrameTester';
    storage.saveUser({name,frameId:frame.id});
    storage.saveUser({name,avatar:'🌊'});
    const saved = storage.getUserProfile(name.toLowerCase());
    assert.equal(getPlayerFrameById(saved.frameId,saved).id,frame.id);
  }
} finally {
  if (oldDir === undefined) delete process.env.DATA_DIR;
  else process.env.DATA_DIR = oldDir;
  fs.rmSync(temporary,{recursive:true,force:true});
}
for (const markup of mod.exports.portraits) {

  const name = markup.match(/data-portrait="([^"]+)"/)?.[1];
  assert.ok(name && markup.includes('/frames/frame_'+name+'_mlbb.png'));
  assert.match(markup,/class="frame-portrait"[^>]*border-radius:[^>]*><img alt="portrait" src="sample.jpg"/);
  assert.match(markup,/>Rank</);
  assert.doesNotMatch(markup,/NaN|Infinity|inset-\[3px\]/);
}
const paths = new Set();
for (const markup of [...frames,...emblems]) {

  const src = markup.match(/src="([^"]+)"/)[1];
  assert(!paths.has(src),src);
  paths.add(src);
  const image = imageDecoder.sync.read(fs.readFileSync(path.join(client,'public',src)));
  assert(image.width>=512 && image.width===image.height,src);
  const key=src.match(/frame_(element_\w+|clan_star|academy|chunin|genin|legend_\w+)_mlbb/)?.[1];
  if(key){
    const [l,t,r,b,radius]=openings[key];
    assert.deepEqual([l,b-t,r],[512-radius,2*radius,512+radius]);
    const centerY=456+((t+b)/2-512)*913/1024;
    assert.equal(image.width,913);
    const relief=imageDecoder.sync.read(fs.readFileSync(path.join(client,'public/frames',key+'.relief.png')));
    assert.equal(relief.width,241);
    assert.equal(relief.height,241);
    assert.ok(markup.includes('data-relief="./frames/'+key+'.relief.png"'));
    let low=255,high=0;
    for(let i=0;i<relief.data.length;i+=4){
      low=Math.min(low,relief.data[i]);
      high=Math.max(high,relief.data[i]);
    }
    assert.ok(high-low>90,key);
    for(let y=0;y<913;y++)for(let x=0;x<913;x++){
      const d=Math.hypot(x-456,y-centerY),alpha=image.data[4*(y*913+x)+3];
      if(d<120)assert.ok(alpha<32,key+' aperture '+x+','+y);
      if(Math.abs(d-radius*913/1024)<4)assert.ok(alpha>225,key+' lip '+x+','+y);
    }
  }
}
console.log(eyes.length/3,'eye patterns in three sizes,',frames.length,'frames,',emblems.length,'emblems');
