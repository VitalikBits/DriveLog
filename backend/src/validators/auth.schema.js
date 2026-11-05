import { z } from 'zod';

const email = z.string().trim().email().max(254).transform(x => x.toLowerCase());
export const registerSchema = z.object({ name: z.string().trim().min(1).max(120), email, password: z.string().min(8).max(128) }).strict();
export const loginSchema = z.object({ email, password: z.string().min(1) }).strict();
export const patchSchema = z.object({ name: z.string().trim().min(1).max(120).optional(), email: email.optional(), avatar_url: z.string().url().max(2048).nullable().optional() }).strict().refine(x => Object.keys(x).length > 0);
