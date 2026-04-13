import type { FastifyPluginAsync } from 'fastify';
declare const v1Auth: FastifyPluginAsync<{
    publicWebUrl: string;
    redisUrl: string;
}>;
export default v1Auth;
//# sourceMappingURL=auth.d.ts.map