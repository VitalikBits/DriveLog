import { z } from 'zod';

export const vehicleIdSchema = z.string().uuid();
const fields = {
  brand: z.string().trim().min(1).max(100),
  model: z.string().trim().min(1).max(100),
  year: z.number().int().min(1886),
  fuel_type: z.enum(['PETROL', 'DIESEL', 'LPG', 'HYBRID', 'ELECTRIC']),
  engine_volume: z.number().finite().min(0).max(999.99).nullable(),
  photo_url: z.string().trim().url().max(2048).nullable(),
};
export const createVehicleSchema = z.object({
  brand: fields.brand,
  model: fields.model,
  year: fields.year,
  fuel_type: fields.fuel_type,
  engine_volume: fields.engine_volume.optional(),
  photo_url: fields.photo_url.optional(),
  initial_mileage: z.number().int().min(0).max(2147483647),
}).strict();
export const patchVehicleSchema = z.object(Object.fromEntries(
  Object.entries(fields).map(([name, schema]) => [name, schema.optional()])
)).strict().refine(value => Object.keys(value).length > 0);
