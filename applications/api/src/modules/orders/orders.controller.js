import { sendCreated, sendPaginated, sendSuccess } from '../../common/contract/response.js';
import {
  addIssue,
  cancelOrder,
  createOrder,
  getOrderById,
  listOrders,
  reportIncident,
  trackOrderByReceipt,
  verifyPayment,
} from './orders.service.js';

export async function track(req, res) {
  const order = await trackOrderByReceipt(req.valid.params.receiptNumber);
  return sendSuccess(res, order, 'Cargo manifest retrieved');
}

export async function create(req, res) {
  const order = await createOrder(req.valid.body, req.user);
  return sendCreated(res, order, 'Order created successfully');
}

export async function list(req, res) {
  const { items, pagination } = await listOrders(req.valid.query, req.user);
  return sendPaginated(res, items, pagination);
}

export async function getOne(req, res) {
  const order = await getOrderById(req.valid.params.id, req.user);
  return sendSuccess(res, order);
}

export async function verify(req, res) {
  const order = await verifyPayment(req.valid.params.id, req.valid.body);
  return sendSuccess(res, order, 'Payment verified successfully');
}

export async function updateIssue(req, res) {
  const order = await addIssue(req.valid.params.id, req.valid.body, req.user);
  return sendSuccess(res, order, 'Issue note recorded');
}

export async function submitIncident(req, res) {
  const order = await reportIncident(req.valid.params.id, req.valid.body, req.user);
  return sendSuccess(res, order, 'Route incident reported');
}

export async function cancel(req, res) {
  const order = await cancelOrder(req.valid.params.id, req.user);
  return sendSuccess(res, order, 'Order cancelled successfully');
}
