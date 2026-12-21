const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Notification = require('../models/Notification');
const User = require('../models/User');

router.use(auth);

router.get('/', async (req, res) => {
  const me = await User.findById(req.user.id).select('blockedUsers');
  const blockedBy = await User.find({ blockedUsers: req.user.id }).distinct('_id');
  const excluded = [...(me?.blockedUsers || []), ...blockedBy];
  const notifications = await Notification.find({ recipient: req.user.id, actor: { $nin: excluded } })
    .sort({ createdAt: -1 }).limit(100).populate('actor', 'username avatarUrl').populate('post', 'textContent');
  res.json(notifications);
});

router.get('/unread-count', async (req, res) => {
  res.json({ count: await Notification.countDocuments({ recipient: req.user.id, readAt: null }) });
});

router.patch('/read', async (req, res) => {
  await Notification.updateMany({ recipient: req.user.id, readAt: null }, { readAt: new Date() });
  res.json({ ok: true });
});

module.exports = router;
