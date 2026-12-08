import { MATCH_THRESHOLDS, MATCH_WEIGHTS, ZONE_GRAPH_DEFAULT } from '../config/constants.js';

const STOP_WORDS = new Set([
  'the',
  'and',
  'with',
  'for',
  'from',
  'near',
  'was',
  'were',
  'has',
  'have',
  'this',
  'that',
  'item',
  'found',
  'lost',
  'my',
  'at',
  'in',
  'on',
  'a',
  'an',
  'of',
  'to',
  'it'
]);

const SYNONYM_MAP = Object.freeze({
  mobile: 'phone',
  iphone: 'phone',
  smartphone: 'phone',
  cellphone: 'phone',
  android: 'phone',
  backpack: 'bag',
  rucksack: 'bag',
  knapsack: 'bag',
  airpods: 'earbuds',
  earphones: 'earbuds',
  headphones: 'earbuds',
  identity: 'id',
  cardholder: 'wallet',
  purse: 'wallet',
  flask: 'bottle',
  thermos: 'bottle',
  spectacles: 'glasses',
  specs: 'glasses',
  sunglasses: 'glasses'
});

function percent(value) {
  return Math.round(value * 100);
}

function normalizeToken(word) {
  return SYNONYM_MAP[word] || word;
}

function tokenize(text) {
  const matches = String(text || '')
    .toLowerCase()
    .match(/[\p{L}\p{N}]+/gu);
  if (!matches) return [];
  return matches
    .filter(w => w.length > 1 && !STOP_WORDS.has(w))
    .map(normalizeToken);
}

function cosineSimilarity(tokensA, tokensB) {
  if (!tokensA.length || !tokensB.length) return 0;
  const freqA = new Map();
  const freqB = new Map();
  for (const t of tokensA) freqA.set(t, (freqA.get(t) || 0) + 1);
  for (const t of tokensB) freqB.set(t, (freqB.get(t) || 0) + 1);

  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (const [k, v] of freqA) {
    normA += v * v;
    if (freqB.has(k)) dot += v * freqB.get(k);
  }
  for (const v of freqB.values()) normB += v * v;
  if (!normA || !normB) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

function zoneDistance(from, to, graph = ZONE_GRAPH_DEFAULT) {
  if (!graph[from] || !graph[to]) return null;
  if (from === to) return 0;
  const queue = [[from, 0]];
  const seen = new Set([from]);
  while (queue.length) {
    const [current, distance] = queue.shift();
    for (const next of graph[current] || []) {
      if (next === to) return distance + 1;
      if (!seen.has(next)) {
        seen.add(next);
        queue.push([next, distance + 1]);
      }
    }
  }
  return null;
}

function zoneScore(distance) {
  if (distance === 0) return 1;
  if (distance === 1) return 0.82;
  if (distance === 2) return 0.62;
  if (distance === 3) return 0.42;
  if (distance !== null) return 0.2;
  return 0;
}

function dayNumber(value) {
  if (!value) return NaN;
  const date =
    value instanceof Date ? value : new Date(`${String(value).slice(0, 10)}T00:00:00.000Z`);
  return Math.floor(date.getTime() / 86400000);
}

function dateScore(a, b) {
  const aFrom = dayNumber(a.dateFrom || a.date);
  const aTo = dayNumber(a.dateTo || a.dateFrom || a.date);
  const bFrom = dayNumber(b.dateFrom || b.date);
  const bTo = dayNumber(b.dateTo || b.dateFrom || b.date);
  if (![aFrom, aTo, bFrom, bTo].every(Number.isFinite)) {
    return { score: 0, gapDays: null, overlaps: false };
  }
  const overlaps = aFrom <= bTo && bFrom <= aTo;
  const gapDays = overlaps ? 0 : Math.max(aFrom, bFrom) - Math.min(aTo, bTo);
  let score = 0;
  if (overlaps) score = 1;
  else if (gapDays <= 1) score = 0.85;
  else if (gapDays <= 3) score = 0.65;
  else if (gapDays <= 7) score = 0.4;
  else if (gapDays <= 14) score = 0.2;
  return { score, gapDays, overlaps };
}

export function getMatchLabel(score) {
  if (score >= MATCH_THRESHOLDS.strong) return 'Strong';
  if (score >= MATCH_THRESHOLDS.likely) return 'Likely';
  return 'Possible';
}

function passesHardFilters(a, b) {
  if (!a || !b || a.type === b.type) return false;
  const reporterA = a.reportedBy?._id ? String(a.reportedBy._id) : a.reportedBy ? String(a.reportedBy) : '';
  const reporterB = b.reportedBy?._id ? String(b.reportedBy._id) : b.reportedBy ? String(b.reportedBy) : '';
  if (reporterA && reporterB && reporterA === reporterB) return false;

  const lost = a.type === 'lost' ? a : b;
  const found = a.type === 'found' ? a : b;
  const lostFrom = dayNumber(lost.dateFrom || lost.date);
  const foundTo = dayNumber(found.dateTo || found.dateFrom || found.date);
  if (Number.isFinite(lostFrom) && Number.isFinite(foundTo)) {
    if (foundTo < lostFrom - MATCH_THRESHOLDS.dateToleranceDays) return false;
  }
  return true;
}

export function scorePair(a, b, options = {}) {
  if (!passesHardFilters(a, b)) return null;

  const explanations = [];
  const category = a.category && a.category === b.category ? 1 : 0;
  if (category === 1) explanations.push(`Same category (${a.category})`);

  let color = 0;
  if (a.color && a.color === b.color) {
    color = 1;
    explanations.push(`Matching color (${a.color})`);
  } else if (a.color === 'Multicolor' || b.color === 'Multicolor') {
    color = 0.55;
    explanations.push('Partial color match (Multicolor)');
  }

  const distance = zoneDistance(a.zone, b.zone, options.zoneGraph || ZONE_GRAPH_DEFAULT);
  const zone = zoneScore(distance);
  if (distance === 0) explanations.push(`Same campus zone (${a.zone})`);
  else if (distance === 1) explanations.push(`${a.zone} is right next to ${b.zone}`);
  else if (distance === 2) explanations.push(`${a.zone} is nearby ${b.zone}`);

  const date = dateScore(a, b);
  if (date.overlaps) explanations.push('Reported date windows overlap');
  else if (date.gapDays !== null && date.gapDays <= 3) {
    explanations.push(`Reported within ${date.gapDays} day${date.gapDays === 1 ? '' : 's'}`);
  }

  const textA = [a.title, a.description, a.brand, ...(a.tags || [])].join(' ');
  const textB = [b.title, b.description, b.brand, ...(b.tags || [])].join(' ');
  const description = cosineSimilarity(tokenize(textA), tokenize(textB));
  if (description >= 0.35) explanations.push('Strong description & keyword overlap');

  const hasBothPhotos =
    Boolean(a.photos?.length || a.photoUrl) && Boolean(b.photos?.length || b.photoUrl);

  // Redistribute photo weight proportionally when photo embeddings are unavailable
  const baseWeightSum =
    MATCH_WEIGHTS.category +
    MATCH_WEIGHTS.color +
    MATCH_WEIGHTS.zone +
    MATCH_WEIGHTS.date +
    MATCH_WEIGHTS.description;
  const scale = hasBothPhotos && options.photoSimilarity !== undefined ? 1 : 1 / baseWeightSum;

  const rawScore =
    (category * MATCH_WEIGHTS.category +
      color * MATCH_WEIGHTS.color +
      zone * MATCH_WEIGHTS.zone +
      date.score * MATCH_WEIGHTS.date +
      description * MATCH_WEIGHTS.description) *
      scale +
    (hasBothPhotos && options.photoSimilarity !== undefined
      ? options.photoSimilarity * MATCH_WEIGHTS.photo
      : 0);

  const score = percent(rawScore);
  const signals = {
    category: percent(category),
    color: percent(color),
    zone: percent(zone),
    date: percent(date.score),
    description: percent(description)
  };

  return {
    score,
    label: getMatchLabel(score),
    signals,
    explanations,
    weights: {
      category: Math.round(MATCH_WEIGHTS.category * scale * 100),
      color: Math.round(MATCH_WEIGHTS.color * scale * 100),
      zone: Math.round(MATCH_WEIGHTS.zone * scale * 100),
      date: Math.round(MATCH_WEIGHTS.date * scale * 100),
      description: Math.round(MATCH_WEIGHTS.description * scale * 100)
    },
    zoneDistance: distance,
    dateGapDays: date.gapDays,
    dateOverlaps: date.overlaps
  };
}

export function rankMatches(item, candidates, limit = 10) {
  return candidates
    .filter(
      candidate =>
        String(candidate._id || candidate.id) !== String(item._id || item.id) &&
        candidate.type !== item.type &&
        candidate.status === 'open'
    )
    .map(candidate => {
      const scored = scorePair(item, candidate);
      return scored ? { item: candidate, ...scored } : null;
    })
    .filter(result => result && result.score >= MATCH_THRESHOLDS.minScore)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

export const matchingWeights = MATCH_WEIGHTS;
