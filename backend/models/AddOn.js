import mongoose from 'mongoose';

export const ADD_ON_PRICING_TYPES = ['fixed', 'quote'];

const addOnSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: [true, 'Add-on key is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[a-z0-9-]+$/, 'Key may only contain lowercase letters, numbers and dashes'],
    },
    name: {
      type: String,
      required: [true, 'Add-on name is required'],
      trim: true,
      maxlength: [120, 'Add-on name cannot exceed 120 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, 'Description cannot exceed 500 characters'],
      default: '',
    },
    price: {
      type: Number,
      min: [0, 'Price cannot be negative'],
      default: 0,
    },
    pricingType: {
      type: String,
      enum: ADD_ON_PRICING_TYPES,
      default: 'fixed',
    },
    // Package names for which this add-on is already included free of charge.
    includedPackageNames: {
      type: [String],
      default: [],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    sortOrder: {
      type: Number,
      default: 0,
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

addOnSchema.index({ isActive: 1, sortOrder: 1 });

export const AddOn = mongoose.model('AddOn', addOnSchema);
export default AddOn;
