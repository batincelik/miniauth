import { Worker } from 'bullmq';
import { Redis } from 'ioredis';
import { createLogger } from '@miniauth/logger';
import { createDevEmailProvider, EmailService } from '@miniauth/email';
import { EMAIL_QUEUE_NAME } from './queue-name.js';

const redisUrl = process.env.REDIS_URL ?? 'redis://127.0.0.1:6379';
const connection = new Redis(redisUrl, { maxRetriesPerRequest: null });

const logger = createLogger({ name: 'miniauth-worker' });
const emailService = new EmailService(createDevEmailProvider(logger), logger);

const worker = new Worker(
  EMAIL_QUEUE_NAME,
  async (job) => {
    const name = job.name;
    const data = job.data as {
      to?: string;
      token?: string;
      webUrl?: string;
    };

    if (name === 'verification' && data.to && data.token) {
      const link = `${data.webUrl ?? 'http://localhost:3000'}/verify-email?token=${encodeURIComponent(data.token)}`;
      await emailService.send({
        to: data.to,
        subject: 'Verify your email',
        template: 'verification',
        text: `Verify your email: ${link}`,
        html: `<p>Verify your email: <a href="${link}">${link}</a></p>`,
      });
      return;
    }

    if (name === 'password_reset' && data.to && data.token) {
      const link = `${data.webUrl ?? 'http://localhost:3000'}/reset-password?token=${encodeURIComponent(data.token)}`;
      await emailService.send({
        to: data.to,
        subject: 'Reset your password',
        template: 'password_reset',
        text: `Reset password: ${link}`,
        html: `<p>Reset password: <a href="${link}">${link}</a></p>`,
      });
      return;
    }

    logger.warn({ jobId: job.id, name }, 'unknown_job');
  },
  { connection },
);

worker.on('failed', (job, err) => {
  logger.error({ err, jobId: job?.id }, 'job_failed');
});

logger.info('worker started');

async function shutdown(signal: string): Promise<void> {
  logger.info({ signal }, 'worker shutdown');
  await worker.close();
  await connection.quit();
  process.exit(0);
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
