import React,{memo,useId} from 'react';

// Sky, low clouds, horizon, glancing light, mountains, middle distance, ink, ground.
const palettes={
  forest:['#114566','#4eafad','#ffffbb','#fff7b8','#6dada0','#215962','#082533','#508674'],
  valley:['#294979','#52adc4','#fed3b0','#ffefd6','#6492a1','#325272','#10283e','#398dad'],
  desert:['#544376','#ef7a62','#ffdb83','#fff5b8','#d26c58','#7e3b52','#321e3c','#efa261'],
  coast:['#0b143c','#294e84','#8acbdb','#beffff','#365987','#213450','#091431','#2c6c8d'],
  canyon:['#1b3762','#8a8795','#ffb980','#ffe1a9','#a36468','#573856','#1a1b38','#a46158'],
  rain:['#0c112a','#385777','#a0cbd6','#aaf2ff','#466585','#1c3156','#070f26','#395780'],
  snow:['#172e69','#739ed8','#f3f7ff','#e1fcff','#91aed0','#526c9f','#203762','#bdd6f4'],
  arena:['#423870','#bf697d','#ffcb8c','#ffdc98','#9a576c','#4e3050','#1f1731','#ad6663']
};
const range=n=>Array.from({length:n},(_,i)=>i);
const random=i=>Math.abs(Math.sin(i*829.179+7)*4173.19)%1;
const repeat=(n,fn)=>range(n).map(fn).join(' ');
const url=id=>'url(#'+id+')';

function cloud(seed) {
  const n=i=>random(i+seed);
  return 'M-170 5 Q-155 1-124 0 '+repeat(21,i=>{
    const y=-n(i)*21-43*Math.exp(-((i-11)**2)/23)-31*Math.exp(-((i-6)**2)/9);
    return 'Q'+(-118+i*12)+' '+(y-16)+' '+(-112+i*12)+' '+y;
  })+'L196 0 111 4 146 6 30 9 65 12 -109 12 -21 7Z';
}

const Sky=memo(function Sky({id,p,night}){
  const [,mid,,lit,,shadow]=p;
  return <>
    {night&&<path fill={lit} opacity=".78" d={repeat(155,i=>'M'+random(i)*1000+' '+random(188+i)*235+'h'+(i%3+1)*.58+'v1h-'+(i%3+1)*.58+'Z')}/>}
    <circle cx="610" cy="153" r="285" fill={url(id+'glow')}/>
    <circle cx="610" cy="153" r={night?58:39} fill="#ffffea"/>
    {night&&<path fill={lit} opacity=".45" d="M595 100l12 16-16 4-12 28 11 22 12 3 13 21-18 8-26-12-15-34 7-25 19-23Z M632 112l18 11 7 15-13-1-15-14Z"/>}
    {range(15).map(i=><g key={i} transform={'translate('+(random(i)*1240-140)+' '+(random(i+16)*237+32)+') scale('+(random(i+38)*1.3+.38)+' '+(random(i+78)*.65+.2)+')'} opacity={i%3===1?.52:.32}>
      <path fill={lit} d={cloud(i*45)}/>
      <path fill={night?shadow:mid} d={cloud(i*45)} transform="translate(-7 2) scale(1 .85)"/>
      <path fill={lit} d="M-252 8l154-4-42 6Z M-45 17l210-6-48 5Z M52 21l49-2-7 2Z"/>
    </g>)}
    <path fill={lit} opacity=".41" d={repeat(38,i=>'M'+(random(99+i)*1120-170)+' '+(25+random(192+i)*270)+'l'+(random(i)*152+31)+' -4 -32 3Z')}/>
    <path fill={lit} opacity=".095" d="M603 151L33 373H188Z M610 150L195 373H234Z M612 150L777 373H937Z"/>
  </>
});

function ridge(i,base,amp) {
  return 'M-110 399 '+repeat(125,k=>{
    const t=k*.18+i*3;
    const y=base+(Math.cos(t)+.44*Math.sin(2.41*t)+.12*Math.cos(7.3*t)+.25*random(72+k))*amp;
    return 'L'+(k*10-110)+' '+Math.round(y);
  })+'V420Z';
}

function Scarp({p,x,y,s,sign}) {
  const [,,,lit,far,mid,ink]=p;
  return <g transform={'translate('+x+' '+y+') scale('+s*sign+' '+s+')'}>
    <path fill={mid} d="M-290-21L-215-26-180-13-71-11-68-2-13 0 0 21-5 54 19 88 11 110 19 145 51 148 64 167 61 179 83 196 98 227 96 263 152 319 156 510H-290Z"/>
    <path fill={far} d="M-287-20L-175-13-165-4-101 2-71-10-68 4-57 32-29 43-27 102-17 136-19 78-10 57 11 116 18 146 48 149 64 167 56 169 38 159 31 198 27 173-21 185-33 126-39 154-57 107-72 112-66 55-139 14-207 11Z M64 189L82 196 98 227 94 262 147 322 131 332 84 286 70 227 76 222Z"/>
    <path fill={ink} opacity=".71" d="M-270 10L-125 33-97 65-119 116-99 151-76 111-81 145-35 169-26 229-43 240-8 307-4 254 19 235 40 324 70 321 82 275 101 332 149 439H-270Z"/>
    <path fill={lit} opacity=".87" d="M-180-13L-71-11-68-2-13 0 0 21-5 39-18 6-38 12-33 5-75 4-82-6Z M18 146L51 148 61 162 47 152 39 155Z"/>
    <path fill={ink} opacity=".4" d={repeat(54,i=>'M'+(-207+random(i)*177)+' '+(random(i+100)*241+5)+'l'+(i%11+2)+' 5 -2 '+(12+random(100-i)*51)+'Z')}/>
  </g>
}

const World=memo(function World({terrain,p,id}){
  const [,,haze,lit,far,mid,ink,ground]=p;
  const desert=terrain==='desert',snow=terrain==='snow',forest=terrain==='forest',rain=terrain==='rain',valley=terrain==='valley',coast=terrain==='coast';
  return <>
    <path d={ridge(1,coast?348:267,coast?14:51)} fill={far} opacity=".73"/>
    <path d={ridge(2,coast?358:309,coast?9:33)} fill={mid} opacity=".53"/>
    {snow&&<g>
      <path d="M-60 314L36 216 81 223 194 123 223 148 265 100 313 148 353 168 424 248 537 268 684 178 703 189 813 80 998 240V373H-60Z" fill={mid}/>
      <path d="M-60 314L36 216 81 223 194 123 223 148 265 100 313 148 353 168 424 248 537 268 684 178 703 189 813 80 998 240 874 170 922 231 833 158 825 176 809 111 802 161 757 194 769 162 690 245 685 200 538 286 385 254 349 207 352 225 284 162 264 116 250 159 233 162 194 223 212 178 186 179 149 215 171 164Z" fill={lit}/>
      <path d={ridge(3,325,28)} fill={ink} opacity=".76"/>
    </g>}
    {(forest||snow)&&[0,1,2].map(k=><g key={k} fill={[far,mid,ink][k]} opacity={k===2?.85:.78}>
      {range(22).map(i=>{
        const x=i*55-90+random(i+k)*37;
        const s=(.4+.65*random(59+i+k*3))*(.5+Math.abs(x-515)/730)*(k+1)*(snow?.46:1);
        return <use key={i} href={'#'+id+(forest?'tree':'fir')} transform={'translate('+x+' '+(380-random(i+55)*31)+') scale('+s+')'}/>;
      })}
    </g>)}
    {(forest||snow)&&<path d={ridge(4,366,13)} fill={ink} opacity=".75"/>}
    {forest&&<>
      {[0,1].map(i=><g key={i} transform={i?'translate(960 0) scale(-1 1)':''}>
        <path fill={ink} d="M-87-39L68-32 82 74 241-10 190 36 313 7 128 66 85 103 71 287 114 354 185 380H-90Z"/>
        <path fill={mid} d="M68-20L83 74 241-10 142 51 134 47 78 89 54 218 77 100Z M86 100L71 287 114 354 156 370 93 351 44 299 70 278Z"/>
        <path fill={ink} d={repeat(55,k=>'M'+(random(k)*369-96)+' '+(random(k+88)*85-94)+'l52 4 14 58-16-5 -7 13 -21-6 -15 11 -27-12Z')}/>
      </g>)}
      <path fill={lit} opacity=".15" d="M500 0H586L105 399H58Z M602 0H639L213 399H181Z M672 0H790L339 399H265Z"/>
    </>}
    {(valley||terrain==='canyon'||coast)&&<>
      <Scarp p={p} x={coast?80:345} y={coast?274:133} s={coast?.5:.82} sign={1}/>
      <Scarp p={p} x={coast?868:627} y={coast?258:97} s={coast?.5:.95} sign={-1}/>
      {!coast&&<><Scarp p={p} x={124} y={-16} s={1.36} sign={1}/><Scarp p={p} x={849} y={-20} s={1.24} sign={-1}/></>}
      {valley&&<>
        <path fill={mid} d="M287 253L683 250V395H287Z"/>
        <path fill={haze} d="M395 252Q417 248 404 297L391 368H585Q566 269 582 250Z"/>
        <path fill={lit} d={repeat(25,i=>'M'+(412+random(i)*145)+' 251l'+(i%7+1)+' 0 -4 '+(28+random(i+56)*77)+'Z')}/>
        <path fill={lit} opacity=".83" d={cloud(30)} transform="translate(480 366) scale(.78 .5)"/>
      </>}
    </>}
    {rain&&[0,1].map(layer=><g key={layer} fill={layer?ink:mid}>
      {range(20).map(i=><g key={i} transform={'translate('+(i*62-96+layer*24)+' 379) scale('+(random(i)*.63+.52)+' '+(.23+random(i+50+layer)*.62+(1-layer)*.23)+')'}>
        <path d="M0 0V-184H5V-228H10V-271H12V-228H27V-241H30V-228H39V-180H56V-163H66V0Z"/>
        <path fill={far} d="M0-184H5V-228H10V-174H3V0H0Z M40-180H56V-172H40Z M17-225H21V-108H17Z"/>
        <path fill={i%3?lit:'#ff9964'} opacity=".83" d="M24-214H36V-211H24Z M24-207H36V-205H24Z M34-149H56V-147H34Z M24-122H30V-92H24Z M-7-182H12V-179H-7Z"/>
      </g>)}
      {layer===1&&<path fill="none" stroke={ink} strokeWidth="3" d="M-70 41Q199 328 318 202T600 165Q798 343 1035 111 M-70 44Q185 331 314 224T600 165Q838 370 1035 118"/>}
    </g>)}
    {desert&&<>
      <path fill={ground} d="M-80 335Q55 251 233 302T703 302Q873 227 1040 331V409H-80Z"/>
      <path fill={far} d="M51 284Q205 338 83 363L489 333Q280 325 150 291Z M883 270Q784 267 553 355L889 357Q781 312 883 270Z"/>
      <path fill={ground} d="M-100 384Q394 258 1010 388V427H-100Z"/>
      <path fill={lit} d="M6 359Q330 268 840 358Q360 284 6 359Z"/>
    </>}
    {terrain==='arena'&&<>
      <path d="M-90 261Q480 314 1060 261V371H-90Z" fill={mid}/>
      {range(23).map(i=><g key={i} transform={'translate('+(i*54-99)+' '+(281-Math.pow(i-11,2)*.21)+')'}>
        <path fill={ink} d="M0 77V15Q21-8 42 15V85Z M-6-26H50V-18H-6Z"/>
        <path fill={lit} d="M-6-27H46V-26H-6Z M45-17H47V42Z"/>
        <path fill={mid} d="M-5-19H-1V5H-5Z M20-19H23V5H20Z"/>
      </g>)}
      {[78,858].map(x=><g key={x} transform={'translate('+x+' 204)'} fill={ink}>
        <path d="M-41 167V8L-81 0Q0-8 0-49Q0-8 81 0L41 8V167Z M-26-23V-50H26V-23Z M-53-50Q0-59 0-84Q0-59 53-50Z"/>
        <path fill={lit} d="M-26 9H26V29H-26Z M-18-48H18V-37H-18Z"/>
      </g>)}
    </>}
    <rect y="210" x="-90" width="1160" height="170" fill={url(id+'mist')}/>
  </>
});

const Floor=memo(function Floor({terrain,p,id}){
  const [,,,lit,,mid,ink]=p;
  const wet=['rain','valley','coast'].includes(terrain);
  return <g>
    <rect x="-105" y="365" width="1170" height="200" fill={url(id+'ground')}/>
    <path fill={ink} opacity=".38" d={repeat(140,i=>{
      const depth=random(i+99);
      return 'M'+(random(i)*1190-133)+' '+(366+depth*189)+'l'+(depth*random(i+34)*85+14)+' -3 -13 '+(2+depth*5)+'Z';
    })}/>
    {wet&&<path fill={lit} opacity=".63" d={repeat(96,i=>{
      const z=random(i+47);
      return 'M'+(609+(random(i)-.5)*(150+332*z))+' '+(366+z*178)+'l'+(23+random(i+81)*54)+' -2 -14 '+(2+z*4)+'Z';
    })}/>}
    {terrain==='rain'&&<path stroke={ink} strokeWidth="1.5" opacity=".7" d="M-85 398H1060 M-90 465H1050 M13 365L-119 547 M285 365L152 546 M687 365L771 545 M939 365L1110 525"/>}
    {terrain==='arena'&&<>
      <ellipse cx="480" cy="437" rx="429" ry="57" stroke={lit} strokeWidth="3" opacity=".54" fill="none"/>
      <ellipse cx="480" cy="437" rx="452" ry="63" stroke={ink} opacity=".6" fill="none"/>
    </>}
    {!wet&&<path fill={lit} opacity=".45" d={repeat(78,i=>'M'+(random(i)*1190-116)+' '+(366+random(i+74)*167)+'l'+(random(i+42)*61)+' -2 -7 3Z')}/>}
    {terrain!=='arena'&&[0,1].map(i=><g key={i} transform={i?'translate(978 10) scale(-1.1 1)':''}>
      <path fill={ink} d="M-93 483L17 460 51 476 62 498 142 509 153 500 198 499 212 516 393 543H-93Z"/>
      <path fill={mid} d="M-57 477L17 460 51 476 36 474 25 481Z M141 510L153 500 198 499 175 509 182 515Z"/>
      {terrain==='forest'&&<path fill={ink} d={repeat(49,i=>'M'+(random(i)*244-22)+' 525l'+(random(i+41)*89-64)+' -'+(random(i+77)*118)+' 21 133Z')}/>}
    </g>)}
  </g>
});
export function AnimeLandscape({terrain,pan=0,t=0}){
  const id=useId().replace(/[^a-zA-Z0-9_-]/g,'')+'land';
  const p=palettes[terrain]||palettes.arena;
  const [sky,mid,haze,lit,,shade,ink,ground]=p;
  const night=terrain==='rain'||terrain==='coast';
  return <g>
    <defs>
      <linearGradient id={id+'sky'} x2="0%" y2="100%">
        <stop stopColor={sky}/><stop offset=".52" stopColor={mid}/><stop offset=".94" stopColor={haze}/>
      </linearGradient>
      <linearGradient id={id+'mist'} x2="0%" y2="100%">
        <stop stopColor={haze} stopOpacity="0"/><stop offset="1" stopColor={haze} stopOpacity={night?.28:.46}/>
      </linearGradient>
      <linearGradient id={id+'ground'} x2="0%" y2="100%">
        <stop stopColor={haze}/><stop offset=".1" stopColor={ground}/><stop offset=".54" stopColor={ground}/><stop offset="1" stopColor={shade}/>
      </linearGradient>
      <radialGradient id={id+'glow'}>
        <stop stopColor="#fff"/><stop offset=".24" stopColor={lit} stopOpacity=".74"/><stop offset=".56" stopColor={lit} stopOpacity=".24"/><stop offset="1" stopColor={lit} stopOpacity="0"/>
      </radialGradient>
      <radialGradient id={id+'edges'} r=".7">
        <stop offset=".56" stopColor="#060a1e" stopOpacity="0"/><stop offset="1" stopColor="#060a1e" stopOpacity=".68"/>
      </radialGradient>
      <g id={id+'tree'}>
        <path d="M-11 0L-5-18-3-99-33-138-27-140-4-114-7-161 4-172 3-92 31-132 32-126 5-76 8-11 19 0Z"/>
        <path d={repeat(35,i=>'M'+(random(i)*104-69)+' '+(-114-random(i+54)*54)+'l-7-15 15-15 6 4 9-3 10 13-4 7 6 6-11 3-14-5Z')}/>
      </g>
      <g id={id+'fir'}>
        <path d="M-3 0L0-163 4 0Z"/>
        {[-1,1].map(side=><path key={side} transform={'scale('+side+' 1)'} d={repeat(17,i=>{
          const w=4+i*2+random(i*side+91)*10;
          return 'M-1 '+(i*7-155)+'l'+w+' 25 -8 -3 4 5 -11 -6 3 5 -'+Math.max(1,w-12)+' -10Z';
        })}/>)}
      </g>
    </defs>
    <rect width="960" height="392" fill={url(id+'sky')}/>
    <g transform={'translate('+(pan*.14-t*.7)+' 0)'}><Sky id={id} p={p} night={night}/></g>
    <g transform={'translate('+(pan*.64)+' 0)'}><World terrain={terrain} id={id} p={p}/></g>
    <g transform={'translate('+pan+' 0)'}><Floor terrain={terrain} id={id} p={p}/></g>
    <ellipse cx="571" cy="357" rx="385" ry="124" fill={url(id+'glow')} opacity={night?.17:.31}/>
    <rect width="960" height="540" fill={url(id+'edges')}/>
  </g>
}
