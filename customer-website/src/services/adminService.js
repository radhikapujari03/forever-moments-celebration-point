import api, { getApiOrigin } from './adminApi';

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
  if (url.startsWith('/uploads/')) {
    const origin = getApiOrigin();
    return origin ? `${origin}${url}` : url;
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

// Bookings & Payments
export function fetchAdminBookings(params = {}) {
  return api.get('/admin/bookings', { params });
}

export function updateAdminBookingStatus(id, payload) {
  return api.patch(`/admin/bookings/${encodeURIComponent(id)}/status`, payload);
}

export function updateAdminPaymentStatus(id, paymentStatus) {
  return api.patch(`/admin/bookings/${encodeURIComponent(id)}/payment`, {
    paymentStatus,
  });
}

export function cancelAdminBooking(id, reason) {
  return api.patch(`/admin/bookings/${encodeURIComponent(id)}/cancel`, { reason });
}

export function updateAdminBooking(id, payload) {
  return api.patch(`/admin/bookings/${encodeURIComponent(id)}`, payload);
}

export function deleteAdminBooking(id) {
  return api.delete(`/admin/bookings/${encodeURIComponent(id)}`);
}

export function revokeAdminBookingToken(id) {
  return api.patch(`/admin/bookings/${encodeURIComponent(id)}/revoke-token`);
}

export function fetchAdminAuditLogs(params = {}) {
  return api.get('/admin/audit-logs', { params });
}

// Calendar / Availability
export function fetchAdminMonthAvailability(params) {
  return api.get('/admin/availability/month', { params });
}

export function fetchAdminDayAvailability(params) {
  return api.get('/admin/availability', { params });
}

// Customers (CRM Directory & History)
export function fetchAdminCustomers(params = {}) {
  return api.get('/admin/customers', { params });
}

export function fetchAdminCustomerBookings(customerKey) {
  return api.get(`/admin/customers/${encodeURIComponent(customerKey)}/bookings`);
}

// Packages & Add-ons
export function fetchAdminPackages() {
  return api.get('/admin/packages', {
    params: { includeInactive: true, limit: 100, sort: 'price' },
  });
}

export function createAdminPackage(payload) {
  return api.post('/admin/packages', payload);
}

export function updateAdminPackage(id, payload) {
  return api.put(`/admin/packages/${encodeURIComponent(id)}`, payload);
}

export function deleteAdminPackage(id) {
  return api.delete(`/admin/packages/${encodeURIComponent(id)}`);
}

export function fetchAdminAddOns() {
  return api.get('/admin/add-ons', { params: { includeInactive: true, limit: 100 } });
}

export function updateAdminAddOn(id, payload) {
  return api.patch(`/admin/add-ons/${encodeURIComponent(id)}`, payload);
}

// Gallery & Media
export function fetchAdminGallery(params = {}) {
  return api.get('/admin/gallery', {
    params: { includeInactive: true, limit: 100, ...params },
  });
}

export function fetchAdminGalleryCategories() {
  return api.get('/admin/gallery/categories', { params: { includeInactive: true } });
}

export function fetchMediaStatus() {
  return api.get('/admin/media/status');
}

export function uploadMediaImage(dataUrl, folder = 'gallery') {
  return api.post('/admin/media/upload', { dataUrl, folder });
}

export function deleteMediaImage(publicId) {
  return api.delete('/admin/media', { data: { publicId } });
}

export function createAdminGalleryItem(payload) {
  return api.post('/admin/gallery', payload);
}

export function updateAdminGalleryItem(id, payload) {
  return api.patch(`/admin/gallery/${encodeURIComponent(id)}`, payload);
}

export function deleteAdminGalleryItem(id) {
  return api.delete(`/admin/gallery/${encodeURIComponent(id)}`);
}

// Enquiries
export function fetchAdminEnquiries(params = {}) {
  return api.get('/admin/enquiries', { params });
}

export function updateAdminEnquiry(id, payload) {
  return api.patch(`/admin/enquiries/${encodeURIComponent(id)}`, payload);
}

export function deleteAdminEnquiry(id) {
  return api.delete(`/admin/enquiries/${encodeURIComponent(id)}`);
}

// Reviews
export function fetchAdminReviews(params = {}) {
  return api.get('/admin/reviews', { params });
}

export function fetchAdminReviewSummary() {
  return api.get('/admin/reviews/summary');
}

export function updateAdminReview(id, payload) {
  return api.patch(`/admin/reviews/${encodeURIComponent(id)}/approval`, payload);
}

export function deleteAdminReview(id) {
  return api.delete(`/admin/reviews/${encodeURIComponent(id)}`);
}

// Settings
export function fetchAdminSettings() {
  return api.get('/admin/settings');
}

export function updateAdminSettings(payload) {
  return api.put('/admin/settings', payload);
}
