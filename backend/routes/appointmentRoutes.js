const express = require('express');
const router = express.Router();
const appointmentController = require('../controllers/appointmentController');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateAppointment = require('../middleware/validateAppointment');

router.use(authGuard);

router.post('/', validateAppointment, appointmentController.createAppointment);
router.get('/my', appointmentController.getMyAppointments);
router.get('/booked-slots', appointmentController.getBookedSlots);
router.get(
  '/',
  authorize('doctor', 'admin'),
  appointmentController.getAllAppointments
);
router.patch('/:id/cancel', appointmentController.cancelAppointment);
router.patch(
  '/:id/status',
  authorize('doctor', 'admin'),
  appointmentController.updateAppointmentStatus
);

module.exports = router;
