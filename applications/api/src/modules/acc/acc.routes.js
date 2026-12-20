import { Router } from 'express';
import { authenticate, requireRoles } from '../../common/middlewares/auth.js';
import { asyncHandler, validate } from '../../common/middlewares/validate.js';
import { ROLES } from '../../constants/index.js';
import {
  analytics,
  assignCourier,
  assignVehicle,
  deliverProof,
  finalize,
  receiveProof,
  rejectField,
  verifyField,
} from './acc.controller.js';
import {
  accOrderIdParamSchema,
  clientReceiveSchema,
  courierDeliverSchema,
  managerVehicleSchema,
  supervisorAssignSchema,
  supervisorRejectSchema,
} from './acc.schema.js';

export function createAccRouter(env) {
  const router = Router();
  router.use(authenticate(env.JWT_SECRET));

  router.get('/analytics', requireRoles(ROLES.OWNER, ROLES.MANAGER), asyncHandler(analytics));

  for (const method of ['patch', 'put']) {
    router[method]('/:orderId/manager-vehicle', requireRoles(ROLES.MANAGER), validate(accOrderIdParamSchema, 'params'), validate(managerVehicleSchema), asyncHandler(assignVehicle));
    router[method]('/:orderId/supervisor-assign', requireRoles(ROLES.SUPERVISOR), validate(accOrderIdParamSchema, 'params'), validate(supervisorAssignSchema), asyncHandler(assignCourier));
    router[method]('/:orderId/courier-deliver', requireRoles(ROLES.COURIER), validate(accOrderIdParamSchema, 'params'), validate(courierDeliverSchema), asyncHandler(deliverProof));
    router[method]('/:orderId/client-receive', requireRoles(ROLES.CLIENT), validate(accOrderIdParamSchema, 'params'), validate(clientReceiveSchema), asyncHandler(receiveProof));
    router[method]('/:orderId/supervisor-verify', requireRoles(ROLES.SUPERVISOR), validate(accOrderIdParamSchema, 'params'), asyncHandler(verifyField));
    router[method]('/:orderId/supervisor-reject', requireRoles(ROLES.SUPERVISOR), validate(accOrderIdParamSchema, 'params'), validate(supervisorRejectSchema), asyncHandler(rejectField));
    router[method]('/:orderId/manager-finalize', requireRoles(ROLES.MANAGER), validate(accOrderIdParamSchema, 'params'), asyncHandler(finalize));
  }

  return router;
}
