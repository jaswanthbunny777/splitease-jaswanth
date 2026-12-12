import mongoose from 'mongoose';

const personSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Person name is required.'],
      trim: true,
      minlength: [1, 'Person name cannot be empty.'],
      maxlength: [80, 'Person name cannot exceed 80 characters.'],
    },
    normalizedName: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      select: false,
    },
  },
  {
    timestamps: true,
  }
);

personSchema.pre('validate', function normalizePersonName(next) {
  if (typeof this.name === 'string') {
    const trimmed = this.name.trim();
    this.name = trimmed;
    this.normalizedName = trimmed.toLowerCase();
  }
  next();
});

const Person = mongoose.model('Person', personSchema);

export default Person;
