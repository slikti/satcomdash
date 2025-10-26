'use client';
import { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { API } from '@/components/api';

type User = { username:string; role:string; display_name?:string };
const dmRoom = (a:string,b:string)=> ['dm', ...[a,b].sort()].join(':');

export default function Chat(){
  const [me,setMe] = useState<string>('admin');
  const [room,setRoom]=useState('general');
  const [log,setLog]=useState<string[]>([]);
  const [users,setUsers]=useState<User[]>([]);
  const inviteRef = useRef<HTMLInputElement>(null);
  const msgRef = useRef<HTMLInputElement>(null);

  const wsRef = useRef<WebSocket|null>(null);
  const mountedRef = useRef(false);
  const currentRoomRef = useRef<string>('');

  useEffect(()=>{ axios.get(`${API}/auth/users`).then(r=>setUsers(r.data||[])); },[]);

  function append(m:string){
    setLog(l=> (l.at(-1) === m ? l : [...l, m])); // простая дедупликация подряд
  }

  function connect(r=room){
    // не переподключаемся, если уже в этой комнате и сокет открыт
    if (currentRoomRef.current === r && wsRef.current && wsRef.current.readyState === WebSocket.OPEN) return;

    try { wsRef.current?.close(); } catch {}
    const url = (API.replace(/^http/,'ws')) + `/ws/chat/${r}`;
    const sock = new WebSocket(url);
    wsRef.current = sock;
    currentRoomRef.current = r;

    sock.onopen = ()=> append(`joined ${r}`);
    sock.onmessage = e => append(String(e.data));
    sock.onclose = ()=> append(`left ${r}`);
    sock.onerror = ()=> append(`error on ${r}`);
    setRoom(r);
  }

  function send(){
    const v = msgRef.current?.value?.trim();
    const ws = wsRef.current;
    if (!v || !ws || ws.readyState !== WebSocket.OPEN) return;
    ws.send(`${me}: ${v}`);
    msgRef.current!.value='';
  }

  function startDM(){
    const other = (inviteRef.current?.value||'').trim();
    if(!other) return;
    connect(dmRoom(me, other));
  }

  useEffect(()=>{
    if (mountedRef.current) return;    // guard от StrictMode/дубля
    mountedRef.current = true;
    connect('general');
    return ()=> { try{ wsRef.current?.close(); }catch{} };
  }, []);

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">Chat</h2>

      <div className="grid md:grid-cols-2 gap-3">
        <div className="bg-zinc-900 p-4 rounded-xl space-y-2">
          <div className="text-sm text-zinc-400">Ваш логин</div>
          <input value={me} onChange={e=>setMe(e.target.value)} />

          <div className="text-sm text-zinc-400">Комната</div>
          <div className="flex gap-2">
            <input value={room} onChange={e=>setRoom(e.target.value)} />
            <button onClick={()=>connect(room)}>Join</button>
          </div>

          <div className="text-sm text-zinc-400">Приват (по логину)</div>
          <div className="flex gap-2">
            <input ref={inviteRef} list="users" placeholder="логин пользователя" />
            <datalist id="users">
              {users.map(u=> <option key={u.username} value={u.username}>{u.display_name||u.username}</option>)}
            </datalist>
            <button onClick={startDM}>Открыть DM</button>
          </div>
        </div>

        <div className="bg-zinc-900 p-4 rounded-xl">
          <div className="text-sm text-zinc-400 mb-2">Сообщения</div>
          <div className="rounded bg-black/40 p-3 h-72 overflow-auto space-y-1">
            {log.map((m,i)=>(<div key={i}>{m}</div>))}
          </div>
          <div className="flex gap-2 mt-2">
            <input ref={msgRef} placeholder="сообщение..." className="grow" />
            <button onClick={send}>Send</button>
          </div>
        </div>
      </div>
    </div>
  );
}
