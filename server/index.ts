import { createBackendApp } from './app.ts';
import { NeuroCallRepository } from './db.ts';

const port = Number(process.env.PORT ?? 3001);
const host = process.env.HOST ?? '0.0.0.0';

const repo = new NeuroCallRepository();
const app = createBackendApp({
  repo,
  corsOrigin: process.env.CORS_ORIGIN ?? '*',
});

app.server.listen(port, host, () => {
  console.log(
    `[NeuroCall Demo Backend] Listening on http://${host === '0.0.0.0' ? 'localhost' : host}:${port} (SQLite: ${repo.dbPath})`,
  );
  console.log(
    '[Boundary] DEMO ENVIRONMENT — simulated signals only, no live voice detection or exchange controls.',
  );
});

const shutdown = async () => {
  console.log('\n[NeuroCall Demo Backend] Shutting down...');
  await app.close();
  repo.close();
  process.exit(0);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
