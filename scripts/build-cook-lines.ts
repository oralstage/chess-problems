/**
 * Writes public/cook-lines/<id>.txt and src/data/cookLineIds.ts: for cooked
 * direct mates whose YACPDB solution gives only one key, the other key(s)
 * Popeye finds, with their lines, in Popeye's own notation (which the site's
 * parser reads as it reads YACPDB's). The site adds them to the solution tree
 * as cook lines (isCook): playable, with Black defending, while YACPDB's
 * solution stays as it is.
 *
 * Input: scripts/.update/cook-extract-<date>.json, made by
 * scripts/.update/cook-extract.mts from the workstation's Popeye 4.103 output
 * (both not in git). Every extra key in it was checked to be legal on the
 * position the site sets up. Each key keeps one main line only (the user's
 * call, 2026-11-08): at Black's turn the defence that holds out longest, at
 * White's one reply; where only a threat is left (every Black move allows a
 * mate) the threat stays with all its mating alternatives, since the board
 * plays a random Black move there. Castling is avoided where there is a
 * choice; where White must castle, the site gives the right (cookLines.ts).
 * Left out: twin problems (the run solved the diagram, the site may show a
 * different a)), and the ids in the optional second argument -- the output of
 * scripts/.update/cook-validate.mts, which plays each line on the site's
 * position: lines where the key only threatens and the threat runs on with a
 * Black reply Popeye worked out for a Black pass (the board makes Black move
 * first, which can make that reply impossible), and lines not ending in mate.
 *
 * A key Popeye finds that YACPDB's text does write -- without "!" (D452724's
 * 1.0-0-0, the composer's own castling key, beside "1.Sc5*d7 !{(Cook)}") or
 * with "?" -- is not a cook YACPDB lacks: the site's key filter dropped it.
 * Those keys go to src/data/writtenKeys.ts instead, as squares, and the site
 * accepts and shows YACPDB's own line for them (cookLines.markWrittenKeys) --
 * when YACPDB writes a line under the key; a bare move keeps Popeye's line.
 *   npx tsx scripts/build-cook-lines.ts <cook-extract.json> [<fails.json>]
 *   npx tsx scripts/build-cook-lines.ts scripts/.update/cook-extract-2026-11-08.json
 */
import fs from 'fs';
import { Chess } from 'chess.js';
import { algebraicToFen } from '../src/utils/algebraicToFen';
import { fixCastlingRights } from '../src/utils/castlingRights';
import { ensureSolution } from '../embed/ensureSolution';
import type { ChessProblem, SolutionNode } from '../src/types';

const input = process.argv[2];
const failed = new Set<number>(process.argv[3] ? JSON.parse(fs.readFileSync(process.argv[3], 'utf8')) : []);
const rows: { id: number; kind: string; blocks: string[] }[] = JSON.parse(fs.readFileSync(input, "utf8"));
const TWIN = /(^|\n)\s*[a-h]\)|==>|-->|zero-?position/i;

const ids: number[] = [];
const skipped: Record<string, number> = {};
const skip = (k: string) => { skipped[k] = (skipped[k] ?? 0) + 1; };
fs.rmSync('public/cook-lines', { recursive: true, force: true });
fs.mkdirSync('public/cook-lines', { recursive: true });
/* Popeye's output is a tree written by indentation: a line's parent is the
   nearest line above it with less indent. */
type Node = { text: string; indent: number; children: Node[] };
function tree(block: string): Node[] {
  const roots: Node[] = []; const stack: Node[] = [];
  for (const raw of block.split('\n')) {
    if (!raw.trim()) continue;
    const n: Node = { text: raw.trim(), indent: raw.length - raw.trimStart().length, children: [] };
    while (stack.length && stack[stack.length - 1].indent >= n.indent) stack.pop();
    (stack.length ? stack[stack.length - 1].children : roots).push(n);
    stack.push(n);
  }
  return roots;
}
const isBlack = (n: Node) => /^\d+\.\.\./.test(n.text);
const castles = (n: Node) => /0-0/.test(n.text);
const height = (n: Node): number => 1 + Math.max(0, ...n.children.map(height));
/** Prefer a move that does not castle; among those, the longest line. */
function pick(nodes: Node[]): Node {
  const pool = nodes.some(n => !castles(n)) ? nodes.filter(n => !castles(n)) : nodes;
  return pool.reduce((a, b) => (height(b) > height(a) ? b : a));
}
/** One main line from a node down, as Popeye's own lines. */
function mainLine(n: Node, out: string[]): void {
  const black = n.children.filter(isBlack);
  const white = n.children.filter(c => !isBlack(c));
  if (isBlack(n)) {
    out.push(' '.repeat(n.indent) + n.text);
    if (white.length) mainLine(pick(white), out);
    return;
  }
  if (black.length) {
    // A defence is kept, so the threat is not: drop its label too.
    out.push(' '.repeat(n.indent) + n.text.replace(/\s+(threat:|zugzwang\.)\s*$/, ''));
    mainLine(pick(black), out);
  } else {
    out.push(' '.repeat(n.indent) + n.text);
    for (const w of white) mainLine(w, out); // threats: every mating alternative
  }
}

/** A move's squares on a board ("f3g3", "f7f8q"; castling as the king's squares). */
function squaresOf(fen: string, move: { uci?: string; san?: string }): string | null {
  const m = (move.uci ?? '').match(/^([a-h][1-8])([a-h][1-8])([qrbn]?)/);
  if (m) return m[1] + m[2] + m[3];
  try { const x = new Chess(fen).move((move.san ?? '').replace(/[!?]/g, '').replace(/0/g, 'O')); return x ? x.from + x.to + (x.promotion ?? '') : null; } catch { return null; }
}
function popeyeKeySquares(fen: string, keyLine: string): string | null {
  const t = keyLine.trim().replace(/^1\./, '');
  if (/^0-0-0/.test(t)) return squaresOf(fixCastlingRights(fen, '0-0-0'), { san: 'O-O-O' });
  if (/^0-0/.test(t)) return squaresOf(fixCastlingRights(fen, '0-0'), { san: 'O-O' });
  const m = t.match(/^[KQRBS]?([a-h][1-8])[-*]([a-h][1-8])(?:=([QRBS]))?/);
  return m ? m[1] + m[2] + (m[3] ? ({ Q: 'q', R: 'r', B: 'b', S: 'n' } as Record<string, string>)[m[3]] : '') : null;
}

/* The text the site actually has: the import cuts solutions at 2,000
   characters (import-to-d1.ts / update-from-yacpdb.ts). A key written past
   the cut is not on the site, so it stays a cook line here. */
const asServed = (sol: string) => (sol.length > 2000 ? sol.slice(0, 2000) + '...' : sol);

const writtenKeys: Record<number, string[]> = {};
for (const r of rows) {
  if (r.kind !== 'extra key(s), playable on the site') continue;
  if (failed.has(r.id)) { skip('does not play through on the site'); continue; }
  const cache = JSON.parse(fs.readFileSync(`scripts/.cache/${r.id}.json`, 'utf8'));
  const e = cache.entry ?? cache;
  if (TWIN.test(String(e.solution ?? ''))) { skip('twin'); continue; }
  // The board and YACPDB's first moves as the site reads them.
  const p = { id: r.id, fen: algebraicToFen(e.algebraic), stipulation: e.stipulation, genre: 'direct', moveCount: parseInt(String(e.stipulation).slice(1), 10),
    keywords: e.keywords ?? [], solutionText: asServed(String(e.solution ?? '')), solutionTree: [], fullSolutionTree: [] } as unknown as ChessProblem;
  await ensureSolution(p);
  // Only a key YACPDB writes with its line counts: a bare "1.Ne5!" has nothing
  // to play on with, so Popeye's line stays for it.
  const written = new Set((p.fullSolutionTree ?? []).filter((n: SolutionNode) => n.color === 'w' && n.children.length > 0).map((n: SolutionNode) => squaresOf(p.fen, { uci: n.moveUci, san: n.moveSan })).filter(Boolean));
  const out: string[] = [];
  for (const b of r.blocks) for (const key of tree(b)) {
    const sq = popeyeKeySquares(p.fen, key.text);
    if (sq && written.has(sq)) { (writtenKeys[r.id] ??= []).push(sq); continue; }
    mainLine(key, out);
  }
  if (out.length === 0) { skip('every extra key is written in YACPDB (writtenKeys)'); continue; }
  // Popeye writes check and mate after a space ("Rf3-g3 +"); stuck to the move
  // they show in the solution panel as YACPDB's do.
  const text = out.join('\n').replace(/ ([+#])(?=\s|$)/gm, '$1');
  fs.writeFileSync(`public/cook-lines/${r.id}.txt`, text + '\n');
  ids.push(r.id);
}
ids.sort((a, b) => a - b);
let src = `// Generated by scripts/build-cook-lines.ts — do not edit by hand.\n`
  + `// Cooked direct mates with Popeye's other key(s) in public/cook-lines/<id>.txt (${ids.length}).\n`
  + `export const COOK_LINE_IDS: ReadonlySet<number> = new Set([\n`;
for (let i = 0; i < ids.length; i += 12) src += '  ' + ids.slice(i, i + 12).join(', ') + ',\n';
src += `]);\n`;
fs.writeFileSync('src/data/cookLineIds.ts', src);
const wids = Object.keys(writtenKeys).map(Number).sort((a, b) => a - b);
let wsrc = `// Generated by scripts/build-cook-lines.ts — do not edit by hand.\n`
  + `// First moves YACPDB writes (without "!", or with "?") that Popeye shows are keys,\n`
  + `// as their squares: the site accepts and shows them as keys (${wids.length} problems).\n`
  + `export const WRITTEN_KEYS: Readonly<Record<number, readonly string[]>> = {\n`;
for (const id of wids) wsrc += `  ${id}: ${JSON.stringify(writtenKeys[id])},\n`;
wsrc += `};\n`;
fs.writeFileSync('src/data/writtenKeys.ts', wsrc);
console.log('written', ids.length, 'skipped', skipped, 'writtenKeys', wids.length);
