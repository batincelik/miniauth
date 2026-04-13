import type { PrismaClient } from '@miniauth/db';
export declare function confirmEmailVerification(prisma: PrismaClient, plainToken: string): Promise<{
    userId: string;
}>;
export declare function createVerificationResend(prisma: PrismaClient, userId: string): Promise<{
    plain: string;
}>;
//# sourceMappingURL=verification.d.ts.map