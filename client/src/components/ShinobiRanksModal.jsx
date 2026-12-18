import React, {useState,useRef,useEffect} from 'react';
import {Panel,SearchBox,clean,NoResults} from './ShinobiPanel';
import {Shield, ChevronRight, LocateFixed, Check} from 'lucide-react';
import {SHINOBI_RANKS_DATA, rankCaption} from '../data/shinobiRanksData';
import {RankInsignia,MedalNav} from './TitleMedal';


const tiers=[...new Set(SHINOBI_RANKS_DATA.map(r=>r.tier))].map(id=>{
  const group=SHINOBI_RANKS_DATA.filter(r=>r.tier===id);
  const first=group[0], last=group[group.length-1];
  return {id,first,title:rankCaption(first),
    range:group.length===1?first.level:first.level+'–'+last.level};
});

export default function ShinobiRanksModal({isOpen,onClose,currentLevel=1,currentRank,currentXp=0,requiredXp=400}) {
  const [inspect,setInspect]=useState(null);
  const [search,setSearch]=useState('');
  const [tier,setTier]=useState('all');
  const [focus,setFocus]=useState(currentLevel);
  const [jump,setJump]=useState(0);
  const row=useRef(null);
  const list=useRef(null);
  const current=SHINOBI_RANKS_DATA.find(r=>r.level===currentLevel);
  const next=tiers.find(t=>t.first.level>currentLevel);
  function locate(level) {
    setSearch('');setTier('all');setFocus(level);setJump(n=>n+1);
  }
  useEffect(()=>{ if(isOpen) {setInspect(null);locate(currentLevel);} },[isOpen,currentLevel]);
  useEffect(()=>{
    if (!isOpen) return;
    if (search || tier!=='all') list.current.scrollTop=0;
    else row.current?.scrollIntoView({block:'center'});
  },[isOpen,search,tier,jump,focus]);
  if (!isOpen) return null;
  const q=clean(search).replace(/^ур(?:овень|\.)?\s*(?=\d)/,'');
  const rows=SHINOBI_RANKS_DATA.filter(r=>
    (tier==='all' || r.tier===tier) &&
    (/^\d+$/.test(q) ? r.level===Number(q) : clean(r.rank+' '+r.kanji).includes(q))
  );
  return <Panel title="Ранги" icon={Shield} subtitle="Путь шиноби" onClose={onClose}>
    <section className="sg-gallery sg-path">
      <div className="sg-hero" style={{'--tone':current?.color}}>
        {current && <RankInsignia item={current} onInspect={()=>setInspect(current)}/>}
        <div className="sg-heading">
          <small>Уровень {currentLevel}</small>
          <strong>{current?.rank || currentRank}</strong>
          {currentLevel<100 ? <div className="sg-xp">
            <progress aria-label="Опыт до нового уровня" max={requiredXp} value={currentXp}/>
            <span>Осталось {Math.max(0,requiredXp-currentXp)} XP</span>
          </div> : <span>Высший уровень</span>}
        </div>
        {next && <button className="sg-next" title={next.first.rank} onClick={()=>locate(next.first.level)}>
          <span><small>Следующая ступень</small><b>{next.title} · ур. {next.first.level}</b></span>
          <ChevronRight size={18}/>
        </button>}
      </div>
      <div className="sg-tiers" role="group" aria-label="Фильтр по ступени">
        {tiers.map(t=><button key={t.id} aria-pressed={tier===t.id}
          data-reached={t.first.level<=currentLevel} data-current={current?.tier===t.id}
          onClick={()=>setTier(tier===t.id?'all':t.id)}>
          <RankInsignia item={t.first} mini/>
          <b>{t.title}</b><small>{t.range}</small>
        </button>)}
      </div>
      <div className="sn-tools">
        <SearchBox label="Уровень, ранг или иероглиф" value={search} change={setSearch}/>
        <select aria-label="Категория" value={tier} onChange={e=>setTier(e.target.value)}>
          <option value="all">Все ранги</option>
          {tiers.map(t=><option key={t.id} value={t.id}>{t.title} · {t.range}</option>)}
        </select>
        <button className="sn-btn" onClick={()=>locate(currentLevel)}><LocateFixed size={16}/> Мой ранг</button>
      </div>
      <div className="sn-ranks" ref={list}>
        {!rows.length && <NoResults reset={()=>locate(currentLevel)}/>}
        {rows.map(r=><button className="sn-rank" key={r.level} ref={r.level===focus?row:null}
          style={{'--tone':r.color}} onClick={()=>setInspect(r)}
          data-target={r.level===focus && tier==='all' && !search} aria-current={r===current?'step':undefined}>
          <b>{r.level}</b><RankInsignia item={r}/><span>{r.rank}</span>
          <small>{r===current?'Ты здесь':r.level<currentLevel?<><Check size={16}/>Пройдено</>:'+'+(r.level-currentLevel)+' ур.'}</small>
          <ChevronRight size={16}/>
        </button>)}
      </div>
    </section>
    {inspect && <Panel title={inspect.rank} icon={Shield} subtitle={'Уровень '+inspect.level} onClose={()=>setInspect(null)}>
      <div className="tm-show sg-show" style={{'--gem':inspect.color}}>
        <RankInsignia key={inspect.level} item={inspect} large/>
        <MedalNav items={rows.includes(inspect)?rows:SHINOBI_RANKS_DATA} current={inspect} select={setInspect}/>
        <strong>{inspect.level===currentLevel?'Твой ранг':inspect.level<currentLevel?'Уровень пройден':'До получения · '+(inspect.level-currentLevel)+' ур.'}</strong>
      </div>
    </Panel>}
  </Panel>;
}
