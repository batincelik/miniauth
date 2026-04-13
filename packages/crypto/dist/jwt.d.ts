import type { JwtClaims } from '@miniauth/types';
export interface AccessTokenPayload {
    sub: string;
    sid: string;
    aud?: string;
    typ: 'access';
}
export declare function signAccessToken(payload: AccessTokenPayload, secret: Uint8Array, issuer: string, ttlSeconds: number): Promise<string>;
export declare function verifyAccessToken(token: string, secret: Uint8Array, issuer: string): Promise<JwtClaims>;
/** PASETO scaffold: use jose for now; swap implementation behind this interface later. */
export type TokenSigner = typeof signAccessToken;
//# sourceMappingURL=jwt.d.ts.map