import { z } from 'zod';

export const registerSchema = z.object({
  username: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(255),
  password: z.string().min(3).max(100),
});

export const loginSchema = z.object({
  email: z.string().trim().min(1).optional(),
  username: z.string().trim().min(1).optional(),
  password: z.string().min(1).max(100),
}).refine((data) => Boolean(data.email || data.username), {
  message: 'Email or username is required',
  path: ['email'],
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(1),
});
