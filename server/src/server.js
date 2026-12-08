import { env } from './config/env.js';
import { connectDb } from './config/db.js';
import { logger } from './config/logger.js';
import app from './app.js';

try {
  await connectDb();
  app.listen(env.PORT, () => {
    logger.info({ port: env.PORT, env: env.NODE_ENV }, `Findly API listening on http://localhost:${env.PORT}`);
  });
} catch (error) {
  logger.fatal({ err: error }, 'Could not start Findly API');
  process.exit(1);
}
