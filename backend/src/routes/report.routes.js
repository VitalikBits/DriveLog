import { Router } from 'express';
import { downloadReport } from '../controllers/report.controller.js';

export const reportRouter = Router({ mergeParams: true });
reportRouter.get('/', downloadReport);
