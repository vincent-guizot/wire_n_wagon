import { z } from 'zod';

export const accOrderIdParamSchema = z.object({
  orderId: z.string().uuid('Order id must be a valid UUID'),
});

export const managerVehicleSchema = z.object({
  vehicleId: z.string().uuid('Vehicle id must be a valid UUID'),
  price: z.coerce.number().int().positive('Price must be a positive integer'),
});

export const supervisorAssignSchema = z.object({
  courierId: z.string().uuid('Courier id must be a valid UUID'),
});

export const courierDeliverSchema = z.object({
  courierProofUrl: z.string().trim().min(1, 'Courier proof URL is required').max(500),
});

export const clientReceiveSchema = z.object({
  clientProofUrl: z.string().trim().min(1, 'Client proof URL is required').max(500),
});

export const supervisorRejectSchema = z.object({
  reason: z.string().trim().min(1, 'Rejection reason is required').max(1000),
  target: z.enum(['courier', 'client', 'both']).optional().default('both'),
});
