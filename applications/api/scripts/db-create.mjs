import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import pg from 'pg';

const root = path.resolve(process.cwd());
const nodeEnv = process.env.NODE_ENV || 'development';
const envFiles = nodeEnv === 'test' ? ['.env.test'] : ['.env.local', `.env.${nodeEnv}`, '.env'];
for (const filename of envFiles) {
  const full = path.join(root, filename);
  if (fs.existsSync(full)) dotenv.config({ path: full, override: false });
}

const rawUrl = process.env.DIRECT_URL || process.env.DATABASE_URL || '';
if (process.env.SKIP_DB_CREATE === 'true' || /\.neon\.tech/i.test(rawUrl) || process.env.DB_DIALECT === 'sqlite') {
  console.log('[db:create] Skipped (Neon cloud or SQLite detected).');
  process.exit(0);
}

let dbName;
let adminConfig;
if (rawUrl) {
  const parsed = new URL(rawUrl);
  dbName = parsed.pathname.replace(/^\//, '');
  const adminUrl = new URL(rawUrl);
  adminUrl.pathname = '/postgres';
  adminConfig = { connectionString: adminUrl.toString() };
} else {
  dbName = process.env.DB_NAME || `wire_n_wagon_${nodeEnv}`;
  adminConfig = {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 1000),
    user: process.env.DB_USERNAME || 'postgres',
    password: process.env.DB_PASSWORD || 'admin',
    database: 'postgres',
  };
}

const client = new pg.Client(adminConfig);
await client.connect();
try {
  const exists = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [dbName]);
  if (exists.rowCount === 0) {
    await client.query(`CREATE DATABASE "${dbName.replace(/"/g, '""')}"`);
    console.log(`[db:create] Created database "${dbName}".`);
  } else {
    console.log(`[db:create] Database "${dbName}" already exists.`);
  }
} finally {
  await client.end();
}
