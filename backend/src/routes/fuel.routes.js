import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { list, create } from '../controllers/fuel.controller.js';

export const fuelRouter = Router({ mergeParams: true });
fuelRouter.use(requireAuth);
fuelRouter.get('/', list);
fuelRouter.post('/', create);
