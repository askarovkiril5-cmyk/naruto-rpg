import {RankInsignia} from './TitleMedal';
import React,{useState,useEffect,useRef} from 'react';
import {Users,Send,Swords,Trash2,ArrowLeft} from 'lucide-react';
import {Panel,SearchBox,NoResults,clean} from './ShinobiPanel';
import {Board,keyOf,mergeMessages} from './SocialBoard';

const encode=encodeURIComponent;
async function request(url,options) {
  const response=await fetch(url,options);
  if(!response.ok) throw Error('Ошибка соединения');
  const data=await response.json();
  if(data?.success===false) throw Error('Операция отклонена');
  return data;
}

function useList(url) {
  const [state,setState]=useState({});
  const [version,reload]=useState(0);
  useEffect(()=>{
    if(!url) return;
    const controller=new AbortController();
    setState({url,busy:true});
    request(url,{signal:controller.signal}).then(rows=>{
      if(!controller.signal.aborted) setState({url,rows});
    }).catch(()=>{
      if(!controller.signal.aborted) setState({url,error:true});
    });
    return ()=>controller.abort();
  },[url,version]);
  return {rows:state.url===url?state.rows || []:[],busy:!!url && (state.url!==url || state.busy),
    error:state.url===url && state.error,refresh:()=>reload(n=>n+1)};
}

function Conversation({friend,me,backendUrl,socket,invite,join,back,online,draft,edit,live}) {
  const [history,setHistory]=useState([]);
  const [status,setStatus]=useState('loading');
  const [retry,setRetry]=useState(0);
  const [filter,setFilter]=useState('');
  const log=useRef(null);
  const follow=useRef(true);
  useEffect(()=>{
    const controller=new AbortController();
    setStatus('loading');
    request(backendUrl+'/api/messages/'+encode(me)+'/'+encode(friend.identifier),{signal:controller.signal})
      .then(data=>{if(!controller.signal.aborted){setHistory(data);setStatus('ready');}})
      .catch(()=>{if(!controller.signal.aborted)setStatus('error');});
    return ()=>controller.abort();
  },[me,friend.identifier,backendUrl,retry]);
  useEffect(()=>{
    if(follow.current) log.current.scrollTop=log.current.scrollHeight;
  },[history,live,filter]);
  const messages=mergeMessages(history,live).filter(m=>clean(m.text).includes(clean(filter)));
  function send(e){
    e.preventDefault();
    if(!socket?.connected || !draft.trim()) return;
    socket.emit('send_direct_message',{from:me,to:friend.identifier,text:draft.trim()});
    follow.current=true;
    edit('');
    setFilter('');
  }
  return <div className="sc-thread">
    <div className="sc-line">
      <button className="sn-btn sc-back" aria-label="К друзьям" onClick={back}><ArrowLeft size={16}/></button>
      <div><strong>{friend.name}</strong><small>{online?'В сети':'Не в сети'} · Ур. {friend.level}</small></div>
      <button className="sn-btn sn-primary" disabled={!socket?.connected} onClick={invite}><Swords size={16}/>На дуэль</button>
    </div>
    <SearchBox label="Найти в переписке" value={filter} change={value=>{follow.current=true;setFilter(value);}}/>
    <div className="sc-log" ref={log} onScroll={e=>{
      const el=e.currentTarget;follow.current=el.scrollHeight-el.scrollTop-el.clientHeight<65;
    }}>
      {status==='error' && <button className="sn-btn" onClick={()=>setRetry(n=>n+1)}>Загрузить историю ещё раз</button>}
      {!messages.length && <p>{status==='loading'?'Загрузка…':filter?'Нет совпадений':status==='ready'?'Напиши первое сообщение или предложи дуэль.':''}</p>}
      {messages.map(m=><article key={m.id} data-mine={keyOf(m.from)===me}>
        <small>{keyOf(m.from)===me?'Вы':friend.name} · {m.timestamp?new Date(m.timestamp).toLocaleString('ru',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'}):m.time}</small>
        <p>{m.text}</p>
        {m.inviteData?.roomId && <button className="sn-btn" onClick={()=>join(m.inviteData.roomId)}>Войти · {m.inviteData.roomId}</button>}
      </article>)}
    </div>
    <form onSubmit={send} className="sc-line">
      <input className="sn-search" aria-label="Сообщение" placeholder={socket?.connected?'Сообщение…':'Нет связи с сервером'} value={draft} onChange={e=>edit(e.target.value)}/>
      <button className="sn-btn sn-primary" disabled={!draft.trim() || !socket?.connected} aria-label="Отправить"><Send size={17}/></button>
    </form>
  </div>;
}

export default function FriendsModal(props){
  const me=keyOf(props.userProfile?.email || props.userProfile?.name || props.playerName);
  return <Friends key={me} {...props} me={me}/>;
}

function Friends({isOpen,onClose,userProfile,playerName,backendUrl,socket,onJoinRoom,onOpenClan,initialTab='friends',me}) {
  const [tab,setTab]=useState(initialTab);
  const [group,setGroup]=useState('global');
  const [peer,setPeer]=useState(null);
  const [drafts,setDrafts]=useState({});
  const [live,setLive]=useState({});
  const [unread,setUnread]=useState({});
  const [online,setOnline]=useState([]);
  const [query,setQuery]=useState('');
  const [onlyOnline,setOnlyOnline]=useState(false);
  const [search,setSearch]=useState('');
  const [term,setTerm]=useState('');
  const [error,setError]=useState('');
  const [pending,setPending]=useState(false);
  const api=backendUrl+'/api/';
  const friends=useList(isOpen?api+'friends/'+encode(me):null);
  const searchList=useList(isOpen && term && tab==='search'?api+'users/search?q='+encode(term)+'&exclude='+encode(me):null);
  const clans=group==='clans';
  const board=useList(isOpen && tab==='leaderboard'?api+(clans?'clans/leaderboard':'leaderboard?filter='+group+'&user='+encode(me)):null);
  const current=isOpen && tab==='friends'?keyOf(peer?.identifier):'';
  const viewing=useRef(current);
  useEffect(()=>{viewing.current=current;},[current]);
  useEffect(()=>{if(isOpen){setTab(initialTab);setError('');}},[isOpen,initialTab]);
  useEffect(()=>{
    if(!socket || !me) return;
    const register=()=>socket.emit('register_shinobi',{identifier:me});
    function receive(msg){
      const sender=keyOf(msg.from);
      if(sender!==me && keyOf(msg.to)!==me) return;
      const id=sender===me?keyOf(msg.to):sender;
      setLive(prev=>({...prev,[id]:mergeMessages(prev[id]||[],[msg])}));
      if(sender!==me && id!==viewing.current) setUnread(prev=>({...prev,[id]:(prev[id]||0)+1}));
    }
    function presence(list){setOnline(list.map(keyOf));}
    function offline(){setOnline([]);}
    const handlers={connect:register,disconnect:offline,receive_direct_message:receive,direct_message_sent:receive,online_users_updated:presence};
    Object.entries(handlers).forEach(([event,fn])=>socket.on(event,fn));
    register();
    return ()=>Object.entries(handlers).forEach(([event,fn])=>socket.off(event,fn));
  },[socket,me]);
  useEffect(()=>{if(current)setUnread(prev=>({...prev,[current]:0}));},[current]);
  if(!isOpen)return null;

  const present=f=>online.includes(keyOf(f.identifier));
  const visible=friends.rows.filter(f=>(!onlyOnline||present(f)) && clean(f.name+' '+(f.activeTitle||'')).includes(clean(query)))
    .sort((a,b)=> (unread[b.identifier]||0)-(unread[a.identifier]||0) || Number(present(b))-Number(present(a)) || a.name.localeCompare(b.name,'ru'));
  function open(friend){setPeer(friend);setTab('friends');setError('');}
  function join(code){if(onJoinRoom){onJoinRoom(code);onClose();}}
  function invite(){
    if(!socket?.connected || !peer)return;
    const roomId='KONOHA-'+Math.floor(100000+Math.random()*900000);
    socket.emit('send_direct_message',{from:me,to:peer.identifier,text:'Приглашаю на дуэль · '+roomId,inviteData:{roomId,challenger:playerName || me}});
    join(roomId);
  }
  async function change(friend,remove){
    if(pending || (remove && !confirm('Удалить из друзей «'+friend.name+'»?')))return;
    setPending(true);setError('');
    try {
      await request(api+'friends/'+(remove?'remove':'add'),{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({userKey:me,friendKey:friend.identifier})});
      if(remove && peer?.identifier===friend.identifier)setPeer(null);
      friends.refresh();
    } catch {setError('Не удалось изменить список друзей. Попробуй ещё раз.');}
    finally {setPending(false);}
  }
  const searching=tab==='search';
  const source=searching?searchList:friends;
  const rows=searching?source.rows:visible;
  const total=Object.values(unread).reduce((n,i)=>n+i,0);
  const mine=r=>clans ? userProfile?.clanId===r.id || userProfile?.clanName===r.name : keyOf(r.identifier)===me;
  return <Panel title="Друзья" icon={Users} subtitle={'В сети '+friends.rows.filter(present).length+' из '+friends.rows.length} onClose={onClose}>
    <nav className="sn-steps">
      {[['friends','Диалоги'+(total?' · '+total:'')],['search','Найти друзей'],['leaderboard','Рейтинг']].map(([id,label])=>
        <button className="sn-btn" key={id} aria-pressed={tab===id} onClick={()=>{setTab(id);setError('');}}>{label}</button>)}
    </nav>
    {error && <p className="sc-error" role="alert">{error}</p>}
    {tab==='leaderboard'? <div className="sc-ranking">
      <div className="sn-tools">
        <select aria-label="Рейтинг" value={group} onChange={e=>setGroup(e.target.value)}>
          <option value="global">Игроки · XP</option><option value="mmr">Мастерство · MMR</option><option value="friends">Среди друзей</option><option value="clans">Кланы</option>
        </select>
        {onOpenClan && <button className="sn-btn" onClick={()=>{onClose();onOpenClan();}}>Мой клан</button>}
      </div>
      {board.error?<button className="sn-btn" onClick={board.refresh}>Повторить загрузку</button>:
        <Board mmr={group==="mmr"} key={group} rows={board.rows} busy={board.busy} refresh={board.refresh} match={mine} clans={clans}/>}
    </div>:<div className="sc-social" data-search={searching} data-chat={!!peer}>
      <section className="sc-list">
        {searching?<form className="sc-line" onSubmit={e=>{e.preventDefault();if(term===search.trim())source.refresh();else setTerm(search.trim());}}>
          <SearchBox label="Имя или почта" value={search} change={v=>{setSearch(v);setTerm('');}}/>
          <button className="sn-btn sn-primary" disabled={!search.trim() || source.busy}>Найти</button>
        </form>:<div className="sc-line">
          <SearchBox label="Имя или титул" value={query} change={setQuery}/>
          <button className="sn-btn" aria-pressed={onlyOnline} onClick={()=>setOnlyOnline(!onlyOnline)}>В сети</button>
        </div>}
        <div className="sc-contacts">
          {source.error?<button className="sn-btn" onClick={source.refresh}>Повторить загрузку</button>:source.busy?'Загрузка…':
            !rows.length ? searching ? <p>{term?'Игроков не найдено':'Введи имя или почту игрока.'}</p>:
            !friends.rows.length?<button className="sn-btn" onClick={()=>setTab('search')}>Найти первого друга</button>:
            <NoResults reset={()=>{setQuery('');setOnlyOnline(false);}}/>:
            rows.map(f=>{
              const added=!searching || friends.rows.some(a=>a.identifier===f.identifier);
              const count=unread[keyOf(f.identifier)];
              return <div key={f.identifier} className="sc-contact" data-me={!searching && peer?.identifier===f.identifier}>
                <button disabled={!added} onClick={()=>open(f)}>
                  <span className="sc-icon" data-online={present(f)}><RankInsignia mini level={f.level}/></span>
                  <div><strong>{f.name} {!!count && <em>{count}</em>}</strong>
                    <small>{present(f)?'В сети':'Не в сети'} · Ур. {f.level} · {f.pvpStats?.winrate || 0}% побед</small>
                    <small>{f.activeTitle || f.rank?.title}</small></div>
                </button>
                {searching?<button className="sn-btn" disabled={pending || friends.busy} onClick={()=>added?open(f):change(f,false)}>{added?'Написать':'Добавить'}</button>:
                  <button title="Удалить из друзей" className="sc-delete" disabled={pending} onClick={()=>change(f,true)}><Trash2 size={16}/></button>}
              </div>;
            })}
        </div>
      </section>
      {!searching && (peer?<Conversation key={current} me={me} friend={peer} socket={socket} backendUrl={backendUrl} live={live[current] || []}
        draft={drafts[current] || ''} edit={value=>setDrafts(prev=>({...prev,[current]:value}))} online={present(peer)}
        back={()=>setPeer(null)} invite={invite} join={join}/>:
        <div className="sc-placeholder"><Users size={38}/><h3>Выбери друга</h3><p>Открой переписку или предложи дуэль.</p></div>)}
    </div>}
  </Panel>;
}
