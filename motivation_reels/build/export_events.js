// node export_events.js reel1 > out/reel1_events.json : sound cue times taken straight from the animation's foot tracks and contacts
const { chromium } = require('playwright'); const path = require('path');
(async () => { const b = await chromium.launch(); const p = await b.newPage(); await p.goto('file://' + path.resolve(__dirname, '..', 'project', process.argv[2] + '.html')); await p.evaluate(() => window.ready);
  console.log(JSON.stringify(await p.evaluate(() => window.EVENTS.sort((a, b) => a.t - b.t)), null, 1)); await b.close(); })();
