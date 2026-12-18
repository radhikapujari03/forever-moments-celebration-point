import mongoose from 'mongoose';

const packageVariantSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      required: [true, 'Variant id is required'],
      trim: true,
      lowercase: true,
      maxlength: [60, 'Variant id cannot exceed 60 characters'],
    },
    label: {
      type: String,
      required: [true, 'Variant label is required'],
      trim: true,
      maxlength: [120, 'Variant label cannot exceed 120 characters'],
    },
    price: {
      type: Number,
      required: [true, 'Variant price is required'],
      min: [0, 'Variant price cannot be negative'],
    },
    originalPrice: {
      type: Number,
      min: [0, 'Variant original price cannot be negative'],
      default: null,
    },
    description: {
      type: String,
      trim: true,
      maxlength: [300, 'Variant description cannot exceed 300 characters'],
      default: '',
    },
  },
  { _id: false }
);

const packageSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Package name is required'],
      unique: true,
      trim: true,
      maxlength: [100, 'Package name cannot exceed 100 characters'],
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    price: {
      type: Number,
      required: [true, 'Package price is required'],
      min: [0, 'Price cannot be negative'],
    },
    originalPrice: {
      type: Number,
      min: [0, 'Original price cannot be negative'],
      default: null,
    },
    durationMinutes: {
      type: Number,
      required: [true, 'Duration in minutes is required'],
      min: [15, 'Duration must be at least 15 minutes'],
    },
    durationLabel: {
      type: String,
      trim: true,
      default: '',
    },
    /**
     * Optional price variants (for example Standard with/without cake).
     * The base `price` remains the fallback when no variants are configured.
     */
    variants: {
      type: [packageVariantSchema],
      default: [],
    },
    minGuests: {
      type: Number,
      required: [true, 'Minimum guests is required'],
      min: [1, 'Minimum guests must be at least 1'],
      default: 1,
    },
    maxGuests: {
      type: Number,
      required: [true, 'Maximum guests is required'],
      min: [1, 'Maximum guests must be at least 1'],
    },
    features: {
      type: [String],
      default: [],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    image: {
      type: String,
      trim: true,
      default: '',
    },
    imagePublicId: {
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

packageSchema.index({ isActive: 1, price: 1 });
packageSchema.index({ isActive: 1, createdAt: -1 });
packageSchema.index({ price: 1 });

export const Package = mongoose.model('Package', packageSchema);
export default Package;
