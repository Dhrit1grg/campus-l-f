const WEIGHTS = Object.freeze({ category: 0.30, color: 0.20, zone: 0.20, date: 0.15, description: 0.15 });
const STOP_WORDS = new Set(['the', 'and', 'with', 'for', 'from', 'near', 'was', 'were', 'has', 'have', 'this', 'that', 'item', 'found', 'lost', 'my', 'at', 'in', 'on', 'a', 'an', 'of', 'to', 'it']);

// Illustrative campus map: replace these edges with the real campus paths.
const ZONE_GRAPH = Object.freeze({
  'Main Gate': ['Admin Block', 'Parking'],
  'Admin Block': ['Main Gate', 'Parking', 'Academic Block'],
  'Parking': ['Main Gate', 'Admin Block'],
  'Academic Block': ['Admin Block', 'Library', 'Cafeteria', 'Sports Complex'],
  'Library': ['Academic Block', 'Cafeteria'],
  'Cafeteria': ['Academic Block', 'Library', 'Sports Complex'],
  'Sports Complex': ['Academic Block', 'Cafeteria', 'Hostel A', 'Hostel B'],
  'Hostel A': ['Sports Complex', 'Hostel B'],
  'Hostel B': ['Sports Complex', 'Hostel A']
});

function percent(value) { return Math.round(value * 100); }

function zoneDistance(from, to) {
  if (!ZONE_GRAPH[from] || !ZONE_GRAPH[to]) return null;
  if (from === to) return 0;
  const queue = [[from, 0]];
  const seen = new Set([from]);
  while (queue.length) {
    const [current, distance] = queue.shift();
    for (const next of ZONE_GRAPH[current] || []) {
      if (next === to) return distance + 1;
      if (!seen.has(next)) { seen.add(next); queue.push([next, distance + 1]); }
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
  const date = value instanceof Date ? value : new Date(String(value).slice(0, 10) + 'T00:00:00.000Z');
  return Math.floor(date.getTime() / 86400000);
}

function dateScore(a, b) {
  const aFrom = dayNumber(a.dateFrom || a.date);
  const aTo = dayNumber(a.dateTo || a.dateFrom || a.date);
  const bFrom = dayNumber(b.dateFrom || b.date);
  const bTo = dayNumber(b.dateTo || b.dateFrom || b.date);
  if (![aFrom, aTo, bFrom, bTo].every(Number.isFinite)) return { score: 0, gapDays: null, overlaps: false };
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

function tokens(text) {
  return new Set(String(text || '').toLowerCase().match(/[\p{L}\p{N}]+/gu)?.filter(word => word.length > 1 && !STOP_WORDS.has(word)) || []);
}

function textScore(a, b) {
  const left = tokens((a.title || '') + ' ' + (a.description || ''));
  const right = tokens((b.title || '') + ' ' + (b.description || ''));
  if (!left.size || !right.size) return 0;
  let intersection = 0;
  for (const token of left) if (right.has(token)) intersection += 1;
  return intersection / (left.size + right.size - intersection);
}

export function scorePair(a, b) {
  if (!a || !b || a.type === b.type) return null;
  const category = a.category && a.category === b.category ? 1 : 0;
  let color = 0;
  if (a.color && a.color === b.color) color = 1;
  else if (a.color === 'Multicolor' || b.color === 'Multicolor') color = 0.55;
  const distance = zoneDistance(a.zone, b.zone);
  const zone = zoneScore(distance);
  const date = dateScore(a, b);
  const description = textScore(a, b);
  const signals = { category: percent(category), color: percent(color), zone: percent(zone), date: percent(date.score), description: percent(description) };
  const score = percent(category * WEIGHTS.category + color * WEIGHTS.color + zone * WEIGHTS.zone + date.score * WEIGHTS.date + description * WEIGHTS.description);
  return { score, signals, weights: { category: 30, color: 20, zone: 20, date: 15, description: 15 }, zoneDistance: distance, dateGapDays: date.gapDays, dateOverlaps: date.overlaps };
}

export function rankMatches(item, candidates, limit = 10) {
  return candidates
    .filter(candidate => String(candidate._id || candidate.id) !== String(item._id || item.id) && candidate.type !== item.type && candidate.status === 'open')
    .map(candidate => ({ item: candidate, ...scorePair(item, candidate) }))
    .filter(result => result.score >= 20)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

export const matchingWeights = WEIGHTS;
