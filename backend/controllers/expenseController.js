import Expense from '../models/Expense.js';
import Trip from '../models/Trip.js';
import User from '../models/User.js';

// Add an expense
export const addExpense = async (req, res) => {
  try {
    const { tripId, amount, description, splitAmong } = req.body;
    const paidBy = req.user._id;

    if (!tripId || !amount || !description) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    const trip = await Trip.findById(tripId);
    if (!trip) return res.status(404).json({ message: 'Trip not found' });

    if (!trip.groupMembers.some(m => m.toString() === paidBy.toString())) {
      return res.status(403).json({ message: 'Not part of this trip' });
    }

    // Default split among all group members if not provided
    const splitUsers = splitAmong && splitAmong.length > 0 ? splitAmong : trip.groupMembers;

    const expense = await Expense.create({
      description,
      amount,
      paidBy,
      splitAmong: splitUsers,
      tripId
    });

    res.status(201).json({ success: true, data: expense });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

// Get all expenses for a trip
export const getTripExpenses = async (req, res) => {
  try {
    const { tripId } = req.params;
    
    // Verify user is part of trip
    const trip = await Trip.findById(tripId);
    if (!trip || !trip.groupMembers.some(m => m.toString() === req.user._id.toString())) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    const expenses = await Expense.find({ tripId })
      .populate('paidBy', 'name email')
      .populate('splitAmong', 'name email')
      .sort({ date: -1 });

    res.status(200).json({ success: true, data: expenses });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

// Get balance summary
export const getBalanceSummary = async (req, res) => {
  try {
    const { tripId } = req.params;
    
    const trip = await Trip.findById(tripId).populate('groupMembers', 'name');
    if (!trip || !trip.groupMembers.some(m => m._id.toString() === req.user._id.toString())) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    const expenses = await Expense.find({ tripId });

    // Calculate balances
    const balances = {}; // balances[userId] = net amount (positive means they are owed, negative means they owe)

    trip.groupMembers.forEach(member => {
      balances[member._id.toString()] = { name: member.name, balance: 0 };
    });

    expenses.forEach(exp => {
      const payerId = exp.paidBy.toString();
      const splitCost = exp.amount / exp.splitAmong.length;
      
      // Payer gets the total amount back
      if (balances[payerId]) {
        balances[payerId].balance += exp.amount;
      }

      // Each person in splitAmong owes their share
      exp.splitAmong.forEach(borrowerObjId => {
        const borrowerId = borrowerObjId.toString();
        if (balances[borrowerId]) {
          balances[borrowerId].balance -= splitCost;
        }
      });
    });

    // Simplify debts: this converts net balances into specific "A owes B" strings
    const debtors = [];
    const creditors = [];

    for (const [id, data] of Object.entries(balances)) {
      if (data.balance < -0.01) debtors.push({ id, name: data.name, amount: -data.balance });
      else if (data.balance > 0.01) creditors.push({ id, name: data.name, amount: data.balance });
    }

    // Sort by amount descending
    debtors.sort((a, b) => b.amount - a.amount);
    creditors.sort((a, b) => b.amount - a.amount);

    const summary = [];
    
    let i = 0; // debtors index
    let j = 0; // creditors index

    while (i < debtors.length && j < creditors.length) {
      const debtor = debtors[i];
      const creditor = creditors[j];

      const settleAmount = Math.min(debtor.amount, creditor.amount);
      
      summary.push(`${debtor.name} owes ${creditor.name} ₹${Math.round(settleAmount)}`);

      debtor.amount -= settleAmount;
      creditor.amount -= settleAmount;

      if (debtor.amount < 0.01) i++;
      if (creditor.amount < 0.01) j++;
    }

    res.status(200).json({ success: true, data: { balances, summary } });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};
