import type { PrismaClient } from '@miniauth/db';
export declare function userHasRole(prisma: PrismaClient, userId: string, roleName: string): Promise<boolean>;
export declare function userHasPermission(prisma: PrismaClient, userId: string, permissionName: string): Promise<boolean>;
export declare function requireAdmin(prisma: PrismaClient, userId: string): Promise<boolean>;
//# sourceMappingURL=guards.d.ts.map