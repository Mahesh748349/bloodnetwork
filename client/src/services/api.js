import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.MODE === 'demo' ? '/api' : import.meta.env.VITE_API_URL || '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to attach JWT token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('lifeflow_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor to handle 401 unauthorized
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      const token = localStorage.getItem('lifeflow_token');
      if (token && error.config?.headers?.Authorization === `Bearer ${token}`) {
        localStorage.removeItem('lifeflow_token');
        window.dispatchEvent(new Event('lifeflow-session-expired'));
      }
    }
    return Promise.reject(error);
  }
);

export { api };
export default api;
