import 'dotenv/config';
import { readFileSync } from 'node:fs';

export function databaseConfig(env = process.env) {
  const url = env.MYSQL_URL ? new URL(env.MYSQL_URL) : null;
  if (url && url.protocol !== 'mysql:') throw new Error('MYSQL_URL must use mysql://');
  const config = {
    host: url?.hostname || env.DB_HOST || '127.0.0.1',
    port: Number(url?.port || env.DB_PORT || 3306),
    user: url ? decodeURIComponent(url.username) : env.DB_USER || 'folio',
    password: url ? decodeURIComponent(url.password) : env.DB_PASSWORD || '',
    database: url ? decodeURIComponent(url.pathname.slice(1)) : env.DB_NAME || 'folio',
    charset: 'utf8mb4',
    timezone: 'Z',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 100,
    connectTimeout: 10000,
    ...(env.DB_SSL === 'true' ? { ssl: { rejectUnauthorized: true, verifyIdentity: true, ...(env.DB_SSL_CA_FILE ? { ca: readFileSync(env.DB_SSL_CA_FILE) } : {}) } } : {}),
    ...(env.DB_SERVER_PUBLIC_KEY_FILE ? { serverPublicKey: readFileSync(env.DB_SERVER_PUBLIC_KEY_FILE) } : {}),
    allowPublicKeyRetrieval: env.DB_ALLOW_PUBLIC_KEY_RETRIEVAL === 'true',
  };
  if (!/^[a-zA-Z0-9_]+$/.test(config.database)) throw new Error('Database name must contain only letters, numbers and underscores.');
  if (!Number.isInteger(config.port) || config.port < 1 || config.port > 65535) throw new Error('Invalid database port.');
  return config;
}
