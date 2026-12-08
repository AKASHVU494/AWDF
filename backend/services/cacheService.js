const NodeCache = require('node-cache');

// TTL: 60 seconds as required
const doctorCache = new NodeCache({ stdTTL: 60, checkperiod: 15 });

const DOCTORS_LIST_PREFIX = 'doctors:list:';
const DOCTOR_DETAIL_PREFIX = 'doctors:detail:';

const getCachedDoctorsList = (keySuffix = 'all') => {
  return doctorCache.get(`${DOCTORS_LIST_PREFIX}${keySuffix}`);
};

const setCachedDoctorsList = (keySuffix = 'all', data) => {
  return doctorCache.set(`${DOCTORS_LIST_PREFIX}${keySuffix}`, data);
};

const getCachedDoctorById = (id) => {
  return doctorCache.get(`${DOCTOR_DETAIL_PREFIX}${id}`);
};

const setCachedDoctorById = (id, data) => {
  return doctorCache.set(`${DOCTOR_DETAIL_PREFIX}${id}`, data);
};

/**
 * Invalidate all doctor-related cache entries whenever doctor data changes.
 */
const invalidateDoctorCache = (doctorId = null) => {
  const keys = doctorCache.keys();
  const keysToDelete = keys.filter(
    (k) =>
      k.startsWith(DOCTORS_LIST_PREFIX) ||
      (doctorId ? k === `${DOCTOR_DETAIL_PREFIX}${doctorId}` : k.startsWith(DOCTOR_DETAIL_PREFIX))
  );
  if (keysToDelete.length > 0) {
    doctorCache.del(keysToDelete);
  }
  return keysToDelete.length;
};

module.exports = {
  doctorCache,
  getCachedDoctorsList,
  setCachedDoctorsList,
  getCachedDoctorById,
  setCachedDoctorById,
  invalidateDoctorCache,
};
