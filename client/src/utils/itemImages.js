export const CATEGORY_FALLBACK_PHOTOS = Object.freeze({
  Electronics: 'https://images.unsplash.com/photo-1572569511254-d8f925fe2cbb?auto=format&fit=crop&w=800&q=80',
  Bag: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=800&q=80',
  'ID / Cards': 'https://images.unsplash.com/photo-1632372903381-25a4872db53c?auto=format&fit=crop&w=800&q=80',
  Keys: 'https://images.unsplash.com/photo-1732812608429-67bd0ff463ae?auto=format&fit=crop&w=800&q=80',
  Books: 'https://images.unsplash.com/photo-1531346878377-a5be20888e57?auto=format&fit=crop&w=800&q=80',
  Clothing: 'https://images.unsplash.com/photo-1620799140188-3b2a02fd9a77?auto=format&fit=crop&w=800&q=80',
  Accessories: 'https://images.unsplash.com/photo-1549068106-b024baf5062d?auto=format&fit=crop&w=800&q=80',
  Bottle: 'https://images.unsplash.com/photo-1619020986176-50be596d0c02?auto=format&fit=crop&w=800&q=80',
  Other: 'https://images.unsplash.com/photo-1583764514127-57bae25c0813?auto=format&fit=crop&w=800&q=80'
});

const CATEGORY_PLACEHOLDER_STYLES = {
  Electronics: {
    bg1: '#EEF2FF',
    bg2: '#E0E7FF',
    accent: '#4338CA',
    icon: '<rect x="7" y="2" width="10" height="20" rx="2"/><line x1="12" y1="18" x2="12.01" y2="18"/>'
  },
  Bag: {
    bg1: '#FEF3C7',
    bg2: '#FDE68A',
    accent: '#B45309',
    icon: '<path d="M4 10a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2Z"/><path d="M9 6V4a3 3 0 0 1 6 0v2"/><path d="M8 12h8"/>'
  },
  'ID / Cards': {
    bg1: '#E0F2FE',
    bg2: '#BAE6FD',
    accent: '#0369A1',
    icon: '<rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/><line x1="6" y1="15" x2="10" y2="15"/>'
  },
  Keys: {
    bg1: '#FCE7F3',
    bg2: '#FBCFE8',
    accent: '#BE185D',
    icon: '<circle cx="7.5" cy="15.5" r="4.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/>'
  },
  Books: {
    bg1: '#ECFDF5',
    bg2: '#D1FAE5',
    accent: '#047857',
    icon: '<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>'
  },
  Clothing: {
    bg1: '#F3E8FF',
    bg2: '#E9D5FF',
    accent: '#7E22CE',
    icon: '<path d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z"/>'
  },
  Accessories: {
    bg1: '#FFF7ED',
    bg2: '#FFEDD5',
    accent: '#C2410C',
    icon: '<circle cx="12" cy="12" r="6"/><polyline points="12 10 12 12 13 13"/><path d="m16.13 7.66-.81-4.05a2 2 0 0 0-2-1.61h-2.68a2 2 0 0 0-2 1.61l-.78 4.05"/><path d="m7.88 16.36.8 4a2 2 0 0 0 2 1.61h2.72a2 2 0 0 0 2-1.61l.81-4.05"/>'
  },
  Bottle: {
    bg1: '#ECFDF5',
    bg2: '#CCFBF1',
    accent: '#0F766E',
    icon: '<path d="M10 2h4"/><path d="M9 6h6l1 4v10a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V10Z"/>'
  },
  Other: {
    bg1: '#F5F0E6',
    bg2: '#EAE0CE',
    accent: '#6B6252',
    icon: '<path d="m7.5 4.27 9 5.15"/><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>'
  }
};

export function getCategoryPlaceholder(category) {
  const label = CATEGORY_PLACEHOLDER_STYLES[category] ? category : 'Other';
  const s = CATEGORY_PLACEHOLDER_STYLES[label];
  const safeLabel = label.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 280"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${s.bg1}"/><stop offset="100%" stop-color="${s.bg2}"/></linearGradient></defs><rect width="400" height="280" fill="url(#g)"/><circle cx="200" cy="118" r="52" fill="#ffffff" fill-opacity="0.72"/><g transform="translate(176 94) scale(2)" fill="none" stroke="${s.accent}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${s.icon}</g><text x="200" y="206" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="16" font-weight="600" fill="${s.accent}">${safeLabel}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function handleItemImageError(event, category) {
  const img = event?.currentTarget;
  if (!img) return;
  const step = img.dataset.fallbackStep || '';
  if (step === 'done') return;

  const photoFallback = CATEGORY_FALLBACK_PHOTOS[category] || CATEGORY_FALLBACK_PHOTOS.Other;
  if (!step && img.src !== photoFallback) {
    img.dataset.fallbackStep = 'photo';
    img.src = photoFallback;
    return;
  }

  img.dataset.fallbackStep = 'done';
  img.src = getCategoryPlaceholder(category);
}

export function getItemThumb(item) {
  return (
    item?.photos?.[0]?.thumbUrl ||
    item?.photos?.[0]?.url ||
    item?.photoUrl ||
    CATEGORY_FALLBACK_PHOTOS[item?.category] ||
    CATEGORY_FALLBACK_PHOTOS.Other
  );
}

export function getItemPhotos(item) {
  if (item?.photos?.length) return item.photos;
  if (item?.photoUrl) return [{ url: item.photoUrl, thumbUrl: item.photoUrl }];
  const fallback = CATEGORY_FALLBACK_PHOTOS[item?.category] || CATEGORY_FALLBACK_PHOTOS.Other;
  return [{ url: fallback, thumbUrl: fallback }];
}
