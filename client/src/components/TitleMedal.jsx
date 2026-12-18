import MedalViewer from './MedalViewer';
import React,{useEffect} from 'react';
import {ChevronLeft,ChevronRight} from 'lucide-react';
import {SHINOBI_RANKS_DATA} from '../data/shinobiRanksData';

function Insignia({asset,label,tone,large,onInspect,kanji,level,mini=false}){
  const src='./insignia/'+asset+(large?'':'-sm')+'.png';
  const seal=kanji && {
    '--seal-size':level>=95?'27%':level<4?'35%':'32%',
    backgroundImage:'url("./insignia/seals-'+(large?224:64)+'.png")',
    backgroundPosition:((level-1)%10*100/9)+'% '+(Math.floor((level-1)/10)*100/9)+'%'
  };
  function tilt(e){
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const b=e.currentTarget.getBoundingClientRect(), style=e.currentTarget.style;
    const x=(e.clientX-b.left)/b.width-.5,y=(e.clientY-b.top)/b.height-.5;
    const angle=large?55:32;
    style.setProperty('--ry',angle*x+'deg');
    style.setProperty('--rx',-angle*y+'deg');
    style.setProperty('--glint',50+x*130+'%');
    style.setProperty('--light',50+y*118+'%');
  }
  function reset(e){
    for(const prop of ['--ry','--rx','--glint','--light'])e.currentTarget.style.removeProperty(prop);
  }
  const Shell=onInspect?'button':'span';
  const coin=<span className="tm-coin">
      {large && [1,2,3,4,5,6].map(n=><i key={n} style={{transform:'translateZ('+(-n*.008)+'em)'}}/>)}
      <img src={src} alt="" width={large?672:112} height={large?672:112} draggable="false"/>
      {kanji && <span className="tm-seal" style={seal} lang="ja" aria-hidden="true">{kanji}</span>}
      {!mini && <span className="tm-sheen"/>}
    </span>;
  return <Shell className={'tm-shell'+(large?' tm-big':'')+(mini?' tm-mini':'')+(kanji?' tm-rank':'')}
    style={{'--gem':tone,'--cut':'url("'+(typeof document==='undefined'?src:new URL(src,document.baseURI).href)+'")'}} title={label} aria-label={label}
    type={onInspect?'button':undefined} onClick={onInspect} onPointerMove={mini?undefined:tilt}
    onPointerLeave={reset} onPointerCancel={reset} onPointerUp={e=>{if(e.pointerType==='touch')reset(e);}}>
    {large?<MedalViewer asset={asset} rank={!!kanji} level={level}>{coin}</MedalViewer>:coin}
  </Shell>;
}

export function RankInsignia({item,level,large,onInspect,mini}){
  const rank=item || SHINOBI_RANKS_DATA[Number(level)-1] || SHINOBI_RANKS_DATA[0];
  return <Insignia asset={rank.tier} label={rank.rank+' · Ур. '+rank.level}
    tone={rank.color} kanji={rank.kanji} level={rank.level} large={large} onInspect={onInspect} mini={mini}/>;
}

export function MedalNav({items,current,select}){
  const index=items.indexOf(current);
  useEffect(()=>{
    function navigate(e){
      if(e.altKey || e.ctrlKey || e.metaKey)return;
      const step=e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0;
      if(step && items[index+step]){e.preventDefault();select(items[index+step]);}
    }
    window.addEventListener('keydown',navigate);
    return ()=>window.removeEventListener('keydown',navigate);
  },[index,items,select]);
  if(items.length<2 || index<0)return null;
  return <div className="tm-nav">
    <button className="sn-btn" aria-label="Предыдущий знак" disabled={index===0} onClick={()=>select(items[index-1])}><ChevronLeft size={20}/></button>
    <span aria-live="polite">{index+1} / {items.length}</span>
    <button className="sn-btn" aria-label="Следующий знак" disabled={index===items.length-1} onClick={()=>select(items[index+1])}><ChevronRight size={20}/></button>
  </div>;
}

export default function TitleMedal({title,large=false,onInspect}){
  return <Insignia asset={title.id} label={'Медальон '+title.name} tone={title.color} large={large} onInspect={onInspect}/>;
}
