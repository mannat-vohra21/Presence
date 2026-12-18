/* npm run reset-db -> deletes the local database; the next start rebuilds it with fresh dummy data. */
import fs from 'node:fs';
import { DATA_DIR, query } from './db.js';

fs.rmSync(DATA_DIR, { recursive: true, force: true });
await query('SELECT 1');                     // opening an empty database seeds it
const [{ n }] = await query('SELECT COUNT(*)::int AS n FROM registers');
console.log('Database rebuilt with dummy data (' + n + ' registers) in server/data/pgdata');
process.exit(0);
