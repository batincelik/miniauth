import fp from 'fastify-plugin';
import { Redis } from 'ioredis';
const redisPlugin = async (app, opts) => {
    const redis = new Redis(opts.url, { maxRetriesPerRequest: null });
    app.decorate('redis', redis);
    app.addHook('onClose', async () => {
        await redis.quit();
    });
};
export default fp(redisPlugin);
//# sourceMappingURL=redis.js.map