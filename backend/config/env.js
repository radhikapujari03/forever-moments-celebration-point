import dotenv from 'dotenv';

dotenv.config();

const rawCustomerOrigins =
  process.env.CUSTOMER_ORIGINS || 'http://localhost:5173,http://127.0.0.1:5173';
const rawAdminOrigins =
  process.env.ADMIN_ORIGINS ||
  'http://localhost:5173,http://127.0.0.1:5173,http://localhost:5174,http://127.0.0.1:5174';
const rawOrigins =
  process.env.CORS_ORIGINS || `${rawCustomerOrigins},${rawAdminOrigins}`;

function parseOriginList(value) {
  return String(value || '')
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);
}

const customerOrigins = parseOriginList(rawCustomerOrigins);
const adminOrigins = parseOriginList(rawAdminOrigins);
const corsOrigins = [...new Set([...parseOriginList(rawOrigins), ...customerOrigins, ...adminOrigins])];

const SAME_SITE_VALUES = ['lax', 'strict', 'none'];

function resolveSameSite(value) {
  const normalized = String(value || '').trim().toLowerCase();
  if (SAME_SITE_VALUES.includes(normalized)) return normalized;
  return process.env.NODE_ENV === 'production' ? 'none' : 'lax';
}

function resolveTrustProxy(value) {
  if (value === undefined || value === '') {
    return process.env.NODE_ENV === 'production' ? 1 : false;
  }
  const normalized = String(value).trim().toLowerCase();
  if (normalized === 'false' || normalized === '0') return false;
  if (normalized === 'true') return 1;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 1;
}

const authCookieSameSite = resolveSameSite(process.env.AUTH_COOKIE_SAME_SITE);
const authCookieSecure =
  process.env.NODE_ENV === 'production' ||
  process.env.AUTH_COOKIE_SECURE === 'true' ||
  // Browsers reject SameSite=None cookies that are not marked Secure.
  authCookieSameSite === 'none';

function durationToMs(value, fallbackMs) {
  const match = /^(\d+)(ms|s|m|h|d)$/.exec(String(value || '').trim());
  if (!match) return fallbackMs;
  const amount = Number(match[1]);
  const unit = match[2];
  const multipliers = { ms: 1, s: 1000, m: 60000, h: 3600000, d: 86400000 };
  return amount * multipliers[unit];
}

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  trustProxy: resolveTrustProxy(process.env.TRUST_PROXY),
  mongodbUri: process.env.MONGODB_URI || '',
  customerOrigins,
  adminOrigins,
  corsOrigins,
  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  bookingTokenTtlDays: Number(process.env.BOOKING_TOKEN_TTL_DAYS) || 30,
  maxFailedLoginAttempts: Number(process.env.MAX_FAILED_LOGIN_ATTEMPTS) || 5,
  loginLockoutMinutes: Number(process.env.LOGIN_LOCKOUT_MINUTES) || 15,
  cookie: {
    name: process.env.AUTH_COOKIE_NAME || 'fm_access_token',
    secure: authCookieSecure,
    sameSite: authCookieSameSite,
    maxAgeMs: durationToMs(
      process.env.AUTH_COOKIE_MAX_AGE || process.env.JWT_EXPIRES_IN,
      7 * 24 * 60 * 60 * 1000
    ),
  },
  business: {
    openTime: process.env.BUSINESS_OPEN_TIME || '10:00',
    closeTime: process.env.BUSINESS_CLOSE_TIME || '22:00',
    slotIntervalMinutes: Number(process.env.BUSINESS_SLOT_INTERVAL_MINUTES) || 60,
    bufferMinutes: Number(process.env.BUSINESS_BUFFER_MINUTES) || 0,
    pendingHoldMinutes: Number.isFinite(Number(process.env.BUSINESS_PENDING_HOLD_MINUTES)) &&
      process.env.BUSINESS_PENDING_HOLD_MINUTES !== ''
      ? Math.max(0, Number(process.env.BUSINESS_PENDING_HOLD_MINUTES))
      : 1440,
    bookingHorizonDays: Number(process.env.BUSINESS_BOOKING_HORIZON_DAYS) || 90,
    minNoticeMinutes: Number(process.env.BUSINESS_MIN_NOTICE_MINUTES) || 0,
    timezone: process.env.BUSINESS_TIMEZONE || 'Asia/Kolkata',
    whatsappNumber: process.env.BUSINESS_WHATSAPP_NUMBER || '',
    contactPhone: process.env.BUSINESS_CONTACT_PHONE || '',
    contactEmail: process.env.BUSINESS_CONTACT_EMAIL || '',
  },
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === 'true',
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.SMTP_FROM || '',
  },
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
  },
};

export function assertDatabaseEnv() {
  if (!env.mongodbUri) {
    throw new Error(
      'MONGODB_URI is missing. Copy backend/.env.example to backend/.env and set your MongoDB Atlas connection string.'
    );
  }
}

export function assertProductionEnv() {
  assertDatabaseEnv();
  if (env.nodeEnv !== 'production') return;

  if (
    !env.jwtSecret ||
    env.jwtSecret.length < 32 ||
    env.jwtSecret.includes('replace_with')
  ) {
    throw new Error(
      'Production requires a strong random JWT_SECRET of at least 32 characters.'
    );
  }

  const hasLocalOrigin = [...env.customerOrigins, ...env.adminOrigins].some((origin) =>
    /localhost|127\.0\.0\.1/i.test(origin)
  );
  if (hasLocalOrigin) {
    console.warn(
      '[Warning] CUSTOMER_ORIGINS or ADMIN_ORIGINS contains a localhost address in production.'
    );
  }

  if (!env.cloudinary.cloudName || !env.cloudinary.apiKey || !env.cloudinary.apiSecret) {
    console.warn(
      '[Warning] CLOUDINARY_* credentials are incomplete; image uploads will fall back to ephemeral local storage.'
    );
  }
}
