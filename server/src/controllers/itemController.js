import { unlinkSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import Item from '../models/Item.js';
import { rankMatches, scorePair } from '../services/matcher.js';
import { ApiError } from '../middleware/errorHandler.js';
import { uploadDir } from '../middleware/upload.js';

const populated = query => query.populate('reportedBy', 'name').populate('claimedBy', 'name');

function removeUploadedFile(file) {
  if (!file?.path) return;
  try {
    unlinkSync(file.path);
  } catch {}
}

export async function previewMatches(req, res) {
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
  const items = await populated(Item.find({ reportedBy: req.userId }).sort({ createdAt: -1 }));
  return res.json({ items });
}

export async function listItems(req, res) {
  const { type, category, zone, search } = req.validated?.query || {};
  const query = { status: { $ne: 'closed' } };
  if (type) query.type = type;
  if (category) query.category = category;
  if (zone) query.zone = zone;
  const items = await populated(Item.find(query).sort({ createdAt: -1 }).limit(300));
  const needle = String(search || '').trim().toLowerCase();
  const filtered = needle
    ? items.filter(item => `${item.title} ${item.description}`.toLowerCase().includes(needle))
    : items;
  return res.json({ items: filtered });
}

export async function createItem(req, res) {
  try {
    const item = await Item.create({
      type: req.body.type,
      category: req.body.category,
      color: req.body.color,
      zone: req.body.zone,
      dateFrom: new Date(`${req.body.dateFrom}T00:00:00.000Z`),
      dateTo: new Date(`${req.body.dateTo || req.body.dateFrom}T00:00:00.000Z`),
      title: req.body.title,
      description: req.body.description,
      contactPreference: req.body.contactPreference,
      photoUrl: req.file ? `/uploads/${req.file.filename}` : '',
      reportedBy: req.userId
    });
    const saved = await populated(Item.findById(item._id));
    const candidates = await Item.find({
      type: saved.type === 'lost' ? 'found' : 'lost',
      status: 'open'
    }).lean();
    return res.status(201).json({
      item: saved,
      matches: rankMatches(saved.toObject(), candidates)
    });
  } catch (error) {
    removeUploadedFile(req.file);
    throw error;
  }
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
  return res.json({ item: await populated(Item.findById(item._id)) });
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
  return res.json({ item: await populated(Item.findById(item._id)) });
}

export async function closeItem(req, res) {
  const item = await Item.findOneAndUpdate(
    { _id: req.params.id, status: 'verified', reportedBy: req.userId },
    { $set: { status: 'closed', closedAt: new Date() } },
    { returnDocument: 'after', runValidators: true }
  );
  if (!item) {
    throw new ApiError(
      403,
      'CLOSE_FORBIDDEN',
      'Only the report owner can close a verified report.'
    );
  }
  return res.json({ item: await populated(Item.findById(item._id)) });
}

export async function deleteItem(req, res) {
  const item = await Item.findOne({ _id: req.params.id, reportedBy: req.userId, status: 'open' });
  if (!item) {
    throw new ApiError(404, 'REPORT_NOT_FOUND', 'Open report not found, or you do not own it.');
  }
  await item.deleteOne();
  if (item.photoUrl) {
    try {
      unlinkSync(resolve(uploadDir, basename(item.photoUrl)));
    } catch {}
  }
  return res.json({ message: 'Report deleted.' });
}
