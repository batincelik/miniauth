import { AppError } from '@miniauth/shared';
import { requireAdmin } from '@miniauth/rbac';
import { attachAuthUser } from './require-auth.js';
export async function requireAdminHook(req, _reply) {
    const app = req.server;
    const user = await attachAuthUser(app, req);
    const ok = await requireAdmin(app.prisma, user.id);
    if (!ok) {
        throw new AppError('FORBIDDEN', 'Admin access required');
    }
}
//# sourceMappingURL=require-admin.js.map