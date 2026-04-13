export async function userHasRole(prisma, userId, roleName) {
    const row = await prisma.userRole.findFirst({
        where: { userId, role: { name: roleName } },
        select: { userId: true },
    });
    return !!row;
}
export async function userHasPermission(prisma, userId, permissionName) {
    const row = await prisma.rolePermission.findFirst({
        where: {
            permission: { name: permissionName },
            role: { userRoles: { some: { userId } } },
        },
        select: { roleId: true },
    });
    return !!row;
}
export async function requireAdmin(prisma, userId) {
    return userHasRole(prisma, userId, 'admin');
}
//# sourceMappingURL=guards.js.map