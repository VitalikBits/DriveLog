import { z } from 'zod';

// ISO calendar date, not merely a string that resembles YYYY-MM-DD.
const dateString = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(value => {
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}, 'Invalid calendar date');

export const analyticsQuerySchema = z.object({
  from: dateString.optional(),
  to: dateString.optional(),
}).strict().refine(value => !value.from || !value.to || value.from <= value.to, {
  message: 'from must not be after to',
});
