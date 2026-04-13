import type { FastifyPluginAsync } from 'fastify';
import { createPrismaClient } from '@miniauth/db';
declare module 'fastify' {
    interface FastifyInstance {
        prisma: ReturnType<typeof createPrismaClient>;
    }
}
declare const _default: FastifyPluginAsync;
export default _default;
//# sourceMappingURL=prisma.d.ts.map