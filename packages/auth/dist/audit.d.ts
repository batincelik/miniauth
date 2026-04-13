import { Prisma, type PrismaClient, type AuditAction } from '@miniauth/db';
export declare function writeAudit(prisma: PrismaClient | Prisma.TransactionClient, input: {
    action: AuditAction;
    actorUserId?: string | null;
    targetType?: string;
    targetId?: string;
    ipAddress?: string | null;
    userAgent?: string | null;
    metadata?: Record<string, unknown>;
}): Promise<void>;
//# sourceMappingURL=audit.d.ts.map