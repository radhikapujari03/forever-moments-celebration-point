import api, { getApiOrigin } from './adminApi';
import { invalidatePublicCatalogCache } from './publicService';

function optimizeCloudinaryUrl(url, width) {
  if (!url.includes('res.cloudinary.com') || !url.includes('/image/upload/')) {
    return url;
  }
  const [prefix, rest] = url.split('/image/upload/');
  if (!rest || rest.includes('f_auto') || rest.includes('q_auto')) {
    return url;
  }
  const transforms = ['f_auto', 'q_auto', width ? `w_${width},c_limit` : null]
    .filter(Boolean)
    .join(',');
  return `${prefix}/image/upload/${transforms}/${rest}`;
}

export function resolveBackendAssetUrl(url = '', options = {}) {
  if (!url) return '';
  if (
    url.startsWith('http://') ||
    url.startsWith('https://') ||
    url.startsWith('data:') ||
    url.startsWith('blob:')
  ) {
    return optimizeCloudinaryUrl(url, options.width);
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

export async function createAdminPackage(payload) {
  const res = await api.post('/admin/packages', payload);
  invalidatePublicCatalogCache('packages');
  return res;
}

export async function updateAdminPackage(id, payload) {
  const res = await api.put(`/admin/packages/${encodeURIComponent(id)}`, payload);
  invalidatePublicCatalogCache('packages');
  return res;
}

export async function deleteAdminPackage(id) {
  const res = await api.delete(`/admin/packages/${encodeURIComponent(id)}`);
  invalidatePublicCatalogCache('packages');
  return res;
}

export function fetchAdminAddOns() {
  return api.get('/admin/add-ons', { params: { includeInactive: true, limit: 100 } });
}

export async function updateAdminAddOn(id, payload) {
  const res = await api.patch(`/admin/add-ons/${encodeURIComponent(id)}`, payload);
  invalidatePublicCatalogCache('add-ons');
  invalidatePublicCatalogCache('facilities');
  return res;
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

export async function createAdminGalleryItem(payload) {
  const res = await api.post('/admin/gallery', payload);
  invalidatePublicCatalogCache('gallery');
  return res;
}

export async function updateAdminGalleryItem(id, payload) {
  const res = await api.patch(`/admin/gallery/${encodeURIComponent(id)}`, payload);
  invalidatePublicCatalogCache('gallery');
  return res;
}

export async function deleteAdminGalleryItem(id) {
  const res = await api.delete(`/admin/gallery/${encodeURIComponent(id)}`);
  invalidatePublicCatalogCache('gallery');
  return res;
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

export async function updateAdminReview(id, payload) {
  const res = await api.patch(`/admin/reviews/${encodeURIComponent(id)}/approval`, payload);
  invalidatePublicCatalogCache('reviews');
  invalidatePublicCatalogCache('review-summary');
  return res;
}

export async function deleteAdminReview(id) {
  const res = await api.delete(`/admin/reviews/${encodeURIComponent(id)}`);
  invalidatePublicCatalogCache('reviews');
  invalidatePublicCatalogCache('review-summary');
  return res;
}

// Settings
export function fetchAdminSettings() {
  return api.get('/admin/settings');
}

export async function updateAdminSettings(payload) {
  const res = await api.put('/admin/settings', payload);
  invalidatePublicCatalogCache('settings');
  invalidatePublicCatalogCache('availability-config');
  return res;
}
