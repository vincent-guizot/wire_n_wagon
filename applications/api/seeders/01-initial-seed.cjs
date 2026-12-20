'use strict';

const bcrypt = require('bcryptjs');

const DEFAULT_USERS = [
  // 5 Mandatory Contract Kit Users (password: 123)
  { id: '11111111-1111-4111-8111-111111111101', username: 'vincent', email: 'vincent@owner.com', role: 'owner' },
  { id: '11111111-1111-4111-8111-111111111102', username: 'admin', email: 'admin@mail.com', role: 'admin' },
  { id: '11111111-1111-4111-8111-111111111103', username: 'tests', email: 'tests@mail.com', role: 'admin' },
  { id: '11111111-1111-4111-8111-111111111104', username: 'dino', email: 'dino@mail.com', role: 'client' },
  { id: '11111111-1111-4111-8111-111111111105', username: 'dina', email: 'dina@mail.com', role: 'courier' },
  // Domain-specific workflow accounts for Wire & Wagon (password: 123)
  { id: '11111111-1111-4111-8111-111111111106', username: 'manager', email: 'manager@mail.com', role: 'manager' },
  { id: '11111111-1111-4111-8111-111111111107', username: 'supervisor', email: 'supervisor@mail.com', role: 'supervisor' },
];

const DEFAULT_VEHICLES = [
  { id: '22222222-2222-4222-8222-222222222201', name: 'Bicycle Messenger (Sepeda Onthel)', type: 'In-City', capacity_kg: 15, cost_per_km: 5000, is_available: true },
  { id: '22222222-2222-4222-8222-222222222202', name: 'Horse-Drawn Cart (Gerobak Kuda)', type: 'In-City', capacity_kg: 300, cost_per_km: 20000, is_available: true },
  { id: '22222222-2222-4222-8222-222222222203', name: 'Steam Wagon (Truk Uap)', type: 'In-City / Short Inter-City', capacity_kg: 2000, cost_per_km: 50000, is_available: true },
  { id: '22222222-2222-4222-8222-222222222204', name: 'Steam Locomotive (Lokomotif Uap)', type: 'Inter-City', capacity_kg: 50000, cost_per_km: 150000, is_available: true },
  { id: '22222222-2222-4222-8222-222222222205', name: 'Steamboat (Kapal Uap Sungai)', type: 'River / Inter-City', capacity_kg: 20000, cost_per_km: 100000, is_available: true },
];

module.exports = {
  DEFAULT_USERS,
  DEFAULT_VEHICLES,

  async up(queryInterface) {
    const passwordHash = bcrypt.hashSync('123', 10);
    const now = new Date();

    const [existingUsers] = await queryInterface.sequelize.query('SELECT email FROM users');
    const existingEmails = new Set(existingUsers.map((u) => String(u.email).toLowerCase()));
    const missingUsers = DEFAULT_USERS
      .filter((u) => !existingEmails.has(u.email.toLowerCase()))
      .map((u) => ({ ...u, password: passwordHash, created_at: now, updated_at: now }));

    if (missingUsers.length > 0) {
      await queryInterface.bulkInsert('users', missingUsers, {});
    }

    const [existingVehicles] = await queryInterface.sequelize.query('SELECT name FROM vehicles');
    const existingNames = new Set(existingVehicles.map((v) => v.name));
    const missingVehicles = DEFAULT_VEHICLES
      .filter((v) => !existingNames.has(v.name))
      .map((v) => ({ ...v, created_at: now, updated_at: now }));

    if (missingVehicles.length > 0) {
      await queryInterface.bulkInsert('vehicles', missingVehicles, {});
    }
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('vehicles', {
      name: DEFAULT_VEHICLES.map((v) => v.name),
    }, {});
    await queryInterface.bulkDelete('users', {
      email: DEFAULT_USERS.map((u) => u.email),
    }, {});
  },
};
