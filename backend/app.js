import path from 'node:path';
import { fileURLToPath } from 'node:url';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { corsOptions } from './config/corsOptions.js';
import { env } from './config/env.js';
import { errorMiddleware } from './middleware/errorMiddleware.js';
import { notFoundMiddleware } from './middleware/notFoundMiddleware.js';
import {
  apiLimiter,
  authLimiter,
  publicWriteLimiter,
  sanitizeMongoInput,
} from './middleware/securityMiddleware.js';
import apiRouter from './routes/index.js';
import { ApiResponse } from './utils/ApiResponse.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();

if (env.trustProxy) {
  app.set('trust proxy', env.trustProxy);
}
app.disable('x-powered-by');
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);
app.use(cors(corsOptions));
app.use(compression({ threshold: 1024 }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(sanitizeMongoInput);
app.use(
  '/uploads',
  express.static(path.resolve(__dirname, 'uploads'), {
    maxAge: '7d',
    etag: true,
    lastModified: true,
  })
);

if (env.nodeEnv !== 'test') {
  app.use(morgan(env.nodeEnv === 'development' ? 'dev' : 'combined'));
}

app.get('/', (_req, res) => {
  res
    .status(200)
    .json(
      new ApiResponse(
        200,
        {
          apiBase: '/api',
          versionedApiBase: '/api/v1',
          health: '/api/health',
          docs: '/api/v1',
        },
        'Forever Moments Celebration Point Backend API'
      )
    );
});

app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);
app.use('/api/admin/auth/login', authLimiter);
app.use('/api/v1/auth/login', authLimiter);
app.use('/api/v1/auth/register', authLimiter);
app.use('/api/v1/admin/auth/login', authLimiter);
app.use('/api/enquiries', publicWriteLimiter);
app.use('/api/v1/enquiries', publicWriteLimiter);
app.use('/api/reviews', publicWriteLimiter);
app.use('/api/v1/reviews', publicWriteLimiter);
app.use('/api/public/bookings', publicWriteLimiter);
app.use('/api/public/enquiries', publicWriteLimiter);
app.use('/api/public/reviews', publicWriteLimiter);
app.use('/api/v1/public/bookings', publicWriteLimiter);
app.use('/api/v1/public/enquiries', publicWriteLimiter);
app.use('/api/v1/public/reviews', publicWriteLimiter);
app.use('/api', apiLimiter, apiRouter);
app.use('/api/v1', apiLimiter, apiRouter);

app.use(notFoundMiddleware);
app.use(errorMiddleware);

export default app;
