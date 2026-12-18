import React,{useId} from 'react';
import {AnimeFace} from './AnimeFace';

const ink='#101320',rim='#cfedff',shadow='#06091b',leather='#312631';
const tr=(x,y,a=0)=>'translate('+x+' '+y+') rotate('+a+')';
const rad=Math.PI/180;
function Leg({c,side,drop,stride,fall}){
  // Two-link solution keeps the soles planted as weight shifts through the hips.
  const hip=side*17, dx=side*(stride-17)+(side<0?-40:8)*fall;
  const dy=195-drop;
  const bend=Math.acos(Math.min(1,Math.hypot(dx,dy)/198))/rad;
  const angle=-Math.atan2(dx,dy)/rad-bend;
  return <g transform={tr(hip,174,angle)}>
    <path fill="#24273d" d="M-20-12Q-4-24 22-9L19 27L21 53L17 49L18 77L13 102L-15 103L-19 85L-15 87L-21 78L-18 72L-23 48Z"/>
    <path fill={shadow} opacity=".63" stroke="none" d="M-20-12L20-7L5 19L-9 31L6 27L-9 40L-11 68L8 83L-12 77L12 97H-15L-19 85L-16 85L-21 78L-18 72L-23 48Z"/>
    <path fill="none" stroke="#797a9e" d="M19 28L18 49L14 41M16 58L14 75L10 78"/>
    {side<0&&<g><path fill={ink} d="M-22 27L20 22V32L-22 37ZM-22 46L20 39V50L-22 56Z"/>
      <path fill={leather} d="M-25 19L-2 16L2 55L-23 60L-27 56Z"/><path fill="#62434a" d="M-26 19L-2 16V31L-14 37L-26 33Z"/><circle cx="-13" cy="31" r="2.5" fill="#e7b779"/></g>}
    <g transform={tr(0,99,2*bend)}>
      <path fill={ink} d="M-15-4L13-7L16 10L9 76L10 101H-11L-10 83L-18 26Z"/>
      <path fill="#38394c" d="M-18 13L11 19L7 75L-10 82L-17 33Z"/>
      <path fill="#141624" stroke="none" d="M-17 16L0 23L-9 74L7 69L-10 81Z"/>
      <path fill="none" stroke="#75738c" d="M-16 22L7 28L-15 35L6 42L-12 48L5 55L-10 62L6 67"/>
      <path fill={c.cloth} d="M-16-7Q-1-19 15-9Q20 9 2 19Q-13 19-16 10Z"/>
      <path fill={shadow} opacity=".5" d="M-15-7L2 2V19L-15 12Z"/>
      <path fill="none" stroke={rim} d="M-11-9L5-13L13-9"/>
      <g transform={tr(0,99,-angle-2*bend)}>
        <path fill="#141729" d="M-11-9L9-12L14-3L32 5Q37 8 35 16L13 17L-13 16Z"/>
        <path fill="#494857" d="M-12 8L8 11L34 9L35 16H-13Z"/>
        <path fill="none" stroke="#9791a3" d="M4-5L15-2M10 1L21 2M20 4L30 6"/>
      </g>
    </g>
  </g>
}

function Arm({c,upper,lower,far,steel,cast}){
  return <g transform={tr(far?36:-38,54,upper)}>
    <path fill={c.cloth} d="M-17-2Q-8-24 15-8L17 17L13 36L16 47L11 68H-13L-18 53L-14 49L-17 27Z"/>
    <path fill={shadow} stroke="none" opacity=".59" d="M-17-2L15-4L2 26L-9 32L9 38L-10 37L10 51L-13 46L0 57L11 55L11 68H-13L-18 53L-14 49Z"/>
    <path fill={steel} d="M-22 2Q-8-24 17-9L21 4L12 18L-12 23L-23 17Z"/>
    <path fill={c.cloth} d="M-21 3Q-7-16 15-7L19 4L-9 13L-21 12Z"/>
    <path fill={shadow} opacity=".44" d="M-21 4L-11 4L5-5L-7 13L-21 12Z"/>
    <path stroke={rim} fill="none" d="M-21 2Q-9-15 9-11"/>
    <path fill={c.accent} d="M-17 18L13 10L11 14L-9 21Z"/>
    <g transform={tr(0,64,lower)}>
      <path fill="#1c1b2c" d="M-14-3Q0-13 11-7L15 11L9 57L10 72L-10 74L-14 18Z"/>
      <path fill={steel} d="M-16 2Q-4-7 6-4L12 6L6 45L-11 52Z"/>
      <path fill={c.cloth} d="M-13 6L2 1L9 7L4 41L-9 48Z"/>
      <path fill={shadow} opacity=".54" d="M-13 6L2 1L-4 17L3 40L-9 47Z"/>
      <path stroke={rim} d="M-14 5L-10 39M6 1L10 7" fill="none"/>
      <path fill={leather} d="M-12 48L9 43L11 51L-11 57Z"/><path fill="#dbb27d" d="M-4 48L3 46L4 52L-3 54Z"/>
      {cast?<g fill={c.skin}><path d="M-9 65L-8 84L-12 98Q-10 101-8 98L-2 87L0 101Q3 104 4 100L5 86L10 97Q14 99 14 95L11 79L17 85Q21 86 20 82L10 68L6 64Z"/><path fill={ink} d="M-10 58L9 56L12 77L-7 82Z"/></g>:
      <g><path fill={c.skin} d="M-9 71L9 67L13 76L9 86L-5 88L-11 81Z"/>
      <path fill={ink} d="M-9 60L10 59L13 72L4 80L-11 78Z"/><path strokeWidth=".9" d="M-5 80L-4 87M0 80L1 87M5 79L6 85"/></g>}
    </g>
  </g>
}

function Coat({c,steel,wind}){
  return <>
    <path fill={c.cloth} d={'M-34 132Q-57 187 '+(-100+wind)+' 252L-67 233L-71 249L-27 211L-22 223L1 170L29 216L53 206L36 141Z'}/>
    <path fill={shadow} opacity=".65" d={'M-34 141L-44 191L-70 229L-46 210L-56 227L-27 211L-22 223L1 170L29 216L50 205L35 158Z'}/>
    <path fill={c.skin} d="M-13 3L13 10L14 32L29 41L8 74L-26 44L-12 29Z"/>
    <path fill="#823e52" stroke="none" opacity=".55" d="M-13 5L14 13L14 29L-4 43L-12 29Z"/>
    <path fill={c.cloth} d="M-43 42L-17 29L7 53L21 32L39 41L42 76L34 118L38 146L46 175L15 190L6 162L-20 201L-53 182L-36 135L-48 71Z"/>
    <path fill={shadow} stroke="none" opacity=".56" d="M-43 43L-19 37L4 81L24 85L-6 86L8 106L35 91L20 108L34 109L6 127L-16 122L-28 170L-45 180L-20 189L2 156L-20 201L-53 182L-36 135L-48 71Z"/>
    <path fill="#171829" d="M-11 47L7 53L25 40L-1 141L-19 140L5 76Z"/>
    <path stroke={c.accent} strokeWidth="2" fill="none" d="M24 42L-12 144L-25 192L-46 181M-13 47L2 77M36 125L43 173L18 185"/>
    <path fill={leather} d="M-36 46L-26 41L37 119L39 138Z"/>
    <path stroke="#95675b" fill="none" d="M-32 47L34 125"/>
    <path fill={steel} d="M-14 72L-2 62L11 78L-1 88Z"/><path fill={leather} d="M-10 72L-2 66L7 77L-1 84Z"/>
    <path fill="#191a2b" d="M-37 122L37 130L39 149L-40 140Z"/>
    <path fill={leather} d="M-39 140L38 126L39 138L-42 154Z"/>
    <path fill={steel} d="M-6 131L14 128L17 143L-3 147Z"/>
    <path fill={ink} d="M-2 134L11 132L13 140L0 142Z"/>
    <path fill={c.accent} d="M2 137L6 133L10 136L6 141Z"/>
    <path fill={leather} d="M-43 125L-21 129L-23 159L-46 156Z"/>
    <path fill="#55404b" d="M-43 125L-21 129L-22 141L-34 145L-45 138Z"/>
    <circle cx="-34" cy="139" r="2.4" fill={steel}/>
    <path fill="none" stroke="#e9efff" opacity=".46" d="M38 44L41 70L35 98M30 78L14 82M-39 161L-47 177"/>
  </>
}
const rest={lean:0,head:0,drop:0,stride:42,near:8,elbow:-14,far:-12,wrist:14,anger:0};
export function Figure({c,pose={},blink=0,wind=0,t=0,bust=false}){
  const p={...rest,...pose},id=useId().replaceAll(':',''),steel='url(#'+id+')';
  const scarf=c.gear==='scarf',trim=scarf?c.accent:c.cloth;
  return <g stroke={ink} strokeWidth="1.35" strokeLinejoin="round" strokeLinecap="round">
    <defs><linearGradient id={id} x2=".8" y2=".55">{['#6c7186','#f8e1bc','#8f735e','#d6b484','#413948'].map((v,i)=><stop key={i} offset={i/4} stopColor={v}/>)}</linearGradient></defs>
    {!bust&&[-1,1].map(side=><Leg key={side} side={side} c={c} drop={p.drop} stride={p.stride} fall={p.fall||0}/>)}
    <g transform={'rotate('+p.lean+' 0 174)'}>
      {scarf&&<g fill={trim}>
        <path d={'M-17 33Q-54 '+(31-wind)+' -81 49T-157 '+(52+wind)+'L-142 '+(62+wind)+'L-155 '+(72+wind)+'Q-113 84 -75 64T-15 52Z'}/>
        <path fill={shadow} stroke="none" opacity=".45" d={'M-17 33Q-49 '+(29-wind)+' -81 49T-157 '+(52+wind)+'Q-110 80 -78 55T-18 48Z'}/>
        <path d={'M-17 36Q-55 69 -112 '+(89+wind)+'L-102 '+(91+wind)+'L-109 '+(99+wind)+'Q-37 89 -14 54Z'}/>
      </g>}
      {!bust&&<Arm c={c} far upper={p.far} lower={p.wrist} steel={steel} cast={p.cast}/>}
      <Coat c={c} wind={wind} steel={steel}/>
      <Arm c={c} upper={p.near} lower={p.elbow} steel={steel} cast={p.open}/>
      <path fill={trim} d="M-28 18L-6 28L26 21L23 44L4 55L-25 43Z"/>
      <path fill={shadow} stroke="none" opacity=".45" d="M-26 26L8 40L24 30L10 43L22 41L4 54L-23 43Z"/>
      <path stroke="#fff" opacity=".34" fill="none" d="M-22 23L-5 30L21 25M11 44L20 39"/>
      <g transform={'rotate('+p.head+' 0 18)'}>
        <AnimeFace c={c} blink={blink} wind={wind} anger={p.anger} t={t}/>
      </g>
    </g>
  </g>
}

