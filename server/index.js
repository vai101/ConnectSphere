const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const dns = require('node:dns');
const http = require('node:http');
const path = require('node:path');
const jwt = require('jsonwebtoken');
const { Server } = require('socket.io');
const User = require('./models/User');
const Message = require('./models/Message');
const Notification = require('./models/Notification');
require('dotenv').config();

const app = express();
const httpServer = http.createServer(app);
const PORT = Number(process.env.PORT) || 5000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:3000';
const io = new Server(httpServer, { cors: { origin: CLIENT_ORIGIN } });

app.use(cors({ origin: CLIENT_ORIGIN }));
app.use(express.json({ limit: '100kb' }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/posts', require('./routes/posts'));
app.use('/api/users', require('./routes/users'));
app.use('/api/messages', require('./routes/messages'));
app.use('/api/notifications', require('./routes/notifications'));

app.get('/', (req, res) => res.json({ status: 'ok', service: 'ConnectSphere API' }));
app.get('/api/health', (req, res) => res.json({ status: 'ok', database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected' }));
app.use((err, _req, res, _next) => {
  if (err.name === 'MulterError' || err.message?.startsWith('Upload a ')) {
    return res.status(400).json({ msg: err.code === 'LIMIT_FILE_SIZE' ? 'Images must be 5 MB or smaller.' : err.message });
  }
  console.error(err.message);
  res.status(500).json({ msg: 'Server error.' });
});

const liveRooms = new Map();
const activeCalls = new Map();
io.use((socket, next) => {
  try {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error('Authentication required'));
    socket.user = jwt.verify(token, process.env.JWT_SECRET).user;
    next();
  } catch (_err) {
    next(new Error('Invalid session'));
  }
});

io.on('connection', async (socket) => {
  const userId = socket.user.id;
  socket.join(`user:${userId}`);
  const profile = await User.findById(userId).select('username').lean();
  socket.data.username = profile?.username || 'Member';

  socket.on('chat:send', async ({ recipientId, text } = {}, acknowledge = () => {}) => {
    const cleanText = typeof text === 'string' ? text.trim() : '';
    if (!cleanText || cleanText.length > 4000 || !mongoose.isValidObjectId(recipientId)) return acknowledge({ error: 'Invalid message.' });
    const [recipient, sender] = await Promise.all([User.findById(recipientId).select('_id privacy blockedUsers'), User.findById(userId).select('blockedUsers')]);
    if (!recipient) return acknowledge({ error: 'Recipient not found.' });
    if (!recipient.privacy?.allowMessages || recipient.blockedUsers.some((id) => String(id) === userId) || sender.blockedUsers.some((id) => String(id) === String(recipientId))) return acknowledge({ error: 'This person is not accepting messages.' });
    const message = await Message.create({ sender: userId, recipient: recipientId, text: cleanText });
    await message.populate('sender recipient', 'username avatarUrl');
    const value = message.toObject();
    io.to(`user:${recipientId}`).emit('chat:message', value);
    socket.emit('chat:message', value);
    acknowledge({ message: value });
  });

  socket.on('call:invite', async ({ callId, recipientId } = {}) => {
    if (typeof callId !== 'string' || !mongoose.isValidObjectId(recipientId) || recipientId === userId) {
      return socket.emit('call:error', { callId, message: 'Choose a valid person to call.' });
    }
    const [recipient, caller] = await Promise.all([User.findById(recipientId).select('privacy blockedUsers'), User.findById(userId).select('blockedUsers')]);
    if (!recipient || !recipient.privacy?.allowCalls || recipient.blockedUsers.some((id) => String(id) === userId) || caller.blockedUsers.some((id) => String(id) === String(recipientId))) return socket.emit('call:error', { callId, message: 'This person is not accepting calls.' });
    const recipientSockets = io.sockets.adapter.rooms.get(`user:${recipientId}`);
    if (!recipientSockets?.size) {
      await Notification.create({ recipient: recipientId, actor: userId, type: 'missed_call' });
      return socket.emit('call:error', { callId, message: 'This person is offline.' });
    }
    const isBusy = [...activeCalls.values()].some((call) => call.callerId === recipientId || call.calleeId === recipientId || call.callerId === userId || call.calleeId === userId);
    if (isBusy) return socket.emit('call:error', { callId, message: 'One of you is already in a call.' });
    activeCalls.set(callId, { callerId: userId, callerSocketId: socket.id, calleeId: recipientId, calleeSocketId: null });
    io.to(`user:${recipientId}`).emit('call:incoming', { callId, callerId: userId, callerName: socket.data.username });
    socket.emit('call:ringing', { callId });
  });

  socket.on('call:accept', ({ callId } = {}) => {
    const call = activeCalls.get(callId);
    if (!call || call.calleeId !== userId || call.calleeSocketId) return socket.emit('call:error', { callId, message: 'This call is no longer available.' });
    call.calleeSocketId = socket.id;
    const callerSocket = io.sockets.sockets.get(call.callerSocketId);
    if (!callerSocket) { activeCalls.delete(callId); return socket.emit('call:error', { callId, message: 'The caller disconnected.' }); }
    callerSocket.join(`call:${callId}`);
    socket.join(`call:${callId}`);
    callerSocket.emit('call:accepted', { callId });
    socket.emit('call:connected', { callId });
  });

  socket.on('call:signal', ({ callId, signal } = {}) => {
    const call = activeCalls.get(callId);
    if (!call || !signal) return;
    const targetId = socket.id === call.callerSocketId ? call.calleeSocketId : socket.id === call.calleeSocketId ? call.callerSocketId : null;
    if (targetId) io.to(targetId).emit('call:signal', { callId, signal });
  });

  socket.on('call:decline', ({ callId } = {}) => {
    const call = activeCalls.get(callId);
    if (!call || call.calleeId !== userId) return;
    io.to(call.callerSocketId).emit('call:declined', { callId });
    activeCalls.delete(callId);
  });

  socket.on('call:hangup', ({ callId } = {}) => {
    const call = activeCalls.get(callId);
    if (!call || (socket.id !== call.callerSocketId && socket.id !== call.calleeSocketId)) return;
    const otherSocketId = socket.id === call.callerSocketId ? call.calleeSocketId : call.callerSocketId;
    if (socket.id === call.callerSocketId && !call.calleeSocketId) Notification.create({ recipient: call.calleeId, actor: call.callerId, type: 'missed_call' }).catch((err) => console.error(err.message));
    if (otherSocketId) io.to(otherSocketId).emit('call:ended', { callId });
    io.in(`call:${callId}`).socketsLeave(`call:${callId}`);
    activeCalls.delete(callId);
  });

  socket.on('live:list', () => socket.emit('live:rooms', [...liveRooms.values()]));
  socket.on('live:start', () => {
    const roomId = `live-${userId}`;
    const room = { roomId, hostId: userId, hostSocketId: socket.id, hostName: socket.data.username };
    liveRooms.set(roomId, room);
    socket.join(roomId);
    io.emit('live:rooms', [...liveRooms.values()]);
    socket.emit('live:started', { roomId });
  });
  socket.on('live:join', ({ roomId } = {}) => {
    const room = liveRooms.get(roomId);
    if (!room || room.hostSocketId === socket.id) return socket.emit('live:error', 'That live room is no longer available.');
    socket.join(roomId);
    io.to(room.hostSocketId).emit('live:viewer-joined', { viewerId: socket.id, viewerName: socket.data.username });
    socket.emit('live:host', { hostId: room.hostSocketId, hostName: room.hostName });
  });
  socket.on('live:signal', ({ roomId, targetId, signal } = {}) => {
    const roomMembers = io.sockets.adapter.rooms.get(roomId);
    if (roomMembers?.has(socket.id) && roomMembers.has(targetId)) {
      io.to(targetId).emit('live:signal', { senderId: socket.id, signal });
    }
  });
  socket.on('live:leave', ({ roomId } = {}) => {
    socket.leave(roomId);
    const room = liveRooms.get(roomId);
    if (room && room.hostSocketId !== socket.id) io.to(room.hostSocketId).emit('live:viewer-left', { viewerId: socket.id });
  });
  socket.on('live:end', ({ roomId } = {}) => {
    const room = liveRooms.get(roomId);
    if (room?.hostSocketId !== socket.id) return;
    liveRooms.delete(roomId);
    io.to(roomId).emit('live:ended');
    io.in(roomId).socketsLeave(roomId);
    io.emit('live:rooms', [...liveRooms.values()]);
  });
  socket.on('disconnect', () => {
    for (const [callId, call] of activeCalls) {
      if (call.callerSocketId === socket.id || call.calleeSocketId === socket.id) {
        const otherSocketId = call.callerSocketId === socket.id ? call.calleeSocketId : call.callerSocketId;
        if (otherSocketId) io.to(otherSocketId).emit('call:ended', { callId });
        if (call.callerSocketId === socket.id && !call.calleeSocketId) Notification.create({ recipient: call.calleeId, actor: call.callerId, type: 'missed_call' }).catch((err) => console.error(err.message));
        activeCalls.delete(callId);
      }
    }
    for (const [roomId, room] of liveRooms) {
      if (room.hostSocketId === socket.id) {
        liveRooms.delete(roomId);
        io.to(roomId).emit('live:ended');
        io.emit('live:rooms', [...liveRooms.values()]);
      } else if (io.sockets.adapter.rooms.get(roomId)?.has(room.hostSocketId)) {
        io.to(room.hostSocketId).emit('live:viewer-left', { viewerId: socket.id });
      }
    }
  });
});

async function start() {
  const dnsServers = (process.env.DNS_SERVERS || '').split(',').map((server) => server.trim()).filter(Boolean);
  if (dnsServers.length) dns.setServers(dnsServers);

  const required = ['MONGO_URI', 'JWT_SECRET'];
  const missing = required.filter((key) => !process.env[key]);
  if (missing.length) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}. Set them in server/.env.`);
  }
  await mongoose.connect(process.env.MONGO_URI);
  console.log('MongoDB connected successfully.');
  httpServer.listen(PORT, () => console.log(`Server is running on port ${PORT}`));
}

if (require.main === module) {
  start().catch((err) => {
    console.error(`Unable to start ConnectSphere API: ${err.message}`);
    process.exitCode = 1;
  });
}

module.exports = { app, start, io };
