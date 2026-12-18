import { BOOKING_STATUSES, PAYMENT_STATUSES } from '../models/Booking.js';
import { patterns } from '../middleware/validate.js';
import { emailField, nameField, phoneField } from './common.js';

const timeField = (overrides = {}) => ({
  type: 'string',
  required: true,
  trim: true,
  pattern: patterns.time24h,
  patternMessage: 'Must use HH:MM (24-hour) format',
  ...overrides,
});

const additionalServiceSchema = {
  name: {
    type: 'string',
    required: true,
    trim: true,
    minLength: 1,
    maxLength: 150,
  },
  price: {
    type: 'number',
    min: 0,
    default: 0,
  },
};

export const createBookingSchema = {
  customerName: nameField(),
  phoneNumber: phoneField(),
  email: emailField({ required: false }),
  occasion: {
    type: 'string',
    required: true,
    trim: true,
    minLength: 2,
    maxLength: 80,
  },
  packageId: {
    type: 'objectId',
    required: true,
  },
  variantId: {
    type: 'string',
    trim: true,
    lowercase: true,
    maxLength: 60,
  },
  addOnIds: {
    type: 'array',
    itemType: 'string',
    maxItems: 20,
  },
  bookingDate: {
    type: 'date',
    required: true,
  },
  startTime: timeField(),
  endTime: timeField({ required: false }),
  numberOfGuests: {
    type: 'number',
    required: true,
    integer: true,
    min: 1,
    max: 1000,
  },
  cakePreference: {
    type: 'string',
    trim: true,
    maxLength: 200,
    default: '',
  },
  additionalServices: {
    type: 'array',
    itemSchema: additionalServiceSchema,
    maxItems: 20,
  },
  customerMessage: {
    type: 'string',
    trim: true,
    maxLength: 2000,
    default: '',
  },
};

export const updateBookingSchema = {
  customerName: nameField(),
  phoneNumber: phoneField(),
  email: emailField({ required: false }),
  occasion: {
    type: 'string',
    trim: true,
    minLength: 2,
    maxLength: 80,
  },
  packageId: {
    type: 'objectId',
  },
  variantId: {
    type: 'string',
    trim: true,
    lowercase: true,
    maxLength: 60,
  },
  addOnIds: {
    type: 'array',
    itemType: 'string',
    maxItems: 20,
  },
  bookingDate: {
    type: 'date',
  },
  startTime: timeField(),
  endTime: timeField(),
  numberOfGuests: {
    type: 'number',
    integer: true,
    min: 1,
    max: 1000,
  },
  cakePreference: {
    type: 'string',
    trim: true,
    maxLength: 200,
  },
  additionalServices: {
    type: 'array',
    itemSchema: additionalServiceSchema,
    maxItems: 20,
  },
  totalAmount: {
    type: 'number',
    min: 0,
  },
  bookingStatus: {
    type: 'string',
    enum: BOOKING_STATUSES,
  },
  paymentStatus: {
    type: 'string',
    enum: PAYMENT_STATUSES,
  },
  customerMessage: {
    type: 'string',
    trim: true,
    maxLength: 2000,
  },
  adminNotes: {
    type: 'string',
    trim: true,
    maxLength: 2000,
  },
};

export const updateBookingStatusSchema = {
  bookingStatus: {
    type: 'string',
    required: true,
    enum: BOOKING_STATUSES,
  },
  adminNotes: {
    type: 'string',
    trim: true,
    maxLength: 2000,
  },
};

export const updatePaymentStatusSchema = {
  paymentStatus: {
    type: 'string',
    required: true,
    enum: PAYMENT_STATUSES,
  },
};

export const cancelBookingSchema = {
  reason: {
    type: 'string',
    trim: true,
    maxLength: 500,
  },
};

export const requestCancellationSchema = {
  reason: {
    type: 'string',
    required: true,
    trim: true,
    minLength: 3,
    maxLength: 500,
  },
};

export const claimBookingSchema = {
  claimToken: {
    type: 'string',
    required: true,
    trim: true,
    minLength: 10,
    maxLength: 2000,
  },
};
