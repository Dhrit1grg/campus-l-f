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
