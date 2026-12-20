import express from 'express';
import cors from 'cors';
import swaggerUi from 'swagger-ui-express';
import { requestId } from './common/middlewares/request-id.js';
import { identify } from './common/middlewares/auth.js';
import { errorHandler, notFoundHandler } from './common/middlewares/error-handler.js';
import { loadEnv } from './common/config/env.js';
import { ADMIN_ROLES } from './constants/index.js';
import { pingDatabase } from './database/sequelize.js';
import { allowRoles, createObservabilityRouter } from './observability/observability.router.js';
import { buildOpenApi } from './docs/openapi.js';
import { createAuthRouter } from './modules/auth/auth.routes.js';
import { createUsersRouter } from './modules/users/users.routes.js';
import { createVehiclesRouter } from './modules/vehicles/vehicles.routes.js';
import { vehicleActivitySource } from './modules/vehicles/vehicles.service.js';
import { createOrdersRouter } from './modules/orders/orders.routes.js';
import { orderActivitySource } from './modules/orders/orders.service.js';
import { createAccRouter } from './modules/acc/acc.routes.js';

export function createApp({ env = loadEnv(), checkDatabase = pingDatabase } = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  const origins = env.CORS_ORIGIN.split(',').map((o) => o.trim()).filter(Boolean);
  app.use(requestId);
  app.use(cors({
    origin: origins.includes('*') ? true : origins,
    exposedHeaders: ['X-Request-Id'],
  }));
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));

  if (env.SWAGGER_ENABLED) {
    const openApiDoc = buildOpenApi({ name: env.APP_NAME, version: env.APP_VERSION });
    app.get('/api/docs.json', (_req, res) => res.json(openApiDoc));
    app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openApiDoc));
  }

  app.use('/api', identify(env.JWT_SECRET));
  app.use('/api', createObservabilityRouter({
    name: env.APP_NAME,
    type: 'LOGISTICS_API',
    version: env.APP_VERSION,
    checkDatabase,
    activitySources: [orderActivitySource, vehicleActivitySource],
    access: allowRoles(ADMIN_ROLES, (req) => req.user?.role),
  }));

  app.use('/api/auth', createAuthRouter(env));
  app.use('/api/users', createUsersRouter(env));
  app.use('/api/vehicles', createVehiclesRouter(env));
  app.use('/api/orders', createOrdersRouter(env));
  app.use('/api/acc', createAccRouter(env));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

export default createApp;
