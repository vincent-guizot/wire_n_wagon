import { Router } from 'express';
import { authenticate, requireRoles } from '../../common/middlewares/auth.js';
import { asyncHandler, validate } from '../../common/middlewares/validate.js';
import { ROLES } from '../../constants/index.js';
import { cancel, create, getOne, list, submitIncident, track, updateIssue, verify } from './orders.controller.js';
import {
  addIssueSchema,
  createOrderSchema,
  listOrdersQuerySchema,
  orderIdParamSchema,
  receiptParamSchema,
  reportIncidentSchema,
  verifyPaymentSchema,
} from './orders.schema.js';

export function createOrdersRouter(env) {
  const router = Router();

  router.get('/track/:receiptNumber', validate(receiptParamSchema, 'params'), asyncHandler(track));

  router.use(authenticate(env.JWT_SECRET));
  router.post('/', requireRoles(ROLES.CLIENT), validate(createOrderSchema), asyncHandler(create));
  router.get('/', validate(listOrdersQuerySchema, 'query'), asyncHandler(list));
  router.get('/:id', validate(orderIdParamSchema, 'params'), asyncHandler(getOne));

  for (const method of ['patch', 'put']) {
    router[method]('/:id/verify-payment', requireRoles(ROLES.ADMIN), validate(orderIdParamSchema, 'params'), validate(verifyPaymentSchema), asyncHandler(verify));
    router[method]('/:id/issue', requireRoles(ROLES.ADMIN, ROLES.CLIENT), validate(orderIdParamSchema, 'params'), validate(addIssueSchema), asyncHandler(updateIssue));
    router[method]('/:id/incident', requireRoles(ROLES.COURIER, ROLES.ADMIN), validate(orderIdParamSchema, 'params'), validate(reportIncidentSchema), asyncHandler(submitIncident));
    router[method]('/:id/cancel', requireRoles(ROLES.CLIENT, ROLES.ADMIN), validate(orderIdParamSchema, 'params'), asyncHandler(cancel));
  }

  return router;
}
