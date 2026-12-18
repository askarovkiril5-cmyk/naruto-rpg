import {RankInsignia} from './TitleMedal';
import React,{useState} from 'react';
import {SearchBox, clean, NoResults} from './ShinobiPanel';
import {getClanEmblemById} from '../data/clanEmblemsData';

export const keyOf=value=>String(value || '').trim().toLowerCase();
export const xp=value=>Number(value || 0).toLocaleString('ru')+' XP';
export function mergeMessages(history, incoming) {
  const rows=new Map([...history,...incoming].map(m=>[m.id,m]));
  return [...rows.values()].sort((a,b)=>a.timestamp-b.timestamp).slice(-200);
}

export function RankGap({rows,match,mmr,clans}) {
  const i=rows.findIndex(match);
  if(i<0) return null;
  const field=mmr?'mmr':clans?'totalClanXp':'totalXp';
  const gap=i>0 ? rows[i-1][field]-rows[i][field] : 0;
  return <div className="sc-gap"><strong>Место №{rows[i].rankPosition || i+1}</strong>
    {i===0?'Первое место в рейтинге':gap===0?'Равный опыт с участником выше':
      'До равенства с «'+rows[i-1].name+'» осталось '+(mmr?gap+' MMR':xp(gap))}
  </div>;
}

export function Board({rows,match,mmr,clans,inspect,refresh,busy}) {
  const [query,setQuery]=useState('');
  const filtered=rows.filter(r=>clean([r.name,r.leaderName,r.activeTitle,r.rank?.title].join(' ')).includes(clean(query)));
  return <>
    <div className="sn-tools">
      <SearchBox label={clans?'Клан или глава':'Игрок, ранг или титул'} value={query} change={setQuery}/>
      <button className="sn-btn" disabled={busy} onClick={refresh}>Обновить</button>
    </div>
    {!busy && <RankGap rows={rows} match={match} mmr={mmr} clans={clans}/>}
    <div className="sc-board" key={query}>
      {busy?'Обновляем рейтинг…':!rows.length?'В рейтинге пока нет записей.':!filtered.length?<NoResults reset={()=>setQuery('')}/>:
        filtered.map(r=>{
          const emblem=clans && getClanEmblemById(r.emblemId);
          const image=clans ? emblem.renderSvg('w-10 h-10') : <RankInsignia mini level={r.level}/>;
          return <div className="sc-row" key={r.id || r.identifier} data-me={match(r)}>
            <b data-place={r.rankPosition}>#{r.rankPosition}</b>
            {inspect?<button title="Рассмотреть герб" onClick={()=>inspect(emblem.id)}>{image}</button>:<span className="sc-icon">{image}</span>}
            <div><strong>{r.name} {match(r) && <em>{clans?'Мой клан':'Вы'}</em>}</strong>
              <small>{clans?'Глава · '+r.leaderName+' · Ур. '+(r.level||1)+' · В составе '+r.memberCount:'Ур. '+r.level+' · '+r.rank?.title}</small>
              <small>{clans?r.motto:r.activeTitle}</small>
            </div>
            <div className="sc-score"><strong>{mmr?(r.mmr??1000)+' MMR':xp(clans?r.totalClanXp:r.totalXp)}</strong>
              {!clans && <small>{mmr?xp(r.totalXp):(r.mmr??1000)+" MMR"}</small>}
              <small>{clans?'Побед PvP · '+r.totalPvpWins:'PvP · '+(r.pvp?.battlesWon||0)+' из '+(r.pvp?.battlesPlayed||0)+' · '+(r.pvp?.winrate||0)+'%'}</small>
              {!clans && <small>ИИ · {r.ai?.battlesWon||0} из {r.ai?.battlesPlayed||0}</small>}
            </div>
          </div>;
        })}
    </div>
  </>;
}
