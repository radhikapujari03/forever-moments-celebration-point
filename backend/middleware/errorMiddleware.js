import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

export function errorMiddleware(err, _req, res, _next) {
  const isOperational = err instanceof ApiError || Boolean(err.statusCode);
  let statusCode = err instanceof ApiError ? err.statusCode : err.statusCode || 500;
  let message =
    statusCode >= 500 && env.nodeEnv === 'production' && !isOperational
      ? 'Internal Server Error'
      : err.message || 'Internal Server Error';
  let errors = err.errors || [];

  // Normalize common Mongoose errors into clean operational responses without
  // reflecting raw values or internal stack details.
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${err.path}`;
  } else if (err.name === 'ValidationError') {
    statusCode = 400;
    message = 'Validation failed';
    errors = Object.values(err.errors || {}).map((item) => ({
      field: item.path,
      message: item.message,
    }));
  } else if (err.code === 11000) {
    statusCode = 409;
    const duplicateField = Object.keys(err.keyPattern || {})[0] || 'field';
    message = `Duplicate value for ${duplicateField}`;
  }

  const payload = {
    success: false,
    statusCode,
    message,
    errors,
    timestamp: new Date().toISOString(),
  };

  if (env.nodeEnv === 'development' && err.stack) {
    payload.stack = err.stack;
  }

  res.status(statusCode).json(payload);
}
