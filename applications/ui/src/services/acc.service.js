import api, { unwrapItem } from './api.js';

export const accService = {
  async managerVehicleAcc(orderId, { vehicleId, price }) {
    const res = await api.patch(`/acc/${orderId}/manager-vehicle`, { vehicleId, price });
    return { data: unwrapItem(res), message: res.data?.message };
  },

  async supervisorAssignCourier(orderId, { courierId }) {
    const res = await api.patch(`/acc/${orderId}/supervisor-assign`, { courierId });
    return { data: unwrapItem(res), message: res.data?.message };
  },

  async courierDeliverAcc(orderId, { courierProofUrl }) {
    const res = await api.patch(`/acc/${orderId}/courier-deliver`, { courierProofUrl });
    return { data: unwrapItem(res), message: res.data?.message };
  },

  async clientReceiveAcc(orderId, { clientProofUrl }) {
    const res = await api.patch(`/acc/${orderId}/client-receive`, { clientProofUrl });
    return { data: unwrapItem(res), message: res.data?.message };
  },

  async supervisorVerifyAcc(orderId) {
    const res = await api.patch(`/acc/${orderId}/supervisor-verify`);
    return { data: unwrapItem(res), message: res.data?.message };
  },

  async supervisorRejectAcc(orderId, { reason, target }) {
    const res = await api.patch(`/acc/${orderId}/supervisor-reject`, { reason, target });
    return { data: unwrapItem(res), message: res.data?.message };
  },

  async managerFinalizeAcc(orderId) {
    const res = await api.patch(`/acc/${orderId}/manager-finalize`);
    return { data: unwrapItem(res), message: res.data?.message };
  },

  async getAnalytics() {
    const res = await api.get('/acc/analytics');
    return { data: unwrapItem(res) };
  },
};

export default accService;
