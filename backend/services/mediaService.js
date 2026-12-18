import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { v2 as cloudinary } from 'cloudinary';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const UPLOADS_ROOT = path.resolve(__dirname, '..', 'uploads');

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
export const ALLOWED_MEDIA_FOLDERS = ['gallery', 'packages', 'venue', 'decorations'];
export const ALLOWED_IMAGE_MIMES = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

export function isCloudinaryConfigured() {
  return Boolean(
    env.cloudinary.cloudName && env.cloudinary.apiKey && env.cloudinary.apiSecret
  );
}

function configureCloudinary() {
  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret,
    secure: true,
  });
}

export function sanitizeMediaFolder(folder) {
  const normalized = String(folder || 'gallery').trim().toLowerCase();
  return ALLOWED_MEDIA_FOLDERS.includes(normalized) ? normalized : 'gallery';
}

export function validateImageDataUrl(dataUrl) {
  const match = /^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/.exec(
    String(dataUrl || '').trim()
  );

  if (!match) {
    throw new ApiError(400, 'Validation failed', [
      { field: 'dataUrl', message: 'Invalid image data URL' },
    ]);
  }

  const mimeType = match[1].toLowerCase();
  const ext = ALLOWED_IMAGE_MIMES[mimeType];
  if (!ext) {
    throw new ApiError(400, 'Validation failed', [
      {
        field: 'dataUrl',
        message: 'Unsupported file type. Only JPEG, PNG, and WebP images are allowed.',
      },
    ]);
  }

  const buffer = Buffer.from(match[2], 'base64');
  if (!buffer.length || buffer.length > MAX_IMAGE_BYTES) {
    throw new ApiError(400, 'Validation failed', [
      {
        field: 'dataUrl',
        message: 'Image file size must be between 1 byte and 5 MB.',
      },
    ]);
  }

  if (!matchesImageMagicBytes(buffer, ext)) {
    throw new ApiError(400, 'Validation failed', [
      {
        field: 'dataUrl',
        message: 'File contents do not match a valid JPEG, PNG, or WebP image.',
      },
    ]);
  }

  return { mimeType, ext, buffer };
}

function matchesImageMagicBytes(buffer, ext) {
  if (ext === 'png') {
    return (
      buffer.length >= 8 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    );
  }
  if (ext === 'jpg') {
    return (
      buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff
    );
  }
  if (ext === 'webp') {
    return (
      buffer.length >= 12 &&
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}

export function buildOptimizedCloudinaryUrl(publicId) {
  if (!publicId || !isCloudinaryConfigured()) return '';
  configureCloudinary();
  return cloudinary.url(publicId, {
    secure: true,
    transformation: [{ quality: 'auto', fetch_format: 'auto' }],
  });
}

/**
 * Uploads an image securely on the backend. Uses Cloudinary with automatic
 * format/quality optimization when configured; falls back to local disk storage
 * in local development/test environments without Cloudinary credentials.
 */
export async function uploadMediaImage({ dataUrl, folder = 'gallery' }) {
  const { ext, buffer } = validateImageDataUrl(dataUrl);
  const safeFolder = sanitizeMediaFolder(folder);

  if (isCloudinaryConfigured()) {
    configureCloudinary();
    const result = await cloudinary.uploader.upload(dataUrl, {
      folder: `forever-moments/${safeFolder}`,
      resource_type: 'image',
      transformation: [{ quality: 'auto', fetch_format: 'auto' }],
    });

    const optimizedUrl =
      buildOptimizedCloudinaryUrl(result.public_id) || result.secure_url;

    return {
      imageUrl: optimizedUrl,
      publicId: result.public_id,
      provider: 'cloudinary',
      format: result.format || ext,
      bytes: result.bytes || buffer.length,
      width: result.width || null,
      height: result.height || null,
      fileName: path.basename(result.public_id),
    };
  }

  const targetDir = path.join(UPLOADS_ROOT, safeFolder);
  await fs.mkdir(targetDir, { recursive: true });
  const fileName = `${Date.now()}-${crypto.randomUUID()}.${ext}`;
  const targetPath = path.join(targetDir, fileName);
  await fs.writeFile(targetPath, buffer);

  return {
    imageUrl: `/uploads/${safeFolder}/${fileName}`,
    publicId: '',
    provider: 'local',
    format: ext,
    bytes: buffer.length,
    width: null,
    height: null,
    fileName,
  };
}

export async function deleteMediaImage(publicId) {
  const trimmed = String(publicId || '').trim();
  if (!trimmed || !isCloudinaryConfigured()) {
    return { deleted: false, reason: 'not_applicable' };
  }

  configureCloudinary();
  const result = await cloudinary.uploader.destroy(trimmed, {
    resource_type: 'image',
  });
  return { deleted: result?.result === 'ok', result: result?.result || 'unknown' };
}
