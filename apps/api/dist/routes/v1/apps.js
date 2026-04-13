import { z } from 'zod';
import { ApplicationStatus, AuditAction, RedirectUriKind } from '@miniauth/db';
import { AppError } from '@miniauth/shared';
import { generateClientSecret, hashClientSecret, generateOpaqueToken, } from '@miniauth/crypto';
import { attachAuthUser } from '../../hooks/require-auth.js';
import { listQuerySchema, parseSort } from '../../lib/pagination.js';
function newClientId() {
    return `app_${generateOpaqueToken(16)}`;
}
const createBody = z.object({
    name: z.string().min(2).max(120),
    slug: z
        .string()
        .min(2)
        .max(64)
        .regex(/^[a-z0-9-]+$/),
    isConfidential: z.boolean().default(true),
    redirectUris: z.array(z.string().url()).default([]),
    logoutUris: z.array(z.string().url()).default([]),
    allowedOrigins: z.array(z.string().min(1)).default([]),
    environment: z.string().max(64).optional(),
});
const patchBody = z.object({
    name: z.string().min(2).max(120).optional(),
    status: z.nativeEnum(ApplicationStatus).optional(),
    redirectUris: z.array(z.string().url()).optional(),
    logoutUris: z.array(z.string().url()).optional(),
    allowedOrigins: z.array(z.string().min(1)).optional(),
    environment: z.string().max(64).optional(),
});
const v1Apps = async (app) => {
    app.post('/', async (req) => {
        const user = await attachAuthUser(app, req);
        const body = createBody.parse(req.body);
        const existing = await app.prisma.application.findUnique({ where: { slug: body.slug } });
        if (existing) {
            throw new AppError('CONFLICT', 'Slug already in use');
        }
        const clientId = newClientId();
        let clientSecretPlain;
        let clientSecretHash = null;
        if (body.isConfidential) {
            clientSecretPlain = generateClientSecret();
            clientSecretHash = hashClientSecret(clientSecretPlain);
        }
        const appRow = await app.prisma.application.create({
            data: {
                name: body.name,
                slug: body.slug,
                clientId,
                clientSecretHash,
                isConfidential: body.isConfidential,
                status: ApplicationStatus.ACTIVE,
                environment: body.environment,
                createdById: user.id,
                redirectUris: {
                    create: [
                        ...body.redirectUris.map((uri) => ({
                            uri,
                            kind: RedirectUriKind.REDIRECT,
                        })),
                        ...body.logoutUris.map((uri) => ({
                            uri,
                            kind: RedirectUriKind.LOGOUT,
                        })),
                    ],
                },
                allowedOrigins: {
                    create: body.allowedOrigins.map((origin) => ({ origin })),
                },
            },
        });
        await app.prisma.auditLog.create({
            data: {
                action: AuditAction.APPLICATION_CREATED,
                actorUserId: user.id,
                targetType: 'application',
                targetId: appRow.id,
            },
        });
        return {
            success: true,
            data: {
                application: {
                    id: appRow.id,
                    name: appRow.name,
                    slug: appRow.slug,
                    clientId: appRow.clientId,
                    isConfidential: appRow.isConfidential,
                    status: appRow.status,
                },
                clientSecret: clientSecretPlain,
            },
        };
    });
    app.get('/', async (req) => {
        const user = await attachAuthUser(app, req);
        const q = listQuerySchema.parse(req.query);
        const { field, order } = parseSort(q.sort, ['name', 'slug', 'createdAt'], 'createdAt');
        const where = {
            createdById: user.id,
            ...(q.q
                ? {
                    OR: [
                        { name: { contains: q.q, mode: 'insensitive' } },
                        { slug: { contains: q.q, mode: 'insensitive' } },
                    ],
                }
                : {}),
        };
        const total = await app.prisma.application.count({ where });
        const items = await app.prisma.application.findMany({
            where,
            orderBy: { [field]: order },
            skip: (q.page - 1) * q.pageSize,
            take: q.pageSize,
            include: {
                redirectUris: true,
                allowedOrigins: true,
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
    app.get('/:id', async (req) => {
        const user = await attachAuthUser(app, req);
        const id = req.params.id;
        const row = await app.prisma.application.findFirst({
            where: { id, createdById: user.id },
            include: { redirectUris: true, allowedOrigins: true },
        });
        if (!row)
            throw new AppError('NOT_FOUND', 'Application not found');
        return { success: true, data: row };
    });
    app.patch('/:id', async (req) => {
        const user = await attachAuthUser(app, req);
        const id = req.params.id;
        const body = patchBody.parse(req.body);
        const existing = await app.prisma.application.findFirst({
            where: { id, createdById: user.id },
        });
        if (!existing)
            throw new AppError('NOT_FOUND', 'Application not found');
        await app.prisma.$transaction(async (tx) => {
            await tx.application.update({
                where: { id },
                data: {
                    ...(body.name !== undefined ? { name: body.name } : {}),
                    ...(body.status !== undefined ? { status: body.status } : {}),
                    ...(body.environment !== undefined ? { environment: body.environment } : {}),
                },
            });
            if (body.redirectUris || body.logoutUris) {
                await tx.applicationRedirectUri.deleteMany({ where: { applicationId: id } });
                const redirects = body.redirectUris ?? [];
                const logouts = body.logoutUris ?? [];
                if (redirects.length || logouts.length) {
                    await tx.applicationRedirectUri.createMany({
                        data: [
                            ...redirects.map((uri) => ({
                                applicationId: id,
                                uri,
                                kind: RedirectUriKind.REDIRECT,
                            })),
                            ...logouts.map((uri) => ({
                                applicationId: id,
                                uri,
                                kind: RedirectUriKind.LOGOUT,
                            })),
                        ],
                    });
                }
            }
            if (body.allowedOrigins) {
                await tx.applicationAllowedOrigin.deleteMany({ where: { applicationId: id } });
                if (body.allowedOrigins.length) {
                    await tx.applicationAllowedOrigin.createMany({
                        data: body.allowedOrigins.map((origin) => ({ applicationId: id, origin })),
                    });
                }
            }
            await tx.auditLog.create({
                data: {
                    action: AuditAction.APPLICATION_UPDATED,
                    actorUserId: user.id,
                    targetType: 'application',
                    targetId: id,
                },
            });
        });
        const row = await app.prisma.application.findFirst({
            where: { id },
            include: { redirectUris: true, allowedOrigins: true },
        });
        return { success: true, data: row };
    });
    app.delete('/:id', async (req) => {
        const user = await attachAuthUser(app, req);
        const id = req.params.id;
        const existing = await app.prisma.application.findFirst({
            where: { id, createdById: user.id },
        });
        if (!existing)
            throw new AppError('NOT_FOUND', 'Application not found');
        await app.prisma.application.delete({ where: { id } });
        await app.prisma.auditLog.create({
            data: {
                action: AuditAction.APPLICATION_DELETED,
                actorUserId: user.id,
                targetType: 'application',
                targetId: id,
            },
        });
        return { success: true, data: { ok: true } };
    });
};
export default v1Apps;
//# sourceMappingURL=apps.js.map