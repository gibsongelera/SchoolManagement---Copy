import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost/SchoolManagement/api';

// Retry configuration
const MAX_RETRIES = 3;
const RETRY_DELAY = 1000;
const RETRYABLE_STATUS_CODES = [408, 429, 500, 502, 503, 504];

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json'
  },
  timeout: 30000 // 30 second timeout
});

// Helper function to delay execution
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Helper to check if request should be retried
const shouldRetry = (error, retryCount) => {
  if (retryCount >= MAX_RETRIES) return false;
  
  // Don't retry on client errors (except specific ones)
  if (error.response?.status && error.response.status >= 400 && error.response.status < 500) {
    return RETRYABLE_STATUS_CODES.includes(error.response.status);
  }
  
  // Retry on network errors
  if (!error.response && error.code !== 'ECONNABORTED') {
    return true;
  }
  
  return RETRYABLE_STATUS_CODES.includes(error.response?.status);
};

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('access_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    // Initialize retry count
    config._retryCount = config._retryCount || 0;
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle token refresh and retries
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Handle network errors with better messaging
    if (!error.response) {
      if (error.code === 'ECONNABORTED') {
        error.message = 'Request timed out. Please try again.';
      } else {
        error.message = 'Network error. Please check your connection.';
      }
    }

    // Retry logic for transient errors
    if (shouldRetry(error, originalRequest._retryCount)) {
      originalRequest._retryCount += 1;
      const delayTime = RETRY_DELAY * Math.pow(2, originalRequest._retryCount - 1);
      await delay(delayTime);
      return api(originalRequest);
    }

    // If 401 and we haven't tried to refresh yet
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      const refreshToken = localStorage.getItem('refresh_token');
      
      if (refreshToken) {
        try {
          const response = await axios.post(`${API_URL}/auth/refresh`, {
            refresh_token: refreshToken
          });

          const { access_token } = response.data.data;
          localStorage.setItem('access_token', access_token);

          originalRequest.headers.Authorization = `Bearer ${access_token}`;
          return api(originalRequest);
        } catch (refreshError) {
          // Refresh failed, logout user
          localStorage.removeItem('access_token');
          localStorage.removeItem('refresh_token');
          // Only redirect if not already on login page
          if (!window.location.pathname.includes('/login')) {
            window.location.href = '/login';
          }
          return Promise.reject(refreshError);
        }
      }
    }

    return Promise.reject(error);
  }
);

// API service functions
export const authAPI = {
  login: (data) => api.post('/auth/login', data),
  register: (data) => api.post('/auth/register', data),
  logout: () => api.post('/auth/logout'),
  me: () => api.get('/auth/me'),
  updateProfile: (data) => api.put('/auth/profile', data),
  updatePassword: (data) => api.put('/auth/password', data),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  resetPassword: (data) => api.post('/auth/reset-password', data)
};

export const eventsAPI = {
  getAll: (params) => api.get('/events', { params }),
  getOne: (id) => api.get(`/events/${id}`),
  create: (data) => api.post('/events', data),
  update: (id, data) => api.put(`/events/${id}`, data),
  delete: (id) => api.delete(`/events/${id}`),
  register: (id, data) => api.post(`/events/${id}/register`, data),
  cancelRegistration: (id) => api.delete(`/events/${id}/register`),
  getRegistrations: (id) => api.get(`/events/${id}/registrations`),
  getAttendance: (id) => api.get(`/events/${id}/attendance`),
  getQRCode: (id) => api.get(`/events/${id}/qr-code`),
  approve: (id) => api.post(`/events/${id}/approve`),
  reject: (id, reason) => api.post(`/events/${id}/reject`, { reason }),
  getFeedback: (id) => api.get(`/events/${id}/feedback`),
  getChat: (id) => api.get(`/events/${id}/chat`)
};

export const usersAPI = {
  getAll: (params) => api.get('/users', { params }),
  getOne: (id) => api.get(`/users/${id}`),
  create: (data) => api.post('/users', data),
  update: (id, data) => api.put(`/users/${id}`, data),
  delete: (id) => api.delete(`/users/${id}`),
  getBadges: (id) => api.get(`/users/${id}/badges`),
  getEvents: (id, type) => api.get(`/users/${id}/events`, { params: { type } }),
  getPointsHistory: (id) => api.get(`/users/${id}/points-history`)
};

export const organizationsAPI = {
  getAll: (params) => api.get('/organizations', { params }),
  getOne: (id) => api.get(`/organizations/${id}`),
  create: (data) => api.post('/organizations', data),
  update: (id, data) => api.put(`/organizations/${id}`, data),
  delete: (id) => api.delete(`/organizations/${id}`),
  getEvents: (id) => api.get(`/organizations/${id}/events`),
  getMembers: (id) => api.get(`/organizations/${id}/members`),
  addMember: (id, data) => api.post(`/organizations/${id}/members`, data),
  removeMember: (id, userId) => api.delete(`/organizations/${id}/members`, { data: { user_id: userId } })
};

export const attendanceAPI = {
  scan: (qrData) => api.post('/attendance/scan', { qr_data: qrData }),
  manualCheckIn: (data) => api.post('/attendance/manual', data),
  verify: (eventId, userId) => api.get('/attendance/verify', { params: { event_id: eventId, user_id: userId } })
};

export const announcementsAPI = {
  getAll: (params) => api.get('/announcements', { params }),
  getOne: (id) => api.get(`/announcements/${id}`),
  create: (data) => api.post('/announcements', data),
  update: (id, data) => api.put(`/announcements/${id}`, data),
  delete: (id) => api.delete(`/announcements/${id}`)
};

export const feedbackAPI = {
  getAll: (params) => api.get('/feedback', { params }),
  getOne: (id) => api.get(`/feedback/${id}`),
  create: (data) => api.post('/feedback', data)
};

export const notificationsAPI = {
  getAll: (params) => api.get('/notifications', { params }),
  markAsRead: (id) => api.put(`/notifications/${id}/read`),
  markAllAsRead: () => api.put('/notifications/read-all'),
  delete: (id) => api.delete(`/notifications/${id}`)
};

export const certificatesAPI = {
  getAll: (params) => api.get('/certificates', { params }),
  getOne: (id) => api.get(`/certificates/${id}`),
  generate: (data) => api.post('/certificates/generate', data),
  download: (id) => api.get(`/certificates/${id}/download`)
};

export const badgesAPI = {
  getAll: () => api.get('/badges'),
  getOne: (id) => api.get(`/badges/${id}`)
};

export const leaderboardAPI = {
  get: (type, params) => api.get(`/leaderboard/${type}`, { params })
};

export const analyticsAPI = {
  overview: (params) => api.get('/analytics/overview', { params }),
  events: (params) => api.get('/analytics/events', { params }),
  users: (params) => api.get('/analytics/users', { params }),
  attendance: (params) => api.get('/analytics/attendance', { params }),
  feedback: (params) => api.get('/analytics/feedback', { params })
};

export const chatAPI = {
  getMessages: (eventId, params) => api.get(`/chat/${eventId}`, { params }),
  sendMessage: (eventId, message) => api.post(`/chat/${eventId}`, { message })
};

export const categoriesAPI = {
  getAll: () => api.get('/categories'),
  getOne: (id) => api.get(`/categories/${id}`),
  create: (data) => api.post('/categories', data),
  update: (id, data) => api.put(`/categories/${id}`, data),
  delete: (id) => api.delete(`/categories/${id}`)
};

export const settingsAPI = {
  getAll: () => api.get('/settings'),
  update: (data) => api.put('/settings', data)
};

export const uploadAPI = {
  upload: (file, type = 'image') => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post(`/upload/${type}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  }
};

export default api;

