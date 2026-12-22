import Database from 'better-sqlite3';
import * as fs from 'fs';
import * as path from 'path';

export const DB = Symbol('DB');
export type Db = Database.Database;

const BACKEND_ROOT = path.resolve(__dirname, '..', '..');
export const MIGRATIONS_DIR = path.join(BACKEND_ROOT, 'migrations');
export const SQL_DIR = path.join(BACKEND_ROOT, 'sql');
export const MOCKS_DIR = path.join(BACKEND_ROOT, 'mocks');

export const readSql = (name: string): string => fs.readFileSync(path.join(SQL_DIR, name), 'utf8');

/** Применяет ещё не применённые миграции по порядку имён файлов, каждую в транзакции. */
export function runMigrations(db: Db): void {
  db.exec(`CREATE TABLE IF NOT EXISTS schema_migrations (
    name TEXT PRIMARY KEY, applied_at TEXT NOT NULL DEFAULT (datetime('now')))`);
  const applied = new Set(
    (db.prepare('SELECT name FROM schema_migrations').all() as { name: string }[]).map((r) => r.name),
  );
  const files = fs
    .readdirSync(MIGRATIONS_DIR)
    .filter((f) => f.endsWith('.sql'))
    .sort();
  for (const file of files) {
    if (applied.has(file)) continue;
    const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8');
    db.transaction(() => {
      db.exec(sql);
      db.prepare('INSERT INTO schema_migrations (name) VALUES (?)').run(file);
    })();
  }
}

export function openDatabase(file: string): Db {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
  const db = new Database(file);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  runMigrations(db);
  return db;
}
