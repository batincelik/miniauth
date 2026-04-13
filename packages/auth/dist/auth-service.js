import { randomUUID } from 'node:crypto';
import { AuditAction, LoginAttemptResult, UserAccountStatus } from '@miniauth/db';
import { generateOpaqueToken, hashOpaqueToken, hashPassword, signAccessToken, verifyAccessToken, verifyPassword, } from '@miniauth/crypto';
import { AppError } from '@miniauth/shared';
import { ROLE_USER } from '@miniauth/rbac';
import { assertCanAuthenticate } from './account-state.js';
import { writeAudit } from './audit.js';
import { getLockRemainingMs, getThrottleKey, isThrottled, recordFailedAttempt, resetThrottle, } from './login-throttle.js';
import { validatePasswordPolicy } from './password-policy.js';
export class AuthService {
    prisma;
    config;
    constructor(prisma, _logger, config) {
        this.prisma = prisma;
        this.config = config;
    }
    async register(input) {
        const email = input.email.trim().toLowerCase();
        const policy = validatePasswordPolicy(input.password);
        if (!policy.ok) {
            throw new AppError('VALIDATION_ERROR', policy.message);
        }
        const existing = await this.prisma.user.findUnique({ where: { email } });
        if (existing) {
            throw new AppError('CONFLICT', 'An account with this email already exists');
        }
        const passwordHash = await hashPassword(input.password);
        const verificationPlain = generateOpaqueToken();
        const verificationHash = hashOpaqueToken(verificationPlain);
        const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
        const user = await this.prisma.$transaction(async (tx) => {
            const role = await tx.role.findUnique({ where: { name: ROLE_USER } });
            if (!role) {
                throw new AppError('INTERNAL_ERROR', 'Role seed missing', { expose: false });
            }
            const u = await tx.user.create({
                data: {
                    email,
                    passwordHash,
                    status: UserAccountStatus.PENDING_VERIFICATION,
                    profile: input.displayName
                        ? { create: { displayName: input.displayName } }
                        : { create: {} },
                    roles: { create: { roleId: role.id } },
                },
            });
            await tx.verificationToken.create({
                data: {
                    userId: u.id,
                    tokenHash: verificationHash,
                    expiresAt,
                },
            });
            await writeAudit(tx, {
                action: AuditAction.USER_REGISTERED,
                actorUserId: u.id,
                targetType: 'user',
                targetId: u.id,
                metadata: { email },
            });
            return u;
        });
        return { userId: user.id, verificationToken: verificationPlain };
    }
    async login(emailRaw, password, ctx) {
        const email = emailRaw.trim().toLowerCase();
        const key = getThrottleKey(email, ctx.ipAddress ?? undefined);
        if (isThrottled(key)) {
            const ms = getLockRemainingMs(key);
            throw new AppError('RATE_LIMITED', `Too many attempts. Retry in ${Math.ceil(ms / 1000)}s`);
        }
        const user = await this.prisma.user.findUnique({ where: { email } });
        if (!user) {
            await this.recordLoginFailure(null, email, 'invalid_credentials', ctx);
            recordFailedAttempt(key);
            throw new AppError('UNAUTHORIZED', 'Invalid email or password');
        }
        const ok = await verifyPassword(user.passwordHash, password);
        if (!ok) {
            await this.recordLoginFailure(user.id, email, 'invalid_credentials', ctx);
            const st = recordFailedAttempt(key);
            await writeAudit(this.prisma, {
                action: AuditAction.LOGIN_FAILURE,
                actorUserId: user.id,
                targetType: 'user',
                targetId: user.id,
                ipAddress: ctx.ipAddress,
                userAgent: ctx.userAgent,
                metadata: { reason: 'invalid_password', attempts: st.failedAttempts },
            });
            throw new AppError('UNAUTHORIZED', 'Invalid email or password');
        }
        try {
            assertCanAuthenticate(user.status);
        }
        catch (e) {
            await this.recordLoginFailure(user.id, email, 'account_state', ctx);
            throw e;
        }
        resetThrottle(key);
        const familyId = randomUUID();
        const session = await this.prisma.session.create({
            data: {
                userId: user.id,
                familyId,
                ipAddress: ctx.ipAddress ?? undefined,
                userAgent: ctx.userAgent ?? undefined,
            },
        });
        const refreshPlain = generateOpaqueToken(48);
        const refreshHash = hashOpaqueToken(refreshPlain);
        const rtExpires = new Date(Date.now() + this.config.refreshTokenTtlSeconds * 1000);
        await this.prisma.refreshToken.create({
            data: {
                sessionId: session.id,
                userId: user.id,
                familyId,
                tokenHash: refreshHash,
                expiresAt: rtExpires,
            },
        });
        const accessToken = await signAccessToken({ sub: user.id, sid: session.id, typ: 'access' }, this.config.jwtSecret, this.config.issuer, this.config.accessTokenTtlSeconds);
        await this.prisma.user.update({
            where: { id: user.id },
            data: {
                failedLoginAttempts: 0,
                lastLoginAt: new Date(),
                lastLoginIp: ctx.ipAddress ?? undefined,
                lastLoginUserAgent: ctx.userAgent ?? undefined,
            },
        });
        await this.prisma.loginAttempt.create({
            data: {
                userId: user.id,
                email,
                result: LoginAttemptResult.SUCCESS,
                ipAddress: ctx.ipAddress ?? undefined,
                userAgent: ctx.userAgent ?? undefined,
            },
        });
        await writeAudit(this.prisma, {
            action: AuditAction.LOGIN_SUCCESS,
            actorUserId: user.id,
            targetType: 'session',
            targetId: session.id,
            ipAddress: ctx.ipAddress,
            userAgent: ctx.userAgent,
        });
        return {
            accessToken,
            refreshToken: refreshPlain,
            expiresIn: this.config.accessTokenTtlSeconds,
        };
    }
    async refresh(refreshPlain, _ctx) {
        const hash = hashOpaqueToken(refreshPlain);
        const existing = await this.prisma.refreshToken.findUnique({
            where: { tokenHash: hash },
            include: { session: true, user: true },
        });
        if (!existing || existing.revokedAt) {
            throw new AppError('TOKEN_INVALID', 'Invalid refresh token');
        }
        if (existing.expiresAt < new Date()) {
            throw new AppError('TOKEN_EXPIRED', 'Refresh token expired');
        }
        assertCanAuthenticate(existing.user.status);
        if (existing.session.revokedAt) {
            throw new AppError('TOKEN_REVOKED', 'Session has been revoked');
        }
        const newPlain = generateOpaqueToken(48);
        const newHash = hashOpaqueToken(newPlain);
        const rtExpires = new Date(Date.now() + this.config.refreshTokenTtlSeconds * 1000);
        await this.prisma.$transaction(async (tx) => {
            const newRt = await tx.refreshToken.create({
                data: {
                    sessionId: existing.sessionId,
                    userId: existing.userId,
                    familyId: existing.familyId,
                    tokenHash: newHash,
                    expiresAt: rtExpires,
                },
            });
            await tx.refreshToken.update({
                where: { id: existing.id },
                data: {
                    revokedAt: new Date(),
                    replacedById: newRt.id,
                },
            });
            await tx.session.update({
                where: { id: existing.sessionId },
                data: { lastActivityAt: new Date() },
            });
        });
        const accessToken = await signAccessToken({ sub: existing.userId, sid: existing.sessionId, typ: 'access' }, this.config.jwtSecret, this.config.issuer, this.config.accessTokenTtlSeconds);
        return {
            accessToken,
            refreshToken: newPlain,
            expiresIn: this.config.accessTokenTtlSeconds,
        };
    }
    async recordLoginFailure(userId, email, reason, ctx) {
        await this.prisma.loginAttempt.create({
            data: {
                userId: userId ?? undefined,
                email,
                result: LoginAttemptResult.FAILURE,
                reason,
                ipAddress: ctx.ipAddress ?? undefined,
                userAgent: ctx.userAgent ?? undefined,
            },
        });
    }
    async verifyAccessToken(token) {
        try {
            const claims = await verifyAccessToken(token, this.config.jwtSecret, this.config.issuer);
            return { userId: claims.sub, sessionId: claims.sid };
        }
        catch {
            throw new AppError('UNAUTHORIZED', 'Invalid or expired access token');
        }
    }
    async logout(refreshPlain, accessSessionId) {
        if (refreshPlain) {
            const hash = hashOpaqueToken(refreshPlain);
            const rt = await this.prisma.refreshToken.findUnique({
                where: { tokenHash: hash },
                include: { session: true },
            });
            if (rt && !rt.revokedAt) {
                await this.prisma.$transaction([
                    this.prisma.refreshToken.update({
                        where: { id: rt.id },
                        data: { revokedAt: new Date() },
                    }),
                    this.prisma.session.update({
                        where: { id: rt.sessionId },
                        data: { revokedAt: new Date() },
                    }),
                ]);
            }
        }
        else if (accessSessionId) {
            await this.prisma.session.update({
                where: { id: accessSessionId },
                data: { revokedAt: new Date() },
            });
            await this.prisma.refreshToken.updateMany({
                where: { sessionId: accessSessionId, revokedAt: null },
                data: { revokedAt: new Date() },
            });
        }
    }
    async logoutAllExcept(userId, exceptSessionId) {
        const res = await this.prisma.session.updateMany({
            where: {
                userId,
                id: { not: exceptSessionId },
                revokedAt: null,
            },
            data: { revokedAt: new Date() },
        });
        await this.prisma.refreshToken.updateMany({
            where: {
                userId,
                sessionId: { not: exceptSessionId },
                revokedAt: null,
            },
            data: { revokedAt: new Date() },
        });
        return res.count;
    }
}
//# sourceMappingURL=auth-service.js.map