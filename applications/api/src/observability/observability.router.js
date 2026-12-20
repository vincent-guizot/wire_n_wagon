import { Router } from 'express';
import { AppError, sendSuccess } from '../common/contract/response.js';
import { asyncHandler } from '../common/middlewares/validate.js';
import { ADMIN_ROLES } from '../constants/index.js';

export function allowRoles(roles, resolveRole) {
  return (req) => {
    const role = resolveRole(req);
    if (!role) return 'UNAUTHENTICATED';
    return roles.includes(role) ? 'ALLOW' : 'FORBIDDEN';
  };
}

function requireAccess(access) {
  return async (req, _res, next) => {
    try {
      const decision = await access(req);
      if (decision === 'UNAUTHENTICATED') throw new AppError(401, 'Authentication required', 'UNAUTHORIZED');
      if (decision === 'FORBIDDEN') throw new AppError(403, 'Insufficient role', 'FORBIDDEN');
      next();
    } catch (err) {
      next(err);
    }
  };
}

export function createObservabilityRouter({
  name = 'Wire & Wagon',
  type = 'LOGISTICS_API',
  version = '2.0.0',
  checkDatabase,
  activitySources = [],
  access = allowRoles(ADMIN_ROLES, (req) => req.user?.role),
}) {
  if (typeof access !== 'function') throw new Error('`access` is required for observability router');
  const router = Router();
  const startedAt = Date.now();

  router.get('/health', asyncHandler(async (_req, res) => {
    let connected = true;
    try {
      await checkDatabase();
    } catch {
      connected = false;
    }
    return sendSuccess(res, {
      status: connected ? 'UP' : 'DOWN',
      application: name,
      database: connected ? 'CONNECTED' : 'DISCONNECTED',
      version,
      timestamp: new Date().toISOString(),
      uptime: Math.floor((Date.now() - startedAt) / 1000),
    });
  }));

  router.get('/version', (_req, res) => sendSuccess(res, {
    name,
    type,
    version,
    commit: process.env.GIT_COMMIT || 'local',
  }));

  router.get('/public', (_req, res) => sendSuccess(res, {
    name,
    environment: process.env.NODE_ENV || 'development',
    docsUrl: '/api/docs',
    serverTime: new Date().toISOString(),
  }));

  router.get('/monitoring', requireAccess(access), asyncHandler(async (_req, res) => {
    const t0 = Date.now();
    let status = 'CONNECTED';
    try {
      await checkDatabase();
    } catch {
      status = 'DISCONNECTED';
    }
    const latency = Date.now() - t0;
    const mem = process.memoryUsage();
    return sendSuccess(res, {
      application: name,
      node: {
        version: process.version,
        uptime: Math.floor(process.uptime()),
        platform: process.platform,
        environment: process.env.NODE_ENV || 'development',
      },
      memory: {
        rss: mem.rss,
        heapTotal: mem.heapTotal,
        heapUsed: mem.heapUsed,
        external: mem.external,
      },
      database: { status, latency },
      response: { generatedAt: new Date().toISOString() },
    });
  }));

  router.get('/activities', requireAccess(access), asyncHandler(async (_req, res) => {
    const collected = await Promise.all(activitySources.map((src) => src.collect(10).catch(() => [])));
    const merged = collected
      .flat()
      .map((item) => ({ ...item, application: name }))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 30);
    return sendSuccess(res, merged);
  }));

  return router;
}
