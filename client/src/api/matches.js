import { apiRequest } from './client.js';

export const matchesApi = {
  mine: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.status) qs.set('status', params.status);
    const query = qs.toString();
    return apiRequest(`/matches${query ? `?${query}` : ''}`);
  },
  save: id => apiRequest(`/matches/${id}/save`, { method: 'POST' }),
  restore: id => apiRequest(`/matches/${id}/restore`, { method: 'POST' }),
  dismiss: id => apiRequest(`/matches/${id}/dismiss`, { method: 'POST' }),
  seen: id => apiRequest(`/matches/${id}/seen`, { method: 'POST' })
};
