const EventEmitter = require('events');
const Appointment = require('../models/Appointment');

class ReminderEmitter extends EventEmitter {}

const reminderEmitter = new ReminderEmitter();

/**
 * Asynchronous listener for appointment reminder events.
 * Demonstrates non-blocking EventEmitter handling when an appointment is booked.
 */
reminderEmitter.on('appointment:booked', (payload) => {
  setImmediate(async () => {
    try {
      const { appointmentId, patientName, patientEmail, doctorName, date, slot, consultationType, fee } =
        payload;

      console.log(
        `[ReminderEvent] Appointment #${appointmentId} booked: Patient=${patientName} (${patientEmail}), Doctor=${doctorName}, Date=${date} at ${slot}, Type=${consultationType}, Fee=₹${fee}`
      );

      // Simulate asynchronous reminder dispatch and persist reminderSent flag
      await Appointment.findByIdAndUpdate(appointmentId, { reminderSent: true });
      console.log(`[ReminderEvent] Reminder dispatched & recorded for appointment #${appointmentId}`);
    } catch (err) {
      console.error(`[ReminderEvent] Failed to process reminder: ${err.message}`);
    }
  });
});

reminderEmitter.on('appointment:statusUpdated', (payload) => {
  setImmediate(() => {
    const { appointmentId, status, updatedBy } = payload;
    console.log(
      `[ReminderEvent] Appointment #${appointmentId} status changed to "${status}" by ${updatedBy}`
    );
  });
});

reminderEmitter.on('appointment:cancelled', (payload) => {
  setImmediate(() => {
    const { appointmentId, patientName, date, slot } = payload;
    console.log(
      `[ReminderEvent] Appointment #${appointmentId} cancelled by ${patientName} (${date} ${slot}). Slot is now released.`
    );
  });
});

module.exports = reminderEmitter;
