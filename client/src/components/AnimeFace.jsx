import React, {useId} from 'react';

const ink='#151427';
const crown={
  short:'M-16 14Q-25 4-22-10L-25-6Q-26-26-10-30L-15-31Q-5-36 4-32Q23-34 23-10L20-3L17-15L5-22L-12-14Z',
  tail:'M-14 16Q-30 1-22-17Q-15-35 4-32Q24-31 23-9L19-2L15-17L-9-15Z',
  wild:'M-16 16Q-22 10-22 0L-24 6Q-26 1-24-7L-28-4Q-25-8-25-15L-27-20L-23-17Q-26-24-25-29L-19-23Q-18-29-20-32L-13-28L-14-31Q-9-29-5-31L-9-35Q-4-35 3-32Q11-35 15-35L13-31L20-32L17-29Q22-28 26-30L21-24Q24-19 28-17L23-18Q23-14 26-11L22-12L24-2L18-8L10-19L-12-12Z',
  long:'M-16 17Q-31 1-22-20Q-13-35 5-33Q24-30 23-8L24 19L17 9L17-11L-12-16Z'
};


function Iris({id,far,anger,closed,power,hue,t}){
  const clip=id+(far?'far':'near');
  // Upper eyelid meets the lower along a single Bézier curve.
  const y=anger*.74, a=-3.69+y+(6.04-y)*closed, b=-2.8+y+(6.1-y)*closed;
  const lid='M-6.5-1.55C-3.75 '+a+' 2.1 '+b+' 5.7 1.4';
  const opening=lid+'C2.1 3.3-3.75 2.35-6.5-1.55Z';
  const brow=anger*.8-.2;
  const gaze=power*.19+Math.sin(t*3)*.045;
  const glint=.45+.38*power;
  return <g transform={far?'translate(15.32 0) scale(-.65 .96)':'translate(-1.5 0)'} stroke="none">
    <defs><clipPath id={clip}><path d={opening}/></clipPath></defs>
    <path fill="#7c2745" opacity=".28" d="M-8-2Q-6-6-2-5L6-1L7 2L4 .8L-5-.8Z"/>
    <g transform={'translate(0 '+brow+') rotate('+(anger*7-3)+' 5 -2)'}>
      <path fill={ink} d="M-9-5.9Q-6.4-7-3-6.58Q2.9-4.85 6.7-2.4L4.32-2.53Q-3.55-6.66-9-5.9"/>
      <path d="M-6-6.2Q-1-7 6-2M-4-6.9Q-1.2-6.7 3-4.6" fill="none" stroke="#211728" strokeWidth=".15"/>
    </g>
    <path stroke="#632e39" strokeWidth=".2" fill="none" d={lid} transform="translate(.4 -1.25) scale(.86 1)"/>
    <path d="M-4.5-3.94Q-2.6-4.8-1-4.17" fill="none" stroke="#fff4ed" strokeWidth=".18"/>
    <g clipPath={'url(#'+clip+')'}>
      <path fill="#fffcf7" d="M-7-5H7V6H-7Z"/>
      <g transform={'translate('+(far?-1.1-gaze:1.24+gaze)+' -.21) scale('+(far?1.24:1)+' 1)'}>
        <ellipse rx="2.54" ry="2.92" fill={'url(#'+id+'iris)'} stroke={ink} strokeWidth=".39"/>
        <path d="M-2.2 .05Q-1.27 3.07 2.18 .14Q1.9 2.66-.25 2.54Q-1.88 2.12-2.2 .05" fill="#f3ffff" opacity=".53"/>
        <path d="M-2.17-.25Q-1.6 2.18.02 2.18Q1.85 2.01 2.3-.26" stroke="#e5ffff" strokeWidth=".1" fill="none"/>
        <path stroke="#202342" strokeWidth=".14" fill="none" opacity=".71" d="M-2.28.72l.76-.29M-1.7 1.67l.29-.48M-1.29 2.16l.4-.68M-.64 2.47l.08-.38M.75 2.42l-.13-.71M1.52 2.04l-.49-.72M1.83 1.34l-.32-.15M2.21.58l-.53-.15"/>
        <ellipse rx={1.14-.25*power} ry="1.56" fill="#0c0920" stroke="#12122b" strokeWidth=".2"/>
        <path opacity=".43" fill="#0f0820" d="M-9-4H8V1L-8-.8Z"/>
        <path d="M-1.61 1.78L-.88 1.96L-.71 2.28ZM.42 2.48L.2 1.85L.72 2.14ZM1.45 1.64L2.1.55L1.59 1.04Z" fill="#fff"/>
        <g transform={far?'scale(-1 1)':undefined}>
          <path d="M-2.49-.9Q-1.15-2.21 2-.87L.19-.52L-.36-.13Z" fill="#b1ceff" opacity=".48"/>
          <ellipse cx="-1.49" cy="-.8" rx=".66" ry=".52" fill="white"/>
          <circle cx="1.68" cy=".85" r=".31" fill="#fff"/>
          <circle cx=".83" cy=".35" r=".13" fill="#fff"/>
          <path d="M.9 1.85L1.48 1.08L2.71 .88L2.6 1.9Z" fill={hue} opacity={glint}/>
        </g>
      </g>
      <path fill="#62405e" opacity=".22" d={lid+'L5.47 1.67Q-4.67-1.78-6.16 1.2Z'}/>
    </g>
    <path fill="#171424" d={lid+'C2.17 '+(b-.47)+' -3.74 '+(a-1.61)+' -7.67-2.38L-6.37-.62L-4.7 0Z'}/>
    <path fill={ink} d="M-8.15-2.6L-6.3-2.3L-7.3-3.31L-4.86-2.39L-5.94-.85L-5.43.18Z"/>
    <path d={lid} stroke="#160f20" strokeWidth=".32" fill="none"/>
    <path d="M-5.23.12Q-3.62 2.37 1.7 2.08Q-3 2.89-5.23.12M-4.44 1.21L-5.26 1.08L-4.2 1.54" fill="#361b33"/>
    <path d="M-4.2 3.4Q-2.48 4.12.11 3.93" stroke="#6f363b" fill="none" strokeWidth=".16"/>
    <path d="M-3.4 2.59Q-2 3-.21 2.94" stroke="#fff" fill="none" strokeWidth=".22"/>
  </g>
}

export function AnimeFace({c,blink=0,wind=0,anger=0,t=0,power=0,hue="#94eaff"}){
  const id='face'+useId().replace(/:/g,'');
  const sway=wind*.19+Math.sin(t*6)*.33;
  const long=c.style==='long',short=c.style==='short',wild=c.style==='wild';
  const effort=Math.min(1,Math.max(0,(anger-.41)*1.43+power*.32));
  const opening=effort*(.85+.15*Math.sin(t*15));
  const light=power*(.86+.12*Math.sin(t*17));
  const closed=Math.max(0,Math.min(1,blink));
  return <g stroke={ink} strokeWidth=".47" strokeLinejoin="round" strokeLinecap="round">
    <defs>
      <linearGradient id={id+'iris'} x2="0" y2="1">
        <stop offset=".12" stopColor="#0d1028"/><stop offset=".68" stopColor={c.eyes}/><stop offset="1" stopColor="#d3ffff"/>
      </linearGradient>
      <linearGradient id={id+'light'} x1="0" y1="1" x2="1" y2=".1">
        <stop stopColor="#60213d" stopOpacity=".32"/><stop offset=".48" stopColor="#ffe6d2" stopOpacity=".32"/><stop offset="1" stopColor="#fff5de" stopOpacity=".73"/>
      </linearGradient>
      <linearGradient id={id+'shine'} x2=".42" y2="1">
        <stop stopColor="#ddeaff" stopOpacity=".48"/><stop offset=".36" stopColor="#7ea3df" stopOpacity=".12"/><stop offset=".9" stopColor="#0c0d29" stopOpacity=".38"/>
      </linearGradient>
      <radialGradient id={id+'glow'}>
        <stop stopColor={hue} stopOpacity=".78"/><stop offset=".46" stopColor={hue} stopOpacity=".26"/>
        <stop offset="1" stopColor={hue} stopOpacity="0"/>
      </radialGradient>
      <radialGradient id={id+'flush'}>
        <stop stopColor="#ce5360" stopOpacity=".27"/><stop offset="1" stopColor="#db745e" stopOpacity="0"/>
      </radialGradient>
    </defs>
    {c.style==='tail'&&<g fill={c.hair} transform={'rotate('+sway+' -18 -23)'}>
      <path d="M-13-22Q-36-44-47-7Q-52 11-68 18Q-53 14-50 8L-53 14Q-44 10-38-9Q-30-23-19-14Z"/>
      <path fill="#080f26" stroke="none" opacity=".6" d="M-15-21Q-40-37-43-4L-39-12Q-42 4-56 13Q-41 6-37-9Q-30-23-19-14Z"/>
      <path d="M-22-26Q-40-35-48-4" fill="none" stroke="#b4dfff" strokeWidth=".6"/>
      <path d="M-19-27L-14-22L-21-15L-25-19Z" fill={c.accent}/>
    </g>}
    {long&&<g transform={'rotate('+sway+' -20 -7)'} fill={c.hair}>
      <path d="M-22-20C-26-4-24 23-48 50L-38 43L-47 59Q-26 50-20 27L-24 47L-5 28L-6-15Z"/>
      <path fill="#0c0b23" opacity=".54" d="M-15-17Q-24 35-41 50L-22 34L-24 47L-5 28L-6-15Z"/>
      <path d="M-25-10Q-25 27-47 45M-22-3Q-22 24-30 33" fill="none" stroke="#b3d5ff" strokeWidth=".29"/>
    </g>}
    <path d={crown[c.style]||crown.short} fill={c.hair}/>
    <path fill="#090d24" stroke="none" opacity=".54" d="M-20-17L-22-3L-21 6L-16 14L-8-8L17-15L21-5L21-12Z"/>
    <path fill={c.skin} d="M-16-10Q-10-28 5-25Q21-23 20-8L19.25.3L20 3.5L18.55 12.66Q16 18.04 10 24.23Q8.94 25.14 7.3 24.6L-10.9 14.16L-14 8.8Q-18 11-21 1.8Q-22-3-17-1Z"/>
    <path fill={'url(#'+id+'light)'} stroke="none" d="M-16-10Q-10-28 5-25Q21-23 20-8L19.25.3L20 3.5L18.55 12.66Q16 18.04 10 24.23Q8.94 25.14 7.3 24.6L-10.9 14.16L-14 8.8Q-18 11-21 1.8Q-22-3-17-1Z"/>
    <path fill="#753343" opacity=".37" stroke="none" d="M-16-9L-7-19L16-17L20-11L18-3L13-10L12-4L9 .1L7-9L1-5L3-9L-9-2L-10 4L-4 10L-5 12L7 23.97L-11 14L-14 8L-16 9Z"/>
    <g stroke="none">
      <ellipse cx="-1.23" cy="6.49" rx="8.56" ry="4.62" fill={'url(#'+id+'flush)'}/>
      <path d="M-13.4 2L-9.6 6.67L-10.08 9.7L-5.95 12.53L-4.12 15.6L-9.88 11.13L-8.78 14.34L-12.6 10.02Z" fill="#51223d" opacity=".29"/>
      <path d="M-13-4L-8.8-10L4-12L-2-6L1.78-6.82L-6.57-2.49L-10.25 3.3L-10.18-.44L-12.7 7.5Z" fill="#572343" opacity=".31"/>
      <path d="M10.1-.62L13.25-4.88L10.46-4.67L9.2-2.12Z" fill="#8b3851" opacity=".6"/>
      <path d="M-11.04 13.26L-3 18.28L1.55 20.3L6.05 23.64L-10.75 14Z" fill="#bedcff" opacity=".5"/>
      <path d="M13.53 19.64L17.63 11.02L17 6.1L19.28 4L18.3 11.97Z" fill="#fff3db" opacity=".67"/>
    </g>
    <path d="M-19.42.78Q-17.56-.1-16 5L-18 3L-16 7M-10 8L-9.24 8.82M-9.74 6.71L-8.35 8.12M-8.42 6.7L-7.83 7.32" fill="none" stroke="#74394c" strokeWidth=".34"/>
    <path d="M19.97 3.7L18.4 12.2L15 17.4L16.7 12.3Z" fill="#fff6db" stroke="none"/>
    <Iris {...{id,anger,closed,power,hue,t}}/><Iris {...{id,anger,closed,power,hue,t}} far/>
    <path fill="#b76059" stroke="none" opacity=".52" d="M10 2L14.1 8.55L9 10.2L10.75 8.68Z"/>
    <path d="M12.86 6.88Q13.45 7.76 14.15 8.34L13.29 8.98M8.97 10L9.6 9.85" strokeWidth=".25" fill="none"/>
    <path d="M11.4 5.29L13.78 8.3L12.09 8.55Z" stroke="none" fill="#fff8d9"/>
    {effort>.05?<g transform={'translate(8.35 15.15) scale('+(1+effort*.07)+' '+(.12+opening*.88)+')'}>
      <path fill="#431832" strokeWidth=".36" d="M-7.4.68Q-3.3-2.28 4.9-1.64Q5.72-.1 4.82 2.76Q2.11 4.15-2.2 3.1Z"/>
      <path fill="#b85465" stroke="none" d="M-3.86 2.07Q-.74.63 4.43 2.57Q.39 4.42-3.86 2.07Z"/>
      <path fill="#fff9ec" stroke="none" d="M-6.53.46Q-3-1.89 4.72-1.43L4.52-.63L2.37-.49L1.89-.75L1.85-.46L-3.65-.1Z"/>
      <path fill="#fffbf6" stroke="none" d="M-3 2.41L-.39 2.79Q1.8 3.05 4.52 2.3L4.45 2.71Q1.59 3.88-2.1 2.93Z"/>
      <path fill="#7d3141" opacity=".49" stroke="none" d="M-2.46 4.43L2.58 4.34L.08 5.13Z"/>
    </g>:<>
    <path fill="#713740" stroke="none" opacity=".42" d="M6.37 17.68Q8.69 17.85 10.03 17.48L9.04 18.14Z"/>
    <path strokeWidth=".28" fill="none" d={'M2 '+(15.8+anger*.6)+'Q6.5 14.78 8.7 14.89M10.24 14.82L13.28 15.1'}/>
    </>}
    {c.gear==='mask'&&<g>
      <path d="M-15 1L-5 7L13 6.27L20.9 9L18 20L10 27L-7 23L-14 12Z" fill="#1a1d31"/>
      <path fill="#414562" stroke="none" d="M-11 5L-3 8L12 6.8L20 9L9 9.34L-7 12L11 11L17.82 13L4 14Z"/>
      <path d="M-12 10L5 19L18 14L13 18L17 18L10 26L-9 20Z" fill="#0a0c19" stroke="none"/>
      <path d="M-13 4L-4 9L13 7.4" stroke={c.accent} strokeWidth=".62" fill="none"/>
    </g>}
    <g transform={'rotate('+(sway*.63)+' 0 -24)'} fill={c.hair}>
      <path d="M-22-7Q-22-30-3-32Q18-37 22-11L24-4L19-9L20-3Q13-10 11-20Q12-9 7-4L8-11Q4-7-4-5L0-10Q-4-6-12-3L-13-8L-14 10L-18-4Z" stroke="none"/>
      <path fill={'url(#'+id+'shine)'} stroke="none" d="M-22-7Q-22-30-3-32Q18-37 22-11L24-4L19-9L20-3Q13-10 11-20Q12-9 7-4L8-11Q4-7-4-5L0-10Q-4-6-12-3L-13-8L-14 10L-18-4Z"/>
      <path fill="#070b23" opacity=".42" stroke="none" d="M-20-11Q-16-20-9-22L-15-16L-8-18L-12-12L-1-17L-8-8L4-15L-4-5L0-10L-12-3L-13-8L-14 10L-18-4ZM8-15L11-22L9-8L7-5Z"/>
      <path strokeWidth=".35" fill="none" d="M-19-10L-14 10L-13-8L-12-3Q-4-6 2-12L-4-5Q4-7 8-11L7-4Q12-9 11-20Q13-10 20-3L19-9L24-4L22-11M-20-5Q-20-17-8-26M-12-9Q-8-18 3-24M-16-16L-17-10M-7-9Q-4-15 3-18M10-28Q18-24 20-13"/>
      <path d="M-18-19Q-16-24-9-26L-12-23L-7-25L-12-20L-11-22ZM-7-23Q-1-27 4-26L0-25L1-24L-4-22L-3-24ZM13-25L19-20L16-21L17-19Z" fill="#c6e2ff" stroke="none" opacity=".38"/>
      <path d="M-20-21Q-14-32-2-32Q-14-31-20-21M4-32Q17-31 20-20L17-24" fill="none" stroke="#dfecff" strokeWidth=".25"/>
      {!short&&<g transform={'rotate('+sway+' 6 -21)'}>
        <path d="M8-24Q9-12-1-4L4-6L2-3Q10-8 10-19" strokeWidth=".31"/>
        <path d="M8-21Q8-13 4-9L6-13L5-12Z" fill="#aad6ff" opacity=".52" stroke="none"/>
        <path d="M-11-16Q-15-4-10 6L-11-2L-8-5L-10-4L-8-12" strokeWidth=".28"/>
      </g>}
      {wild&&<path d="M-10-25Q-18-25-22-32Q-22-25-17-21Q-22-21-26-25Q-25-17-20-15M5-27Q13-29 16-35Q17-31 14-29Q23-29 27-34Q23-25 18-24" strokeWidth=".35"/>}
      {long&&<path d="M-16-13Q-18 9-10 21L-12 12L-8 19Q-12 7-12-10M11-22Q19-13 22 11L23-5L26 5Q24-11 18-22" strokeWidth=".39"/>}
      <path d="M-19-4Q-24-22-8-29M-21-9Q-27-1-24 10M-6-30Q5-40 16-30M10-24Q15-9 22-4" fill="none" strokeWidth=".26"/>
    </g>
  </g>
}


