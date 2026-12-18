import React from 'react';
import amber from '../assets/irises/kingan.jpg?inline';
import tide from '../assets/irises/aoigan.jpg?inline';
import storm from '../assets/irises/ikadzutigan.jpg?inline';

// Embedded textures travel with the serialized SVG into the WebGL lens.
const textures = {kingan:amber, aoigan:tide, ikadzutigan:storm};
function repeat(count, draw, start=0) {
  return Array.from({length:count},(_,i)=>
    <g key={i} transform={'rotate('+(start+i*360/count)+')'}>{draw(i)}</g>);
}

function SolarSeal({level, metal}) {
  const awakened = level===4;
  return <g strokeLinejoin="round">
    {[32,51,70].slice(0,level).map((r,i)=>
      <g key={r} fill="none">
        <circle r={r} stroke="#210900" strokeWidth="4.6"/>
        <circle r={r} stroke={metal} strokeWidth="2.3"/>
        <circle r={r+3.5} stroke="#ffeeae" strokeWidth="1.6" strokeDasharray={'1 '+(Math.PI*(r+3.5)/(12+i*6)-1)}/>
      </g>)}
    {repeat(awakened?8:4,()=> <g>
      {awakened && <path d="M0 -80 L7 -49 0 -16 -7 -49Z" fill="#291002" stroke={metal} strokeWidth="1.6"/>}
      <path d="M0 -80 L6 -69 0 -58 -6 -69Z" fill={metal} stroke="#492000"/>
      <path d="M0 -76 V-62 L-4 -69Z" fill="#fff7c2"/>
      {awakened && <path d="M0 -60V-19" stroke="#fff6bc" strokeWidth="1.6"/>}
    </g>,awakened?22.5:0)}
    {awakened && <path d="M0 -51 36 -36 51 0 36 36 0 51 -36 36 -51 0 -36 -36Z" stroke="#fff6b2" strokeWidth="1.7" fill="none"/>}
    <path d="M0 -28 Q21 0 0 28 Q-21 0 0 -28" stroke={metal} strokeWidth="2.5" fill="#0d0604"/>
  </g>;
}

function TidalSeal({level,glass}) {
  const awakened=level===4;
  return repeat(awakened?8:level,()=> <g>
    <path d="M-4 -16 Q-45 -43 3 -79 Q-30 -42 -4 -16" fill="#74f7ff" opacity=".65"/>
    <path d="M-10 -35 Q-22 -57 12 -78" stroke="#bcffff" strokeWidth=".85" fill="none"/>
    <path d={awakened?'M-5 -18 Q-26 -54 18 -76 Q5 -50 8 -38 Q9 -25 -5 -18Z':'M12 -75 C6 -57 19 -54 13 -42 C6 -27 -15 -35 -14 -49 Q-13 -62 12 -75Z'}
      stroke="#011326" strokeWidth="4.2" fill={glass}/>
    <path d={awakened?'M-5 -20 Q-21 -53 16 -74 Q-8 -52 -5 -20':'M-11 -44 Q-15 -56 10 -72 Q-7 -57 -11 -44'}
      fill="#d5ffff"/>
    <path d="M-8 -37 Q0 -31 8 -40" stroke="#7ffaff" strokeWidth="1.6" fill="none"/>
    <ellipse cx="-5" cy="-51" rx="2" ry="4" transform="rotate(21 -5 -51)" fill="white"/>
    <circle cx="18" cy="-38" r="1.8" fill="#beffff"/>
    <circle cx="21" cy="-44" r=".9" fill="#beffff"/>
  </g>);
}

function ThunderSeal({level}) {
  const awakened=level===4;
  return repeat(awakened?6:level,i=> <g transform={i%2?'scale(-1 1)':undefined}>
    <path d="M2 -50 L-16 -56 -17 -65 -30 -76 M-16 -56 L-27 -58 M5 -39 L21 -47 20 -53 28 -55" fill="none" stroke="#afceff" strokeWidth="1.3"/>
    <path d="M12 -82 L-15 -44 -4 -45 -15 -16 16 -54 4 -52Z"
      stroke={awakened?'#a8edff':'#180525'} strokeWidth="3" fill={awakened?'#0a031d':'#75deff'}/>
    <path d="M10 -77 L-9 -47 6 -49 -12 -20 11 -51 1 -50Z" fill={awakened?'#b47fff':'white'}/>
    <path d="M-9 -46 l6 -1 -2 -7 3 6 7 -2 -7 4 1 6 -3 -5Z" fill="#fff"/>
  </g>,awakened?15:0);
}

export default function ElementIris({kind,stage,uid}) {
  const level=stage.endsWith('awakened')?4:Number(stage.slice(-1))||1;
  const gold=kind==='kingan', water=kind==='aoigan';
  const rim=gold?'#ffdd7c':water?'#65faff':'#d6afff';
  const paint='facet'+uid;
  const fill='url(#'+paint+')';
  const colors=gold?['#ffefac','#99500c','#fff9d1','#ed9926','#fff3ae']:['#a1fffa','#069ad3','#032c69','#007ab6','#75ffff'];
  return <g data-element={kind} data-level={level}>
    <defs><linearGradient id={paint} x1="0" y1="0" x2=".48" y2="1">
      {colors.map((color,i)=><stop key={i} offset={i/4} stopColor={color}/>)}
    </linearGradient></defs>
    <image href={textures[kind]} x="-89" y="-89" width="178" height="178"/>
    <circle r="86" fill="#030419" opacity={.25-.05*level}/>
    {gold?<SolarSeal level={level} metal={fill}/>:water?<TidalSeal level={level} glass={fill}/>:<ThunderSeal level={level}/>}
    <circle r="14" fill="#02030c" stroke={rim} strokeWidth="1.4"/>
    <circle r="11" fill="none" stroke={rim} strokeWidth=".6" opacity=".52"/>
    {level===4 && repeat(4,()=> <path d="M0 -10 Q0 -2 4 0 Q0 0 0 4 Q0 0 -4 0 Q0 -2 0 -10" fill={rim}/>)}
  </g>;
}
