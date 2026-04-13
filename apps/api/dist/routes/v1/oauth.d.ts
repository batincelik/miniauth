import type { FastifyPluginAsync } from 'fastify';
/** OIDC/OAuth2 readiness: metadata only; full AS flows are future work. */
declare const v1OAuth: FastifyPluginAsync<{
    issuer: string;
}>;
export default v1OAuth;
//# sourceMappingURL=oauth.d.ts.map