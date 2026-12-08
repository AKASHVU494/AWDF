import React from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function NavBar() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const canAccessDoctorPanel =
    user && (user.role === 'doctor' || user.role === 'admin');

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to={isAuthenticated ? '/book' : '/login'} className="brand">
          <span className="brand-icon">M+</span>
          <span>MediSlot Clinic</span>
        </Link>

        {isAuthenticated ? (
          <>
            <nav className="nav-links" aria-label="Primary navigation">
              <NavLink
                to="/book"
                className={({ isActive }) =>
                  `nav-link ${isActive ? 'active' : ''}`
                }
              >
                Book Appointment
              </NavLink>
              <NavLink
                to="/my-appointments"
                className={({ isActive }) =>
                  `nav-link ${isActive ? 'active' : ''}`
                }
              >
                My Appointments
              </NavLink>
              {canAccessDoctorPanel && (
                <NavLink
                  to="/doctor-panel"
                  className={({ isActive }) =>
                    `nav-link ${isActive ? 'active' : ''}`
                  }
                >
                  Doctor Panel
                </NavLink>
              )}
            </nav>

            <div className="nav-user">
              <div className="user-pill">
                <span>{user.name}</span>
                <span className="role-tag">{user.role}</span>
              </div>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={handleLogout}
              >
                Logout
              </button>
            </div>
          </>
        ) : (
          <nav className="nav-links">
            <NavLink
              to="/login"
              className={({ isActive }) =>
                `nav-link ${isActive ? 'active' : ''}`
              }
            >
              Sign In / Register
            </NavLink>
          </nav>
        )}
      </div>
    </header>
  );
}

export default NavBar;
