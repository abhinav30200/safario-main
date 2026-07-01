import Post from '../models/Post.js';
import Answer from '../models/Answer.js';
import { clearCache } from '../utils/cache.js';

// @desc    Create a new post
// @route   POST /api/community/posts
// @access  Private
export const createPost = async (req, res) => {
  try {
    const { title, content, destination } = req.body;
    
    if (!title || !content) {
      return res.status(400).json({ success: false, message: 'Please provide all required fields' });
    }

    const post = await Post.create({
      user: req.user._id,
      title,
      content,
      destination
    });

    const populatedPost = await post.populate('user', 'name');
    
    // Clear discussions list cache
    await clearCache('*posts*');

    res.status(201).json({
      success: true,
      data: populatedPost
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get all posts
// @route   GET /api/community/posts
// @access  Public
export const getAllPosts = async (req, res) => {
  try {
    const { sort, destination } = req.query;
    
    let query = {};
    if (destination) {
      query.destination = new RegExp(destination, 'i');
    }

    let posts = Post.find(query).populate('user', 'name');

    if (sort === 'popular') {
      // Sort by likes length - unfortunately MongoDB cannot sort by array length easily in find()
      // We'll manual sort or use aggregate. For small/medium sets, manual is fine.
      // Better: use aggregate if needed, but for simple use find()
    } else {
      posts = posts.sort({ createdAt: -1 });
    }

    let result = await posts;

    if (sort === 'popular') {
      result.sort((a, b) => b.likes.length - a.likes.length);
    }

    res.status(200).json({
      success: true,
      count: result.length,
      data: result
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get a single post with answers
// @route   GET /api/community/posts/:id
// @access  Public
export const getPostById = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id)
      .populate('user', 'name')
      .populate({
        path: 'answers',
        populate: { path: 'user', select: 'name' }
      });

    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found' });
    }

    res.status(200).json({
      success: true,
      data: post
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Add an answer to a post
// @route   POST /api/community/posts/:id/answers
// @access  Private
export const addAnswer = async (req, res) => {
  try {
    const { content } = req.body;
    const postId = req.params.id;

    if (!content) {
      return res.status(400).json({ success: false, message: 'Content is required' });
    }

    const post = await Post.findById(postId);
    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found' });
    }

    const answer = await Answer.create({
      post: postId,
      user: req.user._id,
      content
    });

    await Post.findByIdAndUpdate(postId, { $push: { answers: answer._id } });

    const populatedAnswer = await answer.populate('user', 'name');
    
    // Clear discussions list cache
    await clearCache('*posts*');

    res.status(201).json({
      success: true,
      data: populatedAnswer
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Toggle like on a post
// @route   PUT /api/community/posts/:id/like
// @access  Private
export const toggleLikePost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found' });
    }

    const isLiked = post.likes.includes(req.user._id);
    const update = isLiked ? { $pull: { likes: req.user._id } } : { $addToSet: { likes: req.user._id } };

    await Post.findByIdAndUpdate(req.params.id, update);
    
    // Fetch updated count
    const updatedPost = await Post.findById(req.params.id);
    
    // Clear discussions cache
    await clearCache('*posts*');

    res.status(200).json({ success: true, likes: updatedPost.likes.length, isLiked: !isLiked });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Toggle like on an answer
// @route   PUT /api/community/answers/:id/like
// @access  Private
export const toggleLikeAnswer = async (req, res) => {
  try {
    const answer = await Answer.findById(req.params.id);
    if (!answer) {
      return res.status(404).json({ success: false, message: 'Answer not found' });
    }

    const isLiked = answer.likes.includes(req.user._id);
    const update = isLiked ? { $pull: { likes: req.user._id } } : { $addToSet: { likes: req.user._id } };

    await Answer.findByIdAndUpdate(req.params.id, update);
    
    // Fetch updated count
    const updatedAnswer = await Answer.findById(req.params.id);
    
    // Clear discussions cache
    await clearCache('*posts*');

    res.status(200).json({ success: true, likes: updatedAnswer.likes.length, isLiked: !isLiked });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Delete a post
// @route   DELETE /api/community/posts/:id
// @access  Private
export const deletePost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found' });
    }

    // Check ownership
    if (post.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this post' });
    }

    // Delete associated answers
    await Answer.deleteMany({ post: post._id });
    await post.deleteOne();
    
    // Clear discussions cache
    await clearCache('*posts*');

    res.status(200).json({ success: true, message: 'Post and answers deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Delete an answer
// @route   DELETE /api/community/answers/:id
// @access  Private
export const deleteAnswer = async (req, res) => {
  try {
    const answer = await Answer.findById(req.params.id);
    if (!answer) {
      return res.status(404).json({ success: false, message: 'Answer not found' });
    }

    // Check ownership
    if (answer.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this answer' });
    }

    await Post.findByIdAndUpdate(answer.post, { 
      $pull: { answers: answer._id } 
    });

    await answer.deleteOne();
    
    // Clear discussions cache
    await clearCache('*posts*');

    res.status(200).json({ success: true, message: 'Answer deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
