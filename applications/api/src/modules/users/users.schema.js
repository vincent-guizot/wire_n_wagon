import { z } from 'zod';
import { ALL_ROLES } from '../../constants/index.js';
import { paginationQuerySchema } from '../../common/pagination/pagination.js';

export const listUsersQuerySchema = paginationQuerySchema.extend({
  role: z.enum(ALL_ROLES).optional(),
});

export const createUserSchema = z.object({
  username: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(255),
  password: z.string().min(3).max(100),
  role: z.enum(ALL_ROLES),
});

export const userIdParamSchema = z.object({
  id: z.string().uuid('User id must be a valid UUID'),
});
