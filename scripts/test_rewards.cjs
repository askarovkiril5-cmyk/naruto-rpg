const path=require('node:path');
const assert=require('node:assert/strict');
const bundle=require('../client/node_modules/esbuild').buildSync({
  stdin:{resolveDir:path.resolve(__dirname,'../client/src'),loader:'jsx',contents:`
    import React from 'react';
    import {renderToStaticMarkup as render} from 'react-dom/server';
    import {TitleCollection} from './components/TitlesModal';
    import {TITLES_DATA} from './data/titlesData';
    import {BattleScores,ProgressSummary,ClanGoals} from './components/Scoreboard';
    import {Board} from './components/SocialBoard';
    const rows=[{playerId:'p1',name:'Лидер',isPvp:true,isWinner:true,mmr:1025,mmrDelta:25,
      newLevel:3,parts:[{label:'Первая победа дня',amount:300}],xpGain:1050,clanXp:150,clanBonuses:[{label:'Клановая война',amount:2500}]},
      {playerId:'p2',name:'Друг',isPvp:true,mmr:975,mmrDelta:-25,xpGain:250,clanXp:50}];
    export const scores=render(<BattleScores rows={rows} playerId="p1"/>);
    export const progress=render(<ProgressSummary profile={{mmr:1200,stats:{pvp:{currentWinStreak:4}}}}/>);
    export const goals=render(<ClanGoals clan={{level:3,totalClanXp:12400,goals:{wins:5,today:2}}}/>);
    export const medals=render(<TitleCollection activeTitleId="first_step"/>);
    import TitleMedal,{RankInsignia} from './components/TitleMedal';
    import {SHINOBI_RANKS_DATA} from './data/shinobiRanksData';
    export const ranks=SHINOBI_RANKS_DATA.map(r=>render(<RankInsignia item={r}/>));
    export const large=[...TITLES_DATA.map(t=>render(<TitleMedal title={t} large/>)),...SHINOBI_RANKS_DATA.map(r=>render(<RankInsignia item={r} large/>))];
    export const count=TITLES_DATA.length;
    export const eligible=(p,a,level=1)=>TITLES_DATA.filter(t=>t.unlockCheck?.({stats:{pvp:{battlesWon:p},ai:{battlesWon:a}},level},{})).map(t=>t.id);
    export const board=render(<Board mmr rows={rows.map((r,i)=>({...r,identifier:r.playerId,rankPosition:i+1}))} match={r=>r.playerId==='p2'}/>);
  `},platform:'node',bundle:true,write:false,define:{'import.meta.env':'{"DEV":true}'}
}).outputFiles[0].text;
const mod={exports:{}};
new Function('module','exports','require',bundle)(mod,mod.exports,require);
const {eligible}=mod.exports;
for(const [key,p,a,level=1] of [
  ['sakura_oath',1,0],['snow_hunter',0,10],['night_raven',15,0],['golden_koi',5,5],
  ['crimson_dragon',43,57],['war_fan',20,20],['time_keeper',0,0,50]
]){
  assert.ok(eligible(p,a,level).includes(key),key);
  if(p)assert.ok(!eligible(p-1,a,level).includes(key),key);
  if(a)assert.ok(!eligible(p,a-1,level).includes(key),key);
  if(level>1)assert.ok(!eligible(p,a,level-1).includes(key),key);
}
const {scores,progress,medals,count,board,goals}=mod.exports;
for(const val of ['+25','-25','+1050','Клановая война','Первая победа дня','+150'])assert.ok(scores.includes(val),val);
assert.ok(board.includes('50 MMR'));
assert.ok(progress.includes('1200 MMR') && goals.includes('2400 / 5000 XP'));
const fs=require('node:fs');
const {PNG}=require('../client/node_modules/pngjs');
const {ranks,large}=mod.exports;
const dir=path.resolve(__dirname,'../client/public/insignia');
const sources=html=>Array.from(html.matchAll(/src="\.\/insignia\/([\w-]+\.png)"/g),m=>m[1]);
assert.equal(new Set(sources(medals)).size,count);
assert.equal(sources(medals).length,count+1);
assert.equal(new Set(ranks.flatMap(sources)).size,9);
assert.equal(ranks.length,100);
assert.equal(new Set(ranks.map(html=>html.match(/background-position:([^"]+)/)?.[1])).size,100);
const textures=new Set(large.flatMap(sources));
assert.equal(textures.size,9+count);
const ids=new Set();
for(const file of textures){
  const packed=fs.readFileSync(path.join(dir,file.replace('.png','.mesh.gz')));
  const model=require('node:zlib').gunzipSync(packed);
  const vertices=model.readUInt32LE(0), faces=model.readUInt32LE(4);
  assert.ok(vertices>1000 && faces>1000,file);
  assert.equal(model.length,8+vertices*16+faces*12);
  const surfaces=new Set();
  for(let i=8;i<8+vertices*16;i+=16){
    surfaces.add(model[i+14]);
    assert.ok(Math.abs(model.readInt16LE(i))<16384 && Math.abs(model.readInt16LE(i+2))<16384,file);
  }
  assert.deepEqual(surfaces,new Set([0,1,2]),file);
  for(let k=8+vertices*16;k<model.length;k+=4)assert.ok(model.readUInt32LE(k)<vertices,file);
  for(const size of [112,672]){
    const full=path.join(dir,size===112?file.replace('.png','-sm.png'):file);
    const {data,width,height}=PNG.sync.read(fs.readFileSync(full));
    assert.equal(width,size);assert.equal(height,size);
    ids.add(require('node:crypto').createHash('sha256').update(data).digest('hex'));
    for(let p=0;p<size;p++)for(const off of [p,size*(size-1)+p,p*size,p*size+size-1])assert.equal(data[off*4+3],0,full);
  }
}
assert.equal(ids.size,2*textures.size);
for(let level=1;level<=100;level++){
  const model=require('node:zlib').gunzipSync(fs.readFileSync(path.join(dir,'seal-'+level+'.mesh.gz')));
  const v=model.readUInt32LE(0),f=model.readUInt32LE(4);
  assert.ok(v>10 && f>10);
  assert.equal(model.length,8+v*16+f*12);
  const scale=level>=95?.71:level<4?.91:.82;
  const limit=level>=95?.65:level<4?.85:.77;
  for(let i=8;i<8+v*16;i+=16){
    const r=Math.hypot(model.readInt16LE(i),model.readInt16LE(i+2))*scale/8192;
    assert.ok(r<limit,'Seal exceeds bezel on level '+level);
  }
  for(let k=8+v*16;k<model.length;k+=4)assert.ok(model.readUInt32LE(k)<v);
}
for(const size of [64,224]){
  const {data,width,height}=PNG.sync.read(fs.readFileSync(path.join(dir,'seals-'+size+'.png')));
  assert.equal(width,size*10);assert.equal(height,size*10);
  for(let n=0;n<100;n++){
    let pixels=0;
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      if(data[4*((Math.floor(n/10)*size+y)*width+(n%10)*size+x)+3]>128)pixels++;
    }
    assert.ok(pixels>size*size*.05 && pixels<size*size*.8,n);
  }
}
console.log('OK:',count,'title medals, 9 tier crests, 100 seals, full and compact sizes, scoreboard and XP');
