interface ChangelogPageProps {
  onClose: () => void;
}

const CHANGELOG = [
  {
    date: '2026-11-14',
    sections: [
      {
        title: 'Updates',
        items: [
          'Rated play: the ratings of long problems nobody has played yet were adjusted downward, based on the results of solving contests (#5 and h#5 and longer; s#7 and longer).',
        ],
      },
    ],
  },
  {
    date: '2026-11-13',
    sections: [
      {
        title: 'New',
        items: [
          'Rated play: the length menu now has #4–9 and #10+ (h# and s# too). #4–9 is the range solving contests use; pick #10+ if you want the long ones.',
        ],
      },
    ],
  },
  {
    date: '2026-11-02',
    sections: [
      {
        title: 'New',
        items: [
          'Events: 38 World Solving Cup tournaments added, from November 2024 to October 2026.',
          'Rated play: contest levels in the difficulty menu — 1,300 (ISC Cat 3), 1,600 (ISC Cat 2), 2,000 (ISC Cat 1) — for problems around a contest\'s level, whatever your rating.',
        ],
      },
    ],
  },
  {
    date: '2026-10-28',
    sections: [
      {
        title: 'New',
        items: [
          'After the solve, a message tells you how many of Black\'s recorded defences you have not met yet. The Try Again button after the solve plays one you have not seen, and shows how many are left.',
          'Ask before the first move and Give up — a checkbox under the buttons, against a slip of the finger. With it on, Give Up asks first, and in rated play so does your first move while your rating is still at stake. Off unless you tick it.',
        ],
      },
    ],
  },
  {
    date: '2026-10-27',
    sections: [
      {
        title: 'New',
        items: [
          'Rated play: choose the length. A dropdown next to the difficulty narrows the pool to #2, #3 or #4+ (h# and s# in the Help and Self pools). Any length is the default. Your choice is kept, and the problem you leave by changing a setting is waiting when you change it back.',
          'Board menu: the board and the pieces are now chosen apart. Four boards — Green, Wood, Paper, and Classic, the hatched diagram of a printed book — and five piece sets: mpchess, Cburnett, Good Companion, Merida and Alpha.',
        ],
      },
    ],
  },
  {
    date: '2026-10-26',
    sections: [
      {
        title: 'New',
        items: [
          'Rated play: studies. A fourth pool next to Direct, Help and Self — White to win or to draw, matched to your rating like the others, with its own rating. Studies with a single move on record count as solved once you find it.',
          'Studies: after the solve, the ending is played out to mate from the lichess tablebase, and a move off the recorded line that still wins counts. Seven pieces or fewer.',
        ],
      },
    ],
  },
  {
    date: '2026-10-23',
    sections: [
      {
        title: 'New',
        items: [
          "Events: last year's International Solving Contest, in all three categories, to practise for the next one on 24 January 2027. The home page shows one event; ALL EVENTS lists the rest.",
          'Board menu (the square icon at the top of the problem page): three looks — Green, Wood, and Paper, the white-and-grey board with the pieces used on solving sheets. Your choice is kept.',
          'Light page. The same menu switches the black problem page to a light one.',
          'On a wide screen, drag the bottom-right corner of the board to make it as small or as large as you like. The size is kept too.',
          'After the solve, the solution box now shows the key with every defence, and Black\'s reply to your key is no longer always the same one.',
        ],
      },
    ],
  },
  {
    date: '2026-10-20',
    sections: [
      {
        title: 'New',
        items: [
          <>New look. The site has a new design: pixel type, a black board page, and a side-by-side layout on wider screens. If something looks wrong or stops working, please let me know at <a href="https://ushiyutvj.chessproblem.org" target="_blank" rel="noopener noreferrer" className="font-bold underline decoration-[var(--board-d)] decoration-2 underline-offset-2">ushiyutvj.chessproblem.org</a>.</>,
        ],
      },
    ],
  },
  {
    date: '2026-10-13',
    sections: [
      {
        title: 'New',
        items: [
          'On the analysis board you can now mark up the position, as on lichess: right-click a square to circle it, or right-drag to draw an arrow. Hold Shift, Alt or both for red, blue or yellow. On a phone, tap the pen under the board and pick a colour. Any left click clears the marks.',
        ],
      },
    ],
  },
  {
    date: '2026-10-11',
    sections: [
      {
        title: 'New',
        items: [
          /* A plain hash link: the popstate handler swaps this page for the fixes. */
          <>A <a href="#/fixes" className="font-bold underline decoration-[var(--board-d)] decoration-2 underline-offset-2">Bug fixes page</a> in the menu lists the problems you reported and what was done about each. After you send a report, the sheet links to it.</>,
        ],
      },
    ],
  },
  {
    date: '2026-09-11',
    sections: [
      {
        title: 'New',
        items: [
          'The site is now Chess Problem Arcade, at arcade.chessproblem.org. Old links and bookmarks still work \u2014 they bring you here, and your rating, history and bookmarks come with you.',
        ],
      },
    ],
  },
  {
    date: '2026-09-08',
    sections: [
      {
        title: 'New',
        items: [
          'A Bug report button now sits under every problem, once you have solved it or given up. If the solution will not play, your move is refused, or the position looks wrong, press it \u2014 ticking a box is enough. The problem number, the position and the moves you played come along, which is usually all it takes to find the fault and fix it. Every report gets read. Thank you!',
        ],
      },
    ],
  },
  {
    date: '2026-09-05',
    sections: [
      {
        title: 'New',
        items: [
          'For composers: a Similar problems card on the home page searches for positions close to yours, so you can check an original before you send it anywhere. The search runs in your browser \u2014 nothing is sent to a server.',
          'Every problem\u2019s info panel links to the same search for that diagram, so you can see what the problem in front of you resembles.',
        ],
      },
    ],
  },
  {
    date: '2026-09-03',
    sections: [
      {
        title: 'New',
        items: [
          'Author search reads Latin spellings of Cyrillic names. Russian, Ukrainian, Serbian and Macedonian composers are filed here the way their sources printed them — Јаневски, Живко rather than Janevski — and were unreachable unless you could type the Cyrillic. Now “Janevski”, “Zalokotsky”, “Pankratiev” or “Bron” finds them, in whichever romanisation you know: the English one, the German one of the old continental magazines (“Tkatschenko”, “Saizew”), or the diacritic-free Serbian one. Typing the first few letters is enough.',
        ],
      },
    ],
  },
  {
    date: '2026-09-01',
    sections: [
      {
        title: 'New',
        items: [
          'Commentary (alpha): after you finish a twomover that has tries, a short prose note explains what each try was after, what refuted it, and what the key does about those very moves. Experimental — it only appears when it has something real to say.',
        ],
      },
    ],
  },
  {
    date: '2026-08-27',
    sections: [
      {
        title: 'New',
        items: [
          'Theme spotlight: after you finish a problem, the classic idea inside it is explained on a marked-up diagram. Every card is verified on the actual position before it appears.',
        ],
      },
    ],
  },
  {
    date: '2026-08-26',
    sections: [
      {
        title: 'New',
        items: [
          'Analysis board: a free board for thinking, available while solving in every mode. Move any piece anywhere — both colours, no rules, nothing checked — like the pocket set solvers get at championships. Your answer still counts only on the green board.',
          'WCSC 2026: solve the problems from this year’s World Chess Solving Championship, round by round with the event’s own time limits.',
          'Themes: a guide to the classic ideas — Battery, Zugzwang, Grimshaw, Novotny, Plachutta, Model & Ideal mate — each explained on a prize-winning example, solutions hidden until you ask.',
          'Award filter: show only award-winning problems, or only unawarded ones.',
        ],
      },
    ],
  },
  {
    date: '2026-08-25',
    sections: [
      {
        title: 'New',
        items: [
          'About 12,000 problems added from YACPDB, and corrections to 18,000 existing ones.',
          'When YACPDB’s solution ends early, the site says so — and you can play the continuation against the engine, with a move list and hints. Studies got a Play vs engine button too.',
          'Problem info now separates YACPDB’s facts from this site’s numbers, and shows how many players tried a problem and how many solved it on the first try.',
        ],
      },
      {
        title: 'Improved',
        items: [
          'Author search is much faster.',
          'Helpmate and selfmate ratings appear in problem info.',
        ],
      },
    ],
  },
  {
    date: '2026-08-23',
    sections: [
      {
        title: 'New',
        items: [
          'Rated Mode now has helpmate and selfmate pools, each with its own rating, alongside direct mates.',
        ],
      },
    ],
  },
  {
    date: '2026-08-22',
    sections: [
      {
        title: 'Improved',
        items: [
          'Joke problems now say when their solution needs a move normal chess does not allow, and show it on the board.',
          'Twins that rotate, mirror or shift the board now show that position, so their solution can be played.',
        ],
      },
    ],
  },
  {
    date: '2026-08-21',
    sections: [
      {
        title: 'New',
        items: [
          'The site has a new look.',
        ],
      },
      {
        title: 'Improved',
        items: [
          'The rules for each genre have been rewritten.',
        ],
      },
    ],
  },
  {
    date: '2026-07-19',
    sections: [
      {
        title: 'Improved',
        items: [
          'Known flawed problems that can be mated sooner than stipulated ("shortmates") are now excluded from the Daily Problem and Rated Mode. When you meet one while browsing, a note explains the flaw after you solve it.',
        ],
      },
      {
        title: 'Fixes',
        items: [
          'Moves to the first and eighth ranks now respond reliably: regular pieces no longer enter promotion handling, and pawn promotion is processed only once.',
        ],
      },
    ],
  },
  {
    date: '2026-07-18',
    sections: [
      {
        title: 'Improved',
        items: [
          'Snappier board — piece animations are faster and the opponent replies sooner after your move, so the board settles in about half the time it used to.',
        ],
      },
      {
        title: 'Fixes',
        items: [
          'On phones and tablets, tapping a piece and then its destination in quick succession sometimes did nothing — the browser mistook the fast second tap for a double-tap zoom. Quick tap-tap moves now register reliably.',
        ],
      },
    ],
  },
  {
    date: '2026-07-06',
    sections: [
      {
        title: 'New',
        items: [
          'Thematic tries — when your wrong first move is actually a "try" from the composition, the board now plays the composer\'s refutation and explains why it fails (e.g. "Thematic try! 1.Qh1? is refuted by 1...e4!"). Works on ~120,000 problems with try data.',
        ],
      },
      {
        title: 'Fixes',
        items: [
          'Bug fixes and performance improvements.',
        ],
      },
    ],
  },
  {
    date: '2026-07-05',
    sections: [
      {
        title: 'Fixes',
        items: [
          'Many bugs fixed by Claude Fable 5 — most importantly, answer checking is now much more accurate in every genre: refuted "try" moves are no longer accepted as correct, and some genuine solutions that were wrongly rejected are now accepted. Review Mode intervals, Sync restore, and problem links were also fixed.',
        ],
      },
    ],
  },
  {
    date: '2026-06-23',
    sections: [
      {
        title: 'Fixes',
        items: [
          'Filters — the Pieces range slider could get stuck showing "Any" with both handles overlapping and impossible to drag when the filter was opened before a category finished loading. It now always shows the correct piece-count range and can be adjusted right away.',
        ],
      },
    ],
  },
  {
    date: '2026-05-10',
    sections: [
      {
        title: 'New',
        items: [
          'Sync — your rating, solved/failed history, bookmarks, and review queue can now be synced across devices, so you no longer have to worry about losing them if your browser data is cleared. Open the menu (☰) > Sync to back up your code or restore from one.',
        ],
      },
    ],
  },
  {
    date: '2026-04-25',
    sections: [
      {
        title: 'New',
        items: [
          'Difficulty selector added to Rated Mode.',
        ],
      },
    ],
  },
  {
    date: '2026-04-22',
    sections: [
      {
        title: 'Updates',
        items: [
          'Stipulation badges are now color-coded by move count in Direct Mate, Rated, and Review modes — #2 green, #3 blue, #4 amber, #5 pink, #6 purple, #7 cyan — making difficulty easier to spot at a glance.',
          'In Rated Mode, a toast now reliably announces "Mate in N" whenever the move count changes between problems.',
        ],
      },
    ],
  },
  {
    date: '2026-04-17',
    sections: [
      {
        title: 'Updates',
        items: [
          'Cooked problems — when a problem has more than one key that mates (an unintended cook), a yellow badge now appears next to the Solution heading after solving, so you know to check the Key variations for alternative solutions.',
        ],
      },
    ],
  },
  {
    date: '2026-04-01',
    sections: [
      {
        title: 'New',
        items: [
          'Review Mode — reinforce problems you\'ve played in Rated Mode using spaced repetition (FSRS algorithm). Problems reappear at growing intervals: 14+ days after a correct solve, 7+ days after a mistake.',
        ],
      },
    ],
  },
  {
    date: '2026-03-22',
    sections: [
      {
        title: 'New',
        items: [
          'Rated Mode — solve Direct Mate problems matched to your skill level with a Glicko-2 rating system. Your rating adjusts based on your performance: solve perfectly to gain points, any mistakes or giving up loses points.',
        ],
      },
      {
        title: 'Updates',
        items: [
          'Redesigned Daily Problem display on the home page.',
          'Twin problems — solutions now show all twin variants (a, b, c...) with navigation buttons to switch between positions.',
          'Various bug fixes.',
        ],
      },
    ],
  },
  {
    date: '2026-03-19',
    sections: [
      {
        title: 'Updates',
        items: [
          'Solve statistics — after solving, tap the stats icon to see what moves others tried. Share your favorite problems and see how solvers approach them.',
          'Daily Problem archive — browse past daily problems from the hamburger menu.',
          'Site statistics on the home page — see how many solvers and problems solved.',
          'Various bug fixes.',
        ],
      },
    ],
  },
  {
    date: '2026-03-18',
    sections: [
      {
        title: 'Updates',
        items: [
          'Browse by category — Twomovers, Threemovers, Moremovers, and Helpmates by move count from the home screen.',
          'Search problems by composer name.',
          'Bookmarks and History pages with board thumbnails.',
          'Piece count (W+B) shown next to stipulation badge.',
          'Retro problems: Black-to-move detection and display.',
          'Studies: Lichess links for analysis and playing against the computer.',
          'Fairy problems excluded (~4,600 removed).',
          'Faster problem loading.',
          'Various solution parsing and playback fixes.',
        ],
      },
    ],
  },
  {
    date: '2026-03-15',
    sections: [
      {
        title: 'Launch',
        items: [
          'Interactive solver for YACPDB chess problems with move validation, Stockfish hints, and solution playback.',
        ],
      },
    ],
  },
];

/* Dates are stored as plain YYYY-MM-DD, so they are split rather than fed to
   Date(): "2026-07-19" parses as UTC midnight, and formatting that in a
   local calendar puts every entry a day early west of Greenwich. */
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatDate(iso: string) {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  return `${MONTHS[m - 1]} ${d}, ${y}`;
}

export function ChangelogPage({ onClose }: ChangelogPageProps) {
  return (
    /* Restyled onto the sheet grammar the rest of the site uses. What was here
       predated it: no outline, no shadow, a bullet character for a marker, and
       a literal #fff background — the gray and green ramps were retinted so
       the old utilities still land in the palette, but white was not, which
       made this the one pure-white surface on the site. */
    <div className="nb-ground fixed inset-0 z-50 flex flex-col overflow-hidden">
      <div className="flex-1 flex flex-col p-4 max-w-2xl mx-auto w-full min-h-0">
        <div className="flex items-center justify-between mb-3 shrink-0">
          <h2 className="nb-shadow-type text-2xl font-extrabold tracking-tight text-[var(--ink)]">
            What&rsquo;s new
          </h2>
          <button onClick={onClose} className="nb-disc" aria-label="Close">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="nb-sheet nb-shadow-room flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-5">
          {CHANGELOG.map((entry, entryIndex) => (
            <section key={entry.date} className={entryIndex > 0 ? 'mt-7 pt-7 border-t-2 border-[var(--hairline)]' : ''}>
              <div className="nb-pill inline-block px-3 py-1 text-xs tracking-wide mb-3">
                {formatDate(entry.date)}
              </div>
              {entry.sections.map(section => (
                <div key={section.title} className="mb-4 last:mb-0">
                  <h3 className="text-[0.7rem] font-extrabold uppercase tracking-[0.16em] text-[var(--muted)] mb-1.5">
                    {section.title}
                  </h3>
                  <ul className="space-y-2">
                    {section.items.map((item, i) => (
                      <li key={i} className="text-sm leading-relaxed text-[var(--ink)] flex gap-2.5">
                        {/* A square, not a dot: it is the one marker shape this
                            site already has eight hundred of. */}
                        <span className="mt-[0.5em] h-[7px] w-[7px] shrink-0 rounded-[1px] bg-[var(--board-d)]" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}

/* The date of the newest entry, for the menu's badge. Exported from the log
   itself so adding an entry is the whole of announcing it — there is no second
   place to remember to bump. */
export const LATEST_CHANGELOG_DATE = CHANGELOG[0].date;
