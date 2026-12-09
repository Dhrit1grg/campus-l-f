import Item from '../models/Item.js';
import Claim from '../models/Claim.js';
import Match from '../models/Match.js';
import AuditLog from '../models/AuditLog.js';
import { ApiError } from '../middleware/errorHandler.js';
import { logAudit } from '../services/audit.js';
import { runMatchesForItem } from '../services/matchRunner.js';
import { notifyUser } from '../services/notifier.js';
import { emitToClaimParticipants } from '../services/socket.js';
import { hashToken } from '../services/tokens.js';

export async function getQueue(req, res) {
  const search = String(req.query.search || '').trim();
  const filter = { status: { $in: ['open', 'claimed', 'verified'] } };
  if (search) {
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [{ title: regex }, { 'custody.tagNumber': regex }, { zone: regex }];
  }

  const [items, pendingClaims] = await Promise.all([
    Item.find(filter)
      .sort({ 'custody.state': 1, createdAt: -1 })
      .limit(100)
      .populate('reportedBy', 'name')
      .lean(),
    Claim.find({ status: { $in: ['pending', 'proof_submitted', 'approved'] } })
      .sort({ createdAt: -1 })
      .limit(50)
      .populate('claimant', 'name')
      .populate('item', 'title zone status custody')
      .lean()
  ]);

  return res.json({ items, claims: pendingClaims });
}

export async function receiveItem(req, res) {
  const location = String(req.body.location || '').trim();
  const tagNumber = String(req.body.tagNumber || '').trim();
  const notes = String(req.body.notes || '').trim().slice(0, 400);
  if (!location) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Custody shelf or desk location is required.');
  }

  const item = await Item.findOneAndUpdate(
    { _id: req.params.id, status: { $in: ['open', 'claimed', 'verified'] } },
    {
      $set: {
        'custody.state': 'at_security_desk',
        'custody.location': location,
        'custody.tagNumber': tagNumber,
        'custody.notes': notes,
        'custody.receivedBy': req.userId,
        'custody.receivedAt': new Date()
      }
    },
    { returnDocument: 'after' }
  );

  if (!item) throw new ApiError(404, 'REPORT_NOT_FOUND', 'Active item not found.');

  await logAudit({
    actor: req.userId,
    action: 'security.item_received',
    entityType: 'Item',
    entityId: item._id,
    meta: { location, tagNumber },
    ip: req.ip
  });

  return res.json({ item });
}

export async function logWalkInItem(req, res) {
  const title = String(req.body.title || '').trim();
  const description = String(req.body.description || '').trim();
  const category = String(req.body.category || '').trim();
  const color = String(req.body.color || '').trim();
  const zone = String(req.body.zone || '').trim();
  const location = String(req.body.location || '').trim();
  const tagNumber = String(req.body.tagNumber || '').trim();

  if (!title || !description || !category || !color || !zone || !location) {
    throw new ApiError(
      400,
      'VALIDATION_ERROR',
      'Title, description, category, color, zone, and shelf location are required.'
    );
  }

  const today = new Date();
  const item = await Item.create({
    type: 'found',
    category,
    color,
    zone,
    dateFrom: today,
    dateTo: today,
    title,
    description,
    reportedBy: req.userId,
    custody: {
      state: 'at_security_desk',
      location,
      tagNumber,
      receivedBy: req.userId,
      receivedAt: today
    }
  });

  await runMatchesForItem(item).catch(() => {});

  await logAudit({
    actor: req.userId,
    action: 'security.walk_in_logged',
    entityType: 'Item',
    entityId: item._id,
    meta: { title, zone, location, tagNumber },
    ip: req.ip
  });

  return res.status(201).json({ item });
}

export async function logWalkInBatch(req, res) {
  const rows = Array.isArray(req.body.items) ? req.body.items : [];
  const defaultZone = String(req.body.zone || '').trim();
  const defaultLocation = String(req.body.location || '').trim();

  if (rows.length === 0 || rows.length > 25) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Provide between 1 and 25 items in a batch.');
  }

  const today = new Date();
  const docs = [];
  for (const row of rows) {
    const title = String(row.title || '').trim();
    const category = String(row.category || '').trim();
    const color = String(row.color || '').trim();
    const zone = String(row.zone || defaultZone).trim();
    const location = String(row.location || defaultLocation).trim();
    const description = String(row.description || `Found during ${zone} sweep.`).trim();
    const tagNumber = String(row.tagNumber || '').trim();

    if (!title || !category || !color || !zone || !location) {
      throw new ApiError(
        400,
        'VALIDATION_ERROR',
        'Each batch row requires title, category, color, zone, and shelf location.'
      );
    }

    docs.push({
      type: 'found',
      category,
      color,
      zone,
      dateFrom: today,
      dateTo: today,
      title,
      description,
      reportedBy: req.userId,
      custody: {
        state: 'at_security_desk',
        location,
        tagNumber,
        receivedBy: req.userId,
        receivedAt: today
      }
    });
  }

  const created = await Item.insertMany(docs);
  for (const item of created) {
    await runMatchesForItem(item).catch(() => {});
  }

  await logAudit({
    actor: req.userId,
    action: 'security.walk_in_batch_logged',
    entityType: 'Item',
    meta: { count: created.length, zone: defaultZone, location: defaultLocation },
    ip: req.ip
  });

  return res.status(201).json({ count: created.length, items: created });
}

export async function updateCustody(req, res) {
  const location = String(req.body.location || '').trim();
  const tagNumber = String(req.body.tagNumber || '').trim();
  const notes = String(req.body.notes || '').trim().slice(0, 400);
  if (!location) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Custody shelf or desk location is required.');
  }

  const item = await Item.findOneAndUpdate(
    { _id: req.params.id, 'custody.state': 'at_security_desk' },
    {
      $set: {
        'custody.location': location,
        'custody.tagNumber': tagNumber,
        'custody.notes': notes
      }
    },
    { returnDocument: 'after' }
  );
  if (!item) throw new ApiError(404, 'REPORT_NOT_FOUND', 'Custody item not found.');

  await logAudit({
    actor: req.userId,
    action: 'security.custody_updated',
    entityType: 'Item',
    entityId: item._id,
    meta: { location, tagNumber },
    ip: req.ip
  });

  return res.json({ item });
}

export async function securityHandover(req, res) {
  const code = String(req.body.code || '').trim();
  if (!/^\d{6}$/.test(code)) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Enter the 6-digit handover code.');
  }

  const claim = await Claim.findById(req.params.id).select('+handoverCodeHash');
  if (!claim) throw new ApiError(404, 'CLAIM_NOT_FOUND', 'Claim not found.');
  if (claim.status !== 'approved') {
    throw new ApiError(409, 'INVALID_TRANSITION', 'Claim must be approved before handover.');
  }
  if (hashToken(code) !== claim.handoverCodeHash) {
    throw new ApiError(400, 'INVALID_HANDOVER_CODE', 'Handover code does not match.');
  }

  claim.status = 'handed_over';
  claim.handoverAt = new Date();
  await claim.save();

  await Item.updateOne(
    { _id: claim.item },
    { $set: { status: 'returned', 'custody.state': 'returned', closedAt: new Date() } }
  );

  await Match.updateMany(
    { $or: [{ foundItem: claim.item }, { lostItem: claim.item }] },
    { $set: { status: 'confirmed' } }
  );

  await logAudit({
    actor: req.userId,
    action: 'security.handover_confirmed',
    entityType: 'Claim',
    entityId: claim._id,
    ip: req.ip
  });

  const itemDoc = await Item.findById(claim.item).select('title reportedBy').lean();
  if (itemDoc) {
    emitToClaimParticipants(
      { claimant: claim.claimant, item: itemDoc },
      'claim:updated',
      { claimId: String(claim._id), status: 'handed_over' }
    );
    await notifyUser({
      userId: claim.claimant,
      type: 'handover_done',
      title: 'Handover confirmed!',
      body: `“${itemDoc.title}” has been marked as returned by campus security.`,
      link: `/app/claims/${claim._id}`
    }).catch(() => {});
  }

  return res.json({ claim });
}

export async function exportLogCsv(_req, res) {
  const logs = await AuditLog.find({
    action: { $in: ['security.item_received', 'security.handover_confirmed', 'claim.handover_confirmed'] }
  })
    .sort({ createdAt: -1 })
    .limit(500)
    .populate('actor', 'name email')
    .lean();

  const header = 'timestamp,action,entityType,entityId,actor,meta\n';
  const rows = logs
    .map(l => {
      const actor = l.actor?.email || '';
      const meta = JSON.stringify(l.meta || {}).replace(/"/g, '""');
      return `${new Date(l.createdAt).toISOString()},${l.action},${l.entityType},${l.entityId},"${actor}","${meta}"`;
    })
    .join('\n');

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="security-log.csv"');
  return res.send(header + rows);
}
