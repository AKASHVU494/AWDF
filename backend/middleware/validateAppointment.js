const mongoose = require('mongoose');
const { APPOINTMENT_SLOTS } = require('../models/Appointment');

/**
 * Validates incoming appointment creation payload before controller execution.
 */
const validateAppointment = (req, res, next) => {
  const body =
    req.body && typeof req.body === 'object' && !Array.isArray(req.body)
      ? req.body
      : {};
  const { doctorId, date, slot, consultationType, symptoms } = body;
  const errors = [];

  if (body !== req.body) {
    errors.push('Request body must be a JSON object.');
  }

  if (!doctorId || !mongoose.Types.ObjectId.isValid(doctorId)) {
    errors.push('A valid doctorId is required.');
  }

  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    errors.push('date is required in YYYY-MM-DD format.');
  } else {
    const parsed = new Date(`${date}T00:00:00.000Z`);
    if (
      Number.isNaN(parsed.getTime()) ||
      parsed.toISOString().slice(0, 10) !== date
    ) {
      errors.push('date is not a valid calendar date.');
    } else if (date < new Date().toISOString().slice(0, 10)) {
      errors.push('Appointment date cannot be in the past.');
    }
  }

  if (!slot || !APPOINTMENT_SLOTS.includes(slot)) {
    errors.push(
      `slot must be one of: ${APPOINTMENT_SLOTS.join(', ')}.`
    );
  }

  if (!consultationType || !['in-person', 'video'].includes(consultationType)) {
    errors.push('consultationType must be either "in-person" or "video".');
  }

  if (symptoms !== undefined && typeof symptoms !== 'string') {
    errors.push('symptoms must be a string.');
  } else if (typeof symptoms === 'string' && symptoms.length > 500) {
    errors.push('symptoms cannot exceed 500 characters.');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: errors.join(' '),
      errors,
    });
  }

  next();
};

module.exports = validateAppointment;
