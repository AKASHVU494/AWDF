const mongoose = require('mongoose');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const reminderEmitter = require('../services/reminderEmitter');

const calculateConsultationFee = (baseFee, consultationType) => {
  if (consultationType === 'video') {
    return Math.round(baseFee * 0.8);
  }
  return Math.round(baseFee);
};
exports.calculateConsultationFee = calculateConsultationFee;

exports.createAppointment = async (req, res, next) => {
  try {
    const { doctorId, date, slot, consultationType, symptoms } = req.body;

    const doctor = await Doctor.findById(doctorId);
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Selected doctor was not found.',
      });
    }

    if (!doctor.available) {
      return res.status(400).json({
        success: false,
        message: `${doctor.name} is currently unavailable for appointments.`,
      });
    }

    if (
      Array.isArray(doctor.availableSlots) &&
      doctor.availableSlots.length > 0 &&
      !doctor.availableSlots.includes(slot)
    ) {
      return res.status(400).json({
        success: false,
        message: `Slot ${slot} is not offered by ${doctor.name}.`,
      });
    }

    // Prevent duplicate active bookings for the same doctor, date, and slot
    const existingBooking = await Appointment.findOne({
      doctor: doctorId,
      date,
      slot,
      isActive: true,
    });

    if (existingBooking) {
      return res.status(409).json({
        success: false,
        message: `Slot ${slot} on ${date} with ${doctor.name} is already booked.`,
      });
    }

    const fee = calculateConsultationFee(
      doctor.consultationFee,
      consultationType
    );

    const appointment = await Appointment.create({
      patient: req.user._id,
      doctor: doctor._id,
      date,
      slot,
      consultationType,
      fee,
      status: 'booked',
      isActive: true,
      symptoms: symptoms ? symptoms.trim() : '',
    });

    const populated = await Appointment.findById(appointment._id)
      .populate('doctor', 'name specialization qualification consultationFee')
      .populate('patient', 'name email phone');

    // Emit asynchronous appointment reminder event
    reminderEmitter.emit('appointment:booked', {
      appointmentId: appointment._id.toString(),
      patientName: req.user.name,
      patientEmail: req.user.email,
      doctorName: doctor.name,
      date,
      slot,
      consultationType,
      fee,
    });

    res.status(201).json({
      success: true,
      message: 'Appointment booked successfully.',
      appointment: populated,
    });
  } catch (error) {
    next(error);
  }
};

exports.getMyAppointments = async (req, res, next) => {
  try {
    const appointments = await Appointment.find({ patient: req.user._id })
      .populate('doctor', 'name specialization qualification consultationFee')
      .populate('patient', 'name email phone')
      .sort({ date: -1, slot: 1, createdAt: -1 });

    res.status(200).json({
      success: true,
      count: appointments.length,
      appointments,
    });
  } catch (error) {
    next(error);
  }
};

exports.getAllAppointments = async (req, res, next) => {
  try {
    const filter = {};
    if (req.user.role === 'doctor') {
      if (!req.user.doctorProfile) {
        return res.status(403).json({
          success: false,
          message: 'This doctor account is not linked to a clinic doctor profile.',
        });
      }
      filter.doctor = req.user.doctorProfile;
    } else if (req.query.doctorId && mongoose.Types.ObjectId.isValid(req.query.doctorId)) {
      filter.doctor = req.query.doctorId;
    }

    if (req.query.status) {
      filter.status = req.query.status;
    }

    const appointments = await Appointment.find(filter)
      .populate('doctor', 'name specialization qualification consultationFee')
      .populate('patient', 'name email phone')
      .sort({ date: 1, slot: 1, createdAt: -1 });

    res.status(200).json({
      success: true,
      count: appointments.length,
      appointments,
    });
  } catch (error) {
    next(error);
  }
};

exports.getBookedSlots = async (req, res, next) => {
  try {
    const { doctorId, date } = req.query;
    const parsedDate =
      typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)
        ? new Date(`${date}T00:00:00.000Z`)
        : null;
    if (
      !doctorId ||
      !mongoose.Types.ObjectId.isValid(doctorId) ||
      !parsedDate ||
      Number.isNaN(parsedDate.getTime()) ||
      parsedDate.toISOString().slice(0, 10) !== date
    ) {
      return res.status(400).json({
        success: false,
        message: 'Valid doctorId and calendar date (YYYY-MM-DD) query parameters are required.',
      });
    }

    const activeBookings = await Appointment.find({
      doctor: doctorId,
      date,
      isActive: true,
    }).select('slot -_id');

    res.status(200).json({
      success: true,
      bookedSlots: activeBookings.map((b) => b.slot),
    });
  } catch (error) {
    next(error);
  }
};

exports.cancelAppointment = async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found.',
      });
    }

    const isOwner = appointment.patient.toString() === req.user._id.toString();
    const isStaff = req.user.role === 'doctor' || req.user.role === 'admin';
    if (
      req.user.role === 'doctor' &&
      (!req.user.doctorProfile ||
        appointment.doctor.toString() !== req.user.doctorProfile.toString())
    ) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to manage this doctor’s appointment.',
      });
    }

    if (!isOwner && !isStaff) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to cancel this appointment.',
      });
    }

    if (appointment.status === 'cancelled') {
      return res.status(400).json({
        success: false,
        message: 'Appointment is already cancelled.',
      });
    }

    if (appointment.status === 'completed') {
      return res.status(400).json({
        success: false,
        message: 'Completed appointments cannot be cancelled.',
      });
    }

    appointment.status = 'cancelled';
    appointment.isActive = false;
    await appointment.save();

    const populated = await Appointment.findById(appointment._id)
      .populate('doctor', 'name specialization qualification consultationFee')
      .populate('patient', 'name email phone');

    reminderEmitter.emit('appointment:cancelled', {
      appointmentId: appointment._id.toString(),
      patientName: populated.patient?.name || req.user.name,
      date: appointment.date,
      slot: appointment.slot,
    });

    res.status(200).json({
      success: true,
      message: 'Appointment cancelled successfully.',
      appointment: populated,
    });
  } catch (error) {
    next(error);
  }
};

exports.updateAppointmentStatus = async (req, res, next) => {
  try {
    const { status } =
      req.body && typeof req.body === 'object' && !Array.isArray(req.body)
        ? req.body
        : {};
    const allowedStatuses = ['booked', 'confirmed', 'completed', 'cancelled'];

    if (!status || !allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Status must be one of: ${allowedStatuses.join(', ')}.`,
      });
    }

    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found.',
      });
    }

    if (
      req.user.role === 'doctor' &&
      (!req.user.doctorProfile ||
        appointment.doctor.toString() !== req.user.doctorProfile.toString())
    ) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to update this doctor’s appointment.',
      });
    }

    const transitions = {
      booked: ['confirmed', 'cancelled'],
      confirmed: ['completed', 'cancelled'],
      completed: [],
      cancelled: [],
    };
    if (!transitions[appointment.status].includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot change appointment from ${appointment.status} to ${status}.`,
      });
    }

    appointment.status = status;
    appointment.isActive = status !== 'cancelled';
    await appointment.save();

    const populated = await Appointment.findById(appointment._id)
      .populate('doctor', 'name specialization qualification consultationFee')
      .populate('patient', 'name email phone');

    reminderEmitter.emit('appointment:statusUpdated', {
      appointmentId: appointment._id.toString(),
      status,
      updatedBy: req.user.name,
    });

    res.status(200).json({
      success: true,
      message: `Appointment status updated to ${status}.`,
      appointment: populated,
    });
  } catch (error) {
    next(error);
  }
};
