import { Router } from 'express';
import { requireAuth, protectCookieMutation } from '../middleware/auth.js';
import { register, login, refresh, logout, me, patchMe } from '../controllers/auth.controller.js';

export const authRouter = Router();
authRouter.post('/register', protectCookieMutation, register);
authRouter.post('/login', protectCookieMutation, login);
authRouter.post('/refresh', protectCookieMutation, refresh);
authRouter.post('/logout', protectCookieMutation, logout);
authRouter.get('/me', requireAuth, me);
authRouter.patch('/me', requireAuth, patchMe);
