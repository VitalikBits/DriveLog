import { z } from 'zod';

const numeric = z.coerce.number().finite();

/** GET /api/places; keep the public snake_case API contract unchanged. */
export const placesQuerySchema = z.object({
  lat: numeric.min(-90).max(90),
  lon: numeric.min(-180).max(180),
  radius_km: numeric.min(0.1).max(50).default(10),
  category: z.enum(['SERVICE', 'GAS_STATION', 'CAR_WASH', 'PARTS_SHOP', 'CHARGING_STATION']).optional(),
  q: z.string().trim().max(80).optional(),
}).strict();
