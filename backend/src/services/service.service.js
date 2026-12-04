import { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import { isMileageChronologicallyValid, isRecordDateChronologicallyValid } from '../utils/mileage-chronology.js';

export class ServiceLogError extends Error {
  constructor(code) { super(code); this.code = code; }
}

export function serializeServiceLog(log) {
  return {
    id: log.id,
    vehicle_id: log.vehicleId,
    date: log.date.toISOString().slice(0, 10),
    mileage: log.mileage,
    category: log.category,
    description: log.description,
    service_location: log.serviceLocation,
    parts_cost: Number(log.partsCost),
    labor_cost: Number(log.laborCost),
    total_cost: Number(log.partsCost.plus(log.laborCost)),
    resets_maintenance_interval: log.resetsMaintenanceInterval,
    created_at: log.createdAt.toISOString(),
    updated_at: log.updatedAt.toISOString(),
  };
}

export async function listServiceLogs(userId, vehicleId) {
  const vehicle = await prisma.vehicle.findFirst({
    where: { id: vehicleId, userId }, select: { id: true },
  });
  if (!vehicle) throw new ServiceLogError('NOT_FOUND');
  return prisma.serviceLog.findMany({
    where: { vehicleId },
    orderBy: [{ date: 'asc' }, { mileage: 'asc' }, { createdAt: 'asc' }, { id: 'asc' }],
  });
}

export async function createServiceLog(userId, vehicleId, data) {
  if (!Number.isInteger(data.mileage) || data.mileage < 0 || data.mileage > 2000000) {
    throw new ServiceLogError('MILEAGE_OUT_OF_RANGE');
  }
  return prisma.$transaction(async tx => {
    const updated = await tx.vehicle.updateMany({
      where: { id: vehicleId, userId, currentMileage: { lte: data.mileage } },
      data: { currentMileage: data.mileage },
    });
    if (updated.count !== 1) {
      const vehicle = await tx.vehicle.findFirst({
        where: { id: vehicleId, userId }, select: { currentMileage: true },
      });
      if (!vehicle) throw new ServiceLogError('NOT_FOUND');
      throw new ServiceLogError('INVALID_MILEAGE');
    }
    const date = new Date(`${data.date}T00:00:00.000Z`);
    if (!await isRecordDateChronologicallyValid(tx, vehicleId, date, 'service')) {
      throw new ServiceLogError('INCONSISTENT_DATE');
    }
    if (!await isMileageChronologicallyValid(tx, vehicleId, date, data.mileage)) {
      throw new ServiceLogError('INCONSISTENT_MILEAGE');
    }
    return tx.serviceLog.create({ data: {
      vehicleId,
      date,
      mileage: data.mileage,
      category: data.category,
      description: data.description ?? null,
      serviceLocation: data.service_location ?? null,
      partsCost: new Prisma.Decimal(data.parts_cost.toString()),
      laborCost: new Prisma.Decimal(data.labor_cost.toString()),
      resetsMaintenanceInterval: data.resets_maintenance_interval,
    } });
  });
}

export async function updateServiceLog(userId, vehicleId, logId, data) {
  return prisma.$transaction(async tx => {
    const vehicle = await tx.vehicle.findFirst({
      where: { id: vehicleId, userId }, select: { id: true },
    });
    if (!vehicle) throw new ServiceLogError('NOT_FOUND');
    const mapped = {};
    if (data.category !== undefined) mapped.category = data.category;
    if (data.description !== undefined) mapped.description = data.description;
    if (data.service_location !== undefined) mapped.serviceLocation = data.service_location;
    if (data.parts_cost !== undefined) mapped.partsCost = new Prisma.Decimal(data.parts_cost.toString());
    if (data.labor_cost !== undefined) mapped.laborCost = new Prisma.Decimal(data.labor_cost.toString());
    if (data.resets_maintenance_interval !== undefined) mapped.resetsMaintenanceInterval = data.resets_maintenance_interval;
    const updated = await tx.serviceLog.updateMany({
      where: { id: logId, vehicleId }, data: mapped,
    });
    if (!updated.count) throw new ServiceLogError('LOG_NOT_FOUND');
    return tx.serviceLog.findFirst({ where: { id: logId, vehicleId } });
  });
}
