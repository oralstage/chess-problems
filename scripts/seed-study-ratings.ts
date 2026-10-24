/**
 * Seed problem_ratings for the study pool, from local copies of the data.
 *
 *   npx tsx scripts/seed-study-ratings.ts --problems <problems.sqlite> --solutions <solutions.sqlite> --dev 0|1 [--out scripts/.update/seed-study]
 *
 * <problems.sqlite> holds the problems table (id, fen, genre, piece_count,
 * is_fairy); <solutions.sqlite> the solutions table (id, solution_text) --
 * built from scripts/.update/solutions-*.sql. Nothing is read from D1 and
 * nothing is written to it: the output is .sql files of INSERT OR IGNORE,
 * which leave any rating already played untouched.
 *
 * A study goes in only if it can be played as the app plays it: its main
 * line reads, every move of it plays on the board, it gives White at least
 * two moves (or one, where the text has nothing after it), its longest line reaches at least half the text's highest move
 * number (a misread text ends early -- D288355 reads 4 of its 9 moves -- and
 * then a short walk would count as a solve; side lines written after the
 * main line may run longer than it, so not all the way), and it is not a twin. Its rating is studyRating() on
 * the main line's White moves. Run again after a YACPDB import.
 */
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, writeFileSync } from 'node:fs';
import { parseSolution, filterKeyMoves, extractTwinFenMods } from '../src/services/solutionParser';
import { fixCastlingRights } from '../src/services/api';
import { mainLinePlays } from '../src/utils/duplex';
import { studyRating } from '../src/utils/glicko2';
import type { SolutionNode } from '../src/types';

const arg = (name: string) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : undefined; };
const problemsPath = arg('--problems'), solutionsPath = arg('--solutions'), dev = arg('--dev');
const outDir = arg('--out') ?? 'scripts/.update/seed-study';
if (!problemsPath || !solutionsPath || (dev !== '0' && dev !== '1')) {
  console.error('usage: seed-study-ratings.ts --problems <sqlite> --solutions <sqlite> --dev 0|1 [--out dir]');
  process.exit(1);
}

/** The highest move number of the main line as written: brackets and notes out. */
function textLength(t: string): number {
  let s = t, prev = '';
  while (s !== prev) { prev = s; s = s.replace(/\([^()]*\)|\[[^[\]]*\]|\{[^{}]*\}/g, ' '); }
  const nums = [...s.matchAll(/(?<![\d.])(\d{1,3})\s*\./g)].map(m => Number(m[1]));
  return nums.length ? Math.max(...nums) : 0;
}
const mainWhite = (n: SolutionNode) => { let w = 0; for (let c: SolutionNode | undefined = n; c; c = c.children[0]) if (c.color === 'w' && !c.isThreat) w++; return w; };
const longestWhite = (n: SolutionNode): number =>
  (n.color === 'w' && !n.isThreat ? 1 : 0) + (n.children.length ? Math.max(...n.children.filter(c => !c.isThreat).map(longestWhite), 0) : 0);

const problems = new DatabaseSync(problemsPath, { readOnly: true });
const solutions = new DatabaseSync(solutionsPath, { readOnly: true });
const getSol = solutions.prepare('SELECT solution_text FROM solutions WHERE id = ?');
const rows = problems.prepare("SELECT id, fen, piece_count FROM problems WHERE genre = 'study' AND is_fairy = 0 ORDER BY id").all() as { id: number; fen: string; piece_count: number }[];

const skipped: Record<string, number> = {};
const skip = (why: string) => { skipped[why] = (skipped[why] ?? 0) + 1; };
const values: string[] = [];
for (const r of rows) {
  const text = (getSol.get(r.id) as { solution_text?: string } | undefined)?.solution_text ?? '';
  if (!text.trim()) { skip('no solution'); continue; }
  if (extractTwinFenMods(text)) { skip('twin'); continue; }
  let roots: SolutionNode[];
  try { roots = filterKeyMoves(parseSolution(text, 'w', { study: true }), 'w'); } catch { skip('unreadable'); continue; }
  if (roots.length === 0) { skip('unreadable'); continue; }
  let fen = fixCastlingRights(r.fen, text);
  if (roots.every(n => n.color === 'b')) fen = fen.replace(' w ', ' b ');
  const root = roots[0];
  if (!mainLinePlays(fen, root)) { skip('main line does not play'); continue; }
  const white = mainWhite(root);
  /* One White move only when the text itself stops there: its highest move
     number is that move's ("1.Rd4-d8", or "1... Ka7 2. Kg7 1-0" when Black
     starts). Otherwise the reading ended early. Most of these are the key
     alone, the study going on unrecorded; the solve is finding the key, and
     the problem's rating moves to how hard that is as it is played. */
  const blackFirst = root.color === 'b';
  if (white < 1 || (white === 1 && textLength(text) > (blackFirst ? 2 : 1))) { skip('one White move, text goes on'); continue; }
  if (longestWhite(root) < textLength(text) / 2) { skip('reading ends early'); continue; }
  values.push(`(${r.id},${dev},${studyRating(white, r.piece_count)},350,0.06,0,'study')`);
}

mkdirSync(outDir, { recursive: true });
const ROWS_PER_INSERT = 500;
const stmts: string[] = [];
for (let i = 0; i < values.length; i += ROWS_PER_INSERT) {
  stmts.push('INSERT OR IGNORE INTO problem_ratings (problem_id, dev, rating, rd, volatility, solve_count, genre) VALUES\n'
    + values.slice(i, i + ROWS_PER_INSERT).join(',\n') + ';');
}
const path = `${outDir}/study-dev${dev}.sql`;
writeFileSync(path, stmts.join('\n') + '\n');
console.log(`${rows.length} studies; ${values.length} seeded -> ${path}`);
console.log('left out:', skipped);
