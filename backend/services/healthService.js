import { getDatabaseStatus } from '../config/db.js';
import { env } from '../config/env.js';

export function getHealthPayload() {
  const db = getDatabaseStatus();
  return {
    service: 'Forever Moments Celebration Point API',
    environment: env.nodeEnv,
    uptimeSeconds: Math.round(process.uptime()),
    database: db,
  };
}
