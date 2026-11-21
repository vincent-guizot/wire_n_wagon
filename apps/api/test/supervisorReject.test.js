const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const AccController = require('../controllers/AccController');
const { Order } = require('../models');

function createMockRes() {
  return {
    statusCode: null,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(data) {
      this.body = data;
      return this;
    }
  };
}

describe('AccController.supervisorRejectAcc - Supervisor Verification Rejection', () => {
  const originalOrderFindByPk = Order.findByPk;
  const mockSupervisorUser = { id: 4, username: 'supervisor1', role: 'supervisor' };

  test('should return 400 when reason is missing or empty', async () => {
    const req = {
      params: { orderId: 1 },
      body: { reason: '   ' },
      user: mockSupervisorUser
    };
    const res = createMockRes();

    await AccController.supervisorRejectAcc(req, res, (err) => { throw err; });

    assert.strictEqual(res.statusCode, 400);
    assert.match(res.body.message, /alasan penolakan.*wajib diisi/i);
  });

  test('should return 404 when order is not found', async () => {
    Order.findByPk = async () => null;

    const req = {
      params: { orderId: 999 },
      body: { reason: 'Foto buram' },
      user: mockSupervisorUser
    };
    const res = createMockRes();

    await AccController.supervisorRejectAcc(req, res, (err) => { throw err; });

    assert.strictEqual(res.statusCode, 404);
    assert.strictEqual(res.body.message, 'Order not found');

    Order.findByPk = originalOrderFindByPk;
  });

  test('should return 400 when order status is not Waiting_Verification', async () => {
    Order.findByPk = async () => ({
      id: 1,
      status: 'On_Delivery'
    });

    const req = {
      params: { orderId: 1 },
      body: { reason: 'Segel rusak' },
      user: mockSupervisorUser
    };
    const res = createMockRes();

    await AccController.supervisorRejectAcc(req, res, (err) => { throw err; });

    assert.strictEqual(res.statusCode, 400);
    assert.match(res.body.message, /Waiting_Verification/);

    Order.findByPk = originalOrderFindByPk;
  });

  test('should revert status to On_Delivery, reset proof flags, and update issue notes on valid rejection', async () => {
    let updatedPayload = null;

    const mockOrder = {
      id: 1,
      status: 'Waiting_Verification',
      is_courier_acc: true,
      is_client_acc: true,
      issue_notes: null,
      update: async (data) => {
        updatedPayload = data;
        Object.assign(mockOrder, data);
      }
    };

    Order.findByPk = async () => mockOrder;

    const req = {
      params: { orderId: 1 },
      body: { reason: 'Foto bukti serah-terima kurir buram, tolong unggah ulang.', target: 'courier' },
      user: mockSupervisorUser
    };
    const res = createMockRes();

    await AccController.supervisorRejectAcc(req, res, (err) => { throw err; });

    assert.strictEqual(res.statusCode, 200);
    assert.strictEqual(updatedPayload.status, 'On_Delivery');
    assert.strictEqual(updatedPayload.is_supervisor_acc, false);
    assert.strictEqual(updatedPayload.is_courier_acc, false); // target was courier
    assert.strictEqual(updatedPayload.is_client_acc, true); // client was preserved
    assert.match(updatedPayload.issue_notes, /Revisi Lapangan.*Foto bukti serah-terima kurir buram/);

    Order.findByPk = originalOrderFindByPk;
  });
});
