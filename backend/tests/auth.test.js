import { jest, describe, test, expect, beforeEach } from '@jest/globals';
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import express from 'express';
import cookieParser from 'cookie-parser';
import request from 'supertest';

// The real database is NEVER contacted. This mock is injected before importing the router.
const users = new Map();
const sessions = new Map();
let nextId = 0;
const prismaMock = {
  user: {
    create: jest.fn(async ({ data }) => {
      if ([...users.values()].some(u => u.email === data.email)) throw { code: 'P2002' };
      const user = { id: `user-${++nextId}`, name: data.name, email: data.email, passwordHash: data.passwordHash, avatarUrl: null, createdAt: new Date() };
      users.set(user.id, user);
      return user;
    }),
    findUnique: jest.fn(async ({ where }) => where.id ? users.get(where.id) ?? null : [...users.values()].find(u => u.email === where.email) ?? null),
    update: jest.fn(async ({ where, data }) => {
      const user = users.get(where.id);
      if (!user) throw { code: 'P2025' };
      if (data.email && [...users.values()].some(u => u.id !== user.id && u.email === data.email)) throw { code: 'P2002' };
      Object.assign(user, data);
      return user;
    })
  },
  refreshToken: {
    create: jest.fn(async ({ data }) => {
      const session = { id: `session-${++nextId}`, ...data, revokedAt: null };
      sessions.set(session.tokenHash, session);
      return session;
    }),
    findUnique: jest.fn(async ({ where }) => sessions.get(where.tokenHash) ?? null),
    updateMany: jest.fn(async ({ where, data }) => {
      const entries = [...sessions.values()].filter(s =>
        (where.id === undefined || s.id === where.id) &&
        (where.tokenHash === undefined || s.tokenHash === where.tokenHash) &&
        (where.revokedAt === undefined || s.revokedAt === where.revokedAt) &&
        (where.expiresAt?.gt === undefined || s.expiresAt > where.expiresAt.gt));
      for (const s of entries) Object.assign(s, data);
      return { count: entries.length };
    })
  }
};
prismaMock.$transaction = jest.fn(async callback => callback(prismaMock));

jest.unstable_mockModule('../src/config/prisma.js', () => ({ prisma: prismaMock }));
// Import only after mock registration. This is required for Jest + native ESM.
const { authRouter } = await import('../src/routes/auth.routes.js');
const { requireAuth } = await import('../src/middleware/auth.js');
const { env } = await import('../src/config/env.js');
const app = express();
app.use(express.json());
app.use(cookieParser());
app.use('/api/auth', authRouter);

const credentials = { name: 'Test User', email: 'test@example.com', password: 'StrongPass123' };
const cookieOf = response => response.headers['set-cookie']?.find(x => x.startsWith('drivelog_refresh='))?.split(';')[0];
const register = () => request(app).post('/api/auth/register').send(credentials);

beforeEach(() => {
  users.clear();
  sessions.clear();
  nextId = 0;
  jest.clearAllMocks();
});

describe('Auth API (isolated Prisma mock)', () => {
  test('register: 201, password hashed, JWT issued, HttpOnly refresh cookie', async () => {
    const response = await register();
    expect(response.status).toBe(201);
    expect(response.body.user.email).toBe(credentials.email);
    expect(response.body.tokens.token_type).toBe('Bearer');
    expect(response.body.tokens.expires_in).toBe(env.ACCESS_TOKEN_TTL_SECONDS);
    expect(response.body.tokens.access_token).toEqual(expect.any(String));
    expect(cookieOf(response)).toBeTruthy();
    expect(response.headers['set-cookie'].join(';')).toContain('HttpOnly');
    const user = [...users.values()][0];
    expect(user.passwordHash).not.toBe(credentials.password);
    expect(await bcrypt.compare(credentials.password, user.passwordHash)).toBe(true);
    expect(sessions.size).toBe(1);
  });

  test('register: rejects invalid payload and duplicate email', async () => {
    expect((await request(app).post('/api/auth/register').send({ ...credentials, password: '123' })).status).toBe(422);
    expect((await register()).status).toBe(201);
    const duplicate = await register();
    expect(duplicate.status).toBe(409);
    expect(duplicate.body.error.code).toBe('CONFLICT');
  });

  test('login: correct credentials work, wrong password is 401', async () => {
    await register();
    const ok = await request(app).post('/api/auth/login').send({ email: credentials.email, password: credentials.password });
    expect(ok.status).toBe(200);
    expect(cookieOf(ok)).toBeTruthy();
    const bad = await request(app).post('/api/auth/login').send({ email: credentials.email, password: 'WrongPass' });
    expect(bad.status).toBe(401);
    expect(bad.body.error.code).toBe('UNAUTHORIZED');
  });

  test('JWT: signature, audience, issuer, type and expiry enforced', async () => {
    const response = await register();
    const token = response.body.tokens.access_token;
    const verified = jwt.verify(token, env.JWT_ACCESS_SECRET, { algorithms: ['HS256'], issuer: 'drivelog', audience: 'drivelog-api' });
    expect(verified.type).toBe('access');
    expect(verified.sub).toBe(response.body.user.id);
    expect(verified.exp - verified.iat).toBe(env.ACCESS_TOKEN_TTL_SECONDS);
    expect((await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`)).status).toBe(200);
    const badType = jwt.sign({ type: 'refresh' }, env.JWT_ACCESS_SECRET, { subject: verified.sub, issuer: 'drivelog', audience: 'drivelog-api', expiresIn: 60 });
    expect((await request(app).get('/api/auth/me').set('Authorization', `Bearer ${badType}`)).status).toBe(401);
    const expired = jwt.sign({ type: 'access' }, env.JWT_ACCESS_SECRET, { subject: verified.sub, issuer: 'drivelog', audience: 'drivelog-api', expiresIn: -1 });
    expect((await request(app).get('/api/auth/me').set('Authorization', `Bearer ${expired}`)).status).toBe(401);
    expect((await request(app).get('/api/auth/me')).status).toBe(401);
  });

  test('PATCH /me updates profile and validates payload', async () => {
    const response = await register();
    const auth = `Bearer ${response.body.tokens.access_token}`;
    const updated = await request(app).patch('/api/auth/me').set('Authorization', auth).send({ name: 'Updated Name' });
    expect(updated.status).toBe(200);
    expect(updated.body.name).toBe('Updated Name');
    expect((await request(app).patch('/api/auth/me').set('Authorization', auth).send({})).status).toBe(422);
  });

  test('refresh: rotates cookie and rejects reuse of previous refresh token', async () => {
    const created = await register();
    const originalCookie = cookieOf(created);
    const rotated = await request(app).post('/api/auth/refresh').set('Cookie', originalCookie);
    expect(rotated.status).toBe(200);
    expect(rotated.body.access_token).toEqual(expect.any(String));
    const nextCookie = cookieOf(rotated);
    expect(nextCookie).toBeTruthy();
    expect(nextCookie).not.toBe(originalCookie);
    const reuse = await request(app).post('/api/auth/refresh').set('Cookie', originalCookie);
    expect(reuse.status).toBe(401);
    expect((await request(app).post('/api/auth/refresh').set('Cookie', nextCookie)).status).toBe(200);
  });

  test('logout: revokes refresh session; refresh afterwards returns 401', async () => {
    const created = await register();
    const cookie = cookieOf(created);
    expect((await request(app).post('/api/auth/logout').set('Cookie', cookie)).status).toBe(204);
    expect((await request(app).post('/api/auth/refresh').set('Cookie', cookie)).status).toBe(401);
  });

  test('cookie mutation: foreign Origin rejected with 403', async () => {
    const response = await request(app).post('/api/auth/login').set('Origin', 'https://evil.example').send({ email: credentials.email, password: credentials.password });
    expect(response.status).toBe(403);
  });
});
