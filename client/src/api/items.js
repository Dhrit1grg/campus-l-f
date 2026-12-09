import { apiRequest } from './client.js';

export const metaApi = {
  get: () => apiRequest('/meta')
};

export const itemsApi = {
  list: params => {
    const qs = new URLSearchParams();
    Object.entries(params || {}).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '' && v !== 'all') qs.set(k, String(v));
    });
    const query = qs.toString();
    return apiRequest(`/items${query ? `?${query}` : ''}`);
  },
  mine: () => apiRequest('/items/mine'),
  get: id => apiRequest(`/items/${id}`),
  similar: id => apiRequest(`/items/${id}/similar`),
  create: formData => apiRequest('/items', { method: 'POST', body: formData }),
  update: (id, payload) => apiRequest(`/items/${id}`, { method: 'PATCH', body: payload }),
  remove: id => apiRequest(`/items/${id}`, { method: 'DELETE' }),
  flag: (id, payload) => apiRequest(`/items/${id}/flag`, { method: 'POST', body: payload }),
  previewMatches: draft => apiRequest('/items/matches/preview', { method: 'POST', body: draft }),
  claim: id => apiRequest(`/items/${id}/claim`, { method: 'POST' }),
  verify: id => apiRequest(`/items/${id}/verify`, { method: 'POST' }),
  close: id => apiRequest(`/items/${id}/close`, { method: 'POST' }),
  renew: id => apiRequest(`/items/${id}/renew`, { method: 'POST' }),
  bulk: (ids, action) => apiRequest('/items/bulk', { method: 'POST', body: { ids, action } })
};
