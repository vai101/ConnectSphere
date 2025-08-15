// server/routes/posts.js
const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth'); // We need to create this middleware
const Post = require('../models/Post');

// @route   POST /api/posts
// @desc    Create a new post
// @access  Private
router.post('/', auth, async (req, res) => {
  const { textContent } = req.body;
  if (!textContent) {
    return res.status(400).json({ msg: 'Post content cannot be empty' });
  }

  try {
    const newPost = new Post({
      textContent,
      author: req.user.id, // req.user.id comes from the auth middleware
    });

    const post = await newPost.save();
    res.json(post);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }

  
});

router.get('/', auth, async (req, res) => {
  try {
    // Find all posts and sort them by newest first
    const posts = await Post.find()
      .sort({ createdAt: -1 })
      .populate('author', ['username']); // Populate with username from the User model

    res.json(posts);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

module.exports = router;