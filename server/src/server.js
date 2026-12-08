import { createServer } from 'node:http';
import { env } from './config/env.js';
import { connectDb, disconnectDb } from './config/db.js';
import { logger } from './config/logger.js';
import { initSocket } from './services/socket.js';
import { startScheduledJobs } from './jobs/scheduler.js';
import app from './app.js';

let server;
let stopJobs;

try {
  await connectDb();
  server = createServer(app);
  initSocket(server);
  if (env.NODE_ENV !== 'test') {
    stopJobs = startScheduledJobs();
  }
  server.listen(env.PORT, () => {
    logger.info({ port: env.PORT, env: env.NODE_ENV }, `Findly API listening on http://localhost:${env.PORT}`);
  });
} catch (error) {
  logger.fatal({ err: error }, 'Could not start Findly API');
  process.exit(1);
}

async function shutdown(signal) {
  logger.info({ signal }, 'Shutting down Findly API gracefully');
  if (stopJobs) stopJobs();
  if (server) {
    await new Promise(resolve => server.close(resolve));
  }
  await disconnectDb();
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
