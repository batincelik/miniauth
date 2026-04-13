import { Queue } from 'bullmq';
import type { Redis } from 'ioredis';

export const EMAIL_QUEUE_NAME = 'email';

export function createEmailQueue(connection: Redis): Queue {
  return new Queue(EMAIL_QUEUE_NAME, { connection });
}
