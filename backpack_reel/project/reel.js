/* "YOU DON'T HAVE TO CARRY IT": one chalk character, one backpack, one ground line. Pure function of time: window.renderAt(t).
   World units: ground is y=0, up is negative; screen = (GX + SC*x, GY + SC*y). */
(function () {
  const R = window.Rig, { C, el, clamp, lerp, pr, ss, track, footTrack, Figure, rad } = R;
  const SC = 3.6, GX = 62, GY = 1470, PW = 60, PH = 84, DUR = 12, EVENTS = [];
  const svg = document.getElementById('art');
  /* ---------- board + chalk filter (static grain, low-frequency wobble => stable texture) ---------- */
  const defs = el('defs', {});
  el('image', { href: 'board.png', x: 0, y: 0, width: 1080, height: 1920 });
  const fl = el('filter', { id: 'chalk', x: 0, y: 0, width: 1080, height: 1920, filterUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB' }, defs);
  el('feTurbulence', { type: 'fractalNoise', baseFrequency: '0.011', numOctaves: 2, seed: 4, result: 'w1' }, fl);
  el('feDisplacementMap', { in: 'SourceGraphic', in2: 'w1', scale: 5, xChannelSelector: 'R', yChannelSelector: 'G', result: 'd1' }, fl);
  el('feTurbulence', { type: 'fractalNoise', baseFrequency: '0.09', numOctaves: 2, seed: 9, result: 'w2' }, fl);
  el('feDisplacementMap', { in: 'd1', in2: 'w2', scale: 3.2, xChannelSelector: 'G', yChannelSelector: 'R', result: 'd2' }, fl);
  el('feTurbulence', { type: 'fractalNoise', baseFrequency: '0.62 0.8', numOctaves: 3, seed: 13, result: 'g' }, fl);
  el('feColorMatrix', { in: 'g', type: 'matrix', values: '0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  3.1 0 0 0 -0.78', result: 'gm' }, fl);
  el('feComposite', { in: 'd2', in2: 'gm', operator: 'in' }, fl);
  const art = el('g', { filter: 'url(#chalk)' });
  /* ---------- text ---------- */
  const textGroups = [];
  function mkText(lines, cx, baselines, maxW, maxSize) {
    const g = el('g', {}, art), els = lines.map((s, i) => { const e = el('text', { x: cx, y: baselines[i], 'text-anchor': 'middle', 'font-family': 'CaveatBrush', 'font-size': 100, fill: C.ink, 'letter-spacing': 1.5 }, g); e.textContent = s; return e; });
    g.userData = { els, maxW, maxSize }; textGroups.push(g); return g;
  }
  function fitText() { textGroups.forEach(g => { const { els, maxW, maxSize } = g.userData; const w = Math.max(...els.map(e => e.getComputedTextLength())); const s = Math.min(maxSize, 100 * maxW / w); els.forEach(e => e.setAttribute('font-size', s.toFixed(1))); }); }
  const T1 = mkText(['STILL CARRYING IT?'], 500, [410], 800, 150);
  const T2 = mkText(['PUT IT DOWN.'], 500, [410], 760, 175);
  const T3 = mkText(['YOU CAN MOVE FORWARD', 'WITHOUT CARRYING EVERYTHING.'], 500, [335, 430], 800, 100);
  const ul = el('path', { d: 'M 208 436 Q 300 422 430 432 T 640 429 T 800 434', fill: 'none', stroke: C.ink, 'stroke-width': 9, 'stroke-linecap': 'round', pathLength: 1 }, art);
  /* ---------- ground ---------- */
  el('path', { d: 'M 116 1474 Q 240 1467 360 1473 T 620 1471 T 884 1474', fill: 'none', stroke: C.ink, 'stroke-width': 9, 'stroke-linecap': 'round', opacity: 0.92 }, art);
  el('path', { d: 'M 150 1447 Q 190 1444 238 1447', fill: 'none', stroke: C.inkFar || '#8e8a7d', 'stroke-width': 4, 'stroke-linecap': 'round', opacity: 0.4 }, art);
  el('path', { d: 'M 690 1449 Q 750 1446 820 1450', fill: 'none', stroke: '#8e8a7d', 'stroke-width': 4, 'stroke-linecap': 'round', opacity: 0.4 }, art);
  const world = el('g', { transform: `translate(${GX} ${GY}) scale(${SC})` }, art);
  /* ---------- backpack (local frame: origin at centre, +x faces the wearer, straps on the +x face) ---------- */
  const packLayer = el('g', {}, world);                     // behind the figure: far strap + pack
  const farStrap = el('path', { fill: 'none', stroke: C.orangeD, 'stroke-width': 5.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, packLayer);
  const packG = el('g', {}, packLayer);
  const clip = el('clipPath', { id: 'packclip' }, defs); el('rect', { x: -PW / 2, y: -PH / 2, width: PW, height: PH, rx: 13 }, clip);
  el('rect', { x: -PW / 2, y: -PH / 2, width: PW, height: PH, rx: 13, fill: C.orange }, packG);
  const hat = el('g', { 'clip-path': 'url(#packclip)', stroke: C.orangeL, 'stroke-width': 2.2, opacity: 0.55, 'stroke-linecap': 'round' }, packG);
  for (let k = -9; k < 11; k++) el('line', { x1: -40 + k * 8, y1: PH / 2 + 4, x2: -4 + k * 8, y2: -PH / 2 - 4 }, hat);
  el('path', { d: `M ${-PW / 2} ${-PH / 2 + 24} Q 0 ${-PH / 2 + 31} ${PW / 2} ${-PH / 2 + 24} L ${PW / 2} ${-PH / 2 + 13} Q ${PW / 2} ${-PH / 2} ${PW / 2 - 13} ${-PH / 2} L ${-PW / 2 + 13} ${-PH / 2} Q ${-PW / 2} ${-PH / 2} ${-PW / 2} ${-PH / 2 + 13} Z`, fill: C.orangeD, opacity: 0.85 }, packG);
  el('rect', { x: -PW / 2 - 4, y: 6, width: 25, height: 31, rx: 6, fill: C.orange, stroke: C.orangeD, 'stroke-width': 3 }, packG);
  el('line', { x1: -PW / 2 + 1, y1: 16, x2: -PW / 2 + 15, y2: 16, stroke: C.orangeD, 'stroke-width': 2.4, 'stroke-linecap': 'round' }, packG);
  el('rect', { x: -PW / 2, y: -PH / 2, width: PW, height: PH, rx: 13, fill: 'none', stroke: C.orangeD, 'stroke-width': 3.2 }, packG);
  el('rect', { x: PW / 2 - 7, y: -PH / 2 + 6, width: 7, height: PH - 14, rx: 3, fill: C.orangeD, opacity: 0.9 }, packG);        // strap base on the wearer-side face
  el('path', { d: `M -8 ${-PH / 2 + 1} Q -8 ${-PH / 2 - 11} 2 ${-PH / 2 - 11} Q 12 ${-PH / 2 - 11} 12 ${-PH / 2 + 1}`, fill: 'none', stroke: C.orangeD, 'stroke-width': 4.6, 'stroke-linecap': 'round' }, packG);   // top carry handle
  /* ---------- figure ---------- */
  const fig = Figure(world);
  world.insertBefore(packLayer, fig.g);
  const nearStrap = el('path', { fill: 'none', stroke: C.orangeD, 'stroke-width': 5.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }); fig.g.insertBefore(nearStrap, fig.near);
  const dust = []; for (let i = 0; i < 9; i++) dust.push(el('circle', { fill: C.ink, r: 2 }, world));
  /* ---------- feet (world x, planted exactly except while a swing segment runs) ---------- */
  const A0 = 112, B0 = 76, B1 = 140, A2 = 172, B2 = 198;
  const fN = footTrack([[0, [A0, 0]], [9.0, [A0, 0]], [9.6, [A2, 0], 24, 'step'], [12, [A2, 0]]]);
  const fF = footTrack([[0, [B0, 0]], [0.2, [B0, 0]], [0.95, [B1, 0], 11, 'heavy'], [10.0, [B1, 0]], [10.7, [B2, 0], 24, 'step'], [12, [B2, 0]]]);
  /* ---------- body tracks ---------- */
  const drop = track([[0, 22], [0.2, 22], [0.6, 32], [0.95, 34], [1.25, 24], [2.4, 24], [2.9, 27], [3.6, 21], [4.4, 21], [5.0, 30], [5.6, 52], [6.0, 62], [6.5, 60], [7.4, 8], [8.4, 5], [8.9, 8], [9.2, 9], [9.6, 3], [10.0, 6], [10.7, 2], [11.1, 0]]);
  const lean = track([[0, 25], [0.55, 33], [0.95, 28], [1.4, 26], [2.1, 21], [2.8, 27], [3.4, 20], [4.1, 20], [4.9, 26], [5.5, 30], [6.0, 33], [6.5, 33], [7.0, 31], [7.5, 26], [8.2, 3], [8.8, -3], [9.2, 1], [9.7, 6], [10.1, 3], [10.8, 4], [11.4, 1], [12, 0]]);
  const tilt = track([[0, 12], [1.45, 12], [1.9, -26], [2.5, -22], [3.0, -8], [3.7, 4], [4.4, 10], [5.4, 12], [6.1, 14], [6.5, 14], [6.8, -20], [7.4, -14], [7.9, 4], [8.5, -6], [9.0, -4], [11, -2], [12, 0]]);
  const dxT = track([[0, 12], [0.2, 12], [0.95, -2], [1.4, 0], [4.6, 0], [5.4, -11], [6.1, -13], [6.9, -5], [7.5, 0], [8.7, 0], [8.95, 10], [9.6, 4], [9.9, 14], [10.7, -6], [11.2, -6], [12, -6]]);
  const faceT = {
    look: track([[0, 1], [1.5, 1], [1.8, -1], [2.7, -1], [3.2, -0.2], [3.7, 0.5], [4.4, 0.45], [6.3, 0.45], [6.65, -0.7], [7.3, -0.4], [7.9, 1]]),
    brow: track([[0, -14], [1.5, -14], [1.9, -6], [2.6, -10], [3.4, -12], [4.4, -14], [6.1, -14], [6.6, 8], [8.3, 10], [9.2, 6], [12, 4]]),
    mouth: track([[0, -0.9], [2.0, -0.7], [3.3, -0.8], [5.8, -0.7], [6.4, 0], [7.6, 0.25], [9.0, 0.35], [11, 0.5]]),
    eyeBlink: t => { const b = [1.2, 4.9, 7.2, 10.4]; for (const c of b) if (Math.abs(t - c) < 0.07) return 0.12 + 0.88 * Math.abs(t - c) / 0.07; return 1; } };
  /* ---------- geometry helpers ---------- */
  const UP = l => [Math.sin(rad(l)), -Math.cos(rad(l))], FWD = l => [Math.cos(rad(l)), Math.sin(rad(l))];
  const add = (...v) => [v.reduce((s, a) => s + a[0], 0), v.reduce((s, a) => s + a[1], 0)], mul = (a, k) => [a[0] * k, a[1] * k];
  function packW(P, lx, ly) { const x = lx * P.sx, y = PH / 2 + (ly - PH / 2) * P.sy, c = Math.cos(rad(P.ang)), s = Math.sin(rad(P.ang)); return [P.cx + x * c - y * s, P.cy + x * s + y * c]; }
  const catmull = pts => { let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`; for (let i = 0; i < pts.length - 1; i++) { const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    d += ` C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)} ${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)} ${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`; } return d; };
  const PX_GROUND = 64, PY_GROUND = -PH / 2;   // where the pack comes to rest
  /* ---------- the scene as a function of time ---------- */
  function frame(t) {
    const A = fN(t), B = fF(t), dx = dxT(t), dr = drop(t), ln = lean(t), tl = tilt(t), RR = 126;
    const hx = (A.x + B.x) / 2 + 6 + dx; let hy = (A.by + B.by) / 2 - 116 + dr;
    [A, B].forEach(f => { const d = Math.abs(f.x - hx); hy = Math.max(hy, f.y - Math.sqrt(Math.max(0, RR * RR - d * d))); });
    const hip = [hx, hy], u = UP(ln), f = FWD(ln), b = mul(f, -1);
    const shoulder0 = add(hip, mul(u, 88));
    /* pack pose: worn -> sags when one strap is off -> held by hands and lowered */
    const sag = ss(pr(t, 3.0, 0.5)) * (1 - ss(pr(t, 4.0, 0.5))), away = ss(pr(t, 4.2, 0.55)), eU = clamp((t - 4.6) / 1.4), e = 0.5 * ss(eU) + 0.5 * Math.pow(eU, 1.7);
    const worn = add(hip, mul(u, 54), mul(b, PW / 2 + 8));
    let c = add(worn, mul(u, -4 * sag), mul(b, 15 * away + 2 * sag));
    const bob = 6.5 * Math.sin(Math.PI * pr(t, 4.4, 0.8)) * (1 - e);
    c = [lerp(c[0], PX_GROUND, e), lerp(c[1] - bob, PY_GROUND, e)];
    const sq = t > 6.0 ? 0.075 * Math.sin(Math.PI * pr(t, 6.0, 0.30)) * Math.exp(-(t - 6.0) / 0.25) * 1.6 : 0;
    const P = { cx: c[0], cy: c[1], ang: lerp(ln - 4.5 * sag, 0, e) + (t > 6.0 ? 2.2 * Math.sin(Math.PI * 2 * pr(t, 6.0, 0.4)) * Math.exp(-(t - 6.0) / 0.2) : 0), sx: 1 + sq * 0.8, sy: 1 - sq };
    if (t > 6.0 && P.cy > PY_GROUND - 1e-6) P.cy = PY_GROUND + 0;   // bottom of the (squashed) pack stays on the ground
    packG.setAttribute('transform', `translate(${P.cx.toFixed(2)} ${P.cy.toFixed(2)}) rotate(${P.ang.toFixed(2)}) translate(0 ${PH / 2}) scale(${P.sx.toFixed(4)} ${P.sy.toFixed(4)}) translate(0 ${-PH / 2})`);
    /* straps: worn path over shoulder -> falls to the pack face when taken off */
    const kN = ss(pr(t, 2.95, 0.6)), kF = ss(pr(t, 4.1, 0.55));
    const topA = packW(P, PW / 2 - 3, -PH / 2 + 9), botA = packW(P, PW / 2 - 3, PH / 2 - 11);
    const strapPts = (off, k, hang1, hang2) => {
      const crest = add(shoulder0, mul(u, 5), mul(f, -2 + off)), chest = add(hip, mul(u, 66), mul(f, 11 + off)), arm = add(hip, mul(u, 48), mul(f, 6 + off));
      const p1 = [lerp(crest[0], hang1[0], k), lerp(crest[1], hang1[1], k)], p2 = [lerp(chest[0], hang2[0], k), lerp(chest[1], hang2[1], k)], p3 = [lerp(arm[0], hang2[0] * 0.4 + botA[0] * 0.6, k), lerp(arm[1], hang2[1] * 0.4 + botA[1] * 0.6, k)];
      return { path: [topA, p1, p2, p3, botA], p1, p2 };
    };
    const hN1 = packW(P, PW / 2 + 12, -PH / 2 + 22), hN2 = packW(P, PW / 2 + 15, -PH / 2 + 44), hF1 = packW(P, PW / 2 + 9, -PH / 2 + 30), hF2 = packW(P, PW / 2 + 11, PH / 2 - 26);
    const sN = strapPts(0, kN, hN1, hN2), sF = strapPts(-3, kF, hF1, hF2);
    nearStrap.setAttribute('d', catmull(sN.path)); farStrap.setAttribute('d', catmull(sF.path));
    /* hands */
    const tug = Math.sin(pr(t, 2.3, 0.65) * Math.PI * 2) * 2.2 * (t > 2.3 && t < 2.95 ? 1 : 0);
    const relax = ss(pr(t, 6.2, 0.55)), swing = ss(pr(t, 8.9, 0.3));
    const relaxA = (who, opp) => { const a = clamp((opp - hx) / 52, -1, 1) * 26; const rest = [6 + (who === 'N' ? 0 : -2), 14]; return { a: [lerp(rest[0], a, swing), lerp(rest[1], a + 16, swing)] }; };
    const handleLocal = packW(P, PW / 2 + 2, -16), lowLocal = packW(P, PW / 2 + 3, 2);
    const armN = out => {
      const rise = ss(pr(t, 1.5, 0.8));
      let tgt, w;
      if (t < 3.55) { tgt = add(sN.p2, mul(f, 1)); tgt = [tgt[0] + (t > 2.3 && t < 2.95 ? 0 : 0), tgt[1] + tug]; w = rise; }
      else { const m = ss(pr(t, 3.55, 0.5)); tgt = [lerp(sN.p2[0], handleLocal[0], m), lerp(sN.p2[1], handleLocal[1], m)]; w = 1; }
      w = Math.min(w, 1 - relax);
      const base = t < 1.5 ? { a: [8, 16] } : { a: [8, 16] };
      const r = relaxA('N', B.x);
      return { t: tgt, w, a: relax > 0 || t > 6.2 ? r.a : base.a };
    };
    const armF = out => {
      const m = ss(pr(t, 2.95, 0.55)); const chestPt = add(hip, mul(u, 62), mul(f, 11));
      const tgt = [lerp(chestPt[0], lowLocal[0], m), lerp(chestPt[1], lowLocal[1], m)];
      const w = 1 - relax; const r = relaxA('F', A.x);
      return { t: tgt, w, a: relax > 0 ? r.a : [4, 14] };
    };
    const face = { look: faceT.look(t), brow: faceT.brow(t), mouth: faceT.mouth(t), eye: faceT.eyeBlink(t) };
    const o = fig.update({ hip, lean: ln, tilt: tl, footN: A, footF: B, armN, armF, face });
    /* dust: a few chalk specks when the pack lands (physical, not magic) */
    dust.forEach((d, i) => { const tau = t - 6.0, on = tau > 0 && tau < 0.7; if (!on) { d.setAttribute('opacity', 0); return; }
      const dir = i % 2 ? 1 : -1, sp = 16 + (i * 37 % 11) * 2.4, x0 = PX_GROUND + dir * (PW / 2 - 4 + (i % 3) * 3), px = x0 + dir * sp * (1 - Math.exp(-tau * 5)) * 0.5, py = -1.5 - (5 + (i * 7 % 5)) * (1 - Math.exp(-tau * 6)) * 0.55 + 12 * tau * tau * 0.0;
      d.setAttribute('cx', px.toFixed(2)); d.setAttribute('cy', py.toFixed(2)); d.setAttribute('r', (1.5 + (i % 3) * 0.45 + tau * 1.2).toFixed(2)); d.setAttribute('opacity', (0.5 * (1 - tau / 0.7)).toFixed(3)); });
    /* text */
    const fadeT1 = 1 - pr(t, 6.35, 0.3), inT2 = pr(t, 6.35, 0.3) * (1 - pr(t, 8.7, 0.3)), inT3 = pr(t, 8.7, 0.3);
    T1.setAttribute('opacity', fadeT1.toFixed(3)); T2.setAttribute('opacity', inT2.toFixed(3)); T3.setAttribute('opacity', inT3.toFixed(3));
    const up = pr(t, 6.95, 0.55); ul.setAttribute('stroke-dasharray', '1 1'); ul.setAttribute('stroke-dashoffset', (1 - ss(up)).toFixed(4)); ul.setAttribute('opacity', (up > 0 ? 1 : 0) * (1 - pr(t, 8.7, 0.3)));
    return { o, P, A, B, hip };
  }
  /* sound cues from the animation itself */
  fN.events.forEach(e => EVENTS.push({ t: e.t, kind: e.kind, pan: 0.1 })); fF.events.forEach(e => EVENTS.push({ t: e.t, kind: e.kind, pan: -0.1 }));
  [[1.95, 'cloth', 0.5], [2.55, 'cloth', 0.35], [3.15, 'slip', 0.7], [3.62, 'cloth', 0.5], [4.25, 'slip', 0.7], [4.7, 'cloth', 0.5], [5.2, 'cloth', 0.45], [5.75, 'cloth', 0.35], [6.0, 'thump', 1], [6.7, 'cloth', 0.3], [7.6, 'cloth', 0.35], [8.3, 'breath', 0.8], [9.1, 'cloth', 0.35]].forEach(([tt, k, g]) => EVENTS.push({ t: tt, kind: k, gain: g }));
  window.EVENTS = EVENTS;
  window.renderAt = t => { frame(Math.min(Math.max(t, 0), DUR)); };
  window.__qc = t => { const { o, P } = frame(t); return { e: o.err }; };
  window.__dbg = t => { const r = frame(t); return { hip: r.hip, pack: r.P, handN: r.o.handN, handF: r.o.handF, shoulder: r.o.shoulder, head: r.o.head, kneeN: r.o.kneeN, kneeF: r.o.kneeF }; };
  window.ready = (async () => { try { await document.fonts.load('100px CaveatBrush'); } catch (e) {} await document.fonts.ready; fitText(); { const bb = T2.getBBox(); ul.setAttribute('d', `M ${bb.x + 6} ${bb.y + bb.height + 2} Q ${bb.x + bb.width * 0.3} ${bb.y + bb.height - 10} ${bb.x + bb.width * 0.55} ${bb.y + bb.height + 1} T ${bb.x + bb.width - 4} ${bb.y + bb.height - 3}`); } window.renderAt(0); })();
})();
