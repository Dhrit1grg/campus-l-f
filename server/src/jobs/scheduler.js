import cron from 'node-cron';
import { runExpiryJob } from './expireItems.js';
import { rematchAll } from '../services/matchRunner.js';
import { logger } from '../config/logger.js';

export function startScheduledJobs() {
  const task = cron.schedule('0 2 * * *', async () => {
    try {
      await runExpiryJob();
      await rematchAll();
    } catch (err) {
      logger.error({ err }, 'Scheduled nightly job failed');
    }
  });
  return () => task.stop();
}
