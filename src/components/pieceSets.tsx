import type { CustomPieces } from 'react-chessboard/dist/chessboard/types';
import type { BoardTheme } from '../types';
import { BOARD_THEME_PIECES } from '../utils/boardTheme';

/* One customPieces object per set, built once: the library redraws every
   piece when the object's identity changes. Sets are plain <img>s from
   public/pieces/<set>/; draggable={false} keeps the browser's own image
   drag out of the library's. */
const PIECE_CODES = ['wK', 'wQ', 'wR', 'wB', 'wN', 'wP', 'bK', 'bQ', 'bR', 'bB', 'bN', 'bP'] as const;
const pieceSetCache = new Map<string, CustomPieces>();
export function customPiecesFor(theme: BoardTheme): CustomPieces | undefined {
  const set = BOARD_THEME_PIECES[theme];
  if (!set) return undefined;
  let pieces = pieceSetCache.get(set);
  if (!pieces) {
    pieces = {};
    for (const code of PIECE_CODES) {
      const src = `/pieces/${set}/${code}.svg`;
      // Sized by the square it sits in (min/max 100%), with squareWidth only
      // as the fallback where there is no sized container (the drag layer,
      // the promotion picker). The library's squareWidth was seen lagging a
      // resize now and then, leaving pieces small on a board grown large.
      pieces[code] = ({ squareWidth }) => (
        <img src={src} alt="" draggable={false} style={{ width: squareWidth, minWidth: '100%', maxWidth: '100%', height: 'auto', aspectRatio: '1 / 1', display: 'block' }} />
      );
    }
    pieceSetCache.set(set, pieces);
  }
  return pieces;
}

