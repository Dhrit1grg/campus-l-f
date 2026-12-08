import Item from '../models/Item.js';
import Match from '../models/Match.js';
import Zone from '../models/Zone.js';
import { MATCH_THRESHOLDS, ZONE_GRAPH_DEFAULT } from '../config/constants.js';
import { scorePair } from './matcher.js';
import { notifyUser } from './notifier.js';

async function loadZoneGraph() {
  const zones = await Zone.find({ active: true }).lean();
  if (!zones.length) return ZONE_GRAPH_DEFAULT;
  const graph = {};
  for (const z of zones) graph[z.name] = z.neighbors || [];
  return graph;
}

export async function runMatchesForItem(itemDoc) {
  if (!itemDoc || itemDoc.status !== 'open') return [];
  const item = typeof itemDoc.toObject === 'function' ? itemDoc.toObject() : itemDoc;
  const oppositeType = item.type === 'lost' ? 'found' : 'lost';

  const [candidates, zoneGraph] = await Promise.all([
    Item.find({ type: oppositeType, status: 'open' }).limit(250).lean(),
    loadZoneGraph()
  ]);

  const savedMatches = [];
  for (const candidate of candidates) {
    const result = scorePair(item, candidate, { zoneGraph });
    if (!result || result.score < MATCH_THRESHOLDS.minScore) continue;

    const lostItem = item.type === 'lost' ? item._id : candidate._id;
    const foundItem = item.type === 'found' ? item._id : candidate._id;

    const existing = await Match.findOne({ lostItem, foundItem });
    if (existing?.status === 'dismissed') continue;

    const updated = await Match.findOneAndUpdate(
      { lostItem, foundItem },
      {
        $set: {
          score: result.score,
          label: result.label,
          breakdown: result.signals,
          explanations: result.explanations
        },
        $setOnInsert: { status: 'new' }
      },
      { upsert: true, returnDocument: 'after' }
    );
    if (!existing && result.score >= MATCH_THRESHOLDS.notifyScore) {
      const lostDoc = item.type === 'lost' ? item : candidate;
      await notifyUser({
        userId: lostDoc.reportedBy,
        type: 'match_found',
        title: `New ${result.score}% match found!`,
        body: `A found item may match your lost report “${lostDoc.title}”.`,
        link: '/app/matches'
      }).catch(() => {});
    }
    savedMatches.push(updated);
  }
  return savedMatches;
}

export async function rematchAll() {
  const openItems = await Item.find({ status: 'open', type: 'lost' }).limit(200).lean();
  let count = 0;
  for (const item of openItems) {
    const res = await runMatchesForItem(item);
    count += res.length;
  }
  return count;
}
