import { test, expect, describe } from '@jest/globals';
import { buildCostAnalytics, periodDistanceKm } from '../src/utils/analytics.js';
import { analyticsQuerySchema } from '../src/validators/analytics.schema.js';

const d = value => new Date(`${value}T00:00:00.000Z`);

describe('T-4.2 cost analytics', () => {
  test('adds UAH amounts with DECIMAL, separating fuel, labor and parts', () => {
    expect(buildCostAnalytics({ fuelCost: '2100.10', laborCost: '600.20', partsCost: '1499.70', currentMileage: 235000, distanceKm: 1000 }))
      .toEqual({ total_cost: 4200, fuel_cost: 2100.1, service_cost: 600.2, parts_cost: 1499.7, current_mileage: 235000, cost_per_km: 4.2 });
  });

  test('does not suffer JS 0.1 + 0.2 rounding', () => {
    expect(buildCostAnalytics({ fuelCost: '0.10', laborCost: '0.20', partsCost: '0.00', currentMileage: 10, distanceKm: 3 }).total_cost).toBe(0.3);
  });

  test('returns null cost per km when no distance', () => {
    expect(buildCostAnalytics({ fuelCost: '10', laborCost: null, partsCost: null, currentMileage: 100, distanceKm: 0 }).cost_per_km).toBeNull();
  });

  test('returns zero costs for no expenses', () => {
    expect(buildCostAnalytics({ fuelCost: null, laborCost: null, partsCost: null, currentMileage: 100, distanceKm: 50 }))
      .toEqual({ total_cost: 0, fuel_cost: 0, service_cost: 0, parts_cost: 0, current_mileage: 100, cost_per_km: 0 });
  });

  test('October distance uses only first and last October records', () => {
    const readings = [
      { date: d('2026-10-10'), mileage: 10200 },
      { date: d('2026-10-20'), mileage: 10500 },
    ];
    expect(periodDistanceKm({ from: '2026-10-01', initialMileage: 9000, readings })).toBe(300);
  });

  test('one record in the period has no measurable distance', () => {
    const readings = [{ date: d('2026-10-10'), mileage: 10200 }];
    expect(periodDistanceKm({ from: '2026-10-01', initialMileage: 9000, readings })).toBe(0);
  });

  test('no records in the period has no measurable distance', () => {
    expect(periodDistanceKm({ from: '2026-10-01', initialMileage: 9000, readings: [] })).toBe(0);
  });

  test('when from is absent, initial odometer is the baseline', () => {
    const readings = [{ date: d('2026-10-10'), mileage: 10200 }, { date: d('2026-10-20'), mileage: 10500 }];
    expect(periodDistanceKm({ initialMileage: 10000, readings })).toBe(500);
  });

  test('same-day records use odometer order', () => {
    const readings = [{ date: d('2026-10-10'), mileage: 10000 }, { date: d('2026-10-10'), mileage: 10030 }];
    expect(periodDistanceKm({ from: '2026-10-01', initialMileage: 9000, readings })).toBe(30);
  });

  test('rejects invalid calendar dates and reversed range', () => {
    expect(analyticsQuerySchema.safeParse({ from: '2026-02-30' }).success).toBe(false);
    expect(analyticsQuerySchema.safeParse({ from: '2026-11-20', to: '2026-11-01' }).success).toBe(false);
    expect(analyticsQuerySchema.safeParse({ from: '2026-10-01', to: '2026-10-31' }).success).toBe(true);
  });

  test('rejects unknown query parameters', () => {
    expect(analyticsQuerySchema.safeParse({ sort: 'desc' }).success).toBe(false);
  });
});
