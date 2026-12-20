import adminApi from './adminApi';

export const authService = {
  login(credentials) {
    return adminApi.post('/admin/auth/login', credentials);
  },
  logout() {
    return adminApi.post('/admin/auth/logout');
  },
  getMe() {
    return adminApi.get('/admin/auth/me');
  },
  changePassword(payload) {
    return adminApi.patch('/admin/auth/password', payload);
  },
};

export default authService;
