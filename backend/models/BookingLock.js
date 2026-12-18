import mongoose from 'mongoose';

/**
 * Short-lived per-day mutex used to serialize slot writes.
 *
 * A single venue day can receive concurrent booking/confirmation requests.
 * The lock document is acquired atomically through MongoDB and expires on its
 * own, so a crashed request can never deadlock availability permanently.
 */
const bookingLockSchema = new mongoose.Schema(
  {
    _id: {
      type: String,
      required: true,
    },
    owner: {
      type: String,
      required: true,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
  },
  { versionKey: false }
);

bookingLockSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const BookingLock = mongoose.model('BookingLock', bookingLockSchema);
export default BookingLock;
