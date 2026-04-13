import { randomUUID } from 'node:crypto';
import type { IncomingHttpHeaders } from 'node:http';

export const REQUEST_ID_HEADER = 'x-request-id';

export function getOrCreateRequestId(headers: IncomingHttpHeaders): string {
  const h = headers[REQUEST_ID_HEADER];
  const existing = Array.isArray(h) ? h[0] : h;
  if (existing && typeof existing === 'string') return existing;
  return randomUUID();
}
