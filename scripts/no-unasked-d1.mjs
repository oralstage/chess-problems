#!/usr/bin/env node
/**
 * Every command that reaches a remote D1 database goes to the user first.
 * Run as a PreToolUse hook on Bash.
 *
 * On 2026-10-24 a session wrote 30,741 seed rows into the staging stats
 * database on its own judgement. With the indexes that came to 122,960
 * rows written, past the account's 100,000-a-day allowance, which the live
 * site's solve and rating records share. CLAUDE.md already said to count
 * before running such a command; the session had read it and did not.
 *
 * So this does not leave the choice to the session. It answers "ask": the
 * user sees the command and approves or refuses it, every time. There is no
 * flag the session can add to get past it (the deploy guard's
 * CONFIRM_DEPLOY=1 can be typed by the same session that wants to deploy).
 *
 * What it asks about: `wrangler d1` commands that touch a remote database
 * (execute, export, migrations, time-travel, create, delete) -- reads count
 * against the daily allowance too -- and the repository's scripts that run
 * them inside. Metadata (`d1 info`, `d1 list`, `d1 insights`) and `--local`
 * are let through: they read no rows.
 */
const SCRIPTS = /scripts\/(build-author-index|add-author-aliases|populate-genre-ratings|import-to-d1|rebuild-problems|split-solutions|move-input-regression|read-feedback|seed-new-direct-ratings|reseed-long-run)\b/;

let raw = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', chunk => { raw += chunk; });
process.stdin.on('end', () => {
  let command = '';
  try {
    command = JSON.parse(raw)?.tool_input?.command ?? '';
  } catch {
    process.exit(0);
  }
  if (typeof command !== 'string' || !command) process.exit(0);

  const d1 = /wrangler\s+d1\s+(execute|export|migrations|time-travel|create|delete)\b/.test(command)
    && !/--local\b/.test(command);
  const script = SCRIPTS.test(command);
  if (!d1 && !script) process.exit(0);

  const reason = 'This reaches a remote D1 database. Reads (5M rows/day) and writes '
    + '(100k rows/day, indexes count, about 4x the rows) share one allowance with the live site. '
    + 'Approve only if you asked for it.';
  process.stdout.write(JSON.stringify({
    hookSpecificOutput: {
      hookEventName: 'PreToolUse',
      permissionDecision: 'ask',
      permissionDecisionReason: reason,
    },
  }));
  process.exit(0);
});
