import { useState } from 'react';
import { MARK_COLORS } from '../utils/boardMarks';

/* The circles and arrows of the analysis board are drawn with the right
   button, which a phone does not have. This is the phone's way in: a pen and
   the same four colours. Shown only where there is no mouse to point with --
   with one, a pen button would read as the only way to draw, and the right
   button is the quicker. */

const NAMES = ['green', 'red', 'blue', 'yellow'];

/* The pen and its colours side by side, always all of them, so the row is the
   same height with the pen in hand or not (in a frame, a row that grew would
   take its height from the board). A colour picks the pen up in that colour;
   the pen puts it down, or picks it up again in the colour last used. Sized in
   em, so it follows the text of whatever row it sits in. */
export function MarkPen({ color, onChange, buttonClass }: {
  color: string | null;
  onChange: (color: string | null) => void;
  buttonClass: string;
}) {
  const [last, setLast] = useState(MARK_COLORS[0]);
  const pick = (c: string) => { setLast(c); onChange(c); };
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4em' }}>
      <button
        className={buttonClass}
        onClick={() => onChange(color ? null : last)}
        aria-pressed={color !== null}
        aria-label={color ? 'Put the pen down' : 'Draw circles and arrows'}
        style={color ? { backgroundColor: 'var(--card-help)' } : undefined}
      >
        <svg viewBox="0 0 20 20" fill="currentColor" style={{ width: '1.15em', height: '1.15em', display: 'block' }} aria-hidden="true">
          <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
        </svg>
      </button>
      {MARK_COLORS.map((c, i) => (
        <button
          key={c}
          onClick={() => pick(c)}
          aria-label={`Draw in ${NAMES[i]}`}
          aria-pressed={color === c}
          style={{
            width: '1.5em', height: '1.5em', borderRadius: '50%', padding: 0,
            background: c, border: 'none', cursor: 'pointer',
            boxShadow: color === c ? '0 0 0 2px var(--surface), 0 0 0 4px var(--ink)' : 'none',
            opacity: color && color !== c ? 0.45 : 1,
          }}
        />
      ))}
    </span>
  );
}
