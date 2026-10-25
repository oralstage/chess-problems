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
      // Sized by --sq, the square size Board.tsx writes on its wrapper, so the
      // size is a live CSS value and follows a resize whether or not the
      // library re-renders this piece (it was seen not to, after Home and
      // back, leaving pieces small on a board grown large). maxWidth: none
      // undoes Tailwind's img { max-width: 100% }, which clamped the image to
      // the library's own (then stale) square box. The library's squareWidth
      // is only the fallback where no wrapper sets --sq (the still boards
      // drawn through ThemedChessboard).
      pieces[code] = ({ squareWidth }) => (
        <img src={src} alt="" draggable={false} style={{ width: `var(--sq, ${squareWidth}px)`, height: `var(--sq, ${squareWidth}px)`, maxWidth: 'none', display: 'block' }} />
      );
    }
    pieceSetCache.set(set, pieces);
  }
  return pieces;
}

