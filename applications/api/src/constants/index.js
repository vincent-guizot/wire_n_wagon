export const ROLES = {
  CLIENT: 'client',
  COURIER: 'courier',
  ADMIN: 'admin',
  SUPERVISOR: 'supervisor',
  MANAGER: 'manager',
  OWNER: 'owner',
};

export const ALL_ROLES = Object.values(ROLES);
export const ADMIN_ROLES = [ROLES.OWNER, ROLES.ADMIN];

export const ORDER_STATUS = {
  PENDING: 'Pending',
  PAYMENT_VERIFIED: 'Payment_Verified',
  VEHICLE_ASSIGNED: 'Vehicle_Assigned',
  ON_DELIVERY: 'On_Delivery',
  WAITING_VERIFICATION: 'Waiting_Verification',
  VERIFIED: 'Verified',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
};

export const ROUTE_TYPES = ['in_city', 'inter_city'];

export const ERROR_CODE_BY_STATUS = {
  400: 'BAD_REQUEST',
  401: 'UNAUTHORIZED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'CONFLICT',
  413: 'PAYLOAD_TOO_LARGE',
  422: 'UNPROCESSABLE',
  429: 'RATE_LIMITED',
  500: 'INTERNAL_ERROR',
};

export const PAGINATION_DEFAULTS = {
  PAGE: 1,
  LIMIT: 20,
  MAX_LIMIT: 100,
};
