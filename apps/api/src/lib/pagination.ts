import { z } from 'zod';

export const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  sort: z.string().optional(),
  order: z.enum(['asc', 'desc']).default('desc'),
  q: z.string().optional(),
});

export type ListQuery = z.infer<typeof listQuerySchema>;

export function parseSort(
  sort: string | undefined,
  allowed: string[],
  defaultField: string,
): { field: string; order: 'asc' | 'desc' } {
  if (!sort) return { field: defaultField, order: 'desc' };
  const desc = sort.startsWith('-');
  const field = desc ? sort.slice(1) : sort;
  if (!allowed.includes(field)) return { field: defaultField, order: 'desc' };
  return { field, order: desc ? 'desc' : 'asc' };
}
