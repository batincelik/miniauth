import * as jose from 'jose';
export async function signAccessToken(payload, secret, issuer, ttlSeconds) {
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
export async function verifyAccessToken(token, secret, issuer) {
    const { payload } = await jose.jwtVerify(token, secret, {
        issuer,
        algorithms: ['HS256'],
    });
    if (payload.typ !== 'access' || typeof payload.sub !== 'string' || typeof payload.sid !== 'string') {
        throw new Error('INVALID_ACCESS_TOKEN');
    }
    return payload;
}
//# sourceMappingURL=jwt.js.map