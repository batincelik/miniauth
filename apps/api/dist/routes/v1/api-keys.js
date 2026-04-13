import { z } from 'zod';
import { ApiKeyStatus, AuditAction } from '@miniauth/db';
import { AppError } from '@miniauth/shared';
import { generateOpaqueToken, hashOpaqueToken } from '@miniauth/crypto';
import { attachAuthUser } from '../../hooks/require-auth.js';
import { listQuerySchema } from '../../lib/pagination.js';
const createBody = z.object({
    name: z.string().min(2).max(120),
    scopes: z.array(z.string()).optional(),
    expiresInDays: z.number().int().min(1).max(365).optional(),
});
const v1ApiKeys = async (app) => {
    app.post('/', async (req) => {
        const user = await attachAuthUser(app, req);
        const body = createBody.parse(req.body);
        const plain = `mk_${generateOpaqueToken(24)}`;
        const keyHash = hashOpaqueToken(plain);
        const prefix = plain.slice(0, 12);
        const expiresAt = body.expiresInDays
            ? new Date(Date.now() + body.expiresInDays * 86400000)
            : undefined;
        const row = await app.prisma.apiKey.create({
            data: {
                userId: user.id,
                name: body.name,
                prefix,
                keyHash,
                scopes: body.scopes ?? [],
                expiresAt,
            },
        });
        await app.prisma.auditLog.create({
            data: {
                action: AuditAction.API_KEY_CREATED,
                actorUserId: user.id,
                targetType: 'api_key',
                targetId: row.id,
            },
        });
        return {
            success: true,
            data: {
                id: row.id,
                name: row.name,
                prefix: row.prefix,
                apiKey: plain,
                expiresAt: row.expiresAt,
            },
        };
    });
    app.get('/', async (req) => {
        const user = await attachAuthUser(app, req);
        const q = listQuerySchema.parse(req.query);
        const where = { userId: user.id, status: ApiKeyStatus.ACTIVE };
        const total = await app.prisma.apiKey.count({ where });
        const items = await app.prisma.apiKey.findMany({
            where,
            orderBy: { createdAt: q.order === 'asc' ? 'asc' : 'desc' },
            skip: (q.page - 1) * q.pageSize,
            take: q.pageSize,
            select: {
                id: true,
                name: true,
                prefix: true,
                scopes: true,
                lastUsedAt: true,
                expiresAt: true,
                createdAt: true,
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
    app.delete('/:id', async (req) => {
        const user = await attachAuthUser(app, req);
        const id = req.params.id;
        const key = await app.prisma.apiKey.findFirst({
            where: { id, userId: user.id },
        });
        if (!key)
            throw new AppError('NOT_FOUND', 'API key not found');
        await app.prisma.apiKey.update({
            where: { id },
            data: { status: ApiKeyStatus.REVOKED, revokedAt: new Date() },
        });
        await app.prisma.auditLog.create({
            data: {
                action: AuditAction.API_KEY_REVOKED,
                actorUserId: user.id,
                targetType: 'api_key',
                targetId: id,
            },
        });
        return { success: true, data: { ok: true } };
    });
};
export default v1ApiKeys;
//# sourceMappingURL=api-keys.js.map