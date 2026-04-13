/** In-memory throttle scaffold; swap for Redis in multi-instance deployments. */
export interface ThrottleState {
  failedAttempts: number;
  lockedUntil?: number;
}

const store = new Map<string, ThrottleState>();

const MAX_ATTEMPTS = 5;
const LOCK_MS = 15 * 60 * 1000;

export function getThrottleKey(email: string, ip?: string): string {
  return `${email.toLowerCase()}::${ip ?? 'unknown'}`;
}

export function recordFailedAttempt(key: string): ThrottleState {
  const cur = store.get(key) ?? { failedAttempts: 0 };
  const now = Date.now();
  if (cur.lockedUntil && cur.lockedUntil > now) {
    return cur;
  }
  const failedAttempts = cur.failedAttempts + 1;
  const lockedUntil =
    failedAttempts >= MAX_ATTEMPTS ? now + LOCK_MS : cur.lockedUntil;
  const next: ThrottleState = { failedAttempts, lockedUntil };
  store.set(key, next);
  return next;
}

export function resetThrottle(key: string): void {
  store.delete(key);
}

export function isThrottled(key: string): boolean {
  const cur = store.get(key);
  if (!cur?.lockedUntil) return false;
  return cur.lockedUntil > Date.now();
}

export function getLockRemainingMs(key: string): number {
  const cur = store.get(key);
  if (!cur?.lockedUntil) return 0;
  return Math.max(0, cur.lockedUntil - Date.now());
}
