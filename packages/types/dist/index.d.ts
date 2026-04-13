/** Standard API success envelope */
export interface ApiSuccess<T> {
    success: true;
    data: T;
    meta?: Record<string, unknown>;
}
/** Standard API error envelope (aligned with Fastify error handler) */
export interface ApiErrorBody {
    success: false;
    error: {
        code: string;
        message: string;
        details?: unknown;
        requestId: string;
    };
}
export type TokenType = 'access' | 'refresh';
export interface JwtClaims {
    sub: string;
    sid: string;
    aud?: string;
    iss: string;
    typ: TokenType;
    iat: number;
    exp: number;
    jti?: string;
}
export interface OAuthScaffold {
    /** Placeholder for future OAuth2 authorization server metadata */
    issuer: string;
    authorizationEndpoint?: string;
    tokenEndpoint?: string;
}
//# sourceMappingURL=index.d.ts.map