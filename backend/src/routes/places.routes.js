import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { listPlaces } from '../controllers/places.controller.js';

export const placesRouter = Router();
placesRouter.use(requireAuth);
placesRouter.get('/', listPlaces);
