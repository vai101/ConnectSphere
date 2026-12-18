'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, CameraOff, Mic, MicOff, Phone, Video } from 'lucide-react';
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
    <section className="mx-auto grid max-w-5xl overflow-hidden rounded-xl bg-white shadow-sm md:grid-cols-[280px_1fr] md:min-h-[70vh]">
      <aside className="border-b p-4 md:border-b-0 md:border-r"><h1 className="mb-4 text-2xl font-bold">Messages</h1><div className="flex gap-2 overflow-x-auto md:block md:space-y-2">{people.map((person) => <button key={person._id} onClick={() => choosePerson(person._id)} className={`flex min-w-36 items-center gap-3 rounded-lg p-3 text-left md:w-full ${selected === person._id ? 'bg-blue-50 text-blue-800' : 'hover:bg-gray-50'}`}>{person.avatarUrl ? <img src={assetUrl(person.avatarUrl)} alt="" className="h-9 w-9 rounded-full object-cover" /> : <span className="grid h-9 w-9 place-items-center rounded-full bg-blue-100 font-semibold">{person.username[0].toUpperCase()}</span>}<span className="font-medium">{person.username}</span></button>)}</div></aside>
      <div className="flex min-h-[60vh] flex-col">{current ? <><header className="flex items-center justify-between border-b p-4"><span className="font-semibold">{current.username}</span><button type="button" onClick={startCall} title={`Video call ${current.username}`} aria-label={`Video call ${current.username}`} className="rounded-full p-2 text-blue-700 hover:bg-blue-50"><Video size={22} /></button></header><div className="flex-1 space-y-3 overflow-y-auto p-4">{messages.map((message) => <div key={message._id} className={`flex ${message.sender?._id === selected ? 'justify-start' : 'justify-end'}`}><p className="max-w-[80%] rounded-2xl bg-gray-100 px-4 py-2 text-sm">{message.text}</p></div>)}<div ref={bottomRef} /></div><form onSubmit={sendMessage} className="flex gap-2 border-t p-3"><input value={text} onChange={(e) => setText(e.target.value)} maxLength={4000} placeholder="Write a message" className="flex-1 rounded-full bg-gray-100 px-4 py-2 outline-none" /><button disabled={!text.trim()} className="font-semibold text-blue-700 disabled:text-gray-400">Send</button></form></> : <div className="grid flex-1 place-items-center p-8 text-gray-500">Choose someone to start a conversation.</div>}{error && <p role="alert" className="px-4 pb-3 text-sm text-red-600">{error}</p>}</div>
    </section>

    {callError && <div role="status" className="fixed bottom-5 right-5 z-40 rounded-lg bg-red-50 p-3 text-sm text-red-700 shadow">{callError}<button onClick={() => setCallError('')} className="ml-3 font-bold">×</button></div>}
    {incomingCall && !activeCall && <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4"><div className="w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-xl"><div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-full bg-blue-100 text-blue-700"><Video /></div><h2 className="text-xl font-bold">Incoming video call</h2><p className="mt-2 text-gray-600">{incomingCall.callerName} is calling you.</p><div className="mt-6 flex justify-center gap-4"><button onClick={declineCall} className="rounded-full bg-gray-200 px-5 py-3 font-semibold">Decline</button><button onClick={acceptCall} className="rounded-full bg-green-600 px-5 py-3 font-semibold text-white">Answer</button></div></div></div>}
    {activeCall && <div className="fixed inset-0 z-50 grid place-items-center bg-gray-950 p-3 sm:p-6"><div className="w-full max-w-5xl"><div className="mb-3 flex items-center justify-between text-white"><div><h2 className="font-semibold">{activeCall.peerName}</h2><p className="text-sm text-gray-300">{callStatus === 'connected' ? 'Connected' : callStatus === 'ringing' || callStatus === 'calling' ? 'Calling…' : 'Connecting…'}</p></div><button onClick={endCall} aria-label="End call" className="rounded-full bg-red-600 p-3 text-white"><Phone size={20} /></button></div><div className="relative aspect-video overflow-hidden rounded-2xl bg-black"><video ref={remoteVideoRef} autoPlay playsInline className="h-full w-full object-contain" />{!remoteStreamRef.current && <div className="absolute inset-0 grid place-items-center text-white">Waiting for {activeCall.peerName} to join…</div>}<video ref={localVideoRef} autoPlay muted playsInline className="absolute bottom-4 right-4 aspect-video w-1/4 rounded-xl bg-gray-800 object-cover" /></div><div className="mt-4 flex justify-center gap-4"><button onClick={() => toggleTrack('audio')} aria-label={muted ? 'Unmute microphone' : 'Mute microphone'} className="rounded-full bg-white/15 p-3 text-white">{muted ? <MicOff /> : <Mic />}</button><button onClick={() => toggleTrack('video')} aria-label={cameraOff ? 'Turn camera on' : 'Turn camera off'} className="rounded-full bg-white/15 p-3 text-white">{cameraOff ? <CameraOff /> : <Camera />}</button><button onClick={endCall} aria-label="End call" className="rounded-full bg-red-600 p-3 text-white"><Phone /></button></div></div></div>}
  </>;
}
