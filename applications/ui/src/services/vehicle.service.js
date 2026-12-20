import api, { unwrapItem, unwrapPage } from './api.js';

export const vehicleService = {
  async getVehicles(params = { limit: 100 }) {
    const res = await api.get('/vehicles', { params });
    return unwrapPage(res);
  },

  async createVehicle(vehicleData) {
    const res = await api.post('/vehicles', vehicleData);
    return { data: unwrapItem(res), message: res.data?.message };
  },

  async updateVehicle(id, vehicleData) {
    const res = await api.patch(`/vehicles/${id}`, vehicleData);
    return { data: unwrapItem(res), message: res.data?.message };
  },

  async deleteVehicle(id) {
    const res = await api.delete(`/vehicles/${id}`);
    return { data: unwrapItem(res), message: res.data?.message };
  },
};

export default vehicleService;
