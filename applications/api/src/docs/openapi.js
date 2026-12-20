const envelope = (data, extra = {}) => ({
  type: 'object',
  properties: {
    success: { type: 'boolean' },
    message: { type: 'string' },
    data,
    meta: { type: 'object', nullable: true, ...extra.meta },
    error: { $ref: '#/components/schemas/Error' },
    requestId: { type: 'string' },
  },
});

const ok = (description, data = { type: 'object' }, extra) => ({
  description,
  content: { 'application/json': { schema: envelope(data, extra) } },
});

const err = (codes) =>
  Object.fromEntries(
    codes.map((c) => [
      c,
      {
        description: { 400: 'VALIDATION_ERROR', 401: 'UNAUTHORIZED', 403: 'FORBIDDEN', 404: 'NOT_FOUND', 409: 'CONFLICT' }[c] || 'ERROR',
        content: { 'application/json': { schema: envelope({ nullable: true }) } },
      },
    ]),
  );

const secured = [{ bearer: [] }];
const idParam = [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }];
const orderIdParam = [{ name: 'orderId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }];
const listParams = ['page', 'limit', 'sort', 'q'].map((name) => ({
  name,
  in: 'query',
  schema: { type: name === 'page' || name === 'limit' ? 'integer' : 'string' },
}));
const paginated = { meta: { properties: { pagination: { $ref: '#/components/schemas/Pagination' } } } };

export function buildOpenApi({ name = 'Wire & Wagon', version = '2.0.0' } = {}) {
  return {
    openapi: '3.0.3',
    info: {
      title: `${name} API`,
      version,
      description: '1900s Logistics & Expedition Management API. Standard 6-key response envelope.',
    },
    servers: [{ url: '/api' }],
    components: {
      securitySchemes: { bearer: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
      schemas: {
        Error: { type: 'object', nullable: true, properties: { code: { type: 'string' }, details: { type: 'array', items: {} } } },
        Pagination: {
          type: 'object',
          properties: {
            page: { type: 'integer' },
            limit: { type: 'integer' },
            total: { type: 'integer' },
            totalPages: { type: 'integer' },
            hasNextPage: { type: 'boolean' },
            hasPrevPage: { type: 'boolean' },
          },
        },
      },
    },
    paths: {
      '/health': { get: { tags: ['Observability'], summary: 'Health check', responses: { 200: ok('Health status') } } },
      '/version': { get: { tags: ['Observability'], summary: 'API version', responses: { 200: ok('Version info') } } },
      '/public': { get: { tags: ['Observability'], summary: 'Public metadata', responses: { 200: ok('Public info') } } },
      '/monitoring': { get: { tags: ['Observability'], summary: 'Monitoring (owner, admin)', security: secured, responses: { 200: ok('Metrics'), ...err([401, 403]) } } },
      '/activities': { get: { tags: ['Observability'], summary: 'Recent activities (owner, admin)', security: secured, responses: { 200: ok('Activities', { type: 'array', items: { type: 'object' } }), ...err([401, 403]) } } },
      '/auth/register': { post: { tags: ['Auth'], summary: 'Register client account', responses: { 201: ok('Registered session'), ...err([400, 409]) } } },
      '/auth/login': { post: { tags: ['Auth'], summary: 'Sign in with email or username', responses: { 200: ok('Session tokens'), ...err([400, 401]) } } },
      '/auth/refresh': { post: { tags: ['Auth'], summary: 'Refresh access token', responses: { 200: ok('New access token'), ...err([400, 401]) } } },
      '/auth/me': { get: { tags: ['Auth'], summary: 'Current signed-in user', security: secured, responses: { 200: ok('User profile'), ...err([401]) } } },
      '/users': {
        get: { tags: ['Users'], summary: 'List users (paginated)', security: secured, parameters: listParams, responses: { 200: ok('Users', { type: 'array', items: { type: 'object' } }, paginated), ...err([401, 403]) } },
        post: { tags: ['Users'], summary: 'Create user account', security: secured, responses: { 201: ok('Created user'), ...err([400, 401, 403, 409]) } },
      },
      '/users/{id}': { delete: { tags: ['Users'], summary: 'Delete user (owner)', security: secured, parameters: idParam, responses: { 200: ok('Deleted', { nullable: true }), ...err([400, 401, 403, 404]) } } },
      '/vehicles': {
        get: { tags: ['Vehicles'], summary: 'List fleet vehicles (public, paginated)', parameters: listParams, responses: { 200: ok('Vehicles', { type: 'array', items: { type: 'object' } }, paginated) } },
        post: { tags: ['Vehicles'], summary: 'Create vehicle (manager, owner)', security: secured, responses: { 201: ok('Created vehicle'), ...err([400, 401, 403]) } },
      },
      '/vehicles/{id}': {
        patch: { tags: ['Vehicles'], summary: 'Update vehicle (manager, owner)', security: secured, parameters: idParam, responses: { 200: ok('Updated vehicle'), ...err([400, 401, 403, 404]) } },
        delete: { tags: ['Vehicles'], summary: 'Delete vehicle (owner)', security: secured, parameters: idParam, responses: { 200: ok('Deleted', { nullable: true }), ...err([401, 403, 404]) } },
      },
      '/orders/track/{receiptNumber}': { get: { tags: ['Orders'], summary: 'Public waybill tracking (no personal data)', responses: { 200: ok('Public manifest'), ...err([400, 404]) } } },
      '/orders': {
        get: { tags: ['Orders'], summary: 'List orders (role-scoped, paginated)', security: secured, parameters: listParams, responses: { 200: ok('Orders', { type: 'array', items: { type: 'object' } }, paginated), ...err([401]) } },
        post: { tags: ['Orders'], summary: 'Create order (client)', security: secured, responses: { 201: ok('Created order'), ...err([400, 401, 403]) } },
      },
      '/orders/{id}': { get: { tags: ['Orders'], summary: 'Order details', security: secured, parameters: idParam, responses: { 200: ok('Order'), ...err([401, 403, 404]) } } },
      '/orders/{id}/verify-payment': { patch: { tags: ['Orders'], summary: 'Verify payment (admin)', security: secured, parameters: idParam, responses: { 200: ok('Updated order'), ...err([400, 401, 403, 404]) } } },
      '/orders/{id}/issue': { patch: { tags: ['Orders'], summary: 'Update issue notes (admin)', security: secured, parameters: idParam, responses: { 200: ok('Updated order'), ...err([400, 401, 403, 404]) } } },
      '/orders/{id}/incident': { patch: { tags: ['Orders'], summary: 'Report route incident (courier, admin)', security: secured, parameters: idParam, responses: { 200: ok('Updated order'), ...err([400, 401, 403, 404]) } } },
      '/orders/{id}/cancel': { patch: { tags: ['Orders'], summary: 'Cancel pending order (client, admin)', security: secured, parameters: idParam, responses: { 200: ok('Updated order'), ...err([400, 401, 403, 404]) } } },
      '/acc/analytics': { get: { tags: ['ACC'], summary: 'Analytics summary (owner, manager)', security: secured, responses: { 200: ok('Analytics'), ...err([401, 403]) } } },
      '/acc/{orderId}/manager-vehicle': { patch: { tags: ['ACC'], summary: 'Assign vehicle & tariff (manager)', security: secured, parameters: orderIdParam, responses: { 200: ok('Updated order'), ...err([400, 401, 403, 404]) } } },
      '/acc/{orderId}/supervisor-assign': { patch: { tags: ['ACC'], summary: 'Assign courier (supervisor)', security: secured, parameters: orderIdParam, responses: { 200: ok('Updated order'), ...err([400, 401, 403, 404]) } } },
      '/acc/{orderId}/courier-deliver': { patch: { tags: ['ACC'], summary: 'Courier proof ACC (courier)', security: secured, parameters: orderIdParam, responses: { 200: ok('Updated order'), ...err([400, 401, 403, 404]) } } },
      '/acc/{orderId}/client-receive': { patch: { tags: ['ACC'], summary: 'Client proof ACC (client)', security: secured, parameters: orderIdParam, responses: { 200: ok('Updated order'), ...err([400, 401, 403, 404]) } } },
      '/acc/{orderId}/supervisor-verify': { patch: { tags: ['ACC'], summary: 'Verify dual proof (supervisor)', security: secured, parameters: orderIdParam, responses: { 200: ok('Updated order'), ...err([400, 401, 403, 404]) } } },
      '/acc/{orderId}/supervisor-reject': { patch: { tags: ['ACC'], summary: 'Reject proof & request revision (supervisor)', security: secured, parameters: orderIdParam, responses: { 200: ok('Updated order'), ...err([400, 401, 403, 404]) } } },
      '/acc/{orderId}/manager-finalize': { patch: { tags: ['ACC'], summary: 'Finalize expedition (manager)', security: secured, parameters: orderIdParam, responses: { 200: ok('Updated order'), ...err([400, 401, 403, 404]) } } },
    },
  };
}
