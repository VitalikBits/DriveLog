import { test, expect } from '@jest/globals';
import { calculateMaintenanceStatus } from '../src/utils/maintenance.js';

const status = (initialMileage, currentMileage, lastMaintenanceMileage = null) =>
  calculateMaintenanceStatus({ initialMileage, currentMileage, lastMaintenanceMileage });

test('new vehicle counts down from initial mileage', () => {
  expect(status(10000, 14500)).toEqual({
    current_mileage: 14500,
    last_maintenance_mileage: null,
    interval_km: 10000,
    km_until_next_service: 5500,
    needs_service: false,
  });
});

test('service becomes due at exactly 10000 km', () => {
  expect(status(10000, 20000).needs_service).toBe(true);
  expect(status(10000, 20000).km_until_next_service).toBe(0);
});

test('overdue maintenance has zero kilometers remaining', () => {
  expect(status(10000, 21500).needs_service).toBe(true);
  expect(status(10000, 21500).km_until_next_service).toBe(0);
});

test('a qualifying maintenance reset starts a fresh interval', () => {
  expect(status(10000, 26000, 23000)).toEqual({
    current_mileage: 26000,
    last_maintenance_mileage: 23000,
    interval_km: 10000,
    km_until_next_service: 7000,
    needs_service: false,
  });
});

test('service reset at current odometer restores the full interval', () => {
  expect(status(10000, 23000, 23000).km_until_next_service).toBe(10000);
});

test('mileage zero is a valid baseline', () => {
  expect(status(0, 0).km_until_next_service).toBe(10000);
});
