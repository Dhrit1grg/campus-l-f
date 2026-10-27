import { Router } from 'express';
import multer from 'multer';
import { randomUUID } from 'node:crypto';
import { mkdirSync, unlinkSync } from 'node:fs';
import { dirname, extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import Item, { CATEGORIES, COLORS, ZONES } from '../models/Item.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { rankMatches, scorePair } from '../services/matcher.js';

const router = Router();
const uploadDir = resolve(dirname(fileURLToPath(import.meta.url)), '../../uploads');
mkdirSync(uploadDir, { recursive: true });
const extensions = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };
const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, callback) => callback(null, uploadDir),
    filename: (_req, file, callback) => callback(null, randomUUID() + (extensions[file.mimetype] || extname(file.originalname).toLowerCase()))
  }),
  limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 12 },
  fileFilter: (_req, file, callback) => extensions[file.mimetype] ? callback(null, true) : callback(new Error('Photo must be JPG, PNG, or WebP.'))
});

const populated = query => query.populate('reportedBy', 'name').populate('claimedBy', 'name');
const asString = value => String(value || '').trim();
const allowedContact = ['Email', 'Campus security desk', 'Class representative'];

function parseDay(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return NaN;
  const milliseconds = Date.parse(value + 'T00:00:00.000Z');
  return Number.isFinite(milliseconds) && new Date(milliseconds).toISOString().slice(0, 10) === value ? milliseconds : NaN;
}

function validateItem(body) {
  const type = asString(body.type);
  const category = asString(body.category);
  const color = asString(body.color);
  const zone = asString(body.zone);
  const title = asString(body.title);
  const description = asString(body.description);
  const dateFrom = asString(body.dateFrom);
  const dateTo = asString(body.dateTo || body.dateFrom);
  const fromMs = parseDay(dateFrom);
  const toMs = parseDay(dateTo);
  if (!['lost', 'found'].includes(type)) return 'Choose lost or found.';
  if (!CATEGORIES.includes(category) || !COLORS.includes(color) || !ZONES.includes(zone)) return 'Choose a valid category, color, and campus zone.';
  if (!title || title.length > 70 || !description || description.length > 700) return 'Add a title up to 70 characters and a description up to 700 characters.';
  if (!Number.isFinite(fromMs) || !Number.isFinite(toMs) || fromMs > toMs) return 'Enter a valid date range.';
  if (toMs - fromMs > 31 * 86400000) return 'Date range cannot exceed 31 days.';
  return null;
}

function publicItem(item) {
  return item;
}

router.use(requireAuth);

// Draft preview: runs the same server-side scoring code without saving a report.
router.post('/matches/preview', async (req, res, next) => {
  try {
    const draft = { ...req.body, dateTo: req.body.dateTo || req.body.dateFrom, status: 'open' };
    if (!['lost', 'found'].includes(draft.type)) return res.status(400).json({ message: 'Choose lost or found.' });
    if (draft.category && !CATEGORIES.includes(draft.category)) return res.status(400).json({ message: 'Choose a valid category.' });
    if (draft.color && !COLORS.includes(draft.color)) return res.status(400).json({ message: 'Choose a valid color.' });
    if (draft.zone && !ZONES.includes(draft.zone)) return res.status(400).json({ message: 'Choose a valid campus zone.' });
    const candidates = await Item.find({ type: draft.type === 'lost' ? 'found' : 'lost', status: 'open' }).limit(250).lean();
    res.json({ matches: rankMatches(draft, candidates) });
  } catch (error) { next(error); }
});

router.get('/matches/all', async (_req, res, next) => {
  try {
    const [lost, found] = await Promise.all([
      Item.find({ type: 'lost', status: 'open' }).limit(150).lean(),
      Item.find({ type: 'found', status: 'open' }).limit(150).lean()
    ]);
    const pairs = [];
    for (const left of lost) for (const right of found) {
      const result = scorePair(left, right);
      if (result && result.score >= 20) pairs.push({ lost: left, found: right, ...result });
    }
    pairs.sort((a, b) => b.score - a.score);
    res.json({ matches: pairs.slice(0, 60) });
  } catch (error) { next(error); }
});

router.get('/mine', async (req, res, next) => {
  try {
    const items = await populated(Item.find({ reportedBy: req.userId }).sort({ createdAt: -1 }));
    res.json({ items });
  } catch (error) { next(error); }
});

router.get('/', async (req, res, next) => {
  try {
    const query = { status: { $ne: 'closed' } };
    if (['lost', 'found'].includes(req.query.type)) query.type = req.query.type;
    if (CATEGORIES.includes(req.query.category)) query.category = req.query.category;
    if (ZONES.includes(req.query.zone)) query.zone = req.query.zone;
    const items = await populated(Item.find(query).sort({ createdAt: -1 }).limit(300));
    const search = asString(req.query.search).toLowerCase();
    const filtered = search ? items.filter(item => (item.title + ' ' + item.description).toLowerCase().includes(search)) : items;
    res.json({ items: filtered });
  } catch (error) { next(error); }
});

router.post('/', upload.single('photo'), async (req, res, next) => {
  try {
    const message = validateItem(req.body);
    if (message) {
      if (req.file) unlinkSync(req.file.path);
      return res.status(400).json({ message });
    }
    const item = await Item.create({
      type: req.body.type,
      category: req.body.category,
      color: req.body.color,
      zone: req.body.zone,
      dateFrom: new Date(req.body.dateFrom + 'T00:00:00.000Z'),
      dateTo: new Date((req.body.dateTo || req.body.dateFrom) + 'T00:00:00.000Z'),
      title: asString(req.body.title),
      description: asString(req.body.description),
      contactPreference: allowedContact.includes(req.body.contactPreference) ? req.body.contactPreference : 'Email',
      photoUrl: req.file ? '/uploads/' + req.file.filename : '',
      reportedBy: req.userId
    });
    const saved = await populated(Item.findById(item._id));
    res.status(201).json({ item: publicItem(saved), matches: rankMatches(saved.toObject(), await Item.find({ type: saved.type === 'lost' ? 'found' : 'lost', status: 'open' }).lean()) });
  } catch (error) {
    if (req.file) { try { unlinkSync(req.file.path); } catch {} }
    next(error);
  }
});

router.get('/:id/matches', async (req, res, next) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) return res.status(404).json({ message: 'Report not found.' });
    const candidates = await Item.find({ type: item.type === 'lost' ? 'found' : 'lost', status: 'open' }).limit(250).lean();
    res.json({ matches: rankMatches(item.toObject(), candidates) });
  } catch (error) { next(error); }
});

router.post('/:id/claim', async (req, res, next) => {
  try {
    const item = await Item.findOneAndUpdate(
      { _id: req.params.id, type: 'found', status: 'open', reportedBy: { $ne: req.userId } },
      { $set: { status: 'claimed', claimedBy: req.userId, claimedAt: new Date() } },
      { new: true, runValidators: true }
    );
    if (!item) return res.status(409).json({ message: 'This found report is no longer open, or it is your own report.' });
    res.json({ item: await populated(Item.findById(item._id)) });
  } catch (error) { next(error); }
});

router.post('/:id/verify', async (req, res, next) => {
  try {
    const item = await Item.findOneAndUpdate(
      { _id: req.params.id, status: 'claimed', reportedBy: req.userId },
      { $set: { status: 'verified', verifiedAt: new Date() } },
      { new: true, runValidators: true }
    );
    if (!item) return res.status(403).json({ message: 'Only the report owner can verify a claim that is still claimed.' });
    res.json({ item: await populated(Item.findById(item._id)) });
  } catch (error) { next(error); }
});

router.post('/:id/close', async (req, res, next) => {
  try {
    const item = await Item.findOneAndUpdate(
      { _id: req.params.id, status: 'verified', reportedBy: req.userId },
      { $set: { status: 'closed', closedAt: new Date() } },
      { new: true, runValidators: true }
    );
    if (!item) return res.status(403).json({ message: 'Only the report owner can close a verified report.' });
    res.json({ item: await populated(Item.findById(item._id)) });
  } catch (error) { next(error); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const item = await Item.findOne({ _id: req.params.id, reportedBy: req.userId, status: 'open' });
    if (!item) return res.status(404).json({ message: 'Open report not found, or you do not own it.' });
    await item.deleteOne();
    if (item.photoUrl) { try { unlinkSync(resolve(uploadDir, item.photoUrl.replace('/uploads/', ''))); } catch {} }
    res.json({ message: 'Report deleted.' });
  } catch (error) { next(error); }
});

export default router;
