import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { databaseConfig } from '../server/config.js';
import { createPool, createNotesRepository, initializeSchema } from '../server/database.js';
import { createApp } from '../server/app.js';

const testUrl = process.env.MYSQL_TEST_URL;
test('real MySQL CRUD, Unicode, injection safety and persistence across pools', { skip: !testUrl && 'Set MYSQL_TEST_URL to a dedicated test database.' }, async () => {
  const config = databaseConfig({ ...process.env, MYSQL_URL: testUrl });
  assert.match(config.database, /_test$/u, 'Use a database ending in _test to isolate test records.');
  const pool = createPool(config);
  let secondPool;
  let id;
  try {
    await initializeSchema(pool);
    const api = request(createApp({ repository: createNotesRepository(pool), serveClient: false }));
    const created = await api.post('/api/notes').send({ title: "Test '); DROP TABLE notes; -- 🌱", content: '你好\n\nA real database note 🚀', color: 'lavender', pinned: true }).expect(201);
    id = created.body.data.id;
    assert.equal(created.body.data.pinned, true);
    assert.equal(created.body.data.content, '你好\n\nA real database note 🚀');
    const updated = await api.put(`/api/notes/${id}`).send({ title: 'Persistence test', content: 'Updated and persisted', color: 'sage', pinned: false }).expect(200);
    assert.equal(updated.body.data.color, 'sage');
    secondPool = createPool(config);
    const secondApi = request(createApp({ repository: createNotesRepository(secondPool), serveClient: false }));
    const persisted = await secondApi.get(`/api/notes/${id}`).expect(200);
    assert.equal(persisted.body.data.content, 'Updated and persisted');
    assert.equal(persisted.body.data.pinned, false);
    assert.ok((await secondApi.get('/api/notes').expect(200)).body.data.some(note => note.id === id));
    await secondApi.delete(`/api/notes/${id}`).expect(204);
    await api.get(`/api/notes/${id}`).expect(404);
  } finally {
    if (id) await pool.execute('DELETE FROM notes WHERE id = ?', [id]);
    if (secondPool) await secondPool.end();
    await pool.end();
  }
});