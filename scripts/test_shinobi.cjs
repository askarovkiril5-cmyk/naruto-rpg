const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const client=path.resolve(__dirname,'../client/src');
const esbuild=require('../client/node_modules/esbuild');

async function test(){
  const result=await esbuild.build({
    stdin:{resolveDir:client, loader:'jsx',contents:`
      import React from 'react';
      import {renderToStaticMarkup} from 'react-dom/server';
      import Creator from './components/CharacterCreatorModal';
      import Profile from './components/ShinobiProfileModal';
      import Eye from './components/EyeActivationOverlay';
      import Ranks from './components/ShinobiRanksModal';
      import Titles from './components/TitlesModal';
      import Frames from './components/AvatarFrameSelectorModal';
      import {DOJUTSU_OPTIONS} from './data/dojutsuData';
      export {DOJUTSU_OPTIONS};
      export function screen(name,props) {
        const Component={Creator,Profile,Eye,Ranks,Titles,Frames}[name];
        return renderToStaticMarkup(<Component isOpen playerName="Tester" userProfile={{}} {...props}/>);
      }`},
    plugins:[{name:'preset',setup(build){
      build.onLoad({filter:/CharacterCreatorModal\.jsx$|EyeActivationOverlay\.jsx$/},args=>({
        loader:'jsx', contents:fs.readFileSync(args.path,'utf8')
          .replace('[step,setStep]=useState(0)','[step,setStep]=useState(testState.step)')
          .replace('[pinned,setPinned]=useState(null)',"[pinned,setPinned]=useState(getDojutsuById('aoigan_1'))")
      }));
    }}],bundle:true,platform:'node',write:false,loader:{'.jpg':'dataurl'},define:{'import.meta.env':'{"DEV":true}'}
  });
  const mod={exports:{}},state={step:0};
  new Function('module','exports','require','testState','localStorage',result.outputFiles[0].text)(mod,mod.exports,require,state,{getItem:()=>null});
  const {screen,DOJUTSU_OPTIONS}=mod.exports;
  for(const [i,text] of ['Имя шиноби','Стихии чакры','3D-Осмотр','Кеккей','Сохранить досье'].entries()){
    state.step=i;
    assert.ok(screen('Creator',{}).toLowerCase().includes(text.toLowerCase()),text);
  }
  for (const eye of DOJUTSU_OPTIONS.slice(2)){
    const markup=screen('Eye',{dojutsuId:eye.id});
    assert.ok(markup.includes('Снять сравнение') && markup.includes(eye.upkeepNumber.toLocaleString('ru')),eye.id);
  }
  assert.ok(screen('Profile',{userProfile:{stats:{pvp:{battlesPlayed:2,battlesWon:1},ai:{battlesPlayed:2,battlesWon:2}}}}).includes('75%'));
  assert.ok(screen('Profile',{initialTab:'TITLES'}).includes('sn-cards'));
  assert.ok(screen('Profile',{initialTab:'ACCOUNT'}).includes('password'));
  const ranks=screen('Ranks',{currentLevel:1,currentXp:100});
  assert.equal((ranks.match(/class="sn-rank"/g)||[]).length,100);
  assert.ok(ranks.includes('300 XP'));
  assert.ok(screen('Ranks',{currentLevel:100}).includes('Высший уровень'));
  assert.ok(screen('Titles',{activeTitleId:'first_step'}).includes('Снять'));
  assert.ok(!screen('Titles',{unlockedTitleIds:[]}).includes('Надеть'));
  assert.ok(screen('Frames',{}).includes('Коллекция рамок'));
  console.log('OK: 5 creator sections, 22 eye stages, 3 profile tabs, ranks, titles and frames');
}
test().catch(err=>{console.error(err);process.exitCode=1});

