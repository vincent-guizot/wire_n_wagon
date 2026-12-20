'use strict';

const fs = require('node:fs');
const path = require('node:path');
const Sequelize = require('sequelize');
const allConfig = require('../config/config.cjs');

const basename = path.basename(__filename);
const env = process.env.NODE_ENV || 'development';
const envConfig = allConfig[env] || allConfig.development;

function shouldUseSsl(url) {
  if (!url) return false;
  if (process.env.DB_SSL === 'false') return false;
  if (process.env.DB_SSL === 'true') return true;
  return /neon\.tech|sslmode=require/i.test(url) || !/localhost|127\.0\.0\.1|@db:/i.test(url);
}

let sequelize;
if (process.env.DB_DIALECT === 'sqlite' || envConfig.dialect === 'sqlite') {
  sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: process.env.DB_STORAGE || envConfig.storage || ':memory:',
    logging: false,
  });
} else if (process.env.DATABASE_URL) {
  const url = process.env.DATABASE_URL;
  sequelize = new Sequelize(url, {
    dialect: 'postgres',
    logging: false,
    ...(shouldUseSsl(url) ? { dialectOptions: { ssl: { require: true, rejectUnauthorized: false } } } : {}),
  });
} else if (envConfig.url) {
  sequelize = new Sequelize(envConfig.url, {
    dialect: envConfig.dialect || 'postgres',
    logging: false,
    ...(envConfig.dialectOptions ? { dialectOptions: envConfig.dialectOptions } : {}),
  });
} else {
  sequelize = new Sequelize(envConfig.database, envConfig.username, envConfig.password, {
    host: envConfig.host,
    port: envConfig.port,
    dialect: envConfig.dialect || 'postgres',
    logging: false,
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
