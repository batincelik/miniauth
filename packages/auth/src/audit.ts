import { Prisma, type PrismaClient, type AuditAction } from '@miniauth/db';

export async function writeAudit(
  prisma: PrismaClient | Prisma.TransactionClient,
  input: {
    action: AuditAction;
    actorUserId?: string | null;
    targetType?: string;
    targetId?: string;
    ipAddress?: string | null;
    userAgent?: string | null;
    metadata?: Record<string, unknown>;
  },
): Promise<void> {
  await prisma.auditLog.create({
    data: {
      action: input.action,
      actorUserId: input.actorUserId ?? undefined,
      targetType: input.targetType,
      targetId: input.targetId,
      ipAddress: input.ipAddress ?? undefined,
      userAgent: input.userAgent ?? undefined,
      metadata: (input.metadata ?? {}) as Prisma.InputJsonValue,
    },
  });
}
