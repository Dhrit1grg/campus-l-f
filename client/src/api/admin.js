import { apiRequest } from './client.js';

export const securityApi = {
  queue: search =>
    apiRequest(`/security/queue${search ? `?search=${encodeURIComponent(search)}` : ''}`),
  logWalkIn: payload => apiRequest('/security/walk-in', { method: 'POST', body: payload }),
  logWalkInBatch: payload => apiRequest('/security/walk-in/batch', { method: 'POST', body: payload }),
  receiveItem: (id, payload) =>
    apiRequest(`/security/items/${id}/receive`, { method: 'POST', body: payload }),
  updateCustody: (id, payload) =>
    apiRequest(`/security/items/${id}/custody`, { method: 'PATCH', body: payload }),
  handover: (claimId, code) =>
    apiRequest(`/security/claims/${claimId}/handover`, { method: 'POST', body: { code } })
};

export const adminApi = {
  stats: () => apiRequest('/admin/stats'),
  items: (page = 1, { search = '', status = '', type = '' } = {}) => {
    const qs = new URLSearchParams({ page: String(page) });
    if (search) qs.set('search', search);
    if (status && status !== 'all') qs.set('status', status);
    if (type && type !== 'all') qs.set('type', type);
    return apiRequest(`/admin/items?${qs.toString()}`);
  },
  updateItemStatus: (id, status) =>
    apiRequest(`/admin/items/${id}/status`, { method: 'POST', body: { status } }),
  bulkItemStatus: (ids, status) =>
    apiRequest('/admin/items/bulk', { method: 'POST', body: { ids, status } }),
  broadcast: payload => apiRequest('/admin/broadcast', { method: 'POST', body: payload }),
  users: (page = 1, search = '') =>
    apiRequest(`/admin/users?page=${page}${search ? `&search=${encodeURIComponent(search)}` : ''}`),
  userActivity: id => apiRequest(`/admin/users/${id}/activity`),
  updateUser: (id, payload) =>
    apiRequest(`/admin/users/${id}`, { method: 'PATCH', body: payload }),
  flags: (page = 1) => apiRequest(`/admin/flags?page=${page}`),
  toggleItem: (id, action) =>
    apiRequest(`/admin/items/${id}/hide`, { method: 'POST', body: { action } }),
  zones: () => apiRequest('/admin/zones'),
  createZone: payload => apiRequest('/admin/zones', { method: 'POST', body: payload }),
  updateZone: (id, payload) => apiRequest(`/admin/zones/${id}`, { method: 'PATCH', body: payload }),
  categories: () => apiRequest('/admin/categories'),
  createCategory: payload => apiRequest('/admin/categories', { method: 'POST', body: payload }),
  updateCategory: (id, payload) =>
    apiRequest(`/admin/categories/${id}`, { method: 'PATCH', body: payload }),
  audit: (page = 1, action = '') =>
    apiRequest(`/admin/audit?page=${page}${action ? `&action=${encodeURIComponent(action)}` : ''}`)
};
