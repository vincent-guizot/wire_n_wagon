import { sendSuccess } from '../../common/contract/response.js';
import {
  clientReceiveAcc,
  courierDeliverAcc,
  getAnalytics,
  managerFinalizeAcc,
  managerVehicleAcc,
  supervisorAssignCourier,
  supervisorRejectAcc,
  supervisorVerifyAcc,
} from './acc.service.js';

export async function analytics(_req, res) {
  const data = await getAnalytics();
  return sendSuccess(res, data);
}

export async function assignVehicle(req, res) {
  const order = await managerVehicleAcc(req.valid.params.orderId, req.valid.body, req.user);
  return sendSuccess(res, order, 'Vehicle assigned and approved by manager');
}

export async function assignCourier(req, res) {
  const order = await supervisorAssignCourier(req.valid.params.orderId, req.valid.body, req.user);
  return sendSuccess(res, order, 'Courier assigned by supervisor');
}

export async function deliverProof(req, res) {
  const { order, dualComplete } = await courierDeliverAcc(req.valid.params.orderId, req.valid.body, req.user);
  return sendSuccess(
    res,
    order,
    dualComplete
      ? 'Courier delivery proof submitted; order is now waiting verification'
      : 'Courier delivery proof submitted; waiting for client confirmation',
  );
}

export async function receiveProof(req, res) {
  const { order, dualComplete } = await clientReceiveAcc(req.valid.params.orderId, req.valid.body, req.user);
  return sendSuccess(
    res,
    order,
    dualComplete
      ? 'Client receipt proof submitted; order is now waiting verification'
      : 'Client receipt proof submitted; waiting for courier confirmation',
  );
}

export async function verifyField(req, res) {
  const order = await supervisorVerifyAcc(req.valid.params.orderId, req.user);
  return sendSuccess(res, order, 'Field delivery verified by supervisor');
}

export async function rejectField(req, res) {
  const order = await supervisorRejectAcc(req.valid.params.orderId, req.valid.body, req.user);
  return sendSuccess(res, order, 'Field delivery verification rejected; order returned to on-delivery');
}

export async function finalize(req, res) {
  const order = await managerFinalizeAcc(req.valid.params.orderId, req.user);
  return sendSuccess(res, order, 'Expedition finalized by manager');
}
