import { vehicleIdSchema } from '../validators/vehicles.schema.js';
import { analyticsQuerySchema } from '../validators/analytics.schema.js';
import { getVehicleAnalytics } from '../services/analytics.service.js';

export async function getAnalytics(req, res, next) {
  const parsedId = vehicleIdSchema.safeParse(req.params.id);
  if (!parsedId.success) {
    return res.status(400).json({ error: { code: 'BAD_REQUEST', message: 'Invalid vehicle ID' } });
  }
  const parsedQuery = analyticsQuerySchema.safeParse(req.query);
  if (!parsedQuery.success) {
    return res.status(400).json({ error: { code: 'BAD_REQUEST', message: 'Invalid analytics date range' } });
  }

  try {
    const result = await getVehicleAnalytics(req.userId, parsedId.data, parsedQuery.data);
    if (!result) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Vehicle not found' } });
    }
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}
