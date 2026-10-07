/**
 * The old address's API goes to the new one.
 *
 * chess-problems.pages.dev used to answer /api/* itself, so anyone could reach
 * the D1 databases there and skip whatever stands in front of
 * arcade.chessproblem.org (the WAF rate limit lives on the chessproblem.org
 * zone; pages.dev has no zone to put one on). The read allowance is shared by
 * the whole account, and on 2026-09-29 a burst of filtered list queries spent
 * it in seconds. Sending the old host on before any handler runs leaves one way
 * in.
 *
 * 308, not 301: it keeps the method and body, so a POST that follows the
 * redirect arrives as a POST. no-store so nothing caches the redirect and it
 * can be taken back.
 *
 * Exact host match. The per-deployment <hash>.chess-problems.pages.dev
 * addresses are behind Cloudflare Access, and staging is a different project.
 *
 * Our own scripts (smoke, the raspi monitor and feedback check, daily-post)
 * were moved to arcade on 2026-10-07 before this went in; build-problem-index
 * takes its origin on the command line.
 */
const OLD_HOST = 'chess-problems.pages.dev';
const NEW_ORIGIN = 'https://arcade.chessproblem.org';

export const onRequest: PagesFunction<Env> = async (context) => {
  const url = new URL(context.request.url);
  if (url.hostname !== OLD_HOST) return context.next();
  return new Response(null, {
    status: 308,
    headers: {
      location: NEW_ORIGIN + url.pathname + url.search,
      'cache-control': 'no-store',
    },
  });
};
