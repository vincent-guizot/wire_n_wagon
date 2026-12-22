'use strict';

const fs = require('node:fs');
const path = require('node:path');
const Sequelize = require('sequelize');
const allConfig = require('../config/config.cjs');

const basename = path.basename(__filename);
const env = process.env.NODE_ENV || 'development';
const envConfig =
  process.env.DB_DIALECT === 'sqlite'
    ? allConfig.test
    : allConfig.resolvePostgresConfig({ mode: 'runtime', envName: env });

let sequelize;
if (process.env.DB_DIALECT === 'sqlite' || envConfig.dialect === 'sqlite') {
  sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: process.env.DB_STORAGE || envConfig.storage || ':memory:',
    logging: false,
  });
} else {
  sequelize = new Sequelize(envConfig.database, envConfig.username, envConfig.password, {
    host: envConfig.host,
    port: envConfig.port,
    dialect: envConfig.dialect || 'postgres',
    logging: false,
    ...(envConfig.dialectOptions ? { dialectOptions: envConfig.dialectOptions } : {}),
  });
}

const db = {};

fs.readdirSync(__dirname)
  .filter((file) => !file.startsWith('.') && file !== basename && file.endsWith('.cjs'))
  .forEach((file) => {
    const model = require(path.join(__dirname, file))(sequelize, Sequelize.DataTypes);
    db[model.name] = model;
  });

Object.keys(db).forEach((modelName) => {
  if (db[modelName].associate) {
    db[modelName].associate(db);
  }
});

db.sequelize = sequelize;
db.Sequelize = Sequelize;

module.exports = db;
