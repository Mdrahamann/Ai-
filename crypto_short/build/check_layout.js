// Layout check: every 0.25 s, find visible elements outside the platform safe area (x 100..900, y 200..1600),
// text smaller than a phone-readable size, and text that overlaps other text or the captions.
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const browser = await chromium.launch(); const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  await page.goto('file://' + path.resolve(__dirname, '..', 'project', 'index.html')); await page.evaluate(() => window.ready);
  const dur = await page.evaluate(() => window.DURATION); const MINFONT = +(process.argv[2] || 28);
  const issues = new Map(); let samples = 0;
  for (let t = 0; t <= dur; t += 0.25) {
    samples++;
    const r = await page.evaluate((t) => {
      window.renderAt(t); const out = { safe: [], small: [], overlap: [] }; const vis = [];
      const eff = (e) => { let o = 1; for (let n = e; n && n.nodeType === 1; n = n.parentNode) { const v = parseFloat(getComputedStyle(n).opacity); if (!isNaN(v)) o *= v; } return o; };
      const els = [...document.querySelectorAll('#art text, #art rect, #art path, #art circle, #captionText')];
      for (const e of els) {
        if (e.closest('defs') || e.closest('use')) continue;
        const o = eff(e); if (o < 0.12) continue; const b = e.getBoundingClientRect(); if (b.width < 1 || b.height < 1) continue;
        const name = e.tagName === 'text' ? 'text "' + e.textContent.slice(0, 22) + '"' : e.tagName + (e.getAttribute('fill') ? ' ' + e.getAttribute('fill') : '');
        const full = b.width > 1070 && b.height > 1900; if (full) continue;          // the background
        if (b.left < 98 || b.right > 902 || b.top < 198 || b.bottom > 1602) out.safe.push([name, Math.round(b.left), Math.round(b.top), Math.round(b.right), Math.round(b.bottom), o.toFixed(2)]);
        if (e.tagName === 'text' && o > 0.3 && e.textContent.trim()) {
          const fs = parseFloat(getComputedStyle(e).fontSize) * (e.getScreenCTM() ? Math.hypot(e.getScreenCTM().a, e.getScreenCTM().b) : 1);
          if (fs < parseFloat(window.__minfont)) out.small.push([name, Math.round(fs)]); vis.push([name, b, o]);
        }
        if (e.id === 'captionText' && o > 0.3) vis.push(['caption', b, o]);
      }
      for (let i = 0; i < vis.length; i++) for (let j = i + 1; j < vis.length; j++) {
        const a = vis[i][1], c = vis[j][1]; const w = Math.min(a.right, c.right) - Math.max(a.left, c.left), h = Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top);
        if (w > 6 && h > 6) out.overlap.push([vis[i][0], vis[j][0], Math.round(w), Math.round(h)]);
      }
      return out;
    }, t).catch(e => ({ safe: [['ERR ' + e.message]], small: [], overlap: [] }));
    await page.evaluate(m => { window.__minfont = m; }, MINFONT);
    for (const k of ['safe', 'small', 'overlap']) for (const it of r[k]) { const key = k + ' ' + it.slice(0, k === 'overlap' ? 2 : 1).join(' | '); const v = issues.get(key) || { n: 0, first: t, last: t, ex: it }; v.n++; v.last = t; issues.set(key, v); }
  }
  console.log(`checked ${samples} moments (every 0.25 s, 0..${dur.toFixed(2)} s), minimum phone text size ${MINFONT} px`);
  if (!issues.size) console.log('NO ISSUES'); for (const [k, v] of issues) console.log(`${k}  [${v.n} samples, ${v.first.toFixed(2)}-${v.last.toFixed(2)} s]  ${JSON.stringify(v.ex.slice(0, 6))}`);
  await browser.close();
})();
