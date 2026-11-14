/** The 49th World Chess Solving Championship, Magdeburg, 11-12.08.2026.
 *
 * Round structure and problem credits transcribed from the official WFCC
 * problem set (wfcc.ch → WCCC 2026 Magdeburg: 49.WCSC). YACPDB ids were
 * matched by author + source + year + stipulation + piece count (the Loyd,
 * which YACPDB holds twice, was disambiguated by its diagram position).
 * `yacpdbId: null` marks the two problems YACPDB does not hold, both composed
 * for 2026 events (no. 11 Jones, no. 18 Degenkolbe & Zujev). They open on
 * /solve with the sheet's position and solution, checked with Popeye; swap
 * in the YACPDB id once a YACPDB import brings them.
 *
 * Two more had been marked null by a search that missed them. YACPDB files a
 * problem composed for a competition under the event's own name, so Minski's
 * study (no. 8) is there as "World Chess Solving Championship 2026" rather than
 * under the source the sheet prints; and Janevski (no. 17) is entered in
 * Macedonian Cyrillic as "Јаневски, Живко", which no Latin-script lookup finds.
 * Both were then confirmed square by square against the official diagram.
 */
import type { EventDef, EventRound } from './events';

export type WcscRound = EventRound;

export const WCSC_2026_TITLE = '49th WCSC 2026';
export const WCSC_2026_SUBTITLE = 'Magdeburg, 11–12 August 2026';

export const WCSC_2026_ROUNDS: WcscRound[] = [
  {
    round: 1, title: 'Twomovers', minutes: 20,
    // Median of the round's three as this site rates them (D3684 1400, D170595 1400, D40016 1750), to 50.
    level: 'On this site: problems rated about 1,400',
    problems: [
      { no: 1, author: 'Touw Hian Bwee', source: 'Neue Zürcher Zeitung 1979-1980, 1st Pr.', stipulation: '#2', yacpdbId: 3684 },
      { no: 2, author: 'Santi Pirrone', source: 'Thèmes-64, 1960', stipulation: '#2', yacpdbId: 170595 },
      { no: 3, author: 'Waclaw Gebelt', source: 'Hungary-Poland 1935, 1st Pl.', stipulation: '#2', yacpdbId: 40016 },
    ],
  },
  {
    round: 2, title: 'Threemovers', minutes: 60,
    // Median of the round's three as this site rates them (2150, 1850, 1850), to 50.
    level: 'On this site: problems rated about 1,850',
    problems: [
      { no: 4, author: 'László Lindner', source: 'The Western Morning News and Daily Gazette 1934', stipulation: '#3', yacpdbId: 213464 },
      { no: 5, author: 'Touw Hian Bwee', source: 'British Chess Federation Tourney 1974-1975, 1st HM.', stipulation: '#3', yacpdbId: 229209 },
      { no: 6, author: 'Tony Lewis', source: 'The Problemist 1997, 3rd Pr.', stipulation: '#3', yacpdbId: 226987 },
    ],
  },
  {
    round: 3, title: 'Endgame studies', minutes: 100,
    // Median of the round's three as this site rates them (studyRating(): 1840, 1820, 1600), to 50.
    level: 'On this site: problems rated about 1,800',
    problems: [
      { no: 7, author: 'Vladislav V. Tarasyuk', source: 'Peremoga-45 JT Sportiva Gazeta 1991, 2nd Pr.', stipulation: '+', yacpdbId: 682853 },
      { no: 8, author: 'Martin Minski', source: 'Original for Polish Chess Federation 2026', stipulation: '+', yacpdbId: 683286 },
      { no: 9, author: 'Nikolai G. Ryabinin & Valery Kirillov', source: 'Europa Rochade 1992-1993, Pr.', stipulation: '=', yacpdbId: 682854 },
    ],
  },
  {
    round: 4, title: 'Helpmates', minutes: 50,
    // Median of the round's three as this site rates them (1744, Jones 1894 (same formula), 1996), to 50.
    level: 'On this site: problems rated about 1,900',
    problems: [
      { no: 10, author: 'László Talabér', source: 'Tipográfia Testedző Egyesület, 3rd Pr.', stipulation: 'h#2', yacpdbId: 44829 },
      { no: 11, author: 'Christopher Jones', source: 'Original for WCSC 2026', stipulation: 'h#3', yacpdbId: null,
        // Not in YACPDB: the sheet's position and twin, with the solutions the
        // WFCC solution sheet gives (Popeye agrees, both twins).
        solve: {
          fen: '1n4b1/2pp1q2/pbnppp2/2k5/1pPRP3/3p4/8/6KB b - - 0 1',
          stip: 'h#3',
          sol: "a) diagram\n1.f6-f5 e4*f5 2.d6-d5 f5*e6 3.d5*c4 Rd4-d5 #\nb) bSc6-->b5\n1.Kc5-c6 c4-c5 2.d6*c5 Rd4*d7 3.Sb8*d7 e4-e5 #",
          author: 'Christopher Jones', source: 'Original for WCSC 2026', year: 2026,
        } },
      { no: 12, author: 'Yuri G. Fokin', source: 'Die Schwalbe 1983', stipulation: 'h#4', yacpdbId: 682852 },
    ],
  },
  {
    round: 5, title: 'Moremovers', minutes: 80,
    // Median of the round's three as this site rates them (2200, 2450, 2250), to 50.
    // The #5 and the #7 stood at 2700 and 3000 until the long problems were
    // re-seeded on 2026-11-14 (50 a move past #4; glicko2.ts seedMoveTerm).
    level: 'On this site: problems rated about 2,250',
    problems: [
      { no: 13, author: 'Samuel Loyd', source: 'The Mirror of American Sports 1885 (v)', stipulation: '#4', yacpdbId: 191957 },
      { no: 14, author: 'Mikhailo N. Marandyuk', source: 'The Macedonian Problemist 2009, Pr.', stipulation: '#5', yacpdbId: 682851 },
      { no: 15, author: 'Manfred Zucker', source: 'Schach 1984, 1st Pr.', stipulation: '#7', yacpdbId: 101802 },
    ],
  },
  {
    round: 6, title: 'Selfmates', minutes: 50,
    // Median of the round's three as this site rates them (1808, 2020, Degenkolbe & Zujev 2068 (same formula)), to 50.
    level: 'On this site: problems rated about 2,000',
    problems: [
      { no: 16, author: 'Constantin G. Pochtaryov & Yuri G. Fokin', source: 'Revista Română de Şah 1983, 1st HM.', stipulation: 's#2', yacpdbId: 88417 },
      { no: 17, author: 'Zivko Janevski', source: 'Schach 1992, 1st-2nd HM.', stipulation: 's#3', yacpdbId: 379084 },
      { no: 18, author: 'Mirko Degenkolbe & Nikolaj Zujev', source: 'Original for Schach 2026', stipulation: 's#5', yacpdbId: null,
        // Not in YACPDB: the sheet's position, with the sheet's three lines
        // (Popeye agrees; it prints only the two the threat does not cover).
        solve: {
          fen: '1b6/8/4Q3/6PP/5k1K/4RP1B/8/6B1 w - - 0 1',
          stip: 's#5',
          sol: "1.Re3-e1 ! threat:\n        2.Qe6-c4 +\n            2...Kf4*f3\n                3.Qc4-e2 +\n                    3...Kf3-f4\n                        4.Qe2-h2 +\n                            4...Kf4-f3\n                                5.Qh2-g3 +\n                                    5...Bb8*g3 #\n    1...Bb8-e5\n        2.Qe6-c4 +\n            2...Be5-d4\n                3.g5-g6\n                    3...Kf4*f3\n                        4.Qc4-c6 +\n                            4...Kf3-f4\n                                5.Qc6-f6 +\n                                    5...Bd4*f6 #\n    1...Bb8-a7\n        2.Qe6-e5 +\n            2...Kf4*f3\n                3.Bg1-b6 zugzwang.\n                    3...Ba7*b6\n                        4.Qe5-e2 +\n                            4...Kf3-f4\n                                5.Qe2-f2 +\n                                    5...Bb6*f2 #\n                    3...Ba7-b8\n                        4.Qe5-g3 +\n                            4...Bb8*g3 #",
          author: 'Mirko Degenkolbe; Nikolaj Zujev', source: 'Original for Schach 2026', year: 2026,
        } },
    ],
  },
];

export const WCSC_2026_EVENT: EventDef = {
  slug: 'wcsc2026',
  title: WCSC_2026_TITLE,
  subtitle: WCSC_2026_SUBTITLE,
  date: '2026-08-11',
  kind: 'world',
  intro: [
    'The exact problems from the 2026 World Chess Solving Championship, round by round. At the event each round is solved against the clock — try giving yourself the same time.',
    "Problem set: WFCC, wfcc.ch. Two of the 18, composed for 2026 events and not in YACPDB, open on a page of their own.",
  ],
  sections: [{ rounds: WCSC_2026_ROUNDS }],
  homeName: 'WCSC 2026',
  homeDoes: 'World championship set',
};
