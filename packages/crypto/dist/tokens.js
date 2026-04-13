import { createHash, randomBytes } from 'node:crypto';
/** Opaque high-entropy token for refresh, reset, verification (shown once to client). */
export function generateOpaqueToken(bytes = 32) {
    return randomBytes(bytes).toString('base64url');
}
/** Store only SHA-256 of opaque tokens in the database. */
export function hashOpaqueToken(token) {
    return createHash('sha256').update(token, 'utf8').digest('hex');
}
//# sourceMappingURL=tokens.js.map