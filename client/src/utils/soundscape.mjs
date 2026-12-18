// Short stereo cues, rendered once per variant. Keep tonal fundamentals below 400 Hz.
export const voices = {
  sharingan:[110,165,220], mangekyo:[98,147,196,247], byakugan:[147,220,294],
  tenseigan:[130.81,196,261.63,329.63], rinnegan:[82.41,123.47,164.81,246.94],
  kingan:[123.47,185,277.18], aoigan:[130.81,164.81,246.94,294], ikadzutigan:[98,196,220,294]
};
export function eyeCue(id,family,pattern) {
  const tag=[id,family,pattern].join(' ').toLowerCase();
  const key=/tensei|byakugan_awakened/.test(tag)?'tenseigan':/mangek|eternal/.test(tag)?'mangekyo':
    Object.keys(voices).find(v=>tag.includes(v)) || 'sharingan';
  const stage=/awakened|eternal/.test(tag)?4:Number(tag.match(/_([123])/)?.[1]||2);
  return 'eye:'+key+':'+stage+':'+([...String(pattern||'')].reduce((n,c)=>n+c.charCodeAt(0),0)%5);
}
const cues = {
  click:[.145,164], lock:[.34,110,165], seal:[.63,147,220,294], gong:[2.4,73.42,110,147,222],
  bell:[1.1,196,294], temple_bell:[2.1,110,165,221], notification:[1.3,165,247],
  update_alert:[1.55,147,220,294], impact:[.64,68,102], drum:[.58,65,97.5]
};
export const rate=24000;
export function renderCue(key) {
  const [type,family,stage,variant]=key.split(':');
  const eye=type==='eye', short=type==='click'||type==='lock', music=type==='pluck'||type==='drum';
  const [seconds,...notes]=eye?[1.8+stage*.13,...voices[family]]:type==='pluck'?[2.2,Number(family)]:cues[type]||cues.click;
  const n=Math.ceil(rate*seconds), channels=[new Float32Array(n),new Float32Array(n)];
  let seed=529;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2147483648-1);
  const impact=['gong','impact','drum','lock'].includes(type);
  for(let side=0;side<2;side++){
    const data=channels[side];
    let low=0,mid=0;
    for(let i=0;i<n;i++){
      const t=i/rate;
      low+=.055*(random()-low);mid+=.15*(low-mid);
      const air=eye?Math.exp(-((t-.22)**2)/.028)+.34*Math.exp(-((t-.62)**2)/.06):Math.exp(-t*19);
      data[i]=(low-.74*mid)*air*(music ? 0.08:eye ? 0.66:.48);
    }
    notes.forEach((f,j)=>{
      const offset=eye ? 0.14+j*(.058+Number(variant)*.008):short ? 0.026*j:impact ? 0.003*j:.094*j;
      const attack=eye ? 0.043:short ? 0.003:impact ? 0.007:.016;
      const decay=(seconds-offset)/((impact?6:4)+j*.6);
      const hz=f*(1+(side-.5)*.003);
      for(let i=Math.round(offset*rate);i<n;i++){
        const t=i/rate-offset;
        const phase=Math.PI*2*(hz*t+(impact||eye ? 0.6:.08)*(1-Math.exp(-30*t)));
        const env=(1-Math.exp(-Math.max(t,0)/attack))*Math.exp(-t/decay);
        data[i]+=env*(Math.sin(phase)+.36*Math.sin(phase*2.002)*Math.exp(-4*t)+.12*Math.sin(phase*3.01)*Math.exp(-8*t))/(1+j*.46);
      }
    });
    // Diffuse short reflections and soften both ends to avoid clicks.
    const delay=Math.round(rate*(side ? 0.079:.061));
    for(let i=0;i<n;i++){
      if(i>delay && !short)data[i]+=.22*data[i-delay];
      data[i]*=Math.min(1,i/90,(n-1-i)/(rate*Math.min(.22,seconds*.24)));
    }
  }
  let peak=.001;
  for(const a of channels) for(const v of a)peak=Math.max(peak,Math.abs(v));
  const scale=(music ? 0.18:short ? 0.24:eye ? 0.44:.38)/peak;
  for(const a of channels) for(let i=0;i<n;i++)a[i]*=scale;
  return channels;
}
const cache=new Map();
export function cue(ctx,bus,key){
  if(!cache.has(key)){
    const data=renderCue(key),buf=ctx.createBuffer(2,data[0].length,rate);
    data.forEach((a,i)=>buf.copyToChannel(a,i));
    if(cache.size>=32)cache.delete(cache.keys().next().value);
    cache.set(key,buf);
  }
  const src=ctx.createBufferSource(),gain=ctx.createGain();
  src.buffer=cache.get(key);src.connect(gain);gain.connect(bus);
  src.onended=()=>{src.disconnect();gain.disconnect();};
  src.start();
  return {stop(){gain.gain.setTargetAtTime(0,ctx.currentTime,.015);src.stop(ctx.currentTime+.08);},disconnect(){}};
}
