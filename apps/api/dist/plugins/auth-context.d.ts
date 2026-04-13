import type { FastifyPluginAsync } from 'fastify';
import { AuthService } from '@miniauth/auth';
import type { Env } from '../env.js';
declare module 'fastify' {
    interface FastifyInstance {
        authService: AuthService;
    }
}
declare const _default: FastifyPluginAsync<{
    env: Env;
}>;
export default _default;
//# sourceMappingURL=auth-context.d.ts.map