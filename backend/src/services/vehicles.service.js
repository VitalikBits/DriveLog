import { prisma } from '../config/prisma.js';

export function serializeVehicle(v) {
  return {
    id: v.id, user_id: v.userId, brand: v.brand, model: v.model,
    year: v.year, fuel_type: v.fuelType,
    engine_volume: v.engineVolume === null ? null : Number(v.engineVolume),
    initial_mileage: v.initialMileage, current_mileage: v.currentMileage,
    photo_url: v.photoUrl, created_at: v.createdAt.toISOString(),
    updated_at: v.updatedAt.toISOString(),
  };
}

function toDatabase(data) {
  const mapped = {};
  const mapping = { brand: 'brand', model: 'model', year: 'year',
    fuel_type: 'fuelType', engine_volume: 'engineVolume', photo_url: 'photoUrl' };
  for (const [input, column] of Object.entries(mapping)) {
    if (data[input] !== undefined) mapped[column] = data[input];
  }
  return mapped;
}

export async function listVehicles(userId) {
  return prisma.vehicle.findMany({ where: { userId }, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }] });
}
export async function createVehicle(userId, data) {
  return prisma.vehicle.create({ data: {
    ...toDatabase(data), userId,
    initialMileage: data.initial_mileage,
    currentMileage: data.initial_mileage,
  } });
}
export async function getVehicle(userId, id) {
  return prisma.vehicle.findFirst({ where: { id, userId } });
}
export async function updateVehicle(userId, id, data) {
  // Ownership is checked in the UPDATE itself to avoid unauthorized modification.
  const result = await prisma.vehicle.updateMany({ where: { id, userId }, data: toDatabase(data) });
  if (result.count === 0) return null;
  return getVehicle(userId, id);
}
export async function deleteVehicle(userId, id) {
  // Related fuel and service records are deleted by the Prisma DB cascade.
  const result = await prisma.vehicle.deleteMany({ where: { id, userId } });
  return result.count > 0;
}
