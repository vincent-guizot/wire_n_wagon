import api, { unwrapItem, unwrapPage } from './api.js';

export const orderService = {
  async createOrder(orderData) {
    const res = await api.post('/orders', orderData);
    return { data: unwrapItem(res), message: res.data?.message };
  },

  async getOrders(params = { limit: 100 }) {
    const res = await api.get('/orders', { params });
    return unwrapPage(res);
  },

  async getOrderById(id) {
    const res = await api.get(`/orders/${id}`);
    return { data: unwrapItem(res) };
  },

  async verifyPayment(id, paymentMethod) {
    const res = await api.patch(`/orders/${id}/verify-payment`, { paymentMethod });
    return { data: unwrapItem(res), message: res.data?.message };
  },

  async addIssue(id, issueNotes) {
    const res = await api.patch(`/orders/${id}/issue`, { issueNotes });
    return { data: unwrapItem(res), message: res.data?.message };
  },

  async reportIncident(id, incident) {
    const res = await api.patch(`/orders/${id}/incident`, { incident });
    return { data: unwrapItem(res), message: res.data?.message };
  },

  async cancelOrder(id) {
    const res = await api.patch(`/orders/${id}/cancel`);
    return { data: unwrapItem(res), message: res.data?.message };
  },

  async trackOrderByReceipt(receiptNumber) {
    const res = await api.get(`/orders/track/${encodeURIComponent(receiptNumber)}`);
    return { data: unwrapItem(res), message: res.data?.message };
  },
};

export default orderService;
