import mongoose from 'mongoose';

export const REVIEW_APPROVAL_STATUSES = ['Pending', 'Approved', 'Rejected'];

const reviewSchema = new mongoose.Schema(
  {
    customerName: {
      type: String,
      required: [true, 'Customer name is required'],
      trim: true,
    },
    rating: {
      type: Number,
      required: [true, 'Rating is required'],
      min: [1, 'Rating must be at least 1'],
      max: [5, 'Rating cannot exceed 5'],
    },
    review: {
      type: String,
      required: [true, 'Review text is required'],
      trim: true,
      maxlength: [1000, 'Review cannot exceed 1000 characters'],
    },
    approvalStatus: {
      type: String,
      enum: REVIEW_APPROVAL_STATUSES,
      default: 'Pending',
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

reviewSchema.index({ approvalStatus: 1, createdAt: -1 });
reviewSchema.index({ approvalStatus: 1, rating: -1, createdAt: -1 });
reviewSchema.index({ rating: -1 });

export const Review = mongoose.model('Review', reviewSchema);
export default Review;
