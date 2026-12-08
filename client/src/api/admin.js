import { apiRequest } from './client.js';

export const securityApi = {
  queue: search =>
    apiRequest(`/security/queue${search ? `?search=${encodeURIComponent(search)}` : ''}`),
  receiveItem: (id, payload) =>
    apiRequest(`/security/items/${id}/receive`, { method: 'POST', body: payload }),
  handover: (claimId, code) =>
    apiRequest(`/security/claims/${claimId}/handover`, { method: 'POST', body: { code } })
};

export const adminApi = {
  stats: () => apiRequest('/admin/stats'),
  users: (page = 1, search = '') =>
    apiRequest(`/admin/users?page=${page}${search ? `&search=${encodeURIComponent(search)}` : ''}`),
  updateUser: (id, payload) =>
    apiRequest(`/admin/users/${id}`, { method: 'PATCH', body: payload }),
  flags: (page = 1) => apiRequest(`/admin/flags?page=${page}`),
  toggleItem: (id, action) =>
    apiRequest(`/admin/items/${id}/hide`, { method: 'POST', body: { action } }),
  zones: () => apiRequest('/admin/zones'),
  createZone: payload => apiRequest('/admin/zones', { method: 'POST', body: payload }),
  categories: () => apiRequest('/admin/categories'),
  createCategory: payload => apiRequest('/admin/categories', { method: 'POST', body: payload }),
  audit: (page = 1) => apiRequest(`/admin/audit?page=${page}`)
};
