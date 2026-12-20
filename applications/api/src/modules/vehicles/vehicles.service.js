import { Op } from 'sequelize';
import { Vehicle } from '../../database/sequelize.js';
import { AppError } from '../../common/contract/response.js';
import { buildPagination, parseSort, toOffsetLimit } from '../../common/pagination/pagination.js';

export async function listVehicles(query) {
  const { page, limit, sort, q, available } = query;
  const where = {};
  if (available !== undefined) where.isAvailable = available === 'true';
  if (q) {
    where[Op.or] = [
      { name: { [Op.like]: `%${q}%` } },
      { type: { [Op.like]: `%${q}%` } },
    ];
  }

  const { offset } = toOffsetLimit({ page, limit });
  const order = [parseSort(sort, ['createdAt', 'name', 'capacityKg', 'costPerKm'], 'createdAt')];

  const { count, rows } = await Vehicle.findAndCountAll({ where, order, limit, offset });
  return { items: rows, pagination: buildPagination(count, page, limit) };
}

export async function createVehicle(data) {
  return Vehicle.create({
    name: data.name,
    type: data.type,
    capacityKg: data.capacityKg,
    costPerKm: data.costPerKm,
    isAvailable: data.isAvailable ?? true,
  });
}

export async function updateVehicle(id, data) {
  const vehicle = await Vehicle.findByPk(id);
  if (!vehicle) throw new AppError(404, 'Vehicle not found', 'NOT_FOUND');

  await vehicle.update(data);
  return vehicle;
}

export async function deleteVehicle(id) {
  const vehicle = await Vehicle.findByPk(id);
  if (!vehicle) throw new AppError(404, 'Vehicle not found', 'NOT_FOUND');
  await vehicle.destroy();
  return null;
}

export const vehicleActivitySource = {
  async collect(limit = 5) {
    const rows = await Vehicle.findAll({ order: [['createdAt', 'DESC']], limit });
    return rows.map((v) => ({
      id: `vehicle-${v.id}`,
      type: 'VEHICLE_REGISTERED',
      entity: 'Vehicle',
      title: v.name,
      description: `${v.type} (${v.capacityKg} kg)`,
      createdAt: v.createdAt instanceof Date ? v.createdAt.toISOString() : v.createdAt,
    }));
  },
};
