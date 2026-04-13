import { randomUUID } from 'node:crypto';
export const REQUEST_ID_HEADER = 'x-request-id';
export function getOrCreateRequestId(headers) {
    const h = headers[REQUEST_ID_HEADER];
    const existing = Array.isArray(h) ? h[0] : h;
    if (existing && typeof existing === 'string')
        return existing;
    return randomUUID();
}
//# sourceMappingURL=request-id.js.map