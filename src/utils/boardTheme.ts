import type { BoardTheme } from '../types';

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
