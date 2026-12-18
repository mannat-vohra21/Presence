/* ============================================================
   DATABASE — PostgreSQL, picked automatically:
     • DATABASE_URL set (Vercel + Neon)  -> real cloud Postgres (pg)
     • on your laptop / from the zip      -> PGlite: Postgres stored as
       files in server/data/pgdata (already holds the dummy data)
     • on Vercel without DATABASE_URL     -> PGlite in memory, so the demo
       still works, but changes reset whenever Vercel restarts the function
   Every query goes through query(sql, params) -> rows, so the rest of
   the server never cares which one is running.
   ============================================================ */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { seed } from './seed.js';

const here = path.dirname(fileURLToPath(import.meta.url));
export const DATA_DIR = path.join(here, 'data', 'pgdata');

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  uid           SERIAL PRIMARY KEY,
  roll          TEXT UNIQUE NOT NULL,          -- Roll No. / Employee ID
  name          TEXT NOT NULL,
  email         TEXT UNIQUE NOT NULL,
  role          TEXT NOT NULL CHECK (role IN ('student','teacher','dean')),
  password_hash TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS registers (       -- one row per class (subject + date + lecture)
  key      TEXT PRIMARY KEY,
  state    TEXT NOT NULL,                    -- draft | submitted
  saved_at BIGINT NOT NULL,
  meta     JSONB NOT NULL,                   -- type, group, subject, date, lecture
  rows     JSONB NOT NULL,                   -- { roll: { name, status, remark } }
  counts   JSONB NOT NULL,
  teacher  TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS leaves (
  id           TEXT PRIMARY KEY,
  type         TEXT NOT NULL CHECK (type IN ('medical','duty')),
  student_id   TEXT NOT NULL,
  student_name TEXT NOT NULL,
  applied      BIGINT NOT NULL,
  applied_date TEXT NOT NULL,
  applied_time TEXT NOT NULL,
  start_date   TEXT NOT NULL,
  end_date     TEXT NOT NULL,
  reason       TEXT NOT NULL,
  cert         TEXT NOT NULL DEFAULT '',     -- certificate file name
  cert_data    TEXT,                         -- the file itself (data URL)
  status       TEXT NOT NULL DEFAULT 'Pending',
  comment      TEXT NOT NULL DEFAULT '',
  decided_by   TEXT NOT NULL DEFAULT '',
  decided_at   BIGINT
);
CREATE TABLE IF NOT EXISTS decisions (       -- the two built-in demo approval cards
  name   TEXT PRIMARY KEY,
  status TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS user_settings (
  uid      INTEGER PRIMARY KEY REFERENCES users(uid) ON DELETE CASCADE,
  settings JSONB NOT NULL DEFAULT '{}',
  lang     INTEGER,
  seen     TEXT NOT NULL DEFAULT ''
);`;

let ready = null;

async function open() {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  let run;
  if (url) {
    const { default: pg } = await import('pg');
    const pool = new pg.Pool({ connectionString: url, ssl: /localhost|127\.0\.0\.1/.test(url) ? false : { rejectUnauthorized: false }, max: 3 });
    run = async (sql, params) => (await pool.query(sql, params)).rows;
    run.exec = (sql) => pool.query(sql);
    run.tx = async (fn) => {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const out = await fn(async (sql, params) => (await client.query(sql, params)).rows);
        await client.query('COMMIT');
        return out;
      } catch (e) {
        await client.query('ROLLBACK').catch(() => {});
        throw e;
      } finally {
        client.release();
      }
    };
  } else {
    const { PGlite } = await import('@electric-sql/pglite');
    const inMemory = process.env.VERCEL || process.env.DB_MEMORY;
    if (!inMemory) fs.mkdirSync(path.dirname(DATA_DIR), { recursive: true });
    const db = inMemory ? new PGlite() : new PGlite(DATA_DIR);
    run = async (sql, params) => (await db.query(sql, params)).rows;
    run.exec = (sql) => db.exec(sql);
    run.tx = (fn) => db.transaction((t) => fn(async (sql, params) => (await t.query(sql, params)).rows));
  }
  await run.exec(SCHEMA);
  const [{ n }] = await run('SELECT COUNT(*)::int AS n FROM users');
  if (n === 0) await seed(run);   // empty database -> fill it with the dummy data
  return run;
}

/* query('SELECT * FROM users WHERE email = $1', [email]) -> array of rows */
export async function query(sql, params = []) {
  if (!ready) ready = open().catch((e) => { ready = null; throw e; });
  const run = await ready;
  return run(sql, params);
}

/* transaction(async (q) => { await q(sql1); await q(sql2); })
   Every query inside runs on one connection: if anything throws, ALL of them are rolled back. */
export async function transaction(fn) {
  if (!ready) ready = open().catch((e) => { ready = null; throw e; });
  const run = await ready;
  return run.tx(fn);
}
