// Outcomes are decided before prose. Never parse a player's free text as a hit.
const scenery = {
  forest:['С ветки срывается капля. Внизу, между корнями, она разбивается о мокрый лист.', 'Сквозь листву пробивается свет. На мгновение обе стороны теряют свои тени.'],
  valley:['Гул воды на миг заглушает всё вокруг.', 'Ветер гонит по долине мелкую водяную пыль.'],
  desert:['Песок шуршит по ткани, забивается в складки у щиколоток.', 'С порывом ветра гребень дюны рассыпается в золотую дымку.'],
  coast:['Волна отступает. На мокром базальте дрожат отражения бойцов.', 'Пена с шипением уходит в трещины рифа.'],
  canyon:['Камешек скатывается по уступам. Эхо дробит каждый стук надвое.', 'По дну каньона ползёт узкая полоса тени.'],
  rain:['Дождь выбивает дробь на металле. В лужах расплываются силуэты.', 'Под ногами смыкаются круги от дождевых капель.'],
  snow:['На холоде каждый выдох на миг заслоняет обзор.', 'Снег медленно заполняет следы на земле.'],
  arena:['Слышно, как натягивается ткань на согнутых локтях.', 'На несколько мгновений отчётливо слышен каждый вдох.']
};
function atmosphere(room) {
  const cues = scenery[room.terrain?.id] || scenery.arena;
  return cues[(room.roundNumber || 0)%cues.length];
}
function markDead(c) {
  c.dead = true;
  c.isEyeActive = false;
  c.activeModes = 'Нет';
  if (!c.wounds?.startsWith('Гибель')) c.wounds = 'Гибель • ' + c.wounds;
}
function isArmLoss(text) {
  return /(?:потер[яи]|утрат[аил]|утрачен|оторва|отсеч|лиш[иё]|ампут|отруб|нет |без |лишён|отсутств)[^•.]{0,26}(?:рук[аиуой]|кист[ьи])|(?:рук[аиуой]|кист[ьи])[^•.]{0,16}(?:оторва|отсеч|отруб|ампут|утрачен)/i.test(text||'');
}
// Only a landed direct hit can produce a targeted injury. A declaration alone has no effect.
function locateWound(wound,attack,action) {
  if (!attack || !/^(?:Тяж[её]лое (?:прямое попадание|пробитие)|Прямое (?:сокрушительное )?попадание)/i.test(wound)) return wound;
  const target=String(action).match(/(?:по|в|на)\s+(лев|прав)(?:ую|ой)\s+(?:руку|руке|кисть|кисти|предплечье)/i);
  if (!target) {
    const limb=String(action).match(/(?:^|\s)(?:по|в)\s+(лев|прав)(?:ую|ой|ый|ому)\s+(ног[уе]|глаз[ау]?|колено|бедро)(?![а-яё])/i);
    if(limb){
      const left=limb[1].toLowerCase()==='лев';
      const part=/глаз/i.test(limb[2])?(left?'левый глаз':'правый глаз'):(left?'левая нога':'правая нога');
      return 'Тяжёлое ранение, '+part+' — '+wound;
    }
    const torso=String(action).match(/(?:^|\s)(?:по|в)\s+(корпус[у]?|грудь|живот[у]?|голов[уе])(?![а-яё])/i);
    return torso?wound+' ('+torso[1]+')':wound;
  }
  const arm=target[1].toLowerCase()==='лев'?'левая':'правая';
  const severed=['S','SS'].includes(attack.rank) && /сюрикен|клинок|меч|режущ|рассеч/i.test(attack.name) && !/барьер/i.test(wound);
  return (severed?'Критическая травма, утрачена ':'Тяжёлое ранение, повреждена ')+arm+' рука — '+wound;
}
function fatalHit(wound, attack) {
  return ['S','SS'].includes(attack?.rank) && /^(?:Тяж[её]лое (?:прямое попадание|пробитие)|Прямое (?:сокрушительное )?попадание)/i.test(wound)
    && !/барьер|брон|щит/i.test(wound);
}
function beat({player,parsed,movement,jutsuFailed,miss,priorWounds}) {
  const name = player.name;
  if(parsed.dressing)return name+' затягивает повязку, не сводя глаз с противника.';
  const technique = parsed.primaryMelee || parsed.primaryRanged || parsed.primaryDefense || parsed.foundJutsu[0] || parsed.modes[0];
  const motion = movement.moveDistance < 0 ? 'отступает на шаг' :
    movement.moveDistance > 0 ? 'срывается с места' : 'переносит вес на переднюю ногу';
  if (jutsuFailed) return name+' '+motion+'. Чакра вспыхивает в ладонях и тут же гаснет. На технику не хватает сил.';
  if (!technique) return name+' '+motion+'. '+(parsed.hasWeapon ? 'На кромке оружия мелькает блик.' :
    movement.moveDistance ? 'Взгляд остаётся прикован к плечам противника.' : 'Взгляд ловит малейший сдвиг в чужой стойке.');
  const action = '«'+technique.name+'»';
  if (miss) return name+' '+motion+', но '+action+' не достаёт до цели.';
  const oneHand = isArmLoss(priorWounds);
  const specific = {
    61:'На миг всё вокруг становится белым. Молния обрушивается сверху, и лишь потом приходит гром.',
    96:'В каждой ладони закручивается по сфере. Потоки чакры тянут рукава в разные стороны.',
    50:'Вокруг плотного ядра расправляются лопасти ветра. Тонкий свист быстро переходит в вой.',
    35:'Щёки раздуваются. Из короткого выдоха вырастает огненный шар, заливая землю рыжим светом.'
  };
  const detail = oneHand ? 'Пальцы единственной руки складываются в печать.' : specific[technique.id] || (/огн|плам|катон/i.test(technique.name) ? 'Жар искажает очертания цели.' :
    /молни|райтон|чидори/i.test(technique.name) ? 'Сухой треск разряда режет слух.' :
    /вод|суитон/i.test(technique.name) ? 'В воздухе повисает взвесь брызг.' :
    /ветр|футон/i.test(technique.name) ? 'Порыв воздуха хлещет по лицу.' : '');
  return (name+' '+motion+' и применяет '+action+'. '+detail).trim();
}
function scene(room,entries,events,distance,over,winner) {
  const paragraphs = [atmosphere(room)];
  const moves = entries.map(beat);
  if (moves.length===2 && !entries.some(e=>e.parsed.foundJutsu.length || e.parsed.modes.length || e.jutsuFailed || e.movement.moveDistance || e.parsed.hasWeapon)) {
    paragraphs.push(entries[0].player.name+' и '+entries[1].player.name+' замерли друг напротив друга. Один едва заметно меняет стойку. Другой следит за его движениями, выжидая первый выпад.');
  } else paragraphs.push(moves.join(' '));
  if (events.length) paragraphs.push(events.join(' '));
  for (const {player,character,newWound} of entries) {
    if (character.dead || !newWound || !character.wounds.includes(newWound)) continue;
    const arm = newWound.match(/(левая|правая) рука/);
    if (/ая нога —/.test(newWound)) paragraphs.push(player.name+' переносит вес на здоровую ногу. Следующий рывок дастся труднее.');
    if (/ый глаз —/.test(newWound)) paragraphs.push(player.name+' моргает. Контуры противника двоятся, уловить начало движения всё труднее.');
    if (arm) paragraphs.push(player.name+' остаётся в бою. '+(isArmLoss(newWound)
      ? 'Потеряна '+arm[0]+'. Печати ещё можно складывать оставшейся рукой.'
      : 'Ранена '+arm[0]+'. При каждом движении боль отдаёт в плечо.'));
  }
  const fallen = entries.filter(e=>e.character.dead);
  for(const e of fallen) {
    const cause = e.character.wounds.split(' • ').at(-1).match(/«[^»]+»/)?.[0];
    const end = /перегрузка/.test(e.character.wounds)
      ? 'Последний всплеск чакры обрывается. Повторная доза Хёрогана оказалась смертельной.'
      : cause ? 'После удара техники '+cause+' колени подламываются. Пальцы разжимаются, дыхание замирает.'
      : 'Сил удержаться на ногах больше нет. Дыхание обрывается.';
    paragraphs.push(end+' '+e.player.name+' погибает.');
  }
  if (over) paragraphs.push((winner ? 'Побеждает '+winner+'.' : 'Ничья. Никто не остался в живых.')+' Бой окончен.');
  else if (fallen.length) paragraphs.push('Бой продолжают '+entries.filter(e=>!e.character.dead).map(e=>e.player.name).join(', ')+'.');
  else if (distance !== room.distance) paragraphs.push(distance===0?'Теперь противники на расстоянии удара.':'Между сторонами теперь '+distance+' м.');
  return paragraphs.join('\n\n');
}
module.exports={locateWound,isArmLoss,markDead,fatalHit,scene,atmosphere};
