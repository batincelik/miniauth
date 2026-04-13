import type { FastifyRequest, FastifyReply } from 'fastify';
import { AppError } from '@miniauth/shared';
import { requireAdmin } from '@miniauth/rbac';
import { attachAuthUser } from './require-auth.js';

export async function requireAdminHook(req: FastifyRequest, _reply: FastifyReply): Promise<void> {
  const app = req.server;
  const user = await attachAuthUser(app, req);
  const ok = await requireAdmin(app.prisma, user.id);
  if (!ok) {
    throw new AppError('FORBIDDEN', 'Admin access required');
  }
}
