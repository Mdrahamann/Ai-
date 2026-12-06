// Verifies the explanation: the arithmetic, and that every bar segment's rendered width is its true share of the price.
const { chromium } = require('playwright'); const path = require('path'); let fails = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
// 1. arithmetic shown in the video
ok(100 * 0.30 === 30 && 100 - 30 === 70, '$100 x 30% = $30 and $100 - $30 = $70');
ok(Math.abs(70 * 0.20 - 14) < 1e-9 && 70 - 14 === 56, '$70 x 20% = $14 and $70 - $14 = $56');
ok(30 + 14 === 44 && 44 / 100 === 0.44 && 100 - 56 === 44, '$30 + $14 = $44 saved = 44% of $100; $100 - $56 = $44');
ok(Math.abs(100 * 0.8 - 80) < 1e-9 && Math.abs(80 * 0.8 - 64) < 1e-9 && 100 - 64 === 36 && Math.abs(80 * 0.2 - 16) < 1e-9, 'second example: $100 -> $80 -> $64; saved $20 + $16 = $36 = 36%');
ok(100 - 100 * 0.5 === 50 && 56 - 50 === 6, 'a 50% discount would leave $50, so $56 is $6 short of it');
(async () => {
  const b = await chromium.launch(); const page = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await page.goto('file://' + path.resolve(__dirname, '..', 'project', 'index.html')); await page.evaluate(() => window.ready);
  const EV = await page.evaluate(() => window.TIMELINE.events);
  const seg = (t, k) => page.evaluate(([t, k]) => { window.renderAt(t); const s = window.__seg[k]; return { x: +s.r.getAttribute('x'), w: +s.r.getAttribute('width'), op: +s.gg.getAttribute('opacity'), label: s.l.textContent }; }, [t, k]);
  const near = (a, b) => Math.abs(a - b) < 0.6;
  // 2. geometry: 800 px is the whole bar, so px = dollars / total * 800
  let t = EV.split1 + 1.0, S1 = await seg(t, 'S1'), R = await seg(t, 'R');
  ok(near(S1.w, 240) && near(R.w, 560) && near(S1.x + S1.w, R.x) && near(R.x + R.w, 900), `first split: $30 = ${S1.w}px (30% of 800), $70 = ${R.w}px (70% of 800), edge to edge; labels ${S1.label}/${R.label}`);
  t = EV.focus + 1.3; R = await seg(t, 'R'); ok(near(R.x, 100) && near(R.w, 800) && R.label === '$70', `focus: the $70 remainder fills the full 800 px (${R.w}px), label ${R.label}`);
  t = EV.split2 + 1.0; let S2 = await seg(t, 'S2'); R = await seg(t, 'R');
  ok(near(S2.w, 160) && near(R.w, 640) && near(S2.x + S2.w, R.x) && near(R.x + R.w, 900), `second split (800 px = $70): $14 = ${S2.w}px (20% of 800), $56 = ${R.w}px (80% of 800); labels ${S2.label}/${R.label}`);
  t = EV.reveal56 + 1.2; S1 = await seg(t, 'S1'); S2 = await seg(t, 'S2'); R = await seg(t, 'R');
  const tot = S1.w + S2.w + R.w;
  ok(near(S1.w, 240) && near(S2.w, 112) && near(R.w, 448) && near(tot, 800), `answer: $30 = ${S1.w}px, $14 = ${S2.w}px, $56 = ${R.w}px, total ${tot}px`);
  ok(near(S1.w / tot, 0.30) && near(S2.w / tot, 0.14) && near(R.w / tot, 0.56), `answer shares: ${(S1.w / tot * 100).toFixed(1)}% / ${(S2.w / tot * 100).toFixed(1)}% / ${(R.w / tot * 100).toFixed(1)}% of $100`);
  ok(near(S1.x + S1.w, S2.x) && near(S2.x + S2.w, R.x) && near(R.x + R.w, 900) && near(S1.x, 100), 'answer sections are adjacent, from x=100 to x=900; final price label ' + R.label);
  ok(near((R.x - 100) / 800, 0.44), `the savings occupy the first ${((R.x - 100) / 8).toFixed(0)}% of the bar (44%)`);
  t = EV.ans36 + 0.8; const e1 = await seg(t, 'E1'), e2s = await seg(t, 'E2s'), e2p = await seg(t, 'E2p'), e3a = await seg(t, 'E3a'), e3b = await seg(t, 'E3b'), e3p = await seg(t, 'E3p');
  ok(near(e1.w, 800) && near(e2s.w, 160) && near(e2p.w, 640) && near(e2s.w + e2p.w, 800), `example 2, bar 2: $20 = ${e2s.w}px, $80 = ${e2p.w}px (20% / 80% of $100)`);
  ok(near(e3a.w, 160) && near(e3b.w, 128) && near(e3p.w, 512) && near(e3a.w + e3b.w + e3p.w, 800) && near(e3p.x, 388), `example 2, bar 3: $20 = ${e3a.w}px, $16 = ${e3b.w}px, $64 = ${e3p.w}px, total 800px; labels ${e3a.label}/${e3b.label}/${e3p.label}; savings = ${(e3a.w + e3b.w) / 8}% of the bar`);
  // 3. the on-screen text at the key moments
  const texts = (t) => page.evaluate((t) => { window.renderAt(t); return [...document.querySelectorAll('#art text')].filter(e => { let o = 1; for (let n = e; n && n.nodeType === 1; n = n.parentNode) { const v = parseFloat(getComputedStyle(n).opacity); if (!isNaN(v)) o *= v; } return o > 0.5 && e.textContent.trim(); }).map(e => e.textContent.trim()); }, t);
  let tx = await texts(EV.reveal56 + 1.2); ok(tx.some(x => x.includes('FINAL PRICE')) && tx.includes('Before tax.'), 'final-price frame shows FINAL PRICE and "Before tax."');
  tx = await texts(EV.pct44 + 1.0); ok(tx.some(x => x.includes('TOTAL SAVINGS')) && tx.some(x => x.includes('$30') && x.includes('$44')), 'savings frame shows TOTAL SAVINGS: 44% and $30 + $14 = $44');
  tx = await texts(EV.takeaway + 1.0); ok(tx.includes('THE SECOND DISCOUNT'), 'takeaway banner is on screen');
  tx = await texts(EV.ans36 + 1.0); ok(tx.some(x => x.includes('TOTAL DISCOUNT')) && tx.includes('−20%'), 'final frame shows TOTAL DISCOUNT: 36% and the -20% arrows');
  const hold = await page.evaluate(() => window.TIMELINE.duration - window.TIMELINE.events.ans36);
  ok(hold >= 2.0, `the final answer stays on screen for ${hold.toFixed(2)} s (needs at least 2 s)`);
  const tags = await page.evaluate(() => { const a = {}; for (const k of ['split1', 'tag_q', 'reveal56']) { }; return 0; });
  await b.close(); console.log(fails ? `\n${fails} CHECK(S) FAILED` : '\nALL CHECKS PASSED'); process.exit(fails ? 1 : 0);
})();
