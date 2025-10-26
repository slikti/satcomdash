'use client';
import { useEffect, useState } from 'react';
import axios from 'axios';
import { API } from '@/components/api';

export default function Analytics(){
  const [kpi,setKpi]=useState<any[]>([]);
  const [type,setType]=useState('visit_dashboard');
  async function send(){ await axios.post(`${API}/analytics/event`, {event_type:type}); load(); }
  async function load(){ const r=await axios.get(`${API}/analytics/kpi`); setKpi(r.data); }
  useEffect(()=>{ load(); },[]);
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">Analytics</h2>
      <div className="flex gap-2">
        <input className="p-2 rounded" value={type} onChange={e=>setType(e.target.value)} />
        <button className="bg-blue-500 text-white px-3 rounded" onClick={send}>Событие</button>
      </div>
      <div className="space-y-2">
        {kpi.map((x,i)=>(<div key={i} className="bg-zinc-900 p-3 rounded">{x.event_type}: <b>{x.cnt}</b></div>))}
      </div>
    </div>
  );
}
