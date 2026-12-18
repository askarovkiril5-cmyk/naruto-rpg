import React,{useEffect,useState} from 'react';
import {Sheet,Landscape,Shinobi,readLook} from './Finale';
import {HeartPulse,Map as MapIcon} from 'lucide-react';
const labels={head:'Голова',leftEye:'Левый глаз',rightEye:'Правый глаз',torso:'Грудная клетка',organs:'Внутренние органы',leftArm:'Левая рука',rightArm:'Правая рука',leftLeg:'Левая нога',rightLeg:'Правая нога',unknown:'Без локализации',unknownEye:'Глаз',unknownArm:'Рука',unknownLeg:'Нога'};
const colors=['#88dacc','#ffcf70','#ff8457','#f96070'];
const points={head:[0,-27],leftEye:[18,0],rightEye:[-9,0],torso:[5,72],organs:[0,113],leftArm:[47,100],rightArm:[-47,100],leftLeg:[34,272],rightLeg:[-32,272]};
function Body({fighter,close,dress,canDress}){
  const h=fighter.health||{blood:100,pain:0,damage:{}};
  const [zone,select]=useState(Object.keys(h.damage)[0]||'torso');
  const value=h.damage[zone]||0;
  return <Sheet title="Состояние шиноби" close={close}>
    <div className="look-grid">
      <svg viewBox="-136 -58 272 460">
        <Shinobi look={readLook()}/>
        {Object.entries(points).map(([key,[x,y]])=><g key={key} role="button" tabIndex="0" aria-label={labels[key]} onClick={()=>select(key)} onKeyDown={e=>{if([' ','Enter'].includes(e.key))select(key)}} style={{cursor:'pointer'}}>
          <circle cx={x} cy={y} r="13" fill={colors[h.damage[key]||0]} fillOpacity=".25" stroke={zone===key?'white':'none'} strokeWidth="2"/>
          <circle cx={x} cy={y} r="6" stroke="#07111f" strokeWidth="2" fill={colors[h.damage[key]||0]}/></g>)}
      </svg>
      <div>
        <h3>{fighter.dead?'Шиноби погиб':h.shock?'Болевой шок':'В строю'}</h3>
        <label>Запас крови <b>{h.blood}%</b></label><progress max="100" value={h.blood}/>
        <label>Боль <b>{h.pain} / 100</b></label><progress max="100" value={h.pain}/>
        <p>Скорость −{h.slow||0}% · Время реакции +{h.delay||0}%</p>
        {h.shock&&<p>За ход доступны две техники.</p>}
        <select value={zone} aria-label="Часть тела" onChange={e=>select(e.target.value)}>{Object.keys(labels).filter(k=>points[k]||h.damage[k]).map(k=><option key={k} value={k}>{labels[k]}{h.damage[k]?' • травма':''}</option>)}</select>
        <h3 style={{color:colors[value]}}>{['Нет отмеченных повреждений','Ранение','Тяжёлая травма','Утрата функции'][value]}</h3>
        <p>{zone.includes('Arm')&&value===3?'Ручные печати доступны при наличии второй руки.':zone.includes('Eye')||zone==='head'?'Травмы замедляют реакцию.':zone.includes('Arm')?'Доступны одиночные печати.':'Травмы снижают скорость движения.'}</p>
        <p>{fighter.wounds||'Без повреждений'}</p>
        {!!h.bleed&&!fighter.dead&&<><p>Кровопотеря −{h.bleed}% за раунд. Перевязка займёт ход. Новая рана может вызвать повторное кровотечение.</p>
          {canDress?<button className="gold-action" onClick={()=>{dress();close()}}>Подготовить перевязку</button>:<small>Для перевязки дождитесь своего хода и освободите поле ввода.</small>}</>}
      </div>
    </div>
  </Sheet>
}
function MapView({scene,close}){
  return <Sheet title={scene.name||'Карта боя'} close={close}>
    <div className="field-map"><svg viewBox="0 0 960 540"><Landscape terrain={scene.terrain}/></svg>
      <div>{(scene.fighters||[]).filter(f=>f.team!=='red').map(f=><b key={f.id}>{f.dead?'† ':''}{f.name}</b>)}</div>
      <strong>{scene.distance} м</strong>
      <div>{(scene.fighters||[]).filter(f=>f.team==='red').map(f=><b key={f.id}>{f.dead?'† ':''}{f.name}</b>)}</div>
    </div>
    <p className="plot">Схема сторон · Раунд {scene.round}. Показана общая дистанция между сторонами.</p>
    <p className="plot">{scene.field?.map(e=>e.label+' · с раунда '+e.round).join(' / ')||'Обнаруженных изменений нет.'}</p>
  </Sheet>
}
export function FieldTools({scene,fighter,dress,canDress}){
  const [panel,set]=useState(null);
  return <>
    <button className="health-btn" title="Состояние шиноби" onClick={()=>set('body')}><HeartPulse/>{fighter.health?.blood??100}%</button>
    {scene&&<button title="Карта боя" className="map-btn" onClick={()=>set('map')}><MapIcon/>{scene.distance} м</button>}
    {panel==='body'&&<Body fighter={fighter} canDress={canDress} dress={dress} close={()=>set(null)}/>}
    {panel==='map'&&<MapView scene={scene} close={()=>set(null)}/>}
  </>
}
export function DraftCost({socket,roomId,text,round,locked,count,health}){
  const [info,set]=useState(null);
  useEffect(()=>{
    set(null);
    if(locked||!text.trim()||!socket?.connected)return;
    let current=true;
    const timer=setTimeout(()=>socket.timeout(4000).emit('preview_action',{roomId,text},(err,v)=>{if(current&&!err)set(v)}),300);
    return ()=>{current=false;clearTimeout(timer)};
  },[socket,roomId,text,round,locked,count]);
  if(!info&&!health?.bleed)return null;
  return <div className="forecast" aria-live="polite">
    {!!health?.bleed&&<strong>Кровопотеря −{health.bleed}% за раунд · Для перевязки введите «Перевязка»</strong>}
    {info&&<span title={info.names.join(' · ')}>≈ {Number(info.cost).toLocaleString('ru-RU')} чакры · Поддержка {info.upkeep||0} · После хода ≈ {Math.max(0,info.available-info.cost).toLocaleString('ru-RU')} без реакций и восстановления</span>}
    {info?.warnings?.map((w,i)=><strong key={i}>{w}</strong>)}
  </div>
}
