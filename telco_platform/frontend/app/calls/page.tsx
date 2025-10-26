'use client';
import { useEffect, useRef, useState } from 'react';
import { API } from '@/components/api';

const dmRoom = (a:string,b:string)=> ['dm', ...[a,b].sort()].join(':');

export default function Calls(){
  const [me,setMe] = useState('admin');
  const [other,setOther] = useState('');
  const [room,setRoom]=useState('meeting-1');
  const [ws,setWs]=useState<WebSocket|null>(null);
  const [id,setId]=useState<string>(()=>Math.random().toString(36).slice(2));
  const peers = useRef<{ [id:string]: RTCPeerConnection }>({});
  const localVideo = useRef<HTMLVideoElement>(null);
  const remoteBox = useRef<HTMLDivElement>(null);
  const streamRef = useRef<MediaStream|null>(null);

  function addRemote(peerId:string, stream: MediaStream){
    let el = remoteBox.current?.querySelector(`video[data-peer="${peerId}"]`) as HTMLVideoElement|null;
    if (!el){
      el = document.createElement('video');
      el.autoplay = true; el.playsInline = true; el.muted = false;
      el.dataset.peer = peerId;
      remoteBox.current?.appendChild(el);
    }
    el.srcObject = stream;
  }
  function removeRemote(peerId:string){
    const el = remoteBox.current?.querySelector(`video[data-peer="${peerId}"]`);
    if (el) el.remove();
  }

  async function initMedia(){
    if (streamRef.current) return;
    const s = await navigator.mediaDevices.getUserMedia({audio:true, video:true});
    streamRef.current = s;
    if (localVideo.current) localVideo.current.srcObject = s;
  }

  function send(payload:any){
    if (ws && ws.readyState === WebSocket.OPEN){
      ws.send(JSON.stringify(payload));
    }
  }

  function createPeer(peerId:string){
    const pc = new RTCPeerConnection();
    peers.current[peerId] = pc;
    streamRef.current?.getTracks().forEach(t=>pc.addTrack(t, streamRef.current!));
    pc.ontrack = (e)=> addRemote(peerId, e.streams[0]);
    pc.onicecandidate = (e)=> { if (e.candidate) send({type:'ice', from:id, to:peerId, candidate:e.candidate}); };
    pc.onconnectionstatechange = ()=>{
      if (['disconnected','failed','closed'].includes(pc.connectionState)){
        pc.close(); delete peers.current[peerId]; removeRemote(peerId);
      }
    };
    return pc;
  }

  async function handleSignal(msg:any){
    if (msg.to && msg.to !== id) return;
    if (msg.from === id) return;
    let pc = peers.current[msg.from] || createPeer(msg.from);
    if (msg.type === 'join'){
      const offer = await pc.createOffer(); await pc.setLocalDescription(offer);
      send({type:'sdp', sdp: pc.localDescription, from:id, to:msg.from});
    } else if (msg.type === 'sdp'){
      await pc.setRemoteDescription(new RTCSessionDescription(msg.sdp));
      if (msg.sdp.type === 'offer'){
        const ans = await pc.createAnswer(); await pc.setLocalDescription(ans);
        send({type:'sdp', sdp: pc.localDescription, from:id, to:msg.from});
      }
    } else if (msg.type === 'ice'){
      await pc.addIceCandidate(msg.candidate);
    }
  }

  async function connect(r=room){
    await initMedia();
    try { ws?.close(); } catch {}
    const url = (API.replace(/^http/, 'ws')) + `/ws/call/${r}`;
    const sock = new WebSocket(url);
    setWs(sock);
    sock.onmessage = (e)=> { try { handleSignal(JSON.parse(e.data)); } catch {} };
    sock.onopen = ()=> { send({type:'join', room:r, from:id}); };
    sock.onerror = ()=> {};
    sock.onclose = ()=> {};
    setRoom(r);
  }

  function startDM(){
    const otherId = other.trim(); if(!otherId) return;
    connect(dmRoom(me, otherId));
  }

  useEffect(()=>{ return ()=> { try{ ws?.close(); }catch{} } },[room]);

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">Calls (WebRTC)</h2>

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
            <input value={other} onChange={e=>setOther(e.target.value)} placeholder="логин второго участника" />
            <button onClick={startDM}>Открыть DM-комнату</button>
          </div>
        </div>

        <div className="bg-zinc-900 p-4 rounded-xl">
          <div className="text-sm text-zinc-400 mb-2">Видео</div>
          <div className="grid md:grid-cols-2 gap-3">
            <div>
              <div className="text-zinc-400 mb-1">Локально</div>
              <video ref={localVideo} autoPlay playsInline muted className="w-full rounded bg-black" />
            </div>
            <div>
              <div className="text-zinc-400 mb-1">Удалённые</div>
              <div ref={remoteBox} className="grid grid-cols-2 gap-2"></div>
            </div>
          </div>
        </div>
      </div>

      <p className="text-zinc-500 text-sm">Примечание: для больших созвонов понадобятся SFU/MCU.</p>
    </div>
  );
}
