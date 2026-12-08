import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function ProtectedRoute({ children, allowedRoles }) {
  const { isAuthenticated, user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="loading-box">
        Verifying your clinic session...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(user?.role)) {
    return (
      <div className="card" style={{ maxWidth: 520, margin: '40px auto' }}>
        <h2 style={{ marginTop: 0 }}>Access Restricted</h2>
        <p style={{ color: 'var(--text-muted)' }}>
          Your account role (<strong>{user?.role}</strong>) does not have permission to view the Doctor Panel.
          Please register or sign in with a Doctor account to manage clinic appointments.
        </p>
      </div>
    );
  }

  return children;
}

export default ProtectedRoute;
