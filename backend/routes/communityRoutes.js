import express from 'express';
import { 
  createPost, 
  getAllPosts, 
  getPostById, 
  addAnswer, 
  toggleLikePost, 
  toggleLikeAnswer, 
  deletePost, 
  deleteAnswer 
} from '../controllers/communityController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

import { cacheMiddleware } from '../utils/cache.js';

// Get all posts / filter / sort
router.get('/posts', cacheMiddleware(60), getAllPosts);

// Get single post with answers
router.get('/posts/:id', cacheMiddleware(60), getPostById);

// Create a new post
router.post('/posts', protect, createPost);

// Add an answer
router.post('/posts/:id/answers', protect, addAnswer);

// Like a post
router.put('/posts/:id/like', protect, toggleLikePost);

// Like an answer
router.put('/answers/:id/like', protect, toggleLikeAnswer);

// Delete a post
router.delete('/posts/:id', protect, deletePost);

// Delete an answer
router.delete('/answers/:id', protect, deleteAnswer);

export default router;
