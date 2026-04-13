import { PrismaClient } from '@prisma/client';
export { Prisma } from '@prisma/client';
export * from '@prisma/client';
const globalForPrisma = globalThis;
export function createPrismaClient() {
    return new PrismaClient({
        log: process.env.NODE_ENV === 'development'
            ? ['query', 'error', 'warn']
            : ['error'],
    });
}
export const prisma = globalForPrisma.prisma ?? createPrismaClient();
if (process.env.NODE_ENV !== 'production') {
    globalForPrisma.prisma = prisma;
}
//# sourceMappingURL=index.js.map