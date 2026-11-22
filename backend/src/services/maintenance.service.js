import { prisma } from '../config/prisma.js';
import { calculateMaintenanceStatus } from '../utils/maintenance.js';

export async function getMaintenanceStatus(userId, vehicleId) {
  // Ownership check and vehicle data in the same query: other users' IDs stay hidden.
  const vehicle = await prisma.vehicle.findFirst({
    where: { id: vehicleId, userId },
    select: { id: true, initialMileage: true, currentMileage: true },
  });
  if (!vehicle) return null;

  // Only service records explicitly resetting the interval count.
  // Mileage (odometer), not creation time, defines the most recent reset.
  const lastReset = await prisma.serviceLog.findFirst({
    where: { vehicleId: vehicle.id, resetsMaintenanceInterval: true },
    orderBy: [
      { mileage: 'desc' },
      { date: 'desc' },
      { createdAt: 'desc' },
      { id: 'desc' },
    ],
    select: { mileage: true },
  });

  return calculateMaintenanceStatus({
    initialMileage: vehicle.initialMileage,
    currentMileage: vehicle.currentMileage,
    lastMaintenanceMileage: lastReset?.mileage ?? null,
  });
}
