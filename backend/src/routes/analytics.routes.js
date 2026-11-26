import { Router } from 'express';
import { getAnalytics } from '../controllers/analytics.controller.js';

export const analyticsRouter = Router({ mergeParams: true });
analyticsRouter.get('/', getAnalytics);
