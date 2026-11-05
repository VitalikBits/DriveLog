import { createVehicleSchema, patchVehicleSchema, vehicleIdSchema } from '../validators/vehicles.schema.js';
import { listVehicles, createVehicle, getVehicle, updateVehicle, deleteVehicle, serializeVehicle } from '../services/vehicles.service.js';

const fail = (res, status, code, message) => res.status(status).json({ error: { code, message } });
const invalid = res => fail(res, 422, 'VALIDATION_ERROR', 'Invalid request data');
const missing = res => fail(res, 404, 'NOT_FOUND', 'Vehicle not found');
function getId(req, res) {
  const parsed = vehicleIdSchema.safeParse(req.params.id);
  if (!parsed.success) { fail(res, 400, 'BAD_REQUEST', 'Invalid vehicle ID'); return null; }
  return parsed.data;
}

export async function list(req, res, next) {
  try { return res.json((await listVehicles(req.userId)).map(serializeVehicle)); }
  catch (error) { next(error); }
}
export async function create(req, res, next) {
  const parsed = createVehicleSchema.safeParse(req.body);
  if (!parsed.success) return invalid(res);
  try { return res.status(201).json(serializeVehicle(await createVehicle(req.userId, parsed.data))); }
  catch (error) { next(error); }
}
export async function get(req, res, next) {
  const id = getId(req, res); if (!id) return;
  try {
    const vehicle = await getVehicle(req.userId, id);
    if (!vehicle) return missing(res);
    return res.json(serializeVehicle(vehicle));
  } catch (error) { next(error); }
}
export async function patch(req, res, next) {
  const id = getId(req, res); if (!id) return;
  const parsed = patchVehicleSchema.safeParse(req.body);
  if (!parsed.success) return invalid(res);
  try {
    const vehicle = await updateVehicle(req.userId, id, parsed.data);
    if (!vehicle) return missing(res);
    return res.json(serializeVehicle(vehicle));
  } catch (error) { next(error); }
}
export async function remove(req, res, next) {
  const id = getId(req, res); if (!id) return;
  try {
    if (!(await deleteVehicle(req.userId, id))) return missing(res);
    return res.status(204).send();
  } catch (error) { next(error); }
}
