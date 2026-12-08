const mongoose = require('mongoose');

const VALID_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
];

const doctorSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Doctor name is required'],
      trim: true,
      minlength: [2, 'Doctor name must be at least 2 characters'],
      maxlength: [120, 'Doctor name cannot exceed 120 characters'],
    },
    specialization: {
      type: String,
      required: [true, 'Specialization is required'],
      trim: true,
    },
    qualification: {
      type: String,
      trim: true,
      default: 'MBBS, MD',
    },
    experienceYears: {
      type: Number,
      min: [0, 'Experience cannot be negative'],
      default: 5,
    },
    consultationFee: {
      type: Number,
      required: [true, 'Consultation fee is required'],
      min: [0, 'Consultation fee cannot be negative'],
    },
    available: {
      type: Boolean,
      default: true,
    },
    availableSlots: {
      type: [String],
      enum: {
        values: VALID_SLOTS,
        message: 'Invalid clinic time slot',
      },
      default: VALID_SLOTS,
    },
    bio: {
      type: String,
      trim: true,
      maxlength: [500, 'Bio cannot exceed 500 characters'],
    },
  },
  { timestamps: true }
);

doctorSchema.index({ specialization: 1 });
doctorSchema.index({ available: 1 });

module.exports = mongoose.model('Doctor', doctorSchema);
