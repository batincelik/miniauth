import { type Logger } from 'pino';
export type LogLevel = 'fatal' | 'error' | 'warn' | 'info' | 'debug' | 'trace' | 'silent';
export interface CreateLoggerOptions {
    name: string;
    level?: LogLevel;
    pretty?: boolean;
}
export declare function createLogger(opts: CreateLoggerOptions): Logger;
export type { Logger };
//# sourceMappingURL=index.d.ts.map