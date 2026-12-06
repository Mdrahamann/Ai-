// Renders PNG frames of the composition with headless Chromium (Playwright). Usage:
//   node render_frames.js <outDir> <startFrame> <endFrame> [fps]      render a range
//   node render_frames.js <outDir> t=0,12.5,30                        render single frames at those seconds (names t_12.500.png)
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
(async () => {
  const outDir = process.argv[2]; fs.mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch(); const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  const errors = []; page.on('pageerror', e => errors.push(String(e))); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('file://' + path.resolve(__dirname, '..', 'project', 'index.html')); await page.evaluate(() => window.ready);
  if (process.argv[3] && process.argv[3].startsWith('t=')) {
    for (const s of process.argv[3].slice(2).split(',')) { const t = parseFloat(s); await page.evaluate(t => window.renderAt(t), t); await page.screenshot({ path: path.join(outDir, `t_${t.toFixed(3)}.png`) }); }
  } else {
    const a = +process.argv[3], b = +process.argv[4], fps = +(process.argv[5] || 30);
    for (let f = a; f < b; f++) { await page.evaluate(t => window.renderAt(t), f / fps); await page.screenshot({ path: path.join(outDir, `f_${String(f).padStart(5, '0')}.png`) }); }
  }
  if (errors.length) { console.error('PAGE ERRORS:\n' + errors.join('\n')); process.exitCode = 2; }
  await browser.close();
})();
