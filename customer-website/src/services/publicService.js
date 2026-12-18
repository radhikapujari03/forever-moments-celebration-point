import api, { getApiOrigin } from './api';

const CONFIRMATION_STORAGE_KEY = 'fm_customer_last_booking';

export function resolveBackendAssetUrl(url = '') {
  if (!url) return '';
  if (
    url.startsWith('http://') ||
    url.startsWith('https://') ||
    url.startsWith('data:') ||
    url.startsWith('blob:')
  ) {
    return url;
  }
  if (url.startsWith('/uploads')) {
    const origin = getApiOrigin();
    return origin ? `${origin}${url}` : url;
  }
  return url;
}

export function fetchPublicSettings() {
  return api.get('/public/settings');
}

export function fetchFacilities() {
  return api.get('/public/facilities');
}

export function fetchPackages(params = { limit: 50, sort: 'price' }) {
  return api.get('/public/packages', { params });
}

export function fetchAddOns() {
  return api.get('/public/add-ons', { params: { limit: 100 } });
}

export function fetchGallery(params = { limit: 100 }) {
  return api.get('/public/gallery', { params });
}

export function fetchReviews(params = { limit: 20 }) {
  return api.get('/public/reviews', { params });
}

export function fetchReviewSummary() {
  return api.get('/public/reviews/summary');
}

export function submitReview(payload) {
  return api.post('/public/reviews', payload);
}

export function fetchAvailabilityConfig() {
  return api.get('/public/availability/config');
}

export function fetchMonthAvailability(params) {
  return api.get('/public/availability/month', { params });
}

export function fetchDayAvailability(params) {
  return api.get('/public/availability', { params });
}

export function checkSlotAvailability(payload) {
  return api.post('/public/availability/check', payload);
}

export function createBookingRequest(payload) {
  return api.post('/public/bookings', payload);
}

export function fetchBookingStatusByToken(token) {
  return api.get(`/public/bookings/access/${encodeURIComponent(token)}`);
}

export function createEnquiry(payload) {
  return api.post('/public/enquiries', payload);
}

export function saveBookingConfirmationSnapshot(snapshot) {
  try {
    sessionStorage.setItem(CONFIRMATION_STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore storage unavailability in private browsing modes.
  }
}

export function readBookingConfirmationSnapshot(token = '') {
  try {
    const raw = sessionStorage.getItem(CONFIRMATION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (token && parsed?.accessToken !== token) return null;
    return parsed;
  } catch {
    return null;
  }
}
