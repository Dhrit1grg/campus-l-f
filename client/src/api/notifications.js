import { apiRequest } from './client.js';

export const notificationsApi = {
  list: params => {
    const qs = new URLSearchParams();
    if (params?.unread) qs.set('unread', 'true');
    if (params?.page) qs.set('page', String(params.page));
    const q = qs.toString();
    return apiRequest(`/notifications${q ? `?${q}` : ''}`);
  },
  unreadCount: () => apiRequest('/notifications/unread-count'),
  markRead: id => apiRequest(`/notifications/${id}/read`, { method: 'POST' }),
  markAllRead: () => apiRequest('/notifications/read-all', { method: 'POST' }),
  remove: id => apiRequest(`/notifications/${id}`, { method: 'DELETE' })
};
