import { fuelVehicleIdSchema, createFuelLogSchema } from '../validators/fuel.schema.js';
import { listFuelLogs, createFuelLog, serializeFuelLog, FuelLogError } from '../services/fuel.service.js';

const fail = (res, status, code, message) => res.status(status).json({ error: { code, message } });
function vehicleId(req, res) {
  const result = fuelVehicleIdSchema.safeParse(req.params.id);
  if (!result.success) { fail(res, 400, 'BAD_REQUEST', 'Invalid vehicle ID'); return null; }
  return result.data;
}
function handle(error, res, next) {
  if (error instanceof FuelLogError) {
    if (error.code === 'NOT_FOUND') return fail(res, 404, 'NOT_FOUND', 'Vehicle not found');
    if (error.code === 'INCONSISTENT_DATE')
      return fail(res, 422, 'VALIDATION_ERROR', 'Date must not be earlier than the latest fuel record or later than today');
    if (error.code === 'INCONSISTENT_MILEAGE') return fail(res, 422, 'VALIDATION_ERROR', 'Mileage conflicts with dated fuel/service history');
    if (error.code === 'MILEAGE_OUT_OF_RANGE')
      return fail(res, 422, 'VALIDATION_ERROR', 'Mileage must be between 0 and 2000000 km');
    if (error.code === 'INVALID_MILEAGE') return fail(res, 422, 'VALIDATION_ERROR', 'Mileage must not be lower than current vehicle mileage');
  }
  return next(error);
}
export async function list(req, res, next) {
  const id = vehicleId(req, res); if (!id) return;
  try { return res.json((await listFuelLogs(req.userId, id)).map(serializeFuelLog)); }
  catch (error) { return handle(error, res, next); }
}
export async function create(req, res, next) {
  const id = vehicleId(req, res); if (!id) return;
  const parsed = createFuelLogSchema.safeParse(req.body);
  if (!parsed.success) return fail(res, 422, 'VALIDATION_ERROR', 'Invalid request data');
  try { return res.status(201).json(serializeFuelLog(await createFuelLog(req.userId, id, parsed.data))); }
  catch (error) { return handle(error, res, next); }
}
