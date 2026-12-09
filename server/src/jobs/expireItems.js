import Item from '../models/Item.js';
import { logger } from '../config/logger.js';
import { notifyUser } from '../services/notifier.js';

export async function runExpiryJob(now = new Date()) {
  const expiredResult = await Item.updateMany(
    { status: 'open', expiresAt: { $lte: now } },
    { $set: { status: 'expired' } }
  );

  const remindCutoff = new Date(now.getTime() + 3 * 86400000);
  const toRemind = await Item.find({
    status: 'open',
    expiryRemindedAt: null,
    expiresAt: { $lte: remindCutoff, $gt: now }
  })
    .select('_id title reportedBy')
    .limit(200)
    .lean();

  let remindedCount = 0;
  if (toRemind.length > 0) {
    const ids = toRemind.map(i => i._id);
    const remindedResult = await Item.updateMany(
      { _id: { $in: ids } },
      { $set: { expiryRemindedAt: now } }
    );
    remindedCount = remindedResult.modifiedCount;
    for (const item of toRemind) {
      await notifyUser({
        userId: item.reportedBy,
        type: 'item_expiring',
        title: 'Report expiring soon',
        body: `Your report “${item.title}” expires soon. Extend it for 30 days in My Reports.`,
        link: '/app/my-reports',
        sendEmail: false
      }).catch(() => {});
    }
  }

  logger.info(
    { expired: expiredResult.modifiedCount, reminded: remindedCount },
    'Item expiry job completed'
  );
  return { expired: expiredResult.modifiedCount, reminded: remindedCount };
}
