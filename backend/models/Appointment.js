const mongoose = require('mongoose');

const APPOINTMENT_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
];

const appointmentSchema = new mongoose.Schema(
  {
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Patient is required'],
    },
    doctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Doctor',
      required: [true, 'Doctor is required'],
    },
    date: {
      type: String,
      required: [true, 'Appointment date is required'],
      match: [/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format'],
    },
    slot: {
      type: String,
      required: [true, 'Appointment slot is required'],
      enum: {
        values: APPOINTMENT_SLOTS,
        message: 'Slot must be one of the clinic hours between 09:00 and 12:30',
      },
    },
    consultationType: {
      type: String,
      required: [true, 'Consultation type is required'],
      enum: {
        values: ['in-person', 'video'],
        message: 'Consultation type must be in-person or video',
      },
    },
    fee: {
      type: Number,
      required: [true, 'Calculated consultation fee is required'],
      min: [0, 'Fee cannot be negative'],
    },
    status: {
      type: String,
      enum: {
        values: ['booked', 'confirmed', 'completed', 'cancelled'],
        message: 'Status must be booked, confirmed, completed, or cancelled',
      },
      default: 'booked',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    symptoms: {
      type: String,
      trim: true,
      maxlength: [500, 'Symptoms/notes cannot exceed 500 characters'],
      default: '',
    },
    reminderSent: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

// Prevent duplicate active bookings for the same doctor, date, and slot
appointmentSchema.index(
  { doctor: 1, date: 1, slot: 1 },
  {
    unique: true,
    partialFilterExpression: { isActive: { $eq: true } },
  }
);
appointmentSchema.index({ patient: 1, date: -1 });
appointmentSchema.index({ doctor: 1, date: 1 });

appointmentSchema.pre('save', function (next) {
  this.isActive = this.status !== 'cancelled';
  next();
});

module.exports = mongoose.model('Appointment', appointmentSchema);
module.exports.APPOINTMENT_SLOTS = APPOINTMENT_SLOTS;
