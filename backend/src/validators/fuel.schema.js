import { z } from 'zod';

export const fuelVehicleIdSchema = z.string().uuid();
const calendarDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(value => {
  const d = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}, 'Invalid calendar date');

export const createFuelLogSchema = z.object({
  date: calendarDate,
  mileage: z.number().int().min(0).max(2147483647),
  liters: z.number().finite().positive().max(9999999),
  price_per_liter: z.number().finite().min(0).max(99999999).nullable().optional(),
  cost: z.number().finite().min(0).max(9999999999),
  is_full_tank: z.boolean(),
  fuel_type: z.string().trim().min(1).max(60).nullable().optional(),
  station: z.string().trim().min(1).max(160).nullable().optional(),
}).strict();
