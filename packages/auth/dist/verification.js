import { AuditAction, UserAccountStatus } from '@miniauth/db';
import { generateOpaqueToken, hashOpaqueToken } from '@miniauth/crypto';
import { AppError } from '@miniauth/shared';
import { writeAudit } from './audit.js';
export async function confirmEmailVerification(prisma, plainToken) {
    const hash = hashOpaqueToken(plainToken);
    const row = await prisma.verificationToken.findUnique({
        where: { tokenHash: hash },
        include: { user: true },
    });
    if (!row || row.usedAt) {
        throw new AppError('TOKEN_INVALID', 'Invalid or used verification token');
    }
    if (row.expiresAt < new Date()) {
        throw new AppError('TOKEN_EXPIRED', 'Verification token expired');
    }
    await prisma.$transaction(async (tx) => {
        await tx.verificationToken.update({
            where: { id: row.id },
            data: { usedAt: new Date() },
        });
        await tx.user.update({
            where: { id: row.userId },
            data: {
                emailVerifiedAt: new Date(),
                status: UserAccountStatus.ACTIVE,
            },
        });
        await writeAudit(tx, {
            action: AuditAction.EMAIL_VERIFIED,
            actorUserId: row.userId,
            targetType: 'user',
            targetId: row.userId,
        });
    });
    return { userId: row.userId };
}
export async function createVerificationResend(prisma, userId) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
        throw new AppError('NOT_FOUND', 'User not found');
    }
    if (user.emailVerifiedAt) {
        throw new AppError('CONFLICT', 'Email already verified');
    }
    await prisma.verificationToken.deleteMany({
        where: { userId, usedAt: null },
    });
    const plain = generateOpaqueToken();
    const tokenHash = hashOpaqueToken(plain);
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await prisma.verificationToken.create({
        data: { userId, tokenHash, expiresAt },
    });
    await writeAudit(prisma, {
        action: AuditAction.EMAIL_VERIFICATION_SENT,
        actorUserId: userId,
        targetType: 'user',
        targetId: userId,
    });
    return { plain };
}
//# sourceMappingURL=verification.js.map