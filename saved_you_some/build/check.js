const { chromium } = require('playwright'); const path = require('path');
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } }); const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.goto('file://' + path.resolve(__dirname, '..', 'project', 'reel.html')); await p.evaluate(() => window.ready);
  console.log(JSON.stringify(await p.evaluate(() => window.__check())), errs.join('\n')); await b.close(); })();
