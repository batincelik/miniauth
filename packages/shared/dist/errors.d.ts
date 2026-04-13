import type { ApiErrorBody } from '@miniauth/types';
export type ErrorCode = 'VALIDATION_ERROR' | 'UNAUTHORIZED' | 'FORBIDDEN' | 'NOT_FOUND' | 'CONFLICT' | 'ACCOUNT_LOCKED' | 'ACCOUNT_DISABLED' | 'EMAIL_NOT_VERIFIED' | 'TOKEN_INVALID' | 'TOKEN_EXPIRED' | 'TOKEN_REVOKED' | 'RATE_LIMITED' | 'EMAIL_FAILED' | 'INTERNAL_ERROR';
export declare class AppError extends Error {
    readonly code: ErrorCode;
    readonly statusCode: number;
    readonly details?: unknown;
    readonly expose: boolean;
    constructor(code: ErrorCode, message: string, options?: {
        statusCode?: number;
        details?: unknown;
        expose?: boolean;
    });
    toBody(requestId: string): ApiErrorBody;
}
export declare function isAppError(e: unknown): e is AppError;
//# sourceMappingURL=errors.d.ts.map