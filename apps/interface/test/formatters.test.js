import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { getEligibleVehicles } from '../src/helpers/formatters.js';

describe('getEligibleVehicles', () => {
  const sampleVehicles = [
    { id: 1, name: 'Bicycle Messenger', capacity_kg: 15, is_available: true },
    { id: 2, name: 'Horse-Drawn Cart', capacity_kg: 300, is_available: true },
    { id: 3, name: 'Steam Wagon (In Repair)', capacity_kg: 2000, is_available: false },
    { id: 4, name: 'Steam Locomotive', capacity_kg: 50000, is_available: true }
  ];

  test('should return only available vehicles with capacity >= order weight', () => {
    // For order weight 150 kg:
    // Bicycle (15kg) -> insufficient capacity
    // Horse Cart (300kg) -> eligible
    // Steam Wagon (2000kg) -> unavailable (is_available: false)
    // Steam Locomotive (50000kg) -> eligible
    const eligible = getEligibleVehicles(sampleVehicles, 150);
    assert.strictEqual(eligible.length, 2);
    assert.deepStrictEqual(eligible.map(v => v.id), [2, 4]);
  });

  test('should exclude unavailable vehicles even if capacity is huge', () => {
    const eligible = getEligibleVehicles(sampleVehicles, 1000);
    assert.strictEqual(eligible.length, 1);
    assert.strictEqual(eligible[0].id, 4); // Steam Locomotive
  });

  test('should include vehicle with exact matching capacity (boundary test)', () => {
    const eligible = getEligibleVehicles(sampleVehicles, 15);
    assert.strictEqual(eligible.some(v => v.id === 1), true);
  });

  test('should return empty array if no vehicle has sufficient capacity', () => {
    const eligible = getEligibleVehicles(sampleVehicles, 60000);
    assert.strictEqual(eligible.length, 0);
  });

  test('should gracefully handle non-array or invalid inputs', () => {
    assert.deepStrictEqual(getEligibleVehicles(null, 100), []);
    assert.deepStrictEqual(getEligibleVehicles(undefined, 100), []);
    assert.deepStrictEqual(getEligibleVehicles([], 100), []);
  });
});
