import React from 'react';

function AppointmentCard({
  appointment,
  mode = 'patient',
  onCancel,
  onStatusChange,
  busyId = null,
}) {
  const isBusy = busyId === appointment._id;
  const doctorName = appointment.doctor?.name || 'Assigned Doctor';
  const specialization = appointment.doctor?.specialization || '';
  const patientName = appointment.patient?.name || 'Patient';
  const patientEmail = appointment.patient?.email || '';

  const canCancel =
    appointment.status === 'booked' || appointment.status === 'confirmed';

  return (
    <article className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
        <div>
          <h3 style={{ margin: 0, fontSize: '1.08rem' }}>
            {mode === 'doctor' ? patientName : doctorName}
          </h3>
          <p style={{ margin: '4px 0 0', fontSize: '0.88rem', color: 'var(--text-muted)' }}>
            {mode === 'doctor'
              ? `${patientEmail}${doctorName ? ` • ${doctorName}` : ''}`
              : specialization}
          </p>
        </div>

        <span className={`badge badge-${appointment.status}`}>
          {appointment.status}
        </span>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 10,
          background: '#f8fafc',
          padding: 12,
          borderRadius: 8,
          fontSize: '0.88rem',
        }}
      >
        <div>
          <div style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>Date</div>
          <strong>{appointment.date}</strong>
        </div>
        <div>
          <div style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>Time Slot</div>
          <strong>{appointment.slot}</strong>
        </div>
        <div>
          <div style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>Consultation</div>
          <span className={`badge badge-${appointment.consultationType}`}>
            {appointment.consultationType}
          </span>
        </div>
        <div>
          <div style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>Fee</div>
          <strong>₹{appointment.fee}</strong>
        </div>
      </div>

      {appointment.symptoms && (
        <div style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
          <strong style={{ color: 'var(--text)' }}>Notes:</strong> {appointment.symptoms}
        </div>
      )}

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 8,
          flexWrap: 'wrap',
          marginTop: 'auto',
          paddingTop: 6,
        }}
      >
        <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
          Reminder: {appointment.reminderSent ? 'Dispatched' : 'Queued'}
        </span>

        {mode === 'patient' && canCancel && onCancel && (
          <button
            type="button"
            className="btn btn-danger btn-sm"
            disabled={isBusy}
            onClick={() => onCancel(appointment._id)}
          >
            {isBusy ? 'Cancelling...' : 'Cancel Appointment'}
          </button>
        )}

        {mode === 'doctor' && onStatusChange && (
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {appointment.status === 'booked' && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={isBusy}
                onClick={() => onStatusChange(appointment._id, 'confirmed')}
              >
                Confirm
              </button>
            )}
            {(appointment.status === 'booked' ||
              appointment.status === 'confirmed') && (
              <>
                <button
                  type="button"
                  className="btn btn-success btn-sm"
                  disabled={isBusy}
                  onClick={() => onStatusChange(appointment._id, 'completed')}
                >
                  Complete
                </button>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  disabled={isBusy}
                  onClick={() => onStatusChange(appointment._id, 'cancelled')}
                >
                  Cancel
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </article>
  );
}

export default AppointmentCard;
