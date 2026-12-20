import { Router } from 'express';
import { authenticate, requireRoles } from '../../common/middlewares/auth.js';
import { asyncHandler, validate } from '../../common/middlewares/validate.js';
import { ROLES } from '../../constants/index.js';
import { addVehicle, editVehicle, getVehicles, removeVehicle } from './vehicles.controller.js';
import { createVehicleSchema, listVehiclesQuerySchema, updateVehicleSchema, vehicleIdParamSchema } from './vehicles.schema.js';

export function createVehiclesRouter(env) {
  const router = Router();

  router.get('/', validate(listVehiclesQuerySchema, 'query'), asyncHandler(getVehicles));

  router.use(authenticate(env.JWT_SECRET));
  router.post('/', requireRoles(ROLES.MANAGER, ROLES.OWNER), validate(createVehicleSchema), asyncHandler(addVehicle));
  router.patch('/:id', requireRoles(ROLES.MANAGER, ROLES.OWNER), validate(vehicleIdParamSchema, 'params'), validate(updateVehicleSchema), asyncHandler(editVehicle));
  router.put('/:id', requireRoles(ROLES.MANAGER, ROLES.OWNER), validate(vehicleIdParamSchema, 'params'), validate(updateVehicleSchema), asyncHandler(editVehicle));
  router.delete('/:id', requireRoles(ROLES.OWNER), validate(vehicleIdParamSchema, 'params'), asyncHandler(removeVehicle));

  return router;
}
