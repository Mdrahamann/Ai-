// node export_claps.js reel2 > out/claps.json : every visible clap (hand-meet time, x, row, amplitude) + footstep times
const { chromium } = require('playwright'); const path = require('path');
(async () => { const b = await chromium.launch(); const p = await b.newPage(); await p.goto('file://' + path.resolve(__dirname, '..', 'project', process.argv[2] + '.html')); await p.evaluate(() => window.ready);
  console.log(JSON.stringify(await p.evaluate(() => ({ claps: window.CLAPS, steps: window.STEPS, cont: window.CONT.SUP, counts: [0, 1, 2, 3].map(n => window.CONT.count(n)) })))); await b.close(); })();
