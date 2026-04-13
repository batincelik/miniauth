import type { PrismaClient } from '@miniauth/db';
/** Minimal logger surface used by auth (compatible with Fastify/pino). */
export type AuthLogger = {
    info: (obj: object, msg?: string) => void;
    error: (obj: object, msg?: string) => void;
    warn: (obj: object, msg?: string) => void;
    debug: (obj: object, msg?: string) => void;
};
export interface AuthConfig {
    accessTokenTtlSeconds: number;
    refreshTokenTtlSeconds: number;
    jwtSecret: Uint8Array;
    issuer: string;
}
export interface LoginContext {
    ipAddress?: string | null;
    userAgent?: string | null;
}
export declare class AuthService {
    private readonly prisma;
    private readonly config;
    constructor(prisma: PrismaClient, _logger: AuthLogger, config: AuthConfig);
    register(input: {
        email: string;
        password: string;
        displayName?: string;
    }): Promise<{
        userId: string;
        verificationToken: string;
    }>;
    login(emailRaw: string, password: string, ctx: LoginContext): Promise<{
        accessToken: string;
        refreshToken: string;
        expiresIn: number;
    }>;
    refresh(refreshPlain: string, _ctx: LoginContext): Promise<{
        accessToken: string;
        refreshToken: string;
        expiresIn: number;
    }>;
    private recordLoginFailure;
    verifyAccessToken(token: string): Promise<{
        userId: string;
        sessionId: string;
    }>;
    logout(refreshPlain: string | undefined, accessSessionId: string | undefined): Promise<void>;
    logoutAllExcept(userId: string, exceptSessionId: string): Promise<number>;
}
//# sourceMappingURL=auth-service.d.ts.map