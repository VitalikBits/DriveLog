import { z } from 'zod';

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(value => {
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}, 'Invalid calendar date');

const money = z.number().finite().min(0).max(9999999999.99)
  .refine(value => Number.isInteger(Math.round(value * 10000) / 100), 'At most two decimal places');
const category = z.enum(['OIL', 'BRAKES', 'SUSPENSION', 'PARTS', 'LABOR', 'OTHER']);
const optionalText = max => z.string().max(max).nullable().optional();

export const createServiceSchema = z.object({
  date,
  mileage: z.number().int().min(0).max(2000000),
  category,
  description: optionalText(10000),
  service_location: optionalText(255),
  parts_cost: money,
  labor_cost: money,
  resets_maintenance_interval: z.boolean().default(false),
}).strict();

export const patchServiceSchema = z.object({
  category: category.optional(),
  description: optionalText(10000),
  service_location: optionalText(255),
  parts_cost: money.optional(),
  labor_cost: money.optional(),
  resets_maintenance_interval: z.boolean().optional(),
}).strict().refine(value => Object.keys(value).length > 0, 'At least one field required');

export const serviceIdSchema = z.string().uuid();
