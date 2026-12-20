import db from '../../models/index.cjs';

export const { sequelize, Sequelize, User, Vehicle, Order } = db;

export async function pingDatabase() {
  await sequelize.authenticate();
}

export default db;
