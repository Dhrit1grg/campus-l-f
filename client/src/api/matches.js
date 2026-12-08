import { apiRequest } from './client.js';

export const matchesApi = {
  mine: () => apiRequest('/matches'),
  dismiss: id => apiRequest(`/matches/${id}/dismiss`, { method: 'POST' }),
  seen: id => apiRequest(`/matches/${id}/seen`, { method: 'POST' })
};
