import axios from 'axios';

// Configure Axios base parameters
const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5003/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Intercept requests to inject the JWT Auth Token
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('farmora_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Intercept responses to handle auth errors globally
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // Clear token and redirect if session expires
      localStorage.removeItem('farmora_token');
      localStorage.removeItem('farmora_user');
      if (window.location.pathname !== '/login' && window.location.pathname !== '/register') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default apiClient;
