const messages = {
  'app.name': 'Findly Campus',
  'empty.reports': 'Nothing here yet. Be the first to report an item.',
  'offline.title': 'You are offline'
};

export function t(key, fallback) {
  return messages[key] || fallback || key;
}
