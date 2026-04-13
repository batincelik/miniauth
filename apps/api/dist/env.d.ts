import { z } from 'zod';
declare const envSchema: z.ZodObject<{
    NODE_ENV: z.ZodDefault<z.ZodEnum<["development", "test", "production"]>>;
    HOST: z.ZodDefault<z.ZodString>;
    PORT: z.ZodDefault<z.ZodNumber>;
    DATABASE_URL: z.ZodString;
    REDIS_URL: z.ZodDefault<z.ZodString>;
    JWT_SECRET: z.ZodString;
    JWT_ISSUER: z.ZodDefault<z.ZodString>;
    ACCESS_TOKEN_TTL_SECONDS: z.ZodDefault<z.ZodNumber>;
    REFRESH_TOKEN_TTL_SECONDS: z.ZodDefault<z.ZodNumber>;
    WEB_ORIGIN: z.ZodOptional<z.ZodString>;
    PUBLIC_WEB_URL: z.ZodOptional<z.ZodString>;
    LOG_LEVEL: z.ZodOptional<z.ZodEnum<["fatal", "error", "warn", "info", "debug", "trace", "silent"]>>;
}, "strip", z.ZodTypeAny, {
    NODE_ENV: "development" | "test" | "production";
    HOST: string;
    PORT: number;
    DATABASE_URL: string;
    REDIS_URL: string;
    JWT_SECRET: string;
    JWT_ISSUER: string;
    ACCESS_TOKEN_TTL_SECONDS: number;
    REFRESH_TOKEN_TTL_SECONDS: number;
    WEB_ORIGIN?: string | undefined;
    PUBLIC_WEB_URL?: string | undefined;
    LOG_LEVEL?: "fatal" | "error" | "warn" | "info" | "debug" | "trace" | "silent" | undefined;
}, {
    DATABASE_URL: string;
    JWT_SECRET: string;
    NODE_ENV?: "development" | "test" | "production" | undefined;
    HOST?: string | undefined;
    PORT?: number | undefined;
    REDIS_URL?: string | undefined;
    JWT_ISSUER?: string | undefined;
    ACCESS_TOKEN_TTL_SECONDS?: number | undefined;
    REFRESH_TOKEN_TTL_SECONDS?: number | undefined;
    WEB_ORIGIN?: string | undefined;
    PUBLIC_WEB_URL?: string | undefined;
    LOG_LEVEL?: "fatal" | "error" | "warn" | "info" | "debug" | "trace" | "silent" | undefined;
}>;
export type Env = z.infer<typeof envSchema>;
export declare function loadEnv(): Env;
export {};
//# sourceMappingURL=env.d.ts.map