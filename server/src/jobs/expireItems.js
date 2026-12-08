import Item from '../models/Item.js';
import { logger } from '../config/logger.js';

export async function runExpiryJob(now = new Date()) {
  const expiredResult = await Item.updateMany(
    { status: 'open', expiresAt: { $lte: now } },
    { $set: { status: 'expired' } }
  );

  const remindCutoff = new Date(now.getTime() + 15 * 86400000);
  const remindedResult = await Item.updateMany(
    { status: 'open', expiryRemindedAt: null, expiresAt: { $lte: remindCutoff, $gt: now } },
    { $set: { expiryRemindedAt: now } }
  );

  logger.info(
    { expired: expiredResult.modifiedCount, reminded: remindedResult.modifiedCount },
    'Item expiry job completed'
  );
  return { expired: expiredResult.modifiedCount, reminded: remindedResult.modifiedCount };
}
