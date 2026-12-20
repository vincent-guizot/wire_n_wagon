import api, { unwrapItem, unwrapPage } from './api.js';

export const userService = {
  async getUsers(role = null) {
    const params = { limit: 100, ...(role ? { role } : {}) };
    const res = await api.get('/users', { params });
    return unwrapPage(res);
  },

  async createStaff(staffData) {
    const res = await api.post('/users', staffData);
    return { data: unwrapItem(res), message: res.data?.message };
  },

  async deleteUser(id) {
    const res = await api.delete(`/users/${id}`);
    return { data: unwrapItem(res), message: res.data?.message };
  },
};

export default userService;
