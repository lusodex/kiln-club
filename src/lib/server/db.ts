import { DatabaseSync, type SQLInputValue } from 'node:sqlite';

let connection: DatabaseSync | undefined;
function db() {
  if (connection) return connection;
  connection = new DatabaseSync(process.env.KILN_DB || 'kiln.sqlite');
  connection.exec(`
 PRAGMA busy_timeout=5000;
 PRAGMA journal_mode=WAL;
 PRAGMA foreign_keys=ON;
 CREATE TABLE IF NOT EXISTS studios (
   id TEXT PRIMARY KEY, expires INTEGER NOT NULL, budget INTEGER NOT NULL DEFAULT 100,
   invitation TEXT UNIQUE, until INTEGER
 );
 CREATE TABLE IF NOT EXISTS guests (
   id TEXT PRIMARY KEY, studio TEXT NOT NULL REFERENCES studios ON DELETE CASCADE,
   owner INTEGER NOT NULL DEFAULT 0, ticket TEXT UNIQUE, until INTEGER
 );
 CREATE TABLE IF NOT EXISTS logins (
   id TEXT PRIMARY KEY, guest TEXT NOT NULL REFERENCES guests ON DELETE CASCADE, expires INTEGER NOT NULL
 );
 CREATE TABLE IF NOT EXISTS workshops (
   id TEXT PRIMARY KEY, studio TEXT NOT NULL REFERENCES studios ON DELETE CASCADE, kind TEXT NOT NULL,
   day TEXT NOT NULL, time TEXT NOT NULL, starts INTEGER NOT NULL, capacity INTEGER NOT NULL CHECK(capacity>0),
   price INTEGER NOT NULL, teacher TEXT NOT NULL, UNIQUE(studio,starts)
 );
 CREATE TABLE IF NOT EXISTS reservations (
   id TEXT PRIMARY KEY, workshop TEXT NOT NULL REFERENCES workshops ON DELETE CASCADE, guest TEXT,
   name TEXT NOT NULL, email TEXT NOT NULL, created INTEGER NOT NULL, cancelled INTEGER
 );
 CREATE UNIQUE INDEX IF NOT EXISTS active ON reservations(workshop, guest) WHERE cancelled IS NULL;
 CREATE TABLE IF NOT EXISTS faqs (
   studio TEXT NOT NULL REFERENCES studios ON DELETE CASCADE, topic TEXT NOT NULL,
   question TEXT NOT NULL, answer TEXT NOT NULL, enabled INTEGER NOT NULL DEFAULT 1,
   PRIMARY KEY(studio, topic)
 );
 CREATE TABLE IF NOT EXISTS threads (
   id TEXT PRIMARY KEY, workshop TEXT NOT NULL REFERENCES workshops ON DELETE CASCADE,
   guest TEXT NOT NULL REFERENCES guests ON DELETE CASCADE, mode TEXT NOT NULL DEFAULT 'queue',
   revision INTEGER NOT NULL DEFAULT 0, updated INTEGER NOT NULL, unread INTEGER NOT NULL DEFAULT 1,
   pending INTEGER, note TEXT, draft TEXT, source TEXT, UNIQUE(guest, workshop)
 );
 CREATE TABLE IF NOT EXISTS messages (
   id INTEGER PRIMARY KEY, thread TEXT NOT NULL REFERENCES threads ON DELETE CASCADE,
   sender TEXT NOT NULL, body TEXT NOT NULL, sent INTEGER NOT NULL, source TEXT, nonce TEXT,
   UNIQUE(thread,sender,nonce)
 );
 CREATE INDEX IF NOT EXISTS transcript ON messages(thread,id);
 `);
  return connection;
}
export function one<T>(sql: string, ...values: SQLInputValue[]) {
  return db()
    .prepare(sql)
    .get(...values) as T | undefined;
}
export function all<T>(sql: string, ...values: SQLInputValue[]) {
  return db()
    .prepare(sql)
    .all(...values) as T[];
}
export function run(sql: string, ...values: SQLInputValue[]) {
  return db()
    .prepare(sql)
    .run(...values);
}
// Never await inside a transaction. A writer reserves the lock before inspecting capacity or revision.
export function atomic<T>(work: () => T) {
  const sql = db();
  sql.exec('BEGIN IMMEDIATE');
  try {
    const result = work();
    sql.exec('COMMIT');
    return result;
  } catch (error) {
    sql.exec('ROLLBACK');
    throw error;
  }
}
export class InputError extends Error {}
export function ensure(condition: unknown, message: string): asserts condition {
  if (!condition) throw new InputError(message);
}
export function field(value: unknown, max = 800) {
  ensure(
    typeof value === 'string' && value.trim() && value.trim().length <= max,
    `Enter between 1 and ${max} characters.`
  );
  return value.trim();
}

export function closeDatabase() {
  connection?.close();
  connection = undefined;
}
