import { ApiError } from './ApiError.js';

export function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function parseSort(sortParam, allowedFields, fallback = '-createdAt') {
  if (!sortParam) return fallback;

  const field = String(sortParam).trim().replace(/^-/, '');
  if (!allowedFields.includes(field)) {
    throw new ApiError(400, 'Validation failed', [
      {
        field: 'sort',
        message: `Sort must be one of: ${allowedFields
          .map((item) => `-${item}`)
          .join(', ')}`,
      },
    ]);
  }

  return String(sortParam).startsWith('-') ? `-${field}` : field;
}

export function parseEnumQuery(value, allowed, field) {
  if (value === undefined || value === '') return undefined;
  const normalized = String(value);
  if (!allowed.includes(normalized)) {
    throw new ApiError(400, 'Validation failed', [
      { field, message: `Must be one of: ${allowed.join(', ')}` },
    ]);
  }
  return normalized;
}

export function parseNumberQuery(value, field, { min, max } = {}) {
  if (value === undefined || value === '') return undefined;
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    throw new ApiError(400, 'Validation failed', [
      { field, message: 'Must be a number' },
    ]);
  }
  if (min !== undefined && parsed < min) {
    throw new ApiError(400, 'Validation failed', [
      { field, message: `Must be at least ${min}` },
    ]);
  }
  if (max !== undefined && parsed > max) {
    throw new ApiError(400, 'Validation failed', [
      { field, message: `Cannot exceed ${max}` },
    ]);
  }
  return parsed;
}

export function parseBooleanQuery(value, fallback = false) {
  if (value === undefined || value === '') return fallback;
  if (value === 'true' || value === '1' || value === true || value === 1) return true;
  if (value === 'false' || value === '0' || value === false || value === 0) return false;
  return fallback;
}

export function parseDateBoundary(value, field) {
  if (value === undefined || value === '') return undefined;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new ApiError(400, 'Validation failed', [
      { field, message: 'Must be a valid date' },
    ]);
  }
  return date;
}

export function buildRegexFilter(search, fields) {
  if (!search || !String(search).trim()) return null;
  const pattern = new RegExp(escapeRegex(String(search).trim()), 'i');
  return fields.map((field) => ({ [field]: pattern }));
}
