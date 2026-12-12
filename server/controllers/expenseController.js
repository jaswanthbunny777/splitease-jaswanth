import mongoose from 'mongoose';
import Expense from '../models/Expense.js';
import Person from '../models/Person.js';

function createHttpError(statusCode, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

async function ensurePeopleExist(ids) {
  const uniqueIds = [...new Set(ids.map((id) => String(id)))];
  for (const id of uniqueIds) {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw createHttpError(400, `Invalid person ID: ${id}`);
    }
  }

  const found = await Person.find({ _id: { $in: uniqueIds } }).select('_id').lean();
  if (found.length !== uniqueIds.length) {
    throw createHttpError(404, 'Referenced person does not exist.');
  }
}

async function resolveExpenseInput(body, existing = null) {
  const rawDescription =
    body.description !== undefined ? body.description : existing?.description;
  if (typeof rawDescription !== 'string' || !rawDescription.trim()) {
    throw createHttpError(400, 'Expense description is required.');
  }
  const description = rawDescription.trim();

  const rawAmount = body.amount !== undefined ? body.amount : existing?.amount;
  const amount = Number(rawAmount);
  if (!Number.isFinite(amount) || amount <= 0) {
    throw createHttpError(400, 'Expense amount must be greater than 0.');
  }
  const roundedAmount = Math.round(amount * 100) / 100;

  let date = existing?.date || new Date();
  if (body.date !== undefined) {
    const parsed = new Date(body.date);
    if (Number.isNaN(parsed.getTime())) {
      throw createHttpError(400, 'Invalid expense date.');
    }
    date = parsed;
  }

  const category =
    typeof body.category === 'string' && body.category.trim()
      ? body.category.trim()
      : existing?.category || 'Other';

  const splitType = body.splitType !== undefined ? body.splitType : existing?.splitType || 'equal';
  if (splitType !== 'equal' && splitType !== 'custom') {
    throw createHttpError(400, 'splitType must be either "equal" or "custom".');
  }

  let paidBy;
  let contributions;

  if (body.contributions !== undefined) {
    if (!Array.isArray(body.contributions) || body.contributions.length === 0) {
      throw createHttpError(400, 'At least one contributor is required.');
    }

    contributions = body.contributions.map((entry) => {
      const contribAmount = Number(entry?.amount);
      if (!entry?.memberId) {
        throw createHttpError(400, 'Each contributor must include a memberId.');
      }
      if (!Number.isFinite(contribAmount) || contribAmount <= 0) {
        throw createHttpError(400, 'Each contributor amount must be greater than 0.');
      }
      return {
        memberId: entry.memberId,
        amount: Math.round(contribAmount * 100) / 100,
      };
    });

    await ensurePeopleExist(contributions.map((c) => c.memberId));

    const totalContributedPaise = contributions.reduce(
      (sum, c) => sum + Math.round(c.amount * 100),
      0
    );
    const expenseAmountPaise = Math.round(roundedAmount * 100);
    if (totalContributedPaise !== expenseAmountPaise) {
      throw createHttpError(
        400,
        'Total contributions must equal the expense amount.'
      );
    }

    if (body.paidBy !== undefined) {
      await ensurePeopleExist([body.paidBy]);
      paidBy = body.paidBy;
    } else {
      paidBy = contributions[0].memberId;
    }
  } else {
    const rawPaidBy = body.paidBy !== undefined ? body.paidBy : existing?.paidBy;
    if (!rawPaidBy) {
      throw createHttpError(400, 'paidBy person ID is required.');
    }
    await ensurePeopleExist([rawPaidBy]);
    paidBy = rawPaidBy;

    // Keep single-contributor array in sync when edited via simple { description, amount, paidBy }
    if (
      !existing ||
      body.paidBy !== undefined ||
      body.amount !== undefined ||
      !Array.isArray(existing.contributions) ||
      existing.contributions.length <= 1
    ) {
      contributions = [{ memberId: paidBy, amount: roundedAmount }];
    } else {
      contributions = existing.contributions;
    }
  }

  let participants = [];
  if (body.participants !== undefined) {
    if (!Array.isArray(body.participants)) {
      throw createHttpError(400, 'participants must be an array of person IDs.');
    }
    if (body.participants.length > 0) {
      await ensurePeopleExist(body.participants);
    }
    participants = [...new Set(body.participants.map((id) => String(id)))];
  } else if (existing?.participants) {
    participants = existing.participants.map((id) => String(id));
  }

  if (splitType === 'custom' && participants.length === 0) {
    throw createHttpError(400, 'Custom split requires at least one selected participant.');
  }

  return {
    description,
    amount: roundedAmount,
    paidBy,
    date,
    category,
    splitType,
    contributions,
    participants,
  };
}

export async function getExpenses(_req, res, next) {
  try {
    const expenses = await Expense.find()
      .populate('paidBy', 'name')
      .sort({ date: -1, createdAt: -1 })
      .lean();
    res.status(200).json(expenses);
  } catch (error) {
    next(error);
  }
}

export async function createExpense(req, res, next) {
  try {
    const payload = await resolveExpenseInput(req.body || {});
    const created = await Expense.create(payload);
    const populated = await Expense.findById(created._id).populate('paidBy', 'name').lean();
    res.status(201).json(populated);
  } catch (error) {
    next(error);
  }
}

export async function updateExpense(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid expense ID.' });
    }

    const existing = await Expense.findById(id);
    if (!existing) {
      return res.status(404).json({ message: 'Expense not found.' });
    }

    const payload = await resolveExpenseInput(req.body || {}, existing);
    Object.assign(existing, payload);
    await existing.save();

    const populated = await Expense.findById(existing._id).populate('paidBy', 'name').lean();
    res.status(200).json(populated);
  } catch (error) {
    next(error);
  }
}

export async function deleteExpense(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid expense ID.' });
    }

    const deleted = await Expense.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ message: 'Expense not found.' });
    }

    res.status(200).json({
      message: 'Expense deleted.',
      deletedExpenseId: id,
    });
  } catch (error) {
    next(error);
  }
}
