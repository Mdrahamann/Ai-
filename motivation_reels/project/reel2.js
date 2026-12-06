/* REEL 2: "THE WALL". One full-frame scene, side view. Six blocks become three steps. Pure function of time: window.renderAt(t). */
(function () {
  const { C, el, text, clamp, lerp, pr, eo, eio, ss, mixc, track, footTrack, Figure, autoArm } = window.Rig;
  const svg = document.getElementById('art'), G = 1300, DUR = 12, BS = 90, EVENTS = [];
  const defs = el('defs', {});
  el('rect', { x: 0, y: 0, width: 1080, height: 1920, fill: C.bg });
  const SC = 1.25, W = el('g', { transform: `translate(${100 - 170 * SC} ${1360 - G * SC}) scale(${SC})` });
  /* destination light, soft and low-contrast, beyond the wall */
  const rg = el('radialGradient', { id: 'lg', cx: '50%', cy: '50%', r: '50%' }, defs);
  el('stop', { offset: '0%', 'stop-color': C.green, 'stop-opacity': 0.42 }, rg); el('stop', { offset: '60%', 'stop-color': C.green, 'stop-opacity': 0.10 }, rg); el('stop', { offset: '100%', 'stop-color': C.green, 'stop-opacity': 0 }, rg);
  const LX = 735, LY = 880; const light = el('circle', { cx: LX, cy: LY, r: 135, fill: 'url(#lg)' }, W); const core = el('circle', { cx: LX, cy: LY, r: 11, fill: C.green }, W);
  /* headline */
  const h1 = el('g', {}), h2 = el('g', {}), HS = { 'font-family': 'Anton', 'font-weight': 400, 'font-size': 118, 'text-anchor': 'middle', 'letter-spacing': 1 };
  text(h1, 'THE WALL', Object.assign({ x: 500, y: 352 }, HS)); text(h1, "DIDN'T MOVE.", Object.assign({ x: 500, y: 490 }, HS));
  text(h2, 'SO I CHANGED', Object.assign({ x: 500, y: 352 }, HS)); text(h2, 'MY APPROACH.', Object.assign({ x: 500, y: 490 }, HS));
  /* ground */
  el('line', { x1: 170, y1: G, x2: 800, y2: G, stroke: C.line, 'stroke-width': 3 }, W);
  /* blocks: x is the left edge, row 1 is the ground row */
  const cx0 = x => x + BS / 2, cyR = r => G - BS * (r - 1) - BS / 2;
  const blocks = [['A1', 430, 1], ['A2', 430, 2], ['A3', 430, 3], ['B1', 520, 1], ['B2', 520, 2], ['B3', 520, 3]].map(([id, x, r]) => {
    const g = el('g', {}, W); const rect = el('rect', { x: -BS / 2 + 2, y: -BS / 2 + 2, width: BS - 4, height: BS - 4, rx: 5, fill: C.gray, stroke: C.gray2, 'stroke-width': 3 }, g);
    el('line', { x1: -BS / 2 + 14, y1: -BS / 2 + 14, x2: -BS / 2 + 34, y2: -BS / 2 + 14, stroke: C.gray2, 'stroke-width': 3, 'stroke-linecap': 'round' }, g);
    return { id, g, rect, x, r, c: [cx0(x), cyR(r)] };
  });
  const byId = Object.fromEntries(blocks.map(b => [b.id, b]));
  const A3 = byId.A3, A3c = track([[0, A3.c], [6.30, A3.c], [7.20, [cx0(340), A3.c[1]]], [7.95, [cx0(340), cyR(1)]]]);
  /* treads light green as the figure reaches them (top edges) */
  const treadTop = [[340, G - BS, 430], [430, G - 2 * BS, 520], [520, G - 3 * BS, 610]];
  const treads = treadTop.map(([x1, y, x2]) => el('line', { x1: x1 + 4, y1: y + 1.5, x2: x2 - 4, y2: y + 1.5, stroke: C.green, 'stroke-width': 6, 'stroke-linecap': 'round', opacity: 0 }, W));
  /* ---------- figure ---------- */
  const fig = Figure(W);
  const wallPts = [[430, G - 184], [430, G - 168]];
  const A_k = [[0, [215, G]], [2.45, [215, G]], [2.85, [175, G], 20, 'back'], [5.45, [175, G]], [5.90, [262, G], 24], [6.45, [262, G]], [6.80, [215, G], 22], [8.35, [215, G]], [8.65, [273, G], 22],
    [9.04, [273, G]], [9.50, [363, G - BS], 26, 'stone'], [10.04, [363, G - BS]], [10.50, [453, G - 2 * BS], 26, 'stone'], [11.04, [453, G - 2 * BS]], [11.50, [543, G - 3 * BS], 26, 'stone']];
  const B_k = [[0, [272, G]], [2.90, [272, G]], [3.30, [232, G], 20, 'back'], [5.00, [232, G]], [5.40, [316, G], 24], [6.85, [316, G]], [7.20, [275, G], 22], [8.05, [275, G]], [8.30, [307, G], 16],
    [8.65, [307, G]], [9.00, [397, G - BS], 28, 'stone'], [9.54, [397, G - BS]], [10.00, [487, G - 2 * BS], 26, 'stone'], [10.54, [487, G - 2 * BS]], [11.00, [577, G - 3 * BS], 26, 'stone']];
  const fA = footTrack(A_k), fB = footTrack(B_k);
  const lean = track([[0, 8], [0.3, 8], [0.9, 36], [1.05, 38], [1.5, 40], [1.9, 38], [2.3, 8], [3.3, 8], [3.9, 0], [5.0, 4], [5.9, 20], [6.3, 22], [7.2, 22], [7.5, 26], [7.95, 40], [8.4, 12], [8.9, 16], [9.0, 18], [11.5, 14], [12, 6]]);
  const tilt = track([[0, 0], [2.3, 0], [3.2, 0], [3.9, -28], [4.9, -28], [5.5, 0], [7.0, 10], [8.2, 10], [8.6, 0], [11.5, 0], [12, -6]]);
  const dxT = track([[0, 0], [0.3, 0], [0.9, 34], [1.5, 40], [1.9, 38], [2.3, 0], [5.9, 0], [6.3, 22], [7.2, -6], [8.0, 2], [8.4, 0], [9.0, 8], [11.5, 6]]);
  const dropT = track([[0, 0], [0.3, 0], [0.9, 12], [1.5, 14], [2.3, 0], [6.9, 0], [7.2, 10], [7.95, 70], [8.4, 20], [8.7, 0]]);
  const pushW = track([[0, 0], [0.45, 0], [0.9, 1], [1.9, 1], [2.3, 0]]), gripW = track([[0, 0], [5.85, 0], [6.28, 1], [8.0, 1], [8.45, 0]]);
  const hold = (t, c, who, A, B, hip) => {
    const auto = autoArm(hip[0], who === 'N' ? B.x : A.x), i = who === 'N' ? 0 : 1;
    const pw = pushW(t), gw = gripW(t);
    if (pw > 0) return { a: auto.a, t: wallPts[i], w: pw };
    if (gw > 0) { const bc = A3c(t); return { a: auto.a, t: [bc[0] - BS / 2, bc[1] + (i === 0 ? 4 : 22)], w: gw }; }
    return auto;
  };
  const ctrl = { N: 0, F: 0 };
  function figAt(t) {
    const A = fA(t), B = fB(t), hx = (A.x + B.x) / 2 + 6 + dxT(t); let hy = (A.by + B.by) / 2 - 116 + dropT(t);
    [A, B].forEach(f => { const d = Math.abs(f.x - hx); hy = Math.max(hy, f.y - Math.sqrt(Math.max(0, 126 * 126 - d * d))); });
    const hip = [hx, hy];
    return fig.update({ hip, lean: lean(t), tilt: tilt(t), footN: A, footF: B, armN: c => hold(t, c, 'N', A, B, hip), armF: c => hold(t, c, 'F', A, B, hip) });
  }
  /* ---------- sound events ---------- */
  [fA, fB].forEach(f => f.events.forEach(e => EVENTS.push({ t: e.t, kind: e.kind === 'stone' ? 'stone' : 'step', pan: 0, gain: e.kind === 'stone' ? 0.9 : 0.7 })));
  EVENTS.push({ t: 0.78, kind: 'push', pan: 0, gain: 1 }, { t: 6.28, kind: 'grab', pan: 0, gain: 1 }, { t: 6.4, kind: 'scrape', pan: 0, gain: 1, dur: 0.8 }, { t: 7.95, kind: 'block', pan: 0, gain: 1 });
  const stoneTimes = [9.0, 10.0, 11.0];
  /* ---------- frame ---------- */
  function renderAt(t) {
    const a1 = 1 - pr(t, 8.6, 0.35), b1 = pr(t, 0.0, 0.5), a2 = pr(t, 9.0, 0.45);
    h1.setAttribute('opacity', (a1 * eo(Math.max(b1, 0.001))).toFixed(3)); h1.setAttribute('transform', `translate(0 ${((1 - eo(b1)) * 18 - (1 - a1) * 14).toFixed(2)})`);
    h2.setAttribute('opacity', eo(a2).toFixed(3)); h2.setAttribute('transform', `translate(0 ${((1 - eo(a2)) * 22).toFixed(2)})`);
    const lp = 0.85 + 0.15 * Math.sin(t * 1.3), boost = 1 + 0.45 * ss(pr(t, 9.0, 3.0));
    light.setAttribute('opacity', Math.min(1, lp * boost * 0.9).toFixed(3)); core.setAttribute('opacity', (0.55 + 0.25 * boost * lp).toFixed(3));
    blocks.forEach((b, i) => {
      let c = b.c; if (b === A3) c = A3c(t);
      b.g.setAttribute('transform', `translate(${c[0].toFixed(2)} ${c[1].toFixed(2)})`);
      // blocks glow at their seams one by one while the figure studies the wall (3.8 - 5.2)
      const k = i, ph = pr(t, 3.85 + 0.11 * k, 0.35) * (1 - pr(t, 4.7 + 0.11 * k, 0.4));
      b.rect.setAttribute('stroke', mixc(C.gray2, C.ink, ph * 0.9)); b.rect.setAttribute('stroke-width', (3 + 1.5 * ph).toFixed(2));
    });
    treads.forEach((l, i) => l.setAttribute('opacity', eo(pr(t, stoneTimes[i], 0.3)).toFixed(3)));
    const o = figAt(t); window.__last = o;
  }
  window.renderAt = renderAt; window.DURATION = DUR; window.EVENTS = EVENTS;
  window.__qc = t => { renderAt(t); return { F: window.__last.err }; };
  window.ready = (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(() => { renderAt(0); return true; });
})();
