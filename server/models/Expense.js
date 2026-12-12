import mongoose from 'mongoose';

const contributionSchema = new mongoose.Schema(
  {
    memberId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Person',
      required: true,
    },
    amount: {
      type: Number,
      required: true,
      validate: {
        validator: (value) => Number.isFinite(value) && value > 0,
        message: 'Contribution amount must be greater than 0.',
      },
    },
  },
  { _id: false }
);

const expenseSchema = new mongoose.Schema(
  {
    description: {
      type: String,
      required: [true, 'Expense description is required.'],
      trim: true,
      minlength: [1, 'Expense description cannot be empty.'],
      maxlength: [160, 'Expense description cannot exceed 160 characters.'],
    },
    amount: {
      type: Number,
      required: [true, 'Expense amount is required.'],
      validate: {
        validator: (value) => Number.isFinite(value) && value > 0,
        message: 'Expense amount must be greater than 0.',
      },
    },
    paidBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Person',
      required: [true, 'paidBy person ID is required.'],
    },
    date: {
      type: Date,
      default: Date.now,
    },
    category: {
      type: String,
      trim: true,
      default: 'Other',
    },
    splitType: {
      type: String,
      enum: ['equal', 'custom'],
      default: 'equal',
    },
    contributions: {
      type: [contributionSchema],
      default: undefined,
    },
    participants: {
      type: [
        {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'Person',
        },
      ],
      default: undefined,
    },
  },
  {
    timestamps: true,
  }
);

const Expense = mongoose.model('Expense', expenseSchema);

export default Expense;
