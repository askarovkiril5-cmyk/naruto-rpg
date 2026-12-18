const {createHash}=require('node:crypto');

const key=s=>String(s || '').trim().toLowerCase();
const dayOf=now=>new Date(now).toISOString().slice(0,10);
function weekOf(now) {
  const date=new Date(now);
  date.setUTCDate(date.getUTCDate()-(date.getUTCDay()+6)%7);
  return dayOf(date);
}

function streakPercent(n){
  return n>=10?20:n>=7?15:n>=5?10:n>=3?5:0;
}

function calendar(previous,now) {
  const day=dayOf(now);
  return previous?.day===day ? {...previous,meetings:{...previous.meetings}} :
    {day,aiXp:0,firstWin:false,meetings:{}};
}

// All rivals are read before the first award, including both teams in 2v2.
function matchContext(players,mode,winner,profileFor,clans) {
  const teamMode=mode==='2v2';
  const draw=!winner || ['ничья','draw'].includes(key(winner));
  const rows=players.map(p=>{
    const profile=p.isBot?null:profileFor(p.accountEmail || p.name);
    const id=key(profile?.identifier || p.accountEmail || p.name);
    const member=clans.find(c=>c.members.some(m=>key(m)===id));
    const won=!draw && (teamMode ? key(winner)===(p.team==='red'?'команда красных':'команда синих') : key(p.name)===key(winner));
    return {p,id,profile,member,won};
  });
  const human=rows.filter(r=>!r.p.isBot);
  const isPvp=human.length>=2 && human.length===rows.length;
  const unique=new Set(human.map(r=>r.id)).size===human.length;
  const sides=['blue','red'].map(color=>rows.filter(r=>r.p.team===color));
  const war=isPvp && teamMode && unique && sides.every(side=>side.length===2 && side[0].member && side[0].member===side[1].member)
    && sides[0][0].member!==sides[1][0].member;
  return human.map(row=>{
    const enemies=rows.filter(r=>r!==row && (!teamMode || r.p.team!==row.p.team));
    const opponents=enemies.map(r=>r.id).sort();
    const opponentMmr=enemies.reduce((sum,r)=>sum+(r.profile?.mmr ?? 1000),0)/Math.max(1,enemies.length);
    return {...row,isPvp,isDraw:draw,opponents,opponentMmr,war,ranked:unique && enemies.length>0,
      opponentName:enemies.map(r=>r.p.name).join(', ')};
  });
}

function award(profile,{isPvp,isWinner,isDraw,rounds,flawless,clutch,opponentMmr=1000,opponents=[],ranked=true,now=Date.now()}) {
  const daily=calendar(profile.rewardDay,now);
  const parts=[];
  const add=(label,amount)=>{if(amount)parts.push({label,amount});};
  const mmr=profile.mmr ?? 1000;
  let delta=0, factor=1;
  if(!isPvp){
    const amount=Math.min(isWinner?100:25,Math.max(0,500-daily.aiXp));
    daily.aiXp+=amount;
    add('Тренировка',amount);
    return {daily,mmr,delta,parts,xpGain:amount,factor:0};
  }
  const hashes=opponents.map(id=>createHash('sha256').update(key(id)).digest('hex'));
  const match=1+Math.max(0,...hashes.map(h=>daily.meetings[h] || 0));
  for(const h of hashes)daily.meetings[h]=(daily.meetings[h] || 0)+1;
  factor=!ranked || match>5?0:match>3?0.5:1;
  if(factor){
    const base=isDraw?400:isWinner?750:250;
    add(isDraw?'Ничья':isWinner?'Победа':'Участие',base);
    if(!isDraw){
      const expected=1/(1+10**((opponentMmr-mmr)/400));
      delta=Math.round(50*((isWinner?1:0)-expected));
      delta=Math.sign(isWinner?1:-1)*Math.min(40,Math.max(10,Math.abs(delta)));
    }
    if(isWinner){
      const streak=streakPercent((profile.stats.pvp.currentWinStreak || 0)+1);
      const harder=Math.max(0,Math.min(30,Math.floor((opponentMmr-mmr)/10)));
      const extras=[['Без ранений',flawless?150:0],['На грани',clutch?150:0],['Блиц',rounds<=3?100:0],
        ['Серия +'+streak+'%',Math.round(base*streak/100)],['Сильный соперник +'+harder+'%',Math.round(base*harder/100)]];
      let remaining=300;
      for(const [label,value] of extras){
        const amount=Math.min(value,remaining);
        add(label,amount);
        remaining-=amount;
      }
    }
    if(factor<1) add('Повторный бой',-Math.floor(parts.reduce((n,x)=>n+x.amount,0)/2));
    if(isWinner && !daily.firstWin){daily.firstWin=true;add('Первая победа дня',300);}
  }
  delta=Math.max(-mmr,delta);
  return {daily,mmr:mmr+delta,delta,parts,xpGain:parts.reduce((n,x)=>n+x.amount,0),factor};
}

function clanProgress(clan,now=Date.now()){
  const week=weekOf(now),day=dayOf(now);
  const old=clan.goals || {};
  const goals={week,day,wins:old.week===week?old.wins:0,today:old.day===day?old.today:0};
  const level=1+Math.floor(clan.honor/5000);
  return {goals,level};
}

// Each eligible participant contributes once. A clan war and its bonuses count once per team.
function contribute(clan,entries,now){
  const {goals}=clanProgress(clan,now);
  const bonuses=[];
  const eligible=entries.filter(e=>e.factor>0);
  for(const e of eligible){
    const amount=(e.isDraw?100:e.won?150:50)*e.factor;
    clan.honor+=amount;
    clan.contributions[e.id]=(Object.hasOwn(clan.contributions,e.id)?clan.contributions[e.id]:0)+amount;
    e.clanXp=amount;
  }
  if(eligible.some(e=>e.won)){
    goals.today++;
    goals.wins++;
    if(goals.today===3)bonuses.push({label:'3 победы за день',amount:500});
    if(goals.wins===20)bonuses.push({label:'20 побед за неделю',amount:5000});
    if(entries.every(e=>e.war && e.won && e.factor===1))bonuses.push({label:'Клановая война',amount:2500});
  }
  clan.goals=goals;
  for(const bonus of bonuses)clan.honor+=bonus.amount;
  return bonuses;
}

module.exports={matchContext,award,calendar,contribute,clanProgress,streakPercent};
