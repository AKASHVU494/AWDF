import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import NavBar from './components/NavBar';
import ProtectedRoute from './components/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import BookAppointmentPage from './pages/BookAppointmentPage';
import MyAppointmentsPage from './pages/MyAppointmentsPage';

const DoctorPanel = lazy(() => import('./pages/DoctorPanel'));

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="app-shell">
          <NavBar />
          <main className="main-container">
            <Suspense
              fallback={
                <div className="loading-box">Loading clinic module...</div>
              }
            >
              <Routes>
                <Route path="/login" element={<LoginPage />} />

                <Route
                  path="/book"
                  element={
                    <ProtectedRoute>
                      <BookAppointmentPage />
                    </ProtectedRoute>
                  }
                />

                <Route
                  path="/my-appointments"
                  element={
                    <ProtectedRoute>
                      <MyAppointmentsPage />
                    </ProtectedRoute>
                  }
                />

                <Route
                  path="/doctor-panel"
                  element={
                    <ProtectedRoute allowedRoles={['doctor', 'admin']}>
                      <DoctorPanel />
                    </ProtectedRoute>
                  }
                />

                <Route path="/" element={<Navigate to="/book" replace />} />
                <Route path="*" element={<Navigate to="/book" replace />} />
              </Routes>
            </Suspense>
          </main>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
