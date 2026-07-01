import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Expense from './models/Expense.js';

dotenv.config();

mongoose.connect(process.env.MONGO_URI, { family: 4 })
  .then(async () => {
    console.log("Connected to DB");
    const expenses = await Expense.find();
    console.log("Existing expenses:", expenses.length);
    console.log(expenses);
    process.exit(0);
  })
  .catch(console.error);
