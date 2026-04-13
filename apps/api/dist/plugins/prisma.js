import fp from 'fastify-plugin';
import { createPrismaClient } from '@miniauth/db';
const prismaPlugin = async (app) => {
    const prisma = createPrismaClient();
    app.decorate('prisma', prisma);
    app.addHook('onClose', async () => {
        await prisma.$disconnect();
    });
};
export default fp(prismaPlugin);
//# sourceMappingURL=prisma.js.map