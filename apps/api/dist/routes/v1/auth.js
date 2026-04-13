import { z } from 'zod';
import { AuditAction } from '@miniauth/db';
import { AppError } from '@miniauth/shared';
import { changePassword, confirmEmailVerification, createVerificationResend, passwordSchema, requestPasswordReset, resetPasswordWithToken, } from '@miniauth/auth';
import { attachAuthUser } from '../../hooks/require-auth.js';
import { EMAIL_QUEUE_NAME } from '../../queue/email-queue.js';
import { Queue } from 'bullmq';
const registerBody = z.object({
    email: z.string().email(),
    password: passwordSchema,
    displayName: z.string().min(1).max(120).optional(),
});
const loginBody = z.object({
    email: z.string().email(),
    password: z.string().min(1),
});
const refreshBody = z.object({
    refreshToken: z.string().min(1),
});
const logoutBody = z
    .object({
    refreshToken: z.string().optional(),
})
    .optional();
const verifyConfirmBody = z.object({
    token: z.string().min(1),
});
const forgotBody = z.object({
    email: z.string().email(),
});
const resetBody = z.object({
    token: z.string().min(1),
    password: passwordSchema,
    revokeSessions: z.boolean().optional(),
});
const changeBody = z.object({
    currentPassword: z.string().min(1),
    newPassword: passwordSchema,
    revokeOtherSessions: z.boolean().optional(),
});
const v1Auth = async (app, opts) => {
    const emailQueue = new Queue(EMAIL_QUEUE_NAME, {
        connection: { url: opts.redisUrl },
    });
    app.post('/register', async (req) => {
        const body = registerBody.parse(req.body);
        const { userId, verificationToken } = await app.authService.register(body);
        await emailQueue.add('verification', {
            to: body.email,
            token: verificationToken,
            webUrl: opts.publicWebUrl,
        }, { removeOnComplete: true });
        return {
            success: true,
            data: {
                userId,
                message: 'Registration successful. Check your email to verify your account.',
            },
        };
    });
    app.post('/login', async (req) => {
        const body = loginBody.parse(req.body);
        const tokens = await app.authService.login(body.email, body.password, {
            ipAddress: req.ip,
            userAgent: req.headers['user-agent'],
        });
        return { success: true, data: tokens };
    });
    app.post('/refresh', async (req) => {
        const body = refreshBody.parse(req.body);
        const tokens = await app.authService.refresh(body.refreshToken, {
            ipAddress: req.ip,
            userAgent: req.headers['user-agent'],
        });
        return { success: true, data: tokens };
    });
    app.post('/logout', async (req) => {
        const body = logoutBody.parse(req.body ?? {});
        let sessionId;
        let actorUserId;
        const auth = req.headers.authorization;
        if (auth?.startsWith('Bearer ')) {
            try {
                const t = auth.slice('Bearer '.length).trim();
                const v = await app.authService.verifyAccessToken(t);
                sessionId = v.sessionId;
                actorUserId = v.userId;
            }
            catch {
                /* ignore */
            }
        }
        await app.authService.logout(body?.refreshToken, sessionId);
        await app.prisma.auditLog.create({
            data: {
                action: AuditAction.LOGOUT,
                actorUserId,
                ipAddress: req.ip,
                userAgent: req.headers['user-agent'],
            },
        });
        return { success: true, data: { ok: true } };
    });
    app.post('/logout-all', async (req) => {
        const user = await attachAuthUser(app, req);
        const n = await app.authService.logoutAllExcept(user.id, user.sessionId);
        await app.prisma.auditLog.create({
            data: {
                action: AuditAction.LOGOUT_ALL,
                actorUserId: user.id,
                metadata: { revokedOtherSessions: n },
                ipAddress: req.ip,
                userAgent: req.headers['user-agent'],
            },
        });
        return { success: true, data: { revokedSessions: n } };
    });
    app.get('/me', async (req) => {
        const user = await attachAuthUser(app, req);
        const full = await app.prisma.user.findUnique({
            where: { id: user.id },
            include: {
                profile: true,
                roles: { include: { role: true } },
            },
        });
        if (!full)
            throw new AppError('NOT_FOUND', 'User not found');
        return {
            success: true,
            data: {
                id: full.id,
                email: full.email,
                status: full.status,
                emailVerifiedAt: full.emailVerifiedAt,
                lastLoginAt: full.lastLoginAt,
                profile: full.profile,
                roles: full.roles.map((r) => r.role.name),
            },
        };
    });
    app.post('/verify-email/request', async (req) => {
        const user = await attachAuthUser(app, req);
        const { plain } = await createVerificationResend(app.prisma, user.id);
        const email = (await app.prisma.user.findUnique({ where: { id: user.id } }))?.email;
        if (email) {
            await emailQueue.add('verification', { to: email, token: plain, webUrl: opts.publicWebUrl }, { removeOnComplete: true });
        }
        return { success: true, data: { message: 'If eligible, a verification email will be sent.' } };
    });
    app.post('/verify-email/confirm', async (req) => {
        const body = verifyConfirmBody.parse(req.body);
        await confirmEmailVerification(app.prisma, body.token);
        return { success: true, data: { ok: true } };
    });
    app.post('/password/forgot', async (req) => {
        const body = forgotBody.parse(req.body);
        const res = await requestPasswordReset(app.prisma, body.email, {
            ip: req.ip,
            userAgent: req.headers['user-agent'],
        });
        if (res.plain && res.userId) {
            const email = body.email;
            await emailQueue.add('password_reset', { to: email, token: res.plain, webUrl: opts.publicWebUrl }, { removeOnComplete: true });
        }
        return {
            success: true,
            data: {
                message: 'If an account exists for this email, password reset instructions have been sent.',
            },
        };
    });
    app.post('/password/reset', async (req) => {
        const body = resetBody.parse(req.body);
        await resetPasswordWithToken(app.prisma, body.token, body.password, body.revokeSessions ?? true);
        return { success: true, data: { ok: true } };
    });
    app.get('/login-history', async (req) => {
        const user = await attachAuthUser(app, req);
        const attempts = await app.prisma.loginAttempt.findMany({
            where: { userId: user.id },
            orderBy: { createdAt: 'desc' },
            take: 50,
        });
        return { success: true, data: { items: attempts } };
    });
    app.post('/password/change', async (req) => {
        const body = changeBody.parse(req.body);
        const user = await attachAuthUser(app, req);
        await changePassword(app.prisma, user.id, body.currentPassword, body.newPassword, {
            revokeOtherSessions: body.revokeOtherSessions ?? false,
            currentSessionId: user.sessionId,
        });
        return { success: true, data: { ok: true } };
    });
};
export default v1Auth;
//# sourceMappingURL=auth.js.map