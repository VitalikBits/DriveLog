import { Router } from 'express';
import { get } from '../controllers/maintenance.controller.js';

export const maintenanceRouter = Router({ mergeParams: true });
maintenanceRouter.get('/', get);
