import fp from 'fastify-plugin';
import { AuthService } from '@miniauth/auth';
const plugin = async (app, opts) => {
    const authService = new AuthService(app.prisma, app.log, {
        accessTokenTtlSeconds: opts.env.ACCESS_TOKEN_TTL_SECONDS,
        refreshTokenTtlSeconds: opts.env.REFRESH_TOKEN_TTL_SECONDS,
        jwtSecret: new TextEncoder().encode(opts.env.JWT_SECRET),
        issuer: opts.env.JWT_ISSUER,
    });
    app.decorate('authService', authService);
};
export default fp(plugin);
//# sourceMappingURL=auth-context.js.map