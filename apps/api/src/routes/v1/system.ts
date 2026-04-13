import type { FastifyPluginAsync } from 'fastify';

const v1System: FastifyPluginAsync = async (app) => {
  app.get('/health', async () => ({
    success: true,
    data: { status: 'ok', service: 'miniauth-api' },
  }));

  app.get('/live', async () => ({
    success: true,
    data: { status: 'live' },
  }));

  app.get('/ready', async (req, reply) => {
    const requestId = (req as { requestId?: string }).requestId ?? '';
    try {
      await app.prisma.$queryRaw`SELECT 1`;
      await app.redis.ping();
      return { success: true, data: { status: 'ready' } };
    } catch (e) {
      app.log.error({ err: e }, 'ready_check_failed');
      return reply.status(503).send({
        success: false,
        error: {
          code: 'SERVICE_UNAVAILABLE',
          message: 'Not ready',
          requestId,
        },
      });
    }
  });
};

export default v1System;
