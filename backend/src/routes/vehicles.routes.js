import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { list, create, get, patch, remove } from '../controllers/vehicles.controller.js';
import { fuelRouter } from './fuel.routes.js';

export const vehiclesRouter = Router();

vehiclesRouter.use(requireAuth);
vehiclesRouter.use('/:id/fuel-logs', fuelRouter);

vehiclesRouter.get('/', list);
vehiclesRouter.post('/', create);
vehiclesRouter.get('/:id', get);
vehiclesRouter.patch('/:id', patch);
vehiclesRouter.delete('/:id', remove);
