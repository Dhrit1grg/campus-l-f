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
