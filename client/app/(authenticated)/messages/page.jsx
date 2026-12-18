'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, CameraOff, MessageSquare, Mic, MicOff, Phone, Video } from 'lucide-react';
import api, { assetUrl } from '../../lib/api';
import { connectSocket } from '../../lib/socket';

const rtcConfig = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] };

function getMediaError(error, action) {
  if (error?.name === 'NotReadableError' || error?.name === 'TrackStartError') {
    return 'The camera or microphone is already in use by another app or browser. Close the other camera session, or choose another device.';
  }
  if (error?.name === 'NotFoundError' || error?.name === 'DevicesNotFoundError') {
    return 'No camera or microphone was found. Connect a device and try again.';
  }
  if (error?.name === 'NotAllowedError' || error?.name === 'PermissionDeniedError' || error?.name === 'SecurityError') {
    return 'Camera or microphone access was blocked. Allow both for localhost in the browser and Windows privacy settings, then try again.';
  }
  if (error?.name === 'OverconstrainedError') {
    return 'The selected camera or microphone is unavailable. Check the device and try again.';
  }
  return `Could not ${action}${error?.message ? ` (${error.message})` : '. Check your camera and microphone.'}`;
}

export default function MessagesPage() {
  const [people, setPeople] = useState([]);
  const [selected, setSelected] = useState('');
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [incomingCall, setIncomingCall] = useState(null);
  const [activeCall, setActiveCall] = useState(null);
  const [callStatus, setCallStatus] = useState('');
  const [callError, setCallError] = useState('');
  const [muted, setMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(false);
  const socketRef = useRef(null);
  const selectedRef = useRef('');
  const activeCallRef = useRef(null);
  const streamRef = useRef(null);
  const peerRef = useRef(null);
  const remoteStreamRef = useRef(null);
  const pendingCandidates = useRef([]);
  const bottomRef = useRef(null);
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);

  const loadPeople = useCallback(async () => {
    try {
      const [directory, conversations] = await Promise.all([api.get('/users/directory'), api.get('/messages/conversations')]);
      const byId = new Map(directory.data.map((user) => [user._id, user]));
      conversations.data.forEach(({ user }) => byId.set(user._id, user));
      setPeople([...byId.values()]);
    } catch { setError('Could not load conversations.'); }
  }, []);

  const closeCall = useCallback((notifyPeer = false) => {
    const call = activeCallRef.current;
    if (notifyPeer && call) socketRef.current?.emit('call:hangup', { callId: call.callId });
    peerRef.current?.close();
    peerRef.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    remoteStreamRef.current = null;
    pendingCandidates.current = [];
    activeCallRef.current = null;
    setActiveCall(null);
    setCallStatus('');
    setMuted(false);
    setCameraOff(false);
  }, []);

  const makePeer = useCallback((callId) => {
    if (peerRef.current) return peerRef.current;
    const peer = new RTCPeerConnection(rtcConfig);
    peerRef.current = peer;
    streamRef.current?.getTracks().forEach((track) => peer.addTrack(track, streamRef.current));
    peer.ontrack = (event) => {
      remoteStreamRef.current = event.streams[0];
      if (remoteVideoRef.current) remoteVideoRef.current.srcObject = event.streams[0];
    };
    peer.onicecandidate = ({ candidate }) => {
      if (candidate) socketRef.current?.emit('call:signal', { callId, signal: { candidate } });
    };
    peer.onconnectionstatechange = () => {
      if (peer.connectionState === 'connected') setCallStatus('connected');
      if (['failed', 'disconnected'].includes(peer.connectionState)) setCallError('Video connection was interrupted.');
    };
    return peer;
  }, []);

  useEffect(() => { loadPeople(); }, [loadPeople]);
  useEffect(() => {
    const initialUser = new URLSearchParams(window.location.search).get('user') || '';
    selectedRef.current = initialUser;
    setSelected(initialUser);
  }, []);
  useEffect(() => {
    const socket = connectSocket();
    socketRef.current = socket;
    socket.on('chat:message', async (message) => {
      const activeUser = selectedRef.current;
      const otherId = message.sender?._id === activeUser ? message.sender?._id : message.recipient?._id;
      if (otherId === activeUser) {
        setMessages((items) => items.some((item) => item._id === message._id) ? items : [...items, message]);
        await api.patch(`/messages/${activeUser}/read`).catch(() => {});
        window.dispatchEvent(new Event('messages:read'));
      }
      loadPeople();
    });
    socket.on('call:incoming', (call) => setIncomingCall(call));
    socket.on('call:ringing', () => setCallStatus('ringing'));
    socket.on('call:accepted', async ({ callId }) => {
      try {
        const peer = makePeer(callId);
        const offer = await peer.createOffer();
        await peer.setLocalDescription(offer);
        socket.emit('call:signal', { callId, signal: { description: peer.localDescription } });
        setCallStatus('connecting');
      } catch { setCallError('Could not start the video call.'); }
    });
    socket.on('call:connected', () => setCallStatus('connecting'));
    socket.on('call:signal', async ({ callId, signal }) => {
      if (activeCallRef.current?.callId !== callId) return;
      try {
        const peer = makePeer(callId);
        if (signal.description) {
          await peer.setRemoteDescription(signal.description);
          if (signal.description.type === 'offer') {
            const answer = await peer.createAnswer();
            await peer.setLocalDescription(answer);
            socket.emit('call:signal', { callId, signal: { description: peer.localDescription } });
          }
          for (const candidate of pendingCandidates.current.splice(0)) await peer.addIceCandidate(candidate);
        } else if (signal.candidate) {
          if (peer.remoteDescription) await peer.addIceCandidate(signal.candidate);
          else pendingCandidates.current.push(signal.candidate);
        }
      } catch { setCallError('Could not establish the video connection.'); }
    });
    socket.on('call:declined', () => { setCallError('The call was declined.'); closeCall(); });
    socket.on('call:ended', () => { closeCall(); setCallError('The call ended.'); setIncomingCall(null); });
    socket.on('call:error', ({ callId, message }) => {
      if (!callId || activeCallRef.current?.callId === callId) closeCall();
      setCallError(message || 'The call could not be completed.');
    });
    return () => { socket.disconnect(); socketRef.current = null; closeCall(); };
  }, [closeCall, loadPeople, makePeer]);

  useEffect(() => {
    selectedRef.current = selected;
    if (!selected) { setMessages([]); return; }
    api.get(`/messages/${selected}`).then(({ data }) => {
      setMessages(data.messages);
      window.dispatchEvent(new Event('messages:read'));
    }).catch(() => setError('Could not load this conversation.'));
  }, [selected]);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);
  useEffect(() => {
    if (localVideoRef.current && streamRef.current) localVideoRef.current.srcObject = streamRef.current;
    if (remoteVideoRef.current && remoteStreamRef.current) remoteVideoRef.current.srcObject = remoteStreamRef.current;
  }, [activeCall, callStatus]);

  const choosePerson = (id) => { selectedRef.current = id; setSelected(id); setCallError(''); };
  const sendMessage = (event) => {
    event.preventDefault();
    if (!text.trim() || !selected) return;
    socketRef.current?.emit('chat:send', { recipientId: selected, text: text.trim() }, (result) => {
      if (result?.error) setError(result.error);
      else { setText(''); setError(''); }
    });
  };

  const startCall = async () => {
    if (!selected) return;
    setCallError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      const call = { callId: crypto.randomUUID(), peerId: selected, peerName: current?.username || 'Friend', role: 'caller' };
      streamRef.current = stream;
      activeCallRef.current = call;
      setActiveCall(call);
      setCallStatus('calling');
      socketRef.current.emit('call:invite', { callId: call.callId, recipientId: selected });
    } catch (err) { setCallError(getMediaError(err, 'start the video call')); }
  };

  const acceptCall = async () => {
    if (!incomingCall) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      const call = { callId: incomingCall.callId, peerId: incomingCall.callerId, peerName: incomingCall.callerName, role: 'callee' };
      streamRef.current = stream;
      activeCallRef.current = call;
      setActiveCall(call);
      setIncomingCall(null);
      setCallStatus('connecting');
      socketRef.current.emit('call:accept', { callId: call.callId });
    } catch (err) { setCallError(getMediaError(err, 'answer the call')); }
  };

  const declineCall = () => {
    if (incomingCall) socketRef.current?.emit('call:decline', { callId: incomingCall.callId });
    setIncomingCall(null);
  };
  const endCall = () => { closeCall(true); setCallError(''); };
  const toggleTrack = (kind) => {
    const tracks = kind === 'audio' ? streamRef.current?.getAudioTracks() : streamRef.current?.getVideoTracks();
    const enabled = !(tracks?.[0]?.enabled ?? true);
    tracks?.forEach((track) => { track.enabled = enabled; });
    if (kind === 'audio') setMuted(!enabled); else setCameraOff(!enabled);
  };

  const current = people.find((person) => person._id === selected);
  return <>
    <header className="mb-7"><p className="text-sm font-bold uppercase tracking-[0.15em] text-brand-600">Stay in touch</p><h1 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900">Your conversations</h1><p className="mt-2 text-slate-500">A little note can make someone&apos;s day.</p></header>
    <section className="surface-card mx-auto grid max-w-6xl overflow-hidden md:grid-cols-[280px_minmax(0,1fr)] md:min-h-[650px]">
      <aside className="border-b border-slate-100 bg-white p-3 md:border-b-0 md:border-r"><div className="px-3 pb-3 pt-2"><p className="text-xs font-bold uppercase tracking-[0.15em] text-slate-400">Your people</p></div><div className="flex gap-2 overflow-x-auto md:block md:space-y-1">{people.map((person) => <button key={person._id} onClick={() => choosePerson(person._id)} className={`flex min-w-40 items-center gap-3 rounded-xl p-3 text-left transition md:w-full ${selected === person._id ? 'bg-brand-50 text-brand-800' : 'hover:bg-slate-50'}`}>{person.avatarUrl ? <img src={assetUrl(person.avatarUrl)} alt="" className="h-10 w-10 rounded-xl object-cover" /> : <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-brand-100 to-aqua-100 font-bold text-brand-700">{person.username[0].toUpperCase()}</span>}<span className="min-w-0"><span className="block truncate text-sm font-bold">{person.username}</span><span className="block text-xs text-slate-400">Open conversation</span></span></button>)}</div></aside>
      <div className="flex min-h-[60vh] min-w-0 flex-col bg-gradient-to-b from-white to-slate-50/70">{current ? <><header className="flex items-center justify-between border-b border-slate-100 bg-white/80 px-5 py-4 sm:px-7"><div className="flex items-center gap-3">{current.avatarUrl ? <img src={assetUrl(current.avatarUrl)} alt="" className="h-11 w-11 rounded-xl object-cover" /> : <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-100 font-bold text-brand-700">{current.username[0].toUpperCase()}</span>}<div><p className="font-bold text-slate-800">{current.username}</p><p className="text-xs text-slate-400">Direct conversation</p></div></div><button type="button" onClick={startCall} title={`Video call ${current.username}`} aria-label={`Video call ${current.username}`} className="inline-flex items-center gap-2 rounded-xl bg-aqua-50 px-3.5 py-2.5 text-sm font-bold text-aqua-600 transition hover:bg-aqua-100"><Video size={19} /><span className="hidden sm:inline">Video call</span></button></header><div className="flex-1 space-y-3 overflow-y-auto px-4 py-6 sm:px-7">{messages.map((message) => { const outgoing = message.sender?._id !== selected; return <div key={message._id} className={`flex ${outgoing ? 'justify-end' : 'justify-start'}`}><p className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-6 shadow-sm ${outgoing ? 'rounded-br-md bg-brand-600 text-white' : 'rounded-bl-md border border-slate-100 bg-white text-slate-700'}`}>{message.text}</p></div>; })}<div ref={bottomRef} /></div><form onSubmit={sendMessage} className="flex gap-2 border-t border-slate-100 bg-white p-4 sm:px-7"><input value={text} onChange={(e) => setText(e.target.value)} maxLength={4000} placeholder={`Message ${current.username}...`} className="field !rounded-xl !bg-slate-50 !py-3" /><button disabled={!text.trim()} className="btn-primary !px-5 !py-3">Send</button></form></> : <div className="grid flex-1 place-items-center p-8 text-center"><div className="max-w-xs"><span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-brand-50 text-brand-600"><MessageSquare size={26} /></span><h2 className="mt-5 text-lg font-bold text-slate-800">Pick up a conversation</h2><p className="mt-2 text-sm leading-6 text-slate-500">Choose someone from your people list to send a message or start a video call.</p></div></div>}{error && <p role="alert" className="mx-4 mb-3 rounded-xl bg-coral-50 px-4 py-3 text-sm text-coral-600 sm:mx-7">{error}</p>}</div>
    </section>

    {callError && <div role="status" className="fixed bottom-5 right-5 z-40 max-w-sm rounded-xl border border-coral-100 bg-white p-4 text-sm text-coral-600 shadow-float">{callError}<button onClick={() => setCallError('')} className="ml-3 font-bold">×</button></div>}
    {incomingCall && !activeCall && <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/50 p-4 backdrop-blur-sm"><div className="w-full max-w-sm rounded-[1.75rem] bg-white p-7 text-center shadow-float"><div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-aqua-50 text-aqua-600"><Video /></div><h2 className="text-xl font-extrabold text-slate-900">Incoming video call</h2><p className="mt-2 text-slate-500">{incomingCall.callerName} is calling you.</p><div className="mt-6 flex justify-center gap-3"><button onClick={declineCall} className="btn-secondary !rounded-xl">Decline</button><button onClick={acceptCall} className="rounded-xl bg-aqua-500 px-5 py-2.5 font-bold text-white transition hover:bg-aqua-600">Answer</button></div></div></div>}
    {activeCall && <div className="fixed inset-0 z-50 grid place-items-center bg-gray-950 p-3 sm:p-6"><div className="w-full max-w-5xl"><div className="mb-3 flex items-center justify-between text-white"><div><h2 className="font-semibold">{activeCall.peerName}</h2><p className="text-sm text-gray-300">{callStatus === 'connected' ? 'Connected' : callStatus === 'ringing' || callStatus === 'calling' ? 'Calling…' : 'Connecting…'}</p></div><button onClick={endCall} aria-label="End call" className="rounded-full bg-red-600 p-3 text-white"><Phone size={20} /></button></div><div className="relative aspect-video overflow-hidden rounded-2xl bg-black"><video ref={remoteVideoRef} autoPlay playsInline className="h-full w-full object-contain" />{!remoteStreamRef.current && <div className="absolute inset-0 grid place-items-center text-white">Waiting for {activeCall.peerName} to join…</div>}<video ref={localVideoRef} autoPlay muted playsInline className="absolute bottom-4 right-4 aspect-video w-1/4 rounded-xl bg-gray-800 object-cover" /></div><div className="mt-4 flex justify-center gap-4"><button onClick={() => toggleTrack('audio')} aria-label={muted ? 'Unmute microphone' : 'Mute microphone'} className="rounded-full bg-white/15 p-3 text-white">{muted ? <MicOff /> : <Mic />}</button><button onClick={() => toggleTrack('video')} aria-label={cameraOff ? 'Turn camera on' : 'Turn camera off'} className="rounded-full bg-white/15 p-3 text-white">{cameraOff ? <CameraOff /> : <Camera />}</button><button onClick={endCall} aria-label="End call" className="rounded-full bg-red-600 p-3 text-white"><Phone /></button></div></div></div>}
  </>;
}
