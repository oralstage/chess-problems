import { useEffect, useRef, useState } from 'react';
import { DotIcon, isPixel } from './DotIcon';
import type { AppView, Genre, BoardTheme, PieceSet } from '../types';
import { BOARD_THEMES, BOARD_PRESETS, PIECE_SETS, PAGE_THEMES } from '../utils/boardTheme';
import type { PageTheme } from '../utils/boardTheme';

interface HeaderProps {
  view: AppView;
  currentGenre: Genre | null;
  onBack: () => void;
  onShowHelp?: () => void;
  onOpenMenu?: () => void;
  onOpenProblemList?: () => void;
  onOpenFilters?: () => void;
  activeFilterCount?: number;
  onShowSiteStats?: () => void;
  ratedMode?: boolean;
  reviewMode?: boolean;
  boardTheme?: BoardTheme;
  onSetBoardTheme?: (theme: BoardTheme) => void;
  pieceSet?: PieceSet;
  onSetPieceSet?: (set: PieceSet) => void;
  /** A preset: the board and its piece set together. */
  onSetPreset?: (theme: BoardTheme) => void;
  pageTheme?: PageTheme;
  onSetPageTheme?: (theme: PageTheme) => void;
  hasMenuBadge?: boolean;
}

/* Hatched dark squares, for the classic board's swatch: the same lines as
   HATCH_IMAGE, drawn with a gradient so the swatch's 0.8rem cell gets two
   or three of them. */
const HATCH_SWATCH = 'repeating-linear-gradient(135deg, #000 0 1px, #fff 1px 4px)';

function Swatch({ light, dark, hatched }: { light: string; dark: string; hatched?: boolean }) {
  const darkStyle = hatched ? { background: HATCH_SWATCH } : { backgroundColor: dark };
  return (
    <span className="nb-swatch" aria-hidden="true">
      <i style={darkStyle} />
      <i style={{ backgroundColor: light }} />
      <i style={{ backgroundColor: light }} />
      <i style={darkStyle} />
    </span>
  );
}

/* The knight of each set, as the menu's sample of it. */
function PieceSample({ set }: { set: PieceSet }) {
  return <img src={`/pieces/${set}/wN.svg`} alt="" aria-hidden="true" draggable={false} className="w-6 h-6 shrink-0" style={{ maxWidth: 'none' }} />;
}

const SECTION_CLASS = 'mt-1 border-t-2 border-[var(--hairline)] pt-2 px-3.5 pb-1 text-xs tracking-wider text-[var(--muted)]';
function menuRowClass(active: boolean): string {
  return `w-full text-left px-3.5 py-2 text-base font-bold transition-colors flex items-center gap-2.5 hover:bg-[var(--surface-2)] ${active ? 'text-[var(--ink)] font-extrabold' : 'text-[var(--muted)]'}`;
}
function Tick({ on }: { on: boolean }) {
  return <span className="w-3.5 shrink-0 text-[var(--ink)] text-sm font-extrabold">{on ? '✓' : ''}</span>;
}

/* Board menu, kept in localStorage: three presets (a board with its piece
   set, as the menu first offered them), then the board and the pieces each
   on their own, then the page. A preset is ticked while the board and the
   pieces are still its pair. It replaced the print/e-paper menu (black,
   red, yellow, hatched), whose modes hid the rating and the buttons around
   the board — a solver took that for a bug, and the modes had no users
   left; the hatched board is back as the Classic board. */
function BoardMenu({ boardTheme, onSetBoardTheme, pieceSet, onSetPieceSet, onSetPreset, pageTheme, onSetPageTheme }: { boardTheme: BoardTheme; onSetBoardTheme: (theme: BoardTheme) => void; pieceSet: PieceSet; onSetPieceSet?: (set: PieceSet) => void; onSetPreset?: (theme: BoardTheme) => void; pageTheme: PageTheme; onSetPageTheme?: (theme: PageTheme) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  const current = BOARD_THEMES.find(t => t.value === boardTheme) ?? BOARD_THEMES[0];

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen(prev => !prev)}
        className="nb-icon p-1.5"
        title="Board"
      >
        {/* The board in the colours it is currently set to: the control is
            also the readout of its own state. */}
        <svg className="w-[18px] h-[18px]" viewBox="0 0 24 24" aria-hidden="true">
          {current.hatched && (
            <defs>
              <pattern id="board-menu-hatch" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <rect width="3" height="3" fill="#fff" />
                <rect width="1" height="3" fill="#000" />
              </pattern>
            </defs>
          )}
          <rect x="2" y="2" width="20" height="20" rx="3" fill={current.light} stroke="var(--ink)" strokeWidth={2.5} />
          <rect x="3.5" y="3.5" width="8.5" height="8.5" fill={current.hatched ? 'url(#board-menu-hatch)' : current.dark} />
          <rect x="12" y="12" width="8.5" height="8.5" fill={current.hatched ? 'url(#board-menu-hatch)' : current.dark} />
        </svg>
      </button>
      {open && (
        <div className="nb-plate absolute right-0 top-full mt-2 z-50 py-1.5 min-w-[220px] max-h-[80vh] overflow-y-auto">
          {onSetPreset && (
            <>
              <div className="pt-1 px-3.5 pb-1 text-xs tracking-wider text-[var(--muted)]">THEME</div>
              {BOARD_PRESETS.map(opt => {
                const colours = BOARD_THEMES.find(t => t.value === opt.value) ?? BOARD_THEMES[0];
                const on = boardTheme === opt.value && pieceSet === opt.pieces;
                return (
                  <button key={opt.value} onClick={() => { onSetPreset(opt.value); setOpen(false); }} className={menuRowClass(on)}>
                    <Tick on={on} />
                    <Swatch light={colours.light} dark={colours.dark} hatched={colours.hatched} />
                    <PieceSample set={opt.pieces} />
                    <span className="min-w-0">{opt.label}</span>
                  </button>
                );
              })}
            </>
          )}
          <div className={onSetPreset ? SECTION_CLASS : 'pt-1 px-3.5 pb-1 text-xs tracking-wider text-[var(--muted)]'}>BOARD</div>
          {BOARD_THEMES.map(opt => (
            <button key={opt.value} onClick={() => { onSetBoardTheme(opt.value); setOpen(false); }} className={menuRowClass(boardTheme === opt.value)}>
              <Tick on={boardTheme === opt.value} />
              <Swatch light={opt.light} dark={opt.dark} hatched={opt.hatched} />
              <span className="min-w-0">{opt.label}</span>
            </button>
          ))}
          {onSetPieceSet && (
            <>
              <div className={SECTION_CLASS}>PIECES</div>
              {PIECE_SETS.map(opt => (
                <button key={opt.value} onClick={() => { onSetPieceSet(opt.value); setOpen(false); }} className={menuRowClass(pieceSet === opt.value)}>
                  <Tick on={pieceSet === opt.value} />
                  <PieceSample set={opt.value} />
                  <span className="min-w-0">{opt.label}</span>
                </button>
              ))}
            </>
          )}
          {onSetPageTheme && (
            <>
              <div className={SECTION_CLASS}>PAGE</div>
              {PAGE_THEMES.map(opt => (
                <button key={opt.value} onClick={() => { onSetPageTheme(opt.value); setOpen(false); }} className={menuRowClass(pageTheme === opt.value)}>
                  <Tick on={pageTheme === opt.value} />
                  <Swatch light={opt.light} dark={opt.dark} />
                  <span className="min-w-0">{opt.label}</span>
                </button>
              ))}
            </>
          )}
        </div>
      )}
    </div>
  );
}

/* Singular, and the rated header uses these too. A heading names what is in
   front of you — the kind of problem you are solving — where the home page's
   buttons name sets to draw from and take the plural: "Helpmates · Rated" on
   the button, "Helpmate · Rated" once you are in one. The separate table of
   pool names that used to sit here said the same words as this one. */
const GENRE_NAMES: Record<Genre, string> = {
  direct: 'Direct mate',
  help: 'Helpmate',
  self: 'Selfmate',
  study: 'Study',
  retro: 'Retro',
};

export function Header({ view, currentGenre, onBack, onShowHelp, onOpenMenu, onOpenProblemList, onOpenFilters, activeFilterCount, onShowSiteStats: _onShowSiteStats, ratedMode, reviewMode, boardTheme, onSetBoardTheme, pieceSet, onSetPieceSet, onSetPreset, pageTheme, onSetPageTheme, hasMenuBadge }: HeaderProps) {
  if (view === 'mode-select') {
    return (
      <header className="flex items-center justify-end gap-2 py-3 px-4">
        {onOpenMenu && (
          <button
            onClick={onOpenMenu}
            className="nb-disc relative"
            title="Menu"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
            {hasMenuBadge && (
              <span className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-[var(--bad)] border-2 border-[var(--ink)]" />
            )}
          </button>
        )}
      </header>
    );
  }

  return (
    <header className="cp-solve-header flex items-center justify-between py-3 px-4">
      <div className="flex items-center gap-3">
        {/* Home is the only way out of a problem and it was the one control on
            the header drawn as a bare glyph. It takes nb-disc — the same disc the
            menu button uses — rather than an edge of its own. */}
        <button
          onClick={onBack}
          className="nb-disc"
          title="Home"
        >
          {isPixel() ? <DotIcon name="home" on="currentColor" off="transparent" size={20} /> : (<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-4 0h4" />
          </svg>)}
        </button>
        <h1 className="text-xl font-extrabold tracking-tight text-[var(--ink)]">
          {reviewMode
            ? 'Review'
            : ratedMode
              ? `${currentGenre ? GENRE_NAMES[currentGenre] : 'Direct mate'} · Rated`
              : currentGenre ? GENRE_NAMES[currentGenre] : 'Chess Problems'}
        </h1>
        {onShowHelp && (
          <button
            onClick={onShowHelp}
            className="nb-pill nb-pill-key w-7 h-7 text-sm flex items-center justify-center shrink-0"
            title={`What is ${currentGenre ? GENRE_NAMES[currentGenre] : ''}?`}
          >
            ?
          </button>
        )}
      </div>

      <div className="flex items-center gap-0.5">
        {/* Problem List button (grid icon) */}
        {onOpenProblemList && (
          <button
            onClick={onOpenProblemList}
            className="nb-icon p-1.5"
            title="Problem List"
          >
            {isPixel() ? <DotIcon name="list" on="currentColor" off="transparent" size={18} /> : (<svg className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h7" />
            </svg>)}
          </button>
        )}
        {/* Filters button */}
        {onOpenFilters && (
          <button
            onClick={onOpenFilters}
            className="nb-icon p-1.5 relative"
            title="Filters"
          >
            {isPixel() ? <DotIcon name="funnel" on="currentColor" off="transparent" size={18} /> : (<svg className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
            </svg>)}
            {(activeFilterCount || 0) > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-4 h-4 flex items-center justify-center text-[9px] font-extrabold bg-[var(--ink)] text-[var(--surface)] rounded-full">
                {activeFilterCount}
              </span>
            )}
          </button>
        )}
        {onSetBoardTheme && <BoardMenu boardTheme={boardTheme ?? 'green'} onSetBoardTheme={onSetBoardTheme} pieceSet={pieceSet ?? 'mpchess'} onSetPieceSet={onSetPieceSet} onSetPreset={onSetPreset} pageTheme={pageTheme ?? 'dark'} onSetPageTheme={onSetPageTheme} />}
        {/* Hamburger menu button */}
        {onOpenMenu && (
          <button
            onClick={onOpenMenu}
            className="nb-icon p-1.5 relative"
            title="Menu"
          >
            {isPixel() ? <DotIcon name="menu" on="currentColor" off="transparent" size={18} /> : (<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>)}
            {hasMenuBadge && (
              <span className="absolute top-1 right-1 w-2.5 h-2.5 rounded-full bg-[var(--bad)] border border-[var(--ink)]" />
            )}
          </button>
        )}
      </div>
    </header>
  );
}
