import { Prisma } from '@prisma/client';

const zero = () => new Prisma.Decimal(0);
const asDecimal = value => value == null ? zero() : new Prisma.Decimal(value);

/** Money is added as Decimal and converted to JSON numbers only at the API boundary. */
export function buildCostAnalytics({ fuelCost, laborCost, partsCost, currentMileage, distanceKm }) {
  const fuel = asDecimal(fuelCost);
  const labor = asDecimal(laborCost);
  const parts = asDecimal(partsCost);
  const total = fuel.plus(labor).plus(parts);
  const validDistance = Number.isInteger(distanceKm) && distanceKm > 0;

  return {
    total_cost: total.toNumber(),
    fuel_cost: fuel.toNumber(),
    service_cost: labor.toNumber(),
    parts_cost: parts.toNumber(),
    current_mileage: currentMileage,
    cost_per_km: validDistance
      ? total.div(distanceKm).toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP).toNumber()
      : null,
  };
}

/**
 * With a start date, calculate mileage ONLY between the first and last
 * fuel/service readings within the requested period (inclusive).
 * Readings must be sorted by date, then mileage. No earlier records are used.
 * Without a start date, the vehicle's initial mileage is the baseline.
 * With fewer than two readings when `from` is given, distance is zero.
 */
export function periodDistanceKm({ from, initialMileage, readings }) {
  if (!readings.length) return 0;
  const startMileage = from ? readings[0].mileage : initialMileage;
  const endMileage = readings[readings.length - 1].mileage;
  return Math.max(0, endMileage - startMileage);
}
