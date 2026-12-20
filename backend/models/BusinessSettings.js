import mongoose from 'mongoose';

const TIME_24H_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

const holidaySchema = new mongoose.Schema(
  {
    date: {
      type: Date,
      required: [true, 'Holiday date is required'],
    },
    label: {
      type: String,
      trim: true,
      maxlength: [120, 'Holiday label cannot exceed 120 characters'],
      default: '',
    },
  },
  { _id: false }
);

/**
 * Singleton document holding the venue's bookable operating configuration.
 *
 * Nothing here is hard-coded at request time. The defaults mirror the values
 * that were previously supplied through environment variables so an existing
 * deployment keeps working, and every field can then be changed by an admin
 * through the settings API.
 */
const businessSettingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      unique: true,
      default: 'default',
      immutable: true,
    },
    openTime: {
      type: String,
      trim: true,
      default: '10:00',
      match: [TIME_24H_REGEX, 'Opening time must use HH:MM (24-hour) format'],
    },
    closeTime: {
      type: String,
      trim: true,
      default: '22:00',
      match: [TIME_24H_REGEX, 'Closing time must use HH:MM (24-hour) format'],
    },
    slotIntervalMinutes: {
      type: Number,
      min: [5, 'Slot interval must be at least 5 minutes'],
      max: [720, 'Slot interval cannot exceed 720 minutes'],
      default: 60,
    },
    bufferMinutes: {
      type: Number,
      min: [0, 'Buffer cannot be negative'],
      max: [240, 'Buffer cannot exceed 240 minutes'],
      default: 0,
    },
    pendingHoldMinutes: {
      type: Number,
      min: [0, 'Pending hold cannot be negative'],
      max: [10080, 'Pending hold cannot exceed 7 days'],
      default: 1440,
    },
    bookingHorizonDays: {
      type: Number,
      min: [1, 'Booking horizon must be at least 1 day'],
      max: [730, 'Booking horizon cannot exceed 730 days'],
      default: 90,
    },
    minNoticeMinutes: {
      type: Number,
      min: [0, 'Minimum notice cannot be negative'],
      max: [43200, 'Minimum notice cannot exceed 30 days'],
      default: 0,
    },
    // 0 = Sunday ... 6 = Saturday
    weeklyClosedDays: {
      type: [Number],
      default: [],
    },
    holidays: {
      type: [holidaySchema],
      default: [],
    },
    isAcceptingBookings: {
      type: Boolean,
      default: true,
    },
    timezone: {
      type: String,
      trim: true,
      default: 'Asia/Kolkata',
    },
    whatsappNumber: {
      type: String,
      trim: true,
      maxlength: [25, 'WhatsApp number cannot exceed 25 characters'],
      default: '',
    },
    businessName: {
      type: String,
      trim: true,
      maxlength: [120, 'Business name cannot exceed 120 characters'],
      default: 'Forever Moments Celebration Point',
    },
    businessDescription: {
      type: String,
      trim: true,
      maxlength: [1000, 'Business description cannot exceed 1000 characters'],
      default: '',
    },
    contactNumber: {
      type: String,
      trim: true,
      maxlength: [25, 'Contact number cannot exceed 25 characters'],
      default: '',
    },
    contactEmail: {
      type: String,
      trim: true,
      lowercase: true,
      maxlength: [120, 'Email cannot exceed 120 characters'],
      default: '',
    },
    businessAddress: {
      type: String,
      trim: true,
      maxlength: [500, 'Business address cannot exceed 500 characters'],
      default: '',
    },
    googleMapsUrl: {
      type: String,
      trim: true,
      maxlength: [1000, 'Google Maps URL cannot exceed 1000 characters'],
      default: '',
    },
    instagramUrl: {
      type: String,
      trim: true,
      maxlength: [500, 'Instagram URL cannot exceed 500 characters'],
      default: '',
    },
    facebookUrl: {
      type: String,
      trim: true,
      maxlength: [500, 'Facebook URL cannot exceed 500 characters'],
      default: '',
    },
    cancellationPolicy: {
      type: String,
      trim: true,
      maxlength: [2000, 'Cancellation policy cannot exceed 2000 characters'],
      default: '',
    },
    logoUrl: {
      type: String,
      trim: true,
      maxlength: [2000, 'Logo URL cannot exceed 2000 characters'],
      default: '',
    },
    logoPublicId: {
      type: String,
      trim: true,
      maxlength: [300, 'Logo public ID cannot exceed 300 characters'],
      default: '',
    },
    heroImageUrl: {
      type: String,
      trim: true,
      maxlength: [2000, 'Hero image URL cannot exceed 2000 characters'],
      default: '',
    },
    heroImagePublicId: {
      type: String,
      trim: true,
      maxlength: [300, 'Hero image public ID cannot exceed 300 characters'],
      default: '',
    },
    aboutContent: {
      type: String,
      trim: true,
      maxlength: [5000, 'About section content cannot exceed 5000 characters'],
      default: '',
    },
    showGallery: {
      type: Boolean,
      default: true,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

businessSettingsSchema.index({ 'holidays.date': 1 });

export const BusinessSettings = mongoose.model(
  'BusinessSettings',
  businessSettingsSchema
);
export default BusinessSettings;
