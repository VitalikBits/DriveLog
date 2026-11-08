
import { PrismaClient } from '@prisma/client';

export const prisma = new PrismaClient({
  log: [
    { emit: 'event', level: 'error' },
    { emit: 'event', level: 'warn' },
    { emit: 'event', level: 'info' }
  ],

  transactionOptions: {
    maxWait: 10000,
    timeout: 5000
  }
});

prisma.$on('error', (event) => {
  console.error('[PRISMA ERROR]', event);
});

prisma.$on('warn', (event) => {
  console.warn('[PRISMA WARN]', event);
});

prisma.$on('info', (event) => {
  console.log('[PRISMA INFO]', event);
});
