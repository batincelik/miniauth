import { hash, verify } from '@node-rs/argon2';
/** Argon2id via @node-rs/argon2 defaults; tune memoryCost/timeCost per deployment. */
const ARGON_OPTS = {
    memoryCost: 65536,
    timeCost: 3,
    parallelism: 1,
};
export async function hashPassword(plain) {
    return hash(plain, ARGON_OPTS);
}
export async function verifyPassword(hashStr, plain) {
    try {
        return await verify(hashStr, plain);
    }
    catch {
        return false;
    }
}
//# sourceMappingURL=password.js.map