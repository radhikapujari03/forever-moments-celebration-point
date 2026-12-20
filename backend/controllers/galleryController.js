import { logAdminAction } from '../services/adminAuditService.js';
import { Gallery } from '../models/index.js';
import { deleteMediaImage, uploadMediaImage } from '../services/mediaService.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';
import {
  buildRegexFilter,
  parseBooleanQuery,
  parseSort,
} from '../utils/query.js';

const SORTABLE_FIELDS = ['createdAt', 'title', 'category'];

function buildVisibilityFilter(req) {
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

  return filter;
}

export const listGallery = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, {
    page: 1,
    limit: 12,
    maxLimit: 100,
  });
  const sort = parseSort(req.query.sort, SORTABLE_FIELDS, '-createdAt');

  const filter = buildVisibilityFilter(req);
  if (req.query.category) {
    filter.category = String(req.query.category).trim();
  }

  const searchFilter = buildRegexFilter(req.query.search, ['title', 'description']);
  if (searchFilter) filter.$or = searchFilter;

  const items = await Gallery.find(filter).sort(sort).skip(skip).limit(limit).lean();
  const total =
    skip === 0 && items.length < limit ? items.length : await Gallery.countDocuments(filter);

  res.status(200).json(
    new ApiResponse(
      200,
      { items, pagination: buildPaginationMeta(total, page, limit) },
      'Gallery images fetched successfully'
    )
  );
});

export const listGalleryCategories = asyncHandler(async (req, res) => {
  const filter = buildVisibilityFilter(req);
  const categories = await Gallery.distinct('category', filter);

  res
    .status(200)
    .json(
      new ApiResponse(
        200,
        { categories: categories.filter(Boolean).sort() },
        'Gallery categories fetched successfully'
      )
    );
});

export const getGalleryItem = asyncHandler(async (req, res) => {
  const item = await Gallery.findById(req.params.id).lean();
  if (!item) {
    throw new ApiError(404, 'Gallery image not found');
  }

  const isAdmin = req.user?.role === 'admin';
  if (!item.isActive && !isAdmin) {
    throw new ApiError(404, 'Gallery image not found');
  }

  res
    .status(200)
    .json(new ApiResponse(200, { image: item }, 'Gallery image fetched successfully'));
});

export const createGalleryItem = asyncHandler(async (req, res) => {
  const item = await Gallery.create(req.validated);

  await logAdminAction({
    admin: req.user,
    action: 'GALLERY_CREATED',
    resourceType: 'Gallery',
    resourceId: item._id,
    summary: `Added gallery image ${item.title}`,
    req,
  });

  res
    .status(201)
    .json(new ApiResponse(201, { image: item }, 'Gallery image created successfully'));
});

export const updateGalleryItem = asyncHandler(async (req, res) => {
  const item = await Gallery.findById(req.params.id);
  if (!item) {
    throw new ApiError(404, 'Gallery image not found');
  }

  const previousPublicId = item.cloudinaryPublicId;

  for (const [field, value] of Object.entries(req.validated)) {
    item[field] = value;
  }
  await item.save();

  if (previousPublicId && previousPublicId !== item.cloudinaryPublicId) {
    await deleteMediaImage(previousPublicId).catch(() => {});
  }

  await logAdminAction({
    admin: req.user,
    action: 'GALLERY_UPDATED',
    resourceType: 'Gallery',
    resourceId: item._id,
    summary: `Updated gallery image ${item.title}`,
    req,
  });

  res
    .status(200)
    .json(new ApiResponse(200, { image: item }, 'Gallery image updated successfully'));
});

export const uploadGalleryImage = asyncHandler(async (req, res) => {
  const { dataUrl } = req.validated;
  const asset = await uploadMediaImage({ dataUrl, folder: 'gallery' });

  res
    .status(201)
    .json(new ApiResponse(201, asset, 'Image uploaded successfully'));
});

export const deleteGalleryItem = asyncHandler(async (req, res) => {
  const item = await Gallery.findById(req.params.id);
  if (!item) {
    throw new ApiError(404, 'Gallery image not found');
  }

  if (item.cloudinaryPublicId) {
    await deleteMediaImage(item.cloudinaryPublicId).catch(() => {});
  }

  const deletedTitle = item.title;
  await item.deleteOne();

  await logAdminAction({
    admin: req.user,
    action: 'GALLERY_DELETED',
    resourceType: 'Gallery',
    resourceId: req.params.id,
    summary: `Deleted gallery image ${deletedTitle}`,
    req,
  });

  res.status(204).send();
});
