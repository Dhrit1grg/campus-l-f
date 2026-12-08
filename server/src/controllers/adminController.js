import User from '../models/User.js';
import Item from '../models/Item.js';
import Match from '../models/Match.js';
import Report from '../models/Report.js';
import Zone from '../models/Zone.js';
import Category from '../models/Category.js';
import AuditLog from '../models/AuditLog.js';
import { ApiError } from '../middleware/errorHandler.js';
import { logAudit } from '../services/audit.js';
import { ensureDefaultMeta } from './metaController.js';

export async function getStats(_req, res) {
  const [
    totalUsers,
    byTypeAndStatus,
    byZone,
    byCategory,
    matchStats
  ] = await Promise.all([
    User.countDocuments({ status: 'active' }),
    Item.aggregate([
      { $group: { _id: { type: '$type', status: '$status' }, count: { $sum: 1 } } }
    ]),
    Item.aggregate([
      { $match: { status: { $ne: 'removed' } } },
      { $group: { _id: '$zone', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 }
    ]),
    Item.aggregate([
      { $match: { status: { $ne: 'removed' } } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 }
    ]),
    Match.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }])
  ]);

  let totalItems = 0;
  let returnedItems = 0;
  for (const row of byTypeAndStatus) {
    totalItems += row.count;
    if (['returned', 'closed'].includes(row._id.status)) returnedItems += row.count;
  }

  return res.json({
    totalUsers,
    totalItems,
    returnedItems,
    returnRate: totalItems ? Math.round((returnedItems / totalItems) * 100) : 0,
    byTypeAndStatus,
    byZone,
    byCategory,
    matchStats
  });
}

export async function listUsers(req, res) {
  const page = Math.max(1, Number(req.query.page || 1));
  const pageSize = Math.min(50, Math.max(1, Number(req.query.pageSize || 20)));
  const search = String(req.query.search || '').trim();
  const filter = {};
  if (search) {
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [{ name: regex }, { email: regex }];
  }

  const [total, data] = await Promise.all([
    User.countDocuments(filter),
    User.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .select('name email role emailVerified status createdAt lastLoginAt')
      .lean()
  ]);

  return res.json({ data, page, pageSize, total });
}

export async function updateUser(req, res) {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'USER_NOT_FOUND', 'User not found.');

  const { role, status, emailVerified } = req.body;
  if (role && ['user', 'security', 'admin'].includes(role)) user.role = role;
  if (status && ['active', 'suspended'].includes(status)) user.status = status;
  if (typeof emailVerified === 'boolean') user.emailVerified = emailVerified;
  await user.save();

  await logAudit({
    actor: req.userId,
    action: 'admin.user_updated',
    entityType: 'User',
    entityId: user._id,
    meta: { role: user.role, status: user.status, emailVerified: user.emailVerified },
    ip: req.ip
  });

  return res.json({ user });
}

export async function listFlags(req, res) {
  const page = Math.max(1, Number(req.query.page || 1));
  const pageSize = 20;
  const [total, data] = await Promise.all([
    Report.countDocuments({ status: 'open' }),
    Report.find({ status: 'open' })
      .sort({ createdAt: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .populate('reporter', 'name email')
      .lean()
  ]);
  return res.json({ data, page, pageSize, total });
}

export async function toggleItemVisibility(req, res) {
  const action = req.body.action === 'restore' ? 'restore' : 'hide';
  const nextStatus = action === 'restore' ? 'open' : 'removed';
  const item = await Item.findByIdAndUpdate(
    req.params.id,
    { $set: { status: nextStatus } },
    { returnDocument: 'after' }
  );
  if (!item) throw new ApiError(404, 'REPORT_NOT_FOUND', 'Item not found.');

  await Report.updateMany({ targetId: item._id, status: 'open' }, { $set: { status: 'reviewed' } });
  await logAudit({
    actor: req.userId,
    action: `admin.item_${action}`,
    entityType: 'Item',
    entityId: item._id,
    ip: req.ip
  });

  return res.json({ item });
}

export async function listZones(_req, res) {
  await ensureDefaultMeta();
  const data = await Zone.find().sort({ order: 1, name: 1 }).lean();
  return res.json({ data });
}

export async function createZone(req, res) {
  const zone = await Zone.create({
    name: req.body.name,
    neighbors: Array.isArray(req.body.neighbors) ? req.body.neighbors : [],
    order: Number(req.body.order || 0),
    active: req.body.active !== false
  });
  return res.status(201).json({ zone });
}

export async function updateZone(req, res) {
  const zone = await Zone.findByIdAndUpdate(req.params.id, { $set: req.body }, { returnDocument: 'after' });
  if (!zone) throw new ApiError(404, 'ZONE_NOT_FOUND', 'Zone not found.');
  return res.json({ zone });
}

export async function listCategories(_req, res) {
  await ensureDefaultMeta();
  const data = await Category.find().sort({ order: 1, name: 1 }).lean();
  return res.json({ data });
}

export async function createCategory(req, res) {
  const category = await Category.create({
    name: req.body.name,
    proofQuestions: Array.isArray(req.body.proofQuestions) ? req.body.proofQuestions : [],
    order: Number(req.body.order || 0),
    active: req.body.active !== false
  });
  return res.status(201).json({ category });
}

export async function updateCategory(req, res) {
  const category = await Category.findByIdAndUpdate(
    req.params.id,
    { $set: req.body },
    { returnDocument: 'after' }
  );
  if (!category) throw new ApiError(404, 'CATEGORY_NOT_FOUND', 'Category not found.');
  return res.json({ category });
}

export async function listAuditLogs(req, res) {
  const page = Math.max(1, Number(req.query.page || 1));
  const pageSize = 25;
  const filter = {};
  if (req.query.action) filter.action = req.query.action;

  const [total, data] = await Promise.all([
    AuditLog.countDocuments(filter),
    AuditLog.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .populate('actor', 'name email')
      .lean()
  ]);

  return res.json({ data, page, pageSize, total });
}
