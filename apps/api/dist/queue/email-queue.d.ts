import { Queue } from 'bullmq';
import type { Redis } from 'ioredis';
export declare const EMAIL_QUEUE_NAME = "email";
export declare function createEmailQueue(connection: Redis): Queue;
//# sourceMappingURL=email-queue.d.ts.map