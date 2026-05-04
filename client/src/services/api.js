import axios from 'axios';

const API_BASE = 'http://localhost:5001';

const api = axios.create({
  baseURL: `${API_BASE}/api`,
  headers: { 'Content-Type': 'application/json' },
});

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('surksha_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle 401 responses
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('surksha_token');
      localStorage.removeItem('surksha_user');
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// Auth
export const login = (email, password) => api.post('/auth/login', { email, password });
export const register = (name, email, password) => api.post('/auth/register', { name, email, password });
export const getMe = () => api.get('/auth/me');

// Dashboard
export const getDashboard = () => api.get('/dashboard');

// Alerts
export const getAlerts = (params) => api.get('/alerts', { params });
export const getAlertStats = () => api.get('/alerts/stats');
export const resolveAlert = (id) => api.patch(`/alerts/${id}/resolve`);

// Faces
export const getFaces = (params) => api.get('/faces', { params });
export const getFaceStats = () => api.get('/faces/stats');
export const deleteFace = (id) => api.delete(`/faces/${id}`);

// Videos
export const getVideos = () => api.get('/videos');
export const getVideo = (id) => api.get(`/videos/${id}`);
export const deleteVideo = (id) => api.delete(`/videos/${id}`);
export const uploadVideo = (formData, onProgress) =>
  api.post('/videos/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: onProgress,
  });

// Logs
export const getLogs = (params) => api.get('/logs', { params });
export const getLogStats = () => api.get('/logs/stats');

export { API_BASE };
export default api;
