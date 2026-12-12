import mongoose from 'mongoose';
import GroupState from '../models/GroupState.js';
import Person from '../models/Person.js';
import Expense from '../models/Expense.js';

async function getOrCreateGroupState() {
  let state = await GroupState.findOne({ key: 'default' });
  if (!state) {
    state = await GroupState.create({ key: 'default', groupName: '', settlementPayments: [] });
  }
  return state;
}

export async function getGroupState(_req, res, next) {
  try {
    const state = await getOrCreateGroupState();
    res.status(200).json({
      groupName: state.groupName,
      settlementPayments: state.settlementPayments,
    });
  } catch (error) {
    next(error);
  }
}

export async function updateGroupName(req, res, next) {
  try {
    const rawName = req.body?.groupName;
    if (typeof rawName !== 'string' || !rawName.trim()) {
      return res.status(400).json({ message: 'Group name cannot be empty.' });
    }

    const state = await getOrCreateGroupState();
    state.groupName = rawName.trim();
    await state.save();

    res.status(200).json({
      groupName: state.groupName,
      settlementPayments: state.settlementPayments,
    });
  } catch (error) {
    next(error);
  }
}

export async function recordSettlement(req, res, next) {
  try {
    const { fromId, toId, amount, date } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(fromId) || !mongoose.Types.ObjectId.isValid(toId)) {
      return res.status(400).json({ message: 'Valid payer and receiver IDs are required.' });
    }
    if (String(fromId) === String(toId)) {
      return res.status(400).json({ message: 'Payer and receiver must be two different members.' });
    }

    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      return res.status(400).json({ message: 'Settlement amount must be greater than 0.' });
    }

    const people = await Person.find({ _id: { $in: [fromId, toId] } }).select('_id').lean();
    if (people.length !== 2) {
      return res.status(404).json({ message: 'Selected members do not exist.' });
    }

    const state = await getOrCreateGroupState();
    const paymentDate = date ? new Date(date) : new Date();
    if (Number.isNaN(paymentDate.getTime())) {
      return res.status(400).json({ message: 'Invalid settlement date.' });
    }

    state.settlementPayments.push({
      fromId,
      toId,
      amount: Math.round(numericAmount * 100) / 100,
      date: paymentDate,
    });
    await state.save();

    const createdPayment = state.settlementPayments[state.settlementPayments.length - 1];
    res.status(201).json(createdPayment);
  } catch (error) {
    next(error);
  }
}

export async function clearGroupExpenses(_req, res, next) {
  try {
    await Expense.deleteMany({});
    const state = await getOrCreateGroupState();
    state.settlementPayments = [];
    await state.save();

    res.status(200).json({
      message: 'All expenses and settlements cleared.',
      groupName: state.groupName,
      settlementPayments: [],
    });
  } catch (error) {
    next(error);
  }
}

export async function resetAllData(_req, res, next) {
  try {
    await Promise.all([
      Expense.deleteMany({}),
      Person.deleteMany({}),
      GroupState.deleteMany({}),
    ]);

    res.status(200).json({
      message: 'All group data, people, expenses, and settlements have been reset.',
    });
  } catch (error) {
    next(error);
  }
}
