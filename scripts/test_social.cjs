const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const src=path.resolve(__dirname,'../client/src');
async function run(){
 const build=await require('../client/node_modules/esbuild').build({
  stdin:{resolveDir:src,loader:'jsx',contents:`
    import React from 'react';
    import {renderToStaticMarkup as render} from 'react-dom/server';
    import Clan from './components/ClanModal';
    import Friends from './components/FriendsModal';
    import {Board,mergeMessages} from './components/SocialBoard';
    export {mergeMessages};
    export const show=(page)=>render(page==='clan'?<Clan isOpen playerName="Tester"/>:
      page==='board'?<Board rows={fixture.rows} match={r=>r.id===2} clans/>:
      <Friends initialTab={page} playerName="Tester" backendUrl="" isOpen/>);
  `},plugins:[{name:'examples',setup(build){
    build.onLoad({filter:/[\\/](Clan|Friends)Modal\.jsx$/},args=>({
      loader:'jsx',contents:fs.readFileSync(args.path,'utf8')
       .replace("useState('members')","useState(fixture.tab)")
       .replace('[myClan, setMyClan] = useState(null)','[myClan, setMyClan] = useState(fixture.clan)')
       .replace('[peer,setPeer]=useState(null)','[peer,setPeer]=useState(fixture.peer)')
       .replace('const friends=useList(isOpen?api+\'friends/\'+encode(me):null);','const friends={rows:fixture.people};')
    }));
  }}],platform:'node',loader:{'.jpg':'dataurl'},bundle:true,write:false,define:{'import.meta.env':'{"DEV":true}'}
 });
 const fixture={people:[{name:'Тест',identifier:'friend',level:10,totalXp:900,clanXp:100}],rows:[{rankPosition:1,id:1,name:'А',totalClanXp:450},{rankPosition:2,id:2,name:'Б',totalClanXp:100}]};
 const mod={exports:{}};
 new Function('module','exports','require','fixture',build.outputFiles[0].text)(mod,mod.exports,require,fixture);
 const {show,mergeMessages}=mod.exports;
 assert.ok(show('friends').includes('Тест'));
 fixture.peer=fixture.people[0];
 assert.ok(show('friends').includes('На дуэль'));
 assert.ok(show('search').includes('Имя или почта'));
 assert.ok(show('leaderboard').includes('Среди друзей'));
 assert.ok(show('board').includes('350 XP'));
 fixture.tab='create';
 assert.ok(show('clan').includes('Новый клан'));
 fixture.clan={...fixture.rows[1],membersDetails:fixture.people,memberCount:1,leaderKey:'friend'};
 fixture.tab='members';
 assert.ok(show('clan').includes('100.0%'));
 fixture.tab='chat';
 assert.ok(show('clan').includes('Найти сообщение'));
 fixture.tab='top';
 assert.ok(show('clan').includes('Топ-50'));
 const a={id:'a',timestamp:2},b={id:'b',timestamp:1};
 assert.deepEqual(mergeMessages([a],[b,a]),[b,a]);
 console.log('OK: contacts, chat, player search, rankings, XP gap, roster, clan creation, duplicate messages');
}
run().catch(err=>{console.error(err);process.exitCode=1});
