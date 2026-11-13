/**
 * Re-seed the long mates: the starting ratings that 300 a move put out of
 * every player's reach, moved to what seedMoveTerm (src/utils/glicko2.ts)
 * gives. Reads no D1 — the inputs are local files, and the D1 statements come
 * out as files for wrangler to run a day's worth at a time.
 *
 *   npx tsx scripts/reseed-long-problems.ts plan
 *       targets.tsv (id, genre, moves, pieces, difficulty score, solution
 *       length — built from scripts/.update/rebuild-*.sql and solutions-*.sql)
 *       -> plan.json: each problem's old seed and new seed, where they differ.
 *
 *   npx tsx scripts/reseed-long-problems.ts sql <rows-per-file>
 *       plan.json + backup.json (the rows as D1 holds them, read by primary
 *       key) -> daily/day-NN.sql. A row is rewritten only if nobody has played
 *       it and D1 still holds the value that was backed up; every statement
 *       is one row by primary key and carries those two conditions itself, so
 *       running a file twice changes nothing the second time.
 *
 * Why one statement a row: on 2026-10-27 a single statement with an IN list
 * beside other conditions made D1 pick the wrong index and read 6.6M rows.
 * `problem_id = ? AND dev = 0` is the whole primary key; it reads one row.
 */
import { readFileSync, writeFileSync, existsSync } from 'fs';
import { difficultyToRating, seedMoveTerm } from '../src/utils/glicko2';

const DIR = 'scripts/.update/reseed-long';
const cmd = process.argv[2];

interface Target { id: number; genre: string; moves: number; pieces: number; score: number; solLen?: number }
interface Planned { id: number; genre: string; moves: number; old: number; new: number }

function targets(): Target[] {
  return readFileSync(`${DIR}/targets.tsv`, 'utf8').trim().split('\n').map(l => {
    const [id, genre, moves, pieces, score, solLen] = l.split('\t');
    return { id: +id, genre, moves: +moves, pieces: +pieces, score: +score, solLen: solLen ? +solLen : undefined };
  });
}

if (cmd === 'plan') {
  const plan: Planned[] = [];
  for (const t of targets()) {
    // The direct pool was seeded without the solution-length term
    // (scripts/seed-new-direct-ratings.ts); help and self with it.
    const len = t.genre === 'direct' ? undefined : t.solLen;
    const next = difficultyToRating(t.score, t.moves, t.pieces, t.genre, len);
    // What the same formula gave at 300 a move: the uncapped value differs by
    // exactly the two move terms.
    const base = 600 + t.pieces * 50 + Math.max(0, Math.min((t.score - (t.genre === 'help' ? 500 : t.genre === 'self' ? 1000 : 0) - t.moves * 100 - t.pieces * 2) * 5, 50))
      + (len && len > 0 ? Math.max(-25, Math.min(25, 8 * Math.log2(len / 200))) : 0);
    const prev = Math.min(3200, base + 300 * (t.moves - 2));
    const check = Math.min(3200, base + seedMoveTerm(t.moves, t.genre));
    if (Math.abs(check - next) > 1e-6) throw new Error(`formula replica drifted at ${t.id}: ${check} vs ${next}`);
    const o = Math.round(prev), n = Math.round(next);
    if (o !== n) plan.push({ id: t.id, genre: t.genre, moves: t.moves, old: o, new: n });
  }
  writeFileSync(`${DIR}/plan.json`, JSON.stringify(plan));
  const by = (g: string) => plan.filter(p => p.genre === g);
  for (const g of ['direct', 'help', 'self']) {
    const v = by(g);
    console.log(`${g}: ${v.length} rows change | still at the 3200 cap: ${v.filter(p => p.new >= 3200).length} | new median ${v.map(p => p.new).sort((a, b) => a - b)[v.length >> 1]}`);
  }
  console.log(`total ${plan.length}`);
} else if (cmd === 'sql') {
  const perFile = Number(process.argv[3]) || 10000;
  const plan: Planned[] = JSON.parse(readFileSync(`${DIR}/plan.json`, 'utf8'));
  if (!existsSync(`${DIR}/backup.json`)) throw new Error('backup.json missing — read the rows from D1 first');
  const backup: Record<string, { rating: number; solve_count: number; rd: number }> = JSON.parse(readFileSync(`${DIR}/backup.json`, 'utf8'));
  let missing = 0, played = 0, same = 0, stale = 0;
  const stmts: string[] = [];
  // Ten and more first (the #10+ choice is already on the site), then direct,
  // help, self.
  const order = (p: Planned) => (p.moves >= 10 ? 0 : 1) * 10 + ['direct', 'help', 'self'].indexOf(p.genre);
  for (const p of [...plan].sort((a, b) => order(a) - order(b) || a.id - b.id)) {
    const row = backup[p.id];
    if (!row) { missing++; continue; }
    if (row.solve_count > 0) { played++; continue; }
    if (row.rating === p.new) { same++; continue; }
    // A few hundred unplayed rows sit half a point off the rounded seed, and
    // a few dozen at the seed of an older version of the problem's data.
    // They get the new seed like the rest; the guard is the value D1 holds.
    if (Math.abs(row.rating - p.old) > 0.5) stale++;
    stmts.push(`UPDATE problem_ratings SET rating = ${p.new} WHERE problem_id = ${p.id} AND dev = 0 AND solve_count = 0 AND rating = ${row.rating};`);
  }
  let n = 0;
  for (let i = 0; i < stmts.length; i += perFile) {
    writeFileSync(`${DIR}/daily/day-${String(++n).padStart(2, '0')}.sql`, stmts.slice(i, i + perFile).join('\n') + '\n');
  }
  console.log(`${stmts.length} statements in ${n} files of up to ${perFile} | skipped: no row in D1 ${missing}, already played ${played}, already at the new value ${same} | of the statements, ${stale} rows were not at the old seed`);
} else {
  console.log('usage: plan | sql <rows-per-file>');
}
