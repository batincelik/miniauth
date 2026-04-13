export type EmailTemplate = 'verification' | 'password_reset' | 'generic';
export interface SendEmailInput {
    to: string;
    subject: string;
    text: string;
    html?: string;
    template: EmailTemplate;
    metadata?: Record<string, unknown>;
}
export interface EmailProvider {
    send(input: SendEmailInput): Promise<void>;
}
//# sourceMappingURL=types.d.ts.map