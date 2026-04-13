import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main(): Promise<void> {
  const perms = [
    { name: 'admin:read', description: 'Read admin resources' },
    { name: 'admin:write', description: 'Write admin resources' },
    { name: 'apps:manage', description: 'Manage applications' },
  ];
  for (const p of perms) {
    await prisma.permission.upsert({
      where: { name: p.name },
      update: {},
      create: p,
    });
  }

  const userRole = await prisma.role.upsert({
    where: { name: 'user' },
    update: {},
    create: { name: 'user', description: 'Standard user' },
  });

  const adminRole = await prisma.role.upsert({
    where: { name: 'admin' },
    update: {},
    create: { name: 'admin', description: 'Platform administrator' },
  });

  const adminRead = await prisma.permission.findUniqueOrThrow({ where: { name: 'admin:read' } });
  const adminWrite = await prisma.permission.findUniqueOrThrow({ where: { name: 'admin:write' } });
  const appsManage = await prisma.permission.findUniqueOrThrow({ where: { name: 'apps:manage' } });

  for (const pid of [adminRead.id, adminWrite.id, appsManage.id]) {
    await prisma.rolePermission.upsert({
      where: { roleId_permissionId: { roleId: adminRole.id, permissionId: pid } },
      update: {},
      create: { roleId: adminRole.id, permissionId: pid },
    });
  }

  const seedAdminEmail = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const seedAdminPassword = process.env.SEED_ADMIN_PASSWORD;
  if (seedAdminEmail && seedAdminPassword) {
    const { hashPassword } = await import('@miniauth/crypto');
    const passwordHash = await hashPassword(seedAdminPassword);
    const admin = await prisma.user.upsert({
      where: { email: seedAdminEmail },
      update: {},
      create: {
        email: seedAdminEmail,
        passwordHash,
        status: 'ACTIVE',
        emailVerifiedAt: new Date(),
        profile: { create: {} },
        roles: { create: { roleId: adminRole.id } },
      },
    });
    await prisma.userRole.upsert({
      where: { userId_roleId: { userId: admin.id, roleId: adminRole.id } },
      update: {},
      create: { userId: admin.id, roleId: adminRole.id },
    });
    console.log('Seeded admin user:', seedAdminEmail);
  }

  console.log('Seed complete: roles', userRole.name, adminRole.name);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
