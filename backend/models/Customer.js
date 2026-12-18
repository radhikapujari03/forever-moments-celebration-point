import mongoose from 'mongoose';

export function normalizeCustomerPhone(phone = '') {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return '';
  return digits.length > 10 ? digits.slice(-10) : digits;
}

const customerSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Customer name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    phone: {
      type: String,
      required: [true, 'Customer phone number is required'],
      trim: true,
    },
    normalizedPhone: {
      type: String,
      trim: true,
      unique: true,
      sparse: true,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: '',
    },
    totalBookings: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalEnquiries: {
      type: Number,
      default: 0,
      min: 0,
    },
    lastActivityAt: {
      type: Date,
      default: Date.now,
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

customerSchema.pre('validate', function syncNormalizedPhone() {
  if (this.phone && !this.normalizedPhone) {
    const normalized = normalizeCustomerPhone(this.phone);
    if (normalized) {
      this.normalizedPhone = normalized;
    }
  }
});

customerSchema.index({ phone: 1 });
customerSchema.index({ email: 1 });
customerSchema.index({ lastActivityAt: -1 });
customerSchema.index({ createdAt: -1 });

export const Customer = mongoose.model('Customer', customerSchema);
export default Customer;
