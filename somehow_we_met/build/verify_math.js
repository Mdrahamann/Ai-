// node verify_math.js : checks the dots really travel on y = x and y = -x + 4 and meet at (2, 2)
const { chromium } = require('playwright'); const path = require('path');
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.goto('file://' + path.resolve(__dirname, '..', 'project', 'reel.html')); await p.evaluate(() => window.ready);
  const r = await p.evaluate(() => { const M = window.MATH, inv = ([X, Y]) => [(X - 540) / M.S + 2, (960 - Y) / M.S + 2];
    let maxErrA = 0, maxErrR = 0, gapAtMeet;
    for (let t = 0; t <= 14; t += 1 / 30) {
      const a = inv(M.G(...M.amberAt(M.prog(t, 1.7, 0.3)))), r = inv(M.G(...M.roseAt(M.prog(t, 0.6, 0.3))));
      maxErrA = Math.max(maxErrA, Math.abs(a[1] - a[0])); maxErrR = Math.max(maxErrR, Math.abs(r[1] - (-r[0] + 4)));
      if (Math.abs(t - M.MEET) < 1e-6 || (t > M.MEET && gapAtMeet === undefined)) gapAtMeet = { t, amber: a, rose: r };
    }
    const sA = M.amberAt(0), sR = M.roseAt(0);
    return { amberStart: sA, roseStart: sR, intersection: M.MP, amberAt2: M.amberY(2), roseAt2: M.roseY(2), maxErrA, maxErrR, firstFrameAfterMeet: gapAtMeet, meetScreen: M.G(...M.MP) }; });
  console.log(JSON.stringify(r, null, 1)); await b.close(); })();
