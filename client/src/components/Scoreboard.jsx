import React from 'react';

const signed=n=>n>0?'+'+n:String(n || 0);
const outcome=r=>r.isDraw?'Ничья':r.isWinner?'Победа':'Поражение';

export function BattleScores({rows,playerId,name}) {
  if(!rows?.length)return null;
  const mine=rows.find(r=>r.playerId===playerId) || rows.find(r=>r.name===name);
  return <section className="xp-scores">
    <h3>Итоги боя</h3>
    <div className="xp-wrap"><table>
      <thead><tr><th>Шиноби</th><th>Итог</th><th>XP</th><th>MMR</th><th>Клан XP</th></tr></thead>
      <tbody>{rows.map(r=><tr key={r.playerId || r.name} data-self={r===mine}>
        <td>{r.name}<small>Ур. {r.newLevel ?? r.level}</small></td><td>{outcome(r)}</td>
        <td>+{r.xpGain}</td><td>{r.isPvp && r.mmr!=null?<>{r.mmr} <small>{signed(r.mmrDelta)}</small></>:'—'}</td>
        <td>{r.clanXp?'+'+r.clanXp:'—'}</td>
      </tr>)}</tbody>
    </table></div>
    {mine && <div className="xp-lines">
      {mine.parts?.map(p=><span key={p.label}>{p.label} <b>{signed(p.amount)} XP</b></span>)}
      {!mine.xpGain && <span>{mine.isPvp?'Бой без наград по правилам повторных встреч':'Лимит тренировок на сегодня исчерпан'}</span>}
      {mine.clanBonuses?.map(b=><span key={b.label}>{b.label} · клану <b>+{b.amount} XP</b></span>)}
    </div>}
  </section>;
}

export function ProgressSummary({profile}){
  const streak=profile?.stats?.pvp?.currentWinStreak || 0;
  const daily=profile?.rewardDay;
  const today=daily?.day===new Date().toISOString().slice(0,10);
  return <div className="xp-box">
    <div className="xp-stats">
      <div><small>Рейтинг PvP</small><b>{profile?.mmr ?? 1000} MMR</b></div>
      <div><small>Серия побед</small><b>{streak}</b></div>
      <div><small>Тренировки</small><b>{today?daily.aiXp:0} / 500 XP</b></div>
    </div>
    <details><summary>Награды · {today && daily.firstWin?'Бонус дня получен':'Первая победа PvP +300 XP'}</summary>
      <p>В PvP победа даёт 750 XP, ничья 400, поражение 250. Первая победа дня приносит ещё 300 XP.</p>
      <p>Без ранений или на грани поражения +150. Победа за 1–3 раунда +100. За каждые 10 MMR преимущества соперника +1% к базовой награде, до 30%.</p>
      <p>Серия из 3, 5, 7 и 10 побед даёт 5%, 10%, 15% и 20% соответственно. Сумма боевых бонусов ограничена 300 XP. Ничья или поражение обнуляет серию.</p>
      <p>Первые три встречи с соперником за сутки дают полную награду, 4-я и 5-я — половину XP, дальше награды и MMR не начисляются. В 2×2 учитывается наиболее частый соперник.</p>
      <p>MMR меняется на 10–40 за победу или поражение с учётом рейтинга противников. Ничья и тренировки на него не влияют.</p>
      <p>С ботами победа даёт 100 XP, другой исход 25 XP. Дневные лимиты обновляются в 00:00 UTC.</p>
    </details>
  </div>;
}

export function ClanGoals({clan}){
  const level=clan.level || 1;
  return <section className="xp-box">
    <div className="xp-stats">
      {[[level+' ур. клана',clan.totalClanXp%5000,5000,'XP'],['Сегодня · +500 XP',clan.goals?.today || 0,3,'побед'],['Неделя · +5 000 XP',clan.goals?.wins || 0,20,'побед']].map(([label,n,max,units])=>
        <div key={label}><small>{label}</small><b>{Math.min(n,max)} / {max} {units}</b><progress max={max} value={n}/></div>)}
    </div>
    <details><summary>Правила клана и войны 2×2</summary>
      <p>За победу участник приносит 150 XP, за ничью 100, за поражение 50. Опыт остаётся в клане после ухода игрока. Бонусы за задания начисляются всему клану.</p>
      <p>Два игрока одного клана против двух из другого — клановая война. Победители получают 2 500 XP на клан за бой с полной наградой. Командная победа засчитывается в цели один раз.</p>
      <p>Каждые 5 000 XP дают уровень. Внеси вклад на уровне 2, чтобы открыть титул «Хранитель клана», и на уровне 3 для рамки «Северная звезда». На уровне 5 герб получает сияние. Неделя начинается в понедельник в 00:00 UTC.</p>
    </details>
  </section>;
}
