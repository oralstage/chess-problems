import { createContext, useContext } from 'react';
import type { BoardTheme } from '../types';

/* The main app provides the saved theme here, and every Board inside it
   follows. The other entry points (/embed, /solve, /make, the analysis
   board) provide nothing, so their boards keep the look their own CSS
   gives them: what a solver sets for themselves must not restyle a diagram
   on somebody else's page or in a link they sent. */
export const BoardThemeContext = createContext<BoardTheme | null>(null);
export function useBoardThemeContext(): BoardTheme | null {
  return useContext(BoardThemeContext);
}

/* The three looks a solver can keep. Each is a pair of square colours and a
   piece set, chosen as a unit: the green board with the chess.com-style
   pieces, the brown board with the Cburnett pieces lichess uses, and the
   white-and-grey sheet with the Good Companion pieces the WFCC solving
   sheets and The Problemist's Linares diagrams are drawn in. The square
   colours here are the same literals as .board-theme-* in index.css,
   duplicated on purpose so the menu swatch and the board cannot drift
   apart silently. */
export const BOARD_THEMES: { value: BoardTheme; label: string; light: string; dark: string }[] = [
  { value: 'green', label: 'Green', light: '#edeed1', dark: '#779952' },
  { value: 'wood', label: 'Wood', light: '#f0d9b5', dark: '#b58863' },
  { value: 'paper', label: 'Paper', light: '#ffffff', dark: '#d4d4d4' },
];

/* Piece set served from public/pieces/<set>/<wK>.svg; null keeps the
   library's built-in Cburnett set. */
export const BOARD_THEME_PIECES: Record<BoardTheme, string | null> = {
  green: 'mpchess',
  wood: null,
  paper: 'companion',
};

const STORAGE_KEY = 'cp-board-theme';

export function loadBoardTheme(): BoardTheme {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    if (v === 'green' || v === 'wood' || v === 'paper') return v;
  } catch { /* ignore */ }
  return 'green';
}

export function saveBoardTheme(theme: BoardTheme): void {
  try { localStorage.setItem(STORAGE_KEY, theme); } catch { /* ignore */ }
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
