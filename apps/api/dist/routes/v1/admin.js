import { z } from 'zod';
import { AuditAction, UserAccountStatus } from '@miniauth/db';
import { AppError } from '@miniauth/shared';
import { listQuerySchema, parseSort } from '../../lib/pagination.js';
const statusBody = z.object({
    status: z.nativeEnum(UserAccountStatus),
    reason: z.string().max(500).optional(),
});
const v1Admin = async (app) => {
    app.get('/users', async (req) => {
        const q = listQuerySchema.parse(req.query);
        const { field, order } = parseSort(q.sort, ['email', 'createdAt', 'lastLoginAt'], 'createdAt');
        const where = q.q
            ? {
                OR: [{ email: { contains: q.q, mode: 'insensitive' } }],
            }
            : {};
        const total = await app.prisma.user.count({ where });
        const items = await app.prisma.user.findMany({
            where,
            orderBy: { [field]: order },
            skip: (q.page - 1) * q.pageSize,
            take: q.pageSize,
            select: {
                id: true,
                email: true,
                status: true,
                emailVerifiedAt: true,
                lastLoginAt: true,
                createdAt: true,
                roles: { include: { role: true } },
            },
        });
        return {
            success: true,
            data: {
                items,
                page: q.page,
                pageSize: q.pageSize,
                total,
                totalPages: Math.max(1, Math.ceil(total / q.pageSize)),
            },
        };
    });
    app.get('/users/:id', async (req) => {
        const id = req.params.id;
        const user = await app.prisma.user.findUnique({
            where: { id },
            include: {
                profile: true,
                roles: { include: { role: true } },
                sessions: {
                    where: { revokedAt: null },
                    orderBy: { lastActivityAt: 'desc' },
                    take: 20,
                },
            },
        });
        if (!user)
            throw new AppError('NOT_FOUND', 'User not found');
        return { success: true, data: user };
    });
    app.patch('/users/:id/status', async (req) => {
        const admin = req.authUser;
        if (!admin)
            throw new AppError('UNAUTHORIZED', 'Unauthorized');
        const id = req.params.id;
        const body = statusBody.parse(req.body);
        if (id === admin.id && body.status !== UserAccountStatus.ACTIVE) {
            throw new AppError('FORBIDDEN', 'Cannot demote own account');
        }
        await app.prisma.user.update({
            where: { id },
            data: { status: body.status },
        });
        await app.prisma.auditLog.create({
            data: {
                action: AuditAction.ADMIN_USER_STATUS_CHANGED,
                actorUserId: admin.id,
                targetType: 'user',
                targetId: id,
                metadata: { status: body.status, reason: body.reason },
            },
        });
        return { success: true, data: { ok: true } };
    });
    app.get('/audit', async (req) => {
        const q = listQuerySchema.parse(req.query);
        const filterAction = req.query.action;
        const where = filterAction
            ? { action: filterAction }
            : {};
        const total = await app.prisma.auditLog.count({ where });
        const items = await app.prisma.auditLog.findMany({
            where,
            orderBy: { createdAt: q.order === 'asc' ? 'asc' : 'desc' },
            skip: (q.page - 1) * q.pageSize,
            take: q.pageSize,
        });
        return {
            success: true,
            data: {
                items,
                page: q.page,
                pageSize: q.pageSize,
                total,
                totalPages: Math.max(1, Math.ceil(total / q.pageSize)),
            },
        };
    });
    app.get('/security-events', async (req) => {
        const q = listQuerySchema.parse(req.query);
        const email = req.query.email;
        const where = email
            ? {
                email: { equals: email, mode: 'insensitive' },
            }
            : {};
        const total = await app.prisma.loginAttempt.count({ where });
        const items = await app.prisma.loginAttempt.findMany({
            where,
            orderBy: { createdAt: q.order === 'asc' ? 'asc' : 'desc' },
            skip: (q.page - 1) * q.pageSize,
            take: q.pageSize,
        });
        return {
            success: true,
            data: {
                items,
                page: q.page,
                pageSize: q.pageSize,
                total,
                totalPages: Math.max(1, Math.ceil(total / q.pageSize)),
            },
        };
    });
};
export default v1Admin;
//# sourceMappingURL=admin.js.map