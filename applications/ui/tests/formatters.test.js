import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { formatCurrency, formatRouteType, getEligibleVehicles } from '../src/helpers/formatters.js';

describe('formatters (camelCase contract)', () => {
  const sampleVehicles = [
    { id: 'v1', name: 'Bicycle Messenger', capacityKg: 15, isAvailable: true },
    { id: 'v2', name: 'Horse-Drawn Cart', capacityKg: 300, isAvailable: true },
    { id: 'v3', name: 'Steam Wagon (In Repair)', capacityKg: 2000, isAvailable: false },
    { id: 'v4', name: 'Steam Locomotive', capacityKg: 50000, isAvailable: true },
  ];

  test('returns only available vehicles with capacityKg >= order weight', () => {
    const eligible = getEligibleVehicles(sampleVehicles, 150);
    assert.deepStrictEqual(eligible.map((v) => v.id), ['v2', 'v4']);
  });

  test('excludes unavailable vehicles even when capacity is sufficient', () => {
    const eligible = getEligibleVehicles(sampleVehicles, 1000);
    assert.deepStrictEqual(eligible.map((v) => v.id), ['v4']);
  });

  test('includes boundary capacity match and handles invalid inputs', () => {
    assert.equal(getEligibleVehicles(sampleVehicles, 15).some((v) => v.id === 'v1'), true);
    assert.deepStrictEqual(getEligibleVehicles(null, 100), []);
    assert.equal(formatRouteType('inter_city'), 'INTER CITY');
    assert.match(formatCurrency(50000), /^Rp 50/);
  });
});
