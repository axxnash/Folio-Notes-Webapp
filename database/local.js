// Starts only the project-local MySQL instance prepared on this Windows computer.
// It does not initialize, reset, or modify an existing system MySQL service.
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const executable = join(process.env.ProgramFiles || 'C:/Program Files', 'MySQL', 'MySQL Server 8.0', 'bin', 'mysqld.exe');
const data = join(root, '.local', 'mysql', 'data');
if (process.platform !== 'win32' || !existsSync(executable) || !existsSync(join(data, 'auto.cnf'))) {
  console.error('This helper requires the project-local Windows MySQL instance. For a new machine, follow the MySQL setup in README.md or use Docker Compose.');
  process.exit(1);
}
console.log('Starting the project MySQL server on 127.0.0.1:3307. Keep this terminal open.');
const child = spawn(executable, ['--no-defaults', `--basedir=${resolve(dirname(executable), '..')}`, `--datadir=${data}`, '--port=3307', '--bind-address=127.0.0.1', '--mysqlx=0', '--skip-log-bin', '--console'], { cwd: root, stdio: 'inherit', windowsHide: true });
child.on('error', error => { console.error(error.message); process.exitCode = 1; });
child.on('exit', code => { process.exitCode = code ?? 0; });
process.on('SIGINT', () => { /* The console also delivers Ctrl+C to mysqld. */ });