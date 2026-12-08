const Doctor = require('../models/Doctor');
const {
  getCachedDoctorsList,
  setCachedDoctorsList,
  getCachedDoctorById,
  setCachedDoctorById,
  invalidateDoctorCache,
} = require('../services/cacheService');

exports.getDoctors = async (req, res, next) => {
  try {
    const { specialization, available } = req.query;
    const cacheKey = `spec=${specialization || 'all'}:avail=${
      available ?? 'all'
    }`;

    const cached = getCachedDoctorsList(cacheKey);
    if (cached) {
      res.set('X-Cache', 'HIT');
      return res.status(200).json({
        success: true,
        count: cached.length,
        doctors: cached,
      });
    }

    const filter = {};
    if (specialization) {
      filter.specialization = { $regex: specialization, $options: 'i' };
    }
    if (available === 'true' || available === 'false') {
      filter.available = available === 'true';
    }

    const doctors = await Doctor.find(filter)
      .sort({ available: -1, name: 1 })
      .lean();

    setCachedDoctorsList(cacheKey, doctors);
    res.set('X-Cache', 'MISS');

    res.status(200).json({
      success: true,
      count: doctors.length,
      doctors,
    });
  } catch (error) {
    next(error);
  }
};

exports.getDoctorById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const cached = getCachedDoctorById(id);
    if (cached) {
      res.set('X-Cache', 'HIT');
      return res.status(200).json({
        success: true,
        doctor: cached,
      });
    }

    const doctor = await Doctor.findById(id).lean();
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found.',
      });
    }

    setCachedDoctorById(id, doctor);
    res.set('X-Cache', 'MISS');

    res.status(200).json({
      success: true,
      doctor,
    });
  } catch (error) {
    next(error);
  }
};

exports.createDoctor = async (req, res, next) => {
  try {
    const doctor = await Doctor.create(req.body);
    invalidateDoctorCache();

    res.status(201).json({
      success: true,
      message: 'Doctor created and cache invalidated.',
      doctor,
    });
  } catch (error) {
    next(error);
  }
};

exports.updateDoctor = async (req, res, next) => {
  try {
    const allowedFields = [
      'name',
      'specialization',
      'qualification',
      'experienceYears',
      'consultationFee',
      'available',
      'availableSlots',
      'bio',
    ];
    const body =
      req.body && typeof req.body === 'object' && !Array.isArray(req.body)
        ? req.body
        : {};
    const updates = Object.fromEntries(
      Object.entries(body).filter(([field]) => allowedFields.includes(field))
    );
    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Provide at least one valid doctor field to update.',
      });
    }

    const doctor = await Doctor.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found.',
      });
    }

    invalidateDoctorCache(req.params.id);

    res.status(200).json({
      success: true,
      message: 'Doctor updated and cache invalidated.',
      doctor,
    });
  } catch (error) {
    next(error);
  }
};

exports.updateDoctorAvailability = async (req, res, next) => {
  try {
    const { available } =
      req.body && typeof req.body === 'object' && !Array.isArray(req.body)
        ? req.body
        : {};
    if (typeof available !== 'boolean') {
      return res.status(400).json({
        success: false,
        message: 'available must be a boolean.',
      });
    }

    if (
      req.user.role === 'doctor' &&
      (!req.user.doctorProfile ||
        req.user.doctorProfile.toString() !== req.params.id)
    ) {
      return res.status(403).json({
        success: false,
        message: 'Doctors may only update availability for their linked profile.',
      });
    }

    const doctor = await Doctor.findByIdAndUpdate(
      req.params.id,
      { available },
      { new: true, runValidators: true }
    );

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found.',
      });
    }

    invalidateDoctorCache(req.params.id);

    res.status(200).json({
      success: true,
      message: 'Doctor availability updated and cache invalidated.',
      doctor,
    });
  } catch (error) {
    next(error);
  }
};
