import {
  ALLOWED_IMAGE_MIMES,
  ALLOWED_MEDIA_FOLDERS,
  MAX_IMAGE_BYTES,
  deleteMediaImage,
  isCloudinaryConfigured,
  uploadMediaImage,
} from '../services/mediaService.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getMediaStatus = asyncHandler(async (_req, res) => {
  res.status(200).json(
    new ApiResponse(
      200,
      {
        provider: isCloudinaryConfigured() ? 'cloudinary' : 'local',
        cloudinaryConfigured: isCloudinaryConfigured(),
        maxFileSizeBytes: MAX_IMAGE_BYTES,
        allowedMimeTypes: Object.keys(ALLOWED_IMAGE_MIMES),
        allowedFolders: ALLOWED_MEDIA_FOLDERS,
      },
      'Media configuration fetched successfully'
    )
  );
});

export const uploadMedia = asyncHandler(async (req, res) => {
  const { dataUrl, folder } = req.validated;
  const asset = await uploadMediaImage({ dataUrl, folder });

  res
    .status(201)
    .json(new ApiResponse(201, asset, 'Image uploaded successfully'));
});

export const deleteMedia = asyncHandler(async (req, res) => {
  const publicId = req.body?.publicId || req.query?.publicId || '';
  if (!publicId) {
    throw new ApiError(400, 'Validation failed', [
      { field: 'publicId', message: 'Cloudinary publicId is required' },
    ]);
  }

  const outcome = await deleteMediaImage(publicId);
  res
    .status(200)
    .json(new ApiResponse(200, outcome, 'Media deletion processed'));
});
