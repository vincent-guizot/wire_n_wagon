import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import { z } from 'zod';

const root = path.resolve(process.cwd());

export function loadDotenvFiles(nodeEnv = process.env.NODE_ENV || 'development') {
  const candidates = nodeEnv === 'test' ? ['.env.test'] : ['.env.local', `.env.${nodeEnv}`, '.env'];
  for (const filename of candidates) {
    const full = path.join(root, filename);
    if (fs.existsSync(full)) dotenv.config({ path: full, override: false });
  }
}

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'staging', 'production']).default('development'),
  APP_NAME: z.string().default('Wire & Wagon'),
  APP_VERSION: z.string().default('2.0.0'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3550),
  CORS_ORIGIN: z.string().default('http://localhost:5050,http://localhost:5173'),
  DATABASE_URL: z.string().optional(),
  DIRECT_URL: z.string().optional(),
  NEON_DATABASE_URL: z.string().optional(),
  NEON_DIRECT_URL: z.string().optional(),
  TEST_DATABASE_URL: z.string().optional(),
  DB_HOST: z.string().optional(),
  DB_PORT: z.string().optional(),
  DB_USERNAME: z.string().optional(),
  DB_USER: z.string().optional(),
  DB_PASSWORD: z.string().optional(),
  DB_PASS: z.string().optional(),
  DB_NAME: z.string().optional(),
  DB_SSL: z.string().optional(),
  SKIP_DB_CREATE: z.string().optional(),
  DB_DIALECT: z.string().optional(),
  DB_STORAGE: z.string().optional(),
  JWT_SECRET: z.string().min(16).default('wire-n-wagon-local-dev-secret-change-me-32chars'),
  JWT_REFRESH_SECRET: z.string().optional(),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
  AI_ENABLED: z.string().default('false'),
  AI_PROVIDER: z.string().default(''),
  AI_MODEL: z.string().default(''),
  AI_TIMEOUT_MS: z.coerce.number().int().positive().default(30000),
  GEMINI_API_KEY: z.string().default(''),
  OPENAI_API_KEY: z.string().default(''),
  ANTHROPIC_API_KEY: z.string().default(''),
  OLLAMA_BASE_URL: z.string().default(''),
  OLLAMA_MODEL: z.string().default(''),
  SWAGGER_ENABLED: z.string().default('true'),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
});

export function loadEnv(source = process.env) {
  loadDotenvFiles(source.NODE_ENV || 'development');
  const parsed = envSchema.safeParse(source);
  if (!parsed.success) {
    const details = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    throw new Error(`Invalid environment configuration: ${details}`);
  }
  const data = parsed.data;
  return {
    ...data,
    JWT_REFRESH_SECRET: data.JWT_REFRESH_SECRET?.trim() || `${data.JWT_SECRET}_refresh`,
    AI_ENABLED: data.AI_ENABLED === 'true',
    SWAGGER_ENABLED: data.SWAGGER_ENABLED !== 'false',
  };
}
