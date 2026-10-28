import { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import { Chessboard } from 'react-chessboard';
import type { PromotionPieceOption } from 'react-chessboard/dist/chessboard/types';
import { Chess } from 'chess.js';
import { pieceAt } from '../utils/freeBoard';
import { MARK_COLORS } from '../utils/boardMarks';
import type { BoardTheme } from '../types';
import { useBoardThemeContext } from '../utils/boardTheme';
import { customPiecesFor } from './pieceSets';

interface BoardProps {
  fen: string;
  onPieceDrop: (sourceSquare: string, targetSquare: string, piece: string) => boolean;
  lastMove?: { from: string; to: string } | null;
  disabled?: boolean;
  orientation?: 'white' | 'black';
  width?: number;
  feedbackSquare?: string | null;
  feedbackType?: 'correct' | 'incorrect' | null;
  hintSquares?: string[] | null; // [fromSquare, ...toSquares]
  arrows?: [string, string, string?][] | null;
  allowAnyColor?: boolean; // Allow moving pieces of either color (retro problems)
  /** Analysis board: any piece to any square, no legality, no promotion —
      the behaviour of a physical pocket set. */
  freeMove?: boolean;
  /** Setting a position up rather than playing one: the square goes to the
      caller and the board decides nothing. What a tap means then depends on
      the tool in the caller's hand — put a man down, take one off — which is
      not something the board can know. */
  onSquareTool?: (square: string) => void;
  boardTheme?: BoardTheme; // overrides the app-wide setting (BoardThemeContext); unset outside the main app = green, no piece swap
  /** Bumped to clear the analysis board's circles and arrows when the
      position does not change -- Reset pressed with nothing moved. */
  marksReset?: number;
  /** The pen on a touch screen (see MarkPen): while it holds a colour, a tap
      rings a square and a stroke draws an arrow, in that colour, and the men
      stay where they are. Null or absent, the board moves men. */
  penColor?: string | null;
}

/* The marks a reader draws on the analysis board, in lichess's four brushes
   and picked the way lichess picks them: the plain right button is green,
   Shift (or Ctrl) red, Alt (or Cmd) blue, Shift and Alt together yellow. */
function markColor(e: { shiftKey: boolean; ctrlKey: boolean; altKey: boolean; metaKey: boolean }): string {
  const a = e.shiftKey || e.ctrlKey;
  const b = e.altKey || e.metaKey;
  return MARK_COLORS[(a ? 1 : 0) + (b ? 2 : 0)];
}
type Mark = { from: string; to: string; color: string }; // from === to is a circle
/** A mark drawn again in its own colour comes off; in another, it changes colour. */
function toggleMark(marks: Mark[], m: Mark): Mark[] {
  const i = marks.findIndex(x => x.from === m.from && x.to === m.to);
  if (i < 0) return [...marks, m];
  if (marks[i].color === m.color) return marks.filter((_, j) => j !== i);
  return marks.map((x, j) => j === i ? m : x);
}
// One array for the life of the module: the library redraws its arrows
// whenever customArrows changes identity.
const NO_ARROWS: [string, string, string?][] = [];

const BOARD_THEME_CLASS: Record<BoardTheme, string> = {
  green: '',   // no class: the page's own --board-l / --board-d apply (index.css, embed.css, sober.css)
  wood: 'board-theme-wood',
  paper: 'board-theme-paper',
  classic: 'board-theme-classic',
};

export function Board({ fen, onPieceDrop, lastMove, disabled, orientation = 'white', width, feedbackSquare, feedbackType, hintSquares, arrows, allowAnyColor, freeMove, onSquareTool, boardTheme: boardThemeProp, marksReset, penColor }: BoardProps) {
  const look = useBoardThemeContext();
  const boardTheme: BoardTheme = boardThemeProp ?? look?.board ?? 'green';
  // Pieces follow the setting only where one is kept (the main app). The
  // embed, /solve, /make and the analysis pages have none and keep the
  // library's own Cburnett pieces.
  const themePieces = look ? customPiecesFor(look.pieces) : undefined;
  const [selectedSquare, setSelectedSquare] = useState<string | null>(null);
  // A selection made in one mode must not survive into the other: entering the
  // analysis board with a piece still selected would turn the first tap into
  // an unintended (and there, unchecked) move.
  useEffect(() => { setSelectedSquare(null); }, [freeMove]);
  /* Circles and arrows drawn with the right button on the analysis board, as
     on lichess: right-click a square to ring it, right-drag for an arrow,
     the same mark again to take it off. Any left press -- a move included --
     clears the lot, and so does a new position (Reset, Back to solving).
     Drawn here rather than by the library, whose arrows come in one colour
     and come off when drawn again in another. */
  const [marks, setMarks] = useState<Mark[]>([]);
  const [drawing, setDrawing] = useState<Mark | null>(null);
  const drawingRef = useRef<Mark | null>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  useEffect(() => { setMarks([]); setDrawing(null); drawingRef.current = null; }, [fen, freeMove, marksReset]);
  const [promotionMove, setPromotionMove] = useState<{ from: string; to: string } | null>(null);
  // A drag promotion is first applied by handlePromotionPieceSelect. The
  // chessboard library then calls onPieceDrop to finish its own dialog flow;
  // remember that result so the move is not submitted a second time.
  const completedDragPromotionRef = useRef<{
    from: string;
    to: string;
    accepted: boolean;
  } | null>(null);
  const boardWidth = width || 400;

  // Feedback icon position (absolute inside the board container)
  const iconPos = useMemo(() => {
    if (!feedbackSquare || !feedbackType) return null;
    const sqSize = boardWidth / 8;
    const col = feedbackSquare.charCodeAt(0) - 97;
    const row = parseInt(feedbackSquare[1]) - 1;
    const x = orientation === 'white'
      ? col * sqSize + sqSize - 10
      : (7 - col) * sqSize + sqSize - 10;
    const y = orientation === 'white'
      ? (7 - row) * sqSize + 2
      : row * sqSize + 2;
    return { x, y };
  }, [feedbackSquare, feedbackType, orientation, boardWidth]);

  const isPromotionMove = useCallback((from: string, to: string): boolean => {
    if (freeMove) {
      // chess.js can't parse free positions; read the pawn straight off the FEN.
      const piece = pieceAt(fen, from);
      return (piece === 'P' && to[1] === '8') || (piece === 'p' && to[1] === '1');
    }
    try {
      const chess = new Chess(fen);
      const piece = chess.get(from as never);
      if (!piece || piece.type !== 'p') return false;
      const targetRank = to[1];
      return (piece.color === 'w' && targetRank === '8') || (piece.color === 'b' && targetRank === '1');
    } catch {
      return false;
    }
  }, [fen, freeMove]);

  const legalMoves = useMemo(() => {
    if (!selectedSquare || freeMove) return [];
    try {
      const chess = new Chess(fen);
      const piece = chess.get(selectedSquare as never);
      // If allowAnyColor and piece color != current turn, flip FEN turn to compute legal moves
      if (allowAnyColor && piece && piece.color !== chess.turn()) {
        const flipped = fen.replace(/ [wb] /, chess.turn() === 'w' ? ' b ' : ' w ');
        const chess2 = new Chess(flipped);
        return chess2.moves({ square: selectedSquare as never, verbose: true });
      }
      return chess.moves({ square: selectedSquare as never, verbose: true });
    } catch {
      return [];
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fen, selectedSquare, allowAnyColor, freeMove]);

  const customSquareStyles = useMemo(() => {
    const styles: Record<string, React.CSSProperties> = {};
    if (lastMove) {
      styles[lastMove.from] = { backgroundColor: 'rgba(255, 255, 0, 0.3)' };
      styles[lastMove.to] = { backgroundColor: 'rgba(255, 255, 0, 0.4)' };
    }
    // The green wash goes on only while the tick is marking the move that was
    // just played. A selfmate finishes on the opponent's move, so the tick
    // stays behind on the solver's own square while lastMove has moved on —
    // painting both would light three squares at once and bury which one was
    // last. There the tick carries the mark alone and the yellow keeps the
    // last move to itself.
    if (feedbackSquare && feedbackType === 'correct' && lastMove?.to === feedbackSquare) {
      styles[feedbackSquare] = {
        ...styles[feedbackSquare],
        backgroundColor: 'var(--mark-ok)',
      };
    } else if (feedbackSquare && feedbackType === 'incorrect') {
      styles[feedbackSquare] = {
        ...styles[feedbackSquare],
        backgroundColor: 'var(--mark-bad)',
      };
    }
    // Hint highlighting
    if (hintSquares && hintSquares.length > 0) {
      const [hintFrom, ...hintTos] = hintSquares;
      // Highlight the piece to move with a blue ring
      styles[hintFrom] = {
        ...styles[hintFrom],
        backgroundColor: 'var(--hint-from, rgba(59, 130, 246, 0.4))',
        boxShadow: 'inset 0 0 0 3px var(--hint-ring, rgba(59, 130, 246, 0.8))',
      };
      // Show destination dots
      for (const sq of hintTos) {
        styles[sq] = {
          ...styles[sq],
          background: 'var(--hint-dot, radial-gradient(circle, rgba(59, 130, 246, 0.5) 25%, transparent 25%))',
        };
      }
    }
    if (selectedSquare) {
      styles[selectedSquare] = { ...styles[selectedSquare], backgroundColor: 'var(--select-fill, rgba(20, 85, 200, 0.4))' };
      for (const move of legalMoves) {
        if (move.captured) {
          // Capture target: ring around the piece
          styles[move.to] = {
            ...styles[move.to],
            background: `radial-gradient(circle, transparent 60%, rgba(0,0,0,0.2) 60%, rgba(0,0,0,0.2) 80%, transparent 80%)`,
          };
        } else {
          // Empty square: center dot
          styles[move.to] = {
            ...styles[move.to],
            background: `radial-gradient(circle, rgba(0,0,0,0.2) 25%, transparent 25%)`,
          };
        }
      }
    }
    return styles;
  }, [lastMove, selectedSquare, legalMoves, feedbackType, feedbackSquare, hintSquares]);

  const pen = freeMove && penColor ? penColor : null;

  const handleSquareClick = useCallback((square: string) => {
    if (disabled) return;
    // The pen is in hand: the tap drew, it did not pick a man up.
    if (pen) return;

    // Being set up, not played: the tap is the caller's to interpret.
    if (onSquareTool) { onSquareTool(square); return; }

    // Free movement: tap any occupied square, tap any destination. The FEN can
    // be unreachable by the rules, so chess.js never parses it here.
    if (freeMove) {
      if (selectedSquare) {
        if (square !== selectedSquare) {
          if (isPromotionMove(selectedSquare, square)) {
            setPromotionMove({ from: selectedSquare, to: square });
          } else {
            onPieceDrop(selectedSquare, square, 'wP');
          }
        }
        setSelectedSquare(null);
      } else {
        setSelectedSquare(pieceAt(fen, square) ? square : null);
      }
      return;
    }

    if (selectedSquare) {
      const isLegalTarget = legalMoves.some(m => m.to === square);
      if (isLegalTarget) {
        if (isPromotionMove(selectedSquare, square)) {
          setPromotionMove({ from: selectedSquare, to: square });
          setSelectedSquare(null);
          return;
        }
        try {
          const chess = new Chess(fen);
          const piece = chess.get(selectedSquare as never);
          const pieceStr = piece ? (piece.color === 'w' ? 'w' : 'b') + piece.type.toUpperCase() : 'wP';
          onPieceDrop(selectedSquare, square, pieceStr);
        } catch {
          onPieceDrop(selectedSquare, square, 'wP');
        }
        setSelectedSquare(null);
        return;
      }
    }

    try {
      const chess = new Chess(fen);
      const piece = chess.get(square as never);
      if (piece && (piece.color === chess.turn() || allowAnyColor)) {
        setSelectedSquare(square === selectedSquare ? null : square);
      } else {
        setSelectedSquare(null);
      }
    } catch {
      setSelectedSquare(null);
    }
  }, [disabled, selectedSquare, legalMoves, fen, onPieceDrop, allowAnyColor, isPromotionMove, freeMove, onSquareTool, pen]);

  const handlePieceDrop = useCallback((source: string, target: string, piece: string) => {
    setSelectedSquare(null);

    const completedPromotion = completedDragPromotionRef.current;
    if (
      completedPromotion
      && completedPromotion.from === source
      && completedPromotion.to === target
    ) {
      completedDragPromotionRef.current = null;
      return completedPromotion.accepted;
    }

    if (isPromotionMove(source, target)) {
      setPromotionMove({ from: source, to: target });
      return true; // Accept visually, wait for promotion selection
    }
    return onPieceDrop(source, target, piece);
  }, [onPieceDrop, isPromotionMove]);

  const handlePromotionPieceSelect = useCallback((piece?: PromotionPieceOption, from?: string, to?: string) => {
    const src = from || promotionMove?.from;
    const tgt = to || promotionMove?.to;
    setPromotionMove(null);
    if (!piece || !src || !tgt) return false;

    // piece is like 'wQ', 'wR', 'wB', 'wN'. Submit the move exactly once.
    const accepted = onPieceDrop(src, tgt, piece);

    if (promotionMove) {
      // Click-to-move opened the dialog through our controlled props. Returning
      // false prevents react-chessboard from trying a second move without a
      // promoteFromSquare; the external FEN update displays accepted moves.
      return false;
    }

    // Drag-to-move opened react-chessboard's internal dialog. Let it complete
    // its cleanup, while handlePieceDrop consumes this result instead of
    // reopening the promotion dialog or submitting the move again.
    completedDragPromotionRef.current = { from: src, to: tgt, accepted };
    return true;
  }, [onPieceDrop, promotionMove]);

  const handlePieceDragBegin = useCallback(() => {
    setSelectedSquare(null);
  }, []);

  const isDraggablePiece = useCallback(({ piece }: { piece: string }) => {
    if (disabled) return false;
    if (freeMove || allowAnyColor) return true;
    // Default: only current turn's pieces
    try {
      const chess = new Chess(fen);
      const color = piece[0] === 'w' ? 'w' : 'b';
      return color === chess.turn();
    } catch {
      return true;
    }
  }, [disabled, allowAnyColor, freeMove, fen]);

  const squareAt = useCallback((clientX: number, clientY: number): string | null => {
    const r = boardRef.current?.getBoundingClientRect();
    if (!r) return null;
    const col = Math.floor((clientX - r.left) / (r.width / 8));
    const row = Math.floor((clientY - r.top) / (r.height / 8));
    if (col < 0 || col > 7 || row < 0 || row > 7) return null;
    const file = orientation === 'white' ? col : 7 - col;
    const rank = orientation === 'white' ? 7 - row : row;
    return String.fromCharCode(97 + file) + (rank + 1);
  }, [orientation]);

  const handleMarkDown = useCallback((e: React.MouseEvent) => {
    if (!freeMove) return;
    // A tap with the pen also arrives as a left press once the finger lifts;
    // it is the drawing, not the clearing.
    if (e.button === 0) { if (!pen) setMarks([]); return; }
    if (e.button !== 2) return;
    const sq = squareAt(e.clientX, e.clientY);
    if (!sq) return;
    const m = { from: sq, to: sq, color: markColor(e) };
    drawingRef.current = m;
    setDrawing(m);
  }, [freeMove, squareAt, pen]);

  const handleMarkMove = useCallback((e: React.MouseEvent) => {
    const d = drawingRef.current;
    if (!d) return;
    const sq = squareAt(e.clientX, e.clientY);
    if (!sq || sq === d.to) return;
    const m = { ...d, to: sq };
    drawingRef.current = m;
    setDrawing(m);
  }, [squareAt]);

  // Let go anywhere -- off the board too -- and the mark is made. Listened
  // for the whole time the board is free, not from the press on: a click is
  // over before a listener added after the press's render would be there.
  useEffect(() => {
    if (!freeMove) return;
    const up = (e: MouseEvent) => {
      if (e.button !== 2) return;
      const d = drawingRef.current;
      drawingRef.current = null;
      setDrawing(null);
      if (d) setMarks(prev => toggleMark(prev, d));
    };
    window.addEventListener('mouseup', up);
    return () => window.removeEventListener('mouseup', up);
  }, [freeMove]);

  /* The pen: a finger (or the mouse, or a stylus) down on a square starts a
     mark in the pen's colour, moving it to another square makes it an arrow,
     lifting it makes the mark. The pointer is captured so the stroke keeps
     coming here when it runs off the board. */
  const handlePenDown = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (!pen || e.button !== 0) return;
    const sq = squareAt(e.clientX, e.clientY);
    if (!sq) return;
    e.preventDefault();
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* the pointer is already gone */ }
    const m = { from: sq, to: sq, color: pen };
    drawingRef.current = m;
    setDrawing(m);
  }, [pen, squareAt]);

  const handlePenMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const d = drawingRef.current;
    if (!pen || !d) return;
    const sq = squareAt(e.clientX, e.clientY);
    if (!sq || sq === d.to) return;
    const m = { ...d, to: sq };
    drawingRef.current = m;
    setDrawing(m);
  }, [pen, squareAt]);

  const handlePenUp = useCallback(() => {
    const d = drawingRef.current;
    if (!pen || !d) return;
    drawingRef.current = null;
    setDrawing(null);
    setMarks(prev => toggleMark(prev, d));
  }, [pen]);

  // Which way the 2x2 picker opens out from the promotion square. It is always
  // anchored with that square as one of its four cells, on the side that keeps
  // the whole block on the board — otherwise an a-file promotion hangs off the
  // edge and an eighth-rank one sits half over the header.
  const promotionAnchor = useMemo(() => {
    if (!promotionMove) return '';
    const file = promotionMove.to.charCodeAt(0) - 97;
    const rank = parseInt(promotionMove.to[1], 10);
    const col = orientation === 'white' ? file : 7 - file;
    const row = orientation === 'white' ? 8 - rank : rank - 1;
    return `${row <= 6 ? '' : 'cp-promo-up'} ${col <= 6 ? '' : 'cp-promo-left'}`;
  }, [promotionMove, orientation]);

  return (
    <div
      ref={boardRef}
      className={`relative board-sq ${BOARD_THEME_CLASS[boardTheme]} ${freeMove ? 'board-analysis' : ''} ${promotionAnchor}`}
      onMouseDownCapture={freeMove ? handleMarkDown : undefined}
      onMouseMove={freeMove ? handleMarkMove : undefined}
      onContextMenu={freeMove ? e => e.preventDefault() : undefined}
      onPointerDownCapture={pen ? handlePenDown : undefined}
      onPointerMove={pen ? handlePenMove : undefined}
      onPointerUp={pen ? handlePenUp : undefined}
      onPointerCancel={pen ? handlePenUp : undefined}
      // With the pen, a stroke across the board draws rather than scrolls.
      style={{ touchAction: pen ? 'none' : 'manipulation', ['--sq' as string]: `${boardWidth / 8}px` } as React.CSSProperties}
    >
      <Chessboard
        // Mounted afresh when free movement starts or ends. The library
        // works out whether a piece can be dragged inside each piece's drag
        // hook, and redoes that only when the piece, its square or the
        // position changes -- not when isDraggablePiece does. Entering the
        // analysis board on an untouched position left the other colour's
        // men undraggable until some drag refreshed them (Andrii's report,
        // 2026-10-28); clicking to move was never affected.
        key={freeMove ? 'free' : 'play'}
        position={fen}
        onPieceDrop={handlePieceDrop}
        onSquareClick={handleSquareClick}
        onPieceDragBegin={handlePieceDragBegin}
        onPromotionPieceSelect={handlePromotionPieceSelect}
        promotionToSquare={promotionMove?.to as never}
        showPromotionDialog={!!promotionMove}
        // Never let the library open the picker off its own state: a dragged
        // promotion would then bypass promotionMove, and the anchor above would
        // have nothing to work from. Refusing here sends the drop through
        // onPieceDrop, so drag and click both arrive at handlePieceDrop.
        onPromotionCheck={() => false}
        promotionDialogVariant="vertical"
        boardWidth={boardWidth}
        boardOrientation={orientation}
        customSquareStyles={customSquareStyles}
        customDarkSquareStyle={{ backgroundColor: 'var(--board-d)' }}
        customLightSquareStyle={{ backgroundColor: 'var(--board-l)' }}
        customPieces={themePieces}
        customArrows={(freeMove ? NO_ARROWS : arrows) as never}
        areArrowsAllowed={!freeMove}
        arePiecesDraggable={!disabled && !pen}
        isDraggablePiece={isDraggablePiece}
        animationDuration={200}
      />
      {disabled && (
        <div className="absolute inset-0 cursor-not-allowed" />
      )}
      {freeMove && (marks.length > 0 || drawing) && (
        <svg
          className="absolute inset-0 pointer-events-none"
          width={boardWidth}
          height={boardWidth}
          style={{ zIndex: 10 }}
        >
          {[...marks, ...(drawing ? [drawing] : [])].map((m, i) => {
            const size = boardWidth / 8;
            const centre = (sq: string) => {
              const file = sq.charCodeAt(0) - 97;
              const rank = parseInt(sq[1], 10) - 1;
              const col = orientation === 'white' ? file : 7 - file;
              const row = orientation === 'white' ? 7 - rank : rank;
              return [(col + 0.5) * size, (row + 0.5) * size];
            };
            const [x1, y1] = centre(m.from);
            if (m.from === m.to) {
              return (
                <circle key={i} cx={x1} cy={y1} r={size * 0.46}
                  fill="none" stroke={m.color} strokeWidth={size / 16} opacity={0.8} />
              );
            }
            // Lichess's proportions: a shaft a sixth of a square wide, a head
            // half a square long, its point on the centre of the square.
            const [x2, y2] = centre(m.to);
            const len = Math.hypot(x2 - x1, y2 - y1);
            const ux = (x2 - x1) / len, uy = (y2 - y1) / len;
            const head = size * 0.47, half = size * 0.31;
            const bx = x2 - ux * head, by = y2 - uy * head;
            return (
              <g key={i} opacity={0.8}>
                <line x1={x1} y1={y1} x2={bx} y2={by} stroke={m.color} strokeWidth={size * 0.16} />
                <polygon fill={m.color}
                  points={`${x2},${y2} ${bx - uy * half},${by + ux * half} ${bx + uy * half},${by - ux * half}`} />
              </g>
            );
          })}
        </svg>
      )}
      {iconPos && feedbackType && (
        <div
          className="absolute pointer-events-none"
          style={{ left: iconPos.x, top: iconPos.y, zIndex: 50 }}
        >
          {feedbackType === 'correct' ? (
            <div className="w-5 h-5 rounded-full border-2 border-white shadow flex items-center justify-center" style={{ background: 'var(--mark-ok-solid)' }}>
              <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </div>
          ) : (
            <div className="w-5 h-5 rounded-full bg-[var(--bad)] border-2 border-white shadow flex items-center justify-center">
              <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
