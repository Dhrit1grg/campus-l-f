import Item from '../models/Item.js';
import Match from '../models/Match.js';
import { ApiError } from '../middleware/errorHandler.js';

export async function listMyMatches(req, res) {
  const myItems = await Item.find({ reportedBy: req.userId, status: 'open' }).select('_id').lean();
  const myIds = myItems.map(i => i._id);

  if (!myIds.length) {
    return res.json({ data: [] });
  }

  const statusParam = req.query.status;
  const statusFilter =
    statusParam === 'dismissed'
      ? 'dismissed'
      : statusParam === 'saved'
        ? 'saved'
        : { $ne: 'dismissed' };

  const matches = await Match.find({
    status: statusFilter,
    $or: [{ lostItem: { $in: myIds } }, { foundItem: { $in: myIds } }]
  })
    .sort({ score: -1, updatedAt: -1 })
    .limit(60)
    .populate({
      path: 'lostItem',
      select: 'title category color zone dateFrom dateTo photoUrl photos reportedBy status type'
    })
    .populate({
      path: 'foundItem',
      select: 'title category color zone dateFrom dateTo photoUrl photos reportedBy status type'
    })
    .lean();

  const active = matches.filter(
    m => m.lostItem?.status === 'open' && m.foundItem?.status === 'open'
  );
  return res.json({ data: active });
}

async function ensureMatchParticipant(matchId, userId) {
  const match = await Match.findById(matchId)
    .populate('lostItem', 'reportedBy')
    .populate('foundItem', 'reportedBy');
  if (!match) throw new ApiError(404, 'MATCH_NOT_FOUND', 'Match not found.');

  const isParticipant =
    String(match.lostItem?.reportedBy) === String(userId) ||
    String(match.foundItem?.reportedBy) === String(userId);
  if (!isParticipant) {
    throw new ApiError(403, 'FORBIDDEN', 'You can only update your own matches.');
  }
  return match;
}

export async function dismissMatch(req, res) {
  const match = await ensureMatchParticipant(req.params.id, req.userId);
  match.status = 'dismissed';
  await match.save();
  return res.json({ match });
}

export async function saveMatch(req, res) {
  const match = await ensureMatchParticipant(req.params.id, req.userId);
  match.status = 'saved';
  await match.save();
  return res.json({ match });
}

export async function restoreMatch(req, res) {
  const match = await ensureMatchParticipant(req.params.id, req.userId);
  match.status = 'seen';
  await match.save();
  return res.json({ match });
}

export async function markMatchSeen(req, res) {
  const match = await ensureMatchParticipant(req.params.id, req.userId);
  if (match.status === 'new') {
    match.status = 'seen';
    await match.save();
  }
  return res.json({ match });
}
