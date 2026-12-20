import { ADD_ON_PRICING_TYPES } from '../models/AddOn.js';
import { AddOn } from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  buildPaginationMeta,
  parsePagination,
} from '../utils/pagination.js';
import { buildRegexFilter, parseBooleanQuery } from '../utils/query.js';
import { assertNonEmptyUpdate } from '../middleware/validate.js';

export const listAddOns = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, {
    page: 1,
    limit: 50,
    maxLimit: 100,
  });
  const isAdmin = req.user?.role === 'admin';

  const filter = {};
  if (isAdmin) {
    if (req.query.isActive !== undefined) {
      filter.isActive = parseBooleanQuery(req.query.isActive, true);
    } else if (!parseBooleanQuery(req.query.includeInactive, false)) {
      filter.isActive = true;
    }
  } else {
    filter.isActive = true;
  }

  const searchFilter = buildRegexFilter(req.query.search, ['name', 'description', 'key']);
  if (searchFilter) filter.$or = searchFilter;

  const items = await AddOn.find(filter).sort('sortOrder name').skip(skip).limit(limit).lean();
  const total =
    skip === 0 && items.length < limit ? items.length : await AddOn.countDocuments(filter);

  res.status(200).json(
    new ApiResponse(
      200,
      { items, pagination: buildPaginationMeta(total, page, limit) },
      'Add-on services fetched successfully'
    )
  );
});

export const getAddOn = asyncHandler(async (req, res) => {
  const addOn = await AddOn.findById(req.params.id).lean();
  if (!addOn || (!addOn.isActive && req.user?.role !== 'admin')) {
    throw new ApiError(404, 'Add-on service not found');
  }

  res
    .status(200)
    .json(new ApiResponse(200, { addOn }, 'Add-on service fetched successfully'));
});

export const createAddOn = asyncHandler(async (req, res) => {
  const data = req.validated;

  if (!ADD_ON_PRICING_TYPES.includes(data.pricingType)) {
    throw new ApiError(400, 'Validation failed', [
      { field: 'pricingType', message: 'Unsupported pricing type' },
    ]);
  }

  const existing = await AddOn.exists({ key: data.key });
  if (existing) {
    throw new ApiError(409, 'An add-on service with this key already exists');
  }

  const addOn = await AddOn.create(data);
  res
    .status(201)
    .json(new ApiResponse(201, { addOn }, 'Add-on service created successfully'));
});

export const updateAddOn = asyncHandler(async (req, res) => {
  const updates = req.validated;
  assertNonEmptyUpdate(updates);

  const addOn = await AddOn.findById(req.params.id);
  if (!addOn) {
    throw new ApiError(404, 'Add-on service not found');
  }

  if (updates.key && updates.key !== addOn.key) {
    const existing = await AddOn.exists({ key: updates.key, _id: { $ne: addOn._id } });
    if (existing) {
      throw new ApiError(409, 'An add-on service with this key already exists');
    }
  }

  for (const [field, value] of Object.entries(updates)) {
    addOn[field] = value;
  }

  await addOn.save();
  res
    .status(200)
    .json(new ApiResponse(200, { addOn }, 'Add-on service updated successfully'));
});

export const deleteAddOn = asyncHandler(async (req, res) => {
  const addOn = await AddOn.findById(req.params.id);
  if (!addOn) {
    throw new ApiError(404, 'Add-on service not found');
  }

  await addOn.deleteOne();
  res.status(204).send();
});
