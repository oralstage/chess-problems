import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const generatorPath = resolve(projectRoot, 'scripts/generate-daily-post.mjs');
const outputRoot = resolve(process.env.DAILY_POST_OUTPUT_DIR || resolve(projectRoot, 'daily-posts'));
// --fill keeps the days ahead of today ready, today included. Seven ahead is
// the whole next week when run on a Sunday, but /api/daily only answers up to
// today+7 measured in UTC: the seventh day is inside that window only once
// the UTC date has caught up with the local one (09:00 in Japan). Before
// that, stop at six — the next run picks the seventh up.
function fillDaysAhead(now = new Date()) {
  const utcDate = now.toISOString().slice(0, 10);
  return utcDate === localDateKey(now) ? 7 : 6;
}
const OUTPUT_FILES = ['board.png', 'post.txt', 'link.txt', 'problem.json'];

function localDateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function parseMonday(value) {
  const date = value ? new Date(`${value}T00:00:00`) : new Date();
  if (Number.isNaN(date.getTime())) throw new Error('Week must be a real date in YYYY-MM-DD format.');
  date.setHours(0, 0, 0, 0);
  const offset = (date.getDay() + 6) % 7;
  date.setDate(date.getDate() - offset);
  return date;
}

/** The folder generate-daily-post.mjs writes a date into (same layout). */
function outputDirFor(dateKey) {
  const day = new Date(`${dateKey}T00:00:00`);
  const monday = new Date(day);
  monday.setDate(day.getDate() - ((day.getDay() + 6) % 7));
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  const monthDay = (d) => `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  return resolve(outputRoot, String(monday.getFullYear()), `${monthDay(monday)}_${monthDay(sunday)}`, dateKey);
}

function isGenerated(dateKey) {
  const dir = outputDirFor(dateKey);
  return OUTPUT_FILES.every(name => existsSync(resolve(dir, name)));
}

/** Today through today + FILL_DAYS_AHEAD, skipping days already on disk. */
function missingDaysAhead() {
  const ahead = fillDaysAhead();
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const dates = [];
  for (let offset = 0; offset <= ahead; offset++) {
    const date = new Date(today);
    date.setDate(date.getDate() + offset);
    const key = localDateKey(date);
    if (!isGenerated(key)) dates.push(key);
  }
  return dates;
}

function nextMonday() {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  const daysUntilNextMonday = 8 - (date.getDay() || 7);
  date.setDate(date.getDate() + daysUntilNextMonday);
  return date;
}

async function main() {
  const argument = process.argv[2];
  // --fill is what the LaunchAgent runs, Sunday evening and at login:
  // whatever the next days are missing gets made, whatever exists is left
  // alone. A Sunday the Mac spent switched off then costs nothing — the
  // first login after it catches up. (launchd only replays a slot missed in
  // sleep, not one missed powered off or logged out.) --next and an explicit
  // Monday still rebuild a whole week, existing files included.
  let dates;
  if (argument === '--fill') {
    dates = missingDaysAhead();
    if (dates.length === 0) {
      console.log(`Daily posts up to date through ${localDateKey(new Date(Date.now() + fillDaysAhead() * 86_400_000))}; nothing to generate.`);
      return;
    }
  } else {
    const monday = argument === '--next' ? nextMonday() : parseMonday(argument);
    dates = Array.from({ length: 7 }, (_, offset) => {
      const date = new Date(monday);
      date.setDate(date.getDate() + offset);
      return localDateKey(date);
    });
  }
  // One bad day (the generator refuses a "To delete" pick, or the API fails)
  // must not cost the other six, so each day is run and reported on its own.
  const failed = [];
  for (const date of dates) {
    try {
      const { stdout, stderr } = await execFileAsync(process.execPath, [generatorPath, date], { cwd: projectRoot });
      process.stdout.write(stdout);
      process.stderr.write(stderr);
    } catch (error) {
      process.stdout.write(error.stdout ?? '');
      process.stderr.write(error.stderr ?? `${error.message}\n`);
      failed.push(date);
    }
  }
  if (failed.length > 0) {
    throw new Error(`Daily posts not generated for: ${failed.join(', ')}`);
  }
  console.log(argument === '--fill'
    ? `Daily posts filled in: ${dates.join(', ')}`
    : `Weekly Daily posts generated: ${dates[0]} through ${dates.at(-1)}`);
}

main().catch(error => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
