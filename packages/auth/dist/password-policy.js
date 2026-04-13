import { z } from 'zod';
const UPPER = /[A-Z]/;
const LOWER = /[a-z]/;
const DIGIT = /[0-9]/;
const SPECIAL = /[^A-Za-z0-9]/;
export const PASSWORD_MIN_LENGTH = 12;
export function validatePasswordPolicy(password) {
    if (password.length < PASSWORD_MIN_LENGTH) {
        return { ok: false, message: `Password must be at least ${PASSWORD_MIN_LENGTH} characters` };
    }
    if (!UPPER.test(password) || !LOWER.test(password)) {
        return { ok: false, message: 'Password must include upper and lower case letters' };
    }
    if (!DIGIT.test(password)) {
        return { ok: false, message: 'Password must include a number' };
    }
    if (!SPECIAL.test(password)) {
        return { ok: false, message: 'Password must include a special character' };
    }
    return { ok: true };
}
export const passwordSchema = z.string().superRefine((val, ctx) => {
    const r = validatePasswordPolicy(val);
    if (!r.ok) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: r.message });
    }
});
//# sourceMappingURL=password-policy.js.map