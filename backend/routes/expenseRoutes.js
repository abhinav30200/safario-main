import express from 'express';
import { addExpense, getTripExpenses, getBalanceSummary } from '../controllers/expenseController.js';
import { protect } from '../utils/authMiddleware.js';

const router = express.Router();

// Route:  POST /api/expenses/add
router.post('/add', protect, addExpense);

// Route:  GET /api/expenses/:tripId
router.get('/:tripId', protect, getTripExpenses);

// Route:  GET /api/expenses/:tripId/balances
router.get('/:tripId/balances', protect, getBalanceSummary);

export default router;
