export const CATEGORIES = Object.freeze([
  'Electronics',
  'Bag',
  'ID / Cards',
  'Keys',
  'Books',
  'Clothing',
  'Accessories',
  'Bottle',
  'Other'
]);

export const COLORS = Object.freeze([
  'Black',
  'White',
  'Blue',
  'Red',
  'Green',
  'Grey',
  'Brown',
  'Yellow',
  'Pink',
  'Silver',
  'Gold',
  'Multicolor'
]);

export const ZONES = Object.freeze([
  'Main Gate',
  'Admin Block',
  'Academic Block',
  'Library',
  'Cafeteria',
  'Sports Complex',
  'Hostel A',
  'Hostel B',
  'Parking'
]);

export const ZONE_GRAPH_DEFAULT = Object.freeze({
  'Main Gate': ['Admin Block', 'Parking'],
  'Admin Block': ['Main Gate', 'Parking', 'Academic Block'],
  Parking: ['Main Gate', 'Admin Block'],
  'Academic Block': ['Admin Block', 'Library', 'Cafeteria', 'Sports Complex'],
  Library: ['Academic Block', 'Cafeteria'],
  Cafeteria: ['Academic Block', 'Library', 'Sports Complex'],
  'Sports Complex': ['Academic Block', 'Cafeteria', 'Hostel A', 'Hostel B'],
  'Hostel A': ['Sports Complex', 'Hostel B'],
  'Hostel B': ['Sports Complex', 'Hostel A']
});

export const PROOF_QUESTION_TEMPLATES = Object.freeze({
  Electronics: ['What is on the lock screen or wallpaper?', 'Any scratches, stickers, or case color?'],
  Bag: ['What items are inside the pockets?', 'Any keychains, badges, or patches attached?'],
  'ID / Cards': ['What are the last 4 digits or name on the card?', 'What else is in the sleeve/holder?'],
  Keys: ['How many keys are on the ring?', 'Describe the keychain or tag.'],
  Books: ['Are there notes, bookmarks, or a name written inside?'],
  Clothing: ['What size or brand label is inside?'],
  Accessories: ['Describe any engraving, brand, or unique mark.'],
  Bottle: ['What brand, sticker, or dent does it have?'],
  Other: ['Describe a unique mark or detail only the owner would know.']
});

export const ITEM_TYPES = Object.freeze(['lost', 'found']);
export const ITEM_STATUSES = Object.freeze([
  'open',
  'claimed',
  'verified',
  'returned',
  'closed',
  'expired',
  'removed'
]);
export const CONTACT_PREFERENCES = Object.freeze([
  'Email',
  'Campus security desk',
  'Class representative'
]);
export const MAX_DATE_RANGE_DAYS = 31;
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
export const MAX_ITEM_PHOTOS = 4;
export const AUTO_HIDE_FLAG_THRESHOLD = 5;
export const ITEM_EXPIRY_DAYS = 90;

export const MATCH_WEIGHTS = Object.freeze({
  category: 0.25,
  color: 0.15,
  zone: 0.15,
  date: 0.15,
  description: 0.2,
  photo: 0.1
});

export const MATCH_THRESHOLDS = Object.freeze({
  minScore: 20,
  possible: 35,
  likely: 55,
  strong: 75,
  notifyScore: 55,
  dateToleranceDays: 3
});
