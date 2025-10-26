'use client';
import { useEffect, useState } from 'react';
import axios from 'axios';
import { API } from '@/components/api';

type Provider = { key:string; title:string; imap_host:string; imap_port:number; smtp_host:string; smtp_port:number; ssl:boolean; note?:string };
type Account = { id:number; provider:string; username:string; label?:string; created_at:string };
type Msg = { uid:number; subject:string; from_addr:string; to_addr:string; date:string; snippet:string };

function showError(e:any){
  const status = e?.response?.status;
  const data = e?.response?.data;
  const msg = data?.error || data?.detail || e?.message || 'Ошибка';
  alert(`Ошибка ${status||''}:\n${msg}`);
}

export default function MailPage(){
  const [providers, setProviders] = useState<Provider[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [selProv, setSelProv] = useState<string>('gmail');
  const [form, setForm] = useState<any>({
    username:'', password:'', imap_host:'', imap_port:993, smtp_host:'', smtp_port:465, ssl:true, label:''
  });

  const [current, setCurrent] = useState<Account|null>(null);
  const [list, setList] = useState<Msg[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(()=>{
    axios.get(`${API}/mail/providers`).then(r=>setProviders(r.data)).catch(showError);
    refreshAccounts();
  },[]);

  function refreshAccounts(){
    axios.get(`${API}/mail/accounts`).then(r=>setAccounts(r.data)).catch(showError);
  }

  function fillByProvider(key:string){
    const p = providers.find(x=>x.key===key);
    setSelProv(key);
    if (p){
      setForm((f:any)=>({
        ...f,
        imap_host:p.imap_host, imap_port:p.imap_port,
        smtp_host:p.smtp_host, smtp_port:p.smtp_port,
        ssl:p.ssl
      }));
    }
  }

  async function addAccount(e:any){
    e.preventDefault();
    try{
      const payload:any = {
        provider: selProv,
        username: form.username, password: form.password,
        label: form.label || form.username
      };
      if (selProv==='custom'){
        payload.imap_host=form.imap_host; payload.imap_port=Number(form.imap_port);
        payload.smtp_host=form.smtp_host; payload.smtp_port=Number(form.smtp_port);
        payload.ssl=!!form.ssl;
      }
      // КЛЮЧЕВОЕ: сохраняем без онлайн-проверки, чтобы не ловить 400
      await axios.post(`${API}/mail/accounts`, payload, { params:{ test_login:false } });
      setForm({ username:'', password:'', imap_host:'', imap_port:993, smtp_host:'', smtp_port:465, ssl:true, label:'' });
      refreshAccounts();
      alert('Аккаунт сохранён ✅');
    }catch(e){ showError(e); }
  }

  async function removeAccount(id:number){
    try{
      await axios.delete(`${API}/mail/accounts/${id}`);
      if (current?.id===id){ setCurrent(null); setList([]); }
      refreshAccounts();
    }catch(e){ showError(e); }
  }

  async function openInbox(acc:Account){
    setCurrent(acc); setLoading(true);
    try{
      await axios.post(`${API}/mail/accounts/${acc.id}/sync`);
      const r = await axios.get(`${API}/mail/accounts/${acc.id}/messages`);
      setList(r.data);
    }catch(e){ showError(e); }
    finally { setLoading(false); }
  }

  async function read(accId:number, uid:number){
    try{
      const r = await axios.get(`${API}/mail/accounts/${accId}/messages/${uid}`);
      alert(
        `От: ${r.data.from}\nКому: ${r.data.to}\nТема: ${r.data.subject}\n\n${(r.data.body || '').slice(0,4000)}`
      );
    }catch(e){ showError(e); }
  }

  async function reply(acc:Account, to:string, subject:string){
    const text = prompt(`Ответ для ${to}\nТема: Re: ${subject}\n\nТекст письма:`) || '';
    if (!text.trim()) return;
    try{
      await axios.post(`${API}/mail/accounts/${acc.id}/send`, { to, subject:`Re: ${subject}`, text });
      alert('Отправлено ✅');
    }catch(e){ showError(e); }
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Mail</h2>

      <div className="grid md:grid-cols-3 gap-4">
        {/* Добавление аккаунта */}
        <form onSubmit={addAccount} className="card space-y-3">
          <div className="text-sm muted">Добавить почтовый аккаунт</div>

          <div>
            <div className="text-xs muted mb-1">Провайдер</div>
            <select className="select" value={selProv} onChange={e=>fillByProvider(e.target.value)}>
              {providers.map(p=> <option key={p.key} value={p.key}>{p.title}</option>)}
              <option value="custom">Кастомный IMAP/SMTP</option>
            </select>
            {providers.find(p=>p.key===selProv)?.note && (
              <div className="text-xs muted mt-1">ℹ {providers.find(p=>p.key===selProv)?.note}</div>
            )}
          </div>

          {selProv==='custom' && (
            <div className="grid grid-cols-2 gap-2">
              <input className="input" placeholder="IMAP host" value={form.imap_host} onChange={e=>setForm({...form, imap_host:e.target.value})}/>
              <input className="input" placeholder="IMAP port" value={form.imap_port} onChange={e=>setForm({...form, imap_port:e.target.value})}/>
              <input className="input" placeholder="SMTP host" value={form.smtp_host} onChange={e=>setForm({...form, smtp_host:e.target.value})}/>
              <input className="input" placeholder="SMTP port" value={form.smtp_port} onChange={e=>setForm({...form, smtp_port:e.target.value})}/>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={!!form.ssl} onChange={e=>setForm({...form, ssl:e.target.checked})}/>
                SSL/TLS
              </label>
            </div>
          )}

          <input className="input" placeholder="Логин (email)" value={form.username} onChange={e=>setForm({...form, username:e.target.value})}/>
          <input className="input" placeholder="Пароль / App Password" type="password" value={form.password} onChange={e=>setForm({...form, password:e.target.value})}/>
          <input className="input" placeholder="Метка (для списка)" value={form.label} onChange={e=>setForm({...form, label:e.target.value})}/>

          <button className="btn btn-primary" type="submit">Сохранить аккаунт</button>
          <div className="text-xs muted">
            Сохраняем без онлайн-проверки (можно сразу без App Password). Синхронизацию сделаешь позже кнопкой «Открыть INBOX».
          </div>
        </form>

        {/* Список аккаунтов */}
        <div className="card space-y-2 md:col-span-2">
          <div className="text-sm muted">Аккаунты</div>
          <div className="grid md:grid-cols-2 gap-2">
            {accounts.map(a=>(
              <div key={a.id} className="glass p-3 rounded-xl flex items-center justify-between">
                <div>
                  <div className="font-semibold">{a.label || a.username}</div>
                  <div className="text-xs muted">{a.provider} • {a.username}</div>
                </div>
                <div className="flex gap-2">
                  <button onClick={()=>openInbox(a)}>Открыть INBOX</button>
                  <button onClick={()=>removeAccount(a.id)}>Удалить</button>
                </div>
              </div>
            ))}
            {accounts.length===0 && <div className="text-sm muted">Пока нет аккаунтов</div>}
          </div>
        </div>
      </div>

      {/* Inbox */}
      {current && (
        <div className="card">
          <div className="flex items-center justify-between">
            <div className="font-semibold">INBOX — {current.label || current.username}</div>
            <div className="flex gap-2">
              <button onClick={()=>openInbox(current!)}>Обновить</button>
              <button onClick={()=>{
                const to = prompt("Кому (email):") || "";
                const sub = prompt("Тема:") || "";
                const text = prompt("Текст:") || "";
                if (to.trim() && (sub.trim() || text.trim())) {
                  axios.post(`${API}/mail/accounts/${current!.id}/send`, {to, subject:sub, text})
                    .then(()=>alert('Отправлено ✅'))
                    .catch(showError);
                }
              }}>Новое письмо</button>
            </div>
          </div>

          <div className="mt-3 grid gap-2">
            {loading && <div className="muted">Загрузка…</div>}
            {list.map(m=>(
              <div key={m.uid} className="glass p-3 rounded-xl">
                <div className="flex items-center justify-between">
                  <div className="font-semibold truncate">{m.subject || '(без темы)'}</div>
                  <div className="text-xs muted ml-3">{m.date}</div>
                </div>
                <div className="text-xs muted truncate">От: {m.from_addr} → {m.to_addr}</div>
                <div className="text-sm mt-1">{m.snippet}</div>
                <div className="flex gap-2 mt-2">
                  <button onClick={()=>read(current!.id, m.uid)}>Открыть</button>
                  <button onClick={()=>reply(current!, m.from_addr, m.subject)}>Ответить</button>
                </div>
              </div>
            ))}
            {!loading && list.length===0 && <div className="muted text-sm">Писем не найдено</div>}
          </div>
        </div>
      )}
    </div>
  );
}
