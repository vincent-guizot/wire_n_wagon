import { ALL_ROLES, ORDER_STATUS, ROUTE_TYPES } from '../constants/index.js';

const envelope = (data, { message = 'Request processed successfully', meta } = {}) => ({
  type: 'object',
  required: ['success', 'message', 'data', 'meta', 'error', 'requestId'],
  properties: {
    success: { type: 'boolean', example: true },
    message: { type: 'string', example: message },
    data,
    meta: meta || { type: 'object', nullable: true, example: null },
    error: { type: 'object', nullable: true, example: null },
    requestId: { type: 'string', nullable: true, example: 'req_9c3f1f6a-8c2d-4c87-a088-58cb85a31099' },
  },
});

const ok = (description, data, opts = {}) => ({
  description,
  content: { 'application/json': { schema: envelope(data, opts) } },
});

const jsonBody = (schemaRef, required = true) => ({
  required,
  content: {
    'application/json': {
      schema: typeof schemaRef === 'string' ? { $ref: `#/components/schemas/${schemaRef}` } : schemaRef,
    },
  },
});

const err = (codes) =>
  Object.fromEntries(
    codes.map((c) => [
      c,
      {
        description:
          {
            400: 'VALIDATION_ERROR or BAD_REQUEST',
            401: 'UNAUTHORIZED — Missing, invalid, or expired JWT token',
            403: 'FORBIDDEN — Insufficient role or ownership permissions',
            404: 'NOT_FOUND — Requested resource not found',
            409: 'CONFLICT — Duplicate unique resource',
          }[c] || 'ERROR',
        content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorEnvelope' } } },
      },
    ]),
  );

const secured = [{ bearer: [] }];
const idParam = [
  { name: 'id', in: 'path', required: true, description: 'Resource UUID', schema: { type: 'string', format: 'uuid' } },
];
const orderIdParam = [
  { name: 'orderId', in: 'path', required: true, description: 'Order UUID', schema: { type: 'string', format: 'uuid' } },
];
const receiptParam = [
  {
    name: 'receiptNumber',
    in: 'path',
    required: true,
    description: 'Waybill receipt number (e.g., WW-1900-100001)',
    schema: { type: 'string', example: 'WW-1900-100001' },
  },
];

const listParams = [
  { name: 'page', in: 'query', required: false, schema: { type: 'integer', minimum: 1, default: 1 } },
  { name: 'limit', in: 'query', required: false, schema: { type: 'integer', minimum: 1, maximum: 100, default: 20 } },
  { name: 'sort', in: 'query', required: false, schema: { type: 'string', example: '-createdAt' } },
  { name: 'q', in: 'query', required: false, schema: { type: 'string' } },
];

const paginatedMeta = {
  type: 'object',
  properties: {
    pagination: { $ref: '#/components/schemas/Pagination' },
  },
};

export function buildOpenApi({ name = 'Wire & Wagon', version = '2.0.0' } = {}) {
  return {
    openapi: '3.0.3',
    info: {
      title: `${name} API`,
      version,
      description:
        '1900s Logistics & Expedition Management API. Complete request/response schemas with the standardized 6-key response envelope (`success`, `message`, `data`, `meta`, `error`, `requestId`), UUID primary keys, dual-proof ACC workflow, and role-based access control.',
    },
    servers: [{ url: '/api', description: 'API Base Path' }],
    tags: [
      { name: 'Observability', description: 'Health, version, public metadata, admin monitoring & recent activities' },
      { name: 'Auth', description: 'Registration, login, token refresh & current signed-in user' },
      { name: 'Users', description: 'User & staff directory management' },
      { name: 'Vehicles', description: 'Expedition fleet management (Steam Train, Stagecoach, Cargo Ship, etc.)' },
      { name: 'Orders', description: 'Expedition waybill orders, public tracking, payment verification & incidents' },
      { name: 'ACC', description: 'Multi-role expedition approval chain (Manager, Supervisor, Courier, Client) & Analytics' },
    ],
    components: {
      securitySchemes: {
        bearer: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Paste JWT accessToken obtained from POST /api/auth/login',
        },
      },
      schemas: {
        Error: {
          type: 'object',
          nullable: true,
          required: ['code'],
          properties: {
            code: {
              type: 'string',
              enum: [
                'VALIDATION_ERROR',
                'BAD_REQUEST',
                'UNAUTHORIZED',
                'FORBIDDEN',
                'NOT_FOUND',
                'CONFLICT',
                'PAYLOAD_TOO_LARGE',
                'UNPROCESSABLE',
                'RATE_LIMITED',
                'INTERNAL_ERROR',
              ],
              example: 'VALIDATION_ERROR',
            },
            details: {
              type: 'array',
              items: {
                oneOf: [
                  {
                    type: 'object',
                    properties: {
                      path: { type: 'string' },
                      message: { type: 'string' },
                    },
                  },
                  { type: 'string' },
                ],
              },
            },
          },
        },
        ErrorEnvelope: {
          type: 'object',
          required: ['success', 'message', 'data', 'meta', 'error', 'requestId'],
          properties: {
            success: { type: 'boolean', example: false },
            message: { type: 'string', example: 'Validation failed' },
            data: { nullable: true, example: null },
            meta: { nullable: true, example: null },
            error: { $ref: '#/components/schemas/Error' },
            requestId: { type: 'string', nullable: true, example: 'req_9c3f1f6a-8c2d-4c87-a088-58cb85a31099' },
          },
        },
        Pagination: {
          type: 'object',
          required: ['page', 'limit', 'total', 'totalPages', 'hasNextPage', 'hasPrevPage'],
          properties: {
            page: { type: 'integer', example: 1 },
            limit: { type: 'integer', example: 20 },
            total: { type: 'integer', example: 15 },
            totalPages: { type: 'integer', example: 1 },
            hasNextPage: { type: 'boolean', example: false },
            hasPrevPage: { type: 'boolean', example: false },
          },
        },
        UserBrief: {
          type: 'object',
          nullable: true,
          properties: {
            id: { type: 'string', format: 'uuid' },
            username: { type: 'string', example: 'dino_client' },
            email: { type: 'string', format: 'email', example: 'dino@mail.com' },
          },
        },
        User: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid', example: '11111111-1111-4111-8111-111111111101' },
            username: { type: 'string', example: 'vincent_owner' },
            email: { type: 'string', format: 'email', example: 'vincent@owner.com' },
            role: { type: 'string', enum: ALL_ROLES, example: 'owner' },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
          },
        },
        AuthSession: {
          type: 'object',
          properties: {
            accessToken: { type: 'string', example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' },
            refreshToken: { type: 'string', example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' },
            expiresIn: { type: 'integer', example: 900, description: 'Access token TTL in seconds' },
            user: { $ref: '#/components/schemas/User' },
          },
        },
        RefreshResponse: {
          type: 'object',
          required: ['accessToken', 'expiresIn'],
          properties: {
            accessToken: { type: 'string', example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' },
            expiresIn: { type: 'integer', example: 900, description: 'Access token TTL in seconds' },
          },
        },
        RegisterRequest: {
          type: 'object',
          required: ['username', 'email', 'password'],
          properties: {
            username: { type: 'string', minLength: 2, maxLength: 100, example: 'arthur_merchant' },
            email: { type: 'string', format: 'email', example: 'arthur@mail.com' },
            password: { type: 'string', minLength: 3, maxLength: 100, example: '123' },
          },
        },
        LoginRequest: {
          type: 'object',
          required: ['password'],
          properties: {
            email: { type: 'string', example: 'vincent@owner.com', description: 'Email address or username' },
            username: { type: 'string', example: 'vincent_owner', description: 'Optional alternative to email' },
            password: { type: 'string', example: '123' },
          },
        },
        RefreshRequest: {
          type: 'object',
          required: ['refreshToken'],
          properties: {
            refreshToken: { type: 'string', example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' },
          },
        },
        CreateUserRequest: {
          type: 'object',
          required: ['username', 'email', 'password', 'role'],
          properties: {
            username: { type: 'string', minLength: 2, maxLength: 100, example: 'new_courier' },
            email: { type: 'string', format: 'email', example: 'courier2@mail.com' },
            password: { type: 'string', minLength: 3, maxLength: 100, example: '123' },
            role: { type: 'string', enum: ALL_ROLES, example: 'courier' },
          },
        },
        VehicleBrief: {
          type: 'object',
          nullable: true,
          properties: {
            id: { type: 'string', format: 'uuid', example: '22222222-2222-4222-8222-222222222201' },
            name: { type: 'string', example: 'Iron Horse Express #04' },
            type: { type: 'string', example: 'Steam Train' },
            capacityKg: { type: 'integer', example: 2500 },
            costPerKm: { type: 'integer', example: 1500 },
            isAvailable: { type: 'boolean', example: true },
          },
        },
        PublicVehicleBrief: {
          type: 'object',
          nullable: true,
          properties: {
            id: { type: 'string', format: 'uuid', example: '22222222-2222-4222-8222-222222222201' },
            name: { type: 'string', example: 'Iron Horse Express #04' },
            type: { type: 'string', example: 'Steam Train' },
            capacityKg: { type: 'integer', example: 2500 },
            costPerKm: { type: 'integer', example: 1500 },
          },
        },
        Vehicle: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid', example: '22222222-2222-4222-8222-222222222201' },
            name: { type: 'string', example: 'Iron Horse Express #04' },
            type: { type: 'string', example: 'Steam Train' },
            capacityKg: { type: 'integer', example: 2500 },
            costPerKm: { type: 'integer', example: 1500 },
            isAvailable: { type: 'boolean', example: true },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
          },
        },
        CreateVehicleRequest: {
          type: 'object',
          required: ['name', 'type', 'capacityKg', 'costPerKm'],
          properties: {
            name: { type: 'string', example: 'Prairie Wagon #09' },
            type: { type: 'string', example: 'Covered Wagon' },
            capacityKg: { type: 'integer', minimum: 1, example: 800 },
            costPerKm: { type: 'integer', minimum: 1, example: 950 },
            isAvailable: { type: 'boolean', default: true },
          },
        },
        UpdateVehicleRequest: {
          type: 'object',
          properties: {
            name: { type: 'string', example: 'Prairie Wagon #09-B' },
            type: { type: 'string', example: 'Reinforced Wagon' },
            capacityKg: { type: 'integer', minimum: 1, example: 1000 },
            costPerKm: { type: 'integer', minimum: 1, example: 1100 },
            isAvailable: { type: 'boolean', example: false },
          },
        },
        Order: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            receiptNumber: { type: 'string', example: 'WW-1900-100001' },
            origin: { type: 'string', example: 'Batavia Central Depot' },
            destination: { type: 'string', example: 'Soerabaja Port Station' },
            routeType: { type: 'string', enum: ROUTE_TYPES, example: 'in_city' },
            itemName: { type: 'string', example: 'Ceylon Tea Crates' },
            weightKg: { type: 'integer', example: 120 },
            price: { type: 'integer', example: 45000 },
            status: { type: 'string', enum: Object.values(ORDER_STATUS), example: 'Pending' },
            isPaid: { type: 'boolean', example: false },
            isCourierAcc: { type: 'boolean', example: false },
            courierProofUrl: { type: 'string', nullable: true, example: 'https://proof.example/courier.jpg' },
            isClientAcc: { type: 'boolean', example: false },
            clientProofUrl: { type: 'string', nullable: true, example: 'https://proof.example/client.jpg' },
            isSupervisorAcc: { type: 'boolean', example: false },
            isManagerFinalAcc: { type: 'boolean', example: false },
            issueNotes: { type: 'string', nullable: true },
            clientId: { type: 'string', format: 'uuid' },
            courierId: { type: 'string', format: 'uuid', nullable: true },
            supervisorId: { type: 'string', format: 'uuid', nullable: true },
            managerId: { type: 'string', format: 'uuid', nullable: true },
            vehicleId: { type: 'string', format: 'uuid', nullable: true },
            client: { $ref: '#/components/schemas/UserBrief' },
            courier: { $ref: '#/components/schemas/UserBrief' },
            supervisor: { $ref: '#/components/schemas/UserBrief' },
            manager: { $ref: '#/components/schemas/UserBrief' },
            vehicle: { $ref: '#/components/schemas/VehicleBrief' },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
          },
        },
        PublicWaybill: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            receiptNumber: { type: 'string', example: 'WW-1900-100001' },
            origin: { type: 'string', example: 'Batavia Central Depot' },
            destination: { type: 'string', example: 'Soerabaja Port Station' },
            routeType: { type: 'string', enum: ROUTE_TYPES, example: 'in_city' },
            itemName: { type: 'string', example: 'Ceylon Tea Crates' },
            weightKg: { type: 'integer', example: 120 },
            price: { type: 'integer', example: 45000 },
            isPaid: { type: 'boolean', example: true },
            isCourierAcc: { type: 'boolean', example: false },
            courierProofUrl: { type: 'string', nullable: true, example: 'https://proof.example/courier.jpg' },
            isClientAcc: { type: 'boolean', example: false },
            clientProofUrl: { type: 'string', nullable: true, example: 'https://proof.example/client.jpg' },
            isSupervisorAcc: { type: 'boolean', example: false },
            isManagerFinalAcc: { type: 'boolean', example: false },
            status: { type: 'string', enum: Object.values(ORDER_STATUS), example: 'On_Delivery' },
            issueNotes: { type: 'string', nullable: true },
            vehicle: { $ref: '#/components/schemas/PublicVehicleBrief' },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
          },
        },
        CreateOrderRequest: {
          type: 'object',
          required: ['origin', 'destination', 'routeType', 'itemName', 'weightKg'],
          properties: {
            origin: { type: 'string', example: 'Batavia Central Depot' },
            destination: { type: 'string', example: 'Soerabaja Port Station' },
            routeType: { type: 'string', enum: ROUTE_TYPES, example: 'in_city' },
            itemName: { type: 'string', example: 'Brass Telegraph Coils' },
            weightKg: { type: 'integer', minimum: 1, example: 85 },
          },
        },
        VerifyPaymentRequest: {
          type: 'object',
          properties: {
            paymentMethod: { type: 'string', example: 'Gold Sovereign Bank Transfer' },
          },
        },
        AddIssueRequest: {
          type: 'object',
          required: ['issueNotes'],
          properties: {
            issueNotes: { type: 'string', example: 'Client requested wax-sealed parcel inspection.' },
          },
        },
        ReportIncidentRequest: {
          type: 'object',
          required: ['incident'],
          properties: {
            incident: { type: 'string', example: 'Minor axle delay near Tjirebon bridge; resumed safely.' },
          },
        },
        ManagerVehicleRequest: {
          type: 'object',
          required: ['vehicleId', 'price'],
          properties: {
            vehicleId: { type: 'string', format: 'uuid', example: '22222222-2222-4222-8222-222222222201' },
            price: { type: 'integer', minimum: 1, example: 45000 },
          },
        },
        SupervisorAssignRequest: {
          type: 'object',
          required: ['courierId'],
          properties: {
            courierId: { type: 'string', format: 'uuid', example: '11111111-1111-4111-8111-111111111105' },
          },
        },
        CourierDeliverRequest: {
          type: 'object',
          required: ['courierProofUrl'],
          properties: {
            courierProofUrl: { type: 'string', example: 'https://proof.wirenwagon.test/courier-handover.jpg' },
          },
        },
        ClientReceiveRequest: {
          type: 'object',
          required: ['clientProofUrl'],
          properties: {
            clientProofUrl: { type: 'string', example: 'https://proof.wirenwagon.test/client-signed-waybill.jpg' },
          },
        },
        SupervisorRejectRequest: {
          type: 'object',
          required: ['reason'],
          properties: {
            reason: { type: 'string', example: 'Handover stamp is unreadable; please re-upload clear photo.' },
            target: { type: 'string', enum: ['courier', 'client', 'both'], default: 'both' },
          },
        },
        AnalyticsSummary: {
          type: 'object',
          properties: {
            totalRevenue: { type: 'integer', example: 145000 },
            currency: { type: 'string', example: 'IDR' },
            totalCompleted: { type: 'integer', example: 3 },
            totalActiveOrders: { type: 'integer', example: 4 },
            ordersByStatus: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  status: { type: 'string', example: 'Completed' },
                  count: { type: 'string', example: '3' },
                },
              },
            },
            shipmentsPerVehicle: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string', format: 'uuid' },
                  name: { type: 'string' },
                  type: { type: 'string' },
                  orderCount: { type: 'string', example: '2' },
                },
              },
            },
          },
        },
        HealthData: {
          type: 'object',
          properties: {
            status: { type: 'string', enum: ['UP', 'DOWN'], example: 'UP' },
            application: { type: 'string', example: name },
            database: { type: 'string', enum: ['CONNECTED', 'DISCONNECTED'], example: 'CONNECTED' },
            version: { type: 'string', example: version },
            timestamp: { type: 'string', format: 'date-time' },
            uptime: { type: 'integer', example: 120 },
          },
        },
        VersionData: {
          type: 'object',
          properties: {
            name: { type: 'string', example: name },
            type: { type: 'string', example: 'LOGISTICS_API' },
            version: { type: 'string', example: version },
            commit: { type: 'string', example: 'local' },
          },
        },
        PublicData: {
          type: 'object',
          properties: {
            name: { type: 'string', example: name },
            environment: { type: 'string', example: 'development' },
            docsUrl: { type: 'string', example: '/api/docs' },
            serverTime: { type: 'string', format: 'date-time' },
          },
        },
        MonitoringData: {
          type: 'object',
          properties: {
            application: { type: 'string', example: name },
            node: {
              type: 'object',
              properties: {
                version: { type: 'string', example: 'v24.18.1' },
                uptime: { type: 'integer', example: 120 },
                platform: { type: 'string', example: 'win32' },
                environment: { type: 'string', example: 'development' },
              },
            },
            memory: {
              type: 'object',
              properties: {
                rss: { type: 'integer' },
                heapTotal: { type: 'integer' },
                heapUsed: { type: 'integer' },
                external: { type: 'integer' },
              },
            },
            database: {
              type: 'object',
              properties: {
                status: { type: 'string', example: 'CONNECTED' },
                latency: { type: 'integer', example: 3 },
              },
            },
            response: {
              type: 'object',
              properties: {
                generatedAt: { type: 'string', format: 'date-time' },
              },
            },
          },
        },
        ActivityItem: {
          type: 'object',
          properties: {
            id: { type: 'string', example: 'order-33333333-3333-4333-8333-333333333301' },
            type: { type: 'string', example: 'ORDER_COMPLETED' },
            entity: { type: 'string', enum: ['Order', 'Vehicle'], example: 'Order' },
            title: { type: 'string', example: 'WW-1900-100001 — Ceylon Tea Crates' },
            description: { type: 'string', example: 'Batavia Central Depot -> Soerabaja Port Station (Completed)' },
            application: { type: 'string', example: name },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
      },
    },
    paths: {
      '/health': {
        get: {
          tags: ['Observability'],
          summary: 'Health check',
          responses: { 200: ok('Health status', { $ref: '#/components/schemas/HealthData' }) },
        },
      },
      '/version': {
        get: {
          tags: ['Observability'],
          summary: 'API version metadata',
          responses: { 200: ok('Version info', { $ref: '#/components/schemas/VersionData' }) },
        },
      },
      '/public': {
        get: {
          tags: ['Observability'],
          summary: 'Public platform metadata',
          responses: { 200: ok('Public info', { $ref: '#/components/schemas/PublicData' }) },
        },
      },
      '/monitoring': {
        get: {
          tags: ['Observability'],
          summary: 'System monitoring metrics (owner, admin)',
          security: secured,
          responses: {
            200: ok('Monitoring metrics', { $ref: '#/components/schemas/MonitoringData' }),
            ...err([401, 403]),
          },
        },
      },
      '/activities': {
        get: {
          tags: ['Observability'],
          summary: 'Recent operational activities (owner, admin)',
          security: secured,
          responses: {
            200: ok('Recent activities', { type: 'array', items: { $ref: '#/components/schemas/ActivityItem' } }),
            ...err([401, 403]),
          },
        },
      },
      '/auth/register': {
        post: {
          tags: ['Auth'],
          summary: 'Register new client account',
          requestBody: jsonBody('RegisterRequest'),
          responses: {
            201: ok('Registered session', { $ref: '#/components/schemas/AuthSession' }, { message: 'Account registered successfully' }),
            ...err([400, 409]),
          },
        },
      },
      '/auth/login': {
        post: {
          tags: ['Auth'],
          summary: 'Sign in with email or username',
          requestBody: jsonBody('LoginRequest'),
          responses: {
            200: ok('Authenticated session', { $ref: '#/components/schemas/AuthSession' }, { message: 'Signed in successfully' }),
            ...err([400, 401]),
          },
        },
      },
      '/auth/refresh': {
        post: {
          tags: ['Auth'],
          summary: 'Refresh access token using valid refreshToken',
          requestBody: jsonBody('RefreshRequest'),
          responses: {
            200: ok('Refreshed access token', { $ref: '#/components/schemas/RefreshResponse' }, { message: 'Token refreshed successfully' }),
            ...err([400, 401]),
          },
        },
      },
      '/auth/me': {
        get: {
          tags: ['Auth'],
          summary: 'Get current signed-in user profile',
          security: secured,
          responses: {
            200: ok('User profile', { $ref: '#/components/schemas/User' }),
            ...err([401, 404]),
          },
        },
      },
      '/users': {
        get: {
          tags: ['Users'],
          summary: 'List users (owner, manager, supervisor; paginated, filterable by role)',
          security: secured,
          parameters: [
            ...listParams,
            { name: 'role', in: 'query', required: false, schema: { type: 'string', enum: ALL_ROLES } },
          ],
          responses: {
            200: ok('Paginated users list', { type: 'array', items: { $ref: '#/components/schemas/User' } }, { meta: paginatedMeta }),
            ...err([400, 401, 403]),
          },
        },
        post: {
          tags: ['Users'],
          summary: 'Create user or staff account (owner, manager)',
          security: secured,
          requestBody: jsonBody('CreateUserRequest'),
          responses: {
            201: ok('Created user', { $ref: '#/components/schemas/User' }, { message: 'User created successfully' }),
            ...err([400, 401, 403, 409]),
          },
        },
      },
      '/users/{id}': {
        delete: {
          tags: ['Users'],
          summary: 'Delete user account (owner)',
          security: secured,
          parameters: idParam,
          responses: {
            200: ok('User deleted', { nullable: true, example: null }, { message: 'Deleted' }),
            ...err([400, 401, 403, 404]),
          },
        },
      },
      '/vehicles': {
        get: {
          tags: ['Vehicles'],
          summary: 'List fleet vehicles (public, paginated)',
          parameters: [
            ...listParams,
            { name: 'available', in: 'query', required: false, schema: { type: 'string', enum: ['true', 'false'] } },
          ],
          responses: {
            200: ok('Paginated vehicles list', { type: 'array', items: { $ref: '#/components/schemas/Vehicle' } }, { meta: paginatedMeta }),
            ...err([400]),
          },
        },
        post: {
          tags: ['Vehicles'],
          summary: 'Create fleet vehicle (manager, owner)',
          security: secured,
          requestBody: jsonBody('CreateVehicleRequest'),
          responses: {
            201: ok('Created vehicle', { $ref: '#/components/schemas/Vehicle' }, { message: 'Vehicle created successfully' }),
            ...err([400, 401, 403]),
          },
        },
      },
      '/vehicles/{id}': {
        patch: {
          tags: ['Vehicles'],
          summary: 'Update fleet vehicle (manager, owner)',
          security: secured,
          parameters: idParam,
          requestBody: jsonBody('UpdateVehicleRequest'),
          responses: {
            200: ok('Updated vehicle', { $ref: '#/components/schemas/Vehicle' }, { message: 'Vehicle updated successfully' }),
            ...err([400, 401, 403, 404]),
          },
        },
        delete: {
          tags: ['Vehicles'],
          summary: 'Delete fleet vehicle (owner)',
          security: secured,
          parameters: idParam,
          responses: {
            200: ok('Vehicle deleted', { nullable: true, example: null }, { message: 'Deleted' }),
            ...err([400, 401, 403, 404, 409]),
          },
        },
      },
      '/orders/track/{receiptNumber}': {
        get: {
          tags: ['Orders'],
          summary: 'Public waybill tracking by receipt number (no PII)',
          parameters: receiptParam,
          responses: {
            200: ok('Public waybill manifest', { $ref: '#/components/schemas/PublicWaybill' }),
            ...err([400, 404]),
          },
        },
      },
      '/orders': {
        get: {
          tags: ['Orders'],
          summary: 'List expedition orders (role-scoped, paginated)',
          security: secured,
          parameters: [
            ...listParams,
            { name: 'status', in: 'query', required: false, schema: { type: 'string', enum: Object.values(ORDER_STATUS) } },
          ],
          responses: {
            200: ok('Paginated orders list', { type: 'array', items: { $ref: '#/components/schemas/Order' } }, { meta: paginatedMeta }),
            ...err([400, 401]),
          },
        },
        post: {
          tags: ['Orders'],
          summary: 'Create new expedition order (client)',
          security: secured,
          requestBody: jsonBody('CreateOrderRequest'),
          responses: {
            201: ok('Created order', { $ref: '#/components/schemas/Order' }, { message: 'Order created successfully' }),
            ...err([400, 401, 403]),
          },
        },
      },
      '/orders/{id}': {
        get: {
          tags: ['Orders'],
          summary: 'Get expedition order details by UUID',
          security: secured,
          parameters: idParam,
          responses: {
            200: ok('Order details', { $ref: '#/components/schemas/Order' }),
            ...err([400, 401, 403, 404]),
          },
        },
      },
      '/orders/{id}/verify-payment': {
        patch: {
          tags: ['Orders'],
          summary: 'Verify payment and move status to Payment_Verified (admin)',
          security: secured,
          parameters: idParam,
          requestBody: jsonBody('VerifyPaymentRequest', false),
          responses: {
            200: ok('Payment verified order', { $ref: '#/components/schemas/Order' }, { message: 'Payment verified successfully' }),
            ...err([400, 401, 403, 404]),
          },
        },
      },
      '/orders/{id}/issue': {
        patch: {
          tags: ['Orders'],
          summary: 'Add or update issue/review notes (admin, client own order)',
          security: secured,
          parameters: idParam,
          requestBody: jsonBody('AddIssueRequest'),
          responses: {
            200: ok('Order with updated issue notes', { $ref: '#/components/schemas/Order' }),
            ...err([400, 401, 403, 404]),
          },
        },
      },
      '/orders/{id}/incident': {
        patch: {
          tags: ['Orders'],
          summary: 'Report field route incident (courier, admin)',
          security: secured,
          parameters: idParam,
          requestBody: jsonBody('ReportIncidentRequest'),
          responses: {
            200: ok('Order with logged incident', { $ref: '#/components/schemas/Order' }),
            ...err([400, 401, 403, 404]),
          },
        },
      },
      '/orders/{id}/cancel': {
        patch: {
          tags: ['Orders'],
          summary: 'Cancel a pending order (client own order, admin)',
          security: secured,
          parameters: idParam,
          responses: {
            200: ok('Cancelled order', { $ref: '#/components/schemas/Order' }, { message: 'Order cancelled successfully' }),
            ...err([400, 401, 403, 404]),
          },
        },
      },
      '/acc/analytics': {
        get: {
          tags: ['ACC'],
          summary: 'Executive expedition & fleet analytics summary (owner, manager)',
          security: secured,
          responses: {
            200: ok('Analytics summary', { $ref: '#/components/schemas/AnalyticsSummary' }),
            ...err([401, 403]),
          },
        },
      },
      '/acc/{orderId}/manager-vehicle': {
        patch: {
          tags: ['ACC'],
          summary: 'Assign fleet vehicle and freight tariff (manager)',
          security: secured,
          parameters: orderIdParam,
          requestBody: jsonBody('ManagerVehicleRequest'),
          responses: {
            200: ok('Vehicle assigned order', { $ref: '#/components/schemas/Order' }),
            ...err([400, 401, 403, 404]),
          },
        },
      },
      '/acc/{orderId}/supervisor-assign': {
        patch: {
          tags: ['ACC'],
          summary: 'Assign field courier and dispatch expedition (supervisor)',
          security: secured,
          parameters: orderIdParam,
          requestBody: jsonBody('SupervisorAssignRequest'),
          responses: {
            200: ok('Dispatched order', { $ref: '#/components/schemas/Order' }),
            ...err([400, 401, 403, 404]),
          },
        },
      },
      '/acc/{orderId}/courier-deliver': {
        patch: {
          tags: ['ACC'],
          summary: 'Submit courier delivery proof ACC (courier)',
          security: secured,
          parameters: orderIdParam,
          requestBody: jsonBody('CourierDeliverRequest'),
          responses: {
            200: ok('Courier ACC submitted', { $ref: '#/components/schemas/Order' }),
            ...err([400, 401, 403, 404]),
          },
        },
      },
      '/acc/{orderId}/client-receive': {
        patch: {
          tags: ['ACC'],
          summary: 'Submit client receipt proof ACC (client)',
          security: secured,
          parameters: orderIdParam,
          requestBody: jsonBody('ClientReceiveRequest'),
          responses: {
            200: ok('Client ACC submitted', { $ref: '#/components/schemas/Order' }),
            ...err([400, 401, 403, 404]),
          },
        },
      },
      '/acc/{orderId}/supervisor-verify': {
        patch: {
          tags: ['ACC'],
          summary: 'Verify dual courier & client proofs (supervisor)',
          security: secured,
          parameters: orderIdParam,
          responses: {
            200: ok('Verified order', { $ref: '#/components/schemas/Order' }),
            ...err([400, 401, 403, 404]),
          },
        },
      },
      '/acc/{orderId}/supervisor-reject': {
        patch: {
          tags: ['ACC'],
          summary: 'Reject field proofs and request revision (supervisor)',
          security: secured,
          parameters: orderIdParam,
          requestBody: jsonBody('SupervisorRejectRequest'),
          responses: {
            200: ok('Returned to On_Delivery for revision', { $ref: '#/components/schemas/Order' }),
            ...err([400, 401, 403, 404]),
          },
        },
      },
      '/acc/{orderId}/manager-finalize': {
        patch: {
          tags: ['ACC'],
          summary: 'Finalize expedition and mark Completed (manager)',
          security: secured,
          parameters: orderIdParam,
          responses: {
            200: ok('Completed order', { $ref: '#/components/schemas/Order' }),
            ...err([400, 401, 403, 404]),
          },
        },
      },
    },
  };
}
