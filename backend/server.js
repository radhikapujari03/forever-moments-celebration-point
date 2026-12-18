import app from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { assertProductionEnv, env } from './config/env.js';

let server;

async function startServer() {
  try {
    assertProductionEnv();
    await connectDB();
    server = app.listen(env.port, () => {
      console.log(
        `[Server] Running in ${env.nodeEnv} mode on http://localhost:${env.port}`
      );
    });
  } catch (error) {
    console.error(`[Startup Error] ${error.message}`);
    process.exit(1);
  }
}

async function shutdown(signal) {
  console.log(`[Server] ${signal} received. Shutting down gracefully...`);
  if (server) {
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  } else {
    await disconnectDB();
    process.exit(0);
  }
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

process.on('unhandledRejection', (reason) => {
  console.error('[Unhandled Rejection]', reason);
  if (server) {
    server.close(() => process.exit(1));
  } else {
    process.exit(1);
  }
});

startServer();
