import api, { unwrapItem } from './api.js';

export const authService = {
  async login(identifier, password) {
    const payload = identifier.includes('@')
      ? { email: identifier, password }
      : { username: identifier, password };
    const res = await api.post('/auth/login', payload);
    return unwrapItem(res);
  },

  async register(username, email, password) {
    const res = await api.post('/auth/register', { username, email, password });
    return unwrapItem(res);
  },

  async refresh(refreshToken) {
    const res = await api.post('/auth/refresh', { refreshToken });
    return unwrapItem(res);
  },

  async getMe() {
    const res = await api.get('/auth/me');
    return { data: unwrapItem(res) };
  },
};

export default authService;
