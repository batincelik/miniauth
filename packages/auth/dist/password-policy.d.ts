import { z } from 'zod';
export declare const PASSWORD_MIN_LENGTH = 12;
export declare function validatePasswordPolicy(password: string): {
    ok: true;
} | {
    ok: false;
    message: string;
};
export declare const passwordSchema: z.ZodEffects<z.ZodString, string, string>;
//# sourceMappingURL=password-policy.d.ts.map