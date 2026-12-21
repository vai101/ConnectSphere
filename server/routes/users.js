const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const upload = require('../middleware/upload');
const User = require('../models/User');
const Report = require('../models/Report');
const Notification = require('../models/Notification');

router.use(auth);

router.get('/directory', async (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const me = await User.findById(req.user.id).select('following blockedUsers');
  const blockingMe = await User.find({ blockedUsers: req.user.id }).distinct('_id');
  const filter = { _id: { $ne: req.user.id, $nin: [...(me?.blockedUsers || []), ...blockingMe] } };
  if (q) filter.username = { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
  const users = await User.find(filter).select('username bio avatarUrl').sort({ username: 1 }).limit(100);
  const following = new Set((me?.following || []).map(String));
  res.json(users.map((user) => ({ ...user.toObject(), isFollowing: following.has(user._id.toString()) })));
});

router.get('/me', async (req, res) => {
  const user = await User.findById(req.user.id).select('-password').populate('followers following', 'username avatarUrl');
  if (!user) return res.status(404).json({ msg: 'Account not found.' });
  res.json(user);
});

router.patch('/me', async (req, res) => {
  const bio = typeof req.body.bio === 'string' ? req.body.bio.trim() : '';
  if (bio.length > 300) return res.status(400).json({ msg: 'Bio must be 300 characters or fewer.' });
  const user = await User.findByIdAndUpdate(req.user.id, { bio }, { new: true, runValidators: true }).select('-password');
  res.json(user);
});

router.patch('/me/privacy', async (req, res) => {
  const updates = {};
  if (['public', 'followers'].includes(req.body.profileVisibility)) updates['privacy.profileVisibility'] = req.body.profileVisibility;
  if (typeof req.body.allowMessages === 'boolean') updates['privacy.allowMessages'] = req.body.allowMessages;
  if (typeof req.body.allowCalls === 'boolean') updates['privacy.allowCalls'] = req.body.allowCalls;
  const user = await User.findByIdAndUpdate(req.user.id, { $set: updates }, { new: true }).select('privacy');
  res.json(user.privacy);
});

router.get('/blocked', async (req, res) => {
  const me = await User.findById(req.user.id).populate('blockedUsers', 'username avatarUrl');
  res.json(me?.blockedUsers || []);
});

router.post('/:username/block', async (req, res) => {
  const target = await User.findOne({ username: req.params.username }).select('_id');
  if (!target) return res.status(404).json({ msg: 'Profile not found.' });
  if (String(target._id) === req.user.id) return res.status(400).json({ msg: 'You cannot block yourself.' });
  const me = await User.findById(req.user.id);
  const blocked = me.blockedUsers.some((id) => String(id) === String(target._id));
  if (blocked) me.blockedUsers.pull(target._id); else {
    me.blockedUsers.addToSet(target._id);
    me.following.pull(target._id); target.followers.pull(me._id);
    target.following.pull(me._id); me.followers.pull(target._id);
    await target.save();
  }
  await me.save();
  res.json({ blocked: !blocked });
});

router.post('/report', async (req, res) => {
  const targetUser = req.body.username ? await User.findOne({ username: req.body.username }).select('_id') : null;
  if (!targetUser && !req.body.postId) return res.status(400).json({ msg: 'Choose an account or post to report.' });
  if (req.body.postId && !require('mongoose').isValidObjectId(req.body.postId)) return res.status(400).json({ msg: 'Post not found.' });
  if (req.body.postId && !await require('../models/Post').exists({ _id: req.body.postId })) return res.status(404).json({ msg: 'Post not found.' });
  const reason = typeof req.body.reason === 'string' ? req.body.reason.trim() : '';
  if (!reason || reason.length > 1000) return res.status(400).json({ msg: 'Please provide a reason of 1 to 1000 characters.' });
  await Report.create({ reporter: req.user.id, targetUser: targetUser?._id || null, targetPost: req.body.postId || null, reason });
  res.status(201).json({ ok: true });
});

router.post('/me/photo', upload.single('image'), async (req, res) => {
  if (!req.file) return res.status(400).json({ msg: 'Choose an image first.' });
  const field = req.body.kind === 'cover' ? 'coverUrl' : 'avatarUrl';
  const user = await User.findByIdAndUpdate(req.user.id, { [field]: `/uploads/${req.file.filename}` }, { new: true }).select('-password');
  res.json(user);
});

router.get('/:username', async (req, res) => {
  const user = await User.findOne({ username: req.params.username }).select('username bio avatarUrl coverUrl followers following createdAt privacy blockedUsers');
  if (!user) return res.status(404).json({ msg: 'Profile not found.' });
  const viewer = await User.findById(req.user.id).select('blockedUsers');
  const blocked = user.blockedUsers.some((id) => String(id) === req.user.id) || viewer?.blockedUsers.some((id) => String(id) === String(user._id));
  if (blocked) return res.status(404).json({ msg: 'Profile not found.' });
  const isFollowing = user.followers.some((id) => id.toString() === req.user.id);
  if (user.privacy?.profileVisibility === 'followers' && String(user._id) !== req.user.id && !isFollowing) {
    return res.json({ user: { _id: user._id, username: user.username, avatarUrl: user.avatarUrl, coverUrl: user.coverUrl, bio: '', followers: user.followers, following: user.following }, posts: [], isFollowing, restricted: true });
  }
  const posts = await require('../models/Post').find({ author: user._id }).sort({ createdAt: -1 }).limit(50)
    .populate('author', 'username avatarUrl').populate('comments.author', 'username avatarUrl');
  res.json({ user, posts: posts.map((post) => ({ ...post.toObject(), viewerId: req.user.id })), isFollowing });
});

router.post('/:username/follow', async (req, res) => {
  try {
    const target = await User.findOne({ username: req.params.username });
    if (!target) return res.status(404).json({ msg: 'Profile not found.' });
    if (target._id.toString() === req.user.id) return res.status(400).json({ msg: 'You cannot follow your own profile.' });
    const me = await User.findById(req.user.id);
    if (me.blockedUsers.some((id) => String(id) === String(target._id)) || target.blockedUsers.some((id) => String(id) === req.user.id)) return res.status(403).json({ msg: 'You cannot follow this account.' });
    const alreadyFollowing = me.following.some((id) => id.toString() === target._id.toString());
    if (alreadyFollowing) {
      me.following.pull(target._id);
      target.followers.pull(me._id);
    } else {
      me.following.addToSet(target._id);
      target.followers.addToSet(me._id);
    }
    await Promise.all([me.save(), target.save()]);
    if (!alreadyFollowing) await Notification.create({ recipient: target._id, actor: me._id, type: 'follow' });
    res.json({ following: !alreadyFollowing, followers: target.followers.length });
  } catch (err) {
    res.status(500).json({ msg: 'Could not update follow status.' });
  }
});

module.exports = router;
