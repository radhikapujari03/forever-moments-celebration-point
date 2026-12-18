import { Review } from '../models/index.js';
import { REVIEW_APPROVAL_STATUSES } from '../models/Review.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { assertNonEmptyUpdate } from '../middleware/validate.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';
import {
  parseEnumQuery,
  parseNumberQuery,
  parseSort,
} from '../utils/query.js';

const SORTABLE_FIELDS = ['createdAt', 'rating'];

export const listReviews = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, {
    page: 1,
    limit: 12,
    maxLimit: 100,
  });
  const isAdmin = req.user?.role === 'admin';
  const sort = parseSort(req.query.sort, SORTABLE_FIELDS, '-createdAt');
  const rating = parseNumberQuery(req.query.rating, 'rating', { min: 1, max: 5 });

  const filter = {};
  if (rating !== undefined) filter.rating = rating;

  if (isAdmin) {
    const approvalStatus = parseEnumQuery(
      req.query.approvalStatus,
      REVIEW_APPROVAL_STATUSES,
      'approvalStatus'
    );
    if (approvalStatus) filter.approvalStatus = approvalStatus;
  } else {
    filter.approvalStatus = 'Approved';
  }

  const [items, total] = await Promise.all([
    Review.find(filter).sort(sort).skip(skip).limit(limit),
    Review.countDocuments(filter),
  ]);

  res.status(200).json(
    new ApiResponse(
      200,
      { items, pagination: buildPaginationMeta(total, page, limit) },
      'Reviews fetched successfully'
    )
  );
});

export const getReviewSummary = asyncHandler(async (_req, res) => {
  const rows = await Review.aggregate([
    { $match: { approvalStatus: 'Approved' } },
    {
      $group: {
        _id: null,
        averageRating: { $avg: '$rating' },
        totalReviews: { $sum: 1 },
      },
    },
  ]);

  const summary = rows[0] || { averageRating: 0, totalReviews: 0 };
  const distribution = await Review.aggregate([
    { $match: { approvalStatus: 'Approved' } },
    { $group: { _id: '$rating', count: { $sum: 1 } } },
  ]);

  const ratings = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  distribution.forEach((row) => {
    ratings[row._id] = row.count;
  });

  res.status(200).json(
    new ApiResponse(
      200,
      {
        averageRating: Number((summary.averageRating || 0).toFixed(2)),
        totalReviews: summary.totalReviews,
        distribution: ratings,
      },
      'Review summary fetched successfully'
    )
  );
});

export const getReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) {
    throw new ApiError(404, 'Review not found');
  }

  const isAdmin = req.user?.role === 'admin';
  if (!isAdmin && review.approvalStatus !== 'Approved') {
    throw new ApiError(404, 'Review not found');
  }

  res.status(200).json(new ApiResponse(200, { review }, 'Review fetched successfully'));
});

export const createReview = asyncHandler(async (req, res) => {
  const review = await Review.create({
    ...req.validated,
    approvalStatus: 'Pending',
  });

  res
    .status(201)
    .json(
      new ApiResponse(
        201,
        { review },
        'Review submitted successfully and is awaiting approval'
      )
    );
});

export const updateReview = asyncHandler(async (req, res) => {
  assertNonEmptyUpdate(req.validated);

  const review = await Review.findById(req.params.id);
  if (!review) {
    throw new ApiError(404, 'Review not found');
  }

  for (const [field, value] of Object.entries(req.validated)) {
    review[field] = value;
  }
  await review.save();

  res.status(200).json(new ApiResponse(200, { review }, 'Review updated successfully'));
});

export const deleteReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) {
    throw new ApiError(404, 'Review not found');
  }

  await review.deleteOne();
  res.status(204).send();
});
