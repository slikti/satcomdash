'use client';
import { useEffect, useState } from 'react';
import axios from 'axios';
import { API } from '@/components/api';

export default function Page() {
  const [kpi, setKpi] = useState<any[]>([]);
  useEffect(()=>{
    axios.get(`${API}/analytics/kpi`).then(r=>setKpi(r.data)).catch(()=>{});
  },[]);
  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Dashboard</h2>
      <div className="grid md:grid-cols-3 gap-4">
        {kpi.map((x,i)=>(
          <div key={i} className="bg-zinc-900 p-4 rounded-xl">
            <div className="text-zinc-400">{x.event_type}</div>
            <div className="text-3xl font-bold">{x.cnt}</div>
          </div>
        ))}
        {!kpi.length && <div className="text-zinc-400">Нет данных аналитики</div>}
      </div>
    </div>
  )
}
