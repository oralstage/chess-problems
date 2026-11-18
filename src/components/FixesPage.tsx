interface FixesPageProps {
  onClose: () => void;
}

/* Reports sent from the Bug report button, and what was done about each.
   Someone who reported a problem has no other way to learn it was fixed —
   the report carries no address to write back to — so the fix is posted
   here, under the problem's own number, where they can find it.

   It is reached from the menu, never from the report sheet: a list sitting
   next to Send draws people off to read it, and the report goes unsent.

   Written by hand, in a player's words. Never paste a report's comment in:
   it was sent to me, not published. */
interface Fix {
  date: string;
  problems: { id: number; genre: string; stipulation: string }[];
  was: string;
  now: string;
}

const FIXES: Fix[] = [
  {
    date: '2026-11-18',
    problems: [{ id: 661432, genre: 'help', stipulation: 'h#2' }],
    was: 'In twin b), after 1.Bh7 Nf5, Black could not castle short: 2.0-0 was refused.',
    now: '2.0-0 can be played. The twin had been left with twin a)\'s right to castle long instead of its own. About 150 twin positions that castle on a different side from the diagram are fixed with it.',
  },
  {
    date: '2026-11-15',
    problems: [{ id: 276080, genre: 'study', stipulation: '+' }],
    was: 'After 1.f7 Rh8, only the recorded 2.Bxc5 was accepted, and 2.Bh2+ was refused.',
    now: '2.Bh2+ is accepted too. Checked with the solving program Popeye, it forces mate in five from there.',
  },
  {
    date: '2026-11-15',
    problems: [{ id: 566829, genre: 'study', stipulation: '+' }],
    was: 'It came up in rated games as a win to find, but after 1.Kb1 Rg4 no win is there: White only just holds the draw with 2.Nd4.',
    now: 'Taken out of rated games. It opens with the solution shown and a note of what the engine Stockfish finds — an engine\'s reading, not a proof.',
  },
  {
    date: '2026-11-15',
    problems: [{ id: 629673, genre: 'study', stipulation: '+' }],
    was: 'After 1.e7 Rb8, the move 2.Rd1+ was accepted as correct, and the drawn line after it counted as a solve. The source marks that move as the one that fails.',
    now: '2.Rd1+ is refused; only 2.0-0-0+ wins. The source writes the mark as "{?}", which was not read as a mark. About 85 problems marked this way are fixed with it, and wrong first moves are no longer accepted in 43 of them.',
  },
  {
    date: '2026-11-15',
    problems: [{ id: 284658, genre: 'study', stipulation: '+' }],
    was: 'The recorded solution 2.Bb4 was accepted and shown as the answer, but it only draws.',
    now: 'Checked with the endgame tablebase: 2.Ba5 is the one move that wins. The tablebase now judges this study, 2.Bb4 is refused, and giving up shows the tablebase\'s line, with a note of what the record says.',
  },
  {
    date: '2026-11-15',
    problems: [{ id: 150723, genre: 'retro', stipulation: '#1' }],
    was: '1.Qg1# was accepted as the solution. It is the try: Black could not have made the last move, so it is Black to play.',
    now: 'The solution is 1...Kxh2 2.Qh4#, and 1.Qg1 is refused. YACPDB had corrected this entry; our copy was out of date.',
  },
  {
    date: '2026-11-15',
    problems: [{ id: 389791, genre: 'direct', stipulation: '#2' }],
    was: 'The solution was shown as "1...Na2 2.Nb3 Ne2 2.Qa2#", and after 1.Kb6 Black never played Nb3 or Ne2.',
    now: 'The three defences Na2, Nb3 and Ne2 are each shown and played, each met by 2.Qa2#. Lists of three or more defences written between commas were read as moves following one another; about 325 problems written this way now read correctly.',
  },
  {
    date: '2026-11-08',
    problems: [{ id: 475977, genre: 'help', stipulation: 'h#2' }],
    was: 'It has ten solutions, but finding any one of them counted as solving it, and nothing said there were more.',
    now: 'All ten are asked for, with the count shown, as in every helpmate with several solutions. About 190 helpmates with more than eight solutions were cut to one the same way and are fixed with it.',
  },
  {
    date: '2026-11-08',
    problems: [{ id: 322662, genre: 'direct', stipulation: '#3' }],
    was: 'After 1.Nc2, the lines 1...d5 and 1...dxc3 were missing: whichever Black played, the problem ended there.',
    now: 'Both lines are played out to mate. The solution writes Black\'s moves as "1…d5"; over 500 problems written this way now read correctly.',
  },
  {
    date: '2026-11-08',
    problems: [
      { id: 632018, genre: 'direct', stipulation: '#2' },
      { id: 577984, genre: 'direct', stipulation: '#3' },
      { id: 661706, genre: 'direct', stipulation: '#2' },
    ],
    was: 'These have no solution in the stated number of moves, yet they came up in rated games, and a lucky defence by the board could count as a solve.',
    now: 'Checked with the solving program Popeye and taken out of rated games. Each opens marked unsound, with what Popeye found. The same check, run over every #2 and #3, found 659 more problems that do not work as stated. They are out of rated games and the daily too. 476 have no solution at all and now say so when opened; 174 have a recorded solution longer than stated, which is now pointed out after you solve them; the rest are fairy problems or selfmates filed as ordinary mates.',
  },
  {
    date: '2026-11-08',
    problems: [
      { id: 279814, genre: 'study', stipulation: '+' },
      { id: 275119, genre: 'study', stipulation: '+' },
    ],
    was: 'White cannot win these studies, yet they came up in rated games as wins to find.',
    now: 'Checked with the endgame tablebase and taken out of rated games. Each opens marked unsound, with what the tablebase shows.',
  },
  {
    date: '2026-11-02',
    problems: [
      { id: 279630, genre: 'study', stipulation: '=' },
      { id: 486378, genre: 'study', stipulation: '=' },
    ],
    was: 'A move the solution marks as a mistake (2.e8=Q, 2.Kd6) was accepted, and following that losing line to its end counted as solving the study.',
    now: 'A move the solution marks as failing is refused wherever it gives a better move beside it. Problems marked this way throughout the collection are fixed with it.',
  },
  {
    date: '2026-11-02',
    problems: [{ id: 338068, genre: 'study', stipulation: '=' }],
    was: 'Black could answer 1.Nd6+ with 1...Kd5, the line the solution itself gives as breaking the study, and playing it through to Black\'s win counted as solving it.',
    now: 'Black answers with the intended moves. The lines the solution lists under "refutation" are shown with the solution, never played against you. About twenty problems are written this way.',
  },
  {
    date: '2026-11-02',
    problems: [{ id: 534649, genre: 'self', stipulation: 's#2' }],
    was: '2.Rc5 and 2.Rb5 were refused, though the solution names them as working as well as 2.Ra5.',
    now: 'A move the solution names beside the written one, as doing the same job, is accepted.',
  },
  {
    date: '2026-11-02',
    problems: [
      { id: 647130, genre: 'direct', stipulation: '#3' },
      { id: 645366, genre: 'direct', stipulation: '#3' },
    ],
    was: 'Fairy problems were served as ordinary ones: a piece that moves as a knight but captures as a queen, a 6×7 board.',
    now: 'They are taken out, with 244 other fairy problems that the source marks only in its keywords or in a note at the head of the solution.',
  },
  {
    date: '2026-11-02',
    problems: [{ id: 400774, genre: 'direct', stipulation: '#3' }],
    was: 'No move was ever accepted: the solution on record cannot be played on this diagram.',
    now: 'It opens already decided, with a note saying the recorded solution does not fit the diagram. About 750 problems like it, which rated games already skipped, now open the same way.',
  },
  {
    date: '2026-11-02',
    problems: [{ id: 146658, genre: 'direct', stipulation: '#3' }],
    was: 'The source gives no solution for part b) of this twin, and b) turned every move down.',
    now: 'Choosing b) says the source gives it no solution, instead of leaving a board where nothing can be right.',
  },
  {
    date: '2026-10-25',
    problems: [{ id: 371309, genre: 'help', stipulation: 'h#2' }],
    was: 'In part b) of this twin, Black cannot castle, so b) could not be solved.',
    now: 'The twin\'s board carries the castling right its solution needs. 705 twins whose b) or later part castles are fixed with it.',
  },
  {
    date: '2026-10-25',
    problems: [{ id: 153809, genre: 'retro', stipulation: '#1' }],
    was: 'The try 1.f7# was accepted as the solution, and the real key, Black\'s 1...Qxh7#, was refused. The source gives no note that it is Black to move.',
    now: 'When the key cannot be played by the side the diagram names but can by the other, the board takes it as that side\'s move. 32 retros are decided this way.',
  },
  {
    date: '2026-10-25',
    problems: [{ id: 144636, genre: 'retro', stipulation: '#1' }],
    was: 'Black\'s recorded 1...Kxg8 was refused, and a queen move that is not even check counted as solving it.',
    now: 'A solution that opens with Black\'s half-move before move 1 ("....Kxg8 1.Qd8#") is read as Black to move, then White\'s mate. 48 retros written this way are fixed with it.',
  },
  {
    date: '2026-10-19',
    problems: [
      { id: 54224, genre: 'direct', stipulation: '#3' },
      { id: 51957, genre: 'direct', stipulation: '#3' },
      { id: 115206, genre: 'direct', stipulation: '#3' },
      { id: 54811, genre: 'direct', stipulation: '#3' },
    ],
    was: 'The source notes that the key does not work ("aber unlösbar"), yet the key was taken as the solution, and rated games handed these out.',
    now: 'They open as problems with no solution, with a note saying so, and rated games and the daily skip them. 61 problems carry the same note.',
  },
  {
    date: '2026-10-19',
    problems: [{ id: 323131, genre: 'direct', stipulation: '#4' }],
    was: 'After 1...Ke5, the right 2.Bd3 was refused, and 2.Bd4+, which is not mate, counted as solving it.',
    now: 'The source writes Black\'s first reply as "any move" (~), and the site played 1...Ke5 for it, a move the source answers separately. It now plays a move the recorded mate answers, so the line ends in a real mate. Other problems that write replies as ~ are fixed with it.',
  },
  {
    date: '2026-10-19',
    problems: [
      { id: 268180, genre: 'direct', stipulation: '#3' },
      { id: 534487, genre: 'self', stipulation: 's#6' },
      { id: 578632, genre: 'self', stipulation: 's#5' },
    ],
    was: 'These can be solved in fewer moves than the stipulation says, yet rated games handed them out.',
    now: 'Rated games and the daily skip them, and a note after the solve says the problem is flawed this way. 2,758 problems shown by their own recorded solution to be solvable sooner are treated the same.',
  },
  {
    date: '2026-10-11',
    problems: [{ id: 385906, genre: 'direct', stipulation: '#2' }],
    was: 'Part b) of this twin showed the wrong position.',
    now: 'b) shows its own position. 62 other twins written the same way were fixed with it.',
  },
  {
    date: '2026-09-20',
    problems: [{ id: 251073, genre: 'direct', stipulation: '#2' }],
    was: 'No move was ever accepted. The source records tries for this problem, but no solution.',
    now: 'A problem with no recorded solution opens already decided, with a note saying so. Nothing counts against you.',
  },
  {
    date: '2026-09-17',
    problems: [{ id: 642315, genre: 'direct', stipulation: '#2' }],
    was: 'After the key, Black never replied, and the board sat waiting.',
    now: 'Black replies, and you play the mate. 832 problems had the same gap.',
  },
  {
    date: '2026-09-13',
    problems: [
      { id: 508450, genre: 'help', stipulation: 'h#5' },
      { id: 390457, genre: 'help', stipulation: 'h#6' },
    ],
    was: 'You were asked for two solutions, but the second is a flaw the source marks as a cook.',
    now: 'Only the intended solution is asked for. If you find the cook, it still counts as solved.',
  },
];

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatDate(iso: string) {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  return `${MONTHS[m - 1]} ${d}, ${y}`;
}

export function FixesPage({ onClose }: FixesPageProps) {
  return (
    <div className="nb-ground fixed inset-0 z-50 flex flex-col overflow-hidden">
      <div className="flex-1 flex flex-col p-4 max-w-2xl mx-auto w-full min-h-0">
        <div className="flex items-center justify-between mb-3 shrink-0">
          <h2 className="nb-shadow-type text-2xl font-extrabold tracking-tight text-[var(--ink)]">
            Bug fixes
          </h2>
          <button onClick={onClose} className="nb-disc" aria-label="Close">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="nb-sheet nb-shadow-room flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-5">
          <p className="text-sm leading-relaxed text-[var(--ink)] mb-6">
            Problems you reported with the Bug report button, and what was done about them. Thank you for sending them.
          </p>

          {FIXES.map((fix, i) => (
            <section
              key={fix.date + fix.problems[0].id}
              className={i === 0 ? '' : FIXES[i - 1].date === fix.date ? 'mt-5' : 'mt-6 pt-6 border-t-2 border-[var(--hairline)]'}
            >
              <div className="flex flex-wrap items-center gap-2 mb-2.5">
                {/* One date per day: fixes made the same day follow under it. */}
                {(i === 0 || FIXES[i - 1].date !== fix.date) && (
                  <span className="nb-pill inline-block px-3 py-1 text-xs tracking-wide">
                    {formatDate(fix.date)}
                  </span>
                )}
                {fix.problems.map(p => (
                  /* A plain hash link: the app's popstate handler closes this
                     page and opens the problem, so the reporter can go and see. */
                  <a
                    key={p.id}
                    href={`#/${p.genre}/yacpdb/${p.id}`}
                    className="text-sm font-bold text-[var(--ink)] underline decoration-[var(--board-d)] decoration-2 underline-offset-2"
                  >
                    D{p.id} {p.stipulation}
                  </a>
                ))}
              </div>
              <dl className="text-sm leading-relaxed text-[var(--ink)] grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
                <dt className="text-[0.7rem] font-extrabold uppercase tracking-[0.16em] text-[var(--muted)] pt-[0.2em]">Was</dt>
                <dd>{fix.was}</dd>
                <dt className="text-[0.7rem] font-extrabold uppercase tracking-[0.16em] text-[var(--muted)] pt-[0.2em]">Now</dt>
                <dd>{fix.now}</dd>
              </dl>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
