import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from '../server/app.js';

// This repository is a test double only. The running application always uses MySQL.
function setup(overrides = {}) {
  let nextId = 1;
  const records = new Map();
  const repository = {
    async health() {},
    async list() { return [...records.values()]; },
    async find(id) { return records.get(id) || null; },
    async create(note) { const row = { ...note, id: nextId++, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }; records.set(row.id, row); return row; },
    async update(id, note) { if (!records.has(id)) return null; const row = { ...records.get(id), ...note }; records.set(id, row); return row; },
    async remove(id) { return records.delete(id); },
    ...overrides,
  };
  return request(createApp({ repository, serveClient: false, logger: { error() {} } }));
}

test('HTTP create, list, read, update and delete contract', async () => {
  const api = setup();
  await api.get('/api/notes').expect(200, { data: [] });
  const created = await api.post('/api/notes').send({ title: ' First note ', content: 'Hello 🌱' }).expect(201);
  assert.equal(created.headers.location, '/api/notes/1');
  assert.equal(created.body.data.title, 'First note');
  await api.get('/api/notes/1').expect(200);
  const list = await api.get('/api/notes').expect(200);
  assert.equal(list.body.data.length, 1);
  const updated = await api.put('/api/notes/1').send({ title: 'Changed', content: 'Still here', color: 'sky', pinned: true }).expect(200);
  assert.equal(updated.body.data.pinned, true);
  await api.delete('/api/notes/1').expect(204);
  await api.get('/api/notes/1').expect(404);
  await api.delete('/api/notes/1').expect(404);
});
test('validation includes field errors and rejects malformed requests', async () => {
  const api = setup();
  const invalid = await api.post('/api/notes').send({ title: ' ', content: '' }).expect(400);
  assert.ok(invalid.body.error.fields.title);
  assert.ok(invalid.body.error.fields.content);
  await api.post('/api/notes').set('Content-Type', 'application/json').send('{bad json').expect(400);
  await api.get('/api/notes/1%20OR%201=1').expect(400);
  await api.put('/api/notes/99').send({ title: 'ok', content: 'ok' }).expect(404);
  await api.post('/api/notes').send({ title: 'ok', content: 'a'.repeat(300000) }).expect(413);
});
test('health checks the database and failure messages do not leak details', async () => {
  await setup().get('/api/health').expect(200, { status: 'ok', database: 'connected' });
  const api = setup({ async health() { throw new Error('secret'); }, async list() { throw new Error('database password'); } });
  await api.get('/api/health').expect(503, { status: 'error', database: 'unavailable' });
  const failed = await api.get('/api/notes').expect(500);
  assert.equal(failed.body.error.message, 'Something went wrong. Please try again.');
  assert.ok(!JSON.stringify(failed.body).includes('password'));
});
test('unknown endpoints are JSON and responses are not cached', async () => {
  const api = setup();
  const response = await api.get('/api/missing').expect(404);
  assert.match(response.headers['content-type'], /application\/json/u);
  assert.equal(response.headers['cache-control'], 'no-store');
  assert.equal(response.headers['x-powered-by'], undefined);
});