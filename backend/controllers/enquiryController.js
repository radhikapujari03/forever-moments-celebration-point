import { Enquiry } from '../models/index.js';
import { upsertCustomerFromActivity } from '../services/customerService.js';
import { ENQUIRY_STATUSES } from '../models/Enquiry.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';
import { buildRegexFilter, parseEnumQuery, parseSort } from '../utils/query.js';
import { assertNonEmptyUpdate } from '../middleware/validate.js';

const SORTABLE_FIELDS = ['createdAt', 'status', 'customerName'];

export const createEnquiry = asyncHandler(async (req, res) => {
  const enquiry = await Enquiry.create({
    ...req.validated,
    status: 'New',
  });

  await upsertCustomerFromActivity({
    name: req.validated.customerName,
    phone: req.validated.phone,
    email: req.validated.email || '',
    activity: 'enquiry',
  }).catch(() => null);

  res.status(201).json(
    new ApiResponse(
      201,
      {
        enquiry: {
          _id: enquiry._id,
          occasion: enquiry.subject,
          status: enquiry.status,
          createdAt: enquiry.createdAt,
        },
      },
      'Enquiry submitted successfully'
    )
  );
});

export const listEnquiries = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, {
    page: 1,
    limit: 20,
    maxLimit: 100,
  });
  const status = parseEnumQuery(req.query.status, ENQUIRY_STATUSES, 'status');
  const sort = parseSort(req.query.sort, SORTABLE_FIELDS, '-createdAt');

  const filter = {};
  if (status) filter.status = status;

  const searchFilter = buildRegexFilter(req.query.search, [
    'customerName',
    'phone',
    'email',
    'subject',
    'message',
  ]);
  if (searchFilter) filter.$or = searchFilter;

  const [items, total] = await Promise.all([
    Enquiry.find(filter).sort(sort).skip(skip).limit(limit),
    Enquiry.countDocuments(filter),
  ]);

  res.status(200).json(
    new ApiResponse(
      200,
      { items, pagination: buildPaginationMeta(total, page, limit) },
      'Enquiries fetched successfully'
    )
  );
});

export const getEnquiry = asyncHandler(async (req, res) => {
  const enquiry = await Enquiry.findById(req.params.id);
  if (!enquiry) {
    throw new ApiError(404, 'Enquiry not found');
  }

  res
    .status(200)
    .json(new ApiResponse(200, { enquiry }, 'Enquiry fetched successfully'));
});

export const updateEnquiry = asyncHandler(async (req, res) => {
  assertNonEmptyUpdate(req.validated);

  const enquiry = await Enquiry.findById(req.params.id);
  if (!enquiry) {
    throw new ApiError(404, 'Enquiry not found');
  }

  for (const [field, value] of Object.entries(req.validated)) {
    enquiry[field] = value;
  }
  await enquiry.save();

  res
    .status(200)
    .json(new ApiResponse(200, { enquiry }, 'Enquiry updated successfully'));
});

export const deleteEnquiry = asyncHandler(async (req, res) => {
  const enquiry = await Enquiry.findById(req.params.id);
  if (!enquiry) {
    throw new ApiError(404, 'Enquiry not found');
  }

  await enquiry.deleteOne();
  res.status(204).send();
});
