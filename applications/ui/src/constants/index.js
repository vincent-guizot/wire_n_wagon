export const ROLES = {
  CLIENT: 'client',
  COURIER: 'courier',
  ADMIN: 'admin',
  SUPERVISOR: 'supervisor',
  MANAGER: 'manager',
  OWNER: 'owner',
};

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

export const STEPS = [
  'Pending',
  'Payment_Verified',
  'Vehicle_Assigned',
  'On_Delivery',
  'Waiting_Verification',
  'Verified',
  'Completed',
];

export const DEFAULT_DEMO_PASSWORD = '123';

export const DEMO_CREDENTIALS = [
  { email: 'dino@mail.com', role: 'client', roleName: 'Client (Dino)', icon: 'User' },
  { email: 'dina@mail.com', role: 'courier', roleName: 'Courier (Dina)', icon: 'Package' },
  { email: 'admin@mail.com', role: 'admin', roleName: 'Admin', icon: 'Settings' },
  { email: 'tests@mail.com', role: 'admin', roleName: 'Tests (Admin)', icon: 'Settings' },
  { email: 'supervisor@mail.com', role: 'supervisor', roleName: 'Supervisor', icon: 'Shield' },
  { email: 'manager@mail.com', role: 'manager', roleName: 'Manager', icon: 'BarChart' },
  { email: 'vincent@owner.com', role: 'owner', roleName: 'Owner (Vincent)', icon: 'Crown' },
];

export const ROUTE_TYPES = [
  { value: 'in_city', label: 'In City Freight (Sepeda / Gerobak / Truk Uap)' },
  { value: 'inter_city', label: 'Inter City Line (Lokomotif Uap / Kapal Uap)' },
];

export const ERROR_CODE_MESSAGES = {
  BAD_REQUEST: 'The request is invalid. Please check your input.',
  VALIDATION_ERROR: 'Please review the highlighted fields and try again.',
  UNAUTHORIZED: 'Your session has expired. Please sign in again.',
  FORBIDDEN: 'You do not have permission to perform this action.',
  NOT_FOUND: 'The requested record was not found.',
  CONFLICT: 'This record already exists.',
  RATE_LIMITED: 'Too many requests. Please wait a moment and try again.',
  INTERNAL_ERROR: 'An unexpected server error occurred. Please try again.',
  NETWORK_ERROR: 'Unable to reach the server. Please verify the API is running.',
};
