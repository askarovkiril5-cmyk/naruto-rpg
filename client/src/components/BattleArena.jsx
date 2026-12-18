import {FieldTools,DraftCost} from './Field';
import {Finale,Landscape} from './Finale';
import React, { memo, useEffect, useRef, useState } from 'react';
import { PanelRight, Maximize2, Minimize2, ArrowDown, BookOpen, CheckCircle2, Home, Loader2, Lock, Scroll, Send, Swords, Trophy, Unlock, WifiOff } from 'lucide-react';
import { BattleScores } from './Scoreboard';
import NarrativeRenderer from './NarrativeRenderer';
import '../battle.css';

const useScrollLayout=typeof window==='undefined' ? useEffect : React.useLayoutEffect;

function Seal() {
  return <svg viewBox="0 0 48 48" className="duel-seal" fill="none" stroke="currentColor" aria-hidden="true">
    <circle cx="24" cy="24" r="21" strokeDasharray="30 3" />
    <path d="M24 5 43 24 24 43 5 24Z" opacity=".52"/>
    {[0,90,180,270].map(angle => <path key={angle} transform={`rotate(${angle} 24 24)`}
      d="M24 6 29 18 24 20 21 17Z" fill="currentColor" stroke="none"/>)}
    <circle cx="24" cy="24" r="2"/>
  </svg>;
}

const Entry = memo(function Entry({ message:m, time }) {
  if (m.type === 'system') {
    const arsenal = /^(.*Арсенал \d+\/30)\s+[—–-]\s+([\d, ]+)$/.exec(m.text);
    return <div className="duel-event">{arsenal ?
      <details><summary>{arsenal[1]}</summary>{arsenal[2]}</details> : m.text}</div>;
  }
  if (m.type === 'gm') {
    if (m.isFighterCard) return <details className="war-card">
      <summary><Scroll size={16}/><strong>{m.authorName?.replace(/^📜 Свиток шиноби: /,'') || 'Шиноби'}</strong><span>Карточка бойца</span></summary>
      <NarrativeRenderer text={m.text} isFighterCard/>
    </details>;
    const label = m.isOpening ? 'Открытие боя' :
      m.authorName?.replace(/^ИИ Ведущий \(Раунд (\d+)\)$/, 'Вердикт · Раунд $1') || 'Мастер боя';
    return <article className="duel-scroll">
      <header><Seal/><strong>{label}</strong><time>{time}</time></header>
      <NarrativeRenderer text={m.text} isOpening={m.isOpening} isFighterCard={m.isFighterCard}/>
    </article>;
  }
  const mine = m.type === 'player';
  return <article className="duel-move" data-mine={mine}>
    <header>
      {m.team && <span data-team={m.team}>{m.team === 'blue' ? 'Синие' : 'Красные'}</span>}
      <strong>{m.authorName || (mine ? 'Вы' : 'Соперник')}</strong>
      <time>{time}</time>
    </header>
    <p>{m.text}</p>
  </article>;
});

function BattleLog({scene,host,onReplay,sent,messages, formatTime, finished, scores, playerId, playerName, onChronicle, onLeave}) {
  const [film,showFilm]=useState(false);
  useEffect(()=>{if(!finished)showFilm(false)},[finished]);
  const viewport = useRef(null);
  const following = useRef(true);
  useScrollLayout(()=>{if(sent)toEnd();},[sent]);
  const [away, setAway] = useState(false);
  const [unread, setUnread] = useState(false);

  function toEnd() {
    const node = viewport.current;
    if(!node)return;
    node.scrollTop = node.scrollHeight;
    following.current = true;
    setAway(false);
    setUnread(false);
  }
  useScrollLayout(() => {
    if (following.current || messages.at(-1)?.type==="player" || finished) toEnd();
    else setUnread(true);
  }, [messages, finished, scores]);
  useEffect(() => {
    const observer = new ResizeObserver(() => { if (following.current) toEnd(); });
    observer.observe(viewport.current);

    return () => observer.disconnect();
  }, []);

  return <div className="duel-history">
    {scene&&<div className="arena-scenery" data-land={scene.terrain}><svg aria-hidden="true" viewBox="0 0 960 540" preserveAspectRatio="xMidYMid slice"><Landscape terrain={scene.terrain}/></svg></div>}
    <div ref={viewport} role="log" aria-label="Журнал боя" tabIndex={0} className="duel-viewport"
      onScroll={({currentTarget:n}) => {
        if(!n.clientHeight)return;
        following.current = n.scrollHeight - n.scrollTop - n.clientHeight < 35;
        setAway(!following.current);
        if (following.current) setUnread(false);
      }}>
      <div className="duel-thread">
        {!messages.length && !finished && <div className="duel-empty">
          <Seal/><h2>Арена готова</h2>Опишите первый ход. Соперник увидит его, когда все сделают свой выбор.
        </div>}
        {messages.map((m,i) => m && typeof m === 'object' &&
          <Entry key={m.id || i} message={m} time={formatTime(m)} />)}
        {finished && <section className="duel-result">
          <Trophy size={30}/><h2>Сражение завершено</h2>
          <BattleScores rows={scores} playerId={playerId} name={playerName}/>
          <div className="duel-buttons">
            {scene?.winner&&<button type="button" className="duel-primary" onClick={()=>showFilm(true)}>Анимация</button>}
            {host?<button type="button" onClick={onReplay}>Новая игра</button>:scene?.winner&&<small>Новую игру запускает хост</small>}
            <button type="button" onClick={onChronicle}><Scroll/>Летопись боя</button>
            <button type="button" onClick={onLeave}><Home/>В лобби</button>
          </div>
          {film&&scene?.winner&&<Finale playerId={playerId} scene={scene} close={()=>showFilm(false)}/>}
        </section>}
      </div>
    </div>
    {away && <button type="button" className="duel-jump" onClick={toEnd}><ArrowDown/>{unread ? 'Новые сообщения' : 'В конец'}</button>}
  </div>;
}

export default function BattleArena({ scene,socket,roomId,fighter, onDossier, draftRef, dead, botsOnly, onWatch, round, finished, connected, thinking, locked, corridor, pairing,
  count, sealed, canUnlock, onConfirm, onUnlock, onArsenal, onBook,
  text, setText, onSend, ...log }) {
  const [expanded,expand]=useState(false);
  const [sent,markSent]=useState(0);
  const fallback=useRef(null);
  const field=draftRef||fallback;
  useEffect(()=>{
    const el=field.current;
    if(!el)return;
    const resize=()=>{
      const atEnd=el.selectionEnd===el.value.length;
      const top=el.scrollTop;
      el.style.height='auto';
      el.style.height=el.scrollHeight+'px';
      el.scrollTop=atEnd?el.scrollHeight:top;
    };
    resize();
    let width=el.clientWidth;
    const observer=new ResizeObserver(()=>{
      if(width!==el.clientWidth){width=el.clientWidth;resize();}
    });
    observer.observe(el);
    return ()=>observer.disconnect();
  },[text,expanded,field,finished,dead]);
  useEffect(()=>{
    const viewport=window.visualViewport;
    const root=field.current?.closest('[data-combat]');
    if(!viewport || !root)return;
    const resize=()=>{
      if(viewport.scale===1)root.style.height=viewport.height+'px';
    };
    resize();
    viewport.addEventListener('resize',resize);
    return ()=>{viewport.removeEventListener('resize',resize);root.style.removeProperty('height');};
  },[field,dead,finished]);
  const preparing = round === 1 && !sealed;
  const pending = thinking || locked || pairing || !connected;
  const status = !connected ? 'Восстанавливаем связь…' : pairing ? 'Ждём подключения Antigravity' :
    thinking ? (corridor ? 'Мастер думает · Antigravity' : 'Мастер думает') :
    locked ? 'Ход скрыт. Ждём остальных участников…' : 'Скрытый ход';
  return <section className="duel-deck glass-panel" aria-label="Боевая арена">
    {!finished && <div className="duel-tools">
      {fighter ? <button type="button" className="war-vitals" title="Досье боя" onClick={onDossier}>
        <PanelRight/><span><strong>{fighter.clan || 'Шиноби'}</strong>
          <small>{[fighter.eye?.name || 'Без додзюцу', fighter.elements?.join(' · ')].filter(Boolean).join(' · ')}</small></span>
        <span><strong>{Number(fighter.chakra||0).toLocaleString('ru-RU')}</strong><small>Чакра</small></span>
      </button> : <div className="duel-round">
        <Seal/><div><strong>{preparing ? 'Подготовка' : 'Журнал боя'}</strong>
          <small>{preparing ? 'Подготовьте 30 техник' : 'Арсенал зафиксирован'}</small>
        </div>
      </div>}
      {fighter&&<FieldTools fighter={fighter} scene={scene} canDress={!locked&&!text.trim()} dress={()=>{if(!locked&&!text.trim())setText('Перевязка');else field.current?.focus()}}/>}
      <div className="duel-buttons">
        {!fighter && <><button type="button" onClick={onBook} aria-label="Книга техник" title="Книга техник"><BookOpen/><span>Книга техник</span></button>
        <button type="button" onClick={onArsenal} aria-label={`Арсенал · ${count} из 30`}><Swords/><span>Арсенал</span>{count}/30</button></>}
        {preparing ?
          <button type="button" disabled={!connected} className="duel-primary" onClick={() => onConfirm(count !== 30)}
            title={count === 30 ? 'Зафиксировать состав арсенала' : 'Случайно добрать совместимые техники и зафиксировать арсенал'}>
            <Lock/>{count === 30 ? 'Подтвердить' : 'Добрать до 30'}
          </button> : canUnlock && <button type="button" onClick={onUnlock}><Unlock/>Изменить</button>}
      </div>
    </div>}
    <BattleLog scene={scene} {...log} sent={sent} finished={finished}/>
    {!finished && dead && <div className="duel-compose" role="status">
      Ваш шиноби погиб. Вы наблюдаете за боем до конца матча.
      {botsOnly && <button type="button" className="duel-primary" disabled={pending} onClick={onWatch}>Следующий раунд</button>}
    </div>}
    {!finished && !dead && <form className="duel-compose" data-expanded={expanded} onSubmit={e=>{expand(false);markSent(n=>n+1);onSend(e);}}>
      <DraftCost socket={socket} roomId={roomId} text={text} round={round} locked={locked} count={count} health={fighter?.health}/>
      <div className="duel-caption">
        <strong role="status" data-pending={pending}>
          {!connected ? <WifiOff/> : thinking || pairing ? <Loader2 className="animate-spin"/> : locked ? <CheckCircle2/> : <Lock/>}
          {status}
        </strong>
        {!locked && <><small>Shift + Enter · новая строка</small><span data-limit={text.length >= 1400}>{text.length}/1500</span></>}
      </div>
      <div className="duel-editor">
        <button type="button" className="war-expand" title={expanded?"Свернуть текст":"Развернуть текст"} onClick={()=>{expand(v=>!v);field.current.focus();}}>{expanded?<Minimize2/>:<Maximize2/>}</button>
        <textarea ref={field} wrap="soft" aria-label="Скрытый ход" rows={1} maxLength={1500} disabled={locked || !connected}
          placeholder={locked ? 'Следующий ход откроется после вердикта' : 'Опишите действие без имени…'}
          value={text} onChange={e => setText(e.target.value)}
          onKeyDown={e => {
            if (window.matchMedia('(pointer:coarse)').matches || e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing) return;
            e.preventDefault();
            if (!e.repeat && !pending && text.trim() && text.length <= 1500) e.currentTarget.form.requestSubmit();
          }}/>
        <button type="submit" disabled={pending || !text.trim() || text.length > 1500} className="duel-primary" aria-label="Отправить">
          <span>Отправить</span><Send/>
        </button>
      </div>
    </form>}
  </section>;
}
