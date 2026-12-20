import { Op } from 'sequelize';
import { Order, User, Vehicle, sequelize } from '../../database/sequelize.js';
import { AppError } from '../../common/contract/response.js';
import { ORDER_STATUS, ROLES } from '../../constants/index.js';
import { ORDER_INCLUDE } from '../orders/orders.service.js';

export async function managerVehicleAcc(orderId, { vehicleId, price }, actor) {
  const order = await Order.findByPk(orderId);
  if (!order) throw new AppError(404, 'Order not found', 'NOT_FOUND');
  if (order.status !== ORDER_STATUS.PAYMENT_VERIFIED) {
    throw new AppError(400, `Cannot assign vehicle when order status is '${order.status}' (must be 'Payment_Verified')`, 'BAD_REQUEST');
  }

  const vehicle = await Vehicle.findByPk(vehicleId);
  if (!vehicle) throw new AppError(404, 'Vehicle not found', 'NOT_FOUND');
  if (!vehicle.isAvailable) throw new AppError(400, 'Selected vehicle is not available', 'BAD_REQUEST');
  if (vehicle.capacityKg < order.weightKg) {
    throw new AppError(400, `Vehicle capacity (${vehicle.capacityKg} kg) is insufficient for order weight (${order.weightKg} kg)`, 'BAD_REQUEST');
  }

  await order.update({
    vehicleId: vehicle.id,
    price,
    managerId: actor.id,
    status: ORDER_STATUS.VEHICLE_ASSIGNED,
  });

  return Order.findByPk(orderId, { include: ORDER_INCLUDE });
}

export async function supervisorAssignCourier(orderId, { courierId }, actor) {
  const order = await Order.findByPk(orderId);
  if (!order) throw new AppError(404, 'Order not found', 'NOT_FOUND');
  if (order.status !== ORDER_STATUS.VEHICLE_ASSIGNED) {
    throw new AppError(400, `Cannot assign courier when order status is '${order.status}' (must be 'Vehicle_Assigned')`, 'BAD_REQUEST');
  }

  const courier = await User.findOne({ where: { id: courierId, role: ROLES.COURIER } });
  if (!courier) throw new AppError(404, 'Courier user not found or role is not courier', 'NOT_FOUND');

  await order.update({
    courierId: courier.id,
    supervisorId: actor.id,
    status: ORDER_STATUS.ON_DELIVERY,
  });

  return Order.findByPk(orderId, { include: ORDER_INCLUDE });
}

export async function courierDeliverAcc(orderId, { courierProofUrl }, actor) {
  const order = await Order.findByPk(orderId);
  if (!order) throw new AppError(404, 'Order not found', 'NOT_FOUND');
  if (order.status !== ORDER_STATUS.ON_DELIVERY) {
    throw new AppError(400, `Cannot submit courier delivery ACC when status is '${order.status}' (must be 'On_Delivery')`, 'BAD_REQUEST');
  }
  if (order.courierId !== actor.id) {
    throw new AppError(403, 'You are not the assigned courier for this order', 'FORBIDDEN');
  }

  const dualComplete = order.isClientAcc === true;
  await order.update({
    isCourierAcc: true,
    courierProofUrl: courierProofUrl.trim(),
    status: dualComplete ? ORDER_STATUS.WAITING_VERIFICATION : ORDER_STATUS.ON_DELIVERY,
  });

  return {
    order: await Order.findByPk(orderId, { include: ORDER_INCLUDE }),
    dualComplete,
  };
}

export async function clientReceiveAcc(orderId, { clientProofUrl }, actor) {
  const order = await Order.findByPk(orderId);
  if (!order) throw new AppError(404, 'Order not found', 'NOT_FOUND');
  if (order.status !== ORDER_STATUS.ON_DELIVERY) {
    throw new AppError(400, `Cannot submit client receipt ACC when status is '${order.status}' (must be 'On_Delivery')`, 'BAD_REQUEST');
  }
  if (order.clientId !== actor.id) {
    throw new AppError(403, 'You are not the client who placed this order', 'FORBIDDEN');
  }

  const dualComplete = order.isCourierAcc === true;
  await order.update({
    isClientAcc: true,
    clientProofUrl: clientProofUrl.trim(),
    status: dualComplete ? ORDER_STATUS.WAITING_VERIFICATION : ORDER_STATUS.ON_DELIVERY,
  });

  return {
    order: await Order.findByPk(orderId, { include: ORDER_INCLUDE }),
    dualComplete,
  };
}

export async function supervisorVerifyAcc(orderId, actor) {
  const order = await Order.findByPk(orderId);
  if (!order) throw new AppError(404, 'Order not found', 'NOT_FOUND');
  if (order.status !== ORDER_STATUS.WAITING_VERIFICATION) {
    throw new AppError(400, `Cannot verify delivery when status is '${order.status}' (must be 'Waiting_Verification')`, 'BAD_REQUEST');
  }
  if (!order.isCourierAcc || !order.isClientAcc) {
    throw new AppError(400, 'Both courier and client delivery proofs are required before verification', 'BAD_REQUEST');
  }

  await order.update({
    isSupervisorAcc: true,
    supervisorId: actor.id,
    status: ORDER_STATUS.VERIFIED,
  });

  return Order.findByPk(orderId, { include: ORDER_INCLUDE });
}

export async function supervisorRejectAcc(orderId, { reason, target = 'both' }, actor) {
  const order = await Order.findByPk(orderId);
  if (!order) throw new AppError(404, 'Order not found', 'NOT_FOUND');
  if (order.status !== ORDER_STATUS.WAITING_VERIFICATION) {
    throw new AppError(400, `Cannot reject verification when status is '${order.status}' (must be 'Waiting_Verification')`, 'BAD_REQUEST');
  }

  const resetCourier = target === 'courier' || target === 'both';
  const resetClient = target === 'client' || target === 'both';
  const entry = `[Field Revision]: ${reason.trim()}`;
  const issueNotes = order.issueNotes ? `${order.issueNotes}\n${entry}` : entry;

  await order.update({
    status: ORDER_STATUS.ON_DELIVERY,
    isSupervisorAcc: false,
    isCourierAcc: resetCourier ? false : order.isCourierAcc,
    isClientAcc: resetClient ? false : order.isClientAcc,
    issueNotes,
    supervisorId: actor.id,
  });

  return Order.findByPk(orderId, { include: ORDER_INCLUDE });
}

export async function managerFinalizeAcc(orderId, actor) {
  const order = await Order.findByPk(orderId);
  if (!order) throw new AppError(404, 'Order not found', 'NOT_FOUND');
  if (order.status !== ORDER_STATUS.VERIFIED) {
    throw new AppError(400, `Cannot finalize expedition when status is '${order.status}' (must be 'Verified')`, 'BAD_REQUEST');
  }

  await order.update({
    isManagerFinalAcc: true,
    managerId: actor.id,
    status: ORDER_STATUS.COMPLETED,
  });

  return Order.findByPk(orderId, { include: ORDER_INCLUDE });
}

export async function getAnalytics() {
  const totalRevenue = (await Order.sum('price', { where: { status: ORDER_STATUS.COMPLETED } })) || 0;
  const totalCompleted = await Order.count({ where: { status: ORDER_STATUS.COMPLETED } });
  const totalActiveOrders = await Order.count({
    where: { status: { [Op.notIn]: [ORDER_STATUS.COMPLETED, ORDER_STATUS.CANCELLED] } },
  });

  const ordersByStatus = await Order.findAll({
    attributes: ['status', [sequelize.fn('COUNT', sequelize.col('id')), 'count']],
    group: ['status'],
  });

  const shipmentsPerVehicle = await Vehicle.findAll({
    attributes: ['id', 'name', 'type', [sequelize.fn('COUNT', sequelize.col('orders.id')), 'orderCount']],
    include: [{ model: Order, as: 'orders', attributes: [] }],
    group: ['Vehicle.id', 'Vehicle.name', 'Vehicle.type'],
  });

  return {
    totalRevenue,
    currency: 'IDR',
    totalCompleted,
    totalActiveOrders,
    ordersByStatus,
    shipmentsPerVehicle,
  };
}
