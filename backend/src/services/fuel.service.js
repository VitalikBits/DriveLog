import { calculateFuelConsumption } from '../utils/fuel-consumption.js';
import { prisma } from '../config/prisma.js';
import { isMileageChronologicallyValid, isRecordDateChronologicallyValid } from '../utils/mileage-chronology.js';

export class FuelLogError extends Error {
  constructor(code) { super(code); this.code = code; }
}

export function serializeFuelLog(log) {
  return {
    id: log.id,
    vehicle_id: log.vehicleId,
    date: log.date.toISOString().slice(0, 10),
    mileage: log.mileage,
    liters: Number(log.liters),
    price_per_liter: log.pricePerLiter == null ? null : Number(log.pricePerLiter),
    cost: Number(log.cost),
    is_full_tank: log.isFullTank,
    fuel_type: log.fuelType,
    station: log.station,
    consumption_l_per_100km: log.consumption_l_per_100km ?? null,
    created_at: log.createdAt.toISOString(),
  };
}

export async function listFuelLogs(userId, vehicleId) {
  const vehicle = await prisma.vehicle.findFirst({ where: { id: vehicleId, userId }, select: { id: true } });
  if (!vehicle) throw new FuelLogError('NOT_FOUND');
  const logs = await prisma.fuelLog.findMany({
    where: { vehicleId },
    orderBy: [{ date: 'asc' }, { mileage: 'asc' }, { createdAt: 'asc' }, { id: 'asc' }],
  });
  return calculateFuelConsumption(logs);
}

export async function createFuelLog(userId, vehicleId, data) {
  if (!Number.isInteger(data.mileage) || data.mileage < 0 || data.mileage > 2000000) {
    throw new FuelLogError('MILEAGE_OUT_OF_RANGE');
  }
  return prisma.$transaction(async tx => {
    // Atomic conditional update: checks ownership and odometer monotonicity.
    // Equal mileage is valid. A lower mileage never changes the vehicle.
    const updated = await tx.vehicle.updateMany({
      where: { id: vehicleId, userId, currentMileage: { lte: data.mileage } },
      data: { currentMileage: data.mileage },
    });
    if (updated.count !== 1) {
      const vehicle = await tx.vehicle.findFirst({ where: { id: vehicleId, userId }, select: { currentMileage: true } });
      if (!vehicle) throw new FuelLogError('NOT_FOUND');
      throw new FuelLogError('INVALID_MILEAGE');
    }
    const date = new Date(`${data.date}T00:00:00.000Z`);
    if (!await isRecordDateChronologicallyValid(tx, vehicleId, date, 'fuel')) {
      throw new FuelLogError('INCONSISTENT_DATE');
    }
    if (!await isMileageChronologicallyValid(tx, vehicleId, date, data.mileage)) {
      throw new FuelLogError('INCONSISTENT_MILEAGE');
    }
    return tx.fuelLog.create({
      data: {
        vehicleId,
        date,
        mileage: data.mileage,
        liters: data.liters,
        pricePerLiter: data.price_per_liter ?? null,
        cost: data.cost,
        isFullTank: data.is_full_tank,
        fuelType: data.fuel_type ?? null,
        station: data.station ?? null,
      },
    });
  });
}
