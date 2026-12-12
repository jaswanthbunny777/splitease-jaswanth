import mongoose from 'mongoose';

const settlementPaymentSchema = new mongoose.Schema(
  {
    fromId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Person',
      required: true,
    },
    toId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Person',
      required: true,
    },
    amount: {
      type: Number,
      required: true,
      validate: {
        validator: (value) => Number.isFinite(value) && value > 0,
        message: 'Settlement amount must be greater than 0.',
      },
    },
    date: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

const groupStateSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'default',
      unique: true,
    },
    groupName: {
      type: String,
      trim: true,
      default: '',
    },
    settlementPayments: {
      type: [settlementPaymentSchema],
      default: [],
    },
  },
  { timestamps: true }
);

const GroupState = mongoose.model('GroupState', groupStateSchema);

export default GroupState;
