import { prisma } from '../config/prisma.js';
import { buildCostAnalytics, periodDistanceKm } from '../utils/analytics.js';

const dateValue = value => new Date(`${value}T00:00:00.000Z`);

export async function getVehicleAnalytics(userId, vehicleId, { from, to }) {
  const vehicle = await prisma.vehicle.findFirst({
    where: { id: vehicleId, userId },
    select: { id: true, initialMileage: true, currentMileage: true },
  });
  if (!vehicle) return null;

  const dateFilter = {
    ...(from ? { gte: dateValue(from) } : {}),
    ...(to ? { lte: dateValue(to) } : {}),
  };
  const fuelWhere = { vehicleId, ...(from || to ? { date: dateFilter } : {}) };
  const serviceWhere = { vehicleId, ...(from || to ? { date: dateFilter } : {}) };

  // PostgreSQL computes SUM on its DECIMAL columns; no floating-point summation.
  const [fuelTotals, serviceTotals] = await Promise.all([
    prisma.fuelLog.aggregate({ where: fuelWhere, _sum: { cost: true } }),
    prisma.serviceLog.aggregate({ where: serviceWhere, _sum: { laborCost: true, partsCost: true } }),
  ]);

  let distanceKm;
  if (!from && !to) {
    distanceKm = Math.max(0, vehicle.currentMileage - vehicle.initialMileage);
  } else {
    const [fuelReadings, serviceReadings] = await Promise.all([
      prisma.fuelLog.findMany({ where: fuelWhere, select: { date: true, mileage: true } }),
      prisma.serviceLog.findMany({ where: serviceWhere, select: { date: true, mileage: true } }),
    ]);
    const readings = [...fuelReadings, ...serviceReadings]
      .sort((a, b) => a.date - b.date || a.mileage - b.mileage);
    distanceKm = periodDistanceKm({ from, initialMileage: vehicle.initialMileage, readings });
  }

  return buildCostAnalytics({
    fuelCost: fuelTotals._sum.cost,
    laborCost: serviceTotals._sum.laborCost,
    partsCost: serviceTotals._sum.partsCost,
    currentMileage: vehicle.currentMileage,
    distanceKm,
  });
}
