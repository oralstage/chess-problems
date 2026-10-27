import { createContext, useContext } from 'react';
import type { BoardTheme, PieceSet } from '../types';

/* The main app provides the saved board and piece set here, and every Board
   inside it follows. The other entry points (/embed, /solve, /make, the
   analysis board) provide nothing, so their boards keep the look their own
   CSS gives them: what a solver sets for themselves must not restyle a
   diagram on somebody else's page or in a link they sent. */
export interface BoardLook { board: BoardTheme; pieces: PieceSet }
export const BoardThemeContext = createContext<BoardLook | null>(null);
export function useBoardThemeContext(): BoardLook | null {
  return useContext(BoardThemeContext);
}

/* The hatching of the classic board's dark squares: 1px black diagonals on
   white, 10px apart, the way a printed diagram (or a thermal printer) draws
   them. One literal, used by the board (index.css), the still boards
   (ThemedChessboard) and the menu's swatch. */
export const HATCH_IMAGE = "url(\"data:image/svg+xml,%3Csvg width='10' height='10' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M-2,2 l4,-4 M0,10 l10,-10 M8,12 l4,-4' stroke='%23000' stroke-width='1'/%3E%3C/svg%3E\")";
export const HATCH_SIZE = '10px 10px';

/* The boards a solver can keep: green, brown wood, the white-and-grey
   sheet, and the classic printed diagram with hatched dark squares. The
   square colours here are the same literals as .board-theme-* in index.css,
   duplicated on purpose so the menu swatch and the board cannot drift apart
   silently. `hatched` boards draw HATCH_IMAGE over their dark squares. */
export const BOARD_THEMES: { value: BoardTheme; label: string; light: string; dark: string; hatched?: boolean }[] = [
  { value: 'green', label: 'Green', light: '#edeed1', dark: '#779952' },
  { value: 'wood', label: 'Wood', light: '#f0d9b5', dark: '#b58863' },
  { value: 'paper', label: 'Paper', light: '#ffffff', dark: '#d4d4d4' },
  { value: 'classic', label: 'Classic', light: '#ffffff', dark: '#ffffff', hatched: true },
];

/* The piece sets, chosen apart from the board, under their own names (not
   "chess.com style" and the like — the user's call): mpchess, the Cburnett
   set lichess uses, the Good Companion set the WFCC solving sheets and The
   Problemist's Linares diagrams are drawn in, Merida (the set most problem
   diagrams are printed in) and Alpha. */
export const PIECE_SETS: { value: PieceSet; label: string }[] = [
  { value: 'mpchess', label: 'mpchess' },
  { value: 'cburnett', label: 'Cburnett' },
  { value: 'companion', label: 'Good Companion' },
  { value: 'merida', label: 'Merida' },
  { value: 'alpha', label: 'Alpha' },
];

/* Served from public/pieces/<set>/<wK>.svg; null keeps the library's
   built-in Cburnett set (public/pieces/cburnett holds only the knight the
   menu shows as its sample). */
export const PIECE_SET_DIR: Record<PieceSet, string | null> = {
  mpchess: 'mpchess',
  cburnett: null,
  companion: 'companion',
  merida: 'merida',
  alpha: 'alpha',
};

/* The three presets: a board and its piece set as a unit, which is how the
   menu offered them before the two could be chosen apart. Picking one sets
   both; either can then be changed on its own. A solver who never picked a
   piece set keeps the one their board came with, so nobody's board changed
   when the choice was split. */
export const BOARD_PRESETS: { value: BoardTheme; label: string; pieces: PieceSet }[] = [
  { value: 'green', label: 'Green', pieces: 'mpchess' },
  { value: 'wood', label: 'Wood', pieces: 'cburnett' },
  { value: 'paper', label: 'Paper', pieces: 'companion' },
];
const PIECES_WITH_BOARD: Record<BoardTheme, PieceSet> = {
  green: 'mpchess',
  wood: 'cburnett',
  paper: 'companion',
  classic: 'merida',
};

const STORAGE_KEY = 'cp-board-theme';
const PIECES_KEY = 'cp-piece-set';

export function loadBoardTheme(): BoardTheme {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    if (BOARD_THEMES.some(t => t.value === v)) return v as BoardTheme;
  } catch { /* ignore */ }
  return 'green';
}

export function saveBoardTheme(theme: BoardTheme): void {
  try { localStorage.setItem(STORAGE_KEY, theme); } catch { /* ignore */ }
}

export function loadPieceSet(): PieceSet {
  try {
    const v = localStorage.getItem(PIECES_KEY);
    if (PIECE_SETS.some(s => s.value === v)) return v as PieceSet;
  } catch { /* ignore */ }
  return PIECES_WITH_BOARD[loadBoardTheme()];
}

export function savePieceSet(set: PieceSet): void {
  try { localStorage.setItem(PIECES_KEY, set); } catch { /* ignore */ }
}

/* Board size on the wide (PC) layout, in px, set by dragging the board's
   corner. null = never dragged: the layout's own formula decides. */
const SIZE_KEY = 'cp-board-size';
export function loadBoardSize(): number | null {
  try {
    const n = Number(localStorage.getItem(SIZE_KEY));
    return Number.isFinite(n) && n >= 200 ? n : null;
  } catch { return null; }
}
export function saveBoardSize(px: number): void {
  try { localStorage.setItem(SIZE_KEY, String(Math.round(px))); } catch { /* ignore */ }
}

/* The problem page's ground: the black page (the design's own), or the
   same page on the white floor the rest of the site uses. Only the problem
   page differs; the home page and the sub-pages are light either way. */
export type PageTheme = 'dark' | 'light';
export const PAGE_THEMES: { value: PageTheme; label: string; light: string; dark: string }[] = [
  { value: 'dark', label: 'Dark', light: '#0d0d0b', dark: '#0d0d0b' },
  { value: 'light', label: 'Light', light: '#fafaf6', dark: '#fafaf6' },
];
const PAGE_KEY = 'cp-page-theme';
export function loadPageTheme(): PageTheme {
  try {
    const v = localStorage.getItem(PAGE_KEY);
    if (v === 'dark' || v === 'light') return v;
  } catch { /* ignore */ }
  return 'dark';
}
export function savePageTheme(theme: PageTheme): void {
  try { localStorage.setItem(PAGE_KEY, theme); } catch { /* ignore */ }
}
