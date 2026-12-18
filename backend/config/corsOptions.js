import { env } from './env.js';
import { ApiError } from '../utils/ApiError.js';

function isAdminPath(path = '') {
  return /^\/api(?:\/v\d+)?\/admin(?:\/|$)/.test(path) || /^\/api(?:\/v\d+)?\/auth(?:\/|$)/.test(path);
}

/**
 * Dynamic origin allowlist:
 * - Admin routes only permit configured ADMIN_ORIGINS with credentials.
 * - Public routes permit CUSTOMER_ORIGINS & ADMIN_ORIGINS without credentials.
 */
export function corsOptionsDelegate(req, callback) {
  const origin = req.headers.origin;
  const adminRoute = isAdminPath(req.originalUrl || req.path || '');

  if (!origin) {
    callback(null, {
      origin: false,
      credentials: adminRoute,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Admin-Client'],
    });
    return;
  }

  const allowedPool = adminRoute ? env.adminOrigins : env.corsOrigins;
  if (!allowedPool.includes(origin)) {
    callback(new ApiError(403, `CORS policy blocked origin: ${origin}`));
    return;
  }

  callback(null, {
    origin: true,
    credentials: adminRoute,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Admin-Client'],
  });
}

export const corsOptions = corsOptionsDelegate;
