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

describe('OrderController.reportIncident - Field Route Incident Reporting', () => {
  test('should return 400 when incident text is missing or empty', async () => {
    const req = {
      params: { id: 1 },
      body: { incident: '   ' },
      user: { id: 2, username: 'courier1', role: 'courier' }
    };
    const res = createMockRes();

    await OrderController.reportIncident(req, res, () => {});

    assert.equal(res.statusCode, 400);
    assert.match(res.body.message, /Laporan kendala rute \/ insiden wajib diisi/i);
  });

  test('should return 404 when order is not found', async () => {
    const originalFindByPk = Order.findByPk;
    Order.findByPk = async () => null;

    try {
      const req = {
        params: { id: 9999 },
        body: { incident: 'Banjir merendam jalan rel kereta' },
        user: { id: 2, username: 'courier1', role: 'courier' }
      };
      const res = createMockRes();

      await OrderController.reportIncident(req, res, () => {});

      assert.equal(res.statusCode, 404);
      assert.match(res.body.message, /not found/i);
    } finally {
      Order.findByPk = originalFindByPk;
    }
  });

  test('should append incident with courier signature to issue_notes and return 200', async () => {
    let updatedPayload = null;
    const fakeOrder = {
      id: 10,
      issue_notes: '[Instruksi Stasiun]: Harap hati-hati melewati jembatan',
      update: async (data) => {
        updatedPayload = data;
        fakeOrder.issue_notes = data.issue_notes;
      }
    };

    const originalFindByPk = Order.findByPk;
    Order.findByPk = async (id, opts) => {
      return fakeOrder;
    };

    try {
      const req = {
        params: { id: 10 },
        body: { incident: 'Roda pedati patah akibat lubang jalan' },
        user: { id: 5, username: 'suryo_kurir', role: 'courier' }
      };
      const res = createMockRes();

      await OrderController.reportIncident(req, res, () => {});

      assert.equal(res.statusCode, 200);
      assert.ok(updatedPayload.issue_notes.includes('Kendala Rute - suryo_kurir'));
      assert.ok(updatedPayload.issue_notes.includes('Roda pedati patah akibat lubang jalan'));
      assert.ok(updatedPayload.issue_notes.includes('[Instruksi Stasiun]'));
    } finally {
      Order.findByPk = originalFindByPk;
    }
  });
});
