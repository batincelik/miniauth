import { AuditAction } from '@miniauth/db';
import { AppError } from '@miniauth/shared';
import { attachAuthUser } from '../../hooks/require-auth.js';
import { listQuerySchema } from '../../lib/pagination.js';
const v1Sessions = async (app) => {
    app.get('/', async (req) => {
        const user = await attachAuthUser(app, req);
        const q = listQuerySchema.parse(req.query);
        const where = { userId: user.id, revokedAt: null };
        const total = await app.prisma.session.count({ where });
        const sessions = await app.prisma.session.findMany({
            where,
            orderBy: { lastActivityAt: q.order === 'asc' ? 'asc' : 'desc' },
            skip: (q.page - 1) * q.pageSize,
            take: q.pageSize,
        });
        return {
            success: true,
            data: {
                items: sessions.map((s) => ({
                    id: s.id,
                    familyId: s.familyId,
                    ipAddress: s.ipAddress,
                    userAgent: s.userAgent,
                    lastActivityAt: s.lastActivityAt,
                    createdAt: s.createdAt,
                    isCurrent: s.id === user.sessionId,
                })),
                page: q.page,
                pageSize: q.pageSize,
                total,
                totalPages: Math.max(1, Math.ceil(total / q.pageSize)),
            },
        };
    });
    app.delete('/:id', async (req) => {
        const user = await attachAuthUser(app, req);
        const id = req.params.id;
        const session = await app.prisma.session.findFirst({
            where: { id, userId: user.id },
        });
        if (!session) {
            throw new AppError('NOT_FOUND', 'Session not found');
        }
        await app.prisma.$transaction([
            app.prisma.session.update({
                where: { id },
                data: { revokedAt: new Date() },
            }),
            app.prisma.refreshToken.updateMany({
                where: { sessionId: id, revokedAt: null },
                data: { revokedAt: new Date() },
            }),
        ]);
        await app.prisma.auditLog.create({
            data: {
                action: AuditAction.SESSION_REVOKED,
                actorUserId: user.id,
                targetType: 'session',
                targetId: id,
                metadata: { self: id === user.sessionId },
            },
        });
        return { success: true, data: { ok: true } };
    });
    app.delete('/', async (req) => {
        const user = await attachAuthUser(app, req);
        const n = await app.authService.logoutAllExcept(user.id, user.sessionId);
        await app.prisma.auditLog.create({
            data: {
                action: AuditAction.SESSIONS_REVOKED_ALL,
                actorUserId: user.id,
                metadata: { revokedOtherSessions: n },
            },
        });
        return { success: true, data: { revokedSessions: n } };
    });
};
export default v1Sessions;
//# sourceMappingURL=sessions.js.map