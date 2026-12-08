const express = require('express');
const router = express.Router();
const doctorController = require('../controllers/doctorController');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');

router.get('/', doctorController.getDoctors);
router.get('/:id', doctorController.getDoctorById);

router.post(
  '/',
  authGuard,
  authorize('admin'),
  doctorController.createDoctor
);
router.put(
  '/:id',
  authGuard,
  authorize('admin'),
  doctorController.updateDoctor
);
router.patch(
  '/:id/availability',
  authGuard,
  authorize('doctor', 'admin'),
  doctorController.updateDoctorAvailability
);

module.exports = router;
