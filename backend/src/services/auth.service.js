import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';
import { prisma } from '../config/prisma.js';
import { env } from '../config/env.js';

const cookieName = 'drivelog_refresh';

const cookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: env.NODE_ENV === 'production' ? 'none' : 'lax',
  path: '/api/auth'
};

const cookieMaxAge = env.REFRESH_TOKEN_TTL_DAYS * 86400 * 1000;
export const userJson = user => ({ id: user.id, name: user.name, email: user.email, avatar_url: user.avatarUrl, created_at: user.createdAt.toISOString() });
const tokensJson = access_token => ({ access_token, token_type: 'Bearer', expires_in: env.ACCESS_TOKEN_TTL_SECONDS });
const signAccess = userId => jwt.sign({ type: 'access' }, env.JWT_ACCESS_SECRET, { algorithm: 'HS256', subject: userId, issuer: 'drivelog', audience: 'drivelog-api', expiresIn: env.ACCESS_TOKEN_TTL_SECONDS });
const hashToken = token => crypto.createHmac('sha256', env.REFRESH_TOKEN_SECRET).update(token).digest('hex');
const makeRefresh = () => crypto.randomBytes(48).toString('base64url');
const setRefresh = (res, token) => res.cookie(cookieName, token, { ...cookieOptions, maxAge: cookieMaxAge });
const clearRefresh = res => res.clearCookie(cookieName, cookieOptions);

async function issueSession(user, res) {
  const refresh = makeRefresh();
  await prisma.refreshToken.create({ data: { userId: user.id, tokenHash: hashToken(refresh), expiresAt: new Date(Date.now() + cookieMaxAge) } });
  setRefresh(res, refresh);
  return { user: userJson(user), tokens: tokensJson(signAccess(user.id)) };
}

export async function registerUser(data, res) {
  const user = await prisma.user.create({ data: { name: data.name, email: data.email, passwordHash: await bcrypt.hash(data.password, 12) } });
  return issueSession(user, res);
}

export async function loginUser(data, res) {
  const user = await prisma.user.findUnique({ where: { email: data.email } });
  const ok = await bcrypt.compare(data.password, user?.passwordHash ?? '$2a$12$abcdefghijklmnopqrstuuWQWHplBL.F.OwU7DYFvxZ8lgwH0G1m');
  if (!user || !ok) return null;
  return issueSession(user, res);
}

export async function rotateRefresh(req, res) {
  const raw = req.cookies?.[cookieName];
  if (!raw || typeof raw !== 'string') return { error: 'Refresh token required' };
  const now = new Date();
  const nextRaw = makeRefresh();
  // Atomic compare-and-swap prevents successful concurrent reuse.
  const userId = await prisma.$transaction(async tx => {
    const old = await tx.refreshToken.findUnique({ where: { tokenHash: hashToken(raw) } });
    if (!old || old.revokedAt || old.expiresAt <= now) return null;
    const changed = await tx.refreshToken.updateMany({ where: { id: old.id, revokedAt: null, expiresAt: { gt: now } }, data: { revokedAt: now } });
    if (changed.count !== 1) return null;
    await tx.refreshToken.create({ data: { userId: old.userId, tokenHash: hashToken(nextRaw), expiresAt: new Date(Date.now() + cookieMaxAge) } });
    return old.userId;
  });
  if (!userId) {
    clearRefresh(res);
    return { error: 'Invalid or expired refresh token' };
  }
  setRefresh(res, nextRaw);
  return { tokens: tokensJson(signAccess(userId)) };
}

export async function logoutUser(req, res) {
  const raw = req.cookies?.[cookieName];
  if (typeof raw === 'string') await prisma.refreshToken.updateMany({ where: { tokenHash: hashToken(raw), revokedAt: null }, data: { revokedAt: new Date() } });
  clearRefresh(res);
}

export async function getCurrentUser(userId) {
  return prisma.user.findUnique({ where: { id: userId } });
}

export async function updateCurrentUser(userId, data) {
  return prisma.user.update({ where: { id: userId }, data: { ...(data.name !== undefined && { name: data.name }), ...(data.email !== undefined && { email: data.email }), ...(data.avatar_url !== undefined && { avatarUrl: data.avatar_url }) } });
}
