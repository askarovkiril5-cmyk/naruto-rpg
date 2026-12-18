import React, {useEffect,useRef} from 'react';
import {X, Search} from 'lucide-react';

export const clean = text => String(text ?? '').trim().toLowerCase().replaceAll('ё','е');
export function Panel({title,icon:Icon,subtitle,onClose,children}) {
  const ref=useRef(null);
  useEffect(()=>{
    const el=ref.current;
    el.showModal();
    return ()=>el.close();
  },[]);
  return <dialog className="sn-panel" ref={ref} aria-label={title} onCancel={onClose}>
    <div className="sn-banner">
      <Icon size={28}/><div><h2>{title}</h2><p>{subtitle}</p></div>
      <button className="sn-btn" aria-label="Закрыть" onClick={onClose}><X size={20}/></button>
    </div>
    {children}
  </dialog>;
}
export function SearchBox({value,change,label}) {
  return <label className="sn-search"><Search size={17}/><input type="search" aria-label={label} placeholder={label}
    value={value} onChange={e=>change(e.target.value)}/></label>;
}
export function NoResults({reset}) {
  return <div className="sn-empty">Ничего не найдено <button className="sn-btn" onClick={reset}>Сбросить фильтры</button></div>;
}
