import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export function requireAuth(req, res, next) {
  const header = req.get('authorization') || '';
  if (!header.startsWith('Bearer ')) return res.status(401).json(
    { 
      error: { code: 'UNAUTHORIZED', message: 'Authentication required' } 
    }
  );
  try {
    const payload = jwt.verify(header.slice(7), env.JWT_ACCESS_SECRET, { algorithms: ['HS256'], issuer: 'drivelog', audience: 'drivelog-api' });

    if (payload.type !== 'access' || typeof payload.sub !== 'string') throw new Error('Invalid token type');

    req.userId = payload.sub;

    next();
  } catch {
    return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Invalid or expired access token' } });
  }
}

// Reject cross-origin browser requests that could carry the refresh cookie.

export function protectCookieMutation(req, res, next) {
  const origin = req.get('origin');
  const fetchSite = req.get('sec-fetch-site');

  // Дозволяємо лише запити з відомих frontend-адрес.
  if (origin) {
    if (!env.FRONTEND_ORIGIN.includes(origin)) {
      return res.status(403).json({
        error: {
          code: 'FORBIDDEN',
          message: 'Origin not allowed'
        }
      });
    }

    return next();
  }

  // Якщо Origin відсутній, перевіряємо Fetch Metadata.
  if (fetchSite === 'cross-site') {
    return res.status(403).json({
      error: {
        code: 'FORBIDDEN',
        message: 'Cross-site request blocked'
      }
    });
  }

  next();
}

