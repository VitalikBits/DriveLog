import { z } from 'zod';
import { getMaintenanceStatus } from '../services/maintenance.service.js';

const uuid = z.string().uuid();

export async function get(req, res, next) {
  const id = uuid.safeParse(req.params.id);
  if (!id.success) {
    return res.status(400).json({ error: { code: 'BAD_REQUEST', message: 'Invalid vehicle ID' } });
  }
  try {
    const maintenance = await getMaintenanceStatus(req.userId, id.data);
    if (!maintenance) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Vehicle not found' } });
    }
    return res.status(200).json(maintenance);
  } catch (error) {
    return next(error);
  }
}
