import fp from 'fastify-plugin';
import type { FastifyPluginAsync } from 'fastify';
import { createPrismaClient } from '@miniauth/db';

declare module 'fastify' {
  interface FastifyInstance {
    prisma: ReturnType<typeof createPrismaClient>;
  }
}

const prismaPlugin: FastifyPluginAsync = async (app) => {
  const prisma = createPrismaClient();
  app.decorate('prisma', prisma);
  app.addHook('onClose', async () => {
    await prisma.$disconnect();
  });
};

export default fp(prismaPlugin);
