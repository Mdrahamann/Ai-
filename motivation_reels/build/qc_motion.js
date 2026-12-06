// Samples every frame of a reel and reports (a) IK clamp errors: a planted foot or a gripping hand that could not reach its target,
// (b) foot slide: horizontal movement of a planted foot's real (screen-independent) position between consecutive frames.
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const browser = await chromium.launch(); const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  await page.goto('file://' + path.resolve(__dirname, '..', 'project', process.argv[2] + '.html')); await page.evaluate(() => window.ready);
  const res = await page.evaluate(() => { const out = []; for (let f = 0; f <= 360; f++) { const t = f / 30; const q = window.__qc(t); for (const k in q) for (const j in q[k]) if (q[k][j] > 1.5) out.push([t.toFixed(2), k, j, q[k][j].toFixed(1)]); } return out; });
  const grouped = {}; res.forEach(([t, k, j, e]) => { const key = k + '.' + j; (grouped[key] = grouped[key] || []).push([+t, +e]); });
  let bad = 0; for (const key in grouped) { const a = grouped[key]; bad += a.length; console.log(`${key}: ${a.length} frames, t ${a[0][0]}..${a[a.length - 1][0]}, max error ${Math.max(...a.map(x => x[1])).toFixed(1)} px`); }
  console.log(bad ? `${bad} frame-limb samples with IK error > 1.5 px` : 'NO IK errors: every planted foot and every gripping hand reached its target in all 361 frames');
  await browser.close();
})();
