const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Message = require('../models/Message');
const User = require('../models/User');

router.use(auth);

router.get('/conversations', async (req, res) => {
  const me = req.user.id;
  const messages = await Message.find({ $or: [{ sender: me }, { recipient: me }] }).sort({ createdAt: -1 }).limit(500);
  const latestByUser = new Map();
  for (const message of messages) {
    const otherId = message.sender.toString() === me ? message.recipient.toString() : message.sender.toString();
    if (!latestByUser.has(otherId)) latestByUser.set(otherId, message);
  }
  const users = await User.find({ _id: { $in: [...latestByUser.keys()] } }).select('username avatarUrl');
  res.json(users.map((user) => ({ user, lastMessage: latestByUser.get(user._id.toString()) })));
});

router.get('/unread-count', async (req, res) => {
  const count = await Message.countDocuments({ recipient: req.user.id, readAt: null });
  res.json({ count });
});

router.get('/:userId', async (req, res) => {
  const other = await User.findById(req.params.userId).select('username avatarUrl');
  if (!other) return res.status(404).json({ msg: 'User not found.' });
  const me = req.user.id;
  const messages = await Message.find({ $or: [
    { sender: me, recipient: other._id }, { sender: other._id, recipient: me },
  ] }).sort({ createdAt: 1 }).limit(200).populate('sender recipient', 'username avatarUrl');
  await Message.updateMany({ sender: other._id, recipient: me, readAt: null }, { readAt: new Date() });
  res.json({ user: other, messages });
});

router.patch('/:userId/read', async (req, res) => {
  await Message.updateMany({ sender: req.params.userId, recipient: req.user.id, readAt: null }, { readAt: new Date() });
  res.json({ ok: true });
});

module.exports = router;
