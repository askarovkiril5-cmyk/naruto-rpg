import React from 'react';
import crimson from '../assets/irises/sharingan.jpg?inline';
import violet from '../assets/irises/rinnegan.jpg?inline';
import pearl from '../assets/irises/byakugan.jpg?inline';
import glacier from '../assets/irises/tenseigan.jpg?inline';

const ink = '#07050d';
const turn = (n, draw, start=0) => Array.from({length:n},(_,i)=>
  <g key={i} transform={'rotate('+(start+360*i/n)+')'}>{draw(i)}</g>);

// The texture lives on the iris plane. Highlights stay fixed on the outer lens.
function Ground({src, color, strength, mini}) {
  return <>
    <circle r="96" fill={color}/>
    {!mini && <image x="-92" y="-92" width="184" height="184" href={src} opacity={strength}/>}
  </>;
}

function Commas({r,count,scale,start=0}) {
  return turn(count,()=> <g data-tomoe="" transform={'translate(0 -'+r+') scale('+scale+')'} fill={ink}>
    <path d="M-10 0 C-10 -17 7 -25 24 -17 C11 -18 6 -12 9 -5 A10 10 0 1 1 -10 0Z"/>
  </g>,start);
}

function Sharingan({count,mini}) {
  return <g data-design={'sharingan_'+count}>
    <Ground src={crimson} color="#f02030" strength=".74" mini={mini}/>
    <circle r="49" fill="none" stroke={ink} strokeWidth={mini?3.2:1.8}/>
    <Commas r={49} count={count} scale={mini?1.26:1.03} start={count===1?180:count===2?30:0}/>
    <circle r={mini?16:14} fill={ink}/>
  </g>;
}

function RippleEye({nine,six,mini}) {
  const rows=nine?3:six?2:0;
  return <g data-design={nine?'rinne_sharingan':six?'rinnegan_sasuke':'rinnegan'}>
    <Ground src={nine?crimson:violet} color={nine?'#f53042':'#bea9db'} strength={nine ? .52 : .49} mini={mini}/>
    {[24,43,62,80].map((r,i)=><g key={r}>
      {!mini && <circle r={r+1.9} stroke={nine?'#ff8776':'#faf4ff'} opacity=".52" strokeWidth="1.25" fill="none"/>}
      <circle data-ripple="" r={r} fill="none" stroke={ink} strokeWidth={mini?3.8:2.15}/>
      {i<rows && <Commas r={r} count={3} scale={mini ? .69 : .55} start={i%2?60:0}/>}
    </g>)}
    <circle r={mini?11:10.5} fill={ink}/>
  </g>;
}

function PaleEye({level,mini,uid}) {
  const id='moonPearl'+uid;
  return <g data-design={'byakugan_'+level}>
    <Ground src={pearl} color="#e7e2f6" strength={.27+level*.16} mini={mini}/>
    <defs><radialGradient id={id}>
      <stop stopColor="#fefcff"/><stop offset=".42" stopColor="#ebe6ff"/>
      <stop offset=".9" stopColor="#c4bcd9"/><stop offset="1" stopColor="#aba1c2"/>
    </radialGradient></defs>
    {!mini && level>1 && turn(level===3?12:7,i=>
      <g fill="none" stroke="#67588c" strokeLinecap="round" opacity={level===3 ? .43 : .24}>
        <path d={'M0 -88 Q-6 -77 2 -69 T'+(i%2?4:-4)+' '+(-68+level*6+i%4)} strokeWidth="1.25"/>
        <path d="M1 -70 Q9 -68 12 -59 M-1 -75 Q-10 -73 -14 -65" strokeWidth=".7"/>
      </g>,13)}
    <circle r={34-level*2} fill={'url(#'+id+')'} stroke="#897fa2" strokeWidth={mini?level+1:.6+level*.55}/>
    <circle r="14" fill="#f7f5ff" opacity=".82"/>
    <path d="M-20 10 Q-8 31 16 17" stroke="white" strokeWidth="1.7" opacity=".62" fill="none"/>
  </g>;
}

function HeavenlyEye({mini,uid}) {
  const id='flower'+uid;
  return <g data-design="tenseigan">
    <Ground src={glacier} color="#0071ac" strength=".92" mini={mini}/>
    <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
      <stop stopColor="#50edff" stopOpacity=".33"/><stop offset=".53" stopColor="#eaffff"/>
      <stop offset="1" stopColor="#69faff"/>
    </linearGradient></defs>
    {turn(8,()=> <g data-petal="">
      <path d="M0 -18 Q-25 -38 0 -76 Q25 -38 0 -18Z" fill={'url(#'+id+')'} stroke="#c3ffff" strokeWidth={mini?3:1.4}/>
      <path d="M0 -23 Q-9 -39 0 -61 Q9 -39 0 -23Z" fill="#0496dc" opacity=".85"/>
      {!mini && <path d="M0 -68 L1.5 -39 0 -28 -1.5 -40Z M-12 -29 L-24 -59 -16 -29Z" fill="#edffff"/>}
    </g>)}
    <circle r="24" fill="#73fdff" stroke="#edffff" strokeWidth="2"/>
    <circle r="16" fill="#021434" stroke="#0488c8" strokeWidth="2"/>
  </g>;
}

const blades={
  itachi:'M-19 -11 C-38 -39 -18 -80 32 -79 C7 -66 5 -36 24 -9 L0 10Z',
  kamui:'M-19 -8 L-9 -83 Q39 -81 73 -41 L43 -47 16 -8 1 13Z',
  shisui:'M-31 -20 Q-21 -66 14 -83 Q12 -52 31 -22 L0 12Z',
};

function Mangekyo({pattern,mini,uid}) {
  if(pattern==='sasuke_ms') {
    const petal='M0 -83 Q-54 0 0 83 Q54 0 0 -83Z';
    const id='star'+uid;
    return <g data-design={pattern}>
      <circle r="96" fill={ink}/>
      <defs><clipPath id={id}>{[0,60,120].map(a=>
        <path key={a} d={petal} transform={'rotate('+a+')'}/>)}</clipPath></defs>
      <g clipPath={'url(#'+id+')'}><Ground src={crimson} color="#ff233a" strength=".56" mini={mini}/></g>
      {turn(3,()=> <path d={petal} fill="none" stroke={ink} strokeWidth={mini?4:2.8}/>)}
      <circle r="13" fill={ink}/>
    </g>;
  }
  const madara=pattern==='madara_ms', shisui=pattern==='shisui';
  return <g data-design={pattern} fill={ink}>
    <Ground src={crimson} color="#f91e32" strength=".58" mini={mini}/>
    {madara?<g>
      <circle r="48" fill="none" stroke={ink} strokeWidth="17"/>
      {turn(3,()=> <g>
        <circle cy="-48" r="23"/>
        <circle cy="-48" r="10.5" fill="#f12232"/>
      </g>)}
      <circle r="15"/>
    </g>:<g>
      {pattern==='kamui' && <circle r="53" stroke={ink} strokeWidth={mini?6:4} fill="none"/>}
      {turn(shisui?4:3,()=> <path d={blades[pattern]}/>)}
      <circle r={shisui?35:24}/>
      <circle r={shisui?21:13} fill="#f22132"/>
      {shisui && <circle r="10"/>}
    </g>}
  </g>;
}

export default function LineageIris({stage,pat,fam,uid,mini}) {
  if (/^sharingan_[123]$/.test(stage)) return <Sharingan count={Number(stage.slice(-1))} mini={mini}/>;
  if (/rinne/.test(fam+stage+pat) || pat==='kaguya') {
    const nine=[fam,stage,pat].some(x=>x.includes('rinne_sharingan')||x==='kaguya');
    const six=stage.includes('awakened')||pat==='sasuke'||stage==='rinnegan_sasuke'||pat==='rinnegan_sasuke';
    return <RippleEye nine={nine} six={six} mini={mini}/>;
  }
  if (stage==='byakugan_awakened'||/tensei/.test(stage+fam+pat)) return <HeavenlyEye uid={uid} mini={mini}/>;
  if (/byakugan/.test(fam+stage)) return <PaleEye level={Number(stage.slice(-1))||1} uid={uid} mini={mini}/>;
  const pattern=({sasuke:'sasuke_ms',madara:'madara_ms',mangekyo:'sasuke_ms'})[pat]||pat;
  if(pattern==='sasuke_ms'||pattern==='madara_ms'||Object.hasOwn(blades,pattern))
    return <Mangekyo pattern={pattern} mini={mini} uid={uid}/>;
  return <Sharingan count={3} mini={mini}/>;
}
