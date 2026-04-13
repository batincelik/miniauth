import type { FastifyPluginAsync } from 'fastify';
import { EmailService } from '@miniauth/email';
declare module 'fastify' {
    interface FastifyInstance {
        emailService: EmailService;
    }
}
declare const _default: FastifyPluginAsync;
export default _default;
//# sourceMappingURL=email.d.ts.map