import { createPool, createNotesRepository, initializeSchema } from './database.js';
import { createApp } from './app.js';

const pool = createPool();
try {
  await initializeSchema(pool);
  const app = createApp({ repository: createNotesRepository(pool) });
  const port = Number(process.env.PORT || 3000);
  const server = app.listen(port, '0.0.0.0', () => console.log(`Folio is ready at http://localhost:${port}`));
  server.on('error', async (error) => { console.error('Could not start the web server:', error.message); await pool.end(); process.exit(1); });
  let stopping = false;
  const shutdown = () => {
    if (stopping) return;
    stopping = true;
    server.close(async () => { await pool.end(); process.exit(0); });
    setTimeout(() => process.exit(1), 10000).unref();
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
} catch (error) {
  console.error(`MySQL connection failed (${error.code || 'configuration error'}). Check .env and run npm run db:setup. Details: ${error.message}`);
  await pool.end();
  process.exit(1);
}
