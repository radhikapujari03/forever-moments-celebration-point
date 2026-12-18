import api from './api';

export const authService = {
  register(payload) {
    return api.post('/auth/register', payload);
  },
  login(payload) {
    return api.post('/auth/login', payload);
  },
  logout() {
    return api.post('/auth/logout');
  },
  getMe() {
    return api.get('/auth/me');
  },
  updateProfile(payload) {
    return api.patch('/auth/me', payload);
  },
  changePassword(payload) {
    return api.patch('/auth/password', payload);
  },
};

export default authService;
