import mysql from 'mysql2/promise';
import { readFile } from 'node:fs/promises';
import { databaseConfig } from './config.js';

export function createPool(config = databaseConfig()) {
  return mysql.createPool(config);
}

export async function initializeSchema(pool) {
  const schema = await readFile(new URL('../database/schema.sql', import.meta.url), 'utf8');
  await pool.query(schema);
}

function serializeNote(row) {
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    color: row.color,
    pinned: Boolean(row.pinned),
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
  };
}

export function createNotesRepository(pool) {
  return {
    async health() { await pool.query('SELECT 1'); },
    async list() {
      const [rows] = await pool.execute('SELECT * FROM notes ORDER BY updated_at DESC, id DESC');
      return rows.map(serializeNote);
    },
    async find(id) {
      const [rows] = await pool.execute('SELECT * FROM notes WHERE id = ?', [id]);
      return rows[0] ? serializeNote(rows[0]) : null;
    },
    async create(note) {
      const [result] = await pool.execute('INSERT INTO notes (title, content, color, pinned) VALUES (?, ?, ?, ?)', [note.title, note.content, note.color, note.pinned]);
      return this.find(result.insertId);
    },
    async update(id, note) {
      const [result] = await pool.execute('UPDATE notes SET title = ?, content = ?, color = ?, pinned = ?, updated_at = CURRENT_TIMESTAMP(3) WHERE id = ?', [note.title, note.content, note.color, note.pinned, id]);
      return result.affectedRows ? this.find(id) : null;
    },
    async remove(id) {
      const [result] = await pool.execute('DELETE FROM notes WHERE id = ?', [id]);
      return result.affectedRows > 0;
    },
  };
}
