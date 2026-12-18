import api from './api';

export function fetchMyNotifications(params = {}) {
  return api.get('/notifications', { params });
}

export function markNotificationRead(id) {
  return api.patch(`/notifications/${encodeURIComponent(id)}/read`);
}

export function markAllNotificationsRead() {
  return api.patch('/notifications/read-all');
}
