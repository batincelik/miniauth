import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import { createLogger } from '@miniauth/logger';
import prismaPlugin from './plugins/prisma.js';
import redisPlugin from './plugins/redis.js';
import authContextPlugin from './plugins/auth-context.js';
import emailPlugin from './plugins/email.js';
import v1System from './routes/v1/system.js';
import v1Auth from './routes/v1/auth.js';
import v1Sessions from './routes/v1/sessions.js';
import v1Apps from './routes/v1/apps.js';
import v1Admin from './routes/v1/admin.js';
import v1ApiKeys from './routes/v1/api-keys.js';
import v1OAuth from './routes/v1/oauth.js';
import { errorHandler } from './error-handler.js';
import { getOrCreateRequestId, REQUEST_ID_HEADER } from './request-id.js';
import { requireAdminHook } from './hooks/require-admin.js';
export async function buildApp(env) {
    const app = Fastify({
        logger: createLogger({
            name: 'miniauth-api',
            level: env.LOG_LEVEL ?? 'info',
        }),
        bodyLimit: 1048576,
        requestIdHeader: REQUEST_ID_HEADER,
        genReqId: (req) => getOrCreateRequestId(req.headers),
    });
    app.setErrorHandler(errorHandler);
    app.addHook('onRequest', async (req, reply) => {
        req.requestId = req.id;
        reply.header(REQUEST_ID_HEADER, req.id);
    });
    await app.register(helmet, {
        global: true,
        contentSecurityPolicy: env.NODE_ENV === 'production',
    });
    await app.register(cors, {
        origin: env.WEB_ORIGIN ?? true,
        credentials: true,
    });
    await app.register(rateLimit, {
        global: true,
        max: 300,
        timeWindow: '1 minute',
        keyGenerator: (req) => req.ip ?? 'unknown',
    });
    await app.register(prismaPlugin);
    await app.register(redisPlugin, { url: env.REDIS_URL });
    await app.register(authContextPlugin, { env });
    await app.register(emailPlugin);
    const publicWebUrl = env.PUBLIC_WEB_URL ?? env.WEB_ORIGIN ?? 'http://localhost:3000';
    await app.register(v1System, { prefix: '/api/v1' });
    await app.register(v1Auth, {
        prefix: '/api/v1/auth',
        publicWebUrl,
        redisUrl: env.REDIS_URL,
    });
    await app.register(v1Sessions, { prefix: '/api/v1/sessions' });
    await app.register(v1Apps, { prefix: '/api/v1/apps' });
    await app.register(v1ApiKeys, { prefix: '/api/v1/api-keys' });
    await app.register(v1OAuth, { prefix: '/api/v1/oauth', issuer: env.JWT_ISSUER });
    await app.register(async (scope) => {
        scope.addHook('preHandler', requireAdminHook);
        await scope.register(v1Admin);
    }, { prefix: '/api/v1/admin' });
    return app;
}
//# sourceMappingURL=app.js.map