import express from 'express';
import { protect, adminOnly } from '../middleware/auth.js';
import {
  getDashboard,
  getAllUsers,
  getAllTripsAdmin,
  getAnalytics,
  deleteUser,
  deleteTripAdmin
} from '../controllers/adminController.js';

const router = express.Router();

// All admin routes require authentication + admin role
router.use(protect, adminOnly);

// Dashboard
router.get('/dashboard', getDashboard);

// Users
router.get('/users', getAllUsers);

// Trips
router.get('/trips', getAllTripsAdmin);

// Analytics
router.get('/analytics', getAnalytics);

// Delete User
router.delete('/users/:id', deleteUser);

// Delete Trip
router.delete('/trips/:id', deleteTripAdmin);

export default router;
