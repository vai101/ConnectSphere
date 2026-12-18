'use client';

import { useEffect, useRef, useState } from 'react';
import { Radio, UsersRound, Video } from 'lucide-react';
import { connectSocket } from '../../lib/socket';

const rtcConfig = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] };

export default function LivePage() {
  const [rooms, setRooms] = useState([]);
  const [roomId, setRoomId] = useState('');
  const [isHost, setIsHost] = useState(false);
  const [error, setError] = useState('');
  const localVideo = useRef(null);
  const remoteVideo = useRef(null);
  const streamRef = useRef(null);
  const socketRef = useRef(null);
  const roomRef = useRef('');
  const peers = useRef(new Map());

  useEffect(() => {
    const socket = connectSocket(); socketRef.current = socket;
    const refresh = () => socket.emit('live:list');
    socket.on('connect', refresh);
    socket.on('live:rooms', setRooms);
    socket.on('live:started', ({ roomId: id }) => { roomRef.current = id; setRoomId(id); setIsHost(true); });
    socket.on('live:host', ({ hostId }) => {
      const pc = new RTCPeerConnection(rtcConfig); peers.current.set(hostId, pc);
      pc.ontrack = (event) => { if (remoteVideo.current) remoteVideo.current.srcObject = event.streams[0]; };
      pc.onicecandidate = ({ candidate }) => candidate && socket.emit('live:signal', { roomId: roomRef.current, targetId: hostId, signal: { candidate } });
    });
    socket.on('live:viewer-joined', async ({ viewerId }) => {
      const stream = streamRef.current; if (!stream) return;
      const pc = new RTCPeerConnection(rtcConfig); peers.current.set(viewerId, pc);
      stream.getTracks().forEach((track) => pc.addTrack(track, stream));
      pc.onicecandidate = ({ candidate }) => candidate && socket.emit('live:signal', { roomId: roomRef.current, targetId: viewerId, signal: { candidate } });
      const offer = await pc.createOffer(); await pc.setLocalDescription(offer);
      socket.emit('live:signal', { roomId: roomRef.current, targetId: viewerId, signal: { description: pc.localDescription } });
    });
    socket.on('live:signal', async ({ senderId, signal }) => {
      let pc = peers.current.get(senderId);
      if (!pc) {
        pc = new RTCPeerConnection(rtcConfig); peers.current.set(senderId, pc);
        pc.ontrack = (event) => { if (remoteVideo.current) remoteVideo.current.srcObject = event.streams[0]; };
        pc.onicecandidate = ({ candidate }) => candidate && socket.emit('live:signal', { roomId: roomRef.current, targetId: senderId, signal: { candidate } });
      }
      try {
        if (signal.description) {
          await pc.setRemoteDescription(signal.description);
          if (signal.description.type === 'offer') {
            const answer = await pc.createAnswer(); await pc.setLocalDescription(answer);
            socket.emit('live:signal', { roomId: roomRef.current, targetId: senderId, signal: { description: pc.localDescription } });
          }
        } else if (signal.candidate) await pc.addIceCandidate(signal.candidate);
      } catch (err) { setError(`Video connection failed: ${err.message}`); }
    });
    socket.on('live:ended', () => { setError('This live stream has ended.'); cleanup(); });
    socket.on('live:error', setError);
    return () => { socket.disconnect(); cleanup(); socketRef.current = null; };
    // socket listeners are bound once; callbacks read the current room via events below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const cleanup = () => {
    for (const pc of peers.current.values()) pc.close(); peers.current.clear();
    if (streamRef.current) streamRef.current.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (localVideo.current) localVideo.current.srcObject = null;
    if (remoteVideo.current) remoteVideo.current.srcObject = null;
    setIsHost(false); setRoomId('');
    roomRef.current = '';
  };
  const startLive = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      streamRef.current = stream; if (localVideo.current) localVideo.current.srcObject = stream;
      setError(''); socketRef.current.emit('live:start');
    } catch { setError('Allow camera and microphone access to start a live video.'); }
  };
  const joinLive = (id) => { roomRef.current = id; setRoomId(id); setError(''); socketRef.current.emit('live:join', { roomId: id }); };
  const endLive = () => {
    if (isHost) socketRef.current.emit('live:end', { roomId });
    else socketRef.current.emit('live:leave', { roomId });
    cleanup();
  };

  return <section className="mx-auto max-w-6xl">
    <header className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm font-bold uppercase tracking-[0.15em] text-coral-600">Happening now</p><h1 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900">Live rooms</h1><p className="mt-2 text-slate-500">Drop in, watch a moment, or start a broadcast of your own.</p></div>{!roomId && <button onClick={startLive} className="inline-flex items-center gap-2 rounded-xl bg-coral-500 px-5 py-3 font-bold text-white shadow-sm transition hover:bg-coral-600"><Video size={19} />Go live</button>}</header>
    {error && <p role="alert" className="mb-5 rounded-xl border border-coral-100 bg-coral-50 p-4 text-sm text-coral-600">{error}</p>}
    {roomId ? <div className="overflow-hidden rounded-3xl bg-slate-950 shadow-float"><div className="relative aspect-video">{isHost ? <video ref={localVideo} autoPlay muted playsInline className="h-full w-full object-contain" /> : <video ref={remoteVideo} autoPlay playsInline className="h-full w-full object-contain" />}<span className="absolute left-5 top-5 inline-flex items-center gap-2 rounded-full bg-coral-500 px-3 py-1.5 text-xs font-extrabold tracking-wide text-white"><span className="h-2 w-2 rounded-full bg-white" />LIVE</span></div><div className="flex items-center justify-between p-5 text-white sm:px-7"><span className="font-semibold">{isHost ? 'You are live' : 'Watching live'}</span><button onClick={endLive} className="rounded-xl bg-white/10 px-4 py-2.5 text-sm font-semibold transition hover:bg-white/20">{isHost ? 'End broadcast' : 'Leave room'}</button></div></div> : <>{rooms.length ? <div className="mb-5 flex items-center gap-2 text-sm font-semibold text-slate-500"><Radio size={17} className="text-coral-500" />{rooms.length} {rooms.length === 1 ? 'room' : 'rooms'} live now</div> : null}<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{rooms.length ? rooms.map((room) => <article key={room.roomId} className="surface-card overflow-hidden p-5 transition hover:-translate-y-0.5 hover:shadow-card"><div className="flex items-center justify-between"><span className="inline-flex items-center gap-2 rounded-full bg-coral-50 px-3 py-1 text-xs font-bold text-coral-600"><span className="h-2 w-2 rounded-full bg-coral-500" />LIVE</span><UsersRound size={18} className="text-slate-300" /></div><h2 className="mt-5 text-xl font-bold text-slate-800">{room.hostName}</h2><p className="mt-1 text-sm text-slate-500">is sharing a live moment</p><button onClick={() => joinLive(room.roomId)} className="btn-primary mt-5 w-full !py-2.5">Join room</button></article>) : <div className="surface-card col-span-full grid min-h-64 place-items-center p-8 text-center"><div><span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-coral-50 text-coral-500"><Radio /></span><h2 className="mt-4 font-bold text-slate-800">It&apos;s quiet in here</h2><p className="mt-1 text-sm text-slate-500">There are no live rooms right now. Start one and invite your people.</p><button onClick={startLive} className="btn-primary mt-5 !bg-coral-500 hover:!bg-coral-600"><Video size={17} />Start a live room</button></div></div>}</div></>}
  </section>;
}
