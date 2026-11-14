/** The 22nd International Solving Contest, 25 January 2026.
 *
 * Three categories, each a contest of its own: Category 1 for everyone
 * (two rounds of six: #2, #3, #n, study, h#, s#), Category 2 for solvers
 * rated under 2000 or unrated (two rounds of six, more direct mates), and
 * Category 3 for solvers aged 13 or under (one round of six: four #2, a #3
 * and a study). Two hours a round in every category.
 *
 * Credits transcribed from the official solution sheets (wfcc.ch →
 * Competitions → ISC → 22nd ISC 2026). YACPDB ids matched against the
 * local copy of the database by author, stipulation and source, then the
 * piece counts checked against the problem sheets. `(version)` and
 * `(version for solving)` on the sheet mean the diagram printed at the
 * contest differs from the composer's original: YACPDB files those versions
 * as joint works with the contest's controller, Arvydas Mockus (D670322-7),
 * or under the original's source (D667699, D667700), and those are what open
 * here. Three are solved from the sheet's own position on /solve instead:
 * Wielgos (Cat 1 no. 1, printed mirrored — YACPDB's solution mirrored),
 * Wainwright (no. 8, printed without YACPDB's h7 pawn — Popeye's solution)
 * and Kozinka (no. 11, not in YACPDB at all; the nearest diagram there is
 * nine moves away — Popeye's two solutions).
 *
 * None of the 30 is filed in YACPDB under the ISC's name: they are reprints,
 * filed under their first sources. Only problems composed for an ISC are
 * (e.g. D413464, D578454, D640269).
 */
import type { EventDef, EventSection } from './events';

export const ISC_2026_TITLE = '22nd ISC 2026';
export const ISC_2026_SUBTITLE = 'International Solving Contest, 25 January 2026';

const CATEGORY_1: EventSection = {
  title: 'Category 1',
  intro: 'For experienced solvers — open to anyone.',
  // How the site rates the set: the mates, helpmates and selfmates at their
  // ratings of 2026-11-14 (no. 1, no. 8 and the Kozinka worked out by the same
  // formula), the studies by studyRating(). The median, rounded to 50 (middle
  // half 1,700-2,300; all twelve 1,548-2,669). It was 2,050 until the long
  // problems were re-seeded that day: the #5 went from 2,800 to 2,550 and the
  // Kozinka h#5 from 2,225 to 1,975, across the middle.
  level: 'On this site: problems rated about 2,000',
  rounds: [
    {
      round: 1, title: 'Round 1', minutes: 120,
      problems: [
        { no: 1, author: 'Oskar Wielgos', source: 'Deutsche Schachblätter 1985 (mirrored)', stipulation: '#2', yacpdbId: null,
          // Printed mirrored (YACPDB D28302 is the original's way round): the
          // sheet's position, with YACPDB's solution mirrored to match.
          solve: {
            fen: '8/p4p2/b1R1pK2/Qp1N1nR1/r2kr3/4N3/2P2B2/q1b3nB w - - 0 1',
            stip: '#2',
            sol: "1.Sd5-e7 ? threat:\n       2.Se3*f5 #\n but\n   1...Sf5*e7 !\n1.Sd5-c7 ? threat:\n       2.Se3*f5 #\n but\n   1...Sf5*e3 !\n1.Sd5-c3 ? {(Sb4?)} threat:\n       2.Se3*f5 #\n but\n   1...Bc1*e3 !\n1.Sd5-f4 ? threat:\n       2.Se3*f5 #\n but\n   1...Re4*e3 !\n1.Sd5-b6 ! threat:\n       2.Se3*f5 #\n   1...Sf5*e3\n       2.Rc6-d6 #\n   1...Bc1*e3\n       2.Qa5-d2 #\n   1...Re4*e3\n       2.Rg5-g4 #\n   1...a7*b6\n       2.Qa5*b6 #",
            author: 'Oskar Wielgos', source: 'Deutsche Schachblätter (mirrored)', year: 1985,
          } },
        { no: 2, author: 'Johan Scheel', source: 'De Maasbode 1918, 6th HM', stipulation: '#3', yacpdbId: 98620 },
        { no: 3, author: 'Olivier Schmitt', source: 'Probleemblad 1994', stipulation: '#4', yacpdbId: 98737 },
        { no: 4, author: 'Günter Amann', source: 'Schach 2013, 1st HM', stipulation: '=', yacpdbId: 390346 },
        { no: 5, author: 'Kıvanç Çefle', source: 'Pat a Mat 2018 (version)', stipulation: 'h#3', yacpdbId: 667699 },
        { no: 6, author: 'Camillo Gamnitzer', source: 'StrateGems 2012, 1st Comm.', stipulation: 's#5', yacpdbId: 490637 },
      ],
    },
    {
      round: 2, title: 'Round 2', minutes: 120,
      problems: [
        { no: 7, author: 'Alessandro Fasano', source: "L'Italia Scacchistica 2000 (mirrored, version)", stipulation: '#2', yacpdbId: 670322 },
        { no: 8, author: 'Joseph C. J. Wainwright', source: 'The New Zealand Mail 1882', stipulation: '#3', yacpdbId: null,
          // Printed without the black pawn on h7 that YACPDB's D622924 has —
          // another position. The sheet's, with the solution Popeye gives.
          solve: {
            fen: 'Q2K2R1/2PPPp2/1p2rk1p/1N5P/1P2p3/3RN2b/B3P1P1/8 w - - 0 1',
            stip: '#3',
            sol: "   1.Ba2-b1 ! zugzwang.\n      1...Bh3*g2\n          2.Qa8-a1 +\n              2...Re6-e5\n                  3.Rd3-d6 #\n      1...Bh3-f5\n          2.Se3-d5 +\n              2...Kf6-e5\n                  3.Qa8-a1 #\n      1...Bh3-g4\n          2.Se3*g4 +\n              2...Kf6-f5\n                  3.Rd3-f3 #\n      1...e4*d3\n          2.Qa8-f3 +\n              2...Bh3-f5\n                  3.Qf3*f5 #\n                  3.Se3-g4 #\n              2...Kf6-e5\n                  3.Se3-c4 #\n      1...Re6-e5\n          2.Rd3-d6 +\n              2...Bh3-e6\n                  3.e7-e8=S #\n              2...Re5-e6\n                  3.Qa8-a1 #\n      1...Re6-c6\n          2.Qa8*c6 +\n              2...Bh3-e6\n                  3.Qc6-c3 #\n              2...Kf6-e5\n                  3.Qc6-d6 #\n      1...Re6-d6\n          2.Rd3*d6 +\n              2...Bh3-e6\n                  3.Qa8-a1 #\n              2...Kf6-e5\n                  3.Qa8*e4 #\n      1...Re6*e7\n          2.Rd3-d6 +\n              2...Bh3-e6\n                  3.Qa8-a1 #\n              2...Kf6-e5\n                  3.Qa8*e4 #\n              2...Re7-e6\n                  3.Qa8-a1 #\n      1...Kf6-e5\n          2.Qa8-a1 +\n              2...Ke5-f4\n                  3.g2-g3 #",
            author: 'Joseph C. J. Wainwright', source: 'The New Zealand Mail', year: 1882,
          } },
        { no: 9, author: 'Hans Peter Rehm', source: '6th WCCT 1996-2000, 9th place', stipulation: '#5', yacpdbId: 66593 },
        { no: 10, author: 'Emilian Dobrescu', source: 'Gambit (Romania) 1996', stipulation: '+', yacpdbId: 276892 },
        { no: 11, author: 'Ján Kozinka', source: 'Pravda (Bratislava) 2004-2005, 1st-2nd Prize', stipulation: 'h#5', yacpdbId: null,
          // Not in YACPDB (nor any near diagram): the sheet's position, with the
          // two solutions checked by Popeye, opens on the site's /solve page.
          solve: {
            fen: '8/2q1p3/n1pb4/2p5/knPp2N1/7p/5p2/7K b - - 0 1',
            stip: 'h#5',
            sol: '1.Bd6-h2 Sg4-f6 2.Qc7-g3 Sf6-d7 3.Qg3-a3 Sd7-b8 4.Bh2-c7 Sb8*a6 5.Bc7-a5 Sa6*c5 #\n1.Qc7-d7 Sg4-e5 2.Bd6-c7 Se5*c6 3.Bc7-b6 Sc6-d8 4.Ka4-a5 Kh1-h2 5.Qd7-a4 Sd8-b7 #',
            author: 'Ján Kozinka', source: 'Pravda (Bratislava), 1st-2nd Prize', year: 2005,
          } },
        { no: 12, author: 'Neculai Chivu', source: 'Kronika 2006 (version for solving)', stipulation: 's#3', yacpdbId: 667700 },
      ],
    },
  ],
};

const CATEGORY_2: EventSection = {
  title: 'Category 2',
  intro: 'For newer solvers: unrated, or rated under 2000.',
  // Counted as for Category 1 (middle half 1,450-1,800; all 1,430-2,300 -- the
  // #6 was 2,800 before the long problems were re-seeded).
  level: 'On this site: problems rated about 1,550',
  rounds: [
    {
      round: 1, title: 'Round 1', minutes: 120,
      problems: [
        { no: 1, author: 'Arthur M. Sparke', source: 'The Western Daily Mercury 1915, 2nd Prize (version)', stipulation: '#2', yacpdbId: 670323 },
        { no: 2, author: 'György Bakcsi', source: 'Schach 1984', stipulation: '#2', yacpdbId: 168847 },
        { no: 3, author: 'Karl Skogsenden', source: 'Het Parool 1978', stipulation: '#3', yacpdbId: 98221 },
        { no: 4, author: 'Fritz Emil Giegold', source: 'Deutsche Schachblätter 1971', stipulation: '#6', yacpdbId: 66739 },
        { no: 5, author: 'Henri Rinck', source: 'Sydsvenska Dagbladet Snällposten 1911-1912, 3rd Prize', stipulation: '+', yacpdbId: 282066 },
        { no: 6, author: 'Alexander Pituk', source: 'Umenie 64 1997 (version for solving)', stipulation: 'h#2', yacpdbId: 670324 },
      ],
    },
    {
      round: 2, title: 'Round 2', minutes: 120,
      problems: [
        { no: 7, author: 'Horacio Luis Musante', source: 'Arbejder-Skak 1950', stipulation: '#2', yacpdbId: 247937 },
        { no: 8, author: 'Percy Klark Bowater', source: 'Los Angeles Times 1933', stipulation: '#3', yacpdbId: 481914 },
        { no: 9, author: 'Wieland Bruch', source: 'Neue Zürcher Zeitung 1992', stipulation: '#3', yacpdbId: 512494 },
        { no: 10, author: 'Robert Hollstein', source: 'Vasárnapi Újság 1903', stipulation: '#4', yacpdbId: 320260 },
        { no: 11, author: 'Ladislav Prokeš', source: 'Tijdschrift van den KNSB 1947', stipulation: '=', yacpdbId: 294731 },
        { no: 12, author: 'Zivko Janevski', source: 'Novi Temi 1982 (version)', stipulation: 's#2', yacpdbId: 670327 },
      ],
    },
  ],
};

const CATEGORY_3: EventSection = {
  title: 'Category 3',
  intro: 'For young solvers: 13 or under.',
  // Counted as for Category 1 (middle half 1,200-1,350; all 950-1,600).
  level: 'On this site: problems rated about 1,300',
  rounds: [
    {
      round: 1, title: 'Round 1', minutes: 120,
      problems: [
        { no: 1, author: 'Miroslav Havel', source: 'Světozor 1906', stipulation: '#2', yacpdbId: 34133 },
        { no: 2, author: 'Ronald Gobb', source: 'Time & Tide 1952', stipulation: '#2', yacpdbId: 8607 },
        { no: 3, author: 'Hugh William Sherrard', source: 'Sheffield Independent 1886, 1st Prize', stipulation: '#2', yacpdbId: 23326 },
        { no: 4, author: 'Jorge Marcelo Kapros', source: 'Boletim da União Brasileira de Problemistas 1988, 4th HM', stipulation: '#2', yacpdbId: 11989 },
        { no: 5, author: 'Eduard von Enderle', source: 'Münchner Neueste Nachrichten 1897', stipulation: '#3', yacpdbId: 105106 },
        { no: 6, author: 'Mário Matouš', source: 'Šachová skladba 1989, 1st Prize', stipulation: '+', yacpdbId: 276313 },
      ],
    },
  ],
};

/* "Practise for the next one" is true only until that contest starts, and a
   line nobody remembers to take down goes stale: it drops out on its own
   once the 2027 ISC has begun (24 January 2027, 11:00 CET). */
const NEXT_ISC_START = Date.parse('2027-01-24T11:00:00+01:00');
const BEFORE_NEXT_ISC = Date.now() < NEXT_ISC_START;

export const ISC_2026_EVENT: EventDef = {
  slug: 'isc2026',
  title: ISC_2026_TITLE,
  subtitle: ISC_2026_SUBTITLE,
  date: '2026-01-25',
  kind: 'isc',
  intro: [
    'The exact problems from the 2026 International Solving Contest, in its three categories.'
      + (BEFORE_NEXT_ISC ? ' The next ISC is on Sunday 24 January 2027 — this is the set to practise on.' : '')
      + ' Pick the category you would enter: 1 for experienced solvers, 2 for anyone rated under 2000, 3 for under-14s.',
    'The ISC is held on one day in local venues all over the world, so you take part in your own country: each national federation runs its own session, starting at 11:00 CET. Each round is two hours against the clock.',
    'Problem set: WFCC. Three of the 30 open on a page of their own, as printed on the sheet: one YACPDB does not hold, and two it holds in a different form (one mirrored, one with an extra pawn).',
  ],
  link: { label: 'ISC at WFCC — rules, past sets, where to take part', href: 'https://www.wfcc.ch/competitions/solving/isc/' },
  sections: [CATEGORY_1, CATEGORY_2, CATEGORY_3],
  homeName: 'ISC 2026',
  homeDoes: 'Practise for 24 Jan 2027',
};
