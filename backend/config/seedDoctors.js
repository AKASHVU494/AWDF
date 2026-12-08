const Doctor = require('../models/Doctor');
const { invalidateDoctorCache } = require('../services/cacheService');

const DEFAULT_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
];

const SEED_DOCTORS = [
  {
    name: 'Dr. Ananya Sharma',
    specialization: 'General Medicine',
    qualification: 'MBBS, MD (Internal Medicine)',
    experienceYears: 11,
    consultationFee: 600,
    available: true,
    availableSlots: DEFAULT_SLOTS,
    bio: 'Senior primary care physician specializing in preventive care, acute illnesses, and chronic lifestyle conditions.',
  },
  {
    name: 'Dr. Vikram Mehta',
    specialization: 'Cardiology',
    qualification: 'MBBS, MD, DM (Cardiology)',
    experienceYears: 15,
    consultationFee: 1200,
    available: true,
    availableSlots: DEFAULT_SLOTS,
    bio: 'Consultant cardiologist focused on hypertension management, ECG evaluation, and cardiac risk screening.',
  },
  {
    name: 'Dr. Priya Nair',
    specialization: 'Dermatology',
    qualification: 'MBBS, MD (Dermatology)',
    experienceYears: 8,
    consultationFee: 750,
    available: true,
    availableSlots: DEFAULT_SLOTS,
    bio: 'Clinical dermatologist treating skin allergies, eczema, acne, and pediatric dermatological concerns.',
  },
  {
    name: 'Dr. Rajesh Kulkarni',
    specialization: 'Orthopedics',
    qualification: 'MBBS, MS (Orthopedics)',
    experienceYears: 14,
    consultationFee: 950,
    available: false,
    availableSlots: DEFAULT_SLOTS,
    bio: 'Orthopedic specialist currently on surgical leave and temporarily unavailable for new clinic slots.',
  },
];

/**
 * Seeds at least 3 doctors (including 1 unavailable doctor) if the doctors collection is empty.
 */
const seedDoctors = async () => {
  const existingCount = await Doctor.countDocuments();
  if (existingCount > 0) {
    return { seeded: false, count: existingCount };
  }

  const created = await Doctor.insertMany(SEED_DOCTORS);
  invalidateDoctorCache();
  console.log(`Seeded ${created.length} doctors (including 1 unavailable doctor).`);
  return { seeded: true, count: created.length };
};

module.exports = { seedDoctors, DEFAULT_SLOTS, SEED_DOCTORS };
