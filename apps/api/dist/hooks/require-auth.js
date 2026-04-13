import { AppError } from '@miniauth/shared';
export async function attachAuthUser(app, req) {
    const auth = req.headers.authorization;
    if (!auth?.startsWith('Bearer ')) {
        throw new AppError('UNAUTHORIZED', 'Missing bearer token');
    }
    const token = auth.slice('Bearer '.length).trim();
    const { userId, sessionId } = await app.authService.verifyAccessToken(token);
    const session = await app.prisma.session.findFirst({
        where: { id: sessionId, userId, revokedAt: null },
    });
    if (!session) {
        throw new AppError('UNAUTHORIZED', 'Session is no longer valid');
    }
    const user = await app.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
        throw new AppError('UNAUTHORIZED', 'User not found');
    }
    req.authUser = { id: userId, sessionId };
    return req.authUser;
}
export async function requireAuth(req, _reply) {
    const app = req.server;
    await attachAuthUser(app, req);
}
//# sourceMappingURL=require-auth.js.map