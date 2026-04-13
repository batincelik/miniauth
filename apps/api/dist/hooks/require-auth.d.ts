import type { FastifyReply, FastifyRequest } from 'fastify';
import type { FastifyInstance } from 'fastify';
export interface AuthUser {
    id: string;
    sessionId: string;
}
declare module 'fastify' {
    interface FastifyRequest {
        authUser?: AuthUser;
    }
}
export declare function attachAuthUser(app: FastifyInstance, req: FastifyRequest): Promise<AuthUser>;
export declare function requireAuth(req: FastifyRequest, _reply: FastifyReply): Promise<void>;
//# sourceMappingURL=require-auth.d.ts.map