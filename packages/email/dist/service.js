import { AppError } from '@miniauth/shared';
export class EmailService {
    provider;
    logger;
    constructor(provider, logger) {
        this.provider = provider;
        this.logger = logger;
    }
    async send(input) {
        try {
            await this.provider.send(input);
        }
        catch (e) {
            this.logger.error({ err: e }, 'email:send_failed');
            throw new AppError('EMAIL_FAILED', 'Failed to send email', { expose: false });
        }
    }
}
//# sourceMappingURL=service.js.map