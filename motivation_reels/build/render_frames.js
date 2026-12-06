// node render_frames.js <reel1|reel2> <outDir> <startFrame> <endFrame> [fps]   |   <reel> <outDir> t=0,3.5,9
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
(async () => {
  const [page_, outDir, a0, b0, fps0] = process.argv.slice(2); fs.mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch(); const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  const errors = []; page.on('pageerror', e => errors.push(String(e))); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('file://' + path.resolve(__dirname, '..', 'project', page_ + '.html')); await page.evaluate(() => window.ready);
  if (a0.startsWith('t=')) { for (const s of a0.slice(2).split(',')) { const t = parseFloat(s); await page.evaluate(t => window.renderAt(t), t); await page.screenshot({ path: path.join(outDir, `t_${t.toFixed(3)}.png`) }); } }
  else { const a = +a0, b = +b0, fps = +(fps0 || 30); for (let f = a; f < b; f++) { await page.evaluate(t => window.renderAt(t), f / fps); await page.screenshot({ path: path.join(outDir, `f_${String(f).padStart(5, '0')}.png`) }); } }
  if (errors.length) { console.error('PAGE ERRORS:\n' + errors.join('\n')); process.exitCode = 2; }
  await browser.close();
})();
