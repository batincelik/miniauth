import { loadEnv } from './env.js';
import { buildApp } from './app.js';
async function main() {
    const env = loadEnv();
    const app = await buildApp(env);
    await app.listen({ host: env.HOST, port: env.PORT });
    app.log.info({ port: env.PORT }, 'api listening');
    const shutdown = async (signal) => {
        app.log.info({ signal }, 'shutdown');
        await app.close();
        process.exit(0);
    };
    process.on('SIGINT', () => void shutdown('SIGINT'));
    process.on('SIGTERM', () => void shutdown('SIGTERM'));
}
main().catch((err) => {
    console.error(err);
    process.exit(1);
});
//# sourceMappingURL=server.js.map