import React, { useEffect, useState } from 'react';
import { X, Check, Trash2, Mail, Download, Inbox, Archive, Package, RotateCw } from 'lucide-react';
import { notificationManager as mail, downloadGameArchive, CLIENT_VERSION, compareSemver } from '../utils/notificationManager';
import { DEFAULT_PATCH_HISTORY } from '../data/gamePatchHistory';
import ApplyPatchButton from './ApplyPatchButton';

const categories = {
  system: 'Система', village: 'Вести деревни', clan: 'Клан', battle: 'Бои', hokage: 'Приказы Хокаге'
};
const button = 'inline-flex items-center justify-center gap-2 border border-white/15 bg-white/5 hover:bg-white/10 text-zinc-100 rounded-xl py-2 px-3 text-xs font-bold transition disabled:opacity-50';
const primary = 'inline-flex items-center justify-center gap-2 rounded-xl py-2 px-4 font-bold bg-amber-300 text-zinc-950 hover:bg-amber-200 text-xs transition disabled:opacity-50';
const formatDate = timestamp => timestamp ? new Date(timestamp).toLocaleString('ru-RU', {
  day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'
}) : '';

export default function ShinobiMailModal({
  isOpen, onClose, backendUrl, userProfile, playerName, onClanJoined, initialMailId, isInBattle
}) {
  const [messages, setMessages] = useState(() => mail.getAll());
  const [tab, setTab] = useState('unread');
  const [category, setCategory] = useState('');
  const [selected, setSelected] = useState(null);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => mail.subscribe(list => setMessages([...list])), []);
  useEffect(() => {
    if (!isOpen) return;
    setCategory('');
    setStatus('');
    setTab('unread');
    setSelected(initialMailId || null);
    if (initialMailId) mail.markAsRead(initialMailId);
    setMessages([...mail.getAll()]);
    const escape = event => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', escape);
    return () => window.removeEventListener('keydown', escape);
  }, [isOpen, initialMailId, userProfile?.email]);

  if (!isOpen) return null;
  const unread = messages.filter(n => !n.read).length;
  const current = messages.find(n => n.id === selected);
  const patch = mail.latestPackage;
  const newer = patch && compareSemver(patch.version, CLIENT_VERSION) > 0;
  const filtered = messages.filter(item =>
    (tab === 'archive' ? item.read : !item.read) && (!category || category === item.category)
  );
  const select = item => {
    setSelected(item.id);
    setStatus('');
    mail.markAsRead(item.id);
  };
  const navigate = name => {
    setTab(name);
    setCategory('');
    setSelected(null);
    setStatus('');
  };
  const execute = async fn => {
    setStatus('');
    setBusy(true);
    try { await fn(); }
    catch (err) { setStatus(err.message || 'Проверьте соединение с сервером.'); }
    finally { setBusy(false); }
  };
  const respond = accept => execute(async () => {
    const invite = current.clanInviteData;
    const response = await fetch(backendUrl + '/api/clans/respond-invite', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ clanId: invite.clanId, userKey: userProfile?.email || userProfile?.name || playerName, accept })
    });
    const data = await response.json();
    if (!data.success) throw new Error(data.error || 'Не удалось отправить ответ.');
    if (accept) onClanJoined?.(data.clan || {id: invite.clanId, name: invite.clanName, emblemId: invite.emblemId});
    mail.deleteNotification(current.id);
    setSelected(null);
    setStatus(accept ? 'Вы вступили в клан.' : 'Приглашение отклонено.');
  });
  const refresh = () => execute(async () => {
    const response = await fetch(backendUrl + '/api/updates/latest?fromVersion=' + CLIENT_VERSION, {cache: 'no-store'});
    if (!response.ok) throw new Error('Не удалось проверить обновления.');
    const data = await response.json();
    mail.addGameUpdateNotification(data);
    setStatus(data.available === false ? 'На сервере пока нет пакета для установки.' :
      compareSemver(data.version, CLIENT_VERSION) > 0 ? 'Доступна версия ' + data.version : 'Установлена актуальная версия.');
  });
  const download = () => execute(async () => {
    const result = await downloadGameArchive({ backendUrl, version: patch.version });
    if (!result.canceled) setStatus('Дождитесь окончания загрузки, затем выберите сохранённый ZIP.');
  });

  const patchActions = (
    <section className="rounded-2xl bg-amber-300/5 border border-amber-300/20 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <strong className="text-amber-200 text-sm">Клиент v{CLIENT_VERSION}</strong>
        <button className={button} disabled={busy} onClick={refresh}><RotateCw size={14}/>Проверить обновления</button>
      </div>
      {newer && <p className="text-sm">Доступна версия {patch.version} {patch.size && ' • ' + patch.size}</p>}
      <div className="flex flex-wrap items-center gap-2">
        {newer && <button className={primary} disabled={busy} onClick={download}><Download size={15}/>Скачать ZIP</button>}
        {isInBattle ? <p className="text-xs text-amber-200">Установку можно начать после боя.</p> : <ApplyPatchButton />}
      </div>
    </section>
  );

  return (
    <div className="fixed inset-0 z-[110] bg-black/75 backdrop-blur-md p-2 sm:p-6 flex items-center justify-center">
      <div role="dialog" aria-modal="true" aria-label="Почта Конохи" className="flex flex-col w-full max-w-5xl h-[85vh] max-h-[760px] rounded-3xl bg-zinc-950 border border-white/15 text-zinc-100 shadow-2xl overflow-hidden">
        <header className="flex justify-between items-center gap-2 px-4 sm:px-6 py-4 border-b border-white/10">
          <h2 className="flex items-center gap-3 text-base sm:text-xl font-bold"><Mail className="text-amber-300"/>Почта Конохи</h2>
          <button aria-label="Закрыть почту" className={button} onClick={onClose}><X size={18}/></button>
        </header>
        <nav className="flex flex-wrap items-center gap-2 p-3 border-b border-white/10">
          {[
            ['unread', 'Новые · ' + unread, Inbox], ['archive', 'Прочитанные', Archive], ['updates', 'Обновления', Package]
          ].map(([name, label, Icon]) => (
            <button key={name} aria-pressed={tab === name} className={tab === name ? primary : button} onClick={() => navigate(name)}>
              <Icon size={15}/>{label}
            </button>
          ))}
          {unread > 0 && tab === 'unread' && <button className={button + ' ml-auto'} onClick={() => mail.markAllAsRead()}><Check size={14}/>Прочитать все</button>}
        </nav>
        {mail.storageError && <p role="alert" className="px-5 py-2 text-sm text-rose-300">Не удалось сохранить почту. Проверьте свободное место.</p>}
        {status && <p role="status" className="px-5 py-2 text-sm text-amber-200">{status}</p>}
        {tab === 'updates' ? (
          <div className="overflow-y-auto p-4 sm:p-6 space-y-4">
            {patchActions}
            <h3 className="font-semibold text-base">История версий</h3>
            {DEFAULT_PATCH_HISTORY.map(release => (
              <details key={release.version} className="rounded-xl border border-white/10 bg-white/5 p-3">
                <summary className="cursor-pointer text-sm"><b className="text-amber-200">v{release.version}</b> · {release.title}</summary>
                <ul className="list-disc pl-6 text-sm text-zinc-300 space-y-2 mt-3">{release.highlights?.map((line, i) => <li key={i}>{line}</li>)}</ul>
              </details>
            ))}
          </div>
        ) : (
          <div className="grid md:grid-cols-[36%_1fr] min-h-0 flex-1">
            <aside className={(current ? 'hidden md:flex' : 'flex') + ' flex-col min-h-0 border-r border-white/10 p-3 gap-3'}>
              <select aria-label="Категория письма" className="rounded-xl bg-zinc-900 border border-white/10 py-2 px-3 text-sm" value={category} onChange={e => {setCategory(e.target.value); setSelected(null);}}>
                <option value="">Все категории</option>
                {Object.entries(categories).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
              </select>
              <div className="overflow-y-auto space-y-2">
                {filtered.length === 0 && <p className="text-zinc-400 text-sm p-3">{tab === 'unread' ? 'Новых писем нет' : 'Папка пуста'}</p>}
                {filtered.map(item => (
                  <button key={item.id} onClick={() => select(item)} className={'w-full block text-left p-3 rounded-xl border transition ' + (selected === item.id ? 'bg-amber-300/10 border-amber-300/40' : 'border-white/10 bg-white/5 hover:bg-white/10')}>
                    <span className="flex justify-between text-xs text-zinc-400 gap-1"><span>{categories[item.category] || 'Письмо'}</span>{formatDate(item.timestamp)}</span>
                    <span className="block text-sm font-semibold my-2 break-words">{item.title}</span>
                    <span className="text-amber-200 text-xs font-bold">{item.read ? 'Открыть' : 'Прочитать'}</span>
                  </button>
                ))}
              </div>
            </aside>
            {current ? (
              <article key={current.id} className="p-4 sm:p-6 overflow-y-auto space-y-5 min-w-0">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <button className={button} onClick={() => navigate(tab)}>К списку</button>
                  <button className={button} onClick={() => {
                    if (!window.confirm('Удалить это письмо из почты?')) return;
                    mail.deleteNotification(current.id);
                    setSelected(null);
                    setStatus('');
                  }}><Trash2 size={14} className="text-rose-300"/>Удалить</button>
                </div>
                <div>
                  <h3 className="font-bold text-lg leading-snug break-words">{current.title}</h3>
                  <p className="mt-2 text-zinc-400 text-xs">{current.sender} · {formatDate(current.timestamp)}</p>
                </div>
                <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-zinc-200">{current.content}</p>
                {current.updateData && patchActions}
                {current.clanInviteData && <div className="flex flex-wrap gap-2">
                  <button disabled={busy} className={primary} onClick={() => respond(true)}>Вступить в клан</button>
                  <button disabled={busy} className={button} onClick={() => respond(false)}>Отклонить</button>
                </div>}
              </article>
            ) : (
              <div className="hidden md:flex flex-col gap-3 items-center justify-center text-zinc-400 text-sm">
                <Mail size={35} className="text-amber-300/60"/>
                {filtered.length ? 'Выберите письмо для чтения' : 'Здесь пока нет писем'}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
