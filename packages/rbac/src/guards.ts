import type { PrismaClient } from '@miniauth/db';

export async function userHasRole(
  prisma: PrismaClient,
  userId: string,
  roleName: string,
): Promise<boolean> {
  const row = await prisma.userRole.findFirst({
    where: { userId, role: { name: roleName } },
    select: { userId: true },
  });
  return !!row;
}

export async function userHasPermission(
  prisma: PrismaClient,
  userId: string,
  permissionName: string,
): Promise<boolean> {
  const row = await prisma.rolePermission.findFirst({
    where: {
      permission: { name: permissionName },
      role: { userRoles: { some: { userId } } },
    },
    select: { roleId: true },
  });
  return !!row;
}

export async function requireAdmin(prisma: PrismaClient, userId: string): Promise<boolean> {
  return userHasRole(prisma, userId, 'admin');
}
