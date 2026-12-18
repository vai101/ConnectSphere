const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const upload = require('../middleware/upload');
const User = require('../models/User');

router.use(auth);

router.get('/directory', async (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const filter = { _id: { $ne: req.user.id } };
  if (q) filter.username = { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
  const [users, me] = await Promise.all([
    User.find(filter).select('username bio avatarUrl').sort({ username: 1 }).limit(100),
    User.findById(req.user.id).select('following'),
  ]);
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

router.post('/me/photo', upload.single('image'), async (req, res) => {
  if (!req.file) return res.status(400).json({ msg: 'Choose an image first.' });
  const field = req.body.kind === 'cover' ? 'coverUrl' : 'avatarUrl';
  const user = await User.findByIdAndUpdate(req.user.id, { [field]: `/uploads/${req.file.filename}` }, { new: true }).select('-password');
  res.json(user);
});

router.get('/:username', async (req, res) => {
  const user = await User.findOne({ username: req.params.username }).select('username bio avatarUrl coverUrl followers following createdAt');
  if (!user) return res.status(404).json({ msg: 'Profile not found.' });
  const posts = await require('../models/Post').find({ author: user._id }).sort({ createdAt: -1 }).limit(50)
    .populate('author', 'username avatarUrl').populate('comments.author', 'username avatarUrl');
  res.json({ user, posts: posts.map((post) => ({ ...post.toObject(), viewerId: req.user.id })), isFollowing: user.followers.some((id) => id.toString() === req.user.id) });
});

router.post('/:username/follow', async (req, res) => {
  try {
    const target = await User.findOne({ username: req.params.username });
    if (!target) return res.status(404).json({ msg: 'Profile not found.' });
    if (target._id.toString() === req.user.id) return res.status(400).json({ msg: 'You cannot follow your own profile.' });
    const me = await User.findById(req.user.id);
    const alreadyFollowing = me.following.some((id) => id.toString() === target._id.toString());
    if (alreadyFollowing) {
      me.following.pull(target._id);
      target.followers.pull(me._id);
    } else {
      me.following.addToSet(target._id);
      target.followers.addToSet(me._id);
    }
    await Promise.all([me.save(), target.save()]);
    res.json({ following: !alreadyFollowing, followers: target.followers.length });
  } catch (err) {
    res.status(500).json({ msg: 'Could not update follow status.' });
  }
});

module.exports = router;
