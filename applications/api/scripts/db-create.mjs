import { createRequire } from 'node:module';
import pg from 'pg';

const require = createRequire(import.meta.url);
const allConfig = require('../config/config.cjs');

const nodeEnv = process.env.NODE_ENV || 'development';
if (process.env.DB_DIALECT === 'sqlite') {
  console.log('[db:create] Skipped (SQLite detected).');
  process.exit(0);
}

const cfg = allConfig.resolvePostgresConfig({ mode: 'cli', envName: nodeEnv });

if (process.env.SKIP_DB_CREATE === 'true' || cfg.isNeon) {
  const reason = cfg.isNeon ? 'Neon cloud PostgreSQL detected' : 'SKIP_DB_CREATE=true';
  console.log(`[db:create] Skipped (${reason}). Using database "${cfg.database}".`);
  process.exit(0);
}

const client = new pg.Client({
  host: cfg.host,
  port: cfg.port,
  user: cfg.username,
  password: cfg.password,
  database: 'postgres',
  ...(cfg.dialectOptions?.ssl ? { ssl: { rejectUnauthorized: false } } : {}),
});

await client.connect();
try {
  const exists = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [cfg.database]);
  if (exists.rowCount === 0) {
    await client.query(`CREATE DATABASE "${String(cfg.database).replace(/"/g, '""')}"`);
    console.log(`[db:create] Created database "${cfg.database}" on ${cfg.host}:${cfg.port}.`);
  } else {
    console.log(`[db:create] Database "${cfg.database}" already exists on ${cfg.host}:${cfg.port}.`);
  }
} finally {
  await client.end();
}
