import { rateLimit } from 'express-rate-limit';
import { env } from '../config/env.js';

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Recursively strips MongoDB query operators ($-prefixed keys) and dotted
 * path keys from incoming objects so NoSQL operator injection cannot reach
 * Mongoose queries even on unvalidated query/param paths.
 */
export function stripMongoOperators(target) {
  if (Array.isArray(target)) {
    return target.map((item) => stripMongoOperators(item));
  }
  if (!isPlainObject(target)) {
    return target;
  }

  const cleaned = {};
  for (const [key, value] of Object.entries(target)) {
    if (key.startsWith('$') || key.includes('.')) {
      continue;
    }
    cleaned[key] = stripMongoOperators(value);
  }
  return cleaned;
}

function sanitizeInPlace(obj) {
  if (Array.isArray(obj)) {
    let stripped = false;
    for (let i = 0; i < obj.length; i += 1) {
      if (isPlainObject(obj[i]) || Array.isArray(obj[i])) {
        if (sanitizeInPlace(obj[i])) stripped = true;
      }
    }
    return stripped;
  }
  if (!isPlainObject(obj)) return false;

  let stripped = false;
  for (const key of Object.keys(obj)) {
    if (key.startsWith('$') || key.includes('.')) {
      delete obj[key];
      stripped = true;
      continue;
    }
    const child = obj[key];
    if (sanitizeInPlace(child)) {
      stripped = true;
      if (isPlainObject(child) && Object.keys(child).length === 0) {
        delete obj[key];
      }
    }
  }
  return stripped;
}

export function sanitizeMongoInput(req, _res, next) {
  if (req.body && (isPlainObject(req.body) || Array.isArray(req.body))) {
    sanitizeInPlace(req.body);
  }
  if (req.query && isPlainObject(req.query)) {
    sanitizeInPlace(req.query);
  }
  if (req.params && isPlainObject(req.params)) {
    sanitizeInPlace(req.params);
  }
  next();
}

function buildRateLimitHandler(message) {
  return (_req, res) => {
    res.status(429).json({
      success: false,
      statusCode: 429,
      message,
      errors: [],
      timestamp: new Date().toISOString(),
    });
  };
}

export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.nodeEnv === 'test' ? 1000 : 300,
  standardHeaders: true,
  legacyHeaders: false,
  handler: buildRateLimitHandler('Too many requests. Please slow down and try again shortly.'),
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.nodeEnv === 'test' ? 200 : 25,
  standardHeaders: true,
  legacyHeaders: false,
  handler: buildRateLimitHandler(
    'Too many authentication attempts. Please wait a few minutes before trying again.'
  ),
});

export const publicWriteLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.nodeEnv === 'test' ? 300 : 60,
  standardHeaders: true,
  legacyHeaders: false,
  handler: buildRateLimitHandler(
    'Too many submissions from this network. Please try again in a few minutes.'
  ),
});
