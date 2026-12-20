import axios from 'axios';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || '/api';

// HttpOnly cookie is primary; short-lived in-memory Bearer token acts as fallback
// for cross-origin deployments (e.g. admin.forevermoments.com -> api.*).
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
    'X-Admin-Client': 'forever-moments-admin',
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

export function getApiOrigin() {
  if (API_BASE_URL.startsWith('http://') || API_BASE_URL.startsWith('https://')) {
    try {
      return new URL(API_BASE_URL).origin;
    } catch {
      return '';
    }
  }
  return '';
}

export default api;
