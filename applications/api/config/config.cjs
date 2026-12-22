'use strict';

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

function isPlaceholderUrl(raw) {
  return /<[^>]+>|ep-xxx|your[_-]neon|user:password@host/i.test(raw);
}

function parseValidPgUrl(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || isPlaceholderUrl(trimmed)) return null;
  try {
    const parsed = new URL(trimmed);
    if (!/^postgres(ql)?:$/i.test(parsed.protocol) || !parsed.hostname) return null;
    return { url: trimmed, parsed };
  } catch {
    return null;
  }
}

function pickValidPgUrl(...candidates) {
  for (const candidate of candidates) {
    const hit = parseValidPgUrl(candidate);
    if (hit) return hit;
  }
  return null;
}

function shouldUseSsl(url, hostname = '') {
  if (process.env.DB_SSL === 'false') return false;
  if (process.env.DB_SSL === 'true') return true;
  if (/\.neon\.tech$/i.test(hostname)) return true;
  if (!url) return false;
  return /neon\.tech|sslmode=require/i.test(url) || !/localhost|127\.0\.0\.1|@db:/i.test(url);
}

function resolvePostgresConfig({ mode = 'cli', envName = nodeEnv, envSource = process.env } = {}) {
  const isTestEnv = envName === 'test';
  const candidates = isTestEnv
    ? [envSource.TEST_DATABASE_URL, envSource.DIRECT_URL, envSource.DATABASE_URL]
    : mode === 'runtime'
      ? [
          envSource.NEON_DATABASE_URL,
          envSource.NEON_DIRECT_URL,
          envSource.DATABASE_URL,
          envSource.DIRECT_URL,
        ]
      : [
          envSource.NEON_DIRECT_URL,
          envSource.NEON_DATABASE_URL,
          envSource.DIRECT_URL,
          envSource.DATABASE_URL,
        ];

  const picked = pickValidPgUrl(...candidates);
  const fallbackUser = envSource.DB_USERNAME || envSource.DB_USER || 'postgres';
  const fallbackPass =
    envSource.DB_PASSWORD !== undefined
      ? envSource.DB_PASSWORD
      : envSource.DB_PASS !== undefined
        ? envSource.DB_PASS
        : 'admin';
  const fallbackDb = envSource.DB_NAME || `wire_n_wagon_${envName}`;
  const fallbackHost = envSource.DB_HOST || 'localhost';
  const fallbackPort = Number(envSource.DB_PORT || 1000);

  if (picked) {
    const { url, parsed } = picked;
    const host = parsed.hostname || fallbackHost;
    const port = Number(parsed.port || 5432);
    const database = decodeURIComponent(parsed.pathname.replace(/^\//, '') || fallbackDb);
    const username = decodeURIComponent(parsed.username || fallbackUser);
    const password = decodeURIComponent(parsed.password || fallbackPass);
    const ssl = shouldUseSsl(url, host);
    const isNeon = /\.neon\.tech$/i.test(host) || /\.neon\.tech/i.test(url);

    return {
      url,
      username,
      password,
      database,
      host,
      port,
      dialect: 'postgres',
      logging: false,
      isNeon,
      ...(ssl ? { dialectOptions: { ssl: { require: true, rejectUnauthorized: false } } } : {}),
    };
  }

  // Fallback otomatis ke PostgreSQL 17 lokal ketika Neon / URL env kosong atau belum diisi
  const ssl = envSource.DB_SSL === 'true';
  return {
    url: '',
    username: fallbackUser,
    password: fallbackPass,
    database: fallbackDb,
    host: fallbackHost,
    port: fallbackPort,
    dialect: 'postgres',
    logging: false,
    isNeon: false,
    ...(ssl ? { dialectOptions: { ssl: { require: true, rejectUnauthorized: false } } } : {}),
  };
}

module.exports = {
  development: resolvePostgresConfig({ mode: 'cli', envName: 'development' }),
  test:
    process.env.DB_DIALECT === 'sqlite'
      ? {
          dialect: 'sqlite',
          storage: process.env.DB_STORAGE || ':memory:',
          logging: false,
        }
      : resolvePostgresConfig({ mode: 'cli', envName: 'test' }),
  staging: resolvePostgresConfig({ mode: 'cli', envName: 'staging' }),
  production: resolvePostgresConfig({ mode: 'cli', envName: 'production' }),
  parseValidPgUrl,
  pickValidPgUrl,
  resolvePostgresConfig,
};
