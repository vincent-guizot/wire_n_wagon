const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const OrderController = require('../controllers/OrderController');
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

describe('OrderController.trackOrderByReceipt - Public Tracking', () => {
  const originalOrderFindOne = Order.findOne;

  test('should return 400 when receiptNumber is empty or whitespace', async () => {
    const req = { params: { receiptNumber: '   ' } };
    const res = createMockRes();

    await OrderController.trackOrderByReceipt(req, res, (err) => { throw err; });

    assert.strictEqual(res.statusCode, 400);
    assert.strictEqual(res.body.message, 'Nomor resi wajib diisi');
  });

  test('should return 404 when receiptNumber is not found', async () => {
    Order.findOne = async () => null;

    const req = { params: { receiptNumber: 'WW-1900-9999' } };
    const res = createMockRes();

    await OrderController.trackOrderByReceipt(req, res, (err) => { throw err; });

    assert.strictEqual(res.statusCode, 404);
    assert.match(res.body.message, /tidak ditemukan/i);

    Order.findOne = originalOrderFindOne;
  });

  test('should return 200 with public manifest data when receiptNumber exists', async () => {
    const mockOrder = {
      id: 1,
      receipt_number: 'WW-1900-0001',
      origin: 'Stasiun Kota Batavia',
      destination: 'Gudang Sunda Kelapa',
      route_type: 'in_city',
      item_name: 'Bal Kapas & Sutra',
      weight_kg: 150,
      price: 50000,
      status: 'On_Delivery',
      is_paid: true,
      is_courier_acc: false,
      is_client_acc: false,
      vehicle: {
        id: 2,
        name: 'Horse-Drawn Cart (Gerobak Kuda)',
        type: 'In-City',
        capacity_kg: 300
      }
    };

    Order.findOne = async () => mockOrder;

    const req = { params: { receiptNumber: 'WW-1900-0001' } };
    const res = createMockRes();

    await OrderController.trackOrderByReceipt(req, res, (err) => { throw err; });

    assert.strictEqual(res.statusCode, 200);
    assert.strictEqual(res.body.message, 'Manifest kargo berhasil ditemukan');
    assert.strictEqual(res.body.data.receipt_number, 'WW-1900-0001');
    assert.strictEqual(res.body.data.status, 'On_Delivery');
    assert.strictEqual(res.body.data.vehicle.name, 'Horse-Drawn Cart (Gerobak Kuda)');

    Order.findOne = originalOrderFindOne;
  });
});
