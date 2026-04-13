/** Opaque high-entropy token for refresh, reset, verification (shown once to client). */
export declare function generateOpaqueToken(bytes?: number): string;
/** Store only SHA-256 of opaque tokens in the database. */
export declare function hashOpaqueToken(token: string): string;
//# sourceMappingURL=tokens.d.ts.map