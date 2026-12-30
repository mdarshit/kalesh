// Entry point: reads the environment and starts the server.
import { startServer } from './app.ts';

const srv = await startServer({
  port: Number(process.env.PORT ?? 3000),
  dbPath: process.env.DB_PATH ?? './data/kalesh.db',
  webDir: process.env.WEB_DIR ?? 'dist/web',
  origins: (process.env.ORIGINS ?? '').split(',').map((s) => s.trim()).filter(Boolean),
  trustProxy: process.env.TRUST_PROXY === '1',
  host: process.env.HOST || undefined,
  version: process.env.COMMIT || 'dev',
});

let stopping = false;
for (const sig of ['SIGTERM', 'SIGINT'] as const) {
  process.on(sig, async () => {
    if (stopping) return;
    stopping = true;
    await srv.close();
    process.exit(0);
  });
}
