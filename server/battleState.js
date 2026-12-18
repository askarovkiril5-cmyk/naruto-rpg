const {randomUUID}=require('node:crypto');
const {markDead}=require('./combatScene');
const zones={head:/голов|череп/,torso:/груд|корпус|ребр|рёбр|спин[аеуы]/,organs:/внутренн|живот|лёгк[ои]е|печен|почк|сердц/};
const sides={left:/(?:^|\s)лев[а-яё]*/,right:/(?:^|\s)прав[а-яё]*/};
const parts={Arm:/рук[аиуеой]|плеч|кист|предплеч/,Leg:/ног[ауеиой]|колен|бедр|стоп[ауеы]/,Eye:/глаз|зрени/};
const severe=/критич|тяж[её]л|сокрушительн|пробити/;
const gone=/утрачен|потеря[н ]|ампут|отсеч|отруб|оторва|лиш[её]н|ослеп/;
function injuries(wounds=''){
  const damage={};
  for(const line of wounds.toLowerCase().replace(/«[^»]*»/g,'').split(/[•;\n]/)){
    if(!line || /без повреждений|без вреда|отраж[её]н/.test(line))continue;
    const severity=gone.test(line)?3:severe.test(line)?2:1;
    let found=false;
    function add(key){damage[key]=Math.max(damage[key]||0,severity);found=true;}
    for(const [key,re] of Object.entries(zones))if(re.test(line))add(key);
    for(const [part,re] of Object.entries(parts))if(re.test(line)){
      const side=Object.keys(sides).find(k=>sides[k].test(line));
      add(side?side+part:'unknown'+part);
    }
    if(!found && /ранен|ссадин|пробо|попадани|ожог|травм/.test(line))add('unknown');
  }
  return damage;
}
function advance(c,oldWounds,round){
  const previous=c.health||{blood:100,bleed:0,pain:0};
  const wounds=c.wounds||'';
  const damage=injuries(wounds);
  const fresh=(oldWounds&&wounds.startsWith(oldWounds)?wounds.slice(oldWounds.length):wounds.split(' • ').filter(x=>!String(oldWounds||'').includes(x)).join(' ')).toLowerCase();
  const hit=Object.keys(injuries(fresh)).length>0;
  const healed=!!c.restoredThisRound;
  const dressed=!!c.dressedThisRound;
  delete c.dressedThisRound;delete c.restoredThisRound;
  const increase=/кровотеч|кровопотер|оторва|утрачен|отсеч|ампут/.test(fresh)?12:
    /секущ|пробити|открытая рана|порез/.test(fresh)?5:0;
  const bleed=healed?0:Math.min(24,(dressed?0:previous.bleed)+increase);
  const blood=Math.max(0,Math.min(100,previous.blood-bleed+(healed?15:0)));
  const pain=Math.min(100,Math.max(0,previous.pain+(hit?(severe.test(fresh)||gone.test(fresh)?36:15):-6)-(healed?35:dressed?10:0)));
  const legs=[damage.leftLeg,damage.rightLeg,damage.unknownLeg].reduce((a,b)=>a+(b||0),0);
  const eyes=[damage.leftEye,damage.rightEye,damage.unknownEye].reduce((a,b)=>a+(b||0),0);
  const shock=pain>=60 || blood<=40;
  const delay=Math.min(100,Math.round(pain*.35)+eyes*6+(damage.head||0)*6+(shock?20:0));
  const slow=Math.min(75,legs*12+(damage.organs||0)*6+(damage.torso||0)*3+(shock?15:0));
  if(damage.leftEye===3&&damage.rightEye===3)c.isEyeActive=false;
  c.health={round,damage,blood,bleed,pain,shock,delay,slow};
  if(!blood&&!c.dead){markDead(c);return true;}
  return false;
}
function appearance(input={}){
  const result={};
  for(const key of ['skin','hair','eyes','cloth','accent'])if(/^#[0-9a-f]{6}$/i.test(String(input?.[key])))result[key]=String(input[key]);
  if(['short','long','tail','wild'].includes(input?.style))result.style=input.style;
  if(['scarf','mask','collar'].includes(input?.gear))result.gear=input.gear;
  return result;
}
function begin(room){
  room.matchId=randomUUID();room.battleHistory=[];room.gmMemory='';
  room.field=[];room.ending=null;
}
function conclude(room,players,active,old,result,local){
  const losses=[];
  for(const p of active){
    if(advance(p.character,old.get(p),room.roundNumber))losses.push(p.name);
  }
  if(losses.length){
    const teams=new Set(players.filter(p=>!p.character.dead).map(p=>room.battleMode==='2v2'?p.team:p.id));
    result.isBattleOver=teams.size<2;
    const last=players.find(p=>!p.character.dead);
    result.winner=!result.isBattleOver?null:!last?'Ничья':room.battleMode==='2v2'?(last.team==='blue'?'Команда Синих':'Команда Красных'):last.name;
  }
  const story=result.narrative.split('════')[0];
  const events=[];
  for(const [re,label,ttl] of [
    [/по земле расползается туман|туман окутывает|густой туман накрывает/i,'Туман',2],
    [/стена (?:рухнула|разрушена)|укрытие (?:разбито|разрушено)|разрушает стену/i,'Разрушенное укрытие',0],
    [/воронк[ауи]|кратер/i,'Воронка',0],
    [/пламя охватывает|земля горит|вспыхивает трава/i,'Горящая земля',3],
    [/установлена ловушка|ловушка обнаружена/i,'Обнаруженная ловушка',0],
    [/метка нанесена|появилась метка/i,'Метка',0]
  ])if(re.test(story))events.push({label,ttl});
  if(local)for(const p of active)for(const j of p.character.played||[]){
    if([10,91,154,222].includes(j.id))events.push({label:'Туман',ttl:2});
    if([69,178].includes(j.id))events.push({label:'Укрытие',ttl:0});
  }
  let field=(room.field||[]).filter(e=>!e.until || e.until>room.roundNumber);
  for(const {label,ttl} of events){
    field=field.filter(e=>e.label!==label && !(label==='Разрушенное укрытие'&&e.label==='Укрытие'));
    field.push({label,round:room.roundNumber,until:ttl?room.roundNumber+ttl:null});
  }
  if(/туман рассеивается/i.test(story))field=field.filter(e=>e.label!=='Туман');
  if(/ловушка (сработала|обезврежена)/i.test(story))field=field.filter(e=>e.label!=='Обнаруженная ловушка');
  if(/огонь погас/i.test(story))field=field.filter(e=>e.label!=='Горящая земля');
  room.field=field;
  return losses;
}
const techniques=new Map(require('./jutsuData.json').map(j=>[j.name,j.element]));
function frame(room,story=''){
  const fighters=[...room.players.values()].map(p=>({id:p.id,name:p.name,team:p.team,dead:!!p.character?.dead,look:appearance(p.look)}));
  // Prefer the named finishing hit over incidental weather or a missed attack.
  const finalHit=story.match(/После удара техники «([^»]+)»/i)?.[1];
  const source=finalHit?(techniques.get(finalHit)||'')+' '+finalHit:story;
  const effect=/молни|разряд|чидори|кирин/i.test(source)?'lightning':/огн|огонь|плам|жар/i.test(source)?'fire':/вод[аы]|волн[аы]/i.test(source)?'water':/камн|дотон|земл[яи]|скал[аы]/i.test(source)?'earth':/ветер|ветр|вихр|фуутон|воздушн/i.test(source)?'wind':'melee';
  return {matchId:room.matchId,terrain:room.terrain?.id,name:room.terrain?.name,round:room.roundNumber,distance:room.distance,field:room.field||[],fighters,effect};
}
module.exports={advance,appearance,begin,conclude,frame,injuries};
