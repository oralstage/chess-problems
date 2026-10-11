#!/usr/bin/env node
/**
 * Reads the reports sent from the "Something looks wrong" button.
 *
 *   npm run feedback              the ones not yet dealt with, latest 20, production
 *   npm run feedback -- --all     handled ones too
 *   npm run feedback -- --dev     from staging instead
 *   npm run feedback -- --limit 100
 *   npm run feedback -- --id 150514      only that problem
 *   npm run feedback -- --done 8,9       mark reports #8 and #9 as dealt with
 *
 * Nothing notifies me when one arrives — this is the way to read them.
 * --done saves the rows to scripts/.update/ before it changes them.
 */
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const argv = process.argv.slice(2);
const flag = (name, fallback) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : fallback;
};
const dev = argv.includes('--dev');
const db = dev ? 'chess-problems-db-staging' : 'chess-problems-stats';
const limit = Number(flag('limit', 20));
const onlyId = flag('id', null);
const showAll = argv.includes('--all');
const done = flag('done', null);

function query(sql) {
  let raw;
  try {
    raw = execFileSync('npx', ['wrangler', 'd1', 'execute', db, '--remote', '--json', '--command', sql], {
      encoding: 'utf8',
      maxBuffer: 32 * 1024 * 1024,
    });
  } catch (err) {
    console.error(err.stdout || err.message);
    process.exit(1);
  }
  // wrangler prints a banner before the JSON.
  return JSON.parse(raw.slice(raw.indexOf('[')))[0]?.results ?? [];
}

if (done) {
  const ids = done.split(',').map(Number).filter(n => Number.isInteger(n) && n > 0);
  if (ids.length === 0) { console.error('--done takes report numbers: --done 8,9'); process.exit(1); }
  const scope = `dev = ${dev ? 1 : 0} AND id IN (${ids.join(',')})`;
  const before = query(`SELECT * FROM problem_feedback WHERE ${scope}`);
  const missing = ids.filter(id => !before.some(r => r.id === id));
  if (missing.length) { console.error(`No such report in ${db}: ${missing.map(i => '#' + i).join(' ')}`); process.exit(1); }
  const file = `scripts/.update/feedback-before-done-${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
  writeFileSync(file, JSON.stringify(before, null, 2));
  query(`UPDATE problem_feedback SET handled = 1 WHERE ${scope}`);
  console.log(`Marked ${ids.map(i => '#' + i).join(' ')} as handled in ${db} (rows saved to ${file}).`);
  process.exit(0);
}

const where = [`dev = ${dev ? 1 : 0}`];
if (onlyId) where.push(`problem_id = ${Number(onlyId)}`);
// Looking up one problem shows its whole history; otherwise only what is left to do.
if (!showAll && !onlyId) where.push('handled = 0');

const sql = `SELECT id, problem_id, categories, comment, context, country, created_at, handled
  FROM problem_feedback WHERE ${where.join(' AND ')}
  ORDER BY id DESC LIMIT ${limit}`;

const rows = query(sql);

if (rows.length === 0) {
  console.log(showAll || onlyId ? `No reports in ${db}.` : `Nothing left to deal with in ${db} (--all shows the handled ones).`);
  process.exit(0);
}

console.log(`${rows.length} ${showAll || onlyId ? '' : 'unhandled '}report${rows.length === 1 ? '' : 's'} in ${db}, newest first:\n`);

for (const r of rows) {
  let ctx = {};
  try { ctx = JSON.parse(r.context || '{}'); } catch { /* stored as-is */ }

  const head = [
    `#${r.id}`,
    r.problem_id ? `D${r.problem_id}` : '(no problem)',
    ctx.stipulation || '',
    r.created_at,
    r.country || '',
    r.handled ? '· handled' : '',
  ].filter(Boolean).join('  ');
  console.log(head);

  let picked = [];
  try { picked = JSON.parse(r.categories || '[]'); } catch { /* stored as-is */ }
  if (picked.length) console.log(`   ${picked.join(' · ')}`);

  if (r.comment) console.log(`   "${r.comment}"`);

  const line2 = [
    ctx.genre,
    ctx.twin ? `twin ${ctx.twin}` : null,
    ctx.outcome,
    ctx.wrongMoves ? `${ctx.wrongMoves} wrong` : null,
    ctx.hintUsed ? 'hint' : null,
    ctx.mode && ctx.mode !== 'browsing' ? ctx.mode : null,
  ].filter(Boolean).join(' · ');
  if (line2) console.log(`   ${line2}`);

  if (ctx.position) console.log(`   ${ctx.position}`);
  if (ctx.movesPlayed) console.log(`   played: ${ctx.movesPlayed}`);
  if (ctx.page) console.log(`   ${ctx.page}`);
  if (ctx.build) console.log(`   build ${ctx.build}`);
  console.log();
}
