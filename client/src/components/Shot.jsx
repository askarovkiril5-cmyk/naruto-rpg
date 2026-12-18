import React,{useId} from 'react';
import {Figure} from './Figure';
import {AnimeLandscape} from './AnimeLandscape';
import {AnimeEffects} from './AnimeEffects';
const clamp=x=>Math.min(1,Math.max(0,x));
const ease=x=>clamp(x)**2*(3-2*clamp(x));
const hues={lightning:'#848aff',water:'#67deff',wind:'#9affd9',fire:'#ff6926',melee:'#f7f5ff',earth:'#ffc680'};
// Exposure sheet. Hip height, stance width, spine, head, two upper arms and forearms.
const cols=['drop','stride','lean','head','near','elbow','far','wrist'];
function sample(t,keys){
  const j=keys.findIndex(k=>k[0]>t);
  const a=keys[j<0?keys.length-1:Math.max(0,j-1)],b=j<0?a:keys[j];
  const k=a===b?0:ease((t-a[0])/(b[0]-a[0]));
  return Object.fromEntries(cols.map((key,i)=>[key,a[i+1]+(b[i+1]-a[i+1])*k]));
}
const strike=[
 [0,8,62,6,-7,15,-48,-23,-58],
 [1.5,21,85,14,-10,38,-87,-21,-81],
 [3.32,34,95,20,-17,55,-76,-26,-72],
 [3.84,56,118,37,-29,80,-52,18,-131],
 [4.12,39,114,27,-18,49,-67,-70,-48],
 [4.42,33,113,22,-16,64,-38,-104,-12],
 [4.7,35,110,23,-13,61,-31,-102,-11],
 [5.3,22,89,13,-8,28,-35,-68,-23],
 [6,12,66,7,-5,13,-23,-32,-21],
 [7.7,6,56,3,6,8,-15,-10,-8]
];
const guard=[
 [0,13,76,9,-8,3,-86,-34,-47],
 [1.5,19,82,13,-9,-21,-109,-41,-49],
 [3.6,32,94,19,-16,-36,-113,-47,-61],
 [4.38,42,100,25,-22,-52,-97,-56,-76],
 [4.57,10,64,-19,-14,45,-84,-38,-32],
 [4.98,15,68,-13,8,32,-56,-25,-26],
 [5.38,35,82,11,16,-2,-42,-31,-23],
 [5.92,112,81,22,15,-7,-27,-21,-38],
 [6.21,99,81,19,19,3,-34,-21,-41],
 [6.83,105,85,35,21,-14,-28,-40,-35],
 [7.34,107,85,43,25,-28,-22,-65,-22]
];
const faint=[[0,7,54,4,0,8,-20,-18,-9],[1.5,15,58,13,9,-10,-121,-16,-13],
  [3.32,18,56,11,7,-9,-128,-12,-4],[4,24,58,19,15,-2,-139,-5,-15],
  [4.5,34,61,26,16,12,-148,-8,-15],[5.05,50,64,30,13,4,-67,-13,-23],...guard.slice(-4)];
const directions={
 melee:[-89,-36,42,-9],water:[-52,-85,-69,-44],fire:[-5,-147,-60,-86],
 lightning:[69,-23,-116,2],earth:[-71,-8,-89,12],wind:[-18,-71,-103,-11]
};
function motion(t,role,effect,collapse){
  const p=sample(t,role==='down'?(collapse?faint:guard):role==='attack'?strike:guard.slice(0,2));
  if(role==='attack'){
    const u=ease((t-3.74)/.48)*(1-ease((t-4.68)/.83));
    ['near','elbow','far','wrist'].forEach((key,i)=>p[key]+=(directions[effect][i]-p[key])*u);
    p.cast=u>.38&&effect!=='melee';
    p.open=p.cast&&['wind','water','earth'].includes(effect);
  }
  p.fall=0;
  p.anger=role==='down'&&t>5?0:.88;
  p.head+=Math.sin(5*t)*.9;
  return p;
}
// Project the animated hand through its shoulder, elbow and wrist into stage space.
function origin(p,x,effect){
  const a=p.lean*Math.PI/180;
  let u=120*Math.sin(a),v=-120*Math.cos(a);
  if(effect==='fire'){
    u=157*Math.sin(a)+17;v=-157*Math.cos(a)+8;
  }else{
    const near=effect==='melee'||effect==='earth';
    const b=a+(near?p.near:p.far)*Math.PI/180;
    const d=b+(near?p.elbow:p.wrist)*Math.PI/180;
    u+=(near?-38:36)*Math.cos(a)-64*Math.sin(b)-82*Math.sin(d);
    v+=(near?-38:36)*Math.sin(a)+64*Math.cos(b)+82*Math.cos(d);
  }
  return [x+.96*u,474+.96*(p.drop-211+v)];
}
const motes=Array.from({length:34},(_,i)=>i);
export function Shot({scene,t,base,rival,me,outcome}){
  const id='film'+useId().replaceAll(':','');
  const active=scene.fighters.filter(p=>!p.earlier);
  const lead=active.find(p=>!p.dead)||active[0];
  if(!lead)return null;
  const target=active.find(p=>p.team!==lead.team&&p.dead)||active.find(p=>p.team!==lead.team)||lead;
  const collapse=active.every(p=>p.dead)||/доза Хёрогана оказалась смертельной|гибель от кровопотери/i.test(scene.story||'')||!active.some(p=>p.dead);
  const effect=hues[scene.effect]?scene.effect:'wind';
  const light=collapse?'#b2cbee':hues[effect];
  const look=p=>({...((p.team==='red')?rival:base),...p.look});
  const reverse=lead.team==='red';
  const hit=collapse?0:ease((t-4.43)/.05)*(1-ease((t-4.48)/.39));
  const close=t>=1.55&&t<3.35,ending=t>=7.65;
  const focus=ending?(me&&!me.earlier?me:lead):collapse||t>=2.64?target:lead;
  const faceRight=focus.team!=='red';
  const tight=t>=2.64&&!ending;
  const scale=ending?7.6+(t-7.65)*.24:tight?25+5*(t-2.64):10+(t-1.55)*2;
  const beat=Math.floor(t*18)/18;
  const mirror=reverse?'translate(960 0) scale(-1 1)':'';
  const dash=ease((t-3.55)/.81);
  const shake=hit*Math.sin(t*97)*12;
  const rain=scene.terrain==='rain';
  return <>
    <defs>
      <radialGradient id={id+'halo'}><stop stopColor={light} stopOpacity=".88"/><stop offset="1" stopColor={light} stopOpacity="0"/></radialGradient>
      <radialGradient id={id+'edges'} r=".73"><stop offset=".42" stopColor="#09081d" stopOpacity="0"/><stop offset="1" stopColor="#09081d" stopOpacity=".74"/></radialGradient>
    </defs>
    <AnimeLandscape terrain={scene.terrain} pan={reverse?3*t:-3*t} t={t}/>
    <rect width="960" height="540" fill="#090b26" opacity={close||ending?.52:.12}/>
    {motes.map(i=><path key={i} d={rain?'M0 0l-7 26':'M-2 0Q0-3 4-1L0 2Z'} stroke={rain?'#c5edff':'none'} fill="#ffefce" opacity=".59"
      transform={'translate('+((i*199+t*26)%960)+' '+((i*121+t*(rain?480:30))%540)+')'}/>)}
    {close||ending?<g>
      <g transform={'translate('+(ending?(faceRight?240:720):faceRight?405:555)+' '+(ending?239:tight?278:246)+') scale('+(faceRight?scale:-scale)+' '+scale+')'}>
        <Figure c={look(focus)} bust t={beat} pose={{anger:ending?.12:1,head:ending&&focus.dead?14:tight?-6:4-6*ease((t-1.68)/.7)}} blink={ending&&focus.dead?1:Math.exp(-(((t-1.91)*19)**2))} wind={13*Math.sin(beat*5)}/>
      </g>
      <ellipse cx={faceRight?900:60} cy="234" rx="475" ry="410" fill={'url(#'+id+'halo)'} opacity={ending?.25:.58}/>
    </g>:<g transform={mirror}>
      <g transform={'translate('+shake+' '+Math.abs(shake*.43)+')'}>
        {active.slice().sort((a,b)=>Number(a===lead||a===target)-Number(b===lead||b===target)).map(p=>{
          const left=p.team===lead.team,front=p===lead||p===target;
          const role=p.dead?'down':p===lead&&!collapse?'attack':'guard';
          const pose=motion(beat,role,effect,collapse);
          const x=!front?(left?73:887):left?144+(collapse?12:83)*dash:772-(collapse?0:91)*dash+(collapse?0:99)*ease((t-4.46)/.59);
          const z=front?.96:.66;
          return <g key={p.id} transform={'translate('+x+' '+(front?474:400)+') scale('+(left?z:-z)+' '+z+')'}>
            <ellipse rx="131" ry="12" fill="#040b21" opacity=".52"/>
            <g transform={'translate(0 '+(pose.drop-385)+')'}>
              <Figure c={look(p)} pose={pose} t={beat} blink={p.dead?ease((t-5.15)/.75):0} wind={13*Math.sin(beat*6)}/>
            </g>
          </g>
        })}
        {!collapse&&t>=3.35&&t<=5.65&&<AnimeEffects effect={effect} t={t} start={origin(motion(beat,lead.dead?"down":"attack",effect,false),144+83*dash,effect)}/>}
      </g>
    </g>}
    <rect width="960" height="540" fill={'url(#'+id+'edges)'}/>
    {t<1.55&&<text x="480" y="55" textAnchor="middle" fill="#fff3dc" stroke="#0b1429" strokeWidth="4" paintOrder="stroke" fontSize="25" fontFamily="Georgia">{scene.name}</text>}
    {ending&&<g transform={'translate('+(faceRight?677:283)+' 0)'} opacity={ease((t-7.65)/.46)} textAnchor="middle">
      <rect x="-243" y="166" width="486" height="194" fill="#080c1c" opacity=".72"/>
      <path stroke="#dcbb8c" d="M-189 279H189"/>
      <text y="250" fontSize={outcome.length>13?38:52} fill="#ffdfad" fontFamily="Georgia">{outcome}</text>
      <text y="321" fontSize="21" fill="white">{scene.winner==='Ничья'?'Поединок завершён':'Победитель · '+scene.winner}</text>
    </g>}
  </>
}

