// End-to-end with real Socket.IO, HTTP and stdio MCP. No real account or external calls.
const {spawn} = require('node:child_process');
const {once} = require('node:events');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {io} = require('../client/node_modules/socket.io-client');
const cwd = __dirname;
const data = fs.mkdtempSync(path.join(require('node:os').tmpdir(),'arena-test-'));
const url = 'http://127.0.0.1:4189';
const env = {...process.env, ARENA_URL:url, PORT:'4189', DATA_DIR:data, GEMINI_API_KEY:'disabled', OPENAI_API_KEY:'disabled'};
const server = spawn(process.execPath,['index.js'],{cwd,env,windowsHide:true});
const mcp = spawn(process.execPath,['../scripts/antigravity-mcp.cjs'],{cwd,env,windowsHide:true});
const lines = require('node:readline').createInterface({input:mcp.stdout});
let seq=0;
async function call(args,method='tools/call') {
  const id = ++seq;
  const wait = once(lines,'line');
  const params = method==='initialize' ? {protocolVersion:'2025-03-26'} : {name:'arena_turn',arguments:args};
  mcp.stdin.write(JSON.stringify({jsonrpc:'2.0',id,method,params})+'\n');
  const obj = JSON.parse((await wait)[0]);
  assert.equal(obj.id,id);
  assert.ok(!obj.error);
  return method === 'tools/call' ? obj.result.content[0].text : obj.result;
}
const sockets = [];
const event = (s,k,filter=()=>true) => new Promise((resolve,reject)=>{
  const timer = setTimeout(()=>{s.off(k,handler); reject(Error('Missing '+k));},10000);
  function handler(v) { if (filter(v)) {s.off(k,handler);clearTimeout(timer);resolve(v);} }
  s.on(k,handler);
});
async function join(roomId,playerName) {
  const s = io(url,{transports:['websocket'],forceNew:true,auth:{rejoinKey:playerName}});
  sockets.push(s);
  const connection = event(s,'connect');
  await connection;
  const joined=event(s,'joined_room_info');
  s.emit('join_battle',{roomId,playerId:playerName,playerName});
  await joined;
  return s;
}
async function task(chat) {
  let text='',raw;
  for(let part=0;part<25;part++) {
    raw=await call({chat,part});
    text+=raw.slice(raw.indexOf('\n')+1,raw.lastIndexOf('\n'));
    const id = raw.match(/id=([a-f0-9]{48})/)?.[1];
    if(id) return {id,text};
    assert.ok(raw.includes('part='+(part+1)),raw.slice(0,120));
  }
  throw Error('Incomplete task');
}
async function run(bot) {
  const roomId = bot?'bot-arena':'PvP';
  const a = await join(roomId,'Первый');
  const b = bot ? null : await join(roomId,'Второй');
  const pair = {roomId,enabled:true};
  if (b) assert.ok((await b.timeout(3000).emitWithAck('toggle_developer_corridor',pair)).error);
  const {code} = await a.timeout(3000).emitWithAck('toggle_developer_corridor',pair);
  const chat = (await call({code})).match(/chat=([a-f0-9-]+)/)[1];
  assert.match(await call({code}),/Нет соединения/);
  const version = bot?'0.3.2':'0.3.3';
  const scene = bot ? null : event(a,'gm_round_narrative',d=>d.isOpening);
  const thinking = event(a,'ai_thinking_stage',d=>d.isThinking);
  a.emit(bot?'start_bot_battle':'start_battle',{roomId,playerName:'Первый',gameVersion:version,autoFillBots:false});
  await thinking;
  const start = await task(chat);
  const file = fs.readdirSync(path.resolve(cwd,'../rules')).find(f=>f.includes(version.replaceAll('.','_')) && f.endsWith('.md'));
  assert.ok(start.text.replaceAll('\r','').includes(fs.readFileSync(path.resolve(cwd,'../rules',file),'utf8').replaceAll('\r','').trim()));
  let hostSocket = a;
  if (bot) {
    a.disconnect();
    hostSocket = await join(roomId,'Первый');
  }
  const reopenedScene = bot ? event(hostSocket,'gm_round_narrative',d=>d.isOpening) : scene;
  assert.match(await call({chat,id:start.id,answer:'Ветер на арене'}),/доставлен/);
  assert.equal((await reopenedScene).narrative,'Ветер на арене');
  for(const s of [hostSocket,b].filter(Boolean)) {
    const checked=event(s,'arsenal_checked');
    s.emit('confirm_arsenal',{roomId,selectedJutsuIds:[],fill:true});
    const out = await checked;
    assert.equal(new Set(out.ids).size,30);
    assert.ok(out.valid);
  }
  const revealed=event(hostSocket,'actions_revealed');
  const busy = event(hostSocket,'ai_thinking_stage',d=>d.isThinking);
  hostSocket.emit('submit_hidden_action',{roomId,playerId:'Второй',actionText:'Наблюдаю за склоном'});
  hostSocket.emit('submit_hidden_action',{roomId,actionText:'Дубликат'});
  if(b) b.emit('submit_hidden_action',{roomId,actionText:'Жду у дерева'});
  await busy;
  const job=await task(chat);
  assert.ok(job.text.includes('Наблюдаю за склоном') && !job.text.includes('Дубликат'));
  if(b) assert.ok(job.text.includes('Жду у дерева'));
  assert.match(await call({chat,id:start.id,answer:'ошибка'}),/закрыт/);
  assert.match(await call({chat,id:job.id,answer:'ошибка'}),/JSON/);
  const verdict = {narrative:'Оба бойца ждут.',whySo:'Движения нет.',newDistance:20,p1ChakraChange:0,p2ChakraChange:0,p1Wounds:'нет',p2Wounds:'нет',isBattleOver:false,winner:null};
  assert.match(await call({chat,id:job.id,answer:JSON.stringify({...verdict,newDistance:-5})}),/тем же id/);
  assert.match(await call({chat,id:job.id,answer:JSON.stringify({...verdict,fighterStates:[{dead:true},{}]})}),/тем же id/);
  const next = event(hostSocket,'next_round_ready');
  await call({chat,id:job.id,answer:JSON.stringify(verdict)});
  const actions = (await revealed).revealed;
  assert.equal(actions[0].authorName,'Первый');
  assert.equal(actions[0].text,'Наблюдаю за склоном');
  assert.equal((await next).roundNumber,2);
  const reset = event(hostSocket,'lobby_reset_complete');
  hostSocket.emit('reset_to_lobby',{roomId});
  await reset;
  hostSocket.disconnect(); b?.disconnect();
  console.log('PASS '+roomId+' '+version);
}
async function teamBattle() {
  const roomId='team', a=await join(roomId,'Дозор');
  a.emit('set_battle_mode',{roomId,mode:'2v2'});
  const {code}=await a.timeout(3000).emitWithAck('toggle_developer_corridor',{roomId,enabled:true});
  const chat=(await call({code})).match(/chat=([a-f0-9-]+)/)[1];
  const scene=event(a,'gm_round_narrative',d=>d.isOpening);
  a.emit('start_battle',{roomId,autoFillBots:true});
  const intro=await task(chat);
  await call({chat,id:intro.id,answer:'Над полем сгущается туман.'});
  await scene;
  const arsenal=event(a,'arsenal_checked');
  a.emit('confirm_arsenal',{roomId,selectedJutsuIds:[],fill:true});
  assert.ok((await arsenal).valid);
  const next=event(a,'next_round_ready');
  a.emit('submit_hidden_action',{roomId,actionText:'Иду вперёд'});
  const job=await task(chat);
  const v={narrative:'Дозор погибает.',whySo:'Прямое попадание.',newDistance:3,
    isBattleOver:false,winner:null,fighterStates:[{dead:true},{dead:false},{dead:false},{dead:false}]};
  for(let i=1;i<=4;i++){v['p'+i+'ChakraChange']=0;v['p'+i+'Wounds']=i===1?'Гибель':'Нет';}
  assert.match(await call({chat,id:job.id,answer:JSON.stringify(v)}),/доставлен/);
  assert.equal((await next).botsOnly,true);
  const done=event(a,'battle_finished');
  const moves=event(a,'actions_revealed');
  a.emit('submit_hidden_action',{roomId,actionText:'Запрещённый ход'});
  a.emit('watch_bot_round',{roomId,round:2});
  const final=await task(chat);
  assert.ok(!final.text.includes('Запрещённый ход'));
  v.fighterStates[1].dead=true;
  Object.assign(v,{isBattleOver:true,winner:'Команда Красных',p2Wounds:'Гибель',narrative:'Бой окончен.'});
  assert.match(await call({chat,id:final.id,answer:JSON.stringify(v)}),/доставлен/);
  assert.equal((await moves).revealed.length,3);
  assert.equal((await done).winner,'Команда Красных');
  a.disconnect();
  console.log('PASS 2v2 spectator and finish');
}
server.stdout.resume();
server.stderr.pipe(process.stderr);
mcp.stderr.pipe(process.stderr);
const timeout = setTimeout(()=>{mcp.kill();server.kill();process.exit(2);},45000);
(async()=>{
  assert.ok((await call({},'initialize')).capabilities.tools);
  assert.equal((await call({},'tools/list')).tools[0].name,'arena_turn');
  await run(true); await run(false); await teamBattle();
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>{
  clearTimeout(timeout);
  for(const s of sockets) s.disconnect();
  lines.close();mcp.kill();server.kill();
});
