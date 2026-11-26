import axios from 'axios';

// Base URL of the backend as seen by the browser (set in .env / Docker build arg)
export const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/+$/, '');

export const TOKEN_KEY = 'token';
export const USER_KEY = 'user';

// One shared Axios instance for every API call
const api = axios.create({
  baseURL: `${API_URL}/api/v1`,
  timeout: 15000,
});

// Attach "Authorization: Bearer <jwt>" to every request when logged in
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// A 401 from a protected endpoint means the token is missing, invalid or expired:
// tell the AuthProvider to clear the session and send the user to /login.
// (401 from /user/login just means wrong credentials, so it is left to the form.)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || '';
    if (status === 401 && !url.startsWith('/user/')) {
      window.dispatchEvent(new CustomEvent('auth:expired'));
    }
    return Promise.reject(error);
  }
);

// Full URL for a stored profile picture, or the placeholder image
export const pictureUrl = (path) => {
  if (!path) return '/avatar-placeholder.svg';
  return /^https?:\/\//.test(path) ? path : `${API_URL}${path}`;
};

export default api;
