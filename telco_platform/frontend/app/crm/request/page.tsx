'use client';
import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { API } from '@/components/api';

type Tariffs = { internet:{name:string}[]; packages:{name:string}[] };

const kinds = ['Подключение','Ремонт'] as const;
const services = ['Интернет','ТВ'] as const;

export default function RequestForm(){
  const [mounted, setMounted] = useState(false);        // <— важно для гидрации
  const [tariffs, setTariffs] = useState<Tariffs>({internet:[], packages:[]});
  const [masters, setMasters] = useState<string[]>([]);
  const [taken, setTaken] = useState<string[]>([]);
  const [slots, setSlots]   = useState<string[]>([]);   // <— слоты считаем после маунта

  const [kind, setKind] = useState<typeof kinds[number]>('Подключение');
  const [service, setService] = useState<typeof services[number]>('Интернет');
  const [tariff, setTariff] = useState<string>('');
  const [phone, setPhone] = useState<string>('');
  const [contractNo, setContractNo] = useState<string>('');
  const [address, setAddress] = useState<string>('');
  const [desc, setDesc] = useState<string>('');
  const [master, setMaster] = useState<string>('');
  const [slot, setSlot] = useState<string>('');

  useEffect(()=>{
    setMounted(true); // чтобы SSR не рендерил динамические даты
    axios.get(`${API}/crm/tariffs`).then(r=>setTariffs(r.data));
    axios.get(`${API}/crm/masters`).then(r=>setMasters(r.data.masters||[]));
  },[]);

  // формируем слоты только на клиенте, после маунта
  useEffect(()=>{
    if (!mounted) return;
    const out: string[] = [];
    const now = new Date();
    for (let d=0; d<3; d++){
      for (let h=9; h<=18; h++){
        const x = new Date(now.getFullYear(), now.getMonth(), now.getDate()+d, h, 0, 0);
        // локальное ISO без секунд/зон для value в <option>
        const isoLocal = new Date(x.getTime() - x.getTimezoneOffset()*60000)
          .toISOString().slice(0,16);
        out.push(isoLocal);
      }
    }
    setSlots(out);
  },[mounted]);

  useEffect(()=>{
    if (!master){ setTaken([]); return; }
    axios.get(`${API}/crm/masters/slots`, { params:{ master } })
      .then(r=>setTaken(r.data.taken||[]));
  },[master]);

  const tariffList = useMemo(()=>{
    return service==='Интернет' ? tariffs.internet : tariffs.packages;
  },[service, tariffs]);

  const isTaken = (localIso: string)=>{
    // приводим localIso к «настоящему» ISO для сравнения с сервером
    const d = new Date(localIso);
    const serverIso = new Date(d.getTime()).toISOString();
    return taken.includes(serverIso);
  };

  async function submit(){
    const payload = {
      kind, service, tariff: tariff || null,
      phone, contract_no: contractNo || null, description: desc || null,
      address: address || null,
      master: master || null,
      // превращаем локальный iso в реальный ISO с зоной клиента
      slot: slot ? new Date(slot).toISOString() : null
    };
    await axios.post(`${API}/crm/applications`, payload);
    alert('Заявка создана');
    setPhone(''); setContractNo(''); setAddress(''); setDesc(''); setTariff(''); setMaster(''); setSlot('');
  }

  if (!mounted){
    // пока не смонтировались — рендерим скелет без дат (исключает расхождение SSR/CSR)
    return <div className="space-y-6"><h2 className="text-2xl font-bold">Новая заявка</h2>
      <div className="text-zinc-400">Загрузка формы…</div></div>;
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Новая заявка</h2>

      <div className="grid md:grid-cols-2 gap-4">
        <div className="bg-zinc-900 p-4 rounded-xl space-y-3">
          <div>
            <div className="text-sm text-zinc-400">Тип заявки</div>
            <select value={kind} onChange={e=>setKind(e.target.value as any)}>
              {kinds.map(k=> <option key={k} value={k}>{k}</option>)}
            </select>
          </div>

          <div>
            <div className="text-sm text-zinc-400">Услуга</div>
            <select value={service} onChange={e=>setService(e.target.value as any)}>
              {services.map(s=> <option key={s} value={s}>{s}</option>)}
            </select>
          </div>

          <div>
            <div className="text-sm text-zinc-400">Тариф</div>
            <select value={tariff} onChange={e=>setTariff(e.target.value)}>
              <option value="">— не выбрано —</option>
              {tariffList.map((t:any)=> <option key={t.name} value={t.name}>{t.name}</option>)}
            </select>
          </div>

          <div>
            <div className="text-sm text-zinc-400">Номер телефона</div>
            <input value={phone} onChange={e=>setPhone(e.target.value)} placeholder="+7..." />
          </div>

          <div>
            <div className="text-sm text-zinc-400">Номер договора</div>
            <input value={contractNo} onChange={e=>setContractNo(e.target.value)} placeholder="необязательно" />
          </div>

          <div>
            <div className="text-sm text-zinc-400">Адрес</div>
            <input value={address} onChange={e=>setAddress(e.target.value)} placeholder="город, улица, дом, кв" />
          </div>

          <div>
            <div className="text-sm text-zinc-400">Краткое описание</div>
            <textarea value={desc} onChange={e=>setDesc(e.target.value)} rows={3} />
          </div>
        </div>

        <div className="bg-zinc-900 p-4 rounded-xl space-y-3">
          <div>
            <div className="text-sm text-zinc-400">Мастер</div>
            <select value={master} onChange={e=>setMaster(e.target.value)}>
              <option value="">— не выбран —</option>
              {masters.map(m=> <option key={m} value={m}>{m}</option>)}
            </select>
          </div>

          <div>
            <div className="text-sm text-zinc-400">Время (серым = занято)</div>
            <select value={slot} onChange={e=>setSlot(e.target.value)}>
              <option value="">— выбрать слот —</option>
              {slots.map(s=>(
                <option
                  key={s}
                  value={s}
                  disabled={isTaken(s)}
                  style={{ color: isTaken(s) ? '#a1a1aa' : '#fafafa', background:'#18181b' }}>
                  {s.replace('T',' ')}
                </option>
              ))}
            </select>
          </div>

          <div className="pt-2">
            <button onClick={submit}>Сохранить заявку</button>
          </div>

          <div className="text-zinc-500 text-xs">
            Свободные слоты белые, занятые — серые и недоступные.
          </div>
        </div>
      </div>
    </div>
  );
}
