const fs = require('node:fs');
const path = require('node:path');
const dotenv = require('dotenv');

const root = path.resolve(__dirname, '..');
const nodeEnv = process.env.NODE_ENV || 'development';
const envFiles = nodeEnv === 'test' ? ['.env.test'] : ['.env.local', `.env.${nodeEnv}`, '.env'];
for (const filename of envFiles) {
  const full = path.join(root, filename);
  if (fs.existsSync(full)) dotenv.config({ path: full, override: false });
}

function shouldUseSsl(url) {
  if (!url) return false;
  if (process.env.DB_SSL === 'false') return false;
  if (process.env.DB_SSL === 'true') return true;
  return /neon\.tech|sslmode=require/i.test(url) || !/localhost|127\.0\.0\.1|@db:/i.test(url);
}

function parseUrlConfig(rawUrl) {
  const parsed = new URL(rawUrl);
  return {
    username: decodeURIComponent(parsed.username),
    password: decodeURIComponent(parsed.password),
    database: parsed.pathname.replace(/^\//, ''),
    host: parsed.hostname,
    port: Number(parsed.port || 5432),
    dialect: 'postgres',
    logging: false,
    ...(shouldUseSsl(rawUrl) ? { dialectOptions: { ssl: { require: true, rejectUnauthorized: false } } } : {}),
  };
}

function buildPostgresConfig(urlKey) {
  const url = process.env[urlKey] || process.env.DIRECT_URL || process.env.DATABASE_URL;
  if (url) return parseUrlConfig(url);
  return {
    username: process.env.DB_USERNAME || 'postgres',
    password: process.env.DB_PASSWORD || 'admin',
    database: process.env.DB_NAME || `wire_n_wagon_${nodeEnv}`,
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 1000),
    dialect: 'postgres',
    logging: false,
  };
}

module.exports = {
  development: buildPostgresConfig('DIRECT_URL'),
  test: process.env.DB_DIALECT === 'sqlite'
    ? {
        dialect: 'sqlite',
        storage: process.env.DB_STORAGE || ':memory:',
        logging: false,
      }
    : buildPostgresConfig('DIRECT_URL'),
  staging: buildPostgresConfig('DIRECT_URL'),
  production: buildPostgresConfig('DIRECT_URL'),
};
