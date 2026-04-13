import { AppError } from '@miniauth/shared';
import type { AuthLogger } from '@miniauth/auth';
import type { EmailProvider, SendEmailInput } from './types.js';

export class EmailService {
  constructor(
    private readonly provider: EmailProvider,
    private readonly logger: AuthLogger,
  ) {}

  async send(input: SendEmailInput): Promise<void> {
    try {
      await this.provider.send(input);
    } catch (e) {
      this.logger.error({ err: e }, 'email:send_failed');
      throw new AppError('EMAIL_FAILED', 'Failed to send email', { expose: false });
    }
  }
}
