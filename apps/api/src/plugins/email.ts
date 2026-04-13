import fp from 'fastify-plugin';
import type { FastifyPluginAsync } from 'fastify';
import { createDevEmailProvider, EmailService } from '@miniauth/email';

declare module 'fastify' {
  interface FastifyInstance {
    emailService: EmailService;
  }
}

const emailPlugin: FastifyPluginAsync = async (app) => {
  const provider = createDevEmailProvider(app.log);
  const emailService = new EmailService(provider, app.log);
  app.decorate('emailService', emailService);
};

export default fp(emailPlugin);
