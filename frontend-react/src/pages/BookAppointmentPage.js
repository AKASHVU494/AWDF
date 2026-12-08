import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { doctorsAPI, appointmentsAPI } from '../services/api';

const CLINIC_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
];

function getTodayDateString() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().split('T')[0];
}

function BookAppointmentPage() {
  const navigate = useNavigate();
  const [doctors, setDoctors] = useState([]);
  const [cacheHeader, setCacheHeader] = useState('');
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [doctorsError, setDoctorsError] = useState('');

  const [selectedDoctorId, setSelectedDoctorId] = useState('');
  const [date, setDate] = useState(getTodayDateString());
  const [slot, setSlot] = useState('');
  const [consultationType, setConsultationType] = useState('in-person');
  const [symptoms, setSymptoms] = useState('');

  const [bookedSlots, setBookedSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [slotsError, setSlotsError] = useState('');

  const [formError, setFormError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchDoctors = useCallback(async () => {
    setLoadingDoctors(true);
    setDoctorsError('');
    try {
      const res = await doctorsAPI.getAll();
      const list = res.data?.doctors || [];
      setDoctors(list);
      const xCache = res.headers['x-cache'] || '';
      setCacheHeader(xCache);

      if (!selectedDoctorId) {
        const firstAvailable = list.find((d) => d.available);
        if (firstAvailable) {
          setSelectedDoctorId(firstAvailable._id);
        }
      }
    } catch (err) {
      setDoctorsError(
        err.response?.data?.message || 'Failed to load doctors from clinic server.'
      );
    } finally {
      setLoadingDoctors(false);
    }
  }, [selectedDoctorId]);

  useEffect(() => {
    fetchDoctors();
  }, [fetchDoctors]);

  const fetchBookedSlots = useCallback(async () => {
    if (!selectedDoctorId || !date) {
      setBookedSlots([]);
      setSlotsError('');
      return;
    }
    setLoadingSlots(true);
    setSlotsError('');
    try {
      const res = await appointmentsAPI.getBookedSlots(selectedDoctorId, date);
      setBookedSlots(res.data?.bookedSlots || []);
    } catch (err) {
      setBookedSlots([]);
      setSlotsError(
        err.response?.data?.message || 'Unable to check slot availability.'
      );
    } finally {
      setLoadingSlots(false);
    }
  }, [selectedDoctorId, date]);

  useEffect(() => {
    fetchBookedSlots();
  }, [fetchBookedSlots]);

  const selectedDoctor = doctors.find((d) => d._id === selectedDoctorId) || null;

  const calculatedFee = selectedDoctor
    ? consultationType === 'video'
      ? Math.round(selectedDoctor.consultationFee * 0.8)
      : Math.round(selectedDoctor.consultationFee)
    : 0;

  const handleDoctorSelect = (doc) => {
    if (!doc.available) return;
    setSelectedDoctorId(doc._id);
    setSlot('');
    setFormError('');
    setSuccessMsg('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setSuccessMsg('');

    if (!selectedDoctor) {
      setFormError('Please select an available doctor.');
      return;
    }
    if (!selectedDoctor.available) {
      setFormError('Selected doctor is currently unavailable.');
      return;
    }
    if (!date) {
      setFormError('Please choose an appointment date.');
      return;
    }
    if (!slot) {
      setFormError('Please select a clinic time slot.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await appointmentsAPI.create({
        doctorId: selectedDoctor._id,
        date,
        slot,
        consultationType,
        symptoms: symptoms.trim(),
      });
      const booked = res.data?.appointment;
      setSuccessMsg(
        `Appointment confirmed with ${selectedDoctor.name} on ${booked?.date || date} at ${booked?.slot || slot} (Fee: ₹${booked?.fee ?? calculatedFee}).`
      );
      setSlot('');
      setSymptoms('');
      await fetchBookedSlots();
    } catch (err) {
      if (err.response?.status === 409) {
        setFormError(
          err.response?.data?.message ||
            'This slot was just booked by another patient (409 Conflict). Please select a different slot.'
        );
        await fetchBookedSlots();
      } else {
        setFormError(
          err.response?.data?.message || 'Unable to book appointment. Please try again.'
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Book a Clinic Appointment</h1>
          <p className="page-subtitle">
            Select an available specialist, date, consultation mode, and 30-minute clinic slot.
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {cacheHeader && (
            <span className="cache-badge" title="Doctor directory cache status">
              X-Cache: {cacheHeader}
            </span>
          )}
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={fetchDoctors}
            disabled={loadingDoctors}
          >
            Refresh Doctors
          </button>
        </div>
      </div>

      {doctorsError && <div className="alert alert-error">{doctorsError}</div>}

      <div className="booking-layout">
        <section>
          <h2 style={{ marginTop: 0, fontSize: '1.15rem', marginBottom: 14 }}>
            1. Choose a Doctor
          </h2>

          {loadingDoctors ? (
            <div className="card loading-box">Loading clinic doctors...</div>
          ) : doctors.length === 0 ? (
            <div className="card">No doctors available in the clinic directory.</div>
          ) : (
            <div className="doctors-grid">
              {doctors.map((doc) => {
                const isSelected = doc._id === selectedDoctorId;
                return (
                  <div
                    key={doc._id}
                    role="button"
                    tabIndex={doc.available ? 0 : -1}
                    onClick={() => handleDoctorSelect(doc)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleDoctorSelect(doc);
                      }
                    }}
                    className={`doctor-card ${
                      doc.available ? 'selectable' : 'unavailable'
                    } ${isSelected ? 'selected' : ''}`}
                  >
                    <div>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'flex-start',
                          gap: 8,
                        }}
                      >
                        <h3 style={{ margin: 0, fontSize: '1.05rem' }}>{doc.name}</h3>
                        <span
                          className={`badge ${
                            doc.available ? 'badge-available' : 'badge-unavailable'
                          }`}
                        >
                          {doc.available ? 'Available' : 'Unavailable'}
                        </span>
                      </div>
                      <div
                        style={{
                          color: 'var(--primary-dark)',
                          fontWeight: 600,
                          fontSize: '0.88rem',
                          marginTop: 4,
                        }}
                      >
                        {doc.specialization}
                      </div>
                      <div
                        style={{
                          color: 'var(--text-muted)',
                          fontSize: '0.82rem',
                          marginTop: 4,
                        }}
                      >
                        {doc.qualification} • {doc.experienceYears} yrs exp
                      </div>
                      {doc.bio && (
                        <p
                          style={{
                            margin: '8px 0 0',
                            fontSize: '0.84rem',
                            color: 'var(--text-muted)',
                            lineHeight: 1.4,
                          }}
                        >
                          {doc.bio}
                        </p>
                      )}
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        borderTop: '1px solid #e2e8f0',
                        paddingTop: 10,
                        fontSize: '0.88rem',
                      }}
                    >
                      <span>
                        In-person: <strong>₹{doc.consultationFee}</strong>
                      </span>
                      <span style={{ color: 'var(--text-muted)' }}>
                        Video: <strong>₹{Math.round(doc.consultationFee * 0.8)}</strong>
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="card">
          <h2 style={{ marginTop: 0, fontSize: '1.15rem', marginBottom: 16 }}>
            2. Appointment Details
          </h2>

          {formError && <div className="alert alert-error">{formError}</div>}
          {slotsError && <div className="alert alert-error">{slotsError}</div>}
          {successMsg && (
            <div className="alert alert-success">
              <div>{successMsg}</div>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                style={{ marginTop: 10 }}
                onClick={() => navigate('/my-appointments')}
              >
                View My Appointments
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label className="form-label">Selected Doctor</label>
              <div
                className="form-control"
                style={{ background: '#f8fafc', fontWeight: 600 }}
              >
                {selectedDoctor
                  ? `${selectedDoctor.name} (${selectedDoctor.specialization})`
                  : 'Select an available doctor from the list'}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="appointment-date">
                Appointment Date
              </label>
              <input
                id="appointment-date"
                type="date"
                className="form-control"
                min={getTodayDateString()}
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  setSlot('');
                  setFormError('');
                }}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Consultation Type</label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <button
                  type="button"
                  className={`slot-btn ${
                    consultationType === 'in-person' ? 'active' : ''
                  }`}
                  onClick={() => setConsultationType('in-person')}
                >
                  In-Person (100%)
                </button>
                <button
                  type="button"
                  className={`slot-btn ${
                    consultationType === 'video' ? 'active' : ''
                  }`}
                  onClick={() => setConsultationType('video')}
                >
                  Video Call (80%)
                </button>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">
                Select Time Slot {loadingSlots ? '(checking availability...)' : ''}
              </label>
              <div className="slots-grid">
                {(selectedDoctor?.availableSlots?.length
                  ? selectedDoctor.availableSlots
                  : CLINIC_SLOTS
                ).map((s) => {
                  const isBooked = bookedSlots.includes(s);
                  return (
                    <button
                      key={s}
                      type="button"
                      disabled={isBooked || !selectedDoctor}
                      className={`slot-btn ${slot === s ? 'active' : ''}`}
                      onClick={() => {
                        setSlot(s);
                        setFormError('');
                      }}
                      title={isBooked ? 'Already booked' : `Select ${s}`}
                    >
                      {s}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="symptoms">
                Symptoms / Reason for Visit (Optional)
              </label>
              <textarea
                id="symptoms"
                rows="3"
                className="form-control"
                placeholder="Briefly describe symptoms or consultation reason..."
                maxLength={500}
                value={symptoms}
                onChange={(e) => setSymptoms(e.target.value)}
              />
            </div>

            {selectedDoctor && (
              <div className="fee-summary">
                <div className="fee-row">
                  <span>Base Consultation Fee</span>
                  <span>₹{selectedDoctor.consultationFee}</span>
                </div>
                <div className="fee-row">
                  <span>Consultation Mode</span>
                  <span>
                    {consultationType === 'video'
                      ? 'Video (80% of base fee)'
                      : 'In-Person (100% of base fee)'}
                  </span>
                </div>
                <div className="fee-total">
                  <span>Payable Total</span>
                  <span>₹{calculatedFee}</span>
                </div>
              </div>
            )}

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%' }}
              disabled={submitting || !selectedDoctor || !selectedDoctor.available}
            >
              {submitting ? 'Booking Appointment...' : 'Confirm Appointment'}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}

export default BookAppointmentPage;
