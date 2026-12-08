import React, { useState, useEffect, useCallback } from 'react';
import { appointmentsAPI, doctorsAPI } from '../services/api';
import AppointmentCard from '../components/AppointmentCard';
import { useAuth } from '../context/AuthContext';

function DoctorPanel() {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [togglingDocId, setTogglingDocId] = useState(null);

  const loadPanelData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [apptRes, docRes] = await Promise.all([
        appointmentsAPI.getAllForDoctor(),
        doctorsAPI.getAll(),
      ]);
      setAppointments(apptRes.data?.appointments || []);
      const clinicDoctors = docRes.data?.doctors || [];
      setDoctors(
        user.role === 'doctor'
          ? clinicDoctors.filter(
              (doctor) => doctor._id === user.doctorProfile
            )
          : clinicDoctors
      );
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to load Doctor Panel data.'
      );
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadPanelData();
  }, [loadPanelData]);

  const handleStatusChange = async (appointmentId, nextStatus) => {
    setBusyId(appointmentId);
    setError('');
    setInfoMsg('');
    try {
      const res = await appointmentsAPI.updateStatus(appointmentId, nextStatus);
      const updated = res.data?.appointment;
      setAppointments((prev) =>
        prev.map((item) => (item._id === appointmentId ? updated : item))
      );
      setInfoMsg(`Appointment status updated to "${nextStatus}".`);
    } catch (err) {
      setError(
        err.response?.data?.message || 'Failed to update appointment status.'
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleAvailability = async (doctor) => {
    setTogglingDocId(doctor._id);
    setError('');
    setInfoMsg('');
    try {
      const res = await doctorsAPI.updateAvailability(
        doctor._id,
        !doctor.available
      );
      const updatedDoc = res.data?.doctor;
      setDoctors((prev) =>
        prev.map((d) => (d._id === doctor._id ? updatedDoc : d))
      );
      setInfoMsg(
        `${updatedDoc.name} marked as ${
          updatedDoc.available ? 'Available' : 'Unavailable'
        } (doctor cache invalidated).`
      );
    } catch (err) {
      setError(
        err.response?.data?.message || 'Failed to update doctor availability.'
      );
    } finally {
      setTogglingDocId(null);
    }
  };

  const counts = appointments.reduce(
    (acc, a) => {
      acc.total += 1;
      acc[a.status] = (acc[a.status] || 0) + 1;
      return acc;
    },
    { total: 0, booked: 0, confirmed: 0, completed: 0, cancelled: 0 }
  );

  const visibleAppointments =
    statusFilter === 'all'
      ? appointments
      : appointments.filter((a) => a.status === statusFilter);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Doctor Clinic Panel</h1>
          <p className="page-subtitle">
            Manage patient appointment statuses and clinic doctor availability.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={loadPanelData}
          disabled={loading}
        >
          Refresh Panel
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {user.role === 'doctor' && !user.doctorProfile && (
        <div className="alert alert-info">
          This doctor account has not been linked to a clinic doctor profile. Ask an administrator to link it in MongoDB Atlas.
        </div>
      )}
      {infoMsg && <div className="alert alert-success">{infoMsg}</div>}

      <div className="stats-row">
        <div className="stat-card">
          <div className="stat-value">{counts.total}</div>
          <div className="stat-label">Total Appointments</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{counts.booked}</div>
          <div className="stat-label">Booked (Pending)</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{counts.confirmed}</div>
          <div className="stat-label">Confirmed</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{counts.completed}</div>
          <div className="stat-label">Completed</div>
        </div>
      </div>

      <section className="card" style={{ marginBottom: 24 }}>
        <h2 style={{ marginTop: 0, fontSize: '1.1rem', marginBottom: 12 }}>
          Doctor Availability Controls (Invalidates Doctor Cache)
        </h2>
        <div className="doctors-grid">
          {doctors.map((doc) => (
            <div
              key={doc._id}
              style={{
                border: '1px solid #e2e8f0',
                borderRadius: 10,
                padding: 14,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 10,
              }}
            >
              <div>
                <div style={{ fontWeight: 600 }}>{doc.name}</div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  {doc.specialization}
                </div>
              </div>
              <button
                type="button"
                disabled={togglingDocId === doc._id}
                className={`btn btn-sm ${
                  doc.available ? 'btn-success' : 'btn-secondary'
                }`}
                onClick={() => handleToggleAvailability(doc)}
              >
                {togglingDocId === doc._id
                  ? 'Saving...'
                  : doc.available
                  ? 'Available'
                  : 'Unavailable'}
              </button>
            </div>
          ))}
        </div>
      </section>

      <div className="filter-bar">
        {['all', 'booked', 'confirmed', 'completed', 'cancelled'].map((st) => (
          <button
            key={st}
            type="button"
            className={`btn btn-sm ${
              statusFilter === st ? 'btn-primary' : 'btn-outline'
            }`}
            onClick={() => setStatusFilter(st)}
          >
            {st.charAt(0).toUpperCase() + st.slice(1)}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="card loading-box">Loading patient appointments...</div>
      ) : visibleAppointments.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 32 }}>
          No appointments in this category.
        </div>
      ) : (
        <div className="appointments-grid">
          {visibleAppointments.map((appointment) => (
            <AppointmentCard
              key={appointment._id}
              appointment={appointment}
              mode="doctor"
              onStatusChange={handleStatusChange}
              busyId={busyId}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default DoctorPanel;
