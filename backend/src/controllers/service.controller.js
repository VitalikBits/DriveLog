import { createServiceSchema, patchServiceSchema, serviceIdSchema } from '../validators/service.schema.js';
import { listServiceLogs, createServiceLog, updateServiceLog, serializeServiceLog, ServiceLogError } from '../services/service.service.js';

const fail = (res, status, code, message) => res.status(status).json({ error: { code, message } });
function ids(req, res, needsLog = false) {
  const vehicle = serviceIdSchema.safeParse(req.params.id);
  const log = needsLog ? serviceIdSchema.safeParse(req.params.logId) : null;
  if (!vehicle.success || (needsLog && !log.success)) {
    fail(res, 400, 'BAD_REQUEST', 'Invalid resource ID'); return null;
  }
  return { vehicleId: vehicle.data, logId: log?.data };
}
function handle(error, res, next) {
  if (error instanceof ServiceLogError) {
    if (error.code === 'NOT_FOUND' || error.code === 'LOG_NOT_FOUND')
      return fail(res, 404, 'NOT_FOUND', 'Service resource not found');
    if (error.code === 'INCONSISTENT_DATE')
      return fail(res, 422, 'VALIDATION_ERROR', 'Date must not be earlier than the latest service record or later than today');
    if (error.code === 'INCONSISTENT_MILEAGE')
      return fail(res, 422, 'VALIDATION_ERROR', 'Mileage conflicts with dated fuel/service history');
    if (error.code === 'MILEAGE_OUT_OF_RANGE')
      return fail(res, 422, 'VALIDATION_ERROR', 'Mileage must be between 0 and 2000000 km');
    if (error.code === 'INVALID_MILEAGE')
      return fail(res, 422, 'VALIDATION_ERROR', 'Mileage must not be lower than current vehicle mileage');
  }
  return next(error);
}
export async function list(req, res, next) {
  const params = ids(req, res); if (!params) return;
  try { return res.json((await listServiceLogs(req.userId, params.vehicleId)).map(serializeServiceLog)); }
  catch (error) { return handle(error, res, next); }
}
export async function create(req, res, next) {
  const params = ids(req, res); if (!params) return;
  const parsed = createServiceSchema.safeParse(req.body);
  if (!parsed.success) return fail(res, 422, 'VALIDATION_ERROR', 'Invalid request data');
  try { return res.status(201).json(serializeServiceLog(await createServiceLog(req.userId, params.vehicleId, parsed.data))); }
  catch (error) { return handle(error, res, next); }
}
export async function patch(req, res, next) {
  const params = ids(req, res, true); if (!params) return;
  const parsed = patchServiceSchema.safeParse(req.body);
  if (!parsed.success) return fail(res, 422, 'VALIDATION_ERROR', 'Invalid request data');
  try { return res.json(serializeServiceLog(await updateServiceLog(req.userId, params.vehicleId, params.logId, parsed.data))); }
  catch (error) { return handle(error, res, next); }
}
