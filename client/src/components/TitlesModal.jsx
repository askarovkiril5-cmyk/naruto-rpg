import React, {useState} from 'react';
import {Award, Check, Lock, Crown} from 'lucide-react';
import {TITLES_DATA} from '../data/titlesData';
import {Panel,clean,SearchBox,NoResults} from './ShinobiPanel';
import TitleMedal,{MedalNav} from './TitleMedal';

const ranks=[...new Set(TITLES_DATA.map(t=>t.rank))];
export function TitleCollection({activeTitleId,unlockedTitleIds=['first_step'],onSelectTitle}) {
  const [inspect,setInspect]=useState(null);
  const [query,setQuery]=useState('');
  const [status,setStatus]=useState('');
  const [rank,setRank]=useState('');
  const unlocked=new Set(unlockedTitleIds);
  const active=TITLES_DATA.find(t=>t.id===activeTitleId);
  const count=TITLES_DATA.filter(t=>unlocked.has(t.id)).length;
  const rows=TITLES_DATA.filter(t=>
    (!rank || rank===t.rank || (rank==='elite' && ['S','Mythic'].includes(t.rank))) &&
    (!status || unlocked.has(t.id)===(status==='open')) &&
    clean([t.name,t.desc,t.requirementText,t.rankLabel].join(' ')).includes(clean(query))
  );
  function equip(t) {
    onSelectTitle(activeTitleId===t.id?null:t.id);
    setInspect(null);
  }
  return <section className="sn-titles sg-gallery">
    <div className="sg-hero" style={{'--tone':active?.color}}>
      {active ? <TitleMedal title={active} onInspect={()=>setInspect(active)}/> : <span className="sg-vacant"><Award size={35}/></span>}
      <div className="sg-heading">
        <small>Активный титул</small>
        <strong>{active?.name || 'Без титула'}</strong>
      </div>
      {active && <button className="sn-btn" onClick={()=>onSelectTitle(null)}>Снять</button>}
      <div className="sg-total">
        <div>Открыто <b>{count} / {TITLES_DATA.length}</b></div>
        <progress aria-label="Открыто титулов" value={count} max={TITLES_DATA.length}/>
      </div>
    </div>
    <div className="sn-tools">
      <SearchBox label="Название или условие" value={query} change={setQuery}/>
      <select aria-label="Доступность" value={status} onChange={e=>setStatus(e.target.value)}>
        <option value="">Все титулы · {TITLES_DATA.length}</option>
        <option value="open">Открытые · {count}</option>
        <option value="locked">Закрытые · {TITLES_DATA.length-count}</option>
      </select>
      <select aria-label="Ранг титула" value={rank} onChange={e=>setRank(e.target.value)}>
        <option value="">Все ранги</option><option value="elite">S и легендарные</option>
        {ranks.map(r=><option key={r} value={r}>{TITLES_DATA.find(t=>t.rank===r).rankLabel}</option>)}
      </select>
    </div>
    <div className="sn-cards" key={JSON.stringify([query,status,rank])}>
      {!rows.length && <NoResults reset={()=>{setQuery('');setRank('');setStatus('');}}/>}
      {rows.map(t=>{
        const open=unlocked.has(t.id), worn=activeTitleId===t.id;
        return <article key={t.id} style={{'--tone':t.color}} data-worn={worn}>
          <div className="sg-status">
            <b>{t.rankLabel}</b>
            {worn?<Crown size={17} aria-label="Активный титул"/>:open?<Check size={17} aria-label="Открыт"/>:<Lock size={14} aria-label="Закрыт"/>}
          </div>
          <button className="sg-exhibit" onClick={()=>setInspect(t)} aria-label={'Подробнее о титуле '+t.name}>
            <TitleMedal title={t}/>
            <span>{t.name}</span>
          </button>
          {open ? <button className="sn-btn" aria-pressed={worn} onClick={()=>equip(t)}>
            {worn?'Снять':'Надеть'}
          </button> : <small>{t.requirementText}</small>}
        </article>;
      })}
    </div>
    {inspect && <Panel title={inspect.name} icon={Award} subtitle={inspect.rankLabel} onClose={()=>setInspect(null)}>
      <div className="tm-show sg-show" style={{'--gem':inspect.color}}>
        <TitleMedal key={inspect.id} large title={inspect}/>
        <MedalNav items={rows.includes(inspect)?rows:TITLES_DATA} current={inspect} select={setInspect}/>
        <p>{inspect.desc}</p>
        <strong>{inspect.requirementText}</strong>
        {unlocked.has(inspect.id)?<button className="sn-btn sn-primary" onClick={()=>equip(inspect)}>
          {activeTitleId===inspect.id?'Снять':'Надеть'}
        </button>:<small><Lock size={14}/> Титул пока закрыт</small>}
      </div>
    </Panel>}
  </section>;
}

export default function TitlesModal(props) {
  return props.isOpen ? <Panel title="Титулы" icon={Award} subtitle="Коллекция достижений" onClose={props.onClose}>
    <TitleCollection {...props}/>
  </Panel> : null;
}
