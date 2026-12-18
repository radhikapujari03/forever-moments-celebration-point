import { patterns } from '../middleware/validate.js';

const timeField = {
  type: 'string',
  trim: true,
  pattern: patterns.time24h,
  patternMessage: 'Must use HH:MM (24-hour) format',
};

const optionalUrlField = (maxLength = 500) => ({
  type: 'string',
  trim: true,
  maxLength,
  pattern: /^(?:$|https?:\/\/.+|\/.+)/i,
  patternMessage: 'Must be a valid http(s) URL or relative asset path',
});

export const updateBusinessSettingsSchema = {
  openTime: timeField,
  closeTime: timeField,
  slotIntervalMinutes: {
    type: 'number',
    integer: true,
    min: 5,
    max: 720,
  },
  bufferMinutes: {
    type: 'number',
    integer: true,
    min: 0,
    max: 240,
  },
  pendingHoldMinutes: {
    type: 'number',
    integer: true,
    min: 0,
    max: 10080,
  },
  bookingHorizonDays: {
    type: 'number',
    integer: true,
    min: 1,
    max: 730,
  },
  minNoticeMinutes: {
    type: 'number',
    integer: true,
    min: 0,
    max: 43200,
  },
  weeklyClosedDays: {
    type: 'array',
    itemType: 'number',
    itemInteger: true,
    itemMin: 0,
    itemMax: 6,
    maxItems: 7,
  },
  holidays: {
    type: 'array',
    itemSchema: {
      date: {
        type: 'date',
        required: true,
      },
      label: {
        type: 'string',
        trim: true,
        maxLength: 120,
        default: '',
      },
    },
    maxItems: 365,
  },
  isAcceptingBookings: {
    type: 'boolean',
  },
  timezone: {
    type: 'string',
    trim: true,
    minLength: 2,
    maxLength: 60,
  },
  whatsappNumber: {
    type: 'string',
    trim: true,
    maxLength: 25,
    pattern: /^(?:$|[0-9+\s()-]{7,25})$/,
    patternMessage: 'Enter a valid WhatsApp number (7-25 characters)',
  },
  businessName: {
    type: 'string',
    trim: true,
    minLength: 2,
    maxLength: 120,
  },
  businessDescription: {
    type: 'string',
    trim: true,
    maxLength: 1000,
  },
  contactNumber: {
    type: 'string',
    trim: true,
    maxLength: 25,
    pattern: /^(?:$|[0-9+\s()-]{7,25})$/,
    patternMessage: 'Enter a valid contact number (7-25 characters)',
  },
  contactEmail: {
    type: 'string',
    trim: true,
    lowercase: true,
    maxLength: 120,
    pattern: /^(?:$|[^\s@]+@[^\s@]+\.[^\s@]{2,})$/,
    patternMessage: 'Must be a valid email address',
  },
  businessAddress: {
    type: 'string',
    trim: true,
    maxLength: 500,
  },
  googleMapsUrl: optionalUrlField(1000),
  instagramUrl: optionalUrlField(500),
  facebookUrl: optionalUrlField(500),
  cancellationPolicy: {
    type: 'string',
    trim: true,
    maxLength: 2000,
  },
  logoUrl: optionalUrlField(2000),
  logoPublicId: {
    type: 'string',
    trim: true,
    maxLength: 300,
  },
  heroImageUrl: optionalUrlField(2000),
  heroImagePublicId: {
    type: 'string',
    trim: true,
    maxLength: 300,
  },
  aboutContent: {
    type: 'string',
    trim: true,
    maxLength: 5000,
  },
  showGallery: {
    type: 'boolean',
  },
};
