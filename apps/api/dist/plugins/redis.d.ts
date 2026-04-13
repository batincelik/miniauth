import type { FastifyPluginAsync } from 'fastify';
import { Redis } from 'ioredis';
declare module 'fastify' {
    interface FastifyInstance {
        redis: Redis;
    }
}
declare const _default: FastifyPluginAsync<{
    url: string;
}>;
export default _default;
//# sourceMappingURL=redis.d.ts.map