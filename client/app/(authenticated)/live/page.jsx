'use client';

import { useEffect, useRef, useState } from 'react';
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

  return <section className="mx-auto max-w-5xl"><div className="mb-6 flex items-center justify-between"><div><h1 className="text-3xl font-bold">Live</h1><p className="mt-1 text-gray-600">Broadcast video or watch someone live.</p></div>{!roomId && <button onClick={startLive} className="rounded-lg bg-red-600 px-4 py-2 font-semibold text-white">Go live</button>}</div>
    {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-red-700">{error}</p>}
    {roomId ? <div className="overflow-hidden rounded-xl bg-gray-950"><div className="relative aspect-video">{isHost ? <video ref={localVideo} autoPlay muted playsInline className="h-full w-full object-contain" /> : <video ref={remoteVideo} autoPlay playsInline className="h-full w-full object-contain" />}<span className="absolute left-4 top-4 rounded bg-red-600 px-2 py-1 text-xs font-bold text-white">LIVE</span></div><div className="flex justify-between p-4 text-white"><span>{isHost ? 'You are live' : 'Watching live'}</span><button onClick={endLive} className="rounded-lg bg-white/15 px-4 py-2">{isHost ? 'End stream' : 'Leave'}</button></div></div> : <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{rooms.length ? rooms.map((room) => <article key={room.roomId} className="rounded-xl bg-white p-5 shadow-sm"><span className="text-xs font-bold uppercase tracking-wide text-red-600">Live now</span><h2 className="mt-2 text-lg font-semibold">{room.hostName}</h2><button onClick={() => joinLive(room.roomId)} className="mt-4 w-full rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white">Watch</button></article>) : <p className="rounded-xl bg-white p-6 text-gray-500">No one is live right now.</p>}</div>}
  </section>;
}
