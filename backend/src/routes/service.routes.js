import { Router } from 'express';
import { list, create, patch } from '../controllers/service.controller.js';

export const serviceRouter = Router({ mergeParams: true });
serviceRouter.get('/', list);
serviceRouter.post('/', create);
serviceRouter.patch('/:logId', patch);
