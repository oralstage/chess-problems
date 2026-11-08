import { FLAG_EXCLUSIONS, hasFlagKeyword } from './yacpdb-flags';
import { UNPLAYABLE_IDS } from './unplayable-filter';
import { UNPLAYABLE_HELP_IDS } from './unplayable-help';
import { UNPLAYABLE_KEY_IDS } from './unplayable-keys';
import { UNSOLVABLE_NOTED_IDS } from './unsolvable-noted';
import { SHORTMATE_PROVEN_IDS } from './shortmate-proven';
import { ILLEGAL_DIAGRAM_IDS } from './illegal-diagrams';
import { CHECKED_UNSOUND_IDS } from './checked-unsound';
import { NO_SOLUTION_IDS, LONGER_SOLUTION_IDS, UNFLAGGED_FAIRY_IDS, SELFMATE_AS_DIRECT_IDS } from './popeye-checked';

/**
 * Problems that are never handed to a player who did not ask for them: rated
 * games and the daily (and the embed's daily, which is the same pick). Both
 * read this one list, so a problem kept out of one is kept out of the other.
 * Browsing, search and a link to a problem's own page still open them, with
 * the page's banners explaining what they are. Filtered at pick time rather
 * than pruned from problem_ratings, so re-seeding cannot bring them back.
 *
 * Keywords, matched as substrings of the keywords JSON:
 *  - Shortmate: mates in fewer moves than the stipulation says.
 *  - Joke problem: asks for a move no board can hold — a promotion to a king,
 *    a rotation, a piece lifted off first.
 *  - Retractor: the first move is one taken back, not one played ("White
 *    retracts one move, then #1"), and a board that only goes forward cannot
 *    enter it. D507273 reached a rated player at 633 and cost 91 points.
 *  - Unsound / No solution: YACPDB's own verdict that the problem has no valid
 *    solution as recorded (2026-09-02: 1,721 direct mates and 177 selfmates
 *    carried Unsound, 372 No solution). D247455 was set as the daily for
 *    2026-10-13 with nothing to solve.
 *  - Plagiat: a copy of an earlier work, often only rotated or reflected, so
 *    the same problem would come round twice; the original carries its own id.
 *    Copies altered on the way can break (D206094, a #2 copy that mates in
 *    one). 2026-10-07: 163 entries, 157 of them in rated genres.
 *
 * Plus YACPDB's marks for an entry it is removing or whose diagram it doubts
 * (yacpdb-flags.ts), and the generated id lists of problems whose recorded
 * solution cannot be entered on the board and that no keyword catches
 * (unplayable-filter.ts: mate-in-1; unplayable-keys.ts: direct and self;
 * unplayable-help.ts: help), and of those whose recorded key the source
 * itself notes does not work, "aber unlösbar" -- 61 direct mates with no
 * Unsound keyword, D54224 among them (unsolvable-noted.ts), and of those
 * proven from their own recorded solution to be solvable in fewer moves than
 * stated -- shortmates YACPDB has not tagged (shortmate-proven.ts) -- and
 * of the diagrams with the side not to move already in check, which no game
 * reaches and where chess.js calls any move mate (illegal-diagrams.ts), and
 * of those a bug report showed unsound and Popeye confirmed, where YACPDB has
 * no Unsound tag (checked-unsound.ts), and of the direct mates a Popeye check
 * found broken as served -- no solution, a solution longer than stated, fairy
 * rules, a selfmate entered as #2 (popeye-checked.ts).
 */
const POPEYE_CHECKED_IDS = [...NO_SOLUTION_IDS, ...LONGER_SOLUTION_IDS, ...UNFLAGGED_FAIRY_IDS, ...SELFMATE_AS_DIRECT_IDS];

export const UNFIT_KEYWORDS = ['Shortmate', 'Joke problem', 'Retractor', 'Unsound', 'No solution', 'Plagiat'];

/** The same list as SQL conditions on `problems` (rated games filter in SQL).
 *  Numeric literals rather than bindings: D1 allows 100 bindings per statement. */
export const UNFIT_EXCLUSIONS: string[] = [
  ...UNFIT_KEYWORDS.map(k => `keywords NOT LIKE '%${k}%'`),
  ...FLAG_EXCLUSIONS,
  `id NOT IN (${UNPLAYABLE_IDS.join(',')})`,
  `id NOT IN (${UNPLAYABLE_KEY_IDS.join(',')})`,
  `id NOT IN (${UNPLAYABLE_HELP_IDS.join(',')})`,
  `id NOT IN (${UNSOLVABLE_NOTED_IDS.join(',')})`,
  `id NOT IN (${SHORTMATE_PROVEN_IDS.join(',')})`,
  `id NOT IN (${ILLEGAL_DIAGRAM_IDS.join(',')})`,
  `id NOT IN (${CHECKED_UNSOUND_IDS.join(',')})`,
  `id NOT IN (${POPEYE_CHECKED_IDS.join(',')})`,
];

const UNFIT_IDS = new Set<number>([
  ...UNPLAYABLE_IDS, ...UNPLAYABLE_KEY_IDS, ...UNPLAYABLE_HELP_IDS, ...UNSOLVABLE_NOTED_IDS, ...SHORTMATE_PROVEN_IDS,
  ...ILLEGAL_DIAGRAM_IDS, ...CHECKED_UNSOUND_IDS, ...POPEYE_CHECKED_IDS,
]);

/** The same list checked on a row already read (the daily steps over these
 *  rather than narrowing its pool — see daily/index.ts). */
export function isUnfitProblem(id: number, keywordsJson: unknown): boolean {
  if (UNFIT_IDS.has(id)) return true;
  const s = String(keywordsJson ?? '');
  return UNFIT_KEYWORDS.some(k => s.includes(k)) || hasFlagKeyword(s);
}
