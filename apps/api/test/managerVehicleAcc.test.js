const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const AccController = require('../controllers/AccController');
const { Order, Vehicle } = require('../models');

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

describe('AccController.isPositiveInteger', () => {
  test('should accept positive numbers and positive integer numeric strings', () => {
    assert.strictEqual(AccController.isPositiveInteger(1), true);
    assert.strictEqual(AccController.isPositiveInteger(100), true);
    assert.strictEqual(AccController.isPositiveInteger('1'), true);
    assert.strictEqual(AccController.isPositiveInteger('75000'), true);
    assert.strictEqual(AccController.isPositiveInteger(' 42 '), true);
  });

  test('should reject zero, negative values, decimals, and non-numeric inputs', () => {
    assert.strictEqual(AccController.isPositiveInteger(0), false);
    assert.strictEqual(AccController.isPositiveInteger('0'), false);
    assert.strictEqual(AccController.isPositiveInteger(-1), false);
    assert.strictEqual(AccController.isPositiveInteger('-50'), false);
    assert.strictEqual(AccController.isPositiveInteger(1.5), false);
    assert.strictEqual(AccController.isPositiveInteger('1.5'), false);
    assert.strictEqual(AccController.isPositiveInteger('abc'), false);
    assert.strictEqual(AccController.isPositiveInteger(''), false);
    assert.strictEqual(AccController.isPositiveInteger(null), false);
    assert.strictEqual(AccController.isPositiveInteger(undefined), false);
    assert.strictEqual(AccController.isPositiveInteger(true), false);
    assert.strictEqual(AccController.isPositiveInteger(false), false);
    assert.strictEqual(AccController.isPositiveInteger({}), false);
    assert.strictEqual(AccController.isPositiveInteger([]), false);
  });
});

describe('AccController.managerVehicleAcc - Unit Validations & Rejections', () => {
  const originalOrderFindByPk = Order.findByPk;
  const originalVehicleFindByPk = Vehicle.findByPk;

  const mockReqUser = { id: 5, username: 'manager1', role: 'manager' };

  test('should return 400 when vehicleId or price is missing', async () => {
    const req = {
      params: { orderId: 1 },
      body: { vehicleId: 1 }, // missing price
      user: mockReqUser
    };
    const res = createMockRes();
    let nextCalled = false;

    await AccController.managerVehicleAcc(req, res, () => { nextCalled = true; });

    assert.strictEqual(res.statusCode, 400);
    assert.strictEqual(res.body.message, 'vehicleId and price are required');
    assert.strictEqual(nextCalled, false);
  });

  test('should return 400 when vehicleId is not a positive integer (e.g. 0, -1, 2.5, "abc")', async () => {
    const invalidVehicleIds = [0, -1, 2.5, '0', '-5', 'invalid', null];

    for (const vId of invalidVehicleIds) {
      const req = {
        params: { orderId: 1 },
        body: { vehicleId: vId, price: 50000 },
        user: mockReqUser
      };
      const res = createMockRes();

      await AccController.managerVehicleAcc(req, res, (err) => { throw err; });

      assert.strictEqual(res.statusCode, 400, `Expected 400 for vehicleId: ${vId}`);
      assert.strictEqual(res.body.message, vId === null ? 'vehicleId and price are required' : 'vehicleId must be a positive integer');
    }
  });

  test('should return 400 when price is not a positive integer (e.g. 0, -100, 50.75, "free")', async () => {
    const invalidPrices = [0, -100, 50.75, '0', '-5000', 'free', ''];

    for (const p of invalidPrices) {
      const req = {
        params: { orderId: 1 },
        body: { vehicleId: 1, price: p },
        user: mockReqUser
      };
      const res = createMockRes();

      await AccController.managerVehicleAcc(req, res, (err) => { throw err; });

      assert.strictEqual(res.statusCode, 400, `Expected 400 for price: ${p}`);
      assert.strictEqual(res.body.message, p === '' ? 'vehicleId and price are required' : 'price must be a positive integer');
    }
  });

  test('should return 404 when order is not found', async () => {
    Order.findByPk = async () => null;

    const req = {
      params: { orderId: 999 },
      body: { vehicleId: 1, price: 50000 },
      user: mockReqUser
    };
    const res = createMockRes();

    await AccController.managerVehicleAcc(req, res, (err) => { throw err; });

    assert.strictEqual(res.statusCode, 404);
    assert.strictEqual(res.body.message, 'Order not found');

    Order.findByPk = originalOrderFindByPk;
  });

  test('should return 400 when order status is not Payment_Verified', async () => {
    Order.findByPk = async () => ({
      id: 1,
      status: 'Pending',
      weight_kg: 50
    });

    const req = {
      params: { orderId: 1 },
      body: { vehicleId: 1, price: 50000 },
      user: mockReqUser
    };
    const res = createMockRes();

    await AccController.managerVehicleAcc(req, res, (err) => { throw err; });

    assert.strictEqual(res.statusCode, 400);
    assert.strictEqual(res.body.message, "Cannot assign vehicle. Order status must be 'Payment_Verified', currently 'Pending'");

    Order.findByPk = originalOrderFindByPk;
  });

  test('should return 404 when vehicle is not found', async () => {
    Order.findByPk = async () => ({
      id: 1,
      status: 'Payment_Verified',
      weight_kg: 50
    });
    Vehicle.findByPk = async () => null;

    const req = {
      params: { orderId: 1 },
      body: { vehicleId: 999, price: 50000 },
      user: mockReqUser
    };
    const res = createMockRes();

    await AccController.managerVehicleAcc(req, res, (err) => { throw err; });

    assert.strictEqual(res.statusCode, 404);
    assert.strictEqual(res.body.message, 'Vehicle not found');

    Order.findByPk = originalOrderFindByPk;
    Vehicle.findByPk = originalVehicleFindByPk;
  });

  test('should return 400 when vehicle is not available (is_available: false)', async () => {
    Order.findByPk = async () => ({
      id: 1,
      status: 'Payment_Verified',
      weight_kg: 50
    });
    Vehicle.findByPk = async () => ({
      id: 2,
      name: 'Steam Wagon',
      capacity_kg: 2000,
      is_available: false
    });

    const req = {
      params: { orderId: 1 },
      body: { vehicleId: 2, price: 50000 },
      user: mockReqUser
    };
    const res = createMockRes();

    await AccController.managerVehicleAcc(req, res, (err) => { throw err; });

    assert.strictEqual(res.statusCode, 400);
    assert.strictEqual(res.body.message, 'Selected vehicle is not available');

    Order.findByPk = originalOrderFindByPk;
    Vehicle.findByPk = originalVehicleFindByPk;
  });

  test('should return 400 when vehicle capacity is less than order weight (capacity_kg < weight_kg)', async () => {
    Order.findByPk = async () => ({
      id: 1,
      status: 'Payment_Verified',
      weight_kg: 100
    });
    Vehicle.findByPk = async () => ({
      id: 1,
      name: 'Bicycle Messenger',
      capacity_kg: 15,
      is_available: true
    });

    const req = {
      params: { orderId: 1 },
      body: { vehicleId: 1, price: 50000 },
      user: mockReqUser
    };
    const res = createMockRes();

    await AccController.managerVehicleAcc(req, res, (err) => { throw err; });

    assert.strictEqual(res.statusCode, 400);
    assert.strictEqual(res.body.message, 'Vehicle capacity (15 kg) is insufficient for order weight (100 kg)');

    Order.findByPk = originalOrderFindByPk;
    Vehicle.findByPk = originalVehicleFindByPk;
  });

  test('should succeed (200) when vehicle is available, capacity is sufficient, and price is a positive integer', async () => {
    let orderUpdatedData = null;
    let vehicleAvailabilityChanged = false;

    const mockVehicle = {
      id: 2,
      name: 'Horse-Drawn Cart',
      capacity_kg: 300,
      is_available: true,
      update: async (data) => {
        if ('is_available' in data) vehicleAvailabilityChanged = true;
      }
    };

    const mockOrder = {
      id: 1,
      status: 'Payment_Verified',
      weight_kg: 150,
      update: async (data) => {
        orderUpdatedData = data;
        mockOrder.status = data.status;
        mockOrder.price = data.price;
        mockOrder.vehicleId = data.vehicleId;
        mockOrder.managerId = data.managerId;
      }
    };

    Order.findByPk = async (id, options) => {
      if (options && options.include) {
        return {
          ...mockOrder,
          vehicle: mockVehicle
        };
      }
      return mockOrder;
    };
    Vehicle.findByPk = async () => mockVehicle;

    const req = {
      params: { orderId: 1 },
      body: { vehicleId: 2, price: 75000 },
      user: mockReqUser
    };
    const res = createMockRes();

    await AccController.managerVehicleAcc(req, res, (err) => { throw err; });

    assert.strictEqual(res.statusCode, 200);
    assert.strictEqual(res.body.message, 'Vehicle assigned and ACC approved by Manager. Status is now Vehicle_Assigned');
    assert.strictEqual(orderUpdatedData.status, 'Vehicle_Assigned');
    assert.strictEqual(orderUpdatedData.price, 75000);
    assert.strictEqual(orderUpdatedData.vehicleId, 2);
    assert.strictEqual(orderUpdatedData.managerId, 5);

    // Verify is_available lifecycle constraint is preserved (not altered)
    assert.strictEqual(vehicleAvailabilityChanged, false);
    assert.strictEqual(mockVehicle.is_available, true);

    Order.findByPk = originalOrderFindByPk;
    Vehicle.findByPk = originalVehicleFindByPk;
  });
});
