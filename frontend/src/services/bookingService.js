import api from './api';

const CONFIRMATION_STORAGE_KEY = 'fm_last_booking_confirmation';
const CLAIM_STORAGE_KEY = 'fm_pending_booking_claim';

export function fetchPackages(params = { limit: 50, sort: 'price' }) {
  return api.get('/packages', { params });
}

export function fetchAddOns() {
  return api.get('/add-ons', { params: { limit: 100 } });
}

export function fetchAvailabilityConfig() {
  return api.get('/availability/config');
}

export function fetchPublicSettings() {
  return api.get('/settings/public');
}

export function fetchMonthAvailability(params) {
  return api.get('/availability/month', { params });
}

export function fetchDayAvailability(params) {
  return api.get('/availability', { params });
}

export function checkSlotAvailability(payload) {
  return api.post('/availability/check', payload);
}

export function createBookingRequest(payload) {
  return api.post('/bookings', payload);
}

export function claimBookingRequest(identifier, claimToken) {
  return api.post(`/bookings/${encodeURIComponent(identifier)}/claim`, {
    claimToken,
  });
}

export function saveBookingConfirmationSnapshot(snapshot, claimToken = null) {
  try {
    sessionStorage.setItem(CONFIRMATION_STORAGE_KEY, JSON.stringify(snapshot));
    if (claimToken && snapshot?.booking?.bookingId) {
      sessionStorage.setItem(
        CLAIM_STORAGE_KEY,
        JSON.stringify({
          bookingId: snapshot.booking.bookingId,
          bookingObjectId: snapshot.booking._id,
          claimToken,
        })
      );
    }
  } catch {
    // Storage may be unavailable in restricted browsing modes.
  }
}

export function readBookingConfirmationSnapshot(refId = '') {
  try {
    const raw = sessionStorage.getItem(CONFIRMATION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (refId && parsed?.booking?.bookingId !== refId) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function readPendingBookingClaim() {
  try {
    const raw = sessionStorage.getItem(CLAIM_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearPendingBookingClaim() {
  try {
    sessionStorage.removeItem(CLAIM_STORAGE_KEY);
  } catch {
    // Ignore storage errors.
  }
}
