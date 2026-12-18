import { env } from '../config/env.js';
import { User } from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AUTH_COOKIE_NAME } from '../utils/cookies.js';
import { verifyAccessToken } from '../utils/jwt.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function cookieTokenFor(req) {
  const token = req.cookies?.[AUTH_COOKIE_NAME];
  return typeof token === 'string' && token.trim() ? token.trim() : null;
}

/**
 * Cookie authentication is vulnerable to CSRF when a browser sends the cookie
 * automatically. For state-changing requests we require the request to come
 * from an allowed frontend origin, or from a non-browser client (no Origin).
 */
function assertCookieRequestOrigin(req) {
  if (SAFE_METHODS.has(req.method)) return;

  const source = req.get('origin') || req.get('referer') || '';
  if (!source) return;

  let sourceOrigin = '';
  try {
    sourceOrigin = new URL(source).origin;
  } catch {
    throw new ApiError(403, 'This origin is not allowed to perform authenticated actions.');
  }

  if (!env.adminOrigins.includes(sourceOrigin)) {
    throw new ApiError(403, 'This origin is not allowed to perform authenticated actions.');
  }

  // Defense-in-depth CSRF check for browser requests using cookies
  if (req.get('origin') && req.get('x-admin-client') !== 'forever-moments-admin') {
    throw new ApiError(403, 'Missing required CSRF verification header.');
  }
}

function extractAuthToken(req) {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) {
    const token = header.slice(7).trim();
    if (token) return token;
  }

  const cookieToken = cookieTokenFor(req);
  if (cookieToken) {
    assertCookieRequestOrigin(req);
    return cookieToken;
  }

  return null;
}

export const protect = asyncHandler(async (req, _res, next) => {
  const token = extractAuthToken(req);
  if (!token) {
    throw new ApiError(401, 'Authentication required. Missing session or Bearer token.');
  }

  let decoded;
  try {
    decoded = verifyAccessToken(token);
  } catch {
    throw new ApiError(401, 'Invalid or expired authentication token.');
  }

  const user = await User.findById(decoded.sub).select('+tokenVersion');
  if (!user || user.isActive === false || (decoded.ver ?? 0) !== (user.tokenVersion ?? 0)) {
    throw new ApiError(401, 'Your session is no longer valid. Please sign in again.');
  }

  req.user = user;
  next();
});

export const optionalAuth = asyncHandler(async (req, _res, next) => {
  const token = extractAuthToken(req);
  if (!token) {
    next();
    return;
  }

  try {
    const decoded = verifyAccessToken(token);
    const user = await User.findById(decoded.sub).select('+tokenVersion');
    if (user && (decoded.ver ?? 0) === (user.tokenVersion ?? 0)) {
      req.user = user;
    }
  } catch {
    // Ignore invalid optional tokens on public endpoints
  }

  next();
});

export function authorize(...roles) {
  return (req, _res, next) => {
    if (!req.user) {
      next(new ApiError(401, 'Authentication required.'));
      return;
    }
    if (!roles.includes(req.user.role)) {
      next(new ApiError(403, 'You do not have permission to perform this action.'));
      return;
    }
    next();
  };
}
