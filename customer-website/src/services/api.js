import axios from 'axios';
import { extractApiOrigin, normalizeApiBaseUrl } from './apiBase';

const API_BASE_URL = normalizeApiBaseUrl(import.meta.env.VITE_API_BASE_URL);

// Public customer client: strictly cookieless with zero auth credentials.
export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 45000,
  withCredentials: false,
  headers: {
    'Content-Type': 'application/json',
  },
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
  return extractApiOrigin(API_BASE_URL);
}

export default api;
