import pino from 'pino';
export function createLogger(opts) {
    const level = opts.level ?? process.env.LOG_LEVEL ?? 'info';
    const pretty = opts.pretty ??
        (process.env.NODE_ENV !== 'production' && process.env.LOG_PRETTY !== 'false');
    const base = {
        name: opts.name,
        level,
        base: undefined,
        formatters: {
            level(label) {
                return { level: label };
            },
        },
        redact: {
            paths: [
                'req.headers.authorization',
                'password',
                'passwordHash',
                'clientSecret',
                'refreshToken',
                'accessToken',
                'token',
                '*.password',
                '*.refreshToken',
            ],
            remove: true,
        },
        serializers: {
            err: pino.stdSerializers.err,
        },
    };
    if (pretty) {
        return pino(base, pino.transport({
            target: 'pino-pretty',
            options: { colorize: true, translateTime: 'SYS:standard' },
        }));
    }
    return pino(base);
}
//# sourceMappingURL=index.js.map