/**
 * Run one day's file of the long-problem re-seed against the production stats
 * database (see scripts/reseed-long-problems.ts, which wrote the file).
 *
 *   npx tsx scripts/reseed-long-run.ts scripts/.update/reseed-long/daily/day-01.sql
 *
 * WRITES TO D1. The approval hook (scripts/no-unasked-d1.mjs) lists this
 * script, so the user sees the command before it runs.
 *
 * The statements go up 200 at a time with `--command`, not as one `--file`:
 * a remote `--file` import takes the database offline while it runs, and the
 * live site is writing solves and ratings to it. Each statement is one row by
 * primary key (1 row read, 2 written: the row and its entry in the rating
 * index). The run stops by itself if a batch reads more than that, or past
 * --max-written rows (default 30,000: under a third of the account's 100,000
 * a day, which the site's own records share). A file can be run again: rows
 * already rewritten no longer match their guard and are left alone.
 */
import { readFileSync, writeFileSync } from 'fs';
import { execFileSync } from 'child_process';

const file = process.argv[2];
if (!file) { console.log('usage: reseed-long-run.ts <day file> [--max-written N]'); process.exit(1); }
const maxIdx = process.argv.indexOf('--max-written');
const MAX_WRITTEN = maxIdx > 0 ? Number(process.argv[maxIdx + 1]) : 30000;
const BATCH = 200;

const stmts = readFileSync(file, 'utf8').split('\n').map(s => s.trim()).filter(Boolean);
if (stmts.some(s => !/^UPDATE problem_ratings SET rating = \d+ WHERE problem_id = \d+ AND dev = 0 AND solve_count = 0 AND rating = [\d.]+;$/.test(s))) {
  throw new Error('the file holds something other than the guarded one-row updates');
}
let changes = 0, read = 0, written = 0, done = 0;
const started = new Date().toISOString();
for (let i = 0; i < stmts.length; i += BATCH) {
  const chunk = stmts.slice(i, i + BATCH);
  if (written + chunk.length * 2 > MAX_WRITTEN) { console.log(`stopping before the limit of ${MAX_WRITTEN} rows written`); break; }
  const out = execFileSync('npx', ['wrangler', 'd1', 'execute', 'chess-problems-stats', '--remote', '--json', '--command', chunk.join(' ')],
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024 });
  const res: { meta: { changes?: number; rows_read?: number; rows_written?: number } }[] = JSON.parse(out);
  if (res.length !== chunk.length) throw new Error(`batch at ${i}: ${res.length} results for ${chunk.length} statements`);
  const r = res.reduce((a, x) => a + (x.meta.rows_read || 0), 0);
  const w = res.reduce((a, x) => a + (x.meta.rows_written || 0), 0);
  changes += res.reduce((a, x) => a + (x.meta.changes || 0), 0); read += r; written += w; done += chunk.length;
  if (r > chunk.length * 3 || w > chunk.length * 3) { console.log(`STOP: batch at ${i} read ${r} / wrote ${w} rows for ${chunk.length} statements`); break; }
  if ((i / BATCH) % 10 === 9 || i + BATCH >= stmts.length) console.log(`${done}/${stmts.length} statements | changed ${changes} | rows read ${read} | rows written ${written}`);
}
const log = { file, started, finished: new Date().toISOString(), statements: stmts.length, done, changes, rowsRead: read, rowsWritten: written };
writeFileSync(file.replace(/\.sql$/, '.log.json'), JSON.stringify(log, null, 1));
console.log(JSON.stringify(log));
