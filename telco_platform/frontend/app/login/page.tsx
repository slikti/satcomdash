'use client';
import { useState } from 'react';
import axios from 'axios';
import { API } from '@/components/api';

export default function Login() {
  const [username, setU] = useState('admin');
  const [password, setP] = useState('admin123');
  const [token, setT] = useState<string>('');

  async function doLogin(){
    const r = await axios.post(`${API}/auth/login`, {username, password});
    setT(r.data.token);
    localStorage.setItem('jwt', r.data.token);
    alert('OK');
  }

  return (
    <div className="max-w-sm">
      <h2 className="text-2xl font-bold mb-4">Login</h2>
      <div className="space-y-2">
        <input className="w-full p-2 rounded" placeholder="username" value={username} onChange={e=>setU(e.target.value)} />
        <input className="w-full p-2 rounded" placeholder="password" type="password" value={password} onChange={e=>setP(e.target.value)} />
        <button onClick={doLogin} className="bg-blue-500 text-white px-4 py-2 rounded">Login</button>
      </div>
    </div>
  );
}
