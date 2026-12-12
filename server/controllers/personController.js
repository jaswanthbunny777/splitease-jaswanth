import mongoose from 'mongoose';
import Person from '../models/Person.js';
import Expense from '../models/Expense.js';
import GroupState from '../models/GroupState.js';

export async function getPeople(_req, res, next) {
  try {
    const people = await Person.find().sort({ createdAt: 1 }).lean();
    res.status(200).json(people);
  } catch (error) {
    next(error);
  }
}

export async function createPerson(req, res, next) {
  try {
    const rawName = req.body?.name;
    if (typeof rawName !== 'string' || !rawName.trim()) {
      return res.status(400).json({ message: 'Person name is required.' });
    }

    const trimmedName = rawName.trim();
    const existing = await Person.findOne({
      normalizedName: trimmedName.toLowerCase(),
    }).lean();

    if (existing) {
      return res.status(400).json({ message: `"${trimmedName}" is already in this group.` });
    }

    const person = await Person.create({ name: trimmedName });
    res.status(201).json({
      _id: person._id,
      name: person.name,
      createdAt: person.createdAt,
      updatedAt: person.updatedAt,
    });
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(400).json({ message: 'That person is already in this group.' });
    }
    next(error);
  }
}

export async function deletePerson(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid person ID.' });
    }

    const person = await Person.findById(id);
    if (!person) {
      return res.status(404).json({ message: 'Person not found.' });
    }

    // Delete all expenses paid or contributed to by this person
    const deletedExpenses = await Expense.deleteMany({
      $or: [{ paidBy: id }, { 'contributions.memberId': id }],
    });

    // Remove person from participants on any remaining custom-split expenses
    await Expense.updateMany({ participants: id }, { $pull: { participants: id } });
    const emptyCustomExpenses = await Expense.deleteMany({
      splitType: 'custom',
      participants: { $size: 0 },
    });

    // Clean up any settlement payments involving this person
    await GroupState.updateMany(
      { key: 'default' },
      { $pull: { settlementPayments: { $or: [{ fromId: id }, { toId: id }] } } }
    );

    await person.deleteOne();

    res.status(200).json({
      message: `Removed ${person.name} and associated expenses.`,
      deletedPersonId: id,
      deletedExpensesCount: deletedExpenses.deletedCount + emptyCustomExpenses.deletedCount,
    });
  } catch (error) {
    next(error);
  }
}
