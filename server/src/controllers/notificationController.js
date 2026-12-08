import Notification from '../models/Notification.js';
import { ApiError } from '../middleware/errorHandler.js';

export async function listNotifications(req, res) {
  const page = Math.max(1, Number(req.query.page || 1));
  const pageSize = Math.min(50, Math.max(1, Number(req.query.pageSize || 20)));
  const filter = { user: req.userId };
  if (req.query.unread === 'true') filter.readAt = null;

  const [total, data] = await Promise.all([
    Notification.countDocuments(filter),
    Notification.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .lean()
  ]);

  return res.json({ data, page, pageSize, total });
}

export async function unreadCount(req, res) {
  const count = await Notification.countDocuments({ user: req.userId, readAt: null });
  return res.json({ count });
}

export async function markRead(req, res) {
  const notif = await Notification.findOneAndUpdate(
    { _id: req.params.id, user: req.userId },
    { $set: { readAt: new Date() } },
    { returnDocument: 'after' }
  );
  if (!notif) throw new ApiError(404, 'NOTIFICATION_NOT_FOUND', 'Notification not found.');
  return res.json({ notification: notif });
}

export async function markAllRead(req, res) {
  await Notification.updateMany({ user: req.userId, readAt: null }, { $set: { readAt: new Date() } });
  return res.json({ message: 'All notifications marked as read.' });
}

export async function deleteNotification(req, res) {
  const deleted = await Notification.findOneAndDelete({ _id: req.params.id, user: req.userId });
  if (!deleted) throw new ApiError(404, 'NOTIFICATION_NOT_FOUND', 'Notification not found.');
  return res.json({ message: 'Notification deleted.' });
}
