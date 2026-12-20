import { Router } from 'express';
import { authenticate } from '../../common/middlewares/auth.js';
import { asyncHandler, validate } from '../../common/middlewares/validate.js';
import { createAuthController } from './auth.controller.js';
import { loginSchema, refreshSchema, registerSchema } from './auth.schema.js';

export function createAuthRouter(env) {
  const router = Router();
  const c = createAuthController(env);

  router.post('/register', validate(registerSchema), asyncHandler(c.register));
  router.post('/login', validate(loginSchema), asyncHandler(c.login));
  router.post('/refresh', validate(refreshSchema), asyncHandler(c.refresh));
  router.get('/me', authenticate(env.JWT_SECRET), asyncHandler(c.me));

  return router;
}
