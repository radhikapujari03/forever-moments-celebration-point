import { REVIEW_APPROVAL_STATUSES } from '../models/Review.js';
import { nameField } from './common.js';

export const createReviewSchema = {
  customerName: nameField(),
  rating: {
    type: 'number',
    required: true,
    integer: true,
    min: 1,
    max: 5,
  },
  review: {
    type: 'string',
    required: true,
    trim: true,
    minLength: 5,
    maxLength: 1000,
  },
};

export const updateReviewSchema = {
  approvalStatus: {
    type: 'string',
    enum: REVIEW_APPROVAL_STATUSES,
  },
  customerName: nameField(),
  rating: {
    type: 'number',
    integer: true,
    min: 1,
    max: 5,
  },
  review: {
    type: 'string',
    trim: true,
    minLength: 5,
    maxLength: 1000,
  },
};
