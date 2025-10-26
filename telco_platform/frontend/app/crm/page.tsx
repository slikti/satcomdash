'use client';
import { useEffect, useState } from 'react';
import axios from 'axios';
import { API } from '@/components/api';

export default function CRM(){
  const [contacts,setContacts]=useState<any[]>([]);
  const [name,setName]=useState('Новый клиент');
  useEffect(()=>{ refresh(); },[]);
  function refresh(){ axios.get(`${API}/crm/contacts`).then(r=>setContacts(r.data)); }
  async function add(){
    await axios.post(`${API}/crm/contacts`, {name});
    setName(''); refresh();
  }
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">CRM</h2>
      <div className="flex gap-2">
        <input className="p-2 rounded" placeholder="Имя" value={name} onChange={e=>setName(e.target.value)} />
        <button onClick={add} className="bg-green-500 text-white px-4 rounded">Добавить</button>
      </div>
      <div className="flex gap-2">
        <a href="/crm/request" className="bg-blue-500 text-white px-4 rounded">Новая заявка</a>
      </div>
      <div className="grid md:grid-cols-2 gap-3">
        {contacts.map(c=>(
          <div key={c.id} className="bg-zinc-900 p-4 rounded-xl">
            <div className="font-semibold">{c.name}</div>
            <div className="text-zinc-400">{c.email || '—'} · {c.phone || '—'}</div>
          </div>
        ))}
        {!contacts.length && <div className="text-zinc-400">Нет контактов</div>}
      </div>
    </div>
  );
}
