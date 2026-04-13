import fp from 'fastify-plugin';
import type { FastifyPluginAsync } from 'fastify';
import { Redis } from 'ioredis';

declare module 'fastify' {
  interface FastifyInstance {
    redis: Redis;
  }
}

const redisPlugin: FastifyPluginAsync<{ url: string }> = async (app, opts) => {
  const redis = new Redis(opts.url, { maxRetriesPerRequest: null });
  app.decorate('redis', redis);
  app.addHook('onClose', async () => {
    await redis.quit();
  });
};

export default fp(redisPlugin);
