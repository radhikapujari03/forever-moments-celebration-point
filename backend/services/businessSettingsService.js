import { env } from '../config/env.js';
import { BusinessSettings } from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';
import {
  getVenueTodayUtcDate,
  normalizeUtcDate,
  parseTimeToMinutes,
} from '../utils/timeSlot.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const SETTINGS_CACHE_TTL_MS = 30 * 1000;

let cachedSettings = null;
let cacheExpiresAt = 0;
let inflightSettingsLoad = null;

export function invalidateBusinessSettingsCache() {
  cachedSettings = null;
  cacheExpiresAt = 0;
  inflightSettingsLoad = null;
}

export const DEFAULT_BUSINESS_SETTINGS = Object.freeze({
  key: 'default',
  openTime: env.business.openTime,
  closeTime: env.business.closeTime,
  slotIntervalMinutes: env.business.slotIntervalMinutes,
  bufferMinutes: env.business.bufferMinutes,
  pendingHoldMinutes: env.business.pendingHoldMinutes,
  bookingHorizonDays: env.business.bookingHorizonDays,
  minNoticeMinutes: env.business.minNoticeMinutes,
  weeklyClosedDays: [],
  holidays: [],
  isAcceptingBookings: true,
  timezone: env.business.timezone || 'Asia/Kolkata',
  whatsappNumber: env.business.whatsappNumber || '',
  businessName: 'Forever Moments Celebration Point',
  businessDescription:
    'Private celebration and surprise event venue crafted for birthdays, anniversaries, couple surprises, and group milestones.',
  contactNumber: env.business.contactPhone || '',
  contactEmail: env.business.contactEmail || '',
  businessAddress: '',
  googleMapsUrl: '',
  instagramUrl: '',
  facebookUrl: '',
  cancellationPolicy:
    'Cancellation requests can be submitted from your dashboard and are reviewed by our team based on your booking slot and advance notice.',
  logoUrl: '',
  logoPublicId: '',
  heroImageUrl: '',
  heroImagePublicId: '',
  aboutContent: '',
  showGallery: true,
});

/**
 * Loads the singleton settings document, creating it from the environment
 * defaults on first use. Nothing invents hours at request time: the admin
 * document is always the source of truth once it exists.
 */
export async function getBusinessSettings({ bypassCache = false } = {}) {
  const now = Date.now();
  if (!bypassCache && cachedSettings && now < cacheExpiresAt) {
    return cachedSettings;
  }

  if (!bypassCache && inflightSettingsLoad) {
    return inflightSettingsLoad;
  }

  const loadPromise = (async () => {
    let settings = await BusinessSettings.findOne({ key: 'default' });
    if (!settings) {
      settings = await BusinessSettings.findOneAndUpdate(
        { key: 'default' },
        { $setOnInsert: { ...DEFAULT_BUSINESS_SETTINGS } },
        { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
      );
    }

    if (!settings) {
      throw new ApiError(500, 'Business settings could not be loaded');
    }

    if (!bypassCache) {
      cachedSettings = settings;
      cacheExpiresAt = Date.now() + SETTINGS_CACHE_TTL_MS;
    }

    return settings;
  })();

  if (bypassCache) {
    return loadPromise;
  }

  inflightSettingsLoad = loadPromise;
  try {
    return await loadPromise;
  } finally {
    inflightSettingsLoad = null;
  }
}

export function dateKey(dateInput) {
  return normalizeUtcDate(dateInput).toISOString().slice(0, 10);
}

export function getBusinessWindow(settings) {
  const openMinutes = parseTimeToMinutes(settings.openTime);
  const closeMinutes = parseTimeToMinutes(settings.closeTime);

  if (closeMinutes <= openMinutes) {
    throw new ApiError(500, 'Business hours are misconfigured on the server');
  }
  if (
    !Number.isInteger(settings.slotIntervalMinutes) ||
    settings.slotIntervalMinutes <= 0
  ) {
    throw new ApiError(500, 'Business slot interval is misconfigured on the server');
  }

  return { openMinutes, closeMinutes };
}

export function isWeeklyClosed(settings, dateInput) {
  const date = normalizeUtcDate(dateInput);
  return (settings.weeklyClosedDays || []).includes(date.getUTCDay());
}

export function findHoliday(settings, dateInput) {
  const key = dateKey(dateInput);
  return (
    (settings.holidays || []).find((holiday) => dateKey(holiday.date) === key) || null
  );
}

export function isBeyondHorizon(settings, dateInput, now = new Date()) {
  const date = normalizeUtcDate(dateInput);
  const today = getVenueTodayUtcDate(now, settings?.timezone || 'Asia/Kolkata');
  return date.getTime() > today.getTime() + settings.bookingHorizonDays * DAY_MS;
}

/**
 * Returns whether a calendar date can accept bookings and, when it cannot,
 * a machine-readable reason plus a customer-friendly label.
 */
export function getDateBookability(settings, dateInput, now = new Date()) {
  const date = normalizeUtcDate(dateInput);
  const today = getVenueTodayUtcDate(now, settings?.timezone || 'Asia/Kolkata');

  if (date.getTime() < today.getTime()) {
    return { bookable: false, reason: 'past', label: 'This date has already passed.' };
  }

  if (!settings.isAcceptingBookings) {
    return {
      bookable: false,
      reason: 'disabled',
      label: 'Online booking is temporarily paused. Please contact us directly.',
    };
  }

  if (isWeeklyClosed(settings, date)) {
    return {
      bookable: false,
      reason: 'closed',
      label: 'The venue is closed on this day of the week.',
    };
  }

  const holiday = findHoliday(settings, date);
  if (holiday) {
    return {
      bookable: false,
      reason: 'holiday',
      label: holiday.label
        ? `Venue closed: ${holiday.label}.`
        : 'The venue is closed on this date.',
      holidayLabel: holiday.label || '',
    };
  }

  if (isBeyondHorizon(settings, date, now)) {
    return {
      bookable: false,
      reason: 'horizon',
      label: `Bookings open up to ${settings.bookingHorizonDays} days in advance.`,
    };
  }

  return { bookable: true, reason: null, label: null };
}

export function getPendingHoldMilliseconds(settings) {
  return Math.max(0, Number(settings.pendingHoldMinutes) || 0) * 60 * 1000;
}

/**
 * Serializes only the fields a customer-facing calendar needs.
 */
export function toPublicBusinessSettings(settings) {
  return {
    openTime: settings.openTime,
    closeTime: settings.closeTime,
    slotIntervalMinutes: settings.slotIntervalMinutes,
    bufferMinutes: settings.bufferMinutes,
    pendingHoldMinutes: settings.pendingHoldMinutes,
    bookingHorizonDays: settings.bookingHorizonDays,
    minNoticeMinutes: settings.minNoticeMinutes,
    weeklyClosedDays: settings.weeklyClosedDays || [],
    holidays: (settings.holidays || []).map((holiday) => ({
      date: dateKey(holiday.date),
      label: holiday.label || '',
    })),
    isAcceptingBookings: settings.isAcceptingBookings,
    timezone: settings.timezone || 'Asia/Kolkata',
    whatsappNumber: settings.whatsappNumber || env.business.whatsappNumber || '',
    businessName: settings.businessName || 'Forever Moments Celebration Point',
    businessDescription: settings.businessDescription || '',
    contactNumber: settings.contactNumber || env.business.contactPhone || '',
    contactEmail: settings.contactEmail || env.business.contactEmail || '',
    businessAddress: settings.businessAddress || '',
    googleMapsUrl: settings.googleMapsUrl || '',
    instagramUrl: settings.instagramUrl || '',
    facebookUrl: settings.facebookUrl || '',
    cancellationPolicy: settings.cancellationPolicy || '',
    logoUrl: settings.logoUrl || '',
    heroImageUrl: settings.heroImageUrl || '',
    aboutContent: settings.aboutContent || '',
    showGallery: settings.showGallery !== false,
  };
}

export { DAY_MS };
