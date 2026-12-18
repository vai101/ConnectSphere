const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const upload = require('../middleware/upload');
const Post = require('../models/Post');
const User = require('../models/User');

router.use(auth);

router.post('/', upload.single('image'), async (req, res) => {
  const textContent = typeof req.body.textContent === 'string' ? req.body.textContent.trim() : '';
  if (!textContent && !req.file) return res.status(400).json({ msg: 'Add text or an image to your post.' });
  if (textContent.length > 2000) return res.status(400).json({ msg: 'Posts must be 2000 characters or fewer.' });
  try {
    const post = await Post.create({
      textContent,
      imageUrl: req.file ? `/uploads/${req.file.filename}` : '',
      author: req.user.id,
    });
    await post.populate('author', 'username avatarUrl');
    res.status(201).json(post);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ msg: 'Could not create the post.' });
  }
});

router.get('/', async (req, res) => {
  try {
    const me = await User.findById(req.user.id).select('following');
    const followed = me?.following || [];
    const filter = followed.length ? { author: { $in: [...followed, req.user.id] } } : {};
    const posts = await Post.find(filter)
      .sort({ createdAt: -1 }).limit(100)
      .populate('author', 'username avatarUrl')
      .populate('comments.author', 'username avatarUrl');
    res.json(posts.map((post) => ({ ...post.toObject(), viewerId: req.user.id })));
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ msg: 'Could not load the feed.' });
  }
});

router.post('/:id/like', async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ msg: 'Post not found.' });
    const index = post.likes.findIndex((id) => id.toString() === req.user.id);
    if (index >= 0) post.likes.splice(index, 1);
    else post.likes.push(req.user.id);
    await post.save();
    res.json({ liked: index < 0, likeCount: post.likes.length });
  } catch (err) {
    res.status(500).json({ msg: 'Could not update the like.' });
  }
});

router.post('/:id/comments', async (req, res) => {
  const text = typeof req.body.text === 'string' ? req.body.text.trim() : '';
  if (!text || text.length > 1000) return res.status(400).json({ msg: 'Comment must be 1 to 1000 characters.' });
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ msg: 'Post not found.' });
    post.comments.push({ author: req.user.id, text });
    await post.save();
    await post.populate('comments.author', 'username avatarUrl');
    res.status(201).json(post.comments[post.comments.length - 1]);
  } catch (err) {
    res.status(500).json({ msg: 'Could not add the comment.' });
  }
});

module.exports = router;
