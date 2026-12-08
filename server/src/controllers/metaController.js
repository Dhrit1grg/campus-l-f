import Zone from '../models/Zone.js';
import Category from '../models/Category.js';
import Item from '../models/Item.js';
import {
  CATEGORIES,
  COLORS,
  PROOF_QUESTION_TEMPLATES,
  ZONES,
  ZONE_GRAPH_DEFAULT
} from '../config/constants.js';

export async function ensureDefaultMeta() {
  if ((await Zone.countDocuments()) === 0) {
    await Zone.insertMany(
      ZONES.map((name, order) => ({
        name,
        order,
        neighbors: ZONE_GRAPH_DEFAULT[name] || [],
        active: true
      }))
    );
  }
  if ((await Category.countDocuments()) === 0) {
    await Category.insertMany(
      CATEGORIES.map((name, order) => ({
        name,
        order,
        proofQuestions: PROOF_QUESTION_TEMPLATES[name] || [],
        active: true
      }))
    );
  }
}

export async function getMeta(_req, res) {
  await ensureDefaultMeta();
  const [zones, categories] = await Promise.all([
    Zone.find({ active: true }).sort({ order: 1, name: 1 }).lean(),
    Category.find({ active: true }).sort({ order: 1, name: 1 }).lean()
  ]);

  return res.json({
    zones,
    categories,
    colors: COLORS,
    proofTemplates: PROOF_QUESTION_TEMPLATES
  });
}

export async function getPublicSummary(_req, res) {
  const [activeCount, returnedCount, recentFound] = await Promise.all([
    Item.countDocuments({ status: { $in: ['open', 'claimed', 'verified'] } }),
    Item.countDocuments({ status: { $in: ['returned', 'closed'] } }),
    Item.find({ type: 'found', status: 'open' })
      .sort({ createdAt: -1 })
      .limit(6)
      .select('title category color zone photoUrl photos createdAt')
      .lean()
  ]);

  return res.json({
    stats: {
      activeCount,
      returnedCount
    },
    recentFound
  });
}
