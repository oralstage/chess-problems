/**
 * Writes src/data/twinBoards.ts: the boards of twins whose change the solution
 * text does not say, read from YACPDB's own `twins` field instead.
 *
 * YACPDB keeps each twin's change twice -- as a line in the solution
 * ("b) wSc2-->c3") and in a structured field ({"b": "Move c2 c3"}). The app
 * only has the solution text, and in about 1,300 problems that line is missing
 * ("b) 1. Kb8 Rb7 2. Ka8 Rb5#"), unreadable, or wrong, so b) was shown on the
 * diagram position and its solution could not be played.
 *
 * A twin goes in when its solution plays on the board the field gives, and
 * either the text names no change we read (the twin sat on the diagram) or
 * its solution cannot be played on the board the text gives. Reads scripts/.cache only (no D1). Rerun after a YACPDB update:
 *   npx tsx scripts/build-twin-boards.ts
 * It also rewrites scripts/twin-broken.md, the list of twins still broken,
 * by kind -- so they need not be looked for again.
 */
import fs from 'fs';
import { parseTwins, transformBoard, shiftBoard } from '../src/services/solutionParser';
import { algebraicToFen } from '../src/utils/algebraicToFen';
import { keyPlays, mainLinePlays } from '../src/utils/duplex';
import { CYRILLIC_AS_WRITTEN } from '../src/data/cyrillicAsWritten';
import { isFairyEntry } from './fairy-detect';

const CACHE = 'scripts/.cache';
const okStip = (s: unknown) => typeof s === 'string' && /^(#\d+|h#\d+|s#\d+|\+|=)$/.test(s);

type B = Map<string, string>;
const toB = (fen: string): B => { const b: B = new Map(); fen.split(' ')[0].split('/').forEach((row, r) => { let c = 0; for (const ch of row) { if (/\d/.test(ch)) c += +ch; else { b.set(String.fromCharCode(97 + c) + (8 - r), ch); c++; } } }); return b; };
const toFen = (b: B) => { const rs: string[] = []; for (let r = 8; r >= 1; r--) { let s = '', e = 0; for (let c = 0; c < 8; c++) { const p = b.get(String.fromCharCode(97 + c) + r); if (!p) e++; else { if (e) { s += e; e = 0; } s += p; } } rs.push(e ? s + e : s); } return rs.join('/') + ' w - - 0 1'; };
const placement = (fen: string) => fen.split(' ')[0];
const SQ = /^[a-h][1-8]$/;
const LETTER: Record<string, string> = { K: 'k', Q: 'q', R: 'r', B: 'b', S: 'n', P: 'p' };

/** One of YACPDB's structured twin commands applied to a board; null when not read. */
function applyField(fen: string, cmd: string): string | null {
  let b = toB(fen);
  const t = cmd.trim().split(/\s+/);
  let i = 0;
  while (i < t.length) {
    const v = t[i].toLowerCase();
    if (v === 'move') { if (!SQ.test(t[i + 1] ?? '') || !SQ.test(t[i + 2] ?? '')) return null; const p = b.get(t[i + 1]); if (!p) return null; b.delete(t[i + 1]); b.set(t[i + 2], p); i += 3; }
    else if (v === 'exchange') { const p = b.get(t[i + 1]), q = b.get(t[i + 2]); if (!p || !q) return null; b.set(t[i + 1], q); b.set(t[i + 2], p); i += 3; }
    else if (v === 'remove') { if (!b.has(t[i + 1])) return null; b.delete(t[i + 1]); i += 2; }
    else if (v === 'add') { const col = t[i + 1]?.toLowerCase(); const m = t[i + 2]?.match(/^([KQRBSP])([a-h][1-8])$/); if (!m || (col !== 'white' && col !== 'black')) return null; const l = LETTER[m[1]]; b.set(m[2], col === 'white' ? l.toUpperCase() : l); i += 3; }
    else if (v === 'rotate') { const k = ({ '90': 'rotate90', '180': 'rotate180', '270': 'rotate270' } as const)[t[i + 1] as '90']; if (!k) return null; b = toB(transformBoard(toFen(b), k)); i += 2; }
    else if (v === 'shift') { if (!SQ.test(t[i + 1] ?? '') || !SQ.test(t[i + 2] ?? '')) return null; b = toB(shiftBoard(toFen(b), t[i + 1], t[i + 2])); i += 3; }
    else if (v === 'mirror') { const m = t[i + 1]?.match(/^([a-h][1-8])<-+>([a-h][1-8])$/); if (!m) return null; const [a, c] = [m[1], m[2]]; const k = a[1] === c[1] ? 'mirrorH' : a[0] === c[0] ? 'mirrorV' : [a, c].sort().join('') === 'a1h8' ? 'diagA8H1' : 'diagA1H8'; b = toB(transformBoard(toFen(b), k)); i += 2; }
    else if (v === 'polishtype') { const nb: B = new Map(); for (const [s, p] of b) nb.set(s, p === p.toUpperCase() ? p.toLowerCase() : p.toUpperCase()); b = nb; i += 1; }
    else if (v === 'stipulation' || v === 'stip') { i += 2; }
    else return null;
  }
  return toFen(b);
}

const boards: Record<number, Record<string, [string, string]>> = {};
const broken: Record<string, number[]> = {};
const note = (k: string, id: number) => { (broken[k] ||= []).push(id); };

const dir = fs.opendirSync(CACHE);
let ent;
while ((ent = dir.readSync())) {
  if (!ent.name.endsWith('.json')) continue;
  const raw = fs.readFileSync(`${CACHE}/${ent.name}`, 'utf8');
  if (!raw.includes('"twins"')) continue;
  const e = JSON.parse(raw);
  if (!e?.twins || typeof e.twins !== 'object' || !okStip(e.stipulation) || isFairyEntry(e) || !e.algebraic) continue;
  const base = algebraicToFen(e.algebraic);
  const help = /^h/.test(e.stipulation);
  const field: Record<string, string | null> = {};
  let prev: string | null = base;
  for (const id of Object.keys(e.twins).sort()) {
    let cmd = String(e.twins[id]); let from: string | null = base;
    const cm = cmd.match(/^(cont(?:inued?|\.)?)\s+/i);
    if (cm) { from = prev; cmd = cmd.slice(cm[0].length); }
    field[id] = from ? applyField(from, cmd) : null; prev = field[id];
  }
  const tw = parseTwins(e.solution || '', base, help ? 'b' : 'w', { selfmate: /^s#/.test(e.stipulation), cyrillic: !CYRILLIC_AS_WRITTEN.has(e.id) });
  if (!tw) { note('解答テキストがツインとして読めない', e.id); continue; }
  const plays = (fen: string, roots: Parameters<typeof keyPlays>[1][]) =>
    roots.some(r => (help ? mainLinePlays(fen.replace(' w ', ' b '), r) : keyPlays(fen, r)));
  const fixed: Record<string, [string, string]> = {};
  let still: string | null = null;
  /* a) too. YACPDB often gives a) a change of its own ({"a": "Move a8 a5"}):
     the diagram is a zero position. When the text applies no change to a) --
     it writes none ("a) 1. Qa1?"), or one we cannot read ("Move wRa8 ==> a5",
     D154075) -- the board stayed the diagram, where a direct mate's key is
     often legal too but the problem does not hold. Take the field's board
     when a)'s solution plays there. */
  const ta = tw[0];
  const fa = field['a'];
  if (ta && ta.id === 'a' && fa && ta.solutionTree.length
      && placement(ta.fen) === placement(base) && placement(fa) !== placement(base)
      && plays(fa.replace(' w ', ` ${ta.fen.split(' ')[1]} `), ta.solutionTree)) {
    fixed['a'] = [placement(fa), String(e.twins['a'])];
  }
  for (const t of tw.slice(1)) {
    const fb = field[t.id];
    if (!t.solutionTree.length) {
      if (fb && placement(fb) !== placement(t.fen)) still ??= 'YACPDB にこのツインの解答が無い（盤も違う。D147182 など）';
      continue;
    }
    const onField = !!fb && placement(fb) !== placement(t.fen) && plays(fb.replace(' w ', ` ${t.fen.split(' ')[1]} `), t.solutionTree);
    /* The text names no change we read, so b) sits on the diagram -- where a
       direct mate's key is often legal too, which is why "plays" alone does
       not find these. Take the field's board when its solution plays there. */
    if (onField && t.label.endsWith(') diagram')) { fixed[t.id] = [placement(fb!), String(e.twins[t.id])]; continue; }
    if (plays(t.fen, t.solutionTree)) continue;
    if (onField) { fixed[t.id] = [placement(fb!), String(e.twins[t.id])]; continue; }
    const line = (e.solution || '').match(new RegExp(`(?:^|\\n)\\s*\\+?${t.id}\\)\\s*([^\\n]*)`))?.[1].trim() ?? '';
    still ??= fb == null ? '`twins` 欄もこちらで読めない書き方'
      : placement(t.fen) === placement(fb) ? '盤は `twins` 欄と同じだが、解答が盤で指せない（解答の読み取りの問題）'
      : /^\d|^$/.test(line) ? 'テキストに変更が無く、`twins` 欄の盤でも解答が指せない'
      : 'テキストの変更と `twins` 欄が食い違う';
  }
  if (Object.keys(fixed).length) boards[e.id] = fixed;
  if (still) note(still, e.id);
}

const ids = Object.keys(boards).map(Number).sort((a, b) => a - b);
let src = `// Generated by scripts/build-twin-boards.ts — do not edit by hand.\n`
  + `// Twin boards read from YACPDB's \`twins\` field, for twins whose change the\n`
  + `// solution text leaves out or writes unreadably: [board, YACPDB's wording].\n`
  + `// ${ids.length} problems.\n`
  + `export const TWIN_BOARDS: Readonly<Record<number, Readonly<Record<string, readonly [string, string]>>>> = {\n`;
for (const id of ids) src += `  ${id}: ${JSON.stringify(boards[id])},\n`;
src += `};\n`;
fs.writeFileSync('src/data/twinBoards.ts', src);

const kinds = Object.entries(broken).sort((a, b) => b[1].length - a[1].length);
let md = `# まだ壊れているツイン（scripts/build-twin-boards.ts が生成、${new Date().toISOString().slice(0, 10)}）\n\n`
  + `b) 以降のどれかのツインが、盤か解答のせいで解けない問題の一覧。キャッシュから機械的に分けたもので、1問ずつは確かめていない。\n`
  + `YACPDB の \`twins\` 欄の盤で直したもの（${ids.length}問、src/data/twinBoards.ts）はここに入らない。YACPDB を更新したら作り直すこと。\n\n`;
for (const [k, v] of kinds) md += `- ${k}: ${v.length}\n`;
for (const [k, v] of kinds) md += `\n## ${k} (${v.length})\n\n${v.sort((a, b) => a - b).map(i => 'D' + i).join(' ')}\n`;
fs.writeFileSync('scripts/twin-broken.md', md);
console.log({ fixed: ids.length, twins: ids.reduce((n, id) => n + Object.keys(boards[id]).length, 0) });
for (const [k, v] of kinds) console.log(v.length, k);
