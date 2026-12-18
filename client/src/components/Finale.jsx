import React,{useEffect,useRef,useState} from 'react';
import {X,Pause,Play,RotateCcw} from 'lucide-react';
import {audioManager} from '../utils/audioManager';
import './field.css';

const base={hair:'#243249',eyes:'#39dec8',skin:'#dba486',cloth:'#264563',accent:'#d55839',style:'tail',gear:'scarf'};
const rival={...base,hair:'#483340',eyes:'#f9ae44',cloth:'#4e334a',accent:'#9556ad',gear:'mask',style:'wild'};
export function readLook(){
  try{return {...base,...JSON.parse(localStorage.getItem('shinobi-look')||'{}')}}catch{return base}
}
export function Sheet({title,close,children,wide=false}){
  const ref=useRef();
  useEffect(()=>{const el=ref.current;el.showModal();return ()=>el.close()},[]);
  return <dialog ref={ref} onCancel={close} className={'field-sheet'+(wide?' wide':'')} aria-label={title}>
    <header><h2>{title}</h2><button title="Закрыть" onClick={close}><X size={19}/></button></header>{children}
  </dialog>
}
import {Figure} from './Figure';
import {Shot} from './Shot';
export {AnimeLandscape as Landscape} from './AnimeLandscape';
export function Shinobi({look}){return <Figure c={{...base,...look}}/>}

export function Appearance({close,save}){
  const [look,set]=useState(readLook);
  const change=(k,v)=>set(old=>({...old,[k]:v}));
  return <Sheet title="Внешность шиноби" close={close}>
    <div className="look-grid">
      <svg viewBox="-132 -56 264 460" aria-label="Портрет шиноби"><circle cy="36" r="133" fill="#f0ac61" opacity=".13"/><Shinobi look={look}/></svg>
      <div>
        <p>Образ для финальной сцены. Боевые характеристики определяются в начале матча.</p>
        {[['style','Причёска',{short:'Короткая',long:'Длинная',tail:'Высокий хвост',wild:'Взъерошенная'}],['gear','Экипировка',{scarf:'Шарф',mask:'Маска',collar:'Воротник'}]].map(([k,label,options])=>
          <label key={k}>{label}<select value={look[k]} onChange={e=>change(k,e.target.value)}>{Object.entries(options).map(([v,title])=><option key={v} value={v}>{title}</option>)}</select></label>)}
        {Object.entries({hair:'Волосы',eyes:'Глаза',skin:'Кожа',cloth:'Костюм',accent:'Акцент'}).map(([k,label])=><label key={k}>{label}<input type="color" value={look[k]} onChange={e=>change(k,e.target.value)}/></label>)}
        <button className="gold-action" onClick={()=>{localStorage.setItem('shinobi-look',JSON.stringify(look));save(look);close()}}>Сохранить образ</button>
      </div>
    </div>
  </Sheet>
}
export function Finale({scene,close,playerId}){
  const [t,set]=useState(0),[playing,play]=useState(true);
  const time=useRef(0);
  useEffect(()=>{
    if(!playing)return;
    let handle;
    const start=performance.now()-time.current*1000;
    const run=now=>{
      const next=Math.min(10,(now-start)/1000);
      if(time.current<4.45&&next>=4.45)audioManager.playSfx('gong');
      time.current=next;set(Math.floor(next*36)/36);
      if(next<10)handle=requestAnimationFrame(run);else play(false);
    };
    handle=requestAnimationFrame(run);return ()=>cancelAnimationFrame(handle);
  },[playing]);
  const seek=n=>{time.current=n;set(n)};
  const fighters=scene.fighters||[],me=fighters.find(f=>f.id===playerId);
  const outcome=scene.winner==='Ничья'?'Ничья':me?.dead?'Ваш шиноби погиб':me?(scene.winner===me.name||scene.winner===(me.team==='blue'?'Команда Синих':'Команда Красных')?'Победа':'Поражение'):scene.winner;
  return <Sheet wide title={'Последний раунд · '+scene.round} close={close}>
    <svg viewBox="0 0 960 540" className="film" role="img" aria-label="Стилизованная реконструкция финала">
      <Shot {...{scene,t,me,base,rival,outcome}}/>
    </svg>
    <div className="film-controls"><button title={playing?'Пауза':'Смотреть'} onClick={()=>{if(t>=10)seek(0);play(!playing)}}>{playing?<Pause/>:<Play/>}</button>
      <input aria-label="Время сцены" type="range" min="0" max="10" step=".01" value={t} onChange={e=>{play(false);seek(+e.target.value)}}/>
      <button title="С начала" onClick={()=>{seek(0);play(true)}}><RotateCcw/></button></div>
    <p className="plot">{scene.story}</p>
  </Sheet>
}
