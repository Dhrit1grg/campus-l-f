import { apiRequest } from './client.js';

export const authApi = {
  me: () => apiRequest('/auth/me'),
  login: payload => apiRequest('/auth/login', { method: 'POST', body: payload }),
  register: payload => apiRequest('/auth/register', { method: 'POST', body: payload }),
  logout: () => apiRequest('/auth/logout', { method: 'POST' }),
  verifyEmail: token => apiRequest('/auth/verify-email', { method: 'POST', body: { token } }),
  resendVerification: () => apiRequest('/auth/resend-verification', { method: 'POST' }),
  forgotPassword: email => apiRequest('/auth/forgot-password', { method: 'POST', body: { email } }),
  resetPassword: payload => apiRequest('/auth/reset-password', { method: 'POST', body: payload }),
  updateProfile: payload => apiRequest('/users/me', { method: 'PATCH', body: payload }),
  uploadAvatar: formData => apiRequest('/users/me/avatar', { method: 'POST', body: formData }),
  changePassword: payload => apiRequest('/users/me/password', { method: 'POST', body: payload }),
  deleteAccount: () => apiRequest('/users/me', { method: 'DELETE' })
};
