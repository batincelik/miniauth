import pino, { type Logger, type LoggerOptions } from 'pino';

export type LogLevel = 'fatal' | 'error' | 'warn' | 'info' | 'debug' | 'trace' | 'silent';

export interface CreateLoggerOptions {
  name: string;
  level?: LogLevel;
  pretty?: boolean;
}

export function createLogger(opts: CreateLoggerOptions): Logger {
  const level = opts.level ?? (process.env.LOG_LEVEL as LogLevel) ?? 'info';
  const pretty =
    opts.pretty ??
    (process.env.NODE_ENV !== 'production' && process.env.LOG_PRETTY !== 'false');

  const base: LoggerOptions = {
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
    return pino(
      base,
      pino.transport({
        target: 'pino-pretty',
        options: { colorize: true, translateTime: 'SYS:standard' },
      }),
    );
  }

  return pino(base);
}

export type { Logger };
