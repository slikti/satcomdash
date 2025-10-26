'use client';
import { useEffect, useState } from 'react';
import axios from 'axios';
import { API } from '@/components/api';

type Node = { name:string; path:string; is_dir:boolean; size?:number; }

export default function Files(){
  const [cwd, setCwd] = useState<string>('');
  const [items, setItems] = useState<Node[]>([]);
  const [folder, setFolder] = useState('');

  async function load(p = cwd){
    const r = await axios.get(`${API}/files/tree`, { params: { path: p } });
    setItems(r.data);
  }
  useEffect(()=>{ load(''); },[]);

  function up(){
    const parts = cwd.split('/').filter(Boolean);
    parts.pop();
    const p = parts.join('/');
    setCwd(p);
    load(p);
  }

  async function mkdir(){
    if (!folder) return;
    await axios.post(`${API}/files/mkdir`, null, { params: { path: (cwd?cwd+'/':'')+folder }});
    setFolder(''); load();
  }

  async function upload(e: React.ChangeEvent<HTMLInputElement>){
    const file = e.target.files?.[0]; if(!file) return;
    const fd = new FormData(); fd.append('file', file);
    await axios.post(`${API}/files/upload`, fd, {
      params: { path: cwd }, headers: { 'Content-Type':'multipart/form-data' }
    });
    load();
  }

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">Общая файловая система</h2>
      <div className="flex flex-wrap gap-2 items-center">
        <button onClick={up} disabled={!cwd}>Вверх</button>
        <div className="text-zinc-400 break-all">/{cwd}</div>
        <input className="p-2 rounded" placeholder="Новая папка" value={folder} onChange={e=>setFolder(e.target.value)} />
        <button onClick={mkdir}>Создать</button>
        <input type="file" onChange={upload} />
      </div>
      <div className="grid md:grid-cols-2 gap-2">
        {items.map(x=>(
          <div key={x.path} className="bg-zinc-900 p-3 rounded flex justify-between">
            <div>
              <div className="font-semibold">{x.is_dir ? '📁' : '📄'} {x.name}</div>
              {!x.is_dir && <div className="text-zinc-500 text-sm">{x.size} bytes</div>}
            </div>
            <div className="flex gap-2">
              {x.is_dir ? (
                <button onClick={()=>{ setCwd(x.path); load(x.path); }}>Открыть</button>
              ) : (
                <a className="bg-zinc-700 px-3 py-2 rounded" href={`${API}/files/download?path=${encodeURIComponent(x.path)}`}>Скачать</a>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
