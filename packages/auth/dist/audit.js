export async function writeAudit(prisma, input) {
    await prisma.auditLog.create({
        data: {
            action: input.action,
            actorUserId: input.actorUserId ?? undefined,
            targetType: input.targetType,
            targetId: input.targetId,
            ipAddress: input.ipAddress ?? undefined,
            userAgent: input.userAgent ?? undefined,
            metadata: (input.metadata ?? {}),
        },
    });
}
//# sourceMappingURL=audit.js.map