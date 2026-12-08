import axios from 'axios';

const API_BASE_URL =
  process.env.REACT_APP_API_URL || 'http://localhost:5000/api/v1';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('medislot_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      const requestUrl = error.config?.url || '';
      const isAuthEndpoint =
        requestUrl.includes('/auth/login') || requestUrl.includes('/auth/register');
      if (!isAuthEndpoint) {
        localStorage.removeItem('medislot_token');
        localStorage.removeItem('medislot_user');
        window.dispatchEvent(new Event('medislot:unauthorized'));
      }
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  register: (payload) => api.post('/auth/register', payload),
  login: (payload) => api.post('/auth/login', payload),
  me: () => api.get('/auth/me'),
};

export const doctorsAPI = {
  getAll: (params = {}) => api.get('/doctors', { params }),
  getById: (id) => api.get(`/doctors/${id}`),
  updateAvailability: (id, available) =>
    api.patch(`/doctors/${id}/availability`, { available }),
};

export const appointmentsAPI = {
  create: (payload) => api.post('/appointments', payload),
  getMy: () => api.get('/appointments/my'),
  getAllForDoctor: (params = {}) => api.get('/appointments', { params }),
  getBookedSlots: (doctorId, date) =>
    api.get('/appointments/booked-slots', { params: { doctorId, date } }),
  cancel: (id) => api.patch(`/appointments/${id}/cancel`),
  updateStatus: (id, status) => api.patch(`/appointments/${id}/status`, { status }),
};

export default api;
