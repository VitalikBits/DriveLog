import { prisma } from '../config/prisma.js';
import { getVehicleAnalytics } from './analytics.service.js';
import { normalizeReportData } from '../utils/report.js';

const dateValue = date => new Date(`${date}T00:00:00.000Z`);

export async function getReportData(userId, vehicleId, period) {
  // Ownership is checked before obtaining related records.
  const vehicle = await prisma.vehicle.findFirst({
    where: { id: vehicleId, userId },
    select: { id: true, brand: true, model: true, year: true,
      fuelType: true, initialMileage: true, currentMileage: true },
  });
  if (!vehicle) return null;

  const date = {
    ...(period.from ? { gte: dateValue(period.from) } : {}),
    ...(period.to ? { lte: dateValue(period.to) } : {}),
  };
  const where = { vehicleId, ...(period.from || period.to ? { date } : {}) };
  const [fuelLogs, serviceLogs, analytics, lastService, lastReset] = await Promise.all([
    prisma.fuelLog.findMany({ where, orderBy: [{ date: 'asc' }, { mileage: 'asc' }, { id: 'asc' }] }),
    prisma.serviceLog.findMany({ where, orderBy: [{ date: 'asc' }, { mileage: 'asc' }, { id: 'asc' }] }),
    getVehicleAnalytics(userId, vehicleId, period),
    // Last service & maintenance status ALWAYS reflect the current state,
    // even when the financial data is filtered to a past month.
    prisma.serviceLog.findFirst({ where: { vehicleId },
      orderBy: [{ mileage: 'desc' }, { date: 'desc' }, { id: 'desc' }], select: { date: true, mileage: true } }),
    prisma.serviceLog.findFirst({ where: { vehicleId, resetsMaintenanceInterval: true },
      orderBy: [{ mileage: 'desc' }, { date: 'desc' }, { createdAt: 'desc' }, { id: 'desc' }], select: { mileage: true } }),
  ]);
  if (!analytics) return null;
  return normalizeReportData({ vehicle, fuelLogs, serviceLogs, analytics, period,
    lastService, lastResetMileage: lastReset?.mileage ?? null });
}
