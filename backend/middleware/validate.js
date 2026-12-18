import { ApiError } from '../utils/ApiError.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_ALLOWED_PATTERN = /^\+?[0-9\s()-]{7,22}$/;
const OBJECT_ID_PATTERN = /^[0-9a-fA-F]{24}$/;

const INVALID = Symbol('invalid');

function pushError(errors, field, message) {
  errors.push({ field, message });
}

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function validateString(spec, raw, field, errors) {
  if (typeof raw !== 'string' && typeof raw !== 'number') {
    pushError(errors, field, 'Must be a string');
    return INVALID;
  }

  let value = String(raw);
  if (spec.trim !== false) value = value.trim();
  if (spec.lowercase) value = value.toLowerCase();

  if (value === '') {
    if (spec.required) {
      pushError(errors, field, 'Is required');
      return INVALID;
    }
    return '';
  }

  if (spec.minLength !== undefined && value.length < spec.minLength) {
    pushError(errors, field, `Must be at least ${spec.minLength} characters`);
    return INVALID;
  }
  if (spec.maxLength !== undefined && value.length > spec.maxLength) {
    pushError(errors, field, `Cannot exceed ${spec.maxLength} characters`);
    return INVALID;
  }
  if (spec.pattern && !spec.pattern.test(value)) {
    pushError(errors, field, spec.patternMessage || 'Invalid format');
    return INVALID;
  }
  if (spec.enum && !spec.enum.includes(value)) {
    pushError(errors, field, `Must be one of: ${spec.enum.join(', ')}`);
    return INVALID;
  }
  if (spec.email && !EMAIL_PATTERN.test(value)) {
    pushError(errors, field, 'Must be a valid email address');
    return INVALID;
  }
  if (spec.phone) {
    const digitCount = value.replace(/\D/g, '').length;
    if (!PHONE_ALLOWED_PATTERN.test(value) || digitCount < 7 || digitCount > 15) {
      pushError(errors, field, 'Must be a valid phone number (7-15 digits)');
      return INVALID;
    }
  }

  return value;
}

function validateNumber(spec, raw, field, errors) {
  if (typeof raw === 'boolean' || raw === null || raw === undefined) {
    pushError(errors, field, 'Must be a number');
    return INVALID;
  }
  if (typeof raw === 'string' && raw.trim() === '') {
    pushError(errors, field, 'Must be a number');
    return INVALID;
  }

  const value = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(value)) {
    pushError(errors, field, 'Must be a number');
    return INVALID;
  }
  if (spec.integer && !Number.isInteger(value)) {
    pushError(errors, field, 'Must be a whole number');
    return INVALID;
  }
  if (spec.min !== undefined && value < spec.min) {
    pushError(errors, field, `Must be at least ${spec.min}`);
    return INVALID;
  }
  if (spec.max !== undefined && value > spec.max) {
    pushError(errors, field, `Cannot exceed ${spec.max}`);
    return INVALID;
  }

  return value;
}

function validateBoolean(spec, raw, field, errors) {
  if (typeof raw === 'boolean') return raw;
  if (raw === 'true' || raw === '1' || raw === 1) return true;
  if (raw === 'false' || raw === '0' || raw === 0) return false;
  pushError(errors, field, 'Must be a boolean value');
  return INVALID;
}

function validateDate(spec, raw, field, errors) {
  const value = raw instanceof Date ? raw : new Date(raw);
  if (Number.isNaN(value.getTime())) {
    pushError(errors, field, 'Must be a valid date');
    return INVALID;
  }
  return value;
}

function validateObjectId(spec, raw, field, errors) {
  if (typeof raw !== 'string' || !OBJECT_ID_PATTERN.test(raw.trim())) {
    pushError(errors, field, 'Must be a valid MongoDB ObjectId');
    return INVALID;
  }
  return raw.trim();
}

function validateArray(spec, raw, field, errors) {
  if (!Array.isArray(raw)) {
    pushError(errors, field, 'Must be an array');
    return INVALID;
  }
  if (spec.maxItems !== undefined && raw.length > spec.maxItems) {
    pushError(errors, field, `Cannot contain more than ${spec.maxItems} items`);
    return INVALID;
  }

  if (spec.itemSchema) {
    const items = [];
    raw.forEach((item, index) => {
      const itemField = `${field}[${index}]`;
      if (!isPlainObject(item)) {
        pushError(errors, itemField, 'Must be an object');
        return;
      }
      const built = buildValidatedObject(spec.itemSchema, item, {
        errors,
        prefix: `${itemField}.`,
      });
      items.push(built);
    });
    return items;
  }

  if (spec.itemType === 'string') {
    const items = [];
    raw.forEach((item, index) => {
      const itemField = `${field}[${index}]`;
      if (typeof item !== 'string' && typeof item !== 'number') {
        pushError(errors, itemField, 'Must be a string');
        return;
      }
      const value = String(item).trim();
      if (!value) {
        if (spec.filterEmptyItems) return;
        pushError(errors, itemField, 'Must not be empty');
        return;
      }
      if (spec.itemMaxLength !== undefined && value.length > spec.itemMaxLength) {
        pushError(errors, itemField, `Cannot exceed ${spec.itemMaxLength} characters`);
        return;
      }
      items.push(value);
    });
    return items;
  }

  if (spec.itemType === 'number') {
    const items = [];
    raw.forEach((item, index) => {
      const itemField = `${field}[${index}]`;
      const value = typeof item === 'number' ? item : Number(item);
      if (typeof item === 'boolean' || !Number.isFinite(value)) {
        pushError(errors, itemField, 'Must be a number');
        return;
      }
      if (spec.itemInteger && !Number.isInteger(value)) {
        pushError(errors, itemField, 'Must be a whole number');
        return;
      }
      if (spec.itemMin !== undefined && value < spec.itemMin) {
        pushError(errors, itemField, `Must be at least ${spec.itemMin}`);
        return;
      }
      if (spec.itemMax !== undefined && value > spec.itemMax) {
        pushError(errors, itemField, `Cannot exceed ${spec.itemMax}`);
        return;
      }
      items.push(value);
    });
    return items;
  }

  return raw;
}

function validateField(spec, raw, field, errors, context) {
  let value;

  switch (spec.type) {
    case 'string':
      value = validateString(spec, raw, field, errors);
      break;
    case 'number':
      value = validateNumber(spec, raw, field, errors);
      break;
    case 'boolean':
      value = validateBoolean(spec, raw, field, errors);
      break;
    case 'date':
      value = validateDate(spec, raw, field, errors);
      break;
    case 'objectId':
      value = validateObjectId(spec, raw, field, errors);
      break;
    case 'array':
      value = validateArray(spec, raw, field, errors);
      break;
    default:
      pushError(errors, field, 'Unsupported field type');
      return INVALID;
  }

  if (value === INVALID) return INVALID;

  if (typeof spec.validate === 'function') {
    const customMessage = spec.validate(value, context);
    if (customMessage) {
      pushError(errors, field, customMessage);
      return INVALID;
    }
  }

  return value;
}

function buildValidatedObject(schema, source, { partial = false, errors, prefix = '' }) {
  const data = {};

  for (const [field, spec] of Object.entries(schema)) {
    const fieldPath = `${prefix}${field}`;
    const raw = source?.[field];

    if (raw === undefined || raw === null) {
      if (partial) continue;
      if (spec.required) {
        pushError(errors, fieldPath, 'Is required');
        continue;
      }
      if (spec.default !== undefined) {
        data[field] = typeof spec.default === 'function' ? spec.default() : spec.default;
      }
      continue;
    }

    const result = validateField(spec, raw, fieldPath, errors, source);
    if (result !== INVALID) data[field] = result;
  }

  return data;
}

/**
 * Express middleware factory for validating and sanitizing request bodies.
 * The sanitized result is stored on `req.validated`, never on `req.body`.
 */
export function validateBody(schema, options = {}) {
  const partial = Boolean(options.partial);

  return (req, _res, next) => {
    const errors = [];
    req.validated = buildValidatedObject(schema, req.body, {
      partial,
      errors,
    });

    if (errors.length > 0) {
      next(new ApiError(400, 'Validation failed', errors));
      return;
    }

    next();
  };
}

/**
 * Converts snake_case or alternate keys into the canonical schema key.
 * Useful for accepting `mobileNumber` as an alias for `phoneNumber`.
 */
export function aliasBodyFields(aliases) {
  return (req, _res, next) => {
    if (!isPlainObject(req.body)) {
      next();
      return;
    }
    for (const [target, sources] of Object.entries(aliases)) {
      if (req.body[target] !== undefined) continue;
      for (const source of sources) {
        if (req.body[source] !== undefined) {
          req.body[target] = req.body[source];
          break;
        }
      }
    }
    next();
  };
}

export function validateObjectIdParam(paramName = 'id') {
  return (req, _res, next) => {
    const value = req.params[paramName];
    if (typeof value !== 'string' || !OBJECT_ID_PATTERN.test(value)) {
      next(
        new ApiError(400, 'Validation failed', [
          {
            field: paramName,
            message: 'Must be a valid MongoDB ObjectId',
          },
        ])
      );
      return;
    }
    next();
  };
}

export function assertNonEmptyUpdate(data) {
  if (!data || Object.keys(data).length === 0) {
    throw new ApiError(400, 'No valid fields were provided for the update');
  }
}

export const patterns = {
  email: EMAIL_PATTERN,
  objectId: OBJECT_ID_PATTERN,
  time24h: /^([01]\d|2[0-3]):([0-5]\d)$/,
  month: /^\d{4}-(0[1-9]|1[0-2])$/,
};
