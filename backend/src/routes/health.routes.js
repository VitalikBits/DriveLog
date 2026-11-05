import { Router } from 'express';
import { prisma } from '../config/prisma.js';

export const healthRouter = Router();

healthRouter.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

healthRouter.get('/ready', async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return res.json({ status: 'ready' });
  } catch {
    return res.status(503).json({ error: { code: 'DATABASE_UNAVAILABLE', message: 'Database is not ready' } });
  }
});
