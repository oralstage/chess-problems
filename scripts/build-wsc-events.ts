/**
 * Build src/data/wscEvents.ts — the World Solving Cup tournaments as event
 * pages — from the problem and solution sheets on the WFCC solving portal.
 *
 *   npx tsx scripts/build-wsc-events.ts --download 2024-2025 2025-2026
 *   npx tsx scripts/build-wsc-events.ts
 *
 * --download fetches every <date>-<country>-<place>-...-Problems.pdf and
 * -Solutions.pdf linked from https://solving.wfcc.ch/wsc/<season>/info.html
 * into scripts/.update/wsc-sheets/ (only the tournaments that have both).
 * Without it the script reads what is there.
 *
 * Every portal sheet comes out of the same tournament tool, so pdftotext
 * reads them all the same way: a page header "<event> / <country>, <place>
 * <date> - Round N. (M')", then per problem its number on a line of its own,
 * the composer, the source, the solution, "YACPDB#:<id>" when the problem is
 * in YACPDB, the piece count and the stipulation.
 *
 * A problem opens on the site only when its YACPDB id is one the site serves
 * (it is in public/problem-index/) and the piece count on the sheet matches
 * YACPDB's (scripts/.cache): a contest may print a version, and then the id
 * would open a diagram the solver never saw. Everything else is listed with
 * the reason, without a diagram. A report of what was left out is printed.
 *
 * Needs pdftotext (poppler). Reads no D1.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SHEETS = resolve(ROOT, 'scripts/.update/wsc-sheets');
const OUT = resolve(ROOT, 'src/data/wscEvents.ts');
const PORTAL = 'https://solving.wfcc.ch';

const COUNTRY: Record<string, string> = {
  ARM: 'Armenia', AZE: 'Azerbaijan', BEL: 'Belgium', CZE: 'Czechia', FIN: 'Finland', FRA: 'France',
  GBR: 'Great Britain', GER: 'Germany', GRE: 'Greece', ISR: 'Israel', LAT: 'Latvia', LTU: 'Lithuania',
  MKD: 'North Macedonia', NED: 'Netherlands', POL: 'Poland', ROU: 'Romania', SRB: 'Serbia',
  SUI: 'Switzerland', SVK: 'Slovakia', UKR: 'Ukraine',
};
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** The WFCC's own page for each tournament (wfcc.ch/category/wsc/), saved
 *  as [title, url] pairs: the event page links there. */
async function downloadPosts() {
  const posts: [string, string][] = [];
  for (let page = 1; page <= 10; page++) {
    const res = await fetch(page === 1 ? 'https://www.wfcc.ch/category/wsc/' : `https://www.wfcc.ch/category/wsc/page/${page}/`);
    if (!res.ok) break;
    const html = await res.text();
    const found = [...html.matchAll(/<h2 class="entry-title[^>]*><a href="([^"]+)"[^>]*>([^<]+)</g)].map(m => [m[2], m[1]] as [string, string]);
    if (found.length === 0) break;
    posts.push(...found);
  }
  writeFileSync(resolve(SHEETS, 'posts.json'), JSON.stringify(posts, null, 1));
}

const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l').toLowerCase().replace(/[^a-z]+/g, ' ').trim();

/** The post whose title carries the tournament's last day and its place. */
function postFor(posts: [string, string][], iso: string, place: string): string | null {
  const [y, m, d] = iso.split('-').map(Number);
  const hits = posts.filter(([title]) => {
    const dates = [...title.matchAll(/(\d{1,2})\.(\d{1,2})\.(\d{4})/g)];
    const last = dates[dates.length - 1];
    return last && +last[1] === d && +last[2] === m && +last[3] === y;
  });
  const p = fold(place);
  const byPlace = hits.filter(([title]) => fold(title).includes(p.split(' ')[0]));
  return (byPlace.length === 1 ? byPlace[0] : hits.length === 1 ? hits[0] : null)?.[1] ?? null;
}

async function download(seasons: string[]) {
  mkdirSync(SHEETS, { recursive: true });
  await downloadPosts();
  for (const season of seasons) {
    const html = await (await fetch(`${PORTAL}/wsc/${season}/info.html`)).text();
    const paths = [...new Set(html.match(/tourneys\/\/\d{4}\/[^"]+-(?:Problems|Solutions)\.pdf/g) ?? [])];
    for (const p of paths) {
      const file = resolve(SHEETS, basename(p));
      if (existsSync(file)) continue;
      const res = await fetch(`${PORTAL}/${p}`);
      if (!res.ok) { console.error(`skip ${p}: HTTP ${res.status}`); continue; }
      writeFileSync(file, Buffer.from(await res.arrayBuffer()));
      console.log(`got ${basename(p)}`);
    }
  }
}

interface SheetProblem {
  no: number;
  round: number;
  minutes: number;
  stipulation: string;
  pieces: [number, number];
}

const STIP_AND_PIECES = /(#\d+|[HhSsRr][#=]\d+(?:[.,]5)?|(?<!\S)[=+](?=\s))[^\n]*?(\d{1,2})\s*\+\s*(\d{1,2})/g;
const normStip = (s: string) => s.replace(/^([HSR])/, c => c.toLowerCase()).replace(',', '.');

/**
 * The problem sheet, read with -layout: a page header "... - Round N. (M')"
 * (or "... - (M')" for a single round), then rows of numbers ("1.   2.")
 * each followed by the row of stipulations and piece counts under them, in
 * the same order. The solution sheet is not read for this: its reading order
 * mixes neighbouring problems.
 */
function readProblems(text: string): { title: string; header: string; problems: SheetProblem[]; unread: number[] } {
  const lines = text.split('\n');
  const title = (lines.find(l => l.trim()) ?? '').trim();
  let header = '';
  let round = 1;
  let minutes = 0;
  const problems: SheetProblem[] = [];
  const unread: number[] = [];
  for (let i = 0; i < lines.length; i++) {
    const h = lines[i].match(/^(.*?)\s+-\s+(?:Round\s+(\d+)\.\s*)?\((\d+)'\)\s*$/);
    if (h) {
      if (!header) header = h[1].trim();
      if (h[2]) round = +h[2];
      minutes = +h[3];
      continue;
    }
    if (!/^\s*(?:\d+\.\s*)+$/.test(lines[i])) continue;
    const nos = lines[i].match(/\d+/g)!.map(Number);
    let j = i + 1;
    while (j < lines.length && !lines[j].trim()) j++;
    const pairs = [...(lines[j] ?? '').matchAll(STIP_AND_PIECES)];
    nos.forEach((no, k) => {
      const m = pairs[k];
      if (!m) { unread.push(no); return; }
      problems.push({ no, round, minutes, stipulation: normStip(m[1]), pieces: [+m[2], +m[3]] });
    });
  }
  return { title, header, problems, unread };
}

/** "Balcu, Silviu" -> "Silviu Balcu". */
function displayName(s: string): string {
  const m = s.match(/^([^,]+),\s*(.+)$/);
  return m ? `${m[2]} ${m[1]}` : s;
}

interface CacheEntry { stipulation: string; pieces: [number, number]; author: string; source: string }

function cacheEntry(id: number): CacheEntry | null {
  const file = resolve(ROOT, 'scripts/.cache', `${id}.json`);
  if (!existsSync(file)) return null;
  const raw = JSON.parse(readFileSync(file, 'utf8'));
  const e = raw.entry ?? raw;
  const alg = e.algebraic;
  if (!alg || !Array.isArray(alg.white) || !Array.isArray(alg.black) || typeof e.stipulation !== 'string') return null;
  const authors: string[] = Array.isArray(e.authors) ? e.authors : [];
  const src = e.source ?? {};
  return {
    stipulation: normStip(e.stipulation),
    pieces: [alg.white.length, alg.black.length],
    author: authors.map(displayName).join(' & '),
    source: [src.name, src.date?.year].filter(Boolean).join(' '),
  };
}

function servedIds(): Set<number> {
  const ids = new Set<number>();
  const dir = resolve(ROOT, 'public/problem-index');
  for (const f of readdirSync(dir).filter(f => f.endsWith('.json'))) {
    for (const id of JSON.parse(readFileSync(resolve(dir, f), 'utf8')).ids as number[]) ids.add(id);
  }
  return ids;
}

/** The studies' seeded ratings (scripts/.update/seed-study/, the same SQL that
 *  went into D1): a study's rating comes from its main line, which only the
 *  solution gives, so it is read rather than worked out. */
function studySeeds(): Map<number, number> {
  const seeds = new Map<number, number>();
  const dir = resolve(ROOT, 'scripts/.update/seed-study');
  if (!existsSync(dir)) return seeds;
  for (const f of readdirSync(dir).filter(f => f.startsWith('study-dev0'))) {
    for (const m of readFileSync(resolve(dir, f), 'utf8').matchAll(/\((\d+),0,(\d+),/g)) seeds.set(+m[1], +m[2]);
  }
  return seeds;
}

/**
 * About what this site rates a problem, without reading D1: the starting
 * rating every mate genre is seeded with (glicko2.ts difficultyToRating, 600
 * + 300 a move past two + 50 a piece + a 0-50 tie-break, taken as 25). Few
 * problems have been played often enough to move far from it. A study takes
 * its seeded rating; one YACPDB does not hold has none and is left out.
 */
function estimate(p: { stipulation: string; pieces: [number, number]; yacpdbId: number | null }, seeds: Map<number, number>): number | null {
  const m = p.stipulation.match(/^[hs]?#(\d+(?:\.5)?)$/);
  if (m) return Math.min(3200, 600 + (+m[1] - 2) * 300 + 50 * (p.pieces[0] + p.pieces[1]) + 25);
  if ((p.stipulation === '+' || p.stipulation === '=') && p.yacpdbId !== null) return seeds.get(p.yacpdbId) ?? null;
  return null;
}

/** "On this site: problems rated about 1,850" -- the median, to 50, as the
 *  WCSC and ISC pages give it. */
function levelText(ratings: number[]): string | null {
  if (ratings.length === 0) return null;
  const s = [...ratings].sort((a, b) => a - b);
  const mid = s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
  return `On this site: problems rated about ${(Math.round(mid / 50) * 50).toLocaleString('en-US')}`;
}

/** The World Solving Cup season a date falls in (it runs from the autumn). */
function seasonOf(iso: string): string {
  const y = +iso.slice(0, 4);
  return +iso.slice(5, 7) >= 9 ? `${y}-${y + 1}` : `${y - 1}-${y}`;
}

function dateText(iso: string, header: string): string {
  // The header carries the span ("29.03./30.03.2025"); the file name the last day.
  const span = header.match(/(\d{1,2})\.(\d{1,2})\.\/(\d{1,2})\.(\d{1,2})\.(\d{4})/);
  if (span) {
    const [, d1, m1, d2, m2, y] = span;
    return m1 === m2 ? `${+d1}–${+d2} ${MONTHS[+m1 - 1]} ${y}` : `${+d1} ${MONTHS[+m1 - 1]} – ${+d2} ${MONTHS[+m2 - 1]} ${y}`;
  }
  const [y, m, d] = iso.split('-');
  return `${+d} ${MONTHS[+m - 1]} ${y}`;
}

async function main() {
  const dl = process.argv.indexOf('--download');
  if (dl >= 0) await download(process.argv.slice(dl + 1).filter(a => !a.startsWith('--')));

  const served = servedIds();
  const postsFile = resolve(SHEETS, 'posts.json');
  const posts: [string, string][] = existsSync(postsFile) ? JSON.parse(readFileSync(postsFile, 'utf8')) : [];
  const seeds = studySeeds();
  const solutions = readdirSync(SHEETS).filter(f => f.endsWith('-Solutions.pdf')).sort();
  const events: string[] = [];
  const report: string[] = [];
  for (const sol of solutions) {
    const stem = sol.replace(/-Solutions\.pdf$/, '');
    if (!existsSync(resolve(SHEETS, `${stem}-Problems.pdf`))) continue;
    const m = stem.match(/^(\d{4}-\d{2}-\d{2})-([A-Z]{3})-(.+?)-(Champ|Cup|City|Amiryan|ECSC-Open|WCCC-Open)$/);
    if (!m) { report.push(`? ${stem}: name not understood, skipped`); continue; }
    const [, iso, code, placeRaw, what] = m;
    const sheet = readProblems(execFileSync('pdftotext', ['-layout', resolve(SHEETS, `${stem}-Problems.pdf`), '-'], { encoding: 'utf8' }));
    if (sheet.problems.length === 0) { report.push(`? ${stem}: no problems read, skipped`); continue; }
    const solText = execFileSync('pdftotext', [resolve(SHEETS, sol), '-'], { encoding: 'utf8' });
    const ids = [...new Set([...solText.matchAll(/YACPDB#?\s*:?\s*(\d+)/gi)].map(x => +x[1]))];
    const place = placeRaw.replace(/-/g, ' ');
    const kind = what === 'WCCC-Open' ? 'world' : what === 'ECSC-Open' ? 'european' : 'national';
    const country = COUNTRY[code] ?? code;
    const slug = `wsc-${iso.slice(0, 4)}-${code.toLowerCase()}-${placeRaw.toLowerCase()}${what === 'WCCC-Open' || what === 'ECSC-Open' ? '-open' : ''}`;

    // An id goes to the problem with YACPDB's stipulation and piece count; a
    // version printed with other pieces finds no problem and stays out.
    const left: string[] = [];
    const byNo = new Map<number, { id: number; entry: CacheEntry }>();
    for (const id of ids) {
      const entry = cacheEntry(id);
      if (!entry) { left.push(`D${id} not in the local cache (not on this site)`); continue; }
      const fits = sheet.problems.filter(p => !byNo.has(p.no) && p.stipulation === entry.stipulation
        && p.pieces[0] === entry.pieces[0] && p.pieces[1] === entry.pieces[1]);
      // Two problems of one stipulation and piece count: the solution sheet
      // lists the ids in problem order, so the first goes to the lower number.
      if (fits.length > 1) left.push(`D${id} ${entry.stipulation} ${entry.pieces.join('+')}: ${fits.length} problems fit, given to no. ${fits[0].no} by sheet order`);
      if (fits.length >= 1) byNo.set(fits[0].no, { id, entry });
      else left.push(`D${id} ${entry.stipulation} ${entry.pieces.join('+')}: no problem on the sheet fits`);
    }
    if (sheet.unread.length) left.push(`unread on the problem sheet: ${sheet.unread.join(', ')}`);
    const problems = sheet.problems.map(p => {
      const hit = byNo.get(p.no);
      if (!hit) return { ...p, author: '', source: '', yacpdbId: null as number | null, note: undefined as string | undefined };
      const ok = served.has(hit.id);
      if (!ok) left.push(`${p.no} D${hit.id} not served`);
      return { ...p, author: hit.entry.author, source: hit.entry.source, yacpdbId: ok ? hit.id : null,
        note: ok ? undefined : `In YACPDB (D${hit.id}), not on this site yet` };
    });

    const rounds = [...new Set(problems.map(p => p.round))].map(r => {
      const ps = problems.filter(p => p.round === r);
      // Rated from what the sheet prints, so a problem the site does not hold
      // still counts; its id (when YACPDB has one) only finds a study's seed.
      const level = levelText(ps.map(p => estimate({ ...p, yacpdbId: byNo.get(p.no)?.id ?? null }, seeds)).filter((x): x is number => x !== null));
      return `      { round: ${r}, title: 'Round ${r}', minutes: ${ps[0].minutes}${level ? `, level: ${JSON.stringify(level)}` : ''}, problems: [\n${ps.map(p =>
        `        { no: ${p.no}, author: ${JSON.stringify(p.author)}, source: ${JSON.stringify(p.source)}, stipulation: ${JSON.stringify(p.stipulation)}, yacpdbId: ${p.yacpdbId}${p.note ? `, note: ${JSON.stringify(p.note)}` : ''} },`).join('\n')}\n      ] },`;
    });
    const held = problems.filter(p => p.yacpdbId !== null).length;
    const title = sheet.title.replace(/\s+/g, ' ').trim() || `${country} ${iso.slice(0, 4)}`;
    events.push(`  {
    slug: ${JSON.stringify(slug)},
    title: ${JSON.stringify(title)},
    subtitle: ${JSON.stringify(`${place}, ${dateText(iso, sheet.header)}`)},
    date: ${JSON.stringify(iso)},
    kind: ${JSON.stringify(kind)},
    country: ${JSON.stringify(country)},
    intro: [${JSON.stringify(`The set of the ${title}, a World Solving Cup tournament, round by round.`)}],
    link: ${postFor(posts, iso, place)
      ? `{ label: 'The tournament on the WFCC site', href: ${JSON.stringify(postFor(posts, iso, place))} }`
      : `{ label: 'The season on the WFCC solving portal', href: ${JSON.stringify(`${PORTAL}/wsc/${seasonOf(iso)}/info.html`)} }`},
    sections: [{ rounds: [
${rounds.join('\n')}
    ] }],
    homeName: ${JSON.stringify(title)},
    homeDoes: ${JSON.stringify(`${place}, ${dateText(iso, sheet.header)}`)},
  },`);
    report.push(`${stem}: ${problems.length} problems, ${held} open here${left.length ? `\n    ${left.join('\n    ')}` : ''}`);
  }

  writeFileSync(OUT, `// Generated by scripts/build-wsc-events.ts — do not edit by hand.
// World Solving Cup tournaments from the sheets on the WFCC solving portal
// (${PORTAL}/wsc/). A problem opens here only when the sheet gives its
// YACPDB id, the site serves it and the piece count matches.
import type { EventDef } from './events';

export const WSC_EVENTS: EventDef[] = [
${events.join('\n')}
];
`);
  console.log(report.join('\n'));
  console.log(`\n${events.length} events written to ${OUT}`);
}

main();
