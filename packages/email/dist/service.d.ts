import type { AuthLogger } from '@miniauth/auth';
import type { EmailProvider, SendEmailInput } from './types.js';
export declare class EmailService {
    private readonly provider;
    private readonly logger;
    constructor(provider: EmailProvider, logger: AuthLogger);
    send(input: SendEmailInput): Promise<void>;
}
//# sourceMappingURL=service.d.ts.map