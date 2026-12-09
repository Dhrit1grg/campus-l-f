import User from '../models/User.js';
import Item from '../models/Item.js';
import Claim from '../models/Claim.js';
import Match from '../models/Match.js';
import Notification from '../models/Notification.js';
import Report from '../models/Report.js';
import Zone from '../models/Zone.js';
import Category from '../models/Category.js';
import AuditLog from '../models/AuditLog.js';
import { ApiError } from '../middleware/errorHandler.js';
import { logAudit } from '../services/audit.js';
import { emitToUser } from '../services/socket.js';
import { ensureDefaultMeta } from './metaController.js';

export async function getStats(_req, res) {
  const [
    totalUsers,
    pendingClaims,
    inCustodyItems,
    openFlags,
    byTypeAndStatus,
    byZone,
    byCategory,
    matchStats
  ] = await Promise.all([
    User.countDocuments({ status: 'active' }),
    Claim.countDocuments({ status: { $in: ['pending', 'proof_submitted', 'approved'] } }),
    Item.countDocuments({ 'custody.state': 'at_security_desk', status: { $ne: 'removed' } }),
    Report.countDocuments({ status: 'open' }),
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
    pendingClaims,
    inCustodyItems,
    openFlags,
    returnRate: totalItems ? Math.round((returnedItems / totalItems) * 100) : 0,
    byTypeAndStatus,
    byZone,
    byCategory,
    matchStats
  });
}

export async function listAllItems(req, res) {
  const page = Math.max(1, Number(req.query.page || 1));
  const pageSize = 20;
  const search = String(req.query.search || '').trim();
  const status = String(req.query.status || '').trim();
  const type = String(req.query.type || '').trim();

  const filter = {};
  if (status && status !== 'all') filter.status = status;
  if (type && type !== 'all') filter.type = type;
  if (search) {
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [{ title: regex }, { zone: regex }, { category: regex }];
  }

  const [total, data] = await Promise.all([
    Item.countDocuments(filter),
    Item.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .populate('reportedBy', 'name email')
      .lean()
  ]);

  return res.json({ data, page, pageSize, total });
}

export async function updateItemStatus(req, res) {
  const allowed = ['open', 'returned', 'closed', 'removed'];
  const nextStatus = String(req.body.status || '');
  if (!allowed.includes(nextStatus)) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Invalid item status.');
  }

  const update = { status: nextStatus };
  if (nextStatus === 'open') {
    update.claimedBy = null;
    update.claimedAt = null;
    update.verifiedAt = null;
    update.activeClaim = null;
    update.closedAt = null;
  } else if (['returned', 'closed'].includes(nextStatus)) {
    update.closedAt = new Date();
  }

  const item = await Item.findByIdAndUpdate(
    req.params.id,
    { $set: update },
    { returnDocument: 'after' }
  );
  if (!item) throw new ApiError(404, 'REPORT_NOT_FOUND', 'Item not found.');

  await logAudit({
    actor: req.userId,
    action: 'admin.item_status_updated',
    entityType: 'Item',
    entityId: item._id,
    meta: { status: nextStatus },
    ip: req.ip
  });

  return res.json({ item });
}

export async function bulkAdminItemStatus(req, res) {
  const ids = Array.isArray(req.body.ids) ? req.body.ids.slice(0, 50) : [];
  const allowed = ['open', 'returned', 'closed', 'removed'];
  const nextStatus = String(req.body.status || '');
  if (!ids.length || !allowed.includes(nextStatus)) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Provide item IDs and a valid status.');
  }

  const update = { status: nextStatus };
  if (nextStatus === 'open') {
    update.claimedBy = null;
    update.claimedAt = null;
    update.verifiedAt = null;
    update.activeClaim = null;
    update.closedAt = null;
  } else if (['returned', 'closed'].includes(nextStatus)) {
    update.closedAt = new Date();
  }

  const result = await Item.updateMany({ _id: { $in: ids } }, { $set: update });

  await logAudit({
    actor: req.userId,
    action: 'admin.items_bulk_status',
    entityType: 'Item',
    meta: { count: result.modifiedCount || 0, status: nextStatus },
    ip: req.ip
  });

  return res.json({ modifiedCount: result.modifiedCount || 0 });
}

export async function broadcastAnnouncement(req, res) {
  const title = String(req.body.title || '').trim();
  const body = String(req.body.body || '').trim();
  const link = String(req.body.link || '/app').trim();

  if (title.length < 3 || body.length < 5) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Announcement title and message are required.');
  }

  const activeUsers = await User.find({ status: 'active' }).select('_id').lean();
  const docs = activeUsers.map(u => ({
    user: u._id,
    type: 'announcement',
    title,
    body,
    link: link || '/app'
  }));

  if (docs.length > 0) {
    const created = await Notification.insertMany(docs);
    created.forEach(n => {
      emitToUser(n.user, 'notification:new', { notification: n });
    });
  }

  await logAudit({
    actor: req.userId,
    action: 'admin.broadcast_sent',
    entityType: 'Notification',
    meta: { title, recipientCount: docs.length },
    ip: req.ip
  });

  return res.status(201).json({ sentCount: docs.length });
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
      .select('name email role status createdAt lastLoginAt')
      .lean()
  ]);

  return res.json({ data, page, pageSize, total });
}

export async function updateUser(req, res) {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'USER_NOT_FOUND', 'User not found.');

  const { role, status } = req.body;
  if (role && ['user', 'security', 'admin'].includes(role)) user.role = role;
  if (status && ['active', 'suspended'].includes(status)) user.status = status;
  await user.save();

  await logAudit({
    actor: req.userId,
    action: 'admin.user_updated',
    entityType: 'User',
    entityId: user._id,
    meta: { role: user.role, status: user.status },
    ip: req.ip
  });

  return res.json({ user });
}

export async function inspectUser(req, res) {
  const user = await User.findById(req.params.id)
    .select('name email role status department createdAt lastLoginAt')
    .lean();
  if (!user) throw new ApiError(404, 'USER_NOT_FOUND', 'User not found.');

  const [items, claims, flags] = await Promise.all([
    Item.find({ reportedBy: user._id })
      .sort({ createdAt: -1 })
      .limit(20)
      .select('title type category zone status createdAt')
      .lean(),
    Claim.find({ claimant: user._id })
      .sort({ createdAt: -1 })
      .limit(20)
      .populate('item', 'title zone status')
      .select('status createdAt item')
      .lean(),
    Report.find({ reporter: user._id })
      .sort({ createdAt: -1 })
      .limit(20)
      .select('reason details status targetId createdAt')
      .lean()
  ]);

  return res.json({ user, items, claims, flags });
}

export async function listFlags(req, res) {
  const page = Math.max(1, Number(req.query.page || 1));
  const pageSize = 20;
  const [total, rawFlags] = await Promise.all([
    Report.countDocuments({ status: 'open' }),
    Report.find({ status: 'open' })
      .sort({ createdAt: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .populate('reporter', 'name email')
      .lean()
  ]);

  const itemIds = rawFlags.map(f => f.targetId).filter(Boolean);
  const items = await Item.find({ _id: { $in: itemIds } })
    .select('title description type category zone status photoUrl photos flaggedCount')
    .lean();
  const itemMap = Object.fromEntries(items.map(i => [String(i._id), i]));
  const data = rawFlags.map(f => ({ ...f, item: itemMap[String(f.targetId)] || null }));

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

function csvCell(val) {
  return `"${String(val ?? '').replace(/"/g, '""')}"`;
}

export async function exportCsv(req, res) {
  const kind = req.query.type === 'claims' ? 'claims' : 'items';
  if (kind === 'claims') {
    const claims = await Claim.find()
      .sort({ createdAt: -1 })
      .limit(1000)
      .populate('claimant', 'name email')
      .populate('item', 'title zone category status')
      .lean();
    const header = 'claimId,status,itemTitle,zone,category,claimantName,claimantEmail,createdAt,handoverAt\n';
    const rows = claims
      .map(c =>
        [
          c._id,
          c.status,
          c.item?.title || '',
          c.item?.zone || '',
          c.item?.category || '',
          c.claimant?.name || '',
          c.claimant?.email || '',
          c.createdAt ? new Date(c.createdAt).toISOString() : '',
          c.handoverAt ? new Date(c.handoverAt).toISOString() : ''
        ]
          .map(csvCell)
          .join(',')
      )
      .join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="findly-claims-export.csv"');
    return res.send(header + rows);
  }

  const items = await Item.find()
    .sort({ createdAt: -1 })
    .limit(1000)
    .populate('reportedBy', 'name email')
    .lean();
  const header = 'itemId,type,status,title,category,color,zone,custodyState,reportedBy,createdAt\n';
  const rows = items
    .map(i =>
      [
        i._id,
        i.type,
        i.status,
        i.title,
        i.category,
        i.color,
        i.zone,
        i.custody?.state || 'with_finder',
        i.reportedBy?.email || '',
        i.createdAt ? new Date(i.createdAt).toISOString() : ''
      ]
        .map(csvCell)
        .join(',')
    )
    .join('\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="findly-items-export.csv"');
  return res.send(header + rows);
}
