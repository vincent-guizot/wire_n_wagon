import { sendCreated, sendDeleted, sendPaginated, sendSuccess } from '../../common/contract/response.js';
import { createVehicle, deleteVehicle, listVehicles, updateVehicle } from './vehicles.service.js';

export async function getVehicles(req, res) {
  const { items, pagination } = await listVehicles(req.valid.query);
  return sendPaginated(res, items, pagination);
}

export async function addVehicle(req, res) {
  const vehicle = await createVehicle(req.valid.body);
  return sendCreated(res, vehicle, 'Vehicle added to fleet');
}

export async function editVehicle(req, res) {
  const vehicle = await updateVehicle(req.valid.params.id, req.valid.body);
  return sendSuccess(res, vehicle, 'Vehicle updated');
}

export async function removeVehicle(req, res) {
  await deleteVehicle(req.valid.params.id);
  return sendDeleted(res);
}
