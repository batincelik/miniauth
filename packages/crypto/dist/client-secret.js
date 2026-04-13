import { createHash, randomBytes } from 'node:crypto';
export function generateClientSecret() {
    return randomBytes(32).toString('base64url');
}
export function hashClientSecret(secret) {
    return createHash('sha256').update(secret, 'utf8').digest('hex');
}
//# sourceMappingURL=client-secret.js.map