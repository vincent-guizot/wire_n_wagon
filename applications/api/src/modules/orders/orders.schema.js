import { z } from 'zod';
import { ROUTE_TYPES } from '../../constants/index.js';
import { paginationQuerySchema } from '../../common/pagination/pagination.js';

export const listOrdersQuerySchema = paginationQuerySchema.extend({
  status: z.string().max(64).optional(),
});

export const orderIdParamSchema = z.object({
  id: z.string().uuid('Order id must be a valid UUID'),
});

export const receiptParamSchema = z.object({
  receiptNumber: z.string().trim().min(1, 'Receipt number is required').max(64),
});

export const createOrderSchema = z.object({
  origin: z.string().trim().min(1).max(255),
  destination: z.string().trim().min(1).max(255),
  routeType: z.enum(ROUTE_TYPES),
  itemName: z.string().trim().min(1).max(255),
  weightKg: z.coerce.number().int().min(1),
});

export const verifyPaymentSchema = z.object({
  paymentMethod: z.string().trim().max(120).optional(),
});

export const addIssueSchema = z.object({
  issueNotes: z.string().trim().min(1, 'Issue notes are required').max(2000),
});

export const reportIncidentSchema = z.object({
  incident: z.string().trim().min(1, 'Incident description is required').max(1000),
});
