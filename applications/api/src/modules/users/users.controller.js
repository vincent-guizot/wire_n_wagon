import { sendCreated, sendDeleted, sendPaginated } from '../../common/contract/response.js';
import { createUser, deleteUser, listUsers } from './users.service.js';

export async function getUsers(req, res) {
  const { items, pagination } = await listUsers(req.valid.query);
  return sendPaginated(res, items, pagination);
}

export async function createAccount(req, res) {
  const created = await createUser(req.valid.body, req.user);
  return sendCreated(res, created, 'User account created successfully');
}

export async function removeUser(req, res) {
  await deleteUser(req.valid.params.id, req.user);
  return sendDeleted(res);
}
