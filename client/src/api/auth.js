import { apiRequest } from './client.js';

export const authApi = {
  me: () => apiRequest('/auth/me'),
  login: payload => apiRequest('/auth/login', { method: 'POST', body: payload }),
  register: payload => apiRequest('/auth/register', { method: 'POST', body: payload }),
  logout: () => apiRequest('/auth/logout', { method: 'POST' }),
  logoutAll: () => apiRequest('/auth/logout-all', { method: 'POST' }),
  forgotPassword: email => apiRequest('/auth/forgot-password', { method: 'POST', body: { email } }),
  resetPassword: payload => apiRequest('/auth/reset-password', { method: 'POST', body: payload }),
  updateProfile: payload => apiRequest('/users/me', { method: 'PATCH', body: payload }),
  uploadAvatar: formData => apiRequest('/users/me/avatar', { method: 'POST', body: formData }),
  changePassword: payload => apiRequest('/users/me/password', { method: 'POST', body: payload }),
  savedItems: () => apiRequest('/users/me/saved'),
  toggleSavedItem: itemId => apiRequest(`/users/me/saved/${itemId}`, { method: 'POST' }),
  savedAlerts: () => apiRequest('/users/me/alerts'),
  createSavedAlert: payload => apiRequest('/users/me/alerts', { method: 'POST', body: payload }),
  deleteSavedAlert: alertId => apiRequest(`/users/me/alerts/${alertId}`, { method: 'DELETE' }),
  deleteAccount: () => apiRequest('/users/me', { method: 'DELETE' })
};
