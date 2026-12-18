import axios from 'axios';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';

// The HttpOnly cookie is the primary session mechanism. A short-lived copy of
// the access token is kept in memory only (never localStorage) as a fallback
// for environments where cross-site cookies are blocked.
let inMemoryToken = null;

export function setAuthToken(token) {
  inMemoryToken = typeof token === 'string' && token ? token : null;
}

export function getAuthToken() {
  return inMemoryToken;
}

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  if (inMemoryToken) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${inMemoryToken}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const normalized = {
      statusCode: error.response?.status || 500,
      message:
        error.response?.data?.message ||
        error.message ||
        'Network error while communicating with server',
      errors: error.response?.data?.errors || [],
    };
    return Promise.reject(normalized);
  }
);

export default api;
