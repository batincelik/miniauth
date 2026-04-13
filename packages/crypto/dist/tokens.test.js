import { describe, expect, it } from 'vitest';
import { generateOpaqueToken, hashOpaqueToken } from './tokens.js';
describe('token hashing', () => {
    it('hashes consistently', () => {
        const t = generateOpaqueToken();
        expect(hashOpaqueToken(t)).toBe(hashOpaqueToken(t));
        expect(hashOpaqueToken(t)).not.toBe(t);
    });
});
//# sourceMappingURL=tokens.test.js.map