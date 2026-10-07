import { isMissingTable, unavailable } from './list-guard';

/**
 * GET /api/site-stats
 *
 * Returns aggregate site statistics for the home page.
 * Counts based on actual problem interactions (moves, hints, give-ups, solves).
 * Data available since 2026-03-19.
 *
 * Response: {
 *   uniqueSolvers: number,     // unique session_ids that interacted with at least 1 problem
 *   uniqueProblems: number,    // unique problem_ids with at least 1 interaction
 *   timesSolved: number,       // unique (problem_id, session_id) pairs with interactions
 * }
 *
 * The three counts walk every interaction event since March, three times
 * over, and used to run on every request: the only cache was the browser's
 * max-age, which a script never honours, so each call could read hundreds of
 * thousands of rows and a short burst could spend the day's D1 allowance.
 * Now the counts are kept in stats_cache and recounted at most once an hour,
 * by a single request: the one that wins the claim on the row (the updated_at
 * compare-and-set below). The rest are served the previous numbers meanwhile,
 * so a burst at the moment the hour runs out still costs one recount. The
 * edge holds the answer for five minutes on top of that.
 *
 * As with /api/stats, a stats DB that cannot be read is a 503, never a
 * recount: over the daily limit, a fall-through would recount on every call.
 */
const INTERACTION_EVENTS = "('move_correct', 'move_wrong', 'problem_gave_up', 'hint_used', 'problem_solved')";

const CACHE_KEY = 'v1:site-stats';
const RECOUNT_AFTER_MS = 60 * 60 * 1000;
const FIRST_COUNT_GRACE_MS = 60 * 1000;
const EDGE_MAX_AGE = 300;

export const onRequestGet: PagesFunction<Env> = async (context) => {
  // ── 1. Worker Cache API (edge memory) ──
  const cache = caches.default;
  const edgeKey = new Request('https://chess-problems-cache/site-stats/v1');
  const cached = await cache.match(edgeKey);
  if (cached) return cached;

  // ── 2. stats_cache, recounted when an hour old ──
  const db = context.env.STATS_DB;
  let payload: string | null = null;
  try {
    const row = await db.prepare(
      'SELECT payload, updated_at FROM stats_cache WHERE key = ?'
    ).bind(CACHE_KEY).first<{ payload: string; updated_at: string }>();
    const now = new Date().toISOString();
    // An empty row is a first count in progress; if it has not landed in a
    // minute, the request that died holding it is not coming back.
    const staleAfter = row?.payload ? RECOUNT_AFTER_MS : FIRST_COUNT_GRACE_MS;

    if (row && Date.now() - Date.parse(row.updated_at) < staleAfter) {
      payload = row.payload || null;
    } else if (row) {
      // Stale. Whoever moves updated_at on from the value just read
      // recounts; everyone else keeps the old numbers.
      const claim = await db.prepare(
        'UPDATE stats_cache SET updated_at = ? WHERE key = ? AND updated_at = ?'
      ).bind(now, CACHE_KEY, row.updated_at).run();
      if (claim.meta.changes === 1) payload = await recount(context.env, row.payload || null);
      else payload = row.payload || null;
    } else {
      // First ever: the row goes in empty as the claim.
      const claim = await db.prepare(
        "INSERT OR IGNORE INTO stats_cache (key, payload, updated_at) VALUES (?, '', ?)"
      ).bind(CACHE_KEY, now).run();
      if (claim.meta.changes === 1) payload = await recount(context.env, null);
    }
  } catch (e) {
    if (!isMissingTable(e)) return unavailable();
    payload = JSON.stringify(await countAll(context.env.STATS_DB));
  }
  // Another request holds the very first count.
  if (!payload) return unavailable();

  const response = new Response(payload, {
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': `public, max-age=${EDGE_MAX_AGE}`,
    },
  });
  context.waitUntil(cache.put(edgeKey, response.clone()));
  return response;
};

/** Count, store, and return the payload. If the count fails, keep serving the
 *  previous numbers; the claim already moved updated_at, so the next try is an
 *  hour away rather than on the next request. */
async function recount(env: Env, previous: string | null): Promise<string | null> {
  let counts;
  try {
    counts = await countAll(env.STATS_DB);
  } catch {
    return previous;
  }
  const payload = JSON.stringify(counts);
  await env.STATS_DB.prepare(
    'UPDATE stats_cache SET payload = ?, updated_at = ? WHERE key = ?'
  ).bind(payload, new Date().toISOString(), CACHE_KEY).run().catch(() => {});
  return payload;
}

async function countAll(db: D1Database) {
  // Unique solvers: distinct sessions that interacted with at least one problem
  const solverStats = await db.prepare(
    `SELECT COUNT(DISTINCT session_id) as unique_solvers
     FROM analytics_events
     WHERE event_name IN ${INTERACTION_EVENTS} AND dev = 0`
  ).first<{ unique_solvers: number }>();

  // Times solved: unique (problem_id, session_id) pairs
  const timesSolved = await db.prepare(
    `SELECT COUNT(*) as total FROM (
       SELECT DISTINCT problem_id, session_id
       FROM analytics_events
       WHERE event_name IN ${INTERACTION_EVENTS} AND dev = 0 AND problem_id IS NOT NULL
     )`
  ).first<{ total: number }>();

  // Unique problems with at least 1 interaction
  const uniqueProblems = await db.prepare(
    `SELECT COUNT(DISTINCT problem_id) as total
     FROM analytics_events
     WHERE event_name IN ${INTERACTION_EVENTS} AND dev = 0 AND problem_id IS NOT NULL`
  ).first<{ total: number }>();

  return {
    uniqueSolvers: solverStats?.unique_solvers || 0,
    uniqueProblems: uniqueProblems?.total || 0,
    timesSolved: timesSolved?.total || 0,
  };
}
