// pixel-redesign: paste into the browser console (or javascript_tool) on any
// screen of `npm run dev`. Lists visible text that is not in the pixel face
// (Geist is allowed only inside <p>/<li>, Doto only for the LED numbers), text
// whose colour is too close to its background (contrast < 2.5), and anything
// still drawn with rounded corners. Open folded <details> first if you want
// them checked: document.querySelectorAll('details').forEach(d => d.open = true)
(() => {
  const parse = (c) => { const m = c.match(/[\d.]+/g) || [0, 0, 0, 0]; return [+m[0], +m[1], +m[2], m[3] === undefined ? 1 : +m[3]]; };
  const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const bgOf = (e) => { while (e) { const c = parse(getComputedStyle(e).backgroundColor); if (c[3] > 0.5) return c; e = e.parentElement; } return [250, 250, 246, 1]; };
  const font = [], low = [], round = [];
  for (const e of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(e);
    if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.5) continue;
    const r = e.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    const own = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    const isInput = e.tagName === 'INPUT' || e.tagName === 'TEXTAREA';
    if (own || isInput) {
      const f = cs.fontFamily.split(',')[0].replace(/"/g, '').trim();
      const prose = !!e.closest('p,li');
      if (!(f === 'Geist Pixel' || f === 'Doto' || (prose && f === 'Geist'))) font.push(`${f} | ${(e.textContent || e.placeholder || '').trim().slice(0, 30)}`);
      if (own) {
        const fc = parse(cs.color), bc = bgOf(e);
        const L1 = lum(fc), L2 = lum(bc);
        const ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
        if (ratio < 2.5 && fc[3] > 0.3) low.push(`${ratio.toFixed(1)} | ${e.textContent.trim().slice(0, 30)}`);
      }
    }
    if ((parseFloat(cs.borderTopLeftRadius) || 0) > 0) round.push(`${e.tagName}.${String(e.className).slice(0, 30)}`);
  }
  return { font: [...new Set(font)], lowContrast: [...new Set(low)], rounded: [...new Set(round)] };
})();
