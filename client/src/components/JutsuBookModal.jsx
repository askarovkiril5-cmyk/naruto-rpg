import React, {useEffect, useMemo, useRef, useState} from 'react';
import {X,Search,BookOpen,Star,Volume2,Plus,Check,Lock,Trash2,PanelLeft,Maximize2,
  Flame,Droplets,Wind,Mountain,Zap,Eye,Shield,Activity,Scroll,ChevronDown,ArrowRight,Repeat,SlidersHorizontal} from 'lucide-react';
import {getJutsuCleanDesc} from '../utils/jutsuHelper';
import {wounds, automatic, categoryFilters, defaults, findTechniques, indexTechniques} from '../utils/techniques';
import {audioManager} from '../utils/audioManager';

const elements = {
  Огонь:[Flame,'#ff9272'], Вода:[Droplets,'#64caff'], Ветер:[Wind,'#7dedca'],
  Земля:[Mountain,'#e7b483'], Молния:[Zap,'#c5a0ff'], Гендзюцу:[Eye,'#ff90ae'],
  Фуиндзюцу:[Shield,'#94baff'], Ирьёниндзюцу:[Activity,'#76dfaf']
};
const starKey = 'naruto_jutsu_stars';
function readStars() {
  try {
    const value = JSON.parse(localStorage.getItem(starKey));
    if (Array.isArray(value)) return value;
  } catch {}
  return [];
}

function Card({j, selected, locked, full, starred, star, voice, version, use, used, toggle, replace}) {
  const [Icon,color] = elements[j.element?.split(' ')[0]] || [Scroll,'#ecc987'];
  const swap = full && !selected;
  const Action = swap ? Repeat : selected ? Check : Plus;
  return <article className={'tc-card'+(selected && !use ? ' tc-picked':'')} style={{'--ink':color}}>
    <div className="tc-title">
      <span className="tc-seal"><Icon size={22}/></span>
      <div><small><b data-rank={j.rank}>{j.rank}</b> №{j.id} · {j.element}</small><h3>{j.name}</h3></div>
      <button title={starred?'Убрать из избранного':'В избранное'} aria-pressed={starred} onClick={star}><Star fill={starred?'currentColor':'none'}/></button>
    </div>
    <div className="tc-info"><span title="Расход чакры"><Droplets/>{j.cost}</span><span>{j.range}</span></div>
    <div className="tc-body">
      {j.treatment.map(line=><div className="tc-care" key={line}><Activity size={15} aria-hidden="true"/><span>{line}</span></div>)}
      <p>{getJutsuCleanDesc(j,version)}</p>
      {!!j.tags.length && <div className="tc-tags">{j.tags.map(tag => <span key={tag}>{tag}</span>)}</div>}
    </div>
    {j.requirement && <p className="tc-req">{j.requirement}</p>}
    <div className="tc-actions">
      {j.voice && <button title="Озвучить технику" onClick={() => voice ? voice(j.voice) : audioManager.playJutsuVoice(j.voice)}><Volume2/></button>}
      {use && <button className="tc-add" onClick={use}>{used?<Check/>:<ArrowRight/>}{used?'Добавлено':'В ход'}</button>}
      {automatic(j.id) && !selected ? <small>Выдаётся по условиям</small> :
        locked ? selected && !use && <small><Lock/> В арсенале</small> :
        use ? <button title="Убрать из арсенала" onClick={toggle}><Trash2/></button> :
        <button className={selected?'tc-active':'tc-add'} onClick={swap ? replace : toggle} title={selected?'Убрать из арсенала':undefined}>
          <Action/>{swap?'Заменить':selected?'В арсенале':'В арсенал'}
        </button>}
    </div>
  </article>;
}

export default function JutsuBookModal(props) {
  return props.isOpen ? <Library {...props}/> : null;
}

function Library({arsenal=false, viewMode, onToggleViewMode, onClose, onOpenArsenal, onOpenJutsuBook,
  filterCache, allJutsu=[], selectedJutsuIds:ids=[], isArsenalLocked:locked, onToggleSelectJutsu, onClearArsenal,
  onConfirmArsenal,onUnlockArsenal,canUnlock,roomStatus,onCastVoice,onSelectActionToInput,gameVersion}) {
  const battle=roomStatus==='BATTLE';
  const drawer=battle || (arsenal && viewMode==='DRAWER');
  const dialog = useRef(null);
  const list = useRef(null);
  const page = arsenal ? 'arsenal' : 'book';
  const [filters,setFilters] = useState(() => filterCache?.current[page] || defaults);
  const [stars,setStars] = useState(readStars);
  const [expanded,setExpanded] = useState(false);
  const [used,setUsed] = useState(null);
  const [prompt,setPrompt] = useState(null);
  const [out,setOut] = useState('');
  const items = useMemo(() => indexTechniques(allJutsu,gameVersion),[allJutsu,gameVersion]);
  const results = useMemo(() => findTechniques(items,filters,ids,stars,arsenal),[items,filters,ids,stars,arsenal]);
  const count = ids.length;
  const active = Object.keys(defaults).some(k => filters[k] !== defaults[k]);
  const groups = arsenal && filters.sort === 'id' ? results.reduce((map,j) => {
    const name = j.category.split(' — ')[0];
    (map[name] ||= []).push(j);
    return map;
  },{}) : {'':results};
  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    el.showModal();
    return () => el.close();
  },[drawer]);
  useEffect(() => {
    if (!used) return;
    const timer = setTimeout(() => setUsed(null),1400);
    return () => clearTimeout(timer);
  },[used]);
  useEffect(() => { if (locked) setPrompt(null); },[locked]);
  function update(patch) {
    const next = {...filters,...patch};
    if (filterCache) filterCache.current[page] = next;
    setFilters(next);
    list.current.scrollTop = 0;
  }
  function star(id) {
    const next = stars.includes(id) ? stars.filter(n=>n!==id) : [...stars,id];
    setStars(next);
    try { localStorage.setItem(starKey,JSON.stringify(next)); } catch {}
  }
  function insert(j) {
    onSelectActionToInput('#'+j.id+' '+j.name);
    setUsed({id:j.id});
    if (!battle && window.innerWidth < 768) onClose();
  }
  function submit() {
    if (locked) return;
    if (prompt === 'clear') onClearArsenal();
    else if (prompt === 'fill') onConfirmArsenal(true);
    else onToggleSelectJutsu(prompt.id,Number(out));
    setPrompt(null);
  }
  const body = <>
    <div className="tc-hero">
      <nav>
        <button aria-pressed={!arsenal} onClick={arsenal?onOpenJutsuBook:undefined}><BookOpen/>Книга техник</button>
        <button aria-pressed={arsenal} onClick={arsenal?undefined:onOpenArsenal}><Shield/>Арсенал</button>
        {arsenal && !battle && <button title={drawer?'Развернуть':'Закрепить сбоку'} onClick={()=>onToggleViewMode(drawer?'MODAL':'DRAWER')}>{drawer?<Maximize2/>:<PanelLeft/>}</button>}
        <button title="Закрыть" onClick={onClose}><X/></button>
      </nav>
      <div className="tc-meter"><strong>{count} / 30</strong> {locked?'Арсенал закреплён':count===30?'Все места заняты':'Техник в арсенале'}
        <progress max="30" value={count}/>
      </div>
    </div>
    <div className="tc-tools">
      <div className="tc-row">
        <label><Search/><input type="search" aria-label="Поиск техник" placeholder="Название, эффект или №" value={filters.query} onChange={e=>update({query:e.target.value})}/></label>
        <button title="Избранное" aria-pressed={filters.starred} onClick={()=>update({starred:!filters.starred})}><Star fill={filters.starred?'currentColor':'none'}/></button>
        <button className="tc-more" data-active={!!(filters.rank || filters.scope || filters.category !== defaults.category || filters.sort !== defaults.sort)} title="Фильтры" aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}><SlidersHorizontal/></button>
      </div>
      <div className={'tc-filters'+(expanded?' tc-open':'')}>
        <select aria-label="Категория" value={filters.category} onChange={e=>update({category:e.target.value})}>
          {categoryFilters.map(f=><option key={f.value} value={f.value}>{f.label}</option>)}
        </select>
        <select aria-label="Ранг" value={filters.rank} onChange={e=>update({rank:e.target.value})}>
          <option value="">Ранг техники</option>{['S','A','B','C','D','Режим','Предмет'].map(r=><option key={r}>{r}</option>)}
        </select>
        <select aria-label="Сортировка" value={filters.sort} onChange={e=>update({sort:e.target.value})}>
          <option value="id">{arsenal?'По группам':'По номеру'}</option><option value="asc">Чакра ↑</option><option value="desc">Чакра ↓</option><option value="name">По алфавиту</option>
        </select>
        {!arsenal && <select aria-label="Состав" value={filters.scope} onChange={e=>update({scope:e.target.value})}>
          <option value="">Вся книга</option><option value="selected">В арсенале</option><option value="free">Не выбраны для слотов</option>
        </select>}
      </div>
    </div>
    <div className="tc-count" aria-live="polite">Найдено {results.length} из {arsenal?count:items.length}
      {active && <button onClick={()=>update(defaults)}>Сбросить фильтры <X/></button>}
    </div>
    <div ref={list} className="tc-list">
      {filters.category==='МЕДИЦИН' && <div className="tc-care"><span><strong>Ранги ранений</strong> · {Object.entries(wounds).map(([rank,name])=>rank+' — '+name).join(' · ')}</span></div>}
      {!results.length ? <div className="tc-empty"><BookOpen size={36}/>
        <h3>{arsenal && !count?'Арсенал пока пуст':filters.starred && !stars.length?'Отмечай техники звёздочкой':'Ничего не найдено'}</h3>
        {arsenal && !count ? <button onClick={onOpenJutsuBook}>Выбрать техники</button> : <button onClick={()=>update(defaults)}>Показать все</button>}
      </div> : Object.entries(groups).map(([name,rows])=>{
        const grid = <div key={name || "all"} className="tc-grid">{rows.map(j=><Card key={j.id} j={j} version={gameVersion} selected={ids.includes(j.id)} locked={locked} full={count>=30}
          starred={stars.includes(j.id)} star={()=>star(j.id)} voice={onCastVoice} used={used?.id===j.id} use={arsenal?()=>insert(j):null}
          toggle={()=>onToggleSelectJutsu(j.id)} replace={()=>{setOut('');setPrompt(j);}}/>)}</div>;
        return name ? <details key={name+filters.query} open><summary><ChevronDown/>{name} · {rows.length}</summary>{grid}</details> : grid;
      })}
    </div>
    <div className="tc-footer">
      {locked ? <><span><Lock/> Состав закреплён</span>{(canUnlock || roomStatus==='LOBBY') && <button onClick={onUnlockArsenal}>Изменить</button>}</> :
        <>{arsenal && count>0 && <button title="Очистить арсенал" onClick={()=>setPrompt('clear')}><Trash2/> Очистить</button>}
        <button className="tc-primary" onClick={()=>count===30?onConfirmArsenal(false):setPrompt('fill')}><Lock/>{count===30?'Закрепить':'Добрать и закрепить'}</button></>}
    </div>
    {prompt && !locked && <dialog className="tc-prompt" ref={el=>{if(el && !el.open) el.showModal();}} onCancel={()=>setPrompt(null)} aria-label="Подтверждение">
      {prompt==='clear'? <h3>Убрать все техники из арсенала?</h3> : prompt==='fill' ?
        <><h3>Заполнить свободные места ({30-count})?</h3><p>Сервер проверит сборку, заменит несовместимые техники, случайно доберёт подходящие и закрепит арсенал.</p></> :
        <><h3>Добавить «{prompt.name}»</h3><select aria-label="Какую технику заменить" value={out} onChange={e=>setOut(e.target.value)}>
          <option value="">Выбери технику для замены</option>{items.filter(j=>ids.includes(j.id)).map(j=><option key={j.id} value={j.id}>№{j.id} · {j.name}</option>)}
        </select></>}
      <div className="tc-row"><button onClick={()=>setPrompt(null)}>Отмена</button><button className="tc-primary" disabled={!!prompt.id && !out} onClick={submit}>{prompt==='clear'?'Очистить':prompt==='fill'?'Закрепить':'Заменить'}</button></div>
    </dialog>}
  </>;
  return drawer ? <aside className="tc tc-drawer" aria-label={arsenal?"Арсенал":"Книга техник"}>{body}</aside> :
    <dialog className="tc tc-modal" ref={dialog} aria-label={arsenal?'Арсенал':'Книга техник'} onCancel={onClose}>{body}</dialog>;
}
