import Zone from '../models/Zone.js';
import Category from '../models/Category.js';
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
