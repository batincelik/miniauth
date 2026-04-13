/** Logs email content; use in development and tests. */
export function createDevEmailProvider(logger) {
    return {
        async send(input) {
            logger.info({ to: input.to, template: input.template, subject: input.subject }, 'email:dev');
            logger.debug({ body: input.text }, 'email:dev_body');
        },
    };
}
//# sourceMappingURL=dev-provider.js.map