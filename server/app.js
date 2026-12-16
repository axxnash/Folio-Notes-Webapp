import express from 'express';
import helmet from 'helmet';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';
import { HttpError, validateId, validateNote } from './validation.js';

export function createApp({ repository, serveClient = true, logger = console }) {
  const app = express();
  app.disable('x-powered-by');
  app.use(helmet({ contentSecurityPolicy: { directives: { 'script-src': ["'self'"], 'style-src': ["'self'", "'unsafe-inline'"], 'img-src': ["'self'", 'data:'], 'upgrade-insecure-requests': null } } }));
  app.use(express.json({ limit: '256kb' }));
  app.use('/api', (_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });

  app.get('/api/health', async (_req, res) => {
    try { await repository.health(); res.json({ status: 'ok', database: 'connected' }); }
    catch { res.status(503).json({ status: 'error', database: 'unavailable' }); }
  });
  app.get('/api/notes', async (_req, res) => res.json({ data: await repository.list() }));
  app.get('/api/notes/:id', async (req, res) => {
    const note = await repository.find(validateId(req.params.id));
    if (!note) throw new HttpError(404, 'This note could not be found.');
    res.json({ data: note });
  });
  app.post('/api/notes', async (req, res) => {
    const note = await repository.create(validateNote(req.body));
    res.status(201).location(`/api/notes/${note.id}`).json({ data: note });
  });
  app.put('/api/notes/:id', async (req, res) => {
    const id = validateId(req.params.id);
    const note = await repository.update(id, validateNote(req.body));
    if (!note) throw new HttpError(404, 'This note could not be found.');
    res.json({ data: note });
  });
  app.delete('/api/notes/:id', async (req, res) => {
    if (!await repository.remove(validateId(req.params.id))) throw new HttpError(404, 'This note could not be found.');
    res.status(204).end();
  });
  app.use('/api', (_req, _res, next) => next(new HttpError(404, 'This API endpoint could not be found.')));

  const clientPath = fileURLToPath(new URL('../dist/', import.meta.url));
  if (serveClient && existsSync(clientPath)) {
    app.use(express.static(clientPath, { index: false, maxAge: '1h' }));
    app.get('/', (_req, res) => res.sendFile(`${clientPath}/index.html`));
  }
  app.use((_req, _res, next) => next(new HttpError(404, 'This page could not be found.')));
  app.use((error, _req, res, _next) => {
    if (error.type === 'entity.parse.failed') return res.status(400).json({ error: { message: 'The request contains invalid JSON.' } });
    if (error.type === 'entity.too.large') return res.status(413).json({ error: { message: 'This note is too large.' } });
    const status = error instanceof HttpError ? error.status : 500;
    if (status === 500) logger.error('Request failed:', error);
    res.status(status).json({ error: { message: status === 500 ? 'Something went wrong. Please try again.' : error.message, ...(error.fields ? { fields: error.fields } : {}) } });
  });
  return app;
}
