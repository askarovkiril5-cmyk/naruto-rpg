import React, {useId} from 'react';

// All positions are derived from the film clock, including shards and sparks.
// Scrubbing through the impact must reproduce the same drawing.
const ink = {
  fire:      ['#ae2436','#ff541c','#ffcb43','#fff8be'],
  lightning: ['#462893','#656aff','#72f0ff','#f6ffff'],
  earth:     ['#241d32','#815354','#de9456','#ffe7a1'],
  wind:      ['#13727d','#52dfba','#abffda','#f3fffb'],
  melee:     ['#932e53','#f9625c','#ffbd70','#fffbe4'],
  water:     ['#153e90','#0081d4','#29defa','#d7ffff']
};
const idx = Array.from({length:43},(_,i)=>i);
const clamp = x=>Math.max(0,Math.min(x,1));
const ease = x=>1-(1-clamp(x))**3;
const arc = 'M-6 0Q16-85 153-103Q30-67 18-1L23-22Q17 7-6 0Z';
const plume = 'M3 0Q-10-51-68-46Q-97-45-118-76Q-118-45-76-31C-102-14-160-55-173-78Q-157-33-121-26Q-184-42-224-11Q-197-27-150-7Q-170-3-176 11Q-134-18-90 13C-105 19-120 36-163 23Q-135 49-89 34Q-106 49-126 51C-88 68-55 29-43 36Q-55 51-62 50Q-21 45 3 0Z';
function Element({kind,p,t,hit,colors}) {
  const [dark,mid,light,white]=colors;
  const frame=Math.floor(t*24);
  const spread=ease(hit/.45);
  const scale=.2+.8*p+.8*spread;
  switch(kind) {
    case 'fire': return <g transform={`scale(${scale} ${scale*(1+.07*Math.sin(frame))})`}>
      <path d={plume} fill={mid} stroke={dark} strokeWidth="2"/>
      <path d={plume} transform={`scale(.87 .72) rotate(${3*Math.sin(frame*.7)})`} fill={light}/>
      <path fill={white} d="M0-2Q-12-36-72-18L-50-17Q-79-4-127-25Q-81 5-50 3Q-69 19-108 21Q-60 24-39 12Q-52 28-65 28Q-12 26 0-2"/>
      {idx.slice(0,10).map(i=><path key={i} fill={i%3?light:mid}
        transform={`translate(${-20-(i*41+t*237)%210} ${(i%2?1:-1)*(34+i*17%36)+6*Math.sin(i+frame*.4)}) scale(${.2+i%4*.21})`}
        d="M0 0Q-9-18-36-8Q-21-10-20-5Q-35 0-51-12Q-31 11 0 0"/>)}
    </g>;
    case 'lightning': return <g strokeLinejoin="bevel" fill="none">
      {idx.slice(0,7).map(i=>{
        const x=(i===0?12:4+i%4), phase=frame*.59+i*11;
        let path='M0 0';
        for(let n=1;n<=x;n++) path+=' L'+(-n*17+(n%2?8:-8))+' '+Math.round(21*Math.sin(n*3.7+phase)+n*(i?3:0));
        return <g key={i} transform={`rotate(${i===0?0:i*52+frame*.9}) scale(${(i===0?.86:scale)})`}>
          <path d={path} stroke={mid} strokeWidth={i?7:20} opacity=".55"/>
          <path d={path} stroke={light} strokeWidth={i?3:10}/>
          <path d={path} stroke={white} strokeWidth={i?1.5:5}/>
          <path d="M-64 21L-77 46L-84 41L-121 95L-85 45L-77 50Z" fill={light}/>
        </g>
      })}
    </g>;
    case 'water': return <g transform={`scale(${scale})`}>
      {[-1,1].map(s=><g key={s} transform={`scale(1 ${s}) rotate(${Math.sin(t*12+s)*8})`}>
        <path d="M4 0C-15-40-36-49-89-25S-181 15-228-40Q-207 21-122 12L-132 22Q-73-6-38 17Z" fill={dark}/>
        <path d="M0 0C-82-82-120 65-228-40Q-171 39-86-2Q-51-24 0 0" fill={mid}/>
        <path d="M3 0C-63-108-157 56-212-46C-170 54-73-69-27-11L-51-31Z" fill={light}/>
        <path d="M-4-12Q-37-64-108-20C-65-37-59-48-24-28Q-55-32-62-21Q-45-32-4-12M-114-13Q-185 25-228-40Q-174 15-114-13" fill={white}/>
      </g>)}
      <g transform={`rotate(${t*350})`}>
        {[0,120,240].map(a=><g key={a} transform={`rotate(${a})`}>
          <path d="M-12 0C-12-69 72-76 58-13Q52-32 43-22Q50-47 33-31Q40-49 24-35Q9-24 12-2Z" fill={light}/>
          <path d="M-9-23C14-76 69-60 58-13Q52-32 43-22Q50-47 33-31Q40-49 24-35Q32-48 10-36L22-45Q5-39-9-23" fill={white}/>
        </g>)}
      </g>
    </g>;
    case 'earth': return <g>
      {idx.slice(0,5).map(i=>{
        const h=ease((p-.185*i)*6)*(1-.72*ease((hit-.08)/.84));
        return h>0&&<g key={i} transform={`translate(${-170*p+30*i} 204) skewX(-16) scale(${.8+i*.06} ${h*(.33+i*.18)})`}>
          <path d="M-31 0L-44-93L-13-187L19-221L43-71L38-3Z" fill={mid} stroke={dark} strokeWidth="2"/>
          <path d="M-31 0L-44-93L-13-187L19-221L-15-139L-6-68L-22-80L-9 0Z" fill={dark}/>
          <path d="M19-221L43-71L38-3L10-95L23-81L-1-134Z" fill={light}/>
          <path d="M19-221L1-141L9-147L4-124L22-166M-13-187L19-221L-21-157Z" fill={white}/>
          <path d="M-25-139L-2-129L-8-121L16-102L-4-121L3-129Z" fill={dark}/>
        </g>
      })}
      <path fill={light} opacity=".9" d="M-254 205L-115 193L-165 177L-75 194L-55 159L-51 190L67 163L36 191L136 201Z"/>
    </g>;
    case 'melee': return <g transform={`rotate(${-53+45*p+29*spread}) scale(${.36+p*.86} ${p})`}>
      <path d="M-272-136Q39-108 57 153Q-13-65-272-136" fill={mid}/>
      <path d="M-278-134Q12-118 57 153Q7-87-278-134M-209-83Q-62-46 27 92Q-87-50-209-83" fill={white}/>
      <path d="M-161-138Q53-83 66 131Q48-94-161-138" fill={light}/>
      <path d="M-180-47L5-1L-181-36Z" fill={white}/>
    </g>;
    default: return <g transform={`rotate(-16) scale(${scale*.72} ${scale}) rotate(${-510*t})`}>
      {[0,120,240].map(a=><g key={a} transform={`rotate(${a})`}>
        <path d={arc} fill={mid} opacity=".7"/><path d={arc} transform="scale(.94 .99)" fill={light}/>
        <path d="M-13 14Q9-95 160-102Q14-90 0 17M-22-11Q13-113 122-110Q10-116-22-11" fill={white}/>
      </g>)}
    </g>;
  }
}

export function AnimeEffects({effect,t,start=[410,258]}) {
  const id='burst'+useId().replaceAll(':','');
  if(t<3.35||t>=5.65)return null;
  const colors=ink[effect]||ink.wind;
  const [dark,mid,light,white]=colors;
  const hit=t-4.45, charge=ease((t-3.35)/.68);
  const p=clamp((t-4.01)/.44)**2;
  const impact=ease(hit/.21), burst=1-ease(hit/.58);
  const x=start[0]*(1-p)+632*p,y=start[1]*(1-p)+218*p-35*p*(1-p);
  const earth=effect==='earth';
  return <g pointerEvents="none" opacity={charge*(1-clamp((hit-.87)/.33))}>
    <defs>
      <radialGradient id={id}>
        <stop stopColor={white}/><stop offset=".19" stopColor={light} stopOpacity=".9"/>
        <stop offset=".48" stopColor={mid} stopOpacity=".5"/><stop offset="1" stopColor={mid} stopOpacity="0"/>
      </radialGradient>
    </defs>
    <g transform={`translate(${x} ${y})`}>
      <circle r={charge*(92+p*62+impact*210)} fill={`url(#${id})`} opacity={burst}/>
      {t<4.44&&<g opacity={1-p}>
        {idx.slice(0,16).map(i=>{
          const a=(t*1.3+i*.27)%1;
          return <path key={i} fill={i%2?light:white} transform={`rotate(${i*137+t*100}) translate(${120*(1-a)} 0) scale(${Math.sin(Math.PI*a)})`} d="M0 0Q3-5 23 9Q5 2 0 0"/>
        })}
      </g>}
      <g opacity={1-clamp(hit/(earth?1:.42))} transform={`scale(${earth?1:charge*(.4+.6*ease((t-3.95)/.45))})`}>
        <Element kind={effect} colors={colors} p={p} hit={hit} t={t}/>
      </g>
      <circle fill={white} r={charge*(effect==='melee'?5:11)*(1+impact*6)} opacity={burst}/>
      {hit>=0&&<>
        <g opacity={burst} transform={`scale(${.25+impact})`}>
          {idx.slice(0,13).map(i=><path key={i} fill={i%3?white:light} transform={`rotate(${i*137}) scale(${.35+i*17%9*.1} 1)`} d="M-5-21L84-10L64-5L228 0L43 9L59 16L-5 21Z"/>)}
          <ellipse rx="102" ry="158" stroke={white} strokeWidth="3" fill="none" transform="rotate(21)" strokeDasharray="175 33 20 7"/>
        </g>
        {idx.map(i=>{
          const a=i*2.4, v=140+i*71%430;
          const u=hit*(1.33-.3*hit);
          const dx=(Math.cos(a)*v+95)*u,dy=(Math.sin(a)*v-180)*u+(earth?590:effect==='fire'?38:295)*hit*hit;
          return <g key={i} transform={`translate(${dx} ${dy}) rotate(${a*57.3+(earth?hit*215:0)}) scale(${(.25+i%6*.15)*(1-clamp(hit*.88))})`}>
            {earth?<><path d="M-14 4L-6-12L13-7L19 13L-4 16Z" fill={dark}/><path d="M-14 4L-6-12L13-7L3 0Z" fill={light}/></>:
              <path fill={i%4===0?mid:i%2?light:white} d={effect==='water'?'M-20 0Q10-10 8 0Q10 10-20 0':'M-38 0L0-3L10 0L0 3Z'}/>}
          </g>
        })}
      </>}
    </g>
  </g>;
}
