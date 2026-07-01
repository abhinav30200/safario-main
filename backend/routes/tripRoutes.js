import express from 'express';
import {
  createTrip,
  getAllTrips,
  getTripById,
  getUserTrips,
  deleteTrip,
  addGroupMember
} from '../controllers/tripController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

/**
 * Trip Routes
 */

// POST - Create a new trip (protected)
router.post('/create', protect, createTrip);

// GET - Fetch logged-in user's trips (protected)
router.get('/my', protect, getUserTrips);

import { cacheMiddleware } from '../utils/cache.js';

// GET - Fetch all trips (public)
router.get('/all', protect, cacheMiddleware(300), getAllTrips);

// DELETE - Delete a trip (protected - owner or admin)
router.delete('/:id', protect, deleteTrip);

// GET - Fetch a specific trip by ID (public)
router.get('/:id', getTripById);

// PUT - Add member to trip (Protected)
router.put('/:id/members', protect, addGroupMember);

export default router;