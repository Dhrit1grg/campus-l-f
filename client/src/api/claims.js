import { apiRequest } from './client.js';

export const claimsApi = {
  list: role => apiRequest(`/claims${role ? `?role=${role}` : ''}`),
  get: id => apiRequest(`/claims/${id}`),
  create: (itemId, formData) =>
    apiRequest(`/items/${itemId}/claims`, { method: 'POST', body: formData }),
  approve: id => apiRequest(`/claims/${id}/approve`, { method: 'POST' }),
  reject: (id, reason) =>
    apiRequest(`/claims/${id}/reject`, { method: 'POST', body: { reason } }),
  cancel: id => apiRequest(`/claims/${id}/cancel`, { method: 'POST' }),
  escalate: (id, reason) =>
    apiRequest(`/claims/${id}/escalate`, { method: 'POST', body: { reason } }),
  handover: (id, code) =>
    apiRequest(`/claims/${id}/handover`, { method: 'POST', body: { code } }),
  listMessages: id => apiRequest(`/claims/${id}/messages`),
  sendMessage: (id, payload) =>
    apiRequest(`/claims/${id}/messages`, {
      method: 'POST',
      body: payload instanceof FormData ? payload : { body: payload }
    })
};
