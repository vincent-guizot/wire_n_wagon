import { z } from 'zod';
import { paginationQuerySchema } from '../../common/pagination/pagination.js';

export const listVehiclesQuerySchema = paginationQuerySchema.extend({
  available: z.enum(['true', 'false']).optional(),
});

export const createVehicleSchema = z.object({
  name: z.string().trim().min(1).max(200),
  type: z.string().trim().min(1).max(100),
  capacityKg: z.coerce.number().int().min(1),
  costPerKm: z.coerce.number().int().min(1),
  isAvailable: z.boolean().optional().default(true),
});

export const updateVehicleSchema = z.object({
  name: z.string().trim().min(1).max(200).optional(),
  type: z.string().trim().min(1).max(100).optional(),
  capacityKg: z.coerce.number().int().min(1).optional(),
  costPerKm: z.coerce.number().int().min(1).optional(),
  isAvailable: z.boolean().optional(),
});

export const vehicleIdParamSchema = z.object({
  id: z.string().uuid('Vehicle id must be a valid UUID'),
});
