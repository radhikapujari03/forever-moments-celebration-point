import api from './api';

export function fetchMyBookings(params = {}) {
  return api.get('/bookings/my', { params });
}

export function fetchMyBookingStats() {
  return api.get('/bookings/my/stats');
}

export function fetchMyBooking(identifier) {
  return api.get(`/bookings/${encodeURIComponent(identifier)}`);
}

export function requestBookingCancellation(identifier, reason) {
  return api.patch(`/bookings/${encodeURIComponent(identifier)}/cancellation`, {
    reason,
  });
}
