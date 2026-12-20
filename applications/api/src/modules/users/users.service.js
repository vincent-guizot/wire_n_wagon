import { Op } from 'sequelize';
import { User } from '../../database/sequelize.js';
import { AppError } from '../../common/contract/response.js';
import { buildPagination, parseSort, toOffsetLimit } from '../../common/pagination/pagination.js';
import { ROLES } from '../../constants/index.js';

const USER_ATTRIBUTES = ['id', 'username', 'email', 'role', 'createdAt', 'updatedAt'];

export async function listUsers(query) {
  const { page, limit, sort, q, role } = query;
  const where = {};
  if (role) where.role = role;
  if (q) {
    where[Op.or] = [
      { username: { [Op.like]: `%${q}%` } },
      { email: { [Op.like]: `%${q}%` } },
    ];
  }

  const { offset } = toOffsetLimit({ page, limit });
  const order = [parseSort(sort, ['createdAt', 'username', 'email', 'role'], 'createdAt')];

  const { count, rows } = await User.findAndCountAll({
    where,
    attributes: USER_ATTRIBUTES,
    order,
    limit,
    offset,
  });

  return { items: rows, pagination: buildPagination(count, page, limit) };
}

export async function createUser(data, actor) {
  const allowed = [ROLES.COURIER, ROLES.ADMIN, ROLES.SUPERVISOR, ROLES.MANAGER];
  if (actor.role === ROLES.OWNER) allowed.push(ROLES.OWNER, ROLES.CLIENT);

  if (!allowed.includes(data.role)) {
    throw new AppError(403, `Role '${actor.role}' cannot create accounts with role '${data.role}'`, 'FORBIDDEN');
  }

  const normalizedEmail = data.email.toLowerCase().trim();
  if (await User.findOne({ where: { username: data.username } })) {
    throw new AppError(409, 'Username already in use', 'CONFLICT');
  }
  if (await User.findOne({ where: { email: normalizedEmail } })) {
    throw new AppError(409, 'Email already in use', 'CONFLICT');
  }

  const created = await User.create({
    username: data.username,
    email: normalizedEmail,
    password: data.password,
    role: data.role,
  });

  return {
    id: created.id,
    username: created.username,
    email: created.email,
    role: created.role,
    createdAt: created.createdAt,
    updatedAt: created.updatedAt,
  };
}

export async function deleteUser(id, actor) {
  if (id === actor.id) {
    throw new AppError(400, 'Cannot delete your own active account', 'BAD_REQUEST');
  }
  const user = await User.findByPk(id);
  if (!user) throw new AppError(404, 'User not found', 'NOT_FOUND');
  await user.destroy();
  return null;
}
