import Item from '../models/Item.js';
import Claim from '../models/Claim.js';
import Report from '../models/Report.js';
import User from '../models/User.js';
import { notifyUser } from '../services/notifier.js';
import { rankMatches, scorePair } from '../services/matcher.js';
import { runMatchesForItem } from '../services/matchRunner.js';
import { deletePhotoSet, processUploadedPhotos } from '../services/imageService.js';
import { ApiError } from '../middleware/errorHandler.js';
import { AUTO_HIDE_FLAG_THRESHOLD, ITEM_EXPIRY_DAYS } from '../config/constants.js';

const populated = query => query.populate('reportedBy', 'name').populate('claimedBy', 'name');

function canViewPrivateDetails(item, req) {
  if (!req?.userId) return false;
  if (['security', 'admin'].includes(req.userRole)) return true;
  const ownerId = item.reportedBy?._id ? String(item.reportedBy._id) : String(item.reportedBy);
  return ownerId === String(req.userId);
}

function serializeItem(itemDoc, req) {
  const obj = typeof itemDoc.toObject === 'function' ? itemDoc.toObject() : { ...itemDoc };
  if (!canViewPrivateDetails(obj, req)) {
    delete obj.privateDetails;
  }
  return obj;
}

export async function previewMatches(req, res) {
  const title = String(req.body.title || '').trim();
  const description = String(req.body.description || '').trim();
  if (title.length < 2 && description.length < 3) {
    return res.json({ matches: [] });
  }
  const draft = { ...req.body, dateTo: req.body.dateTo || req.body.dateFrom, status: 'open' };
  const candidates = await Item.find({
    type: draft.type === 'lost' ? 'found' : 'lost',
    status: 'open'
  })
    .limit(250)
    .lean();
  return res.json({ matches: rankMatches(draft, candidates) });
}

export async function listAllMatches(_req, res) {
  const [lost, found] = await Promise.all([
    Item.find({ type: 'lost', status: 'open' }).limit(150).lean(),
    Item.find({ type: 'found', status: 'open' }).limit(150).lean()
  ]);
  const pairs = [];
  for (const left of lost) {
    for (const right of found) {
      const result = scorePair(left, right);
      if (result && result.score >= 20) pairs.push({ lost: left, found: right, ...result });
    }
  }
  pairs.sort((a, b) => b.score - a.score);
  return res.json({ matches: pairs.slice(0, 60) });
}

export async function listMine(req, res) {
  const items = await populated(
    Item.find({ reportedBy: req.userId, status: { $ne: 'removed' } })
      .select('+privateDetails')
      .sort({ createdAt: -1 })
  );
  const serialized = items.map(item => serializeItem(item, req));
  return res.json({ items: serialized, data: serialized });
}

export async function listItems(req, res) {
  const q = req.validated?.query || {};
  const page = Number(q.page || 1);
  const pageSize = Number(q.pageSize || 18);

  const filter = {
    status: q.status ? q.status : { $nin: ['closed', 'removed', 'expired'] }
  };
  if (q.type) filter.type = q.type;
  if (q.category) filter.category = q.category;
  if (q.color) filter.color = q.color;
  if (q.zone) filter.zone = q.zone;
  if (q.mine === 'true') filter.reportedBy = req.userId;
  if (q.dateFrom) filter.dateTo = { $gte: new Date(`${q.dateFrom}T00:00:00.000Z`) };
  if (q.dateTo) {
    filter.dateFrom = { ...(filter.dateFrom || {}), $lte: new Date(`${q.dateTo}T23:59:59.999Z`) };
  }

  const needle = String(q.search || '').trim();
  if (needle) {
    const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [{ title: regex }, { description: regex }, { brand: regex }];
  }

  const sortOrder = q.sort === 'nearest_date' ? { dateFrom: -1, createdAt: -1 } : { createdAt: -1 };

  const [total, rawItems] = await Promise.all([
    Item.countDocuments(filter),
    populated(
      Item.find(filter)
        .sort(sortOrder)
        .skip((page - 1) * pageSize)
        .limit(pageSize)
    )
  ]);

  const data = rawItems.map(item => serializeItem(item, req));
  return res.json({ data, items: data, page, pageSize, total });
}

export async function getItemById(req, res) {
  const item = await populated(
    Item.findOneAndUpdate(
      { _id: req.params.id, status: { $ne: 'removed' } },
      { $inc: { viewCount: 1 } },
      { returnDocument: 'after' }
    ).select('+privateDetails')
  );
  if (!item) throw new ApiError(404, 'REPORT_NOT_FOUND', 'Report not found.');

  const isOwnerOrStaff =
    String(item.reportedBy?._id || item.reportedBy) === String(req.userId) ||
    ['security', 'admin'].includes(req.userRole);

  const [myClaim, itemClaims] = await Promise.all([
    Claim.findOne({
      item: item._id,
      claimant: req.userId,
      status: { $in: ['pending', 'proof_submitted', 'approved', 'handed_over'] }
    })
      .sort({ createdAt: -1 })
      .select('_id status')
      .lean(),
    isOwnerOrStaff
      ? Claim.find({
          item: item._id,
          status: { $in: ['pending', 'proof_submitted', 'approved'] }
        })
          .sort({ createdAt: -1 })
          .populate('claimant', 'name')
          .select('_id status claimant createdAt')
          .lean()
      : Promise.resolve([])
  ]);

  return res.json({
    item: serializeItem(item, req),
    myClaim: myClaim || null,
    itemClaims
  });
}

export async function getSimilarItems(req, res) {
  const item = await Item.findById(req.params.id).lean();
  if (!item) throw new ApiError(404, 'REPORT_NOT_FOUND', 'Report not found.');

  const similar = await populated(
    Item.find({
      _id: { $ne: item._id },
      type: item.type,
      status: 'open',
      $or: [{ category: item.category }, { zone: item.zone }]
    })
      .sort({ createdAt: -1 })
      .limit(6)
  );
  return res.json({ data: similar.map(s => serializeItem(s, req)) });
}

export async function createItem(req, res) {
  const uploadedFiles = [
    ...(req.files?.photos || []),
    ...(req.files?.photo || []),
    ...(req.file ? [req.file] : [])
  ];
  const photos = await processUploadedPhotos(uploadedFiles);

  try {
    const item = await Item.create({
      type: req.body.type,
      category: req.body.category,
      color: req.body.color,
      brand: req.body.brand || '',
      zone: req.body.zone,
      exactLocationNote: req.body.exactLocationNote || '',
      dateFrom: new Date(`${req.body.dateFrom}T00:00:00.000Z`),
      dateTo: new Date(`${req.body.dateTo || req.body.dateFrom}T00:00:00.000Z`),
      title: req.body.title,
      description: req.body.description,
      privateDetails: req.body.type === 'found' ? req.body.privateDetails || '' : '',
      contactPreference: req.body.contactPreference,
      photoUrl: photos[0]?.url || '',
      photos,
      reportedBy: req.userId
    });
    const saved = await populated(Item.findById(item._id).select('+privateDetails'));
    await runMatchesForItem(saved).catch(() => {});

    // Trigger saved search alerts
    const haystack = `${saved.title} ${saved.description} ${saved.brand || ''}`.toLowerCase();
    User.find({
      _id: { $ne: req.userId },
      status: 'active',
      'savedAlerts.0': { $exists: true }
    })
      .select('savedAlerts')
      .lean()
      .then(subscribers => {
        for (const sub of subscribers) {
          const hit = (sub.savedAlerts || []).find(a => {
            if (a.type !== 'all' && a.type !== saved.type) return false;
            if (a.category !== 'all' && a.category !== saved.category) return false;
            if (a.zone !== 'all' && a.zone !== saved.zone) return false;
            if (a.query && !haystack.includes(a.query.toLowerCase())) return false;
            return true;
          });
          if (hit) {
            notifyUser({
              userId: sub._id,
              type: 'match_found',
              title: 'Search alert match',
              body: `New ${saved.type} report “${saved.title}” in ${saved.zone} matches your saved alert.`,
              link: `/app/items/${saved._id}`
            }).catch(() => {});
          }
        }
      })
      .catch(() => {});
    const candidates = await Item.find({
      type: saved.type === 'lost' ? 'found' : 'lost',
      status: 'open'
    }).lean();
    return res.status(201).json({
      item: serializeItem(saved, req),
      matches: rankMatches(saved.toObject(), candidates)
    });
  } catch (error) {
    await deletePhotoSet(photos);
    throw error;
  }
}

export async function updateItem(req, res) {
  const item = await Item.findOne({
    _id: req.params.id,
    reportedBy: req.userId,
    status: 'open'
  }).select('+privateDetails');

  if (!item) {
    throw new ApiError(404, 'REPORT_NOT_FOUND', 'Open report not found, or you do not own it.');
  }

  Object.assign(item, req.body);
  await item.save();
  const saved = await populated(Item.findById(item._id).select('+privateDetails'));
  await runMatchesForItem(saved).catch(() => {});
  return res.json({ item: serializeItem(saved, req) });
}

export async function getItemMatches(req, res) {
  const item = await Item.findById(req.params.id);
  if (!item) throw new ApiError(404, 'REPORT_NOT_FOUND', 'Report not found.');
  const candidates = await Item.find({
    type: item.type === 'lost' ? 'found' : 'lost',
    status: 'open'
  })
    .limit(250)
    .lean();
  return res.json({ matches: rankMatches(item.toObject(), candidates) });
}

export async function claimItem(req, res) {
  const item = await Item.findOneAndUpdate(
    { _id: req.params.id, type: 'found', status: 'open', reportedBy: { $ne: req.userId } },
    { $set: { status: 'claimed', claimedBy: req.userId, claimedAt: new Date() } },
    { returnDocument: 'after', runValidators: true }
  );
  if (!item) {
    throw new ApiError(
      409,
      'CLAIM_CONFLICT',
      'This found report is no longer open, or it is your own report.'
    );
  }
  return res.json({ item: serializeItem(await populated(Item.findById(item._id)), req) });
}

export async function verifyItem(req, res) {
  const item = await Item.findOneAndUpdate(
    { _id: req.params.id, status: 'claimed', reportedBy: req.userId },
    { $set: { status: 'verified', verifiedAt: new Date() } },
    { returnDocument: 'after', runValidators: true }
  );
  if (!item) {
    throw new ApiError(
      403,
      'VERIFY_FORBIDDEN',
      'Only the report owner can verify a claim that is still claimed.'
    );
  }
  return res.json({ item: serializeItem(await populated(Item.findById(item._id)), req) });
}

export async function closeItem(req, res) {
  const existing = await Item.findOne({
    _id: req.params.id,
    reportedBy: req.userId,
    status: { $in: ['open', 'claimed', 'verified'] }
  });
  if (!existing) {
    throw new ApiError(
      403,
      'CLOSE_FORBIDDEN',
      'Only the report owner can close an active report.'
    );
  }
  existing.status = 'closed';
  existing.closedAt = new Date();
  await existing.save();

  await Claim.updateMany(
    { item: existing._id, status: { $in: ['pending', 'proof_submitted'] } },
    { $set: { status: 'cancelled' } }
  );

  return res.json({ item: serializeItem(await populated(Item.findById(existing._id)), req) });
}

export async function deleteItem(req, res) {
  const item = await Item.findOneAndUpdate(
    { _id: req.params.id, reportedBy: req.userId, status: { $in: ['open', 'expired'] } },
    { $set: { status: 'removed' } },
    { returnDocument: 'after' }
  );
  if (!item) {
    throw new ApiError(404, 'REPORT_NOT_FOUND', 'Open report not found, or you do not own it.');
  }
  return res.json({ message: 'Report removed.' });
}

export async function renewItem(req, res) {
  const nextExpiry = new Date(Date.now() + ITEM_EXPIRY_DAYS * 86400000);
  const item = await Item.findOneAndUpdate(
    { _id: req.params.id, reportedBy: req.userId, status: { $in: ['open', 'expired'] } },
    { $set: { status: 'open', expiresAt: nextExpiry, expiryRemindedAt: null } },
    { returnDocument: 'after' }
  );
  if (!item) {
    throw new ApiError(404, 'REPORT_NOT_FOUND', 'Open or expired report not found, or you do not own it.');
  }
  return res.json({ item: serializeItem(await populated(Item.findById(item._id)), req) });
}

export async function flagItem(req, res) {
  const item = await Item.findOne({ _id: req.params.id, status: { $ne: 'removed' } });
  if (!item) throw new ApiError(404, 'REPORT_NOT_FOUND', 'Report not found.');

  await Report.create({
    reporter: req.userId,
    targetType: 'item',
    targetId: item._id,
    reason: req.body.reason,
    details: req.body.details || ''
  });

  item.flaggedCount = (item.flaggedCount || 0) + 1;
  if (item.flaggedCount >= AUTO_HIDE_FLAG_THRESHOLD) {
    item.status = 'removed';
  }
  await item.save();

  return res.status(201).json({ message: 'Report flagged for moderation.' });
}

export async function bulkAction(req, res) {
  const ids = Array.isArray(req.body.ids) ? req.body.ids.slice(0, 50) : [];
  const action = String(req.body.action || '');
  if (!ids.length || !['close', 'renew', 'remove'].includes(action)) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Provide item IDs and a valid bulk action.');
  }

  const baseFilter = {
    _id: { $in: ids },
    ...(req.userRole === 'admin' ? {} : { reportedBy: req.userId })
  };

  let result;
  if (action === 'close') {
    result = await Item.updateMany(
      { ...baseFilter, status: { $in: ['open', 'claimed', 'verified'] } },
      { $set: { status: 'closed', closedAt: new Date() } }
    );
    await Claim.updateMany(
      { item: { $in: ids }, status: { $in: ['pending', 'proof_submitted'] } },
      { $set: { status: 'cancelled' } }
    );
  } else if (action === 'renew') {
    const nextExpiry = new Date(Date.now() + ITEM_EXPIRY_DAYS * 86400000);
    result = await Item.updateMany(
      { ...baseFilter, status: { $in: ['open', 'expired'] } },
      { $set: { status: 'open', expiresAt: nextExpiry, expiryRemindedAt: null } }
    );
  } else {
    result = await Item.updateMany(
      { ...baseFilter, status: { $in: ['open', 'expired', 'closed'] } },
      { $set: { status: 'removed' } }
    );
  }

  const count = result.modifiedCount || 0;
  return res.json({ updatedCount: count, modifiedCount: count });
}
