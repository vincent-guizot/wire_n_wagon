import { z } from 'zod';
import { PAGINATION_DEFAULTS } from '../../constants/index.js';

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(PAGINATION_DEFAULTS.PAGE),
  limit: z.coerce.number().int().min(1).max(PAGINATION_DEFAULTS.MAX_LIMIT).default(PAGINATION_DEFAULTS.LIMIT),
  sort: z.string().max(64).optional(),
  q: z.string().max(100).optional(),
});

export const toOffsetLimit = ({ page = PAGINATION_DEFAULTS.PAGE, limit = PAGINATION_DEFAULTS.LIMIT } = {}) => ({
  offset: (page - 1) * limit,
  limit,
});

export function buildPagination(total, page = PAGINATION_DEFAULTS.PAGE, limit = PAGINATION_DEFAULTS.LIMIT) {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  return {
    page,
    limit,
    total,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  };
}

export function parseSort(raw, whitelist = ['createdAt'], fallback = 'createdAt') {
  if (!raw || typeof raw !== 'string') return [fallback, 'DESC'];
  const desc = raw.startsWith('-');
  const field = desc ? raw.slice(1) : raw;
  if (!whitelist.includes(field)) return [fallback, 'DESC'];
  return [field, desc ? 'DESC' : 'ASC'];
}
