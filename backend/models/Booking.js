import crypto from 'node:crypto';
import mongoose from 'mongoose';

export const BOOKING_STATUSES = [
  'Pending',
  'Confirmed',
  'Rejected',
  'Cancelled',
  'Completed',
];

export const PAYMENT_STATUSES = ['Unpaid', 'Pending', 'Paid', 'Refunded'];

const TIME_24H_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

const additionalServiceSchema = new mongoose.Schema(
  {
    key: { type: String, trim: true, default: '' },
    name: { type: String, required: true, trim: true },
    price: { type: Number, default: 0, min: 0 },
    pricingType: {
      type: String,
      enum: ['fixed', 'quote', 'included'],
      default: 'fixed',
    },
  },
  { _id: false }
);

const bookingSchema = new mongoose.Schema(
  {
    bookingId: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    customerRecord: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      default: null,
    },
    customerName: {
      type: String,
      required: [true, 'Customer name is required'],
      trim: true,
    },
    phoneNumber: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: '',
    },
    occasion: {
      type: String,
      required: [true, 'Occasion is required'],
      trim: true,
    },
    packageRef: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Package',
      default: null,
    },
    selectedPackageName: {
      type: String,
      required: [true, 'Selected package name is required'],
      trim: true,
    },
    packageVariantId: {
      type: String,
      trim: true,
      default: '',
    },
    packageVariantLabel: {
      type: String,
      trim: true,
      default: '',
    },
    bookingDate: {
      type: Date,
      required: [true, 'Booking date is required'],
    },
    startTime: {
      type: String,
      required: [true, 'Start time is required'],
      trim: true,
      match: [TIME_24H_REGEX, 'Start time must use HH:MM (24-hour) format'],
    },
    endTime: {
      type: String,
      required: [true, 'End time is required'],
      trim: true,
      match: [TIME_24H_REGEX, 'End time must use HH:MM (24-hour) format'],
    },
    numberOfGuests: {
      type: Number,
      required: [true, 'Number of guests is required'],
      min: [1, 'Number of guests must be at least 1'],
    },
    cakePreference: {
      type: String,
      trim: true,
      default: '',
    },
    additionalServices: {
      type: [additionalServiceSchema],
      default: [],
    },
    totalAmount: {
      type: Number,
      required: [true, 'Total amount is required'],
      min: [0, 'Total amount cannot be negative'],
    },
    baseAmount: {
      type: Number,
      min: [0, 'Base amount cannot be negative'],
      default: 0,
    },
    addOnAmount: {
      type: Number,
      min: [0, 'Add-on amount cannot be negative'],
      default: 0,
    },
    bookingStatus: {
      type: String,
      enum: BOOKING_STATUSES,
      default: 'Pending',
    },
    paymentStatus: {
      type: String,
      enum: PAYMENT_STATUSES,
      default: 'Unpaid',
    },
    customerMessage: {
      type: String,
      trim: true,
      default: '',
    },
    adminNotes: {
      type: String,
      trim: true,
      default: '',
    },
    cancellationRequested: {
      type: Boolean,
      default: false,
    },
    cancellationReason: {
      type: String,
      trim: true,
      maxlength: [500, 'Cancellation reason cannot exceed 500 characters'],
      default: '',
    },
    cancellationRequestedAt: {
      type: Date,
      default: null,
    },
    /**
     * Temporary slot hold for Pending requests. Once this passes the booking
     * no longer blocks availability until an admin confirms it. Confirmed
     * bookings have this cleared and block the slot permanently.
     */
    holdExpiresAt: {
      type: Date,
      default: null,
    },
    accessTokenHash: {
      type: String,
      select: false,
      default: null,
    },
    accessTokenExpiresAt: {
      type: Date,
      default: null,
    },
    accessTokenRevokedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        delete ret.accessTokenHash;
        return ret;
      },
    },
  }
);

bookingSchema.index({ bookingDate: 1, bookingStatus: 1 });
bookingSchema.index({
  bookingDate: 1,
  bookingStatus: 1,
  startTime: 1,
  endTime: 1,
});
bookingSchema.index({ customer: 1, createdAt: -1 });
bookingSchema.index({ customerRecord: 1, createdAt: -1 });
bookingSchema.index({ phoneNumber: 1 });
bookingSchema.index({ email: 1 });
bookingSchema.index({ bookingStatus: 1, paymentStatus: 1, createdAt: -1 });
bookingSchema.index({ cancellationRequested: 1, bookingStatus: 1 });
bookingSchema.index({ bookingStatus: 1, holdExpiresAt: 1 });
bookingSchema.index({ accessTokenHash: 1 }, { sparse: true });
bookingSchema.index({ createdAt: -1 });

bookingSchema.pre('validate', function generateBookingId() {
  if (!this.bookingId) {
    const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const randomPart = crypto.randomBytes(2).toString('hex').toUpperCase();
    this.bookingId = `FM-${datePart}-${randomPart}`;
  }
});

export const Booking = mongoose.model('Booking', bookingSchema);
export default Booking;
