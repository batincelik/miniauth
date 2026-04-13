import { hash, verify } from '@node-rs/argon2';

/** Argon2id via @node-rs/argon2 defaults; tune memoryCost/timeCost per deployment. */
const ARGON_OPTS = {
  memoryCost: 65536,
  timeCost: 3,
  parallelism: 1,
} as const;

export async function hashPassword(plain: string): Promise<string> {
  return hash(plain, ARGON_OPTS);
}

export async function verifyPassword(hashStr: string, plain: string): Promise<boolean> {
  try {
    return await verify(hashStr, plain);
  } catch {
    return false;
  }
}
