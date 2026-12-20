import { logAdminAction } from '../services/adminAuditService.js';
import { Booking, Package } from '../models/index.js';
import { deleteMediaImage } from '../services/mediaService.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';
import {
  buildRegexFilter,
  parseBooleanQuery,
  parseNumberQuery,
  parseSort,
} from '../utils/query.js';

const SORTABLE_FIELDS = [
  'createdAt',
  'name',
  'price',
  'originalPrice',
  'durationMinutes',
];

function validateGuestBounds(minGuests, maxGuests) {
  if (maxGuests < minGuests) {
    throw new ApiError(400, 'Validation failed', [
      {
        field: 'maxGuests',
        message: 'Maximum guests cannot be less than minimum guests',
      },
    ]);
  }
}

function validateVariantIds(variants = []) {
  const seen = new Set();
  for (const variant of variants) {
    const id = String(variant.id || '').toLowerCase();
    if (seen.has(id)) {
      throw new ApiError(400, 'Validation failed', [
        { field: 'variants', message: `Duplicate variant id: ${id}` },
      ]);
    }
    seen.add(id);
  }
}

export const listPackages = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, {
    page: 1,
    limit: 12,
    maxLimit: 100,
  });
  const isAdmin = req.user?.role === 'admin';
  const sort = parseSort(req.query.sort, SORTABLE_FIELDS, 'price');
  const minPrice = parseNumberQuery(req.query.minPrice, 'minPrice', { min: 0 });
  const maxPrice = parseNumberQuery(req.query.maxPrice, 'maxPrice', { min: 0 });
  const minGuests = parseNumberQuery(req.query.minGuests, 'minGuests', { min: 1 });

  if (minPrice !== undefined && maxPrice !== undefined && maxPrice < minPrice) {
    throw new ApiError(400, 'Validation failed', [
      { field: 'maxPrice', message: 'maxPrice cannot be less than minPrice' },
    ]);
  }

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

  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.price = {};
    if (minPrice !== undefined) filter.price.$gte = minPrice;
    if (maxPrice !== undefined) filter.price.$lte = maxPrice;
  }
  if (minGuests !== undefined) filter.maxGuests = { $gte: minGuests };

  const searchFilter = buildRegexFilter(req.query.search, ['name', 'description']);
  if (searchFilter) filter.$or = searchFilter;

  const items = await Package.find(filter).sort(sort).skip(skip).limit(limit).lean();
  const total =
    skip === 0 && items.length < limit ? items.length : await Package.countDocuments(filter);

  res.status(200).json(
    new ApiResponse(
      200,
      { items, pagination: buildPaginationMeta(total, page, limit) },
      'Packages fetched successfully'
    )
  );
});

export const getPackage = asyncHandler(async (req, res) => {
  const pkg = await Package.findById(req.params.id).lean();
  if (!pkg) {
    throw new ApiError(404, 'Package not found');
  }

  const isAdmin = req.user?.role === 'admin';
  if (!pkg.isActive && !isAdmin) {
    throw new ApiError(404, 'Package not found');
  }

  res.status(200).json(new ApiResponse(200, { package: pkg }, 'Package fetched successfully'));
});

export const createPackage = asyncHandler(async (req, res) => {
  const data = req.validated;
  validateGuestBounds(data.minGuests, data.maxGuests);
  validateVariantIds(data.variants);

  const existing = await Package.exists({ name: data.name });
  if (existing) {
    throw new ApiError(409, 'A package with this name already exists');
  }

  const pkg = await Package.create(data);

  await logAdminAction({
    admin: req.user,
    action: 'PACKAGE_CREATED',
    resourceType: 'Package',
    resourceId: pkg._id,
    summary: `Created package ${pkg.name}`,
    req,
  });

  res.status(201).json(new ApiResponse(201, { package: pkg }, 'Package created successfully'));
});

export const updatePackage = asyncHandler(async (req, res) => {
  const updates = req.validated;
  const pkg = await Package.findById(req.params.id);
  if (!pkg) {
    throw new ApiError(404, 'Package not found');
  }

  if (updates.name && updates.name !== pkg.name) {
    const existing = await Package.exists({ name: updates.name, _id: { $ne: pkg._id } });
    if (existing) {
      throw new ApiError(409, 'A package with this name already exists');
    }
  }

  const previousPublicId = pkg.imagePublicId;

  for (const [field, value] of Object.entries(updates)) {
    pkg[field] = value;
  }

  validateGuestBounds(pkg.minGuests, pkg.maxGuests);
  validateVariantIds(pkg.variants);
  await pkg.save();

  if (previousPublicId && previousPublicId !== pkg.imagePublicId) {
    await deleteMediaImage(previousPublicId).catch(() => {});
  }

  await logAdminAction({
    admin: req.user,
    action: 'PACKAGE_UPDATED',
    resourceType: 'Package',
    resourceId: pkg._id,
    summary: `Updated package ${pkg.name}`,
    req,
  });

  res.status(200).json(new ApiResponse(200, { package: pkg }, 'Package updated successfully'));
});

export const deletePackage = asyncHandler(async (req, res) => {
  const pkg = await Package.findById(req.params.id);
  if (!pkg) {
    throw new ApiError(404, 'Package not found');
  }

  const bookingCount = await Booking.countDocuments({ packageRef: pkg._id });
  if (bookingCount > 0) {
    throw new ApiError(
      409,
      'This package is referenced by existing bookings. Deactivate it instead of deleting.'
    );
  }

  if (pkg.imagePublicId) {
    await deleteMediaImage(pkg.imagePublicId).catch(() => {});
  }

  const deletedName = pkg.name;
  await pkg.deleteOne();

  await logAdminAction({
    admin: req.user,
    action: 'PACKAGE_DELETED',
    resourceType: 'Package',
    resourceId: req.params.id,
    summary: `Deleted package ${deletedName}`,
    req,
  });

  res.status(204).send();
});
