import { AuditAction } from '@miniauth/db';
import { generateOpaqueToken, hashOpaqueToken, hashPassword, verifyPassword } from '@miniauth/crypto';
import { AppError } from '@miniauth/shared';
import { validatePasswordPolicy } from './password-policy.js';
import { writeAudit } from './audit.js';
export async function requestPasswordReset(prisma, emailRaw, meta) {
    const email = emailRaw.trim().toLowerCase();
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
        return {};
    }
    await prisma.passwordResetToken.deleteMany({
        where: { userId: user.id, usedAt: null },
    });
    const plain = generateOpaqueToken();
    const tokenHash = hashOpaqueToken(plain);
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
    await prisma.passwordResetToken.create({
        data: { userId: user.id, tokenHash, expiresAt },
    });
    await writeAudit(prisma, {
        action: AuditAction.PASSWORD_RESET_REQUESTED,
        actorUserId: user.id,
        targetType: 'user',
        targetId: user.id,
        ipAddress: meta.ip,
        userAgent: meta.userAgent,
    });
    return { plain, userId: user.id };
}
export async function resetPasswordWithToken(prisma, plainToken, newPassword, revokeSessions) {
    const policy = validatePasswordPolicy(newPassword);
    if (!policy.ok) {
        throw new AppError('VALIDATION_ERROR', policy.message);
    }
    const hash = hashOpaqueToken(plainToken);
    const row = await prisma.passwordResetToken.findUnique({
        where: { tokenHash: hash },
        include: { user: true },
    });
    if (!row || row.usedAt) {
        throw new AppError('TOKEN_INVALID', 'Invalid or used reset token');
    }
    if (row.expiresAt < new Date()) {
        throw new AppError('TOKEN_EXPIRED', 'Reset token expired');
    }
    const passwordHash = await hashPassword(newPassword);
    await prisma.$transaction(async (tx) => {
        await tx.passwordResetToken.update({
            where: { id: row.id },
            data: { usedAt: new Date() },
        });
        await tx.user.update({
            where: { id: row.userId },
            data: { passwordHash },
        });
        if (revokeSessions) {
            await tx.session.updateMany({
                where: { userId: row.userId, revokedAt: null },
                data: { revokedAt: new Date() },
            });
            await tx.refreshToken.updateMany({
                where: { userId: row.userId, revokedAt: null },
                data: { revokedAt: new Date() },
            });
        }
        await writeAudit(tx, {
            action: AuditAction.PASSWORD_CHANGED,
            actorUserId: row.userId,
            targetType: 'user',
            targetId: row.userId,
            metadata: { via: 'reset' },
        });
    });
}
export async function changePassword(prisma, userId, currentPassword, newPassword, options) {
    const policy = validatePasswordPolicy(newPassword);
    if (!policy.ok) {
        throw new AppError('VALIDATION_ERROR', policy.message);
    }
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
        throw new AppError('NOT_FOUND', 'User not found');
    }
    const ok = await verifyPassword(user.passwordHash, currentPassword);
    if (!ok) {
        throw new AppError('UNAUTHORIZED', 'Current password is incorrect');
    }
    const passwordHash = await hashPassword(newPassword);
    await prisma.$transaction(async (tx) => {
        await tx.user.update({
            where: { id: userId },
            data: { passwordHash },
        });
        if (options.revokeOtherSessions) {
            const sid = options.currentSessionId;
            await tx.session.updateMany({
                where: {
                    userId,
                    revokedAt: null,
                    ...(sid ? { id: { not: sid } } : {}),
                },
                data: { revokedAt: new Date() },
            });
            await tx.refreshToken.updateMany({
                where: {
                    userId,
                    revokedAt: null,
                    ...(sid ? { sessionId: { not: sid } } : {}),
                },
                data: { revokedAt: new Date() },
            });
        }
        await writeAudit(tx, {
            action: AuditAction.PASSWORD_CHANGED,
            actorUserId: userId,
            targetType: 'user',
            targetId: userId,
            metadata: { via: 'change', revokeOtherSessions: options.revokeOtherSessions },
        });
    });
}
//# sourceMappingURL=password-flows.js.map