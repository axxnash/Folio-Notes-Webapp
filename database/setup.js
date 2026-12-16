import mysql from 'mysql2/promise';
import { databaseConfig } from '../server/config.js';
import { createPool, initializeSchema } from '../server/database.js';

const config = databaseConfig();
const connection = await mysql.createConnection({ ...config, database: undefined });
try {
  // config validates this identifier; all note values use prepared statements.
  await connection.query(`CREATE DATABASE IF NOT EXISTS \`${config.database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
} finally { await connection.end(); }
const pool = createPool(config);
try { await initializeSchema(pool); console.log(`Database "${config.database}" is ready.`); }
finally { await pool.end(); }
