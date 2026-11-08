/**
 * Direct mates (#2, #3) that Popeye finds can be mated in one move from the
 * position the site sets up -- every key it finds is "1.X #" -- and that
 * neither a Shortmate keyword nor shortmate-proven.ts already keeps out.
 * Found and checked the same way as popeye-nokey.ts (2026-11-08): the
 * workstation's Popeye 4.103 run listed 67, filtering left 10, and Popeye
 * 4.65 on the site's own position confirmed 8 (the other two are
 * twins whose a) position has an ordinary key). Results in
 * scripts/.update/popeye-short-verify-2026-11-08.jsonl (not in git).
 *
 * Only rated play and the daily leave these out.
 */
export const POPEYE_SHORT_IDS: number[] = [377454, 507542, 521657, 561717, 561845, 562978, 566671, 607905];
