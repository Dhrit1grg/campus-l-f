import { randomInt } from 'node:crypto';
import Claim from '../models/Claim.js';
import Item from '../models/Item.js';
import Match from '../models/Match.js';
import Message from '../models/Message.js';
import User from '../models/User.js';
import { ApiError } from '../middleware/errorHandler.js';
import { logAudit } from '../services/audit.js';
import { notifyUser } from '../services/notifier.js';
import { emitToClaimParticipants } from '../services/socket.js';
import { processUploadedPhotos } from '../services/imageService.js';
import { hashToken } from '../services/tokens.js';

const ACTIVE_CLAIM_STATUSES = ['pending', 'proof_submitted'];

function serializeClaim(claimDoc, req) {
  const obj = typeof claimDoc.toObject === 'function' ? claimDoc.toObject() : { ...claimDoc };
  const isClaimant = String(obj.claimant?._id || obj.claimant) === String(req.userId);
  const itemOwnerId = String(obj.item?.reportedBy?._id || obj.item?.reportedBy || '');
  const isOwnerOrStaff =
    itemOwnerId === String(req.userId) || ['security', 'admin'].includes(req.userRole);

  if (!isClaimant) {
    delete obj.handoverCode;
  }
  if (!isOwnerOrStaff && obj.item) {
    delete obj.item.privateDetails;
  }
  const canShareContacts = ['approved', 'handed_over'].includes(obj.status);
  if (!canShareContacts) {
    if (obj.claimant && typeof obj.claimant === 'object') {
      delete obj.claimant.email;
      delete obj.claimant.phone;
    }
    if (obj.item?.reportedBy && typeof obj.item.reportedBy === 'object') {
      delete obj.item.reportedBy.email;
      delete obj.item.reportedBy.phone;
    }
  }
  return obj;
}

export async function createClaim(req, res) {
  const item = await Item.findById(req.params.id);
  if (!item || item.status === 'removed' || item.status === 'closed' || item.status === 'expired') {
    throw new ApiError(404, 'REPORT_NOT_FOUND', 'Report not found.');
  }
  if (item.type !== 'found') {
    throw new ApiError(409, 'INVALID_ITEM_TYPE', 'Only found items can be claimed.');
  }
  if (!['open', 'claimed'].includes(item.status)) {
    throw new ApiError(409, 'ITEM_NOT_CLAIMABLE', 'This item is no longer accepting claims.');
  }
  if (String(item.reportedBy) === String(req.userId)) {
    throw new ApiError(409, 'SELF_CLAIM_FORBIDDEN', 'You cannot claim your own found report.');
  }

  const existing = await Claim.findOne({
    item: item._id,
    claimant: req.userId,
    status: { $in: [...ACTIVE_CLAIM_STATUSES, 'approved'] }
  });
  if (existing) {
    throw new ApiError(409, 'DUPLICATE_CLAIM', 'You already have an active claim on this item.');
  }

  const dayAgo = new Date(Date.now() - 86400000);
  const dailyCount = await Claim.countDocuments({
    claimant: req.userId,
    createdAt: { $gte: dayAgo },
    status: { $in: ACTIVE_CLAIM_STATUSES }
  });
  if (dailyCount >= 5) {
    throw new ApiError(429, 'CLAIM_LIMIT_REACHED', 'Maximum 5 active claims per day.');
  }

  const uploaded = req.files?.proofPhotos || [];
  const proofPhotos = await processUploadedPhotos(uploaded);

  const hasProof =
    (req.body.proofAnswers?.length || 0) > 0 ||
    proofPhotos.length > 0 ||
    Boolean(String(req.body.note || '').trim());
  const claim = await Claim.create({
    item: item._id,
    claimant: req.userId,
    status: hasProof ? 'proof_submitted' : 'pending',
    proofAnswers: req.body.proofAnswers || [],
    proofPhotos: proofPhotos.map(p => ({ url: p.url, thumbUrl: p.thumbUrl })),
    note: req.body.note || ''
  });

  await Item.updateOne(
    { _id: item._id, status: 'open' },
    { $set: { status: 'claimed', claimedBy: req.userId, claimedAt: new Date() } }
  );

  await logAudit({
    actor: req.userId,
    action: 'claim.created',
    entityType: 'Claim',
    entityId: claim._id,
    meta: { itemId: String(item._id) },
    ip: req.ip
  });

  await notifyUser({
    userId: item.reportedBy,
    type: 'claim_received',
    title: 'New claim on your found item',
    body: `Someone submitted ownership proof for “${item.title}”.`,
    link: `/app/claims/${claim._id}`
  }).catch(() => {});

  const populated = await Claim.findById(claim._id)
    .populate('claimant', 'name')
    .populate({ path: 'item', populate: { path: 'reportedBy', select: 'name' } });

  emitToClaimParticipants(populated, 'claim:updated', {
    claimId: String(claim._id),
    status: populated.status
  });

  return res.status(201).json({ claim: serializeClaim(populated, req) });
}

export async function listClaims(req, res) {
  const role = req.query.role;
  const isStaff = ['security', 'admin'].includes(req.userRole);

  const myItems = await Item.find({ reportedBy: req.userId }).select('_id').lean();
  const myItemIds = myItems.map(i => i._id);

  const claimantFilter = { claimant: req.userId };
  const ownerFilter = { item: { $in: myItemIds } };

  let filter;
  if (role === 'all' && isStaff) {
    filter = {};
  } else if (role === 'claimant') {
    filter = claimantFilter;
  } else if (role === 'owner') {
    filter = ownerFilter;
  } else {
    filter = { $or: [claimantFilter, ownerFilter] };
  }

  const [claims, claimantCount, ownerCount, allCount] = await Promise.all([
    Claim.find(filter)
      .sort({ createdAt: -1 })
      .limit(100)
      .populate('claimant', 'name')
      .populate({
        path: 'item',
        select: 'title type category zone status photoUrl photos reportedBy',
        populate: { path: 'reportedBy', select: 'name' }
      })
      .lean(),
    Claim.countDocuments(claimantFilter),
    myItemIds.length ? Claim.countDocuments(ownerFilter) : Promise.resolve(0),
    isStaff ? Claim.countDocuments({}) : Promise.resolve(0)
  ]);

  return res.json({
    data: claims.map(c => serializeClaim(c, req)),
    counts: {
      claimant: claimantCount,
      owner: ownerCount,
      ...(isStaff ? { all: allCount } : {})
    }
  });
}

async function loadAuthorizedClaim(claimId, req) {
  const claim = await Claim.findById(claimId)
    .select('+handoverCode +handoverCodeHash')
    .populate('claimant', 'name email +phone')
    .populate({
      path: 'item',
      select: '+privateDetails',
      populate: { path: 'reportedBy', select: 'name email +phone' }
    });

  if (!claim) throw new ApiError(404, 'CLAIM_NOT_FOUND', 'Claim not found.');

  const isClaimant = String(claim.claimant?._id || claim.claimant) === String(req.userId);
  const isOwner = String(claim.item?.reportedBy?._id || claim.item?.reportedBy) === String(req.userId);
  const isStaff = ['security', 'admin'].includes(req.userRole);

  if (!isClaimant && !isOwner && !isStaff) {
    throw new ApiError(403, 'FORBIDDEN', 'You do not have access to this claim.');
  }

  return { claim, isClaimant, isOwner, isStaff };
}

export async function getClaimById(req, res) {
  const { claim } = await loadAuthorizedClaim(req.params.id, req);
  return res.json({ claim: serializeClaim(claim, req) });
}

export async function approveClaim(req, res) {
  const { claim, isOwner, isStaff } = await loadAuthorizedClaim(req.params.id, req);
  if (!isOwner && !isStaff) {
    throw new ApiError(403, 'FORBIDDEN', 'Only the item finder or security desk can approve.');
  }
  if (!ACTIVE_CLAIM_STATUSES.includes(claim.status)) {
    throw new ApiError(409, 'INVALID_TRANSITION', 'Only a pending claim can be approved.');
  }

  const code = String(randomInt(100000, 999999));
  claim.status = 'approved';
  claim.decidedBy = req.userId;
  claim.decidedAt = new Date();
  claim.handoverCode = code;
  claim.handoverCodeHash = hashToken(code);
  await claim.save();

  // Auto-reject competing pending claims on the same item
  await Claim.updateMany(
    { item: claim.item._id, _id: { $ne: claim._id }, status: { $in: ACTIVE_CLAIM_STATUSES } },
    {
      $set: {
        status: 'rejected',
        rejectionReason: 'Another claim was approved for this item.',
        decidedBy: req.userId,
        decidedAt: new Date()
      }
    }
  );

  await Item.updateOne(
    { _id: claim.item._id },
    {
      $set: {
        status: 'verified',
        activeClaim: claim._id,
        claimedBy: claim.claimant._id,
        verifiedAt: new Date()
      }
    }
  );

  await logAudit({
    actor: req.userId,
    action: 'claim.approved',
    entityType: 'Claim',
    entityId: claim._id,
    meta: { itemId: String(claim.item._id) },
    ip: req.ip
  });

  await notifyUser({
    userId: claim.claimant._id || claim.claimant,
    type: 'claim_approved',
    title: 'Your claim was approved!',
    body: `Your 6-digit handover code is ready for “${claim.item.title}”.`,
    link: `/app/claims/${claim._id}`
  }).catch(() => {});

  const refreshed = await loadAuthorizedClaim(claim._id, req);
  emitToClaimParticipants(refreshed.claim, 'claim:updated', {
    claimId: String(claim._id),
    status: refreshed.claim.status
  });
  return res.json({ claim: serializeClaim(refreshed.claim, req) });
}

export async function rejectClaim(req, res) {
  const { claim, isOwner, isStaff } = await loadAuthorizedClaim(req.params.id, req);
  if (!isOwner && !isStaff) {
    throw new ApiError(403, 'FORBIDDEN', 'Only the item finder or security desk can reject.');
  }
  if (![...ACTIVE_CLAIM_STATUSES, 'approved'].includes(claim.status)) {
    throw new ApiError(409, 'INVALID_TRANSITION', 'Only a pending or approved claim can be rejected.');
  }

  claim.status = 'rejected';
  claim.rejectionReason = req.body.reason || '';
  claim.decidedBy = req.userId;
  claim.decidedAt = new Date();
  await claim.save();

  const remaining = await Claim.countDocuments({
    item: claim.item._id,
    status: { $in: [...ACTIVE_CLAIM_STATUSES, 'approved'] }
  });
  if (remaining === 0) {
    await Item.updateOne(
      { _id: claim.item._id, status: { $in: ['claimed', 'verified'] } },
      { $set: { status: 'open', claimedBy: null, claimedAt: null, verifiedAt: null, activeClaim: null } }
    );
  }

  await logAudit({
    actor: req.userId,
    action: 'claim.rejected',
    entityType: 'Claim',
    entityId: claim._id,
    meta: { reason: claim.rejectionReason },
    ip: req.ip
  });

  emitToClaimParticipants(claim, 'claim:updated', {
    claimId: String(claim._id),
    status: claim.status
  });

  return res.json({ claim: serializeClaim(claim, req) });
}

export async function cancelClaim(req, res) {
  const { claim, isClaimant } = await loadAuthorizedClaim(req.params.id, req);
  if (!isClaimant) {
    throw new ApiError(403, 'FORBIDDEN', 'Only the claimant can cancel this claim.');
  }
  if (![...ACTIVE_CLAIM_STATUSES, 'approved'].includes(claim.status)) {
    throw new ApiError(409, 'INVALID_TRANSITION', 'Handed-over or closed claims cannot be cancelled.');
  }

  claim.status = 'cancelled';
  await claim.save();

  const remaining = await Claim.countDocuments({
    item: claim.item._id,
    status: { $in: [...ACTIVE_CLAIM_STATUSES, 'approved'] }
  });
  if (remaining === 0) {
    await Item.updateOne(
      { _id: claim.item._id, status: { $in: ['claimed', 'verified'] } },
      { $set: { status: 'open', claimedBy: null, claimedAt: null, verifiedAt: null, activeClaim: null } }
    );
  }

  await logAudit({
    actor: req.userId,
    action: 'claim.cancelled',
    entityType: 'Claim',
    entityId: claim._id,
    ip: req.ip
  });

  emitToClaimParticipants(claim, 'claim:updated', {
    claimId: String(claim._id),
    status: claim.status
  });

  return res.json({ claim: serializeClaim(claim, req) });
}

export async function escalateClaim(req, res) {
  const { claim } = await loadAuthorizedClaim(req.params.id, req);
  if (['rejected', 'cancelled', 'handed_over'].includes(claim.status)) {
    throw new ApiError(409, 'INVALID_TRANSITION', 'Closed claims cannot be escalated.');
  }

  claim.escalated = true;
  claim.escalatedAt = new Date();
  claim.escalationReason = String(req.body.reason || 'Requested security review').trim().slice(0, 300);
  await claim.save();

  await logAudit({
    actor: req.userId,
    action: 'claim.escalated',
    entityType: 'Claim',
    entityId: claim._id,
    meta: { reason: claim.escalationReason },
    ip: req.ip
  });

  emitToClaimParticipants(claim, 'claim:updated', {
    claimId: String(claim._id),
    status: claim.status,
    escalated: true
  });

  User.find({ role: { $in: ['security', 'admin'] }, status: 'active' })
    .select('_id')
    .lean()
    .then(staff => {
      for (const s of staff) {
        notifyUser({
          userId: s._id,
          type: 'system',
          title: 'Claim dispute escalated',
          body: `Security review requested on “${claim.item?.title || 'claim'}”: ${claim.escalationReason}`,
          link: `/app/claims/${claim._id}`
        }).catch(() => {});
      }
    })
    .catch(() => {});

  return res.json({ claim: serializeClaim(claim, req) });
}

export async function confirmHandover(req, res) {
  const { claim, isOwner, isStaff } = await loadAuthorizedClaim(req.params.id, req);
  if (!isOwner && !isStaff) {
    throw new ApiError(403, 'FORBIDDEN', 'Only the finder or security desk can confirm handover.');
  }
  if (claim.status !== 'approved') {
    throw new ApiError(409, 'INVALID_TRANSITION', 'Claim must be approved before handover.');
  }
  if (hashToken(req.body.code) !== claim.handoverCodeHash) {
    throw new ApiError(400, 'INVALID_HANDOVER_CODE', 'That 6-digit handover code does not match.');
  }

  claim.status = 'handed_over';
  claim.handoverAt = new Date();
  await claim.save();

  await Item.updateOne(
    { _id: claim.item._id },
    {
      $set: {
        status: 'returned',
        'custody.state': 'returned',
        closedAt: new Date()
      }
    }
  );

  await Match.updateMany(
    { $or: [{ foundItem: claim.item._id }, { lostItem: claim.item._id }] },
    { $set: { status: 'confirmed' } }
  );

  await logAudit({
    actor: req.userId,
    action: 'claim.handover_confirmed',
    entityType: 'Claim',
    entityId: claim._id,
    meta: { itemId: String(claim.item._id) },
    ip: req.ip
  });

  await notifyUser({
    userId: claim.claimant._id || claim.claimant,
    type: 'handover_done',
    title: 'Handover confirmed!',
    body: `“${claim.item.title}” has been marked as returned.`,
    link: `/app/claims/${claim._id}`
  }).catch(() => {});

  const refreshed = await loadAuthorizedClaim(claim._id, req);
  emitToClaimParticipants(refreshed.claim, 'claim:updated', {
    claimId: String(claim._id),
    status: refreshed.claim.status
  });
  return res.json({ claim: serializeClaim(refreshed.claim, req) });
}

export async function listMessages(req, res) {
  const { claim } = await loadAuthorizedClaim(req.params.id, req);
  const messages = await Message.find({ claim: req.params.id })
    .sort({ createdAt: 1 })
    .limit(200)
    .populate('sender', 'name role')
    .lean();

  const updated = await Message.updateMany(
    { claim: req.params.id, readBy: { $ne: req.userId } },
    { $addToSet: { readBy: req.userId } }
  );

  if (updated.modifiedCount > 0) {
    emitToClaimParticipants(claim, 'claim:read', {
      claimId: String(req.params.id),
      readerId: String(req.userId)
    });
  }

  return res.json({ data: messages });
}

export async function sendMessage(req, res) {
  const { claim } = await loadAuthorizedClaim(req.params.id, req);
  if (['rejected', 'cancelled'].includes(claim.status)) {
    throw new ApiError(409, 'CLAIM_CLOSED', 'Cannot send messages on a closed or rejected claim.');
  }

  const bodyText = String(req.body.body || '').trim();
  const uploadedFiles = req.files?.photos || [];
  const uploaded = uploadedFiles.length ? await processUploadedPhotos(uploadedFiles) : [];

  if (!bodyText && uploaded.length === 0) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Write a message or attach a photo.');
  }

  const msg = await Message.create({
    claim: claim._id,
    sender: req.userId,
    body: bodyText,
    attachments: uploaded.map(p => ({ url: p.url, thumbUrl: p.thumbUrl })),
    readBy: [req.userId]
  });

  const populated = await Message.findById(msg._id).populate('sender', 'name role').lean();

  emitToClaimParticipants(claim, 'claim:message', {
    claimId: String(claim._id),
    message: populated
  });

  const claimantId = String(claim.claimant?._id || claim.claimant || '');
  const ownerId = String(claim.item?.reportedBy?._id || claim.item?.reportedBy || '');
  const notifyTargets = [claimantId, ownerId].filter(
    uid => uid && uid !== String(req.userId)
  );
  const preview = bodyText || 'Sent a photo';
  for (const targetId of notifyTargets) {
    await notifyUser({
      userId: targetId,
      type: 'message',
      title: `New message on “${claim.item?.title || 'claim'}”`,
      body: `${populated.sender?.name || 'Participant'}: ${preview.slice(0, 90)}`,
      link: `/app/claims/${claim._id}`
    }).catch(() => {});
  }

  return res.status(201).json({ message: populated });
}
