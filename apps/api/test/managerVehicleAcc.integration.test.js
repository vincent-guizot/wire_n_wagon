process.env.NODE_ENV = 'test';
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const AccController = require('../controllers/AccController');
const { Order, Vehicle, User, sequelize } = require('../models');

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

describe('AccController.managerVehicleAcc - Database Integration Tests', () => {
  let managerUser;
  let clientUser;
  let testOrder;
  let bicycleVehicle;
  let horseCartVehicle;
  let unavailableVehicle;

  before(async () => {
    process.env.NODE_ENV = 'test';
    await sequelize.authenticate();

    managerUser = await User.findOne({ where: { role: 'manager' } });
    clientUser = await User.findOne({ where: { role: 'client' } });

    bicycleVehicle = await Vehicle.findOne({ where: { capacity_kg: 15 } });
    horseCartVehicle = await Vehicle.findOne({ where: { capacity_kg: 300 } });

    // Create a temporary unavailable vehicle for testing
    unavailableVehicle = await Vehicle.create({
      name: 'Broken Steam Wagon',
      type: 'In-City',
      capacity_kg: 1000,
      cost_per_km: 50,
      is_available: false
    });

    // Create a fresh test order with status Payment_Verified and weight 100kg
    testOrder = await Order.create({
      origin: 'Stasiun Kota Batavia',
      destination: 'Gudang Pelabuhan Sunda Kelapa',
      route_type: 'in_city',
      item_name: 'Biji Kopi Toraja',
      weight_kg: 100,
      price: 0,
      is_paid: true,
      status: 'Payment_Verified',
      clientId: clientUser.id
    });
  });

  after(async () => {
    if (testOrder) {
      await testOrder.destroy().catch(() => {});
    }
    if (unavailableVehicle) {
      await unavailableVehicle.destroy().catch(() => {});
    }
    await sequelize.close();
  });

  test('should reject vehicle with insufficient capacity against real DB', async () => {
    const req = {
      params: { orderId: testOrder.id },
      body: { vehicleId: bicycleVehicle.id, price: 50000 },
      user: managerUser
    };
    const res = createMockRes();

    await AccController.managerVehicleAcc(req, res, (err) => { throw err; });

    assert.strictEqual(res.statusCode, 400);
    assert.strictEqual(
      res.body.message,
      `Vehicle capacity (${bicycleVehicle.capacity_kg} kg) is insufficient for order weight (${testOrder.weight_kg} kg)`
    );
  });

  test('should reject unavailable vehicle against real DB', async () => {
    const req = {
      params: { orderId: testOrder.id },
      body: { vehicleId: unavailableVehicle.id, price: 50000 },
      user: managerUser
    };
    const res = createMockRes();

    await AccController.managerVehicleAcc(req, res, (err) => { throw err; });

    assert.strictEqual(res.statusCode, 400);
    assert.strictEqual(res.body.message, 'Selected vehicle is not available');
  });

  test('should reject non-positive integer tariff against real DB', async () => {
    const req = {
      params: { orderId: testOrder.id },
      body: { vehicleId: horseCartVehicle.id, price: -25000 },
      user: managerUser
    };
    const res = createMockRes();

    await AccController.managerVehicleAcc(req, res, (err) => { throw err; });

    assert.strictEqual(res.statusCode, 400);
    assert.strictEqual(res.body.message, 'price must be a positive integer');
  });

  test('should successfully assign eligible vehicle, save price, and maintain vehicle is_available', async () => {
    const req = {
      params: { orderId: testOrder.id },
      body: { vehicleId: horseCartVehicle.id, price: 45000 },
      user: managerUser
    };
    const res = createMockRes();

    await AccController.managerVehicleAcc(req, res, (err) => { throw err; });

    assert.strictEqual(res.statusCode, 200);
    assert.strictEqual(res.body.message, 'Vehicle assigned and ACC approved by Manager. Status is now Vehicle_Assigned');

    // Reload from database
    const refreshedOrder = await Order.findByPk(testOrder.id);
    assert.strictEqual(refreshedOrder.status, 'Vehicle_Assigned');
    assert.strictEqual(refreshedOrder.price, 45000);
    assert.strictEqual(refreshedOrder.vehicleId, horseCartVehicle.id);
    assert.strictEqual(refreshedOrder.managerId, managerUser.id);

    // Verify vehicle availability lifecycle is NOT altered
    const refreshedVehicle = await Vehicle.findByPk(horseCartVehicle.id);
    assert.strictEqual(refreshedVehicle.is_available, true);
  });
});
