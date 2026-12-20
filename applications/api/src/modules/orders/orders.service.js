import { Op } from 'sequelize';
import { Order, User, Vehicle } from '../../database/sequelize.js';
import { AppError } from '../../common/contract/response.js';
import { buildPagination, parseSort, toOffsetLimit } from '../../common/pagination/pagination.js';
import { ORDER_STATUS, ROLES } from '../../constants/index.js';

export const ORDER_INCLUDE = [
  { model: User, as: 'client', attributes: ['id', 'username', 'email'] },
  { model: User, as: 'courier', attributes: ['id', 'username', 'email'] },
  { model: User, as: 'supervisor', attributes: ['id', 'username', 'email'] },
  { model: User, as: 'manager', attributes: ['id', 'username', 'email'] },
  { model: Vehicle, as: 'vehicle', attributes: ['id', 'name', 'type', 'capacityKg', 'costPerKm', 'isAvailable'] },
];

export async function createOrder(data, actor) {
  const order = await Order.create({
    clientId: actor.id,
    origin: data.origin,
    destination: data.destination,
    routeType: data.routeType,
    itemName: data.itemName,
    weightKg: data.weightKg,
    status: ORDER_STATUS.PENDING,
    isPaid: false,
    price: 0,
  });

  return Order.findByPk(order.id, { include: ORDER_INCLUDE });
}

export async function listOrders(query, actor) {
  const { page, limit, sort, q, status } = query;
  const where = {};
  if (actor.role === ROLES.CLIENT) where.clientId = actor.id;
  else if (actor.role === ROLES.COURIER) where.courierId = actor.id;

  if (status) where.status = status;
  if (q) {
    where[Op.or] = [
      { receiptNumber: { [Op.like]: `%${q}%` } },
      { itemName: { [Op.like]: `%${q}%` } },
      { origin: { [Op.like]: `%${q}%` } },
      { destination: { [Op.like]: `%${q}%` } },
    ];
  }

  const { offset } = toOffsetLimit({ page, limit });
  const order = [parseSort(sort, ['createdAt', 'price', 'weightKg', 'status'], 'createdAt')];

  const { count, rows } = await Order.findAndCountAll({
    where,
    include: ORDER_INCLUDE,
    order,
    limit,
    offset,
  });

  return { items: rows, pagination: buildPagination(count, page, limit) };
}

export async function getOrderById(id, actor) {
  const order = await Order.findByPk(id, { include: ORDER_INCLUDE });
  if (!order) throw new AppError(404, 'Order not found', 'NOT_FOUND');

  if (actor.role === ROLES.CLIENT && order.clientId !== actor.id) {
    throw new AppError(403, 'You do not have permission to view this order', 'FORBIDDEN');
  }
  if (actor.role === ROLES.COURIER && order.courierId !== actor.id) {
    throw new AppError(403, 'You are not assigned to this order', 'FORBIDDEN');
  }

  return order;
}

export async function verifyPayment(id, { paymentMethod } = {}) {
  const order = await Order.findByPk(id);
  if (!order) throw new AppError(404, 'Order not found', 'NOT_FOUND');
  if (order.status !== ORDER_STATUS.PENDING) {
    throw new AppError(400, `Cannot verify payment when order status is '${order.status}' (must be 'Pending')`, 'BAD_REQUEST');
  }

  let issueNotes = order.issueNotes;
  if (paymentMethod && paymentMethod.trim()) {
    const entry = `[Payment Method]: ${paymentMethod.trim()}`;
    issueNotes = issueNotes ? `${issueNotes}\n${entry}` : entry;
  }

  await order.update({ isPaid: true, status: ORDER_STATUS.PAYMENT_VERIFIED, issueNotes });
  return Order.findByPk(id, { include: ORDER_INCLUDE });
}

export async function addIssue(id, { issueNotes }, actor) {
  const order = await Order.findByPk(id);
  if (!order) throw new AppError(404, 'Order not found', 'NOT_FOUND');
  if (actor?.role === ROLES.CLIENT && order.clientId !== actor.id) {
    throw new AppError(403, 'You do not have permission to update notes on this order', 'FORBIDDEN');
  }

  const nextNotes = actor?.role === ROLES.CLIENT && order.issueNotes
    ? `${order.issueNotes}\n${issueNotes}`
    : issueNotes;

  await order.update({ issueNotes: nextNotes });
  return Order.findByPk(id, { include: ORDER_INCLUDE });
}

export async function reportIncident(id, { incident }, actor) {
  const order = await Order.findByPk(id);
  if (!order) throw new AppError(404, 'Order not found', 'NOT_FOUND');

  if (actor.role === ROLES.COURIER && order.courierId !== actor.id) {
    throw new AppError(403, 'You are not assigned to this order', 'FORBIDDEN');
  }

  const reporter = actor.username || 'Field Courier';
  const entry = `[Route Incident - ${reporter}]: ${incident.trim()}`;
  const issueNotes = order.issueNotes ? `${order.issueNotes}\n${entry}` : entry;

  await order.update({ issueNotes });
  return Order.findByPk(id, { include: ORDER_INCLUDE });
}

export async function cancelOrder(id, actor) {
  const order = await Order.findByPk(id);
  if (!order) throw new AppError(404, 'Order not found', 'NOT_FOUND');

  if (actor.role === ROLES.CLIENT && order.clientId !== actor.id) {
    throw new AppError(403, 'You can only cancel your own orders', 'FORBIDDEN');
  }
  if (order.status !== ORDER_STATUS.PENDING) {
    throw new AppError(400, `Cannot cancel order with status '${order.status}' (only 'Pending' orders can be cancelled)`, 'BAD_REQUEST');
  }

  await order.update({ status: ORDER_STATUS.CANCELLED });
  return Order.findByPk(id, { include: ORDER_INCLUDE });
}

export async function trackOrderByReceipt(receiptNumber) {
  const order = await Order.findOne({
    where: { receiptNumber: receiptNumber.trim() },
    include: [
      { model: Vehicle, as: 'vehicle', attributes: ['id', 'name', 'type', 'capacityKg', 'costPerKm'] },
    ],
    attributes: [
      'id',
      'receiptNumber',
      'origin',
      'destination',
      'routeType',
      'itemName',
      'weightKg',
      'price',
      'isPaid',
      'isCourierAcc',
      'courierProofUrl',
      'isClientAcc',
      'clientProofUrl',
      'isSupervisorAcc',
      'isManagerFinalAcc',
      'status',
      'issueNotes',
      'createdAt',
      'updatedAt',
    ],
  });

  if (!order) {
    throw new AppError(404, `Cargo manifest with receipt '${receiptNumber.trim()}' not found`, 'NOT_FOUND');
  }

  return order;
}

export const orderActivitySource = {
  async collect(limit = 10) {
    const rows = await Order.findAll({ order: [['updatedAt', 'DESC']], limit });
    return rows.map((o) => ({
      id: `order-${o.id}`,
      type: `ORDER_${o.status.toUpperCase()}`,
      entity: 'Order',
      title: o.receiptNumber,
      description: `${o.itemName} (${o.status})`,
      createdAt: o.updatedAt instanceof Date ? o.updatedAt.toISOString() : o.updatedAt,
    }));
  },
};
