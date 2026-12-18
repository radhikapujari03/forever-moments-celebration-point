import api from './api';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';
const BACKEND_ORIGIN = API_BASE_URL.replace(/\/api(?:\/v\d+)?\/?$/, '');

export function resolveBackendAssetUrl(url = '') {
  if (!url) return '';
  if (url.startsWith('/uploads/')) {
    return `${BACKEND_ORIGIN}${url}`;
  }
  return url;
}

// Dashboard & Analytics
export function fetchAdminDashboard() {
  return api.get('/admin/dashboard');
}

export function fetchAdminAnalytics(months = 6) {
  return api.get('/admin/analytics', { params: { months } });
}

export function fetchAdminBookingStats() {
  return api.get('/admin/stats/bookings');
}

export function fetchAdminRevenueStats(months = 6) {
  return api.get('/admin/stats/revenue', { params: { months } });
}

// Bookings
export function fetchAdminBookings(params = {}) {
  return api.get('/bookings', { params });
}

export function updateAdminBookingStatus(id, payload) {
  return api.patch(`/bookings/${encodeURIComponent(id)}/status`, payload);
}

export function updateAdminPaymentStatus(id, paymentStatus) {
  return api.patch(`/bookings/${encodeURIComponent(id)}/payment`, {
    paymentStatus,
  });
}

export function cancelAdminBooking(id, reason) {
  return api.patch(`/bookings/${encodeURIComponent(id)}/cancel`, { reason });
}

export function updateAdminBooking(id, payload) {
  return api.patch(`/bookings/${encodeURIComponent(id)}`, payload);
}

export function deleteAdminBooking(id) {
  return api.delete(`/bookings/${encodeURIComponent(id)}`);
}

// Calendar / Availability
export function fetchAdminMonthAvailability(params) {
  return api.get('/availability/month', { params });
}

export function fetchAdminDayAvailability(params) {
  return api.get('/availability', { params });
}

// Customers
export function fetchAdminCustomers(params = {}) {
  return api.get('/users', { params: { role: 'customer', ...params } });
}

export function fetchAdminCustomerBookings(id) {
  return api.get(`/users/${encodeURIComponent(id)}/bookings`);
}

// Packages & Add-ons
export function fetchAdminPackages() {
  return api.get('/packages', { params: { includeInactive: true, limit: 100, sort: 'price' } });
}

export function createAdminPackage(payload) {
  return api.post('/packages', payload);
}

export function updateAdminPackage(id, payload) {
  return api.patch(`/packages/${encodeURIComponent(id)}`, payload);
}

export function deleteAdminPackage(id) {
  return api.delete(`/packages/${encodeURIComponent(id)}`);
}

export function fetchAdminAddOns() {
  return api.get('/add-ons', { params: { includeInactive: true, limit: 100 } });
}

export function updateAdminAddOn(id, payload) {
  return api.patch(`/add-ons/${encodeURIComponent(id)}`, payload);
}

// Gallery
export function fetchAdminGallery(params = {}) {
  return api.get('/gallery', { params: { includeInactive: true, limit: 100, ...params } });
}

export function fetchAdminGalleryCategories() {
  return api.get('/gallery/categories', { params: { includeInactive: true } });
}

export function uploadAdminGalleryImage(dataUrl) {
  return api.post('/gallery/upload', { dataUrl });
}

export function fetchMediaStatus() {
  return api.get('/media/status');
}

export function uploadMediaImage(dataUrl, folder = 'gallery') {
  return api.post('/media/upload', { dataUrl, folder });
}

export function deleteMediaImage(publicId) {
  return api.delete('/media', { data: { publicId } });
}

export function createAdminGalleryItem(payload) {
  return api.post('/gallery', payload);
}

export function updateAdminGalleryItem(id, payload) {
  return api.patch(`/gallery/${encodeURIComponent(id)}`, payload);
}

export function deleteAdminGalleryItem(id) {
  return api.delete(`/gallery/${encodeURIComponent(id)}`);
}

// Enquiries
export function fetchAdminEnquiries(params = {}) {
  return api.get('/enquiries', { params });
}

export function updateAdminEnquiry(id, payload) {
  return api.patch(`/enquiries/${encodeURIComponent(id)}`, payload);
}

export function deleteAdminEnquiry(id) {
  return api.delete(`/enquiries/${encodeURIComponent(id)}`);
}

// Reviews
export function fetchAdminReviews(params = {}) {
  return api.get('/reviews', { params });
}

export function fetchAdminReviewSummary() {
  return api.get('/reviews/summary');
}

export function updateAdminReview(id, payload) {
  return api.patch(`/reviews/${encodeURIComponent(id)}/approval`, payload);
}

export function deleteAdminReview(id) {
  return api.delete(`/reviews/${encodeURIComponent(id)}`);
}

// Settings
export function fetchAdminSettings() {
  return api.get('/settings');
}

export function updateAdminSettings(payload) {
  return api.patch('/settings', payload);
}
