/* "30% Off + 20% Off != 50% Off": the whole reel as a pure function of time.
   window.renderAt(t) draws the frame at t seconds. All timing comes from timeline.js (made by build/narrate.py from the real narration),
   so editing the script and re-running narrate.py re-times the animation automatically.
   Safe area for platform UI: keep content inside x 100..900 and y 200..1600. */
(function () {
  const TL = window.TIMELINE, EV = TL.events, CAPS = TL.captions, DUR = TL.duration;
  const C = { bg: '#0B0D10', ink: '#F2EFE8', coral: '#F04438', teal: '#39C6AD', mute: '#8D897F', panel: '#1B2027', panel2: '#2A323D', line: '#3C4552', dark: '#0B0D10' };
  const NS = 'http://www.w3.org/2000/svg', svg = document.getElementById('art');
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, x) => a + (b - a) * x;
  const pr = (t, a, d) => clamp((t - a) / d);                                   // progress 0..1 of a window that starts at a and lasts d
  const eo = x => 1 - Math.pow(1 - x, 3), eio = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  const eb = x => { const c1 = 1.5, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };   // gentle overshoot
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), mix = (a, b, x) => { const p = hex(a), q = hex(b); return '#' + p.map((v, i) => Math.round(lerp(v, q[i], x)).toString(16).padStart(2, '0')).join(''); };

  function el(tag, attrs, parent) { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); (parent || svg).appendChild(e); return e; }
  function g(parent) { return el('g', {}, parent); }
  function text(parent, str, a) { const e = el('text', Object.assign({ 'font-family': 'Inter', 'font-weight': 800, fill: C.ink }, a), parent); e.textContent = str; return e; }
  function rich(parent, parts, a) {   // parts: [[string, color], ...]
    const e = el('text', Object.assign({ 'font-family': 'Inter', fill: C.ink }, a), parent);
    parts.forEach(([s, col]) => { const t = document.createElementNS(NS, 'tspan'); t.textContent = s; if (col) t.setAttribute('fill', col); e.appendChild(t); }); return e;
  }
  const set = (e, a) => { for (const k in a) e.setAttribute(k, a[k]); };
  const xf = (e, x, y, s = 1, r = 0) => e.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${r.toFixed(2)}) scale(${s.toFixed(4)})`);

  /* ---------- background ---------- */
  el('rect', { x: 0, y: 0, width: 1080, height: 1920, fill: C.bg });
  const defs = el('defs', {}, svg);
  const rg = el('radialGradient', { id: 'glow', cx: '50%', cy: '42%', r: '70%' }, defs);
  el('stop', { offset: '0%', 'stop-color': '#12161C' }, rg); el('stop', { offset: '100%', 'stop-color': C.bg }, rg);
  el('rect', { x: 0, y: 0, width: 1080, height: 1920, fill: 'url(#glow)' });

  /* ---------- scene labels (small, one at a time) ---------- */
  const gLab = g(); const LABELS = [
    ['THE ORIGINAL PRICE', EV.watch + 0.55, EV.eq1 - 0.05, C.ink], ['FIRST DISCOUNT', EV.eq1 - 0.05, EV.focus, C.coral], ['SECOND DISCOUNT', EV.focus, EV.reassemble, C.coral],
    ['THE ANSWER', EV.reassemble, EV.takeaway, C.teal], ["WHY IT DOESN'T ADD UP", EV.takeaway, EV.ex2, C.ink], ['SECOND EXAMPLE', EV.ex2 + 0.35, DUR + 1, C.ink]].map(([s, a, b, col]) => {
    const gg = g(gLab); el('rect', { x: 100, y: 240, width: 16, height: 16, fill: col, rx: 3 }, gg);
    text(gg, s, { x: 132, y: 256, 'font-size': 28, 'letter-spacing': 5, fill: C.mute }, gg); return { gg, a, b };
  });

  /* ---------- opening headline ---------- */
  const gOpen = g();
  const o1 = rich(gOpen, [['30%', C.coral], [' OFF', C.ink]], { x: 500, y: 398, 'font-family': 'Anton', 'font-size': 210, 'text-anchor': 'middle' });
  const o2 = rich(gOpen, [['+ EXTRA ', C.ink], ['20%', C.coral]], { x: 500, y: 556, 'font-family': 'Anton', 'font-size': 124, 'text-anchor': 'middle' });
  const o3 = el('text', { x: 500, y: 792, 'font-family': 'Anton', 'font-size': 210, 'text-anchor': 'middle', fill: C.ink }, gOpen);
  const o3a = document.createElementNS(NS, 'tspan'); o3a.textContent = '= 50%'; o3.appendChild(o3a);
  const o3q = document.createElementNS(NS, 'tspan'); o3q.textContent = '?'; o3q.setAttribute('fill', C.coral); o3.appendChild(o3q);

  /* ---------- jacket (original vector art) ---------- */
  const gStage = g();   // jacket icon, price tag, equations, bar and pill live here so the block can be centred, then slide up when the answer needs room
  const gJ = g(gStage);
  const gJi = g(gJ); const defs2 = el('defs', {}, gJi);
  const half = g(defs2); half.setAttribute('id', 'half');
  const PANEL = C.panel, EDGE = C.ink;
  el('path', { d: 'M200 58 L172 40 L120 64 Q72 82 52 150 L30 318 Q27 342 46 346 L90 352 Q108 354 111 336 L121 214 L111 388 Q110 404 126 404 L200 404 Z', fill: PANEL, stroke: EDGE, 'stroke-width': 5, 'stroke-linejoin': 'round' }, half);
  el('path', { d: 'M111 372 L200 372 L200 404 L126 404 Q110 404 111 388 Z', fill: C.panel2, stroke: EDGE, 'stroke-width': 4, 'stroke-linejoin': 'round' }, half);
  el('path', { d: 'M31 302 L110 314 L108 338 Q108 354 90 352 L46 346 Q27 342 30 318 Z', fill: C.panel2, stroke: EDGE, 'stroke-width': 4, 'stroke-linejoin': 'round' }, half);
  el('path', { d: 'M172 40 L164 12 Q184 26 200 28 L200 58 Z', fill: C.panel2, stroke: EDGE, 'stroke-width': 5, 'stroke-linejoin': 'round' }, half);
  el('path', { d: 'M128 296 Q152 302 176 292', fill: 'none', stroke: C.mute, 'stroke-width': 4, 'stroke-linecap': 'round' }, half);
  el('path', { d: 'M120 64 L132 100', fill: 'none', stroke: C.mute, 'stroke-width': 3, 'stroke-linecap': 'round' }, half);
  el('use', { href: '#half' }, gJi); el('use', { href: '#half', transform: 'translate(400 0) scale(-1 1)' }, gJi);
  el('line', { x1: 200, y1: 60, x2: 200, y2: 402, stroke: C.ink, 'stroke-width': 4, 'stroke-dasharray': '3 6', opacity: .55 }, gJi);
  el('rect', { x: 194, y: 108, width: 12, height: 30, rx: 5, fill: C.mute }, gJi);          // zipper pull (the tag string is tied here)
  const PULL = [200, 108];

  /* price tag (swings from the zipper pull) */
  const gTag = g(gStage); const gTagBody = g(gTag), tagString = el('path', { d: '', fill: 'none', stroke: C.ink, 'stroke-width': 4, 'stroke-linecap': 'round', opacity: .8 }, gTag);
  gTag.insertBefore(tagString, gTagBody);
  el('path', { d: 'M-95 -80 L-52 -112 L52 -112 L95 -80 L95 100 Q95 114 81 114 L-81 114 Q-95 114 -95 100 Z', fill: C.ink, stroke: C.bg, 'stroke-width': 6, 'stroke-linejoin': 'round' }, gTagBody);
  el('circle', { cx: 0, cy: -84, r: 12, fill: C.bg }, gTagBody);
  const gAmt = g(gTagBody); const tagAmt = text(gAmt, '$100', { x: 0, y: 38, 'font-family': 'Anton', 'font-weight': 400, 'font-size': 100, 'text-anchor': 'middle', fill: C.dark });
  for (let i = 0; i < 18; i++) el('rect', { x: -62 + i * 7.2, y: 76, width: i % 3 ? 3 : 5, height: 24, fill: '#6B675E' }, gTagBody);

  /* the two coral discount tags */
  function discTag(dir, small, big) {
    const gg = g(); const b = g(gg);
    el('path', { d: dir < 0 ? 'M-96 0 L-62 -48 L100 -48 Q113 -48 113 -35 L113 35 Q113 48 100 48 L-62 48 Z' : 'M96 0 L62 -48 L-100 -48 Q-113 -48 -113 -35 L-113 35 Q-113 48 -100 48 L62 48 Z', fill: C.coral, stroke: C.bg, 'stroke-width': 5, 'stroke-linejoin': 'round' }, b);
    el('circle', { cx: dir * -66, cy: 0, r: 8, fill: C.bg }, b);
    text(b, big, { x: dir * 22, y: 17, 'font-family': 'Anton', 'font-weight': 400, 'font-size': 44, 'text-anchor': 'middle', fill: C.ink });
    return gg;
  }
  const gDL = discTag(-1, 'FIRST', '30% OFF'), gDR = discTag(1, 'EXTRA', '20% OFF');

  /* ---------- equations (two slots, two pairs) ---------- */
  const EQX = 330, eqs = [
    [388, [['$100 × 30% = ', C.ink], ['$30', C.coral]], EV.eq1], [452, [['$100 − $30 = ', C.ink], ['$70', C.ink]], EV.eq2],
    [388, [['$70 × 20% = ', C.ink], ['$14', C.coral]], EV.eq3], [452, [['$70 − $14 = ', C.ink], ['$56', C.ink]], EV.split2 + 0.28]].map(([y, parts, t0]) => {
    const gg = g(gStage); const e = rich(gg, parts, { x: EQX, y, 'font-size': 46, 'font-weight': 700, 'font-feature-settings': '"tnum"' }); return { gg, y, t0 };
  });

  /* ---------- the main price bar ---------- */
  const BX = 100, BY = 770, BH = 140, BW = 800;
  const gBar = g(gStage);
  function seg(parent, fs) { const gg = g(parent || gBar); const r = el('rect', { x: 0, y: 0, width: 10, height: BH, rx: 16, fill: C.ink, stroke: C.bg, 'stroke-width': 6, 'paint-order': 'stroke' }, gg); const l = text(gg, '', { 'font-family': 'Anton', 'font-weight': 400, 'font-size': fs || 66, 'text-anchor': 'middle', fill: C.dark }); return { gg, r, l }; }
  const S1 = seg(), S2 = seg(), R = seg();
  function place(s, x, y, w, h, fill, op, label, lop, fs) { set(s.r, { x, y, width: Math.max(0.01, w), height: h, fill }); s.gg.setAttribute('opacity', op); set(s.l, { x: x + w / 2, y: y + h / 2 + 23, opacity: lop }); s.l.textContent = label; if (fs) s.l.setAttribute('font-size', fs); }
  const under = [0, 1, 2].map(() => text(gBar, '', { 'font-size': 28, 'letter-spacing': 2, 'text-anchor': 'middle', fill: C.mute }));
  const pill = g(gStage); el('rect', { x: 270, y: 692, width: 460, height: 52, rx: 26, fill: 'none', stroke: C.coral, 'stroke-width': 3 }, pill); text(pill, '20% OF THE NEW PRICE', { x: 500, y: 729, 'font-size': 30, 'letter-spacing': 2, 'text-anchor': 'middle', fill: C.coral });

  /* ---------- the answer block ---------- */
  const gAns = g();
  const a1 = rich(gAns, [['FINAL PRICE: ', C.ink], ['$56', C.teal]], { x: 500, y: 1084, 'font-family': 'Anton', 'font-size': 100, 'text-anchor': 'middle' });
  const a2 = text(gAns, 'Before tax.', { x: 500, y: 1144, 'font-size': 34, 'font-weight': 600, 'text-anchor': 'middle', fill: C.mute });
  const a3 = rich(gAns, [['$30', C.coral], [' + ', C.ink], ['$14', C.coral], [' = ', C.ink], ['$44', C.coral], [' saved', C.ink]], { x: 500, y: 1222, 'font-size': 40, 'font-weight': 700, 'text-anchor': 'middle', 'font-feature-settings': '"tnum"' });
  const a4 = rich(gAns, [['TOTAL SAVINGS: ', C.ink], ['44%', C.teal]], { x: 500, y: 1320, 'font-family': 'Anton', 'font-size': 76, 'text-anchor': 'middle' });

  /* ---------- takeaway ---------- */
  const gTake = g();
  const t1 = text(gTake, 'THE SECOND DISCOUNT', { x: 500, y: 478, 'font-family': 'Anton', 'font-weight': 400, 'font-size': 84, 'text-anchor': 'middle' });
  const t2 = rich(gTake, [['USES THE ', C.ink], ['NEW PRICE.', C.coral]], { x: 500, y: 590, 'font-family': 'Anton', 'font-size': 84, 'text-anchor': 'middle' });
  const gMark = g(); el('line', { x1: 500, y1: 718, x2: 500, y2: 954, stroke: C.ink, 'stroke-width': 4, 'stroke-dasharray': '10 8' }, gMark);
  text(gMark, '50% OFF', { x: 500, y: 706, 'font-size': 30, 'letter-spacing': 3, 'text-anchor': 'middle', fill: C.ink });
  el('path', { d: 'M452 932 L452 944 L500 944 L500 932', fill: 'none', stroke: C.coral, 'stroke-width': 4, 'stroke-linejoin': 'round' }, gMark);
  text(gMark, '$6 LESS SAVED THAN 50%', { x: 476, y: 996, 'font-size': 30, 'text-anchor': 'middle', fill: C.coral, 'letter-spacing': 1 });
  const gStrip = g();
  const s70 = text(gStrip, '$70', { x: 230, y: 1140, 'font-family': 'Anton', 'font-weight': 400, 'font-size': 100, 'text-anchor': 'middle' });
  el('path', { d: 'M330 1114 L452 1114 M436 1098 L454 1114 L436 1130', fill: 'none', stroke: C.mute, 'stroke-width': 5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, gStrip);
  text(gStrip, '−20%', { x: 392, y: 1076, 'font-size': 38, 'text-anchor': 'middle', fill: C.coral });
  text(gStrip, '$56', { x: 590, y: 1140, 'font-family': 'Anton', 'font-weight': 400, 'font-size': 100, 'text-anchor': 'middle', fill: C.teal });
  const m70 = seg(gStrip, 36), m56 = seg(gStrip, 36); const mgone = el('rect', { x: 340, y: 1250, width: 112, height: 48, rx: 10, fill: 'none', stroke: C.coral, 'stroke-width': 3, 'stroke-dasharray': '8 6' }, gStrip);
  const mgl = text(gStrip, '−$14', { x: 396, y: 1284, 'font-size': 30, 'text-anchor': 'middle', fill: C.coral });

  /* ---------- second example ---------- */
  const gEx = g(); const EY = [440, 660, 880], EH = 100;
  const E1 = seg(gEx, 58), E2s = seg(gEx, 50), E2p = seg(gEx, 58), E3a = seg(gEx, 50), E3b = seg(gEx, 46), E3p = seg(gEx, 58);
  function arrow(y0, y1) { const gg = g(gEx); el('path', { d: `M142 ${y0} L142 ${y1} M122 ${y1 - 22} L142 ${y1} L162 ${y1 - 22}`, fill: 'none', stroke: C.mute, 'stroke-width': 5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, gg); text(gg, '−20%', { x: 190, y: (y0 + y1) / 2 + 17, 'font-family': 'Anton', 'font-weight': 400, 'font-size': 50, fill: C.coral }); return gg; }
  const AR1 = arrow(EY[0] + EH + 12, EY[1] - 12), AR2 = arrow(EY[1] + EH + 12, EY[2] - 12);
  const gBr = g(gEx); el('path', { d: 'M104 998 L104 1012 L386 1012 L386 998', fill: 'none', stroke: C.teal, 'stroke-width': 5, 'stroke-linejoin': 'round' }, gBr); text(gBr, '36% SAVED', { x: 244, y: 1062, 'font-size': 30, 'letter-spacing': 3, 'text-anchor': 'middle', fill: C.teal });
  const gTot = rich(gEx, [['TOTAL DISCOUNT: ', C.ink], ['36%', C.teal]], { x: 500, y: 1214, 'font-family': 'Anton', 'font-size': 86, 'text-anchor': 'middle' });

  /* ---------- captions ---------- */
  const capEl = document.getElementById('captionText');
  const capHtml = md => md.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\[(c|t|b)\]/g, '<span class="$1">').replace(/\[\/[ctb]\]/g, '</span>').replace(/([A-Za-z]+-[A-Za-z]+)/g, '<span class="nb">$1</span>');
  let lastCap = -1;

  /* ================== the frame ================== */
  function renderAt(t) {
    const fadeAll = 1 - eio(pr(t, EV.ex2 - 0.2, 0.45));               // everything from example 1 leaves when example 2 starts

    // scene labels
    LABELS.forEach(L => { const a = Math.min(pr(t, L.a, 0.25), 1 - pr(t, L.b - 0.25, 0.25)); L.gg.setAttribute('opacity', (t >= L.a && t <= L.b ? Math.max(0, a) : 0).toFixed(3)); xf(L.gg, 0, (1 - Math.max(0, a)) * 10); });

    // opening headline
    const oOut = eio(pr(t, EV.watch - 0.1, 0.6)); gOpen.setAttribute('opacity', (1 - oOut).toFixed(3));
    [[o1, 398], [o2, 556], [o3, 792]].forEach(([e, y]) => { const k = 1 - 0.1 * oOut; e.setAttribute('transform', `translate(500 ${y}) scale(${k.toFixed(4)}) translate(-500 ${-y})`); });   // shrinks and fades in place, never leaves the safe area
    const q = pr(t, EV.qmark, 0.6); o3q.setAttribute('dy', (-Math.sin(q * Math.PI) * 10).toFixed(2));
    o3q.setAttribute('fill', mix(C.coral, C.ink, 0));

    // jacket + price tag: big in the opening, small beside the equations afterwards
    const pw = eio(pr(t, EV.watch - 0.05, 0.95));
    const jx = lerp(500, 202, pw), jy = lerp(1088, 468, pw), js = lerp(1.12, 0.50, pw);
    xf(gJ, jx, jy, js); gJi.setAttribute('transform', 'translate(-200 -210)');
    const jOut = 1 - eio(pr(t, EV.takeaway - 0.1, 0.4)); gJ.setAttribute('opacity', (fadeAll * jOut).toFixed(3));
    const tx = lerp(500, 214, pw), ty = lerp(1154, 548, pw), ts = lerp(1.08, 0.56, pw);
    const swing = Math.sin(t * 2.2) * 2.2 * (1 - pw * .75) + (1 - eo(pr(t, 0, 1.2))) * 3;
    const flip = (t0) => { const p = pr(t, t0, 0.28); return p < 1 ? Math.abs(1 - 2 * p) : 1; };          // price tag flips when its amount changes
    let amt = '$100', f = 1;
    if (t >= EV.split1 + 0.25) { amt = '$70'; f = Math.min(f, flip(EV.split1 + 0.25)); }
    if (t >= EV.tag_q) { amt = '?'; f = Math.min(f, flip(EV.tag_q)); }
    if (t >= EV.reveal56) { amt = '$56'; f = Math.min(f, flip(EV.reveal56)); }
    tagAmt.textContent = amt; set(tagAmt, { fill: amt === '$56' ? '#16806E' : amt === '?' ? C.coral : C.dark });
    gAmt.setAttribute('transform', `translate(0 ${(38 * (1 - f)).toFixed(2)}) scale(1 ${Math.max(0.02, f).toFixed(3)})`);
    xf(gTag, tx, ty, ts, swing);
    gTag.setAttribute('opacity', (fadeAll * jOut).toFixed(3));
    // string: from the zipper pull to the tag's hole, in stage coordinates (drawn inside the tag group's local space)
    const pullX = jx + (PULL[0] - 200) * js, pullY = jy + (PULL[1] - 210) * js, rad = swing * Math.PI / 180;
    const dx = pullX - tx, dy = pullY - ty; const lx = (dx * Math.cos(-rad) - dy * Math.sin(-rad)) / ts, ly = (dx * Math.sin(-rad) + dy * Math.cos(-rad)) / ts;
    tagString.setAttribute('d', `M0 -84 Q ${(lx * .15).toFixed(1)} ${((ly - 84) * .5).toFixed(1)} ${lx.toFixed(1)} ${ly.toFixed(1)}`);

    // discount tags
    [[gDL, EV.tag30, 198, 1010, -9, -1], [gDR, EV.tag20, 802, 1010, 9, 1]].forEach(([gg, t0, x, y, rot, dir]) => {
      const p = pr(t, t0, 0.5), a = eo(clamp(p * 2)), out = eio(pr(t, EV.watch - 0.1, 0.5)), s = 0.88 * lerp(0.7, 1, eb(p)) * (1 - 0.15 * out);
      xf(gg, x, y - (1 - eb(p)) * 80 - out * 30, s, rot * (1 - 0.5 * (1 - eb(p))) + Math.sin(t * 2.6 + dir) * 1.6 * (1 - out)); gg.setAttribute('opacity', (a * (1 - out)).toFixed(3));
    });

    const sOff = 86 * eio(pr(t, EV.watch - 0.05, 0.95)) * (1 - eio(pr(t, EV.reassemble, 0.9)));   // centred while the discounts are explained; slides up for the answer
    gStage.setAttribute('transform', `translate(0 ${sOff.toFixed(2)})`);
    // equations
    eqs.forEach((E, i) => {
      const inP = eo(pr(t, E.t0, 0.4));
      let op = inP;
      if (i < 2) op = inP * (1 - 0.65 * eio(pr(t, EV.focus, 0.5))) * (1 - eio(pr(t, EV.eq3 - 0.1, 0.35)));
      if (i >= 2) op = inP * (1 - eio(pr(t, EV.reassemble, 0.4)));
      op *= fadeAll; E.gg.setAttribute('opacity', op.toFixed(3)); xf(E.gg, 0, (1 - inP) * 16);
    });

    // ---- the bar ----
    const barOn = pr(t, EV.watch + 0.25, 0.75), p1 = eio(pr(t, EV.split1, 0.6)), pf = eio(pr(t, EV.focus, 0.95)), p2 = eio(pr(t, EV.split2, 0.6)), prr = eio(pr(t, EV.reassemble, 1.05)), rv = eio(pr(t, EV.reveal56, 0.5));
    let rx, rw, rlab, rlabOp = 1, s1x, s1w, s1op, s1lift, s2x, s2w, s2op = 0, s2lift = 0;
    rx = lerp(BX, BX + 240, p1); rw = lerp(BW * eo(barOn), 560, p1); rlab = p1 > .45 ? '$70' : '$100';
    s1x = BX; s1w = 240 * p1; s1lift = -22 * p1; s1op = p1 > 0 ? 1 : 0;
    // focus: the $70 remainder grows to the full width; the first saving slides out to the left
    const pf1 = eio(pr(t, EV.focus, 0.45)); rx = lerp(rx, BX, pf); rw = lerp(rw, BW, pf); s1x = BX; s1lift = lerp(s1lift, -96, pf1); s1op = (1 - pf1) * s1op;
    // second discount: $70 splits into $14 saved + $56 remains (scale is now 800 px = $70)
    rx = lerp(rx, BX + 160, p2); rw = lerp(rw, 640, p2); if (p2 > .45) rlab = '$56';
    s2x = BX; s2w = 160 * p2; s2lift = -22 * p2; s2op = p2 > 0 ? 1 : 0;
    // reassemble to the true $100 scale: 240 / 112 / 448 px
    if (t >= EV.reassemble) { s1w = 240 * prr; s1lift = 0; s1op = 1; }   // grows in beside the second saving as it slides right
    s2x = lerp(s2x, BX + 240, prr); s2w = lerp(s2w, 112, prr); s2lift = lerp(s2lift, 0, prr);
    rx = lerp(rx, BX + 352, prr); rw = lerp(rw, 448, prr);
    if (t >= EV.reassemble) { rlab = (t >= EV.reveal56) ? '$56' : '?'; }
    const rFill = mix(C.ink, C.teal, rv);
    const barOp = fadeAll * (t >= EV.watch + 0.25 ? 1 : 0);
    gBar.setAttribute('opacity', barOp.toFixed(3));
    place(R, rx, BY, rw, BH, rFill, 1, rlab, (rw > 120 ? 1 : 0));
    place(S1, s1x, BY + s1lift, s1w, BH, C.coral, s1op, '$30', s1op > 0 && s1w > 112 ? 1 : 0);
    place(S2, s2x, BY + s2lift, s2w, BH, C.coral, s2op, '$14', s2w > 90 ? 1 : 0, 56);
    // small labels under the bar
    const uOp = t < EV.takeaway ? 1 : 1 - eio(pr(t, EV.takeaway, 0.35));
    const labs = t < EV.focus ? [[BX + 120 * p1, 'SAVED', p1 > .5 ? 1 : 0, C.coral], [BX + 240 + 280, 'YOU STILL PAY', p1 > .6 ? 1 : 0, C.mute], [0, '', 0]]
      : t < EV.reassemble ? [[500, '', 0], [BX + 80, 'SAVED', p2 > .6 ? 1 : 0, C.coral], [BX + 480, 'REMAINS', p2 > .6 ? 1 : 0, C.mute]]
      : [[BX + 120, '1ST SAVING', prr, C.coral], [BX + 296, '2ND', prr, C.coral], [BX + 576, 'YOU PAY', prr, C.teal]];
    labs.forEach((L, i) => { set(under[i], { x: L[0], y: BY + BH + 46, opacity: (L[2] * uOp).toFixed(3), fill: L[3] || C.mute }); under[i].textContent = L[1]; });
    // "20% of the new price" pill
    const pl = eo(pr(t, EV.label20, 0.4)) * (1 - eio(pr(t, EV.reassemble - 0.2, 0.4))) * fadeAll; pill.setAttribute('opacity', pl.toFixed(3)); xf(pill, 0, (1 - eo(pr(t, EV.label20, 0.4))) * 10);

    // answer block
    const ans = (k, t0, d = 0.45) => eo(pr(t, t0, d)) * (1 - eio(pr(t, EV.takeaway - 0.05, 0.4))) * fadeAll;
    const A1 = ans(0, EV.reveal56), A2 = ans(0, EV.beforetax), A3 = ans(0, EV.save44), A4 = ans(0, EV.pct44);
    [[a1, A1], [a2, A2], [a3, A3], [a4, A4]].forEach(([e, v]) => e.setAttribute('opacity', v.toFixed(3)));
    const pop = x => 1 + 0.07 * Math.sin(clamp(x) * Math.PI);
    xf(a1, 500 * (1 - pop(pr(t, EV.reveal56, 0.5))), 1084 * (1 - pop(pr(t, EV.reveal56, 0.5))), pop(pr(t, EV.reveal56, 0.5)));
    xf(a4, 500 * (1 - pop(pr(t, EV.pct44, 0.5))), 1320 * (1 - pop(pr(t, EV.pct44, 0.5))) + (1 - A4) * 14, pop(pr(t, EV.pct44, 0.5)));
    set(a1, { x: 500, y: 1084 }); set(a4, { x: 500, y: 1320 });

    // takeaway
    const tkIn = eo(pr(t, EV.takeaway, 0.5)) * fadeAll; [t1, t2].forEach((e, i) => { e.setAttribute('opacity', (tkIn).toFixed(3)); xf(e, 0, (1 - tkIn) * 18); });
    const mk = eo(pr(t, EV.marker50, 0.5)) * fadeAll; gMark.setAttribute('opacity', mk.toFixed(3));
    const st = eo(pr(t, EV.strip, 0.5)) * fadeAll; gStrip.setAttribute('opacity', st.toFixed(3)); xf(gStrip, 0, (1 - st) * 14);
    place(m70, 340, 1182, 560, 52, C.ink, 1, '$70', 1, 36); place(m56, 452, 1250, 448, 52, C.teal, 1, '$56', 1, 36);

    // second example
    const exOn = t >= EV.ex2 + 0.3; gEx.setAttribute('opacity', exOn ? '1' : '0');
    if (exOn) {
      const e1 = eo(pr(t, EV.ex2 + 0.35, 0.6));
      place(E1, BX, EY[0], BW * e1, EH, C.ink, e1, '$100', e1 > .8 ? 1 : 0);
      // bar 2: slides down from bar 1 and splits into $20 saved + $80
      const b2 = pr(t, EV.bar2, 0.9), b2y = eio(clamp(b2 / .7)), b2s = eio(pr(t, EV.bar2 + 0.3, 0.55));
      const y2 = lerp(EY[0], EY[1], b2y), vis2 = t >= EV.bar2 ? 1 : 0;
      place(E2p, lerp(BX, BX + 160, b2s), y2, lerp(BW, 640, b2s), EH, C.ink, vis2, b2s > .5 ? '$80' : '$100', 1);
      place(E2s, BX, y2 - 14 * b2s, 160 * b2s, EH, C.coral, vis2 * (b2s > 0 ? 1 : 0), '$20', b2s > .9 ? 1 : 0);
      const a1p = eo(pr(t, EV.bar2 + 0.1, 0.45)); AR1.setAttribute('opacity', a1p.toFixed(3)); xf(AR1, 0, (1 - a1p) * -12);
      // bar 3: slides down from bar 2 and splits again: $16 more saved + $64
      const b3 = pr(t, EV.bar3, 0.9), b3y = eio(clamp(b3 / .7)), b3s = eio(pr(t, EV.bar3 + 0.3, 0.55)), y3 = lerp(EY[1], EY[2], b3y), vis3 = t >= EV.bar3 ? 1 : 0;
      const tot = pr(t, EV.totalLabel, 0.5);
      place(E3a, BX, y3, 160, EH, C.coral, vis3, '$20', 1, 50);
      place(E3b, BX + 160, y3 - 14 * b3s, 128 * b3s, EH, C.coral, vis3 * (b3s > 0 ? 1 : 0), '$16', b3s > .9 ? 1 : 0, 44);
      place(E3p, lerp(BX + 160, BX + 288, b3s), y3, lerp(640, 512, b3s), EH, mix(C.ink, C.teal, eio(tot)), vis3, b3s > .5 ? '$64' : '$80', 1);
      const a2p = eo(pr(t, EV.bar3 + 0.1, 0.45)); AR2.setAttribute('opacity', a2p.toFixed(3)); xf(AR2, 0, (1 - a2p) * -12);
      // the second-bar $80 and $64 labels pulse as they are spoken
      [[E2p, EV.pulse80], [E3p, EV.pulse64]].forEach(([s, t0]) => { const k = pr(t, t0, 0.45); set(s.l, { 'font-size': 58 * (1 + 0.12 * Math.sin(k * Math.PI)) }); });
      gBr.setAttribute('opacity', eo(pr(t, EV.totalLabel + 0.15, 0.5)).toFixed(3));
      const a36 = eo(pr(t, EV.ans36, 0.45)); gTot.setAttribute('opacity', a36.toFixed(3)); const pp = pop(pr(t, EV.ans36, 0.55)); xf(gTot, 500 * (1 - pp), 1214 * (1 - pp) + (1 - a36) * 14, pp);
      set(gTot, { x: 500, y: 1214 });
    }

    // captions
    const idx = CAPS.findIndex(c => t >= c.start && t < c.end);
    if (idx !== lastCap) { capEl.innerHTML = idx >= 0 ? capHtml(CAPS[idx].md) : ''; lastCap = idx; }
    if (idx >= 0) {
      const c = CAPS[idx], prev = CAPS[idx - 1], next = CAPS[idx + 1];
      const inA = idx === 0 || (prev && c.start - prev.end < 0.06) ? 1 : pr(t, c.start, 0.12), outA = next && next.start - c.end < 0.06 ? 1 : 1 - pr(t, c.end - 0.12, 0.12);
      capEl.style.opacity = Math.min(inA, outA).toFixed(3);
    } else capEl.style.opacity = 0;
  }
  window.renderAt = renderAt; window.DURATION = DUR; window.__seg = { S1, S2, R, E1, E2s, E2p, E3a, E3b, E3p };   // exposed for build/verify_math.js
  window.ready = (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(() => { renderAt(0); return true; });
})();
