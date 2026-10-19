/**
 * List the direct mates and selfmates that can be solved in fewer moves than
 * the stipulation, proven from the source's own solution on the board, and
 * write them to
 *   functions/api/shortmate-proven.ts  (rated draw and daily skip them)
 *   src/data/shortmateIds.ts           (the page notes the flaw after a solve)
 * -- the same treatment as YACPDB's Shortmate keyword, for the problems that
 * do not carry it.
 *
 * The proof: from a recorded key, every legal black reply is met by a recorded
 * continuation (or the threat, when the reply is not recorded) that mates --
 * for a selfmate, leaves Black only mating moves -- within N-1 White moves.
 * Every black reply is generated on the board, so a variation the source did
 * not write cannot slip through; what fails to prove is simply left out. It
 * catches #3s whose only line mates in two (D268180) and cooks recorded as a
 * short line (D534487's "4.Rd8 f2#" in an s#6).
 *
 * Checked against Popeye at N-1 on 56 random picks (2026-10-19): every one
 * Popeye finished agreed, bar a diagram where the side not to move is already
 * in check -- chess.js calls any move there mate. Such diagrams are left out.
 *
 * Not proven, so not listed: a problem whose recorded lines all end short but
 * that leaves black replies unrecorded. Popeye finds a genuine N-move solution
 * for most of those -- the source simply wrote only the short variations.
 *
 *   npx tsx scripts/find-shortmates.ts [--jobs 8]
 *
 * Reads the YACPDB cache the import is built from, so no D1 rows are read.
 * Re-run after a YACPDB import.
 */
import { readFileSync, readdirSync, writeFileSync, mkdtempSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { spawn } from 'node:child_process';
import { Chess } from 'chess.js';
import { parseSolution, filterKeyMoves } from '../src/services/solutionParser';
import { fixCastlingRights } from '../src/services/api';
import { moveSanLenient } from '../src/utils/sanResolve';
import { algebraicToFen } from '../src/utils/algebraicToFen';
import { isFairyEntry } from './fairy-detect';
import type { SolutionNode } from '../src/types';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const CACHE = resolve(ROOT, 'scripts/.cache');
const OUT_SERVER = resolve(ROOT, 'functions/api/shortmate-proven.ts');
const OUT_CLIENT = resolve(ROOT, 'src/data/shortmateIds.ts');
const SELF = fileURLToPath(import.meta.url);

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

function play(fen: string, n: SolutionNode): Chess | null {
  const u = n.moveUci;
  if (u === 'any' || u.startsWith('joke:')) return null;
  try {
    if (!u.startsWith('san:') && u.length >= 4) {
      const c = new Chess(fen);
      if (c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] })) return c;
    }
  } catch { /* try SAN */ }
  for (const s of [u.startsWith('san:') ? u.slice(4) : n.moveSan, n.moveSan.replace(/[+#]/g, '')]) {
    try { const c = new Chess(fen); if (c.move(s)) return c; } catch { /* next */ }
  }
  try { const c = new Chess(fen); if (moveSanLenient(c, n.moveSan)) return c; } catch { /* none */ }
  return null;
}

/** The side not to move already in check: no legal game reaches it. */
function illegalStart(fen: string): boolean {
  const p = fen.split(' ');
  p[1] = p[1] === 'w' ? 'b' : 'w';
  p[3] = '-';
  try { return new Chess(p.join(' ')).isCheck(); } catch { return true; }
}

/** The recorded key that proves the problem short, or null. */
function provenShortKey(fen: string, solution: string, n: number, self: boolean): string | null {
  const keys = filterKeyMoves(parseSolution(solution, 'w')).filter(k => k.color === 'w');
  let budget = 30000;
  const force = (before: string, node: SolutionNode, k: number): boolean => {
    if (--budget < 0) throw new Error('budget');
    const c = play(before, node);
    if (!c) return false;
    if (!self && c.isCheckmate()) return true;
    if (c.isGameOver()) return false;
    const replies = c.moves({ verbose: true });
    if (self && replies.every(r => { const b = new Chess(c.fen()); b.move(r); return b.isCheckmate(); })) return true;
    if (k >= n - 1) return false;
    const blacks = node.children.filter(x => x.color === 'b');
    const threats = node.children.filter(x => x.isThreat && x.color === 'w');
    for (const r of replies) {
      const b = new Chess(c.fen());
      b.move(r);
      const fb = b.fen();
      if (self && b.isCheckmate()) continue;
      const matched = blacks.filter(x => play(c.fen(), x)?.fen() === fb);
      const conts = matched.length ? matched.flatMap(x => x.children.filter(y => y.color === 'w')) : threats;
      if (!conts.some(w => force(fb, w, k + 1))) return false;
    }
    return true;
  };
  try {
    for (const key of keys) if (force(fen, key, 1)) return key.moveSan;
  } catch { /* over budget: not proven */ }
  return null;
}

function work(shard: number, shards: number, out: string) {
  const ids: number[] = [];
  let checked = 0;
  for (const name of readdirSync(CACHE)) {
    const id = Number(name.replace(/\.json$/, ''));
    if (!name.endsWith('.json') || !Number.isInteger(id) || id % shards !== shard) continue;
    let e;
    try { e = JSON.parse(readFileSync(join(CACHE, name), 'utf8')); } catch { continue; }
    if (typeof e?.solution !== 'string' || !e.algebraic || typeof e.stipulation !== 'string') continue;
    const m = /^(s?)#(\d+)$/.exec(e.stipulation);
    if (!m || Number(m[2]) < 2) continue;
    const kw: string[] = e.keywords ?? [];
    if (kw.includes('Retro') || kw.includes('Shortmate')) continue;
    try { if (isFairyEntry(e)) continue; } catch { continue; }
    if (/(^|\s)a\)/m.test(e.solution)) continue; // twins: the tree is a)'s only
    let fen: string;
    try { fen = fixCastlingRights(algebraicToFen(e.algebraic), e.solution); new Chess(fen); } catch { continue; }
    if (illegalStart(fen)) continue;
    checked++;
    if (provenShortKey(fen, e.solution, Number(m[2]), m[1] === 's')) ids.push(id);
  }
  writeFileSync(out, JSON.stringify({ checked, ids }));
}

function list(ids: number[], indent: string): string {
  const rows: string[] = [];
  for (let i = 0; i < ids.length; i += 12) rows.push(indent + ids.slice(i, i + 12).join(', ') + ',');
  return rows.join('\n');
}

async function main() {
  if (process.argv.includes('--worker')) {
    work(Number(arg('--worker')), Number(arg('--of')), arg('--out')!);
    return;
  }
  const jobs = Number(arg('--jobs') ?? 8);
  const dir = mkdtempSync(join(tmpdir(), 'shortmates-'));
  await Promise.all(Array.from({ length: jobs }, (_, i) => new Promise<void>((ok, fail) => {
    const child = spawn(process.execPath, [...process.execArgv, SELF, '--worker', String(i), '--of', String(jobs), '--out', join(dir, `${i}.json`)], { stdio: 'inherit' });
    child.on('exit', code => code === 0 ? ok() : fail(new Error(`worker ${i} exited ${code}`)));
  })));
  let checked = 0;
  const ids: number[] = [];
  for (let i = 0; i < jobs; i++) {
    const r = JSON.parse(readFileSync(join(dir, `${i}.json`), 'utf8'));
    checked += r.checked;
    ids.push(...r.ids);
  }
  ids.sort((a, b) => a - b);
  const head = `// Generated by scripts/find-shortmates.ts — do not edit by hand.
// Direct mates and selfmates proven, from their own recorded solution, to be
// solvable in fewer moves than the stipulation, and not tagged Shortmate.
// ${ids.length} of ${checked} checked.`;
  writeFileSync(OUT_SERVER, `${head}
// Kept out of the rated draw and the daily (unfit-problems.ts).
export const SHORTMATE_PROVEN_IDS: readonly number[] = [
${list(ids, '  ')}
];
`);
  writeFileSync(OUT_CLIENT, `${head}
// The page notes the flaw after a solve, as for the Shortmate keyword.
export const SHORTMATE_IDS: ReadonlySet<number> = new Set([
${list(ids, '  ')}
]);
`);
  console.log(`${ids.length} of ${checked} -> ${OUT_SERVER}, ${OUT_CLIENT}`);
}

main().catch(e => { console.error(e); process.exit(1); });
