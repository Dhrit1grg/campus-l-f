import Item from '../models/Item.js';
import Claim from '../models/Claim.js';
import AuditLog from '../models/AuditLog.js';
import { ApiError } from '../middleware/errorHandler.js';
import { logAudit } from '../services/audit.js';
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

  await logAudit({
    actor: req.userId,
    action: 'security.handover_confirmed',
    entityType: 'Claim',
    entityId: claim._id,
    ip: req.ip
  });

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
