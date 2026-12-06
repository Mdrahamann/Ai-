/* REEL 1: "ONE MISSED DAY". Two panels, same stone path, one red gap each. Pure function of time: window.renderAt(t). */
(function () {
  const { C, el, text, clamp, lerp, pr, eo, eio, ss, mixc, track, footTrack, Figure, autoArm } = window.Rig;
  const svg = document.getElementById('art'), G = 1060, S = 1.15, DUR = 12, EVENTS = [];
  el('rect', { x: 0, y: 0, width: 1080, height: 1920, fill: C.bg });
  const defs = el('defs', {});
  /* ---------- headline ---------- */
  const head1 = el('g', {}), head2 = el('g', {});
  text(head1, 'ONE MISSED DAY.', { x: 500, y: 352, 'font-family': 'Anton', 'font-weight': 400, 'font-size': 112, 'text-anchor': 'middle', 'letter-spacing': 1 });
  text(head2, "DON'T LET IT", { x: 500, y: 346, 'font-family': 'Anton', 'font-weight': 400, 'font-size': 112, 'text-anchor': 'middle', 'letter-spacing': 1 });
  const hb = text(head2, 'BECOME A MONTH.', { x: 500, y: 478, 'font-family': 'Anton', 'font-weight': 400, 'font-size': 112, 'text-anchor': 'middle', 'letter-spacing': 1 }); hb.setAttribute('fill', C.ink);
  /* ---------- panels ---------- */
  const mkPanel = (x0, label, dotc) => {
    const id = 'clip' + x0; const cp = el('clipPath', { id }, defs); el('rect', { x: 0, y: 600, width: 392, height: 700 }, cp);
    const outer = el('g', { transform: `translate(${x0} 0)` }); const clipg = el('g', { 'clip-path': `url(#${id})` }, outer); const world = el('g', {}, clipg);
    el('circle', { cx: x0 + 10, cy: 640 - 10, r: 7, fill: dotc }); text(svg, label, { x: x0 + 28, y: 640, 'font-size': 28, 'letter-spacing': 1.5, fill: C.ink });
    el('line', { x1: 0, y1: G, x2: 392, y2: G, stroke: C.line, 'stroke-width': 3 }, clipg);
    const stones = []; for (let k = 0; k < 46; k++) stones.push(el('rect', { x: 6 + 52 * k, y: G + 4, width: 40, height: 14, rx: 3, fill: C.gray2 }, world));
    const gapOut = el('rect', { x: 266, y: G + 4, width: 40, height: 14, rx: 3, fill: 'none', stroke: C.red, 'stroke-width': 2.5, 'stroke-dasharray': '5 4', opacity: 0 }, world);
    const trail = el('line', { x1: 0, y1: G + 28, x2: 0, y2: G + 28, stroke: C.green, 'stroke-width': 5, 'stroke-linecap': 'round', opacity: 0 }, world);
    return { world, stones, gapOut, trail, x0 };
  };
  el('line', { x1: 500, y1: 600, x2: 500, y2: 1260, stroke: '#3B4048', 'stroke-width': 2 });
  const PL = mkPanel(100, 'WAITING TO RESTART', C.red), PR = mkPanel(504, 'STARTING AGAIN', C.green);
  /* ---------- foot tracks (stone centres are 26 + 52k) ---------- */
  const stepsR = [], stepsL = [];
  // walk: B 26->130, A 78->182, B 130->234
  const A_R = [[0, [78, G]], [0.71, [78, G]], [1.21, [182, G], 22], [2.7, [182, G]], [3.2, [130, G], 20, 'back'], [5.30, [130, G]], [6.02, [338, G], 46, 'land']];
  const B_R = [[0, [26, G]], [0.15, [26, G]], [0.65, [130, G], 22], [1.27, [130, G]], [1.77, [234, G], 22], [5.30, [234, G]], [6.02, [390, G], 58, 'land']];
  let ax = 338, bx = 390;
  for (let i = 0; i < 9; i++) { const t0 = 7.0 + 0.54 * i; if (i % 2 === 0) { A_R.push([t0, [ax, G]]); ax += 104; A_R.push([t0 + 0.5, [ax, G], 24]); } else { B_R.push([t0, [bx, G]]); bx += 104; B_R.push([t0 + 0.5, [bx, G], 24]); } }
  const fRA = footTrack(A_R), fRB = footTrack(B_R);
  const fLA = footTrack([[0, [78, G]], [0.71, [78, G]], [1.21, [182, G], 22], [2.45, [182, G]], [2.9, [212, G], 16]]);
  const fLB = footTrack([[0, [26, G]], [0.15, [26, G]], [0.65, [130, G], 22], [1.27, [130, G]], [1.77, [234, G], 22]]);
  /* ---------- figures ---------- */
  function Walker(world, fN, fF, T) {
    const fig = Figure(world.world);
    return { fig, at(t) {
      const A = fN(t), B = fF(t), dx = T.dx ? T.dx(t) : 0, drop = T.drop ? T.drop(t) : 0;
      let hip;
      if (T.ov && t >= T.ov.t0 && t <= T.ov.t1) hip = [T.ov.x(t), G - T.ov.h(t)];
      else { const hx = (A.x + B.x) / 2 + 6 + dx; let hy = (A.by + B.by) / 2 - 116 + drop; const R = 122;
        [A, B].forEach(f => { const d = Math.abs(f.x - hx); hy = Math.max(hy, f.y - Math.sqrt(Math.max(0, R * R - d * d))); }); hip = [hx, hy]; }
      const S = { hip, lean: T.lean(t), tilt: T.tilt(t), footN: A, footF: B, armN: c => T.arm(t, c, 'N', A, B, hip), armF: c => T.arm(t, c, 'F', A, B, hip) };
      const o = fig.update(S); o.hipPos = hip; return o; } };
  }
  const autoArms = (t, c, who, A, B, hip) => autoArm(hip[0], who === 'N' ? B.x : A.x);
  // right figure: arms back while loading, forward-up on take-off, down for landing
  const loadW = track([[0, 0], [3.9, 0], [4.4, 1], [6.3, 1], [6.9, 0]]);
  const armA1 = track([[4.4, 10], [5.12, -58], [5.30, 30], [5.5, 125], [5.72, 130], [6.02, 52], [6.35, 22]]);
  const armA2 = track([[4.4, 20], [5.12, -40], [5.30, 60], [5.5, 150], [5.72, 150], [6.02, 70], [6.35, 30]]);
  const R_T = {
    lean: track([[0, 8], [1.8, 8], [2.0, 10], [3.3, 10], [4.3, 20], [5.12, 28], [5.30, 18], [5.65, 6], [6.02, 18], [6.35, 30], [6.85, 10], [7.2, 8]]),
    tilt: track([[0, 0], [2.0, 0], [2.5, 24], [3.8, 24], [4.4, 8], [5.12, 12], [5.30, -4], [6.0, 0]]),
    dx: track([[0, 0], [3.3, 0], [4.3, 8], [5.12, 18], [5.30, 8], [6.02, 0]]),
    drop: track([[0, 0], [3.3, 0], [4.2, 18], [5.0, 36], [5.12, 40], [5.30, 8], [6.02, 16], [6.35, 34], [6.85, 0]]),
    ov: { t0: 5.30, t1: 6.02, x: t => lerp(188, 370, pr(t, 5.30, 0.72)), h: t => { const u = pr(t, 5.30, 0.72); return lerp(108, 100, u) + 60 * 4 * u * (1 - u); } },
    arm: (t, c, who, A, B, hip) => { const w = loadW(t), auto = autoArm(hip[0], who === 'N' ? B.x : A.x), k = who === 'N' ? 0 : 6; if (w <= 0) return auto;
      const a1 = armA1(t) + k, a2 = armA2(t) + k; return { a: [lerp(auto.a[0], a1, w), lerp(auto.a[1], a2, w)] }; } };
  const camT = t => 190 * ss(pr(t, 4.8, 2.2));
  const R = Walker(PR, fRA, fRB, R_T);
  // left figure: sits down, shoulders lowered, hands on knees, slow breathing
  const breath = t => Math.sin(2 * Math.PI * 0.32 * t);
  const L_T = {
    lean: t => track([[0, 8], [1.8, 8], [2.0, 10], [2.9, 10], [3.9, 40]])(t) + (t > 4.0 ? 1.7 * breath(t) : 0),
    tilt: t => track([[0, 0], [2.0, 0], [2.5, 22], [2.9, 22], [4.0, 36]])(t) + (t > 4.0 ? 1.2 * breath(t) : 0),
    dx: track([[0, 0], [2.9, 0], [3.9, -60]]), drop: track([[0, 0], [2.9, 0], [3.9, 102]]),
    arm: (t, c, who, A, B, hip) => { const w = ss(pr(t, 3.0, 0.9)), auto = autoArm(hip[0], who === 'N' ? B.x : A.x); const k = who === 'N' ? c.kneeN : c.kneeF; if (w <= 0) return auto; return { a: auto.a, t: [k[0] - 2, k[1] - 10], w }; } };
  const Lw = Walker(PL, fLA, fLB, L_T);
  /* ---------- events for sound ---------- */
  [[fRA, 'R'], [fRB, 'R'], [fLA, 'L'], [fLB, 'L']].forEach(([f, who]) => f.events.forEach(e => EVENTS.push({ t: e.t, kind: e.kind === 'land' ? 'land' : 'step', pan: who === 'L' ? -0.4 : 0.4, gain: e.kind === 'land' ? 1 : (who === 'R' ? 0.7 : 0.5) })));
  EVENTS.push({ t: 5.30, kind: 'jump', pan: 0.4, gain: 1 }, { t: 1.2, kind: 'gap', pan: 0, gain: 1 }, { t: 3.85, kind: 'sit', pan: -0.4, gain: 1 });
  /* ---------- stones lit as the right figure lands on them ---------- */
  const litAt = {}; fRA.events.concat(fRB.events).filter(e => e.t >= 6.0).forEach(e => { const k = Math.round((e.x - 26) / 52); if (litAt[k] === undefined || e.t < litAt[k]) litAt[k] = e.t; });
  const rearX = t => Math.min(fRA(t).x, fRB(t).x);
  /* ---------- frame ---------- */
  function renderAt(t) {
    // headline: first line until 8.0, then the two-line message
    const h1 = 1 - pr(t, 7.75, 0.35), h2 = pr(t, 8.0, 0.45), e1 = pr(t, 0.0, 0.5);
    head1.setAttribute('opacity', (h1 * eo(Math.max(e1, 0.001))).toFixed(3)); head1.setAttribute('transform', `translate(0 ${((1 - eo(e1)) * 18 - (1 - h1) * 14).toFixed(2)})`);
    head2.setAttribute('opacity', eo(h2).toFixed(3)); head2.setAttribute('transform', `translate(0 ${((1 - eo(h2)) * 22).toFixed(2)})`);
    // gap appears (both panels): the stone turns red and drops
    const ga = pr(t, 1.0, 0.6), sink = eo(pr(t, 1.1, 0.5));
    [PL, PR].forEach((P, i) => {
            P.stones.forEach((s, k) => { let fill = C.gray2, dy = 0;
        if (k === 5) { fill = mixc(C.gray2, C.red, ga); dy = 26 * sink; s.setAttribute('opacity', (1 - 0.35 * sink).toFixed(3)); }
        else if (i === 1 && litAt[k] !== undefined) fill = mixc(C.gray2, C.green, eo(pr(t, litAt[k], 0.3)));
        s.setAttribute('fill', fill); s.setAttribute('transform', `translate(0 ${dy.toFixed(2)})`); });
      P.gapOut.setAttribute('opacity', (eo(pr(t, 1.3, 0.5)) * (0.75 + 0.25 * Math.sin(t * 2.4))).toFixed(3));
    });
    // figures
    const Ro = R.at(t), hipR = Ro.hipPos[0];
    const cam = t < 7.0 ? camT(t) : hipR - 180;
    PR.world.setAttribute('transform', `translate(0 ${(G * (1 - S)).toFixed(2)}) scale(${S}) translate(${(-cam).toFixed(2)} 0)`);
    PL.world.setAttribute('transform', `translate(0 ${(G * (1 - S)).toFixed(2)}) scale(${S})`);
    Lw.at(t);
    // green trail behind the right figure
    const tw = pr(t, 6.1, 0.3), tx = t >= 6.1 ? rearX(t) : 338;
    PR.trail.setAttribute('x1', 338); PR.trail.setAttribute('x2', Math.max(338, tx - 4)); PR.trail.setAttribute('opacity', tw.toFixed(3));
    window.__last = { Ro, Lo: Lw.at(t) };
  }
  window.renderAt = renderAt; window.DURATION = DUR; window.EVENTS = EVENTS;
  window.__qc = t => { renderAt(t); return { R: window.__last.Ro.err, L: window.__last.Lo.err }; };
  window.ready = (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(() => { renderAt(0); return true; });
})();
