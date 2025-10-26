'use client';
import { useEffect, useState } from 'react';
import axios from 'axios';
import { API } from '@/components/api';

type Task = { id:number; title:string; description?:string; assignee?:string; status:'todo'|'doing'|'done'; due_date?:string };

const columns = [
  { key:'todo',  title:'To Do' },
  { key:'doing', title:'In Progress' },
  { key:'done',  title:'Done' },
] as const;

export default function Tasks(){
  const [tasks,setTasks]=useState<Task[]>([]);
  const [title,setTitle]=useState('Новая задача');
  const [assignee,setAssignee]=useState('');
  const [description,setDescription]=useState('');

  async function load(){ const r=await axios.get(`${API}/tasks`); setTasks(r.data); }
  useEffect(()=>{ load(); },[]);

  async function add(){
    await axios.post(`${API}/tasks`, {title, description, assignee, status:'todo'});
    setTitle(''); setAssignee(''); setDescription(''); load();
  }

  async function move(id:number, status: Task['status']){
    await axios.patch(`${API}/tasks/${id}/status`, null, { params:{ status } });
    setTasks(t=> t.map(x=> x.id===id ? {...x, status} : x));
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Tasks</h2>

      <div className="bg-zinc-900 p-4 rounded-xl grid md:grid-cols-3 gap-3">
        <input className="p-2 rounded" placeholder="Заголовок" value={title} onChange={e=>setTitle(e.target.value)} />
        <input className="p-2 rounded" placeholder="Исполнитель (логин)" value={assignee} onChange={e=>setAssignee(e.target.value)} />
        <input className="p-2 rounded col-span-2 md:col-span-1" placeholder="Описание" value={description} onChange={e=>setDescription(e.target.value)} />
        <button onClick={add}>Добавить</button>
      </div>

      <div className="grid md:grid-cols-3 gap-4">
        {columns.map(col=>(
          <div key={col.key} className="bg-zinc-900 p-4 rounded-xl min-h-[380px]">
            <div className="font-semibold mb-3">{col.title}</div>
            <div className="space-y-2">
              {tasks.filter(t=>t.status===col.key).map(t=>(
                <div key={t.id} className="bg-black/40 rounded p-3">
                  <div className="font-semibold">{t.title}</div>
                  {t.description && <div className="text-sm text-zinc-400 mt-1">{t.description}</div>}
                  <div className="flex gap-2 mt-2">
                    {col.key!=='todo'  && <button onClick={()=>move(t.id,'todo')}>ToDo</button>}
                    {col.key!=='doing' && <button onClick={()=>move(t.id,'doing')}>Doing</button>}
                    {col.key!=='done'  && <button onClick={()=>move(t.id,'done')}>Done</button>}
                  </div>
                </div>
              ))}
              {tasks.filter(t=>t.status===col.key).length===0 && (
                <div className="text-zinc-500 text-sm">Пусто</div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
