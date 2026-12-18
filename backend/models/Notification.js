import mongoose from 'mongoose';

export const NOTIFICATION_EVENT_TYPES = [
  'booking_submitted',
  'booking_confirmed',
  'booking_rejected',
  'booking_cancelled',
  'booking_completed',
];

export const EMAIL_DELIVERY_STATUSES = [
  'not_applicable',
  'skipped_unconfigured',
  'sent',
  'failed',
];

const notificationSchema = new mongoose.Schema(
  {
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    bookingRef: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      default: null,
    },
    bookingId: {
      type: String,
      trim: true,
      default: '',
    },
    eventType: {
      type: String,
      enum: NOTIFICATION_EVENT_TYPES,
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },
    isRead: {
      type: Boolean,
      default: false,
    },
    readAt: {
      type: Date,
      default: null,
    },
    emailStatus: {
      type: String,
      enum: EMAIL_DELIVERY_STATUSES,
      default: 'not_applicable',
    },
    emailError: {
      type: String,
      trim: true,
      default: '',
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

notificationSchema.index({ recipient: 1, createdAt: -1 });
notificationSchema.index({ recipient: 1, isRead: 1 });
notificationSchema.index({ bookingRef: 1, eventType: 1 });

export const Notification = mongoose.model('Notification', notificationSchema);
export default Notification;
