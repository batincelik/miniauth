/** In-memory throttle scaffold; swap for Redis in multi-instance deployments. */
export interface ThrottleState {
    failedAttempts: number;
    lockedUntil?: number;
}
export declare function getThrottleKey(email: string, ip?: string): string;
export declare function recordFailedAttempt(key: string): ThrottleState;
export declare function resetThrottle(key: string): void;
export declare function isThrottled(key: string): boolean;
export declare function getLockRemainingMs(key: string): number;
//# sourceMappingURL=login-throttle.d.ts.map