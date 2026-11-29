import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { list, create, get, patch, remove } from '../controllers/vehicles.controller.js';
import { fuelRouter } from './fuel.routes.js';
import { serviceRouter } from './service.routes.js';
import { maintenanceRouter } from './maintenance.routes.js';
import {analyticsRouter} from './analytics.routes.js';
import { reportRouter } from './report.routes.js';

export const vehiclesRouter = Router();

vehiclesRouter.use(requireAuth);
vehiclesRouter.use('/:id/fuel-logs', fuelRouter);
vehiclesRouter.use('/:id/service-logs', serviceRouter);
vehiclesRouter.use('/:id/maintenance', maintenanceRouter);
vehiclesRouter.use('/:id/analytics', analyticsRouter);
vehiclesRouter.use('/:id/report', reportRouter);
vehiclesRouter.get('/', list);
vehiclesRouter.post('/', create);
vehiclesRouter.get('/:id', get);
vehiclesRouter.patch('/:id', patch);
vehiclesRouter.delete('/:id', remove);
