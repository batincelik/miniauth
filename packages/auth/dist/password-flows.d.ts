import type { PrismaClient } from '@miniauth/db';
export declare function requestPasswordReset(prisma: PrismaClient, emailRaw: string, meta: {
    ip?: string | null;
    userAgent?: string | null;
}): Promise<{
    plain?: string;
    userId?: string;
}>;
export declare function resetPasswordWithToken(prisma: PrismaClient, plainToken: string, newPassword: string, revokeSessions: boolean): Promise<void>;
export declare function changePassword(prisma: PrismaClient, userId: string, currentPassword: string, newPassword: string, options: {
    revokeOtherSessions: boolean;
    currentSessionId?: string;
}): Promise<void>;
//# sourceMappingURL=password-flows.d.ts.map