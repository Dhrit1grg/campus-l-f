import User from '../models/User.js';
import Item from '../models/Item.js';
import { hashPassword, verifyPassword } from '../services/passwords.js';
import { ApiError } from '../middleware/errorHandler.js';
import { imageStorage } from '../services/imageService.js';
import { clearSessionCookies, safeUser } from './authController.js';

export async function updateProfile(req, res) {
  const user = await User.findById(req.userId).select('+phone');
  if (!user) throw new ApiError(404, 'USER_NOT_FOUND', 'Account not found.');

  const { name, avatarUrl, phone, department, notificationPrefs } = req.body;
  if (name !== undefined) user.name = name;
  if (avatarUrl !== undefined) user.avatarUrl = avatarUrl;
  if (phone !== undefined) user.phone = phone;
  if (department !== undefined) user.department = department;
  if (notificationPrefs) {
    user.notificationPrefs = {
      ...user.notificationPrefs?.toObject?.(),
      ...user.notificationPrefs,
      ...notificationPrefs
    };
  }

  await user.save();
  return res.json({ user: safeUser(user) });
}

export async function uploadAvatar(req, res) {
  if (!req.file?.buffer) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Choose an image file to upload.');
  }
  const user = await User.findById(req.userId).select('+phone');
  if (!user) throw new ApiError(404, 'USER_NOT_FOUND', 'Account not found.');

  const saved = await imageStorage.saveBuffer(req.file.buffer);
  user.avatarUrl = saved.thumbUrl || saved.url;
  await user.save();
  return res.json({ user: safeUser(user) });
}

export async function changePassword(req, res) {
  const user = await User.findById(req.userId).select('+passwordHash +refreshTokens');
  if (!user) throw new ApiError(404, 'USER_NOT_FOUND', 'Account not found.');

  const valid = await verifyPassword(req.body.currentPassword, user.passwordHash);
  if (!valid) {
    throw new ApiError(401, 'INVALID_PASSWORD', 'Current password is incorrect.');
  }

  user.passwordHash = await hashPassword(req.body.newPassword);
  user.refreshTokens = [];
  await user.save();

  return res.json({ message: 'Password updated successfully.' });
}

export async function deleteAccount(req, res) {
  const user = await User.findById(req.userId);
  if (!user) throw new ApiError(404, 'USER_NOT_FOUND', 'Account not found.');

  await Item.updateMany(
    { reportedBy: user._id, status: 'open' },
    { $set: { status: 'closed', closedAt: new Date() } }
  );

  user.name = 'Deleted User';
  user.email = `deleted-${user._id}@deleted.local`;
  user.phone = '';
  user.department = '';
  user.avatarUrl = '';
  user.status = 'suspended';
  user.refreshTokens = [];
  await user.save();

  clearSessionCookies(res);
  return res.json({ message: 'Your account has been deleted.' });
}

export async function listSavedItems(req, res) {
  const user = await User.findById(req.userId)
    .populate({
      path: 'savedItems',
      match: { status: { $ne: 'removed' } },
      populate: { path: 'reportedBy', select: 'name' }
    })
    .lean();
  if (!user) throw new ApiError(404, 'USER_NOT_FOUND', 'Account not found.');
  const items = (user.savedItems || []).filter(Boolean);
  return res.json({ items, savedIds: items.map(i => String(i._id)) });
}

export async function toggleSavedItem(req, res) {
  const item = await Item.findOne({ _id: req.params.itemId, status: { $ne: 'removed' } }).select('_id');
  if (!item) throw new ApiError(404, 'REPORT_NOT_FOUND', 'Item not found.');

  const user = await User.findById(req.userId).select('savedItems');
  if (!user) throw new ApiError(404, 'USER_NOT_FOUND', 'Account not found.');

  const idStr = String(item._id);
  const exists = (user.savedItems || []).some(id => String(id) === idStr);
  if (exists) {
    user.savedItems = user.savedItems.filter(id => String(id) !== idStr);
  } else {
    user.savedItems = [...(user.savedItems || []), item._id].slice(-50);
  }
  await user.save();

  return res.json({
    saved: !exists,
    savedIds: user.savedItems.map(id => String(id))
  });
}

export async function listSavedAlerts(req, res) {
  const user = await User.findById(req.userId).select('savedAlerts').lean();
  if (!user) throw new ApiError(404, 'USER_NOT_FOUND', 'Account not found.');
  return res.json({ alerts: user.savedAlerts || [] });
}

export async function createSavedAlert(req, res) {
  const query = String(req.body.query || '').trim().slice(0, 80);
  const type = ['lost', 'found'].includes(req.body.type) ? req.body.type : 'all';
  const category = String(req.body.category || 'all').trim() || 'all';
  const zone = String(req.body.zone || 'all').trim() || 'all';

  if (!query && type === 'all' && category === 'all' && zone === 'all') {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Add a keyword or filter before saving an alert.');
  }

  const user = await User.findById(req.userId).select('savedAlerts');
  if (!user) throw new ApiError(404, 'USER_NOT_FOUND', 'Account not found.');

  user.savedAlerts = [
    { query, type, category, zone, createdAt: new Date() },
    ...(user.savedAlerts || [])
  ].slice(0, 15);
  await user.save();

  return res.status(201).json({ alerts: user.savedAlerts });
}

export async function deleteSavedAlert(req, res) {
  const user = await User.findById(req.userId).select('savedAlerts');
  if (!user) throw new ApiError(404, 'USER_NOT_FOUND', 'Account not found.');
  user.savedAlerts = (user.savedAlerts || []).filter(
    a => String(a._id) !== String(req.params.alertId)
  );
  await user.save();
  return res.json({ alerts: user.savedAlerts });
}
