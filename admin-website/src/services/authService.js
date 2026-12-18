import api from './api';

export const authService = {
  login(credentials) {
    return api.post('/admin/auth/login', credentials);
  },
  logout() {
    return api.post('/admin/auth/logout');
  },
  getMe() {
    return api.get('/admin/auth/me');
  },
  changePassword(payload) {
    return api.patch('/admin/auth/password', payload);
  },
};

export default authService;
