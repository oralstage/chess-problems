import type { ComponentProps } from 'react';
import { Chessboard } from 'react-chessboard';
import { BOARD_THEMES, HATCH_IMAGE, HATCH_SIZE, useBoardThemeContext } from '../utils/boardTheme';
import { customPiecesFor } from './pieceSets';

const PAPER_NOTATION = { color: '#000' };

/* react-chessboard in the saved theme. For the still boards — the home
   page's daily, the guides, the thumbnails in the lists — which draw the
   library directly rather than through Board. Square colours are passed as
   literals, so no wrapper class is needed; the coordinates go black on the
   paper board, where the library's own choice (each square's opposite
   colour) is unreadable on white and grey. Outside the main app there is
   no context and this is the plain green board. The classic board hatches
   its dark squares, and its pieces get the white halo of index.css's
   .board-theme-classic, so it is wrapped in a box of that class — one that
   takes no layout of its own (display: contents). */
export function ThemedChessboard(props: ComponentProps<typeof Chessboard>) {
  const chosen = useBoardThemeContext();
  const theme = chosen?.board ?? 'green';
  const colours = BOARD_THEMES.find(t => t.value === theme) ?? BOARD_THEMES[0];
  const board = (
    <Chessboard
      {...props}
      customDarkSquareStyle={colours.hatched
        ? { backgroundColor: colours.dark, backgroundImage: HATCH_IMAGE, backgroundSize: HATCH_SIZE }
        : { backgroundColor: colours.dark }}
      customLightSquareStyle={{ backgroundColor: colours.light }}
      customPieces={chosen ? customPiecesFor(chosen.pieces) : undefined}
      customNotationStyle={theme === 'paper' || theme === 'classic' ? PAPER_NOTATION : props.customNotationStyle}
    />
  );
  return colours.hatched ? <div className="contents board-theme-classic">{board}</div> : board;
}
