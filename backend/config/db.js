import mongoose from 'mongoose';
import { assertDatabaseEnv, env } from './env.js';

const READY_STATE_MAP = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

export async function connectDB() {
  assertDatabaseEnv();

  const conn = await mongoose.connect(env.mongodbUri, {
    serverSelectionTimeoutMS: 8000,
  });

  console.log(
    `[MongoDB] Connected: ${conn.connection.host} (db: ${conn.connection.name})`
  );

  return conn;
}

export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

export function getDatabaseStatus() {
  const stateCode = mongoose.connection.readyState;
  return {
    state: READY_STATE_MAP[stateCode] || 'unknown',
    readyState: stateCode,
    host: mongoose.connection.host || null,
    name: mongoose.connection.name || null,
  };
}
