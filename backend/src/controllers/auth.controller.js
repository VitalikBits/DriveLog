import { registerSchema, loginSchema, patchSchema } from '../validators/auth.schema.js';
import { registerUser, loginUser, rotateRefresh, logoutUser, getCurrentUser, updateCurrentUser, userJson } from '../services/auth.service.js';

const fail = (res, status, code, message) => res.status(status).json({ error: { code, message } });
const parse = (schema, req, res) => {
  const result = schema.safeParse(req.body);
  if (!result.success) { fail(res, 422, 'VALIDATION_ERROR', 'Invalid request data'); return null; }
  return result.data;
};

export async function register(req, res, next) {
  const data = parse(registerSchema, req, res); if (!data) return;
  try { return res.status(201).json(await registerUser(data, res)); }
  catch (e) { if (e.code === 'P2002') return fail(res, 409, 'CONFLICT', 'Email already registered'); next(e); }
}

export async function login(req, res, next) {
  const data = parse(loginSchema, req, res); if (!data) return;
  try {
    const result = await loginUser(data, res);
    if (!result) return fail(res, 401, 'UNAUTHORIZED', 'Invalid credentials');
    return res.json(result);
  } catch (e) { next(e); }
}

export async function refresh(req, res, next) {
  try {
    const result = await rotateRefresh(req, res);
    if (result.error) return fail(res, 401, 'UNAUTHORIZED', result.error);
    return res.json(result.tokens);
  } catch (e) { next(e); }
}

export async function logout(req, res, next) {
  try { await logoutUser(req, res); return res.status(204).send(); }
  catch (e) { next(e); }
}

export async function me(req, res, next) {
  try {
    const user = await getCurrentUser(req.userId);
    if (!user) return fail(res, 401, 'UNAUTHORIZED', 'User no longer exists');
    return res.json(userJson(user));
  } catch (e) { next(e); }
}

export async function patchMe(req, res, next) {
  const data = parse(patchSchema, req, res); if (!data) return;
  try { return res.json(userJson(await updateCurrentUser(req.userId, data))); }
  catch (e) {
    if (e.code === 'P2002') return fail(res, 409, 'CONFLICT', 'Email already registered');
    if (e.code === 'P2025') return fail(res, 401, 'UNAUTHORIZED', 'User no longer exists');
    next(e);
  }
}
