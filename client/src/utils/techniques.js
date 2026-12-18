export const categoryFilters = [
    { label: 'Все техники', value: 'Все' },
    { label: 'С озвучкой', value: 'VOICE_ONLY' },
    { label: 'Базовые (№1-10)', value: 'БАЗОВ' },
    { label: 'Тайдзюцу (№11-26)', value: 'ТАЙДЗЮЦУ' },
    { label: 'Оружие и метание', value: 'ОРУЖИ' },
    { label: 'Яды (№153-158)', value: 'ЯДЫ' },
    { label: 'Огонь (Катон)', value: 'ОГОНЬ' },
    { label: 'Вода (Суйтон)', value: 'ВОДА' },
    { label: 'Молния (Райтон)', value: 'МОЛНИЯ' },
    { label: 'Ветер (Фуутон)', value: 'ВЕТЕР' },
    { label: 'Земля (Дотон)', value: 'ЗЕМЛЯ' },
    { label: 'Расенган', value: 'РАСЕНГАН' },
    { label: 'Гендзюцу', value: 'ГЕНДЗЮЦУ' },
    { label: 'Печати и барьеры', value: 'ПЕЧАТИ' },
    { label: 'Марионетки', value: 'МАРИОНЕТК' },
    { label: 'Призывы', value: 'ПРИЗЫВ' },
    { label: 'Медицина', value: 'МЕДИЦИН' },
    { label: 'Клановые', value: 'КЛАН' },
    { label: 'Кеккей Генкай', value: 'КЕККЕЙ' },
    { label: 'Тактические', value: 'ТАКТИЧ' },
    { label: 'Мобильность', value: 'МОБИЛЬНОСТЬ' },
    { label: 'Режимы и покровы', value: 'Режим' },
    { label: 'Контратаки', value: 'КОНТРАТАК' },
    { label: 'Комбинированные стихии', value: 'КОМБИНИРОВАННЫЕ' },
    { label: 'Массовый контроль', value: 'МАССОВЫЙ' },
    { label: 'Особые атаки', value: 'ОСОБЫЕ' },
  ];

import {getJutsuDesc, getJutsuTags, getJutsuRange, getJutsuTacticalInfo, matchJutsuCategory} from './jutsuHelper';
import {getVoiceForJutsu} from '../data/jutsuVoiceData';

export const automatic = id => id === 249 || (id >= 177 && id <= 182);
export function editLoadout(ids, id, outgoing) {
  if (outgoing == null && ids.includes(id)) return ids.filter(n => n !== id);
  if (!Number.isInteger(id) || id < 1 || id > 251 || automatic(id) || ids.includes(id)) return ids;
  if (outgoing != null) return ids.includes(outgoing) ? ids.map(n => n === outgoing ? id : n) : ids;
  return ids.length < 30 ? [...ids, id] : ids;
}

// Ранг ранения по правилам обеих версий. Он не выводится из ранга техники.
export const wounds = {D:'лёгкое', C:'среднее', B:'серьёзное', A:'тяжёлое', S:'критическое'};
const wound = rank => '«'+rank+' — '+wounds[rank]+' ранение»';
const care = {
  127:['Лечит '+wound('B')],
  132:['«Постепенное лечение» · ранг ранения не указан'],
  143:['Лечит '+wound('C')],
  144:['«Ускоренное заживление за ход» · ранг ранения не указан'],
  145:['Частично лечит '+wound('B')+' · одна рана'],
  146:['Временно облегчает '+wound('D')],
  147:['Временно стабилизирует '+wound('B')],
  148:['«Снимает одышку» · раны не лечит'],
  149:['Лечит '+wound('D')],
  150:['«Снимает отравление» · раны не лечит'],
  151:['Стабилизирует '+wound('S')+' · без полного исцеления'],
  152:['Полностью лечит '+wound('B')+' · одна рана за ход'],
  224:['Уровень 1 · регенерация '+wound('D')+' и '+wound('C'), 'Уровень 2 · регенерация вплоть до «B — серьёзного ранения»'],
  248:['Ослабляет ожог · «A — тяжёлый → C — средний»'],
  250:['«Регенерация вплоть до смертельных ран» · 3 раунда']
};
const normalize = text => text.toLowerCase().replaceAll('ё','е').trim();
export function indexTechniques(catalog, version) {
  return catalog.map(j => {
    const range = getJutsuRange(j,version);
    const info = getJutsuTacticalInfo(j);
    const tags = [...new Set([...getJutsuTags(j,version),
      info.isReactiveCounter && 'Контратака', info.isReactiveMobility && 'Мобильность',
      info.isGenjutsuCounter && 'Снятие гендзюцу'
    ])].filter(t => t && t !== range);
    const treatment = care[j.id] || [];
    const text = normalize([...treatment,j.name,j.category,j.element,getJutsuDesc(j,version),info.requirement,range,...tags].join(' '));
    const cost = String(j.cost ?? '').replace(/\s/g,'');
    const amount = cost.match(/^(?:Пд)?(\d+)/)?.[1];
    const price = amount && !/^\d+ход/.test(cost) ? Number(amount) : null;
    return {...j, treatment, text, range, tags, price, requirement:info.requirement, voice:getVoiceForJutsu(j.id,j.name)};
  });
}

export const defaults = {query:'', category:'Все', rank:'', sort:'id', starred:false, scope:''};
export function findTechniques(items, filters, selected, stars, arsenal) {
  const {query,rank,category,sort,starred,scope} = filters;
  const words = normalize(query).split(/\s+/);
  const matches = items.filter(j => {
    if ((arsenal || scope === 'selected') && !selected.includes(j.id)) return false;
    if (scope === 'free' && (selected.includes(j.id) || automatic(j.id))) return false;
    if (starred && !stars.includes(j.id) || rank && j.rank !== rank) return false;
    if (category === 'VOICE_ONLY' ? !j.voice : !(category === 'МЕДИЦИН' && j.treatment.length) && !matchJutsuCategory(j,category)) return false;
    return words.every(w => /^[#№]?\d+$/.test(w) ? j.id === Number(w.replace(/^[#№]/,'')) : j.text.includes(w));
  });
  if (sort === 'name') matches.sort((a,b) => a.name.localeCompare(b.name,'ru'));
  if (sort === 'asc' || sort === 'desc') matches.sort((a,b) => {
    if (a.price == null || b.price == null) return Number(a.price == null) - Number(b.price == null);
    return sort === 'asc' ? a.price-b.price : b.price-a.price;
  });
  return matches;
}
