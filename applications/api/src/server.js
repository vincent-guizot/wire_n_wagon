import { loadEnv } from './common/config/env.js';
import { createApp } from './app.js';

const env = loadEnv();
const app = createApp({ env });

app.listen(env.PORT, () => {
  console.log(`[${env.APP_NAME} API] Listening on http://localhost:${env.PORT}/api (Swagger: /api/docs)`);
});
