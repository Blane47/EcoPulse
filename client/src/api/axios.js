import axios from 'axios';

// Set VITE_API_URL at build time to the deployed API (e.g. https://xxxx.eu-west-1.awsapprunner.com/api).
// Falls back to the local dev server.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  headers: { 'Content-Type': 'application/json' },
});

// Attach token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle 401 responses (expired/invalid token). A failed sign-in is also a 401, but
// there is no session to end; the login page shows the server's message instead.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isSignIn = error.config?.url?.includes('/auth/login');
    if (error.response?.status === 401 && !isSignIn) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;
