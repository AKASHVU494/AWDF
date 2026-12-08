import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { appointmentsAPI } from '../services/api';
import AppointmentCard from '../components/AppointmentCard';

function MyAppointmentsPage() {
  const [appointments, setAppointments] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMsg, setActionMsg] = useState('');
  const [busyId, setBusyId] = useState(null);

  const loadAppointments = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await appointmentsAPI.getMy();
      setAppointments(res.data?.appointments || []);
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to load your appointments.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAppointments();
  }, [loadAppointments]);

  const handleCancel = async (appointmentId) => {
    setBusyId(appointmentId);
    setError('');
    setActionMsg('');
    try {
      const res = await appointmentsAPI.cancel(appointmentId);
      const updated = res.data?.appointment;
      setAppointments((prev) =>
        prev.map((item) => (item._id === appointmentId ? updated : item))
      );
      setActionMsg('Appointment cancelled and slot released.');
    } catch (err) {
      setError(
        err.response?.data?.message || 'Failed to cancel the appointment.'
      );
    } finally {
      setBusyId(null);
    }
  };

  const filteredAppointments = appointments.filter((appt) => {
    if (filter === 'all') return true;
    if (filter === 'active') {
      return appt.status === 'booked' || appt.status === 'confirmed';
    }
    return appt.status === filter;
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Appointments</h1>
          <p className="page-subtitle">
            Track upcoming clinic visits, consultation fees, and cancel appointments if needed.
          </p>
        </div>
        <Link to="/book" className="btn btn-primary btn-sm">
          + Book New Appointment
        </Link>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {actionMsg && <div className="alert alert-success">{actionMsg}</div>}

      <div className="filter-bar">
        {[
          { key: 'all', label: 'All' },
          { key: 'active', label: 'Active' },
          { key: 'completed', label: 'Completed' },
          { key: 'cancelled', label: 'Cancelled' },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            className={`btn btn-sm ${
              filter === tab.key ? 'btn-primary' : 'btn-outline'
            }`}
            onClick={() => setFilter(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="card loading-box">Loading your appointments...</div>
      ) : filteredAppointments.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 36 }}>
          <h3 style={{ marginTop: 0 }}>No appointments found</h3>
          <p style={{ color: 'var(--text-muted)' }}>
            {filter === 'all'
              ? 'You have not booked any clinic appointments yet.'
              : `No ${filter} appointments to display.`}
          </p>
          <Link to="/book" className="btn btn-primary btn-sm">
            Book Your First Slot
          </Link>
        </div>
      ) : (
        <div className="appointments-grid">
          {filteredAppointments.map((appointment) => (
            <AppointmentCard
              key={appointment._id}
              appointment={appointment}
              mode="patient"
              onCancel={handleCancel}
              busyId={busyId}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default MyAppointmentsPage;
