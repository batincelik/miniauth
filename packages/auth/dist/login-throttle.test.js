import { describe, expect, it, beforeEach } from 'vitest';
import { getThrottleKey, recordFailedAttempt, resetThrottle, isThrottled, } from './login-throttle.js';
describe('login throttle', () => {
    beforeEach(() => {
        resetThrottle(getThrottleKey('a@b.com', '1.1.1.1'));
    });
    it('locks after repeated failures', () => {
        const k = getThrottleKey('a@b.com', '1.1.1.1');
        for (let i = 0; i < 5; i++)
            recordFailedAttempt(k);
        expect(isThrottled(k)).toBe(true);
    });
});
//# sourceMappingURL=login-throttle.test.js.map