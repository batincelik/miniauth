import type { FastifyError, FastifyReply, FastifyRequest } from 'fastify';
import { isAppError } from '@miniauth/shared';
import { ZodError } from 'zod';

export async function errorHandler(
  err: FastifyError,
  req: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  const requestId = (req as { requestId?: string }).requestId ?? 'unknown';

  if (err.validation) {
    await reply.status(400).send({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Validation failed',
        details: err.validation,
        requestId,
      },
    });
    return;
  }

  if (err instanceof ZodError) {
    await reply.status(400).send({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Validation failed',
        details: err.flatten(),
        requestId,
      },
    });
    return;
  }

  if (isAppError(err)) {
    await reply.status(err.statusCode).send(err.toBody(requestId));
    return;
  }

  req.log.error({ err }, 'unhandled_error');
  await reply.status(500).send({
    success: false,
    error: {
      code: 'INTERNAL_ERROR',
      message: 'Internal server error',
      requestId,
    },
  });
}
