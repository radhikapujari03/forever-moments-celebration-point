import api, { getApiOrigin } from './api';

const CONFIRMATION_STORAGE_KEY = 'fm_customer_last_booking';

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
  if (url.startsWith('/uploads')) {
    const origin = getApiOrigin();
    return origin ? `${origin}${url}` : url;
  }
  return url;
}

const CATALOG_CACHE_TTL_MS = 60 * 1000;
const SHORT_CACHE_TTL_MS = 30 * 1000;
const publicResponseCache = new Map();

function buildCacheKey(prefix, params) {
  if (!params || Object.keys(params).length === 0) return prefix;
  const sortedEntries = Object.entries(params)
    .filter(([, value]) => value !== undefined && value !== '')
    .sort(([a], [b]) => a.localeCompare(b));
  return `${prefix}:${JSON.stringify(sortedEntries)}`;
}

function cachedGet(key, fetcher, ttlMs = CATALOG_CACHE_TTL_MS, { force = false } = {}) {
  const now = Date.now();
  const entry = publicResponseCache.get(key);

  if (!force && entry) {
    if (entry.promise) return entry.promise;
    if (entry.expiresAt > now) {
      return Promise.resolve(entry.value);
    }
  }

  const promise = Promise.resolve()
    .then(fetcher)
    .then((data) => {
      publicResponseCache.set(key, {
        value: data,
        expiresAt: Date.now() + ttlMs,
        promise: null,
      });
      return data;
    })
    .catch((error) => {
      if (publicResponseCache.get(key)?.promise === promise) {
        publicResponseCache.delete(key);
      }
      throw error;
    });

  publicResponseCache.set(key, { promise, expiresAt: 0, value: null });
  return promise;
}

export function invalidatePublicCatalogCache(prefix = '') {
  if (!prefix) {
    publicResponseCache.clear();
    return;
  }
  for (const key of publicResponseCache.keys()) {
    if (key === prefix || key.startsWith(`${prefix}:`)) {
      publicResponseCache.delete(key);
    }
  }
}

export function fetchPublicSettings(options = {}) {
  return cachedGet(
    'settings',
    () => api.get('/public/settings'),
    CATALOG_CACHE_TTL_MS,
    options
  );
}

export function fetchFacilities() {
  return cachedGet(
    'facilities',
    () => api.get('/public/facilities'),
    CATALOG_CACHE_TTL_MS
  );
}

export function fetchPackages(params = { limit: 50, sort: 'price' }) {
  return cachedGet(
    buildCacheKey('packages', params),
    () => api.get('/public/packages', { params }),
    CATALOG_CACHE_TTL_MS
  );
}

export function fetchAddOns() {
  return cachedGet(
    'add-ons',
    () => api.get('/public/add-ons', { params: { limit: 100 } }),
    CATALOG_CACHE_TTL_MS
  );
}

export function fetchGallery(params = { limit: 100 }) {
  return cachedGet(
    buildCacheKey('gallery', params),
    () => api.get('/public/gallery', { params }),
    CATALOG_CACHE_TTL_MS
  );
}

export function fetchReviews(params = { limit: 20 }) {
  return cachedGet(
    buildCacheKey('reviews', params),
    () => api.get('/public/reviews', { params }),
    SHORT_CACHE_TTL_MS
  );
}

export function fetchReviewSummary() {
  return cachedGet(
    'review-summary',
    () => api.get('/public/reviews/summary'),
    SHORT_CACHE_TTL_MS
  );
}

export async function submitReview(payload) {
  const res = await api.post('/public/reviews', payload);
  invalidatePublicCatalogCache('reviews');
  invalidatePublicCatalogCache('review-summary');
  return res;
}

export function fetchAvailabilityConfig() {
  return cachedGet(
    'availability-config',
    () => api.get('/public/availability/config'),
    SHORT_CACHE_TTL_MS
  );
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
