import type { AuthLogger } from '@miniauth/auth';
import type { EmailProvider, SendEmailInput } from './types.js';

/** Logs email content; use in development and tests. */
export function createDevEmailProvider(logger: AuthLogger): EmailProvider {
  return {
    async send(input: SendEmailInput): Promise<void> {
      logger.info(
        { to: input.to, template: input.template, subject: input.subject },
        'email:dev',
      );
      logger.debug({ body: input.text }, 'email:dev_body');
    },
  };
}
