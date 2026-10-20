import { useState } from 'react';
import { DotIcon, isPixel } from './DotIcon';

interface HamburgerMenuProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenDailyHistory: () => void;
  onOpenHistory: () => void;
  onOpenBookmarks: () => void;
  onOpenSearch: () => void;
  onOpenRatingSync: () => void;
  onOpenChangelog: () => void;
  onOpenFixes: () => void;
  changelogUnseen: boolean;
  onGoToId: (id: number) => void;
  ratingSyncSeen: boolean;
}

export function HamburgerMenu({
  isOpen, onClose,
  onOpenDailyHistory, onOpenHistory, onOpenBookmarks, onOpenSearch, onOpenRatingSync, onOpenChangelog, onOpenFixes, changelogUnseen, onGoToId,
  ratingSyncSeen,
}: HamburgerMenuProps) {
  const [idInput, setIdInput] = useState('');

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-[var(--ink)]/40"
        onClick={onClose}
      />

      {/* Menu panel — slides from right */}
      <div className="relative w-72 max-w-[80vw] bg-[var(--surface)] h-full border-l-4 border-[var(--ink)] flex flex-col animate-slide-in-right">
        {/* Header */}
        <div className="ps-modal-head px-5 py-4 border-b-2 border-[var(--ink)] flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white">Chess Problem Arcade</h2>
          <button onClick={onClose} className="nb-icon w-8 h-8 shrink-0" aria-label="Close">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto py-2">
          {/* Daily Problems */}
          <button
            onClick={() => {
              onOpenDailyHistory();
              onClose();
            }}
            className="w-full text-left px-5 py-3 text-sm font-bold text-[var(--ink)] hover:bg-[var(--surface-2)] transition-colors flex items-center gap-2"
          >
            {isPixel() ? <DotIcon name="cal" on="currentColor" off="transparent" size={16} /> : (<svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>)}
            Daily Problems
          </button>

          {/* History */}
          <button
            onClick={() => {
              onOpenHistory();
              onClose();
            }}
            className="w-full text-left px-5 py-3 text-sm font-bold text-[var(--ink)] hover:bg-[var(--surface-2)] transition-colors flex items-center gap-2"
          >
            {isPixel() ? <DotIcon name="clock" on="currentColor" off="transparent" size={16} /> : (<svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>)}
            History
          </button>

          {/* Bookmarks */}
          <button
            onClick={() => {
              onOpenBookmarks();
              onClose();
            }}
            className="w-full text-left px-5 py-3 text-sm font-bold text-[var(--ink)] hover:bg-[var(--surface-2)] transition-colors flex items-center gap-2"
          >
            {isPixel() ? <DotIcon name="star" on="currentColor" off="transparent" size={16} /> : (<svg className="w-4 h-4 text-gray-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
            </svg>)}
            Bookmarks
          </button>

          {/* Search by Author */}
          <button
            onClick={() => {
              onOpenSearch();
              onClose();
            }}
            className="w-full text-left px-5 py-3 text-sm font-bold text-[var(--ink)] hover:bg-[var(--surface-2)] transition-colors flex items-center gap-2"
          >
            {isPixel() ? <DotIcon name="lens" on="currentColor" off="transparent" size={16} /> : (<svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>)}
            Search by Author
          </button>

          {/* Rating Sync (Backup / Restore) */}
          <button
            onClick={() => {
              onOpenRatingSync();
              onClose();
            }}
            className="w-full text-left px-5 py-3 text-sm font-bold text-[var(--ink)] hover:bg-[var(--surface-2)] transition-colors flex items-center gap-2"
          >
            {isPixel() ? <DotIcon name="key" on="currentColor" off="transparent" size={16} /> : (<svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
            </svg>)}
            Sync
            {!ratingSyncSeen && (
              <span className="ml-auto text-[10px] font-extrabold uppercase tracking-wider text-[var(--surface)] bg-[var(--bad)] px-1.5 py-0.5 rounded-full">
                New
              </span>
            )}
          </button>

          {/* What's new. It was a button in the home page footer, where it
              sat below everything on the page and was only found by someone
              who had already scrolled to the bottom. Here it is one tap from
              the top of the screen, and it is in reach from a problem page
              too, which the footer never was. */}
          <button
            onClick={() => {
              onOpenChangelog();
              onClose();
            }}
            className="w-full text-left px-5 py-3 text-sm font-bold text-[var(--ink)] hover:bg-[var(--surface-2)] transition-colors flex items-center gap-2"
          >
            {isPixel() ? <DotIcon name="spark" on="currentColor" off="transparent" size={16} /> : (<svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
            </svg>)}
            What's new
            {changelogUnseen && (
              <span className="ml-auto text-[10px] font-extrabold uppercase tracking-wider text-[var(--surface)] bg-[var(--bad)] px-1.5 py-0.5 rounded-full">
                New
              </span>
            )}
          </button>

          {/* Bug fixes: what came of the reports. Next to What's new, never in
              the report sheet itself (see FixesPage). */}
          <button
            onClick={() => {
              onOpenFixes();
              onClose();
            }}
            className="w-full text-left px-5 py-3 text-sm font-bold text-[var(--ink)] hover:bg-[var(--surface-2)] transition-colors flex items-center gap-2"
          >
            {isPixel() ? <DotIcon name="check" on="currentColor" off="transparent" size={16} /> : (<svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>)}
            Bug fixes
          </button>

          <div className="h-0.5 bg-[var(--hairline)] my-2 mx-5" />

          {/* Go to YACPDB ID */}
          <div className="px-5 py-2">
            <label className="text-xs font-medium text-gray-400 dark:text-gray-500 mb-1 block">Go to YACPDB ID</label>
            <form
              className="flex gap-1.5"
              onSubmit={(e) => {
                e.preventDefault();
                const id = parseInt(idInput.replace(/[^0-9]/g, ''));
                if (id > 0) {
                  onGoToId(id);
                  onClose();
                  setIdInput('');
                }
              }}
            >
              <input
                type="text"
                inputMode="numeric"
                value={idInput}
                onChange={(e) => setIdInput(e.target.value)}
                placeholder="e.g. 243207"
                className="nb-input flex-1 min-w-0 px-3.5 py-1.5 text-sm focus:outline-none"
              />
              <button
                type="submit"
                disabled={!idInput.replace(/[^0-9]/g, '')}
                className="nb-btn nb-btn-key px-3 py-1.5 text-sm"
              >
                Go
              </button>
            </form>
          </div>

          <div className="h-0.5 bg-[var(--hairline)] my-2 mx-5" />

        </nav>
      </div>

      <style>{`
        @keyframes slide-in-right {
          from { transform: translateX(100%); }
          to { transform: translateX(0); }
        }
        .animate-slide-in-right {
          animation: slide-in-right 0.2s ease-out;
        }
      `}</style>
    </div>
  );
}
