import type { ApiErrorBody } from '@miniauth/types';

export type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'ACCOUNT_LOCKED'
  | 'ACCOUNT_DISABLED'
  | 'EMAIL_NOT_VERIFIED'
  | 'TOKEN_INVALID'
  | 'TOKEN_EXPIRED'
  | 'TOKEN_REVOKED'
  | 'RATE_LIMITED'
  | 'EMAIL_FAILED'
  | 'INTERNAL_ERROR';

export class AppError extends Error {
  readonly code: ErrorCode;
  readonly statusCode: number;
  readonly details?: unknown;
  readonly expose: boolean;

  constructor(
    code: ErrorCode,
    message: string,
    options: { statusCode?: number; details?: unknown; expose?: boolean } = {},
  ) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.statusCode = options.statusCode ?? mapCodeToStatus(code);
    this.details = options.details;
    this.expose = options.expose ?? true;
  }

  toBody(requestId: string): ApiErrorBody {
    return {
      success: false,
      error: {
        code: this.code,
        message: this.expose ? this.message : 'An error occurred',
        details: this.expose ? this.details : undefined,
        requestId,
      },
    };
  }
}

function mapCodeToStatus(code: ErrorCode): number {
  switch (code) {
    case 'VALIDATION_ERROR':
      return 400;
    case 'UNAUTHORIZED':
      return 401;
    case 'FORBIDDEN':
    case 'ACCOUNT_LOCKED':
    case 'ACCOUNT_DISABLED':
    case 'EMAIL_NOT_VERIFIED':
      return 403;
    case 'NOT_FOUND':
      return 404;
    case 'CONFLICT':
      return 409;
    case 'TOKEN_INVALID':
    case 'TOKEN_EXPIRED':
    case 'TOKEN_REVOKED':
      return 401;
    case 'RATE_LIMITED':
      return 429;
    case 'EMAIL_FAILED':
      return 502;
    case 'INTERNAL_ERROR':
    default:
      return 500;
  }
}

export function isAppError(e: unknown): e is AppError {
  return e instanceof AppError;
}
