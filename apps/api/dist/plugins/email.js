import fp from 'fastify-plugin';
import { createDevEmailProvider, EmailService } from '@miniauth/email';
const emailPlugin = async (app) => {
    const provider = createDevEmailProvider(app.log);
    const emailService = new EmailService(provider, app.log);
    app.decorate('emailService', emailService);
};
export default fp(emailPlugin);
//# sourceMappingURL=email.js.map