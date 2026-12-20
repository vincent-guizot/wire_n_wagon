process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL || 'postgresql://postgres:admin@127.0.0.1:5432/wire_n_wagon_test';
process.env.DIRECT_URL = process.env.DATABASE_URL;
process.env.JWT_SECRET = 'wire-n-wagon-e2e-test-secret-key-32chars';

import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import pg from 'pg';

const require = createRequire(import.meta.url);
const initialSeed = require('../seeders/01-initial-seed.cjs');

async function ensureTestDatabase(connectionString) {
  const parsed = new URL(connectionString);
  const dbName = parsed.pathname.replace(/^\//, '');
  const adminUrl = new URL(connectionString);
  adminUrl.pathname = '/postgres';
  const client = new pg.Client({ connectionString: adminUrl.toString() });
  await client.connect();
  try {
    const res = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [dbName]);
    if (res.rowCount === 0) {
      await client.query(`CREATE DATABASE "${dbName.replace(/"/g, '""')}"`);
    }
  } finally {
    await client.end();
  }
}

await ensureTestDatabase(process.env.DATABASE_URL);

const { sequelize, Sequelize, User, Vehicle } = await import('../src/database/sequelize.js');
const { loadEnv } = await import('../src/common/config/env.js');
const { createApp } = await import('../src/app.js');

const isEnvelope = (b) =>
  ['success', 'message', 'data', 'meta', 'error', 'requestId'].every((k) => k in b);

describe('Wire & Wagon API — Full Contract, 5 Mandatory Seed Users & 6-Role Expedition E2E', () => {
  let server;
  let base;
  const tokens = {};

  const call = async (method, path, { token, body } = {}) => {
    const res = await fetch(`${base}${path}`, {
      method,
      headers: {
        'content-type': 'application/json',
        ...(token ? { authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    return { status: res.status, headers: res.headers, body: await res.json() };
  };

  before(async () => {
    const queryInterface = sequelize.getQueryInterface();
    const m1 = require('../migrations/01-create-users.cjs');
    const m2 = require('../migrations/02-create-vehicles.cjs');
    const m3 = require('../migrations/03-create-orders.cjs');
    await m3.down(queryInterface).catch(() => {});
    await m2.down(queryInterface).catch(() => {});
    await m1.down(queryInterface).catch(() => {});
    await m1.up(queryInterface, Sequelize);
    await m2.up(queryInterface, Sequelize);
    await m3.up(queryInterface, Sequelize);

    // Run seed TWICE to prove idempotency
    await initialSeed.up(queryInterface, Sequelize);
    await initialSeed.up(queryInterface, Sequelize);

    const env = loadEnv(process.env);
    const app = createApp({ env });
    await new Promise((resolve) => {
      server = app.listen(0, resolve);
    });
    base = `http://127.0.0.1:${server.address().port}/api`;
  });

  after(async () => {
    server?.close();
    await sequelize.close();
  });

  test('idempotent seeder created all 5 mandatory default users + 2 domain users with UUID ids and password 123', async () => {
    const count = await User.count();
    assert.equal(count, 7);

    const accounts = [
      ['vincent@owner.com', 'owner'],
      ['admin@mail.com', 'admin'],
      ['tests@mail.com', 'admin'],
      ['dino@mail.com', 'client'],
      ['dina@mail.com', 'courier'],
      ['manager@mail.com', 'manager'],
      ['supervisor@mail.com', 'supervisor'],
    ];

    for (const [email, expectedRole] of accounts) {
      const res = await call('POST', '/auth/login', { body: { email, password: '123' } });
      assert.equal(res.status, 200, `Login failed for ${email}`);
      assert.ok(isEnvelope(res.body));
      assert.equal(res.body.success, true);
      assert.ok(res.body.data.accessToken);
      assert.ok(res.body.data.refreshToken);
      assert.equal(res.body.data.user.role, expectedRole);
      assert.match(res.body.data.user.id, /^[0-9a-f-]{36}$/i);
      assert.ok(res.headers.get('x-request-id'));
      tokens[email] = res.body.data;
    }
  });

  test('auth refresh returns a new accessToken and /auth/me returns profile without password', async () => {
    const refreshed = await call('POST', '/auth/refresh', {
      body: { refreshToken: tokens['vincent@owner.com'].refreshToken },
    });
    assert.equal(refreshed.status, 200);
    assert.ok(refreshed.body.data.accessToken);

    const me = await call('GET', '/auth/me', { token: refreshed.body.data.accessToken });
    assert.equal(me.status, 200);
    assert.equal(me.body.data.email, 'vincent@owner.com');
    assert.equal('password' in me.body.data, false);
  });

  test('observability: health/version/public open; monitoring/activities require owner or admin', async () => {
    for (const p of ['/health', '/version', '/public']) {
      const r = await call('GET', p);
      assert.equal(r.status, 200, p);
      assert.ok(isEnvelope(r.body));
    }
    const health = await call('GET', '/health');
    assert.equal(health.body.data.status, 'UP');
    assert.equal(health.body.data.database, 'CONNECTED');

    for (const p of ['/monitoring', '/activities']) {
      assert.equal((await call('GET', p)).status, 401);
      assert.equal((await call('GET', p, { token: tokens['dino@mail.com'].accessToken })).status, 403);
      assert.equal((await call('GET', p, { token: tokens['admin@mail.com'].accessToken })).status, 200);
      assert.equal((await call('GET', p, { token: tokens['tests@mail.com'].accessToken })).status, 200);
      assert.equal((await call('GET', p, { token: tokens['vincent@owner.com'].accessToken })).status, 200);
    }
  });

  test('unknown route returns 404 NOT_FOUND envelope and validation error returns 400 VALIDATION_ERROR', async () => {
    const missing = await call('GET', '/does-not-exist');
    assert.equal(missing.status, 404);
    assert.ok(isEnvelope(missing.body));
    assert.equal(missing.body.error.code, 'NOT_FOUND');

    const bad = await call('POST', '/orders', {
      token: tokens['dino@mail.com'].accessToken,
      body: { origin: '', destination: '' },
    });
    assert.equal(bad.status, 400);
    assert.equal(bad.body.error.code, 'VALIDATION_ERROR');
    assert.ok(Array.isArray(bad.body.error.details) && bad.body.error.details.length > 0);
  });

  test('vehicles list uses camelCase + pagination (hasNextPage/hasPrevPage), and DELETE returns HTTP 200 with data: null', async () => {
    const list = await call('GET', '/vehicles?page=1&limit=2');
    assert.equal(list.status, 200);
    assert.equal(list.body.data.length, 2);
    assert.equal(list.body.meta.pagination.total, 5);
    assert.equal(list.body.meta.pagination.hasNextPage, true);
    assert.equal(list.body.meta.pagination.hasPrevPage, false);
    assert.equal(typeof list.body.data[0].capacityKg, 'number');
    assert.equal(typeof list.body.data[0].isAvailable, 'boolean');

    const created = await call('POST', '/vehicles', {
      token: tokens['vincent@owner.com'].accessToken,
      body: { name: 'Temp Carriage', type: 'In-City', capacityKg: 100, costPerKm: 12000 },
    });
    assert.equal(created.status, 201);
    const id = created.body.data.id;

    const deleted = await call('DELETE', `/vehicles/${id}`, {
      token: tokens['vincent@owner.com'].accessToken,
    });
    assert.equal(deleted.status, 200);
    assert.equal(deleted.body.success, true);
    assert.equal(deleted.body.data, null);
    assert.equal(deleted.body.message, 'Deleted');
  });

  test('full 6-role expedition lifecycle end-to-end (including capacity validation, incident, rejection & public tracking)', async () => {
    const clientToken = tokens['dino@mail.com'].accessToken;
    const adminToken = tokens['admin@mail.com'].accessToken;
    const managerToken = tokens['manager@mail.com'].accessToken;
    const supervisorToken = tokens['supervisor@mail.com'].accessToken;
    const courierToken = tokens['dina@mail.com'].accessToken;
    const ownerToken = tokens['vincent@owner.com'].accessToken;
    const courierId = tokens['dina@mail.com'].user.id;

    // 1. Client creates order
    const created = await call('POST', '/orders', {
      token: clientToken,
      body: {
        origin: 'Batavia Station',
        destination: 'Sunda Kelapa Port',
        routeType: 'in_city',
        itemName: 'Toraja Coffee Beans',
        weightKg: 120,
      },
    });
    assert.equal(created.status, 201);
    const orderId = created.body.data.id;
    const receipt = created.body.data.receiptNumber;
    assert.equal(created.body.data.status, 'Pending');

    // 2. Admin verifies payment
    const paid = await call('PATCH', `/orders/${orderId}/verify-payment`, {
      token: adminToken,
      body: { paymentMethod: 'Gold Gulden Transfer' },
    });
    assert.equal(paid.status, 200);
    assert.equal(paid.body.data.status, 'Payment_Verified');
    assert.equal(paid.body.data.isPaid, true);

    // 3. Manager rejects under-capacity vehicle, then assigns Horse-Drawn Cart (300 kg)
    const bicycle = await Vehicle.findOne({ where: { capacityKg: 15 } });
    const horseCart = await Vehicle.findOne({ where: { capacityKg: 300 } });

    const tooSmall = await call('PATCH', `/acc/${orderId}/manager-vehicle`, {
      token: managerToken,
      body: { vehicleId: bicycle.id, price: 45000 },
    });
    assert.equal(tooSmall.status, 400);
    assert.match(tooSmall.body.message, /insufficient/i);

    const assignedVeh = await call('PATCH', `/acc/${orderId}/manager-vehicle`, {
      token: managerToken,
      body: { vehicleId: horseCart.id, price: 45000 },
    });
    assert.equal(assignedVeh.status, 200);
    assert.equal(assignedVeh.body.data.status, 'Vehicle_Assigned');
    assert.equal(assignedVeh.body.data.price, 45000);

    // 4. Supervisor assigns courier Dina -> On_Delivery
    const assignedCourier = await call('PATCH', `/acc/${orderId}/supervisor-assign`, {
      token: supervisorToken,
      body: { courierId },
    });
    assert.equal(assignedCourier.status, 200);
    assert.equal(assignedCourier.body.data.status, 'On_Delivery');

    // 5. Courier reports route incident
    const incident = await call('PATCH', `/orders/${orderId}/incident`, {
      token: courierToken,
      body: { incident: 'Wooden bridge under repair near canal' },
    });
    assert.equal(incident.status, 200);
    assert.match(incident.body.data.issueNotes, /Route Incident/);

    // 6. Dual-ACC: Courier + Client submit proof -> Waiting_Verification
    const cAcc = await call('PATCH', `/acc/${orderId}/courier-deliver`, {
      token: courierToken,
      body: { courierProofUrl: 'https://example.com/courier-proof.jpg' },
    });
    assert.equal(cAcc.status, 200);
    assert.equal(cAcc.body.data.status, 'On_Delivery');

    const clAcc = await call('PATCH', `/acc/${orderId}/client-receive`, {
      token: clientToken,
      body: { clientProofUrl: 'https://example.com/client-proof.jpg' },
    });
    assert.equal(clAcc.status, 200);
    assert.equal(clAcc.body.data.status, 'Waiting_Verification');

    // 7. Supervisor rejects courier proof -> reverts to On_Delivery, courier re-submits -> Waiting_Verification
    const rejected = await call('PATCH', `/acc/${orderId}/supervisor-reject`, {
      token: supervisorToken,
      body: { reason: 'Courier seal photo is blurry', target: 'courier' },
    });
    assert.equal(rejected.status, 200);
    assert.equal(rejected.body.data.status, 'On_Delivery');
    assert.equal(rejected.body.data.isCourierAcc, false);
    assert.equal(rejected.body.data.isClientAcc, true);

    const reAcc = await call('PATCH', `/acc/${orderId}/courier-deliver`, {
      token: courierToken,
      body: { courierProofUrl: 'https://example.com/courier-proof-v2.jpg' },
    });
    assert.equal(reAcc.status, 200);
    assert.equal(reAcc.body.data.status, 'Waiting_Verification');

    // 8. Supervisor verifies -> Verified; Manager finalizes -> Completed
    const verified = await call('PATCH', `/acc/${orderId}/supervisor-verify`, { token: supervisorToken });
    assert.equal(verified.status, 200);
    assert.equal(verified.body.data.status, 'Verified');

    const completed = await call('PATCH', `/acc/${orderId}/manager-finalize`, { token: managerToken });
    assert.equal(completed.status, 200);
    assert.equal(completed.body.data.status, 'Completed');

    // 9. Owner analytics & Public waybill tracking (no personal data)
    const analytics = await call('GET', '/acc/analytics', { token: ownerToken });
    assert.equal(analytics.status, 200);
    assert.equal(analytics.body.data.totalRevenue, 45000);
    assert.equal(analytics.body.data.totalCompleted, 1);

    const tracked = await call('GET', `/orders/track/${encodeURIComponent(receipt)}`);
    assert.equal(tracked.status, 200);
    assert.equal(tracked.body.data.receiptNumber, receipt);
    assert.equal(tracked.body.data.status, 'Completed');
    assert.equal('client' in tracked.body.data, false);
  });

  test('GET /api/docs.json exposes complete OpenAPI 3.0 request and response schemas for every endpoint', async () => {
    const res = await call('GET', '/docs.json');
    assert.equal(res.status, 200);
    assert.equal(res.body.openapi, '3.0.3');
    assert.ok(Object.keys(res.body.paths).length >= 25);
    assert.ok(Object.keys(res.body.components.schemas).length >= 20);

    const bodyOptional = new Set([
      'PATCH /orders/{id}/cancel',
      'PATCH /acc/{orderId}/supervisor-verify',
      'PATCH /acc/{orderId}/manager-finalize',
    ]);
    for (const [routePath, methods] of Object.entries(res.body.paths)) {
      for (const [method, op] of Object.entries(methods)) {
        const key = `${method.toUpperCase()} ${routePath}`;
        const successResp = op.responses['200'] || op.responses['201'];
        assert.ok(successResp?.content?.['application/json']?.schema, `Missing response schema on ${key}`);
        if (['post', 'put', 'patch'].includes(method) && !bodyOptional.has(key)) {
          assert.ok(op.requestBody?.content?.['application/json']?.schema, `Missing requestBody schema on ${key}`);
        }
      }
    }
  });
});
