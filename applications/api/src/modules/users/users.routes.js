import { Router } from 'express';
import { authenticate, requireRoles } from '../../common/middlewares/auth.js';
import { asyncHandler, validate } from '../../common/middlewares/validate.js';
import { ROLES } from '../../constants/index.js';
import { createAccount, getUsers, removeUser } from './users.controller.js';
import { createUserSchema, listUsersQuerySchema, userIdParamSchema } from './users.schema.js';

export function createUsersRouter(env) {
  const router = Router();
  router.use(authenticate(env.JWT_SECRET));

  router.get('/', requireRoles(ROLES.MANAGER, ROLES.OWNER, ROLES.SUPERVISOR), validate(listUsersQuerySchema, 'query'), asyncHandler(getUsers));
  router.post('/', requireRoles(ROLES.MANAGER, ROLES.OWNER), validate(createUserSchema), asyncHandler(createAccount));
  router.delete('/:id', requireRoles(ROLES.OWNER), validate(userIdParamSchema, 'params'), asyncHandler(removeUser));

  return router;
}
