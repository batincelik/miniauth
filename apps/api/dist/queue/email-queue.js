import { Queue } from 'bullmq';
export const EMAIL_QUEUE_NAME = 'email';
export function createEmailQueue(connection) {
    return new Queue(EMAIL_QUEUE_NAME, { connection });
}
//# sourceMappingURL=email-queue.js.map