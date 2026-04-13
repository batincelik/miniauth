import * as jose from 'jose';
import type { JwtClaims } from '@miniauth/types';

export interface AccessTokenPayload {
  sub: string;
  sid: string;
  aud?: string;
  typ: 'access';
}

export async function signAccessToken(
  payload: AccessTokenPayload,
  secret: Uint8Array,
  issuer: string,
  ttlSeconds: number,
): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const jwt = await new jose.SignJWT({
    sub: payload.sub,
    sid: payload.sid,
    aud: payload.aud,
    typ: payload.typ,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt(now)
    .setIssuer(issuer)
    .setExpirationTime(now + ttlSeconds)
    .sign(secret);
  return jwt;
}

export async function verifyAccessToken(
  token: string,
  secret: Uint8Array,
  issuer: string,
): Promise<JwtClaims> {
  const { payload } = await jose.jwtVerify(token, secret, {
    issuer,
    algorithms: ['HS256'],
  });
  if (payload.typ !== 'access' || typeof payload.sub !== 'string' || typeof payload.sid !== 'string') {
    throw new Error('INVALID_ACCESS_TOKEN');
  }
  return payload as unknown as JwtClaims;
}

/** PASETO scaffold: use jose for now; swap implementation behind this interface later. */
export type TokenSigner = typeof signAccessToken;
