import { useEffect, useState } from 'react';

/** The lists of diagrams (event sets, History, Bookmarks, Daily, Search):
    as many across as fit at about 210px a cell — two on a phone, up to five
    on a wide screen, so a PC does not get a phone-width column in the middle
    of empty space. The board takes a pixel width, so it is measured off the
    column rather than left to CSS.

    `maxContainer` is the page's own max-width, `pagePadding` the horizontal
    padding inside it. Cells sit edge to edge (the dividers are their borders),
    each with 8px of padding a side. */
export function useTileGrid(maxContainer: number, pagePadding = 32) {
  const [viewportWidth, setViewportWidth] = useState(() => window.innerWidth);
  useEffect(() => {
    const onResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const contentWidth = Math.min(viewportWidth, maxContainer) - pagePadding;
  const columns = viewportWidth < 640 ? 2 : Math.max(3, Math.min(5, Math.floor(contentWidth / 210)));
  const boardSize = Math.max(80, Math.floor((contentWidth - 1 - 16 * columns) / columns));
  return { columns, boardSize };
}
