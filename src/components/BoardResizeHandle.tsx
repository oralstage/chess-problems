import { useRef } from 'react';

/* The corner you drag to resize the board, as on lichess and chess.com.
   Sits at the board's bottom-right; the board is square, so the drag is
   read along whichever axis moved more. onChange fires on every move,
   onCommit once on release (that is when the size is saved). */
export function BoardResizeHandle({ size, min, max, onChange, onCommit }: {
  size: number;
  min: number;
  max: number;
  onChange: (px: number) => void;
  onCommit: () => void;
}) {
  const start = useRef<{ x: number; y: number; size: number } | null>(null);
  return (
    <button
      type="button"
      className="ps-resize"
      aria-label="Resize the board"
      title="Drag to resize the board"
      style={{ touchAction: 'none' }}
      // Cancelling mousedown is what stops the page selecting text while the
      // pointer sweeps across it; cancelling pointerdown alone does not.
      onMouseDown={e => e.preventDefault()}
      onPointerDown={e => {
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        start.current = { x: e.clientX, y: e.clientY, size };
      }}
      onPointerMove={e => {
        if (!start.current) return;
        const d = Math.max(e.clientX - start.current.x, e.clientY - start.current.y);
        onChange(Math.max(min, Math.min(max, Math.round(start.current.size + d))));
      }}
      onPointerUp={e => {
        if (!start.current) return;
        start.current = null;
        e.currentTarget.releasePointerCapture(e.pointerId);
        onCommit();
      }}
      onPointerCancel={() => { start.current = null; }}
    />
  );
}
