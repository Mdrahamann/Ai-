/* "π Never Ends. Waiting Can." — 18 s chalk Reel. Pure function of time: window.renderAt(t).
   World units: ground y = 0 (up is negative); camera = focus (fx,fy) + zoom Z, focus drawn at screen (540,1040). Layers have parallax factors. */
(function () {
  const R = window.Rig, { C, el, clamp, lerp, pr, ss, track, footTrack, Figure, rad } = R;
  const DUR = 18, SX = 540, SY = 1040, T_REL = 11.15;
  const svg = document.getElementById('art'), EVENTS = [];
  const defs = el('defs', {});
  el('image', { href: 'board.png', x: 0, y: 0, width: 1080, height: 1920 });
  const fl = el('filter', { id: 'chalk', x: 0, y: 0, width: 1080, height: 1920, filterUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB' }, defs);
  el('feTurbulence', { type: 'fractalNoise', baseFrequency: '0.011', numOctaves: 2, seed: 5, result: 'w1' }, fl);
  el('feDisplacementMap', { in: 'SourceGraphic', in2: 'w1', scale: 5, xChannelSelector: 'R', yChannelSelector: 'G', result: 'd1' }, fl);
  el('feTurbulence', { type: 'fractalNoise', baseFrequency: '0.09', numOctaves: 2, seed: 17, result: 'w2' }, fl);
  el('feDisplacementMap', { in: 'd1', in2: 'w2', scale: 3.2, xChannelSelector: 'G', yChannelSelector: 'R', result: 'd2' }, fl);
  el('feTurbulence', { type: 'fractalNoise', baseFrequency: '0.6 0.82', numOctaves: 3, seed: 21, result: 'g' }, fl);
  el('feColorMatrix', { in: 'g', type: 'matrix', values: '0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  3.1 0 0 0 -0.76', result: 'gm' }, fl);
  el('feComposite', { in: 'd2', in2: 'gm', operator: 'in' }, fl);
  const rg = el('radialGradient', { id: 'glow' }, defs); el('stop', { offset: '0', 'stop-color': '#FFC36B', 'stop-opacity': 0.95 }, rg); el('stop', { offset: '0.55', 'stop-color': '#F0A04C', 'stop-opacity': 0.35 }, rg); el('stop', { offset: '1', 'stop-color': '#E08A3A', 'stop-opacity': 0 }, rg);
  const glowLayer = el('g', {});                                    // soft amber glow (not chalk-filtered: it is light, not a line)
  const art = el('g', { filter: 'url(#chalk)' });
  /* ---------- seeded decor ---------- */
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const mkLayer = p => { const g = el('g', {}, art); g.userData = { p }; return g; };
  const L_far = mkLayer(0.35), L_mid = mkLayer(0.7), L_world = mkLayer(1), L_fg = mkLayer(1.5), layers = [L_far, L_mid, L_world, L_fg];
  const NS = { 'vector-effect': 'non-scaling-stroke', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', fill: 'none' };
  const line = (par, d, col, w, op, extra) => el('path', Object.assign({ d, stroke: col, 'stroke-width': w, opacity: op }, NS, extra || {}), par);
  { // far hills (two faint chalk ridgelines)
    for (let r = 0; r < 2; r++) { let d = `M -1400 ${-150 - r * 34}`; for (let x = -1400; x < 3200; x += 130) d += ` Q ${x + 65} ${-150 - r * 34 - 40 - rnd() * 70 - r * 30} ${x + 130} ${-150 - r * 34 - rnd() * 30}`; line(L_far, d, C.ink, 5, 0.17 - r * 0.05); } }
  { // mid-distance trees + posts
    for (let x = -700; x < 2600; x += 150 + rnd() * 90) { const h = 46 + rnd() * 30, y0 = -44; line(L_mid, `M ${x} ${y0} L ${x} ${y0 - h}`, C.ink, 5, 0.3); el('circle', Object.assign({ cx: x, cy: y0 - h - 18, r: 20 + rnd() * 10, stroke: C.ink, 'stroke-width': 5, opacity: 0.3 }, NS), L_mid); } }
  { // road + her path (fork at x = 330)
    line(L_world, 'M -1700 0 Q -900 -3 -200 1 T 700 -1 T 1800 2', C.ink, 9, 0.95);
    line(L_world, 'M -1700 34 Q -900 31 -200 35 T 1800 34', C.ink, 4, 0.28, { 'stroke-dasharray': '16 22' });
    line(L_world, 'M 322 -4 Q 450 -70 560 -190 T 760 -380', C.ink, 6, 0.55); line(L_world, 'M 352 -10 Q 470 -62 590 -176 T 790 -372', C.ink, 4, 0.3); }
  { // foreground chalk tufts (parallax > 1 => depth)
    for (let x = -1000; x < 2800; x += 70 + rnd() * 70) { const y = 80 + rnd() * 50, n = 3 + Math.floor(rnd() * 3); for (let b = 0; b < n; b++) line(L_fg, `M ${x + b * 9} ${y} Q ${x + b * 9 + (rnd() - 0.5) * 20} ${y - 22} ${x + b * 9 + (rnd() - 0.5) * 36} ${y - 34 - rnd() * 16}`, C.ink, 6, 0.38); } }
  /* ---------- amber sunrise (hopeful accent; appears after he turns) ---------- */
  const GLX = -150, glow = el('circle', { cx: 0, cy: 0, r: 230, fill: 'url(#glow)', opacity: 0 }, glowLayer);
  const sunG = el('g', { opacity: 0 }, L_far); const sunX = -150;
  line(sunG, `M ${sunX - 62} -2 A 62 62 0 0 1 ${sunX + 62} -2`, C.amber, 7, 1);
  for (let i = 0; i < 7; i++) { const a = rad(-165 + i * 25), r0 = 82, r1 = 108; line(sunG, `M ${sunX + r0 * Math.cos(a)} ${-2 + r0 * Math.sin(a)} L ${sunX + r1 * Math.cos(a)} ${-2 + r1 * Math.sin(a)}`, C.amber, 6, 0.9); }
  const specks = []; for (let i = 0; i < 9; i++) specks.push(el('circle', { r: 2, fill: C.amber, opacity: 0 }, L_far));
  /* ---------- heart ---------- */
  const heart = el('path', Object.assign({ d: 'M 0 22 C -44 -6 -26 -44 0 -22 C 26 -44 44 -6 0 22 Z', stroke: C.coral, 'stroke-width': 4.2 }, { 'stroke-linejoin': 'round', fill: 'none', 'stroke-linecap': 'round' }), L_world);
  /* ---------- characters ---------- */
  const man = Figure(L_world, { hair: 'man', torsoW: 1.18 });
  const woman = Figure(L_world, { hair: 'woman', skirt: true, torsoW: 0.82 });
  const ribG = el('g', {}); man.g.insertBefore(ribG, man.far);
  const ribBack = el('path', { fill: C.coralL, stroke: C.coralL, 'stroke-width': 1.2, 'stroke-linejoin': 'round' }, ribG), ribFront = el('path', { fill: C.coral, stroke: C.coral, 'stroke-width': 1.2, 'stroke-linejoin': 'round' }, ribG);
  const ribEdge = el('path', { fill: 'none', stroke: C.coralD, 'stroke-width': 1.3, opacity: 0.8, 'stroke-linejoin': 'round' }, ribG);
    const digitsStr = 'π=' + window.PI_DIGITS.slice(0, 66);
  const dpool = []; for (let i = 0; i < 70; i++) dpool.push(el('text', { 'font-family': 'CaveatBrush, DejaVu Sans', 'font-size': 17, 'text-anchor': 'middle', fill: '#1E2C3C', stroke: '#1E2C3C', 'stroke-width': 0.7, 'font-weight': 700, opacity: 0 }, ribG));
  /* ---------- captions ---------- */
  const caps = [];
  function mkText(lines, cx, bl, maxW, maxSize) {
    const g = el('g', { opacity: 0 }, art), els = lines.map((s, i) => { const e = el('text', { x: cx, y: bl[i], 'text-anchor': 'middle', 'font-family': 'CaveatBrush, DejaVu Sans', 'font-size': 100, fill: C.ink, stroke: C.ink, 'stroke-width': 1.6, 'stroke-linejoin': 'round' }, g); e.textContent = s; return e; });
    g.userData = { els, maxW, maxSize }; caps.push(g); return g;
  }
  const fitText = () => caps.forEach(g => { const { els, maxW, maxSize } = g.userData; const w = Math.max(...els.map(e => e.getComputedTextLength())); const s = Math.min(maxSize, 100 * maxW / w); els.forEach(e => e.setAttribute('font-size', s.toFixed(1))); });
  const T1 = mkText(['I THOUGHT ONE MORE TRY…'], 500, [360], 800, 120);
  const T2 = mkText(['LIKE π,', 'I KEPT LOOKING FOR AN END.'], 500, [330, 428], 800, 110);
  const T3 = mkText(['BUT LOVE NEEDS', 'TWO PEOPLE CHOOSING IT.'], 500, [330, 428], 800, 110);
  const T4 = mkText(['π NEVER ENDS.', 'WAITING CAN.'], 500, [338, 458], 800, 128);
  /* ---------- man: feet + state ---------- */
  const fN = footTrack([[0, [0, 0]], [5.4, [0, 0]], [6.05, [80, 0], 22, 'step'], [15.2, [80, 0]], [15.9, [16, 8], 20, 'step'], [18, [16, 8]]]);
  const fF = footTrack([[0, [-34, 0]], [4.2, [-34, 0]], [4.85, [56, 0], 22, 'step'], [18, [56, 0]]]);
  const dirT = t => clamp(2.4 * Math.cos(Math.PI * pr(t, 12.35, 1.1)), -1, 1);
  const lean = track([[0, -9], [4.1, -9], [4.6, 3], [6.0, 5], [6.5, -1], [7.0, -2], [10.0, -4], [11.1, -4], [11.7, 3], [12.3, -2], [13.5, 0], [15.1, 1], [15.6, 6], [16.0, 3], [17, 1], [18, 1]]);
  const tilt = track([[0, -10], [4.1, -10], [4.6, -4], [6.3, -4], [6.9, 9], [7.4, 2], [9.4, 2], [9.9, 14], [11.4, 14], [11.8, 17], [12.4, -9], [13.4, -4], [15.0, -6], [18, -4]]);
  const drop = track([[0, 8], [4.1, 8], [4.5, 10], [6, 9], [6.6, 5], [9, 4], [11.1, 6], [11.8, 16], [12.4, 6], [15.0, 6], [15.25, 12], [16.0, 5], [17, 4], [18, 4]]);
  const dxT = track([[0, 0], [3.9, 0], [4.15, 8], [4.85, 0], [5.2, 2], [5.4, 21], [6.05, -6], [14.6, -6], [15.15, 6], [15.9, -3], [18, -3]]);
  const mBrow = track([[0, -12], [7, -6], [8.5, -4], [10, -8], [11.6, 6], [13, 8], [15, 10], [18, 8]]), mMouth = track([[0, -0.5], [7.5, -0.2], [10, -0.4], [11.8, 0.1], [13.5, 0.3], [16, 0.45]]);
  const blink = (t, list) => { for (const c of list) if (Math.abs(t - c) < 0.07) return 0.12 + 0.88 * Math.abs(t - c) / 0.07; return 1; };
  const sh = (hip, ln, d) => [hip[0] + d * 88 * Math.sin(rad(ln)), hip[1] - 88 * Math.cos(rad(ln))];
  function manState(t) {
    const A = fN(t), B = fF(t), d = dirT(t), dr = drop(t), ln = lean(t) + 1.2 * Math.sin(t * 2.1), RR = 126;
    const hx = (A.x + B.x) / 2 + d * (6 + dxT(t)); let hy = (A.by + B.by) / 2 - 116 + dr;
    [A, B].forEach(f => { const dd = Math.abs(f.x - hx); hy = Math.max(hy, f.y - Math.sqrt(Math.max(0, RR * RR - dd * dd))); });
    const hip = [hx, hy]; return { A, B, d, hip, ln, S: sh(hip, ln, d) };
  }
  /* ---------- hand-over-hand pulling, ribbon flow table ---------- */
  const PER = 0.55, OFF = 0.2, T_END = 4.2, HLEN = Math.hypot(20, 30);
  const stroke = t => { const x = t + OFF, i = Math.floor(x / PER), u = (x - i * PER) / PER; return { i, u }; };
  function qOf(t, who) { if (t >= T_END) return who === 'N' ? 0 : 1; const { i, u } = stroke(t); const pulls = (i % 2 === 0) === (who === 'N'); return pulls ? ss(u) : 1 - ss(u); }
  function openOf(t, who) { if (t >= T_END) return 0; const { i, u } = stroke(t); const pulls = (i % 2 === 0) === (who === 'N'); return pulls ? 0 : 0.8 * Math.sin(Math.PI * u); }
  const vFlow = t => t < T_END ? HLEN * 6 * stroke(t).u * (1 - stroke(t).u) / PER : 14 * (1 - ss(pr(t, 6.8, 0.4))) * (t < 6.8 ? 1 : 1);
  const FT = []; { let f = 0; for (let k = 0; k <= 18 * 240; k++) { FT.push(f); f += vFlow(k / 240) / 240; } }
  const Fflow = t => { const x = clamp(t, 0, DUR) * 240, i = Math.min(FT.length - 2, Math.floor(x)); return lerp(FT[i], FT[i + 1], x - i); };
  /* ---------- ribbon ---------- */
  const cr = (p0, p1, p2, p3, u) => [0, 1].map(k => 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * u + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * u * u + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * u * u * u));
  function sample(P, per) { const o = []; for (let i = 0; i < P.length - 1; i++) { const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)]; for (let j = 0; j < per; j++) o.push(cr(p0, p1, p2, p3, j / per)); } o.push(P[P.length - 1]); return o; }
  const ribCtl = (S, g) => {   // [raised config, ground config] blended per control point
    const raised = [[S[0] - 520, 12], [S[0] - 220, 13], [S[0] - 70, 12], [S[0] + 34, S[1] + 126], [S[0] + 44, S[1] + 86], [S[0] + 64, S[1] + 56], [S[0] + 100, S[1] + 28], [S[0] + 138, S[1] - 14]];
    const ground = [[S[0] - 520, 20], [S[0] - 220, 24], [S[0] - 70, 20], [S[0] + 30, 26], [S[0] + 82, 46], [S[0] + 126, 20], [S[0] + 184, 48], [S[0] + 250, 24]];
    return raised.map((r, i) => [lerp(r[0], ground[i][0], g[i]), lerp(r[1], ground[i][1], g[i])]);
  };
  const SP = 11; let dtab = null;
  function drawRibbon(t, Sr) {
    const gI = i => i < 3 ? 0 : ss(pr(t, T_REL + 0.05 * (i - 3) + (i === 4 ? 0 : 0.05), 0.85)), g = [0, 1, 2, 3, 4, 5, 6, 7].map(gI);
    const fall = Math.max(...g), ringing = t > T_REL ? 6 * Math.exp(-(t - T_REL - 0.5) * 3.2) * (t > T_REL + 0.5 ? 1 : 0) : 0;
    const P = ribCtl(Sr, g); P.forEach((p, i) => { if (i >= 3) p[1] += ringing * Math.sin(1.6 * i + 9 * (t - T_REL)) * g[i]; });
    const pts = sample(P, 10), n = pts.length, s = [0]; for (let i = 1; i < n; i++) s.push(s[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const sHand = s[4 * 10], sL = s[n - 1];
    const lay = 1 - 0.4 * fall, W0 = 22;
    const phi = si => Math.PI * ss(clamp((t - 3.0 - Math.abs(si - sHand) * 0.0032) / 0.75));
    const L = [], Rr = [], cs = [];
    for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dx, dy) || 1, nx = -dy / m, ny = dx / m, cp = Math.cos(phi(s[i])), w = 0.5 * W0 * lay * (0.07 + 0.93 * Math.abs(cp));
      L.push([pts[i][0] + nx * w, pts[i][1] + ny * w]); Rr.push([pts[i][0] - nx * w, pts[i][1] - ny * w]); cs.push(cp); }
    let df = '', db = ''; const edge = [];
    for (let i = 0; i < n - 1; i++) { const q = `M${L[i][0].toFixed(1)} ${L[i][1].toFixed(1)} L${L[i + 1][0].toFixed(1)} ${L[i + 1][1].toFixed(1)} L${Rr[i + 1][0].toFixed(1)} ${Rr[i + 1][1].toFixed(1)} L${Rr[i][0].toFixed(1)} ${Rr[i][1].toFixed(1)}Z`; if (cs[i] + cs[i + 1] >= 0) df += q; else db += q; }
    ribFront.setAttribute('d', df); ribBack.setAttribute('d', db);
    ribEdge.setAttribute('d', 'M' + L.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L') + 'M' + Rr.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L'));
    /* digits: flow along the ribbon; "π=3.14159…" is the verified string; later they fade into texture */
    const F = Fflow(t), s0 = sHand + 288 + 18, tex = 1 - 0.55 * ss(pr(t, 5.4, 1.3)); const fadeIn = ss(pr(t, 3.15, 0.5));
    dpool.forEach((e, k) => {
      const sk = s0 + k * SP - F; let op = 0;
      if (k < digitsStr.length && sk > 0 && sk < sL && fadeIn > 0) {
        let j = 1; while (j < n - 1 && s[j] < sk) j++; const u = (sk - s[j - 1]) / Math.max(1e-6, s[j] - s[j - 1]), x = lerp(pts[j - 1][0], pts[j][0], u), y = lerp(pts[j - 1][1], pts[j][1], u);
        const a = Math.atan2(pts[j][1] - pts[j - 1][1], pts[j][0] - pts[j - 1][0]), ca = Math.cos(phi(sk)), steep = Math.abs(Math.sin(a));
        op = tex * fadeIn * clamp((-ca - 0.15) / 0.5) * clamp((0.82 - steep) / 0.3) * clamp((sL - sk) / 14);
        e.textContent = digitsStr[k]; e.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(a * 180 / Math.PI).toFixed(1)}) scale(1 ${Math.max(0.15, Math.abs(ca)).toFixed(3)}) translate(0 6)`);
      }
      e.setAttribute('opacity', op.toFixed(3));
    });
    return { end: P[7], P };
  }
  /* ---------- woman ---------- */
  const wpy = x => -18 - 0.9 * Math.max(0, x - 336), WSTR = 44, WSW = 0.52;
  const wN = [[0, [336, -18]]], wF = [[0, [306, -18]]]; { let tt = 8.9, xN = 336, xF = 306, turn = 'F'; const cap = 15.0; while (tt < cap) { const arr = turn === 'F' ? wF : wN, prev = turn === 'F' ? xF : xN, other = turn === 'F' ? xN : xF, nx = other + WSTR; arr.push([tt, [prev, wpy(prev)]]); arr.push([tt + WSW, [nx, wpy(nx)], 14, 'stepw']); if (turn === 'F') xF = nx; else xN = nx; turn = turn === 'F' ? 'N' : 'F'; tt += WSW + 0.04; } }
  const wfN = footTrack(wN), wfF = footTrack(wF);
  const wkAt = y => 0.92 * Math.exp(0.003 * (y + 18));
  const wLook = track([[0, 1], [7.2, 1], [7.7, -1], [8.9, -1], [9.3, 1]]), wBrow = track([[0, 4], [7.5, 7], [9, 5]]), wMouth = track([[0, 0.1], [7.7, 0.3], [9, 0.2]]);
  /* ---------- camera ---------- */
  function cam(t) {
    const m = manState(t); let fx, fy, Z, ay = SY;
    if (t < 3) { const u = ss(t / 3), h = [m.S[0] + 54, m.S[1] + 71]; fx = lerp(h[0], m.hip[0] + 62, u); fy = lerp(h[1], -130, u); Z = lerp(6.2, 3.0, u); ay = lerp(1420, SY, u); }
    else if (t < 7) { fx = m.hip[0] + 62; fy = -130; Z = 3.0 + 0.1 * pr(t, 3, 4); }
    else if (t < 10) { const u = pr(t, 7, 3); fx = lerp(215, 262, ss(u)); fy = -138; Z = lerp(2.2, 2.3, u); }
    else if (t < 11.5) { const u = pr(t, 10, 1.5), Sr = manState(T_REL).S; fx = Sr[0] + 56; fy = Sr[1] + 66; Z = lerp(6.2, 5.6, u); ay = 1345; }
    else if (t < 15) { const Sr = manState(T_REL).S, u = ss(pr(t, 11.5, 0.9)), hc = [Sr[0] + 56, Sr[1] + 66], tg = [manState(t).hip[0] + 40, -122]; fx = lerp(hc[0], tg[0], u); fy = lerp(hc[1], tg[1], u); Z = lerp(5.6, 3.3, u); ay = lerp(1345, SY, u); }
    else { const u = ss(pr(t, 15, 0.9)), a = [manState(15).hip[0] + 40, -122], b = [manState(t).hip[0] - 40, -135]; fx = lerp(a[0], b[0], u); fy = lerp(a[1], b[1], u); Z = lerp(3.3, 2.7, u) + 0.04 * Math.sin(Math.max(0, t - 16) * 0.8); }
    return { fx, fy: fy - (ay - SY) / Z, Z };
  }
  /* ---------- frame ---------- */
  function frame(t) {
    const cm = cam(t); layers.forEach(L => L.setAttribute('transform', `translate(${SX} ${SY}) scale(${cm.Z.toFixed(4)}) translate(${(-cm.fx * L.userData.p).toFixed(3)} ${(-cm.fy).toFixed(3)})`));
    glowLayer.setAttribute('transform', `translate(${SX} ${SY}) scale(${cm.Z.toFixed(4)}) translate(${(-cm.fx * 0.6).toFixed(3)} ${(-cm.fy).toFixed(3)})`);
    const sw = 8 * Math.pow(3 / cm.Z, 0.55), M = manState(t), q = { N: qOf(t, 'N'), F: qOf(t, 'F') };
    const Hhi = S => [S[0] + 64, S[1] + 56], Hlo = S => [S[0] + 44, S[1] + 86];
    const onRib = (S, qq) => [lerp(Hhi(S)[0], Hlo(S)[0], qq), lerp(Hhi(S)[1], Hlo(S)[1], qq)];
    const relF = 1 - ss(pr(t, 6.8, 0.6)), relN = 1 - ss(pr(t, T_REL + 0.1, 0.6));
    const loose = 0.35 * ss(pr(t, 9.9, 1.0)) + 0.65 * ss(pr(t, 10.85, 0.3));
    const rest = who => { const br = 1.2 * Math.sin(t * 2.1 + (who === 'N' ? 0 : 1)); return { a: [6 + br, 14 + br * 1.4] }; };
    const swingW = ss(pr(t, 15.1, 0.2)) * (1 - ss(pr(t, 16.2, 0.5)));
    const armOf = who => out => { const w = who === 'N' ? relN : relF, r = rest(who), opp = who === 'N' ? M.B : M.A, sA = clamp(((opp.x - M.hip[0]) * M.d) / 52, -1, 1) * 22 * swingW;
      return { t: onRib(out.shoulder, q[who]), w, a: [r.a[0] + sA, r.a[1] + sA * 0.8], open: who === 'N' ? Math.max(openOf(t, 'N') * (t < T_REL - 1 ? 1 : 0), loose) : openOf(t, 'F') }; };
    const mf = { hip: M.hip, lean: M.ln, tilt: tilt(t) + 1.2 * Math.sin(t * 2.1 + 1), footN: M.A, footF: M.B, dir: M.d, k: 1, sw, armN: armOf('N'), armF: armOf('F'),
      face: { look: 1, brow: mBrow(t), mouth: mMouth(t), eye: blink(t, [1.2, 5.1, 8.3, 12.9, 16.6]) } };
    const mo = man.update(mf);
    const Sr = t < T_REL ? mo.shoulder : manState(T_REL).S, rb = drawRibbon(t, Sr);
    const hp = t < 11.15 ? 1 : 0, hb = Math.sin(t * 1.7) * 2.6;
    heart.setAttribute('transform', `translate(${(Sr[0] + 162).toFixed(2)} ${(Sr[1] - 36 + hb).toFixed(2)}) scale(${(1.05 + 0.03 * Math.sin(t * 2.6)).toFixed(3)})`); heart.setAttribute('opacity', (1 - ss(pr(t, 11.2, 1.1))).toFixed(3));
    /* woman */
    const A2 = wfN(t), B2 = wfF(t), ym = (A2.by + B2.by) / 2, k = wkAt(ym), hx = (A2.x + B2.x) / 2 + 6 * k, drp = -5 * k; let hy = ym - 116 * k + drp;
    [A2, B2].forEach(f => { const dd = Math.abs(f.x - hx); hy = Math.max(hy, f.y - Math.sqrt(Math.max(0, (126 * k) ** 2 - dd * dd))); });
    const wv = clamp(pr(t, 8.9, 0.5)), wvel = t > 8.9 ? 1 : 0, wave = ss(pr(t, 8.0, 0.4)) * (1 - ss(pr(t, 8.85, 0.35))), ph = 2 * Math.PI * (t - 8.2) * 2.3;
    const wArmN = out => ({ a: [lerp(5, -118, wave), lerp(12, -168 + 15 * Math.sin(ph), wave)], open: wave * 0.9 * (t > 8.2 ? 1 : 0) });
    const wArmF = out => { const a = clamp((B2.x - hx) / 52, -1, 1) * 18 * wvel; return { a: [5 + a, 13 + a * 0.8] }; };
    const wo = woman.update({ hip: [hx, hy], lean: lerp(1, 4, wv) + 1.0 * Math.sin(t * 1.9), tilt: -2 + 3 * Math.sin(t * 1.3), footN: A2, footF: B2, dir: 1, k, sw: sw * 0.95, armN: wArmN, armF: wArmF, pony: Math.sin(t * 2.2) * 0.5 + wvel * 0.5,
      face: { look: wLook(t), brow: wBrow(t), mouth: wMouth(t), eye: blink(t, [8.6, 9.7]) } });
    woman.g.setAttribute('opacity', t >= 7.0 ? 1 : 0);
    /* amber */
    const a = ss(pr(t, 12.6, 2.6)), a2 = ss(pr(t, 13.4, 1.8)); glow.setAttribute('cx', -150); glow.setAttribute('cy', -40); glow.setAttribute('opacity', (0.62 * a).toFixed(3)); sunG.setAttribute('opacity', a2.toFixed(3));
    specks.forEach((e, i) => { const ph2 = (t * 0.22 + i / 9) % 1, on = ss(pr(t, 15.0, 1.0)); e.setAttribute('cx', (-150 + 90 * Math.sin(i * 2.3) + 14 * Math.sin(t * 0.9 + i)).toFixed(1)); e.setAttribute('cy', (-40 - 150 * ph2).toFixed(1)); e.setAttribute('opacity', (0.55 * on * Math.sin(Math.PI * ph2)).toFixed(3)); });
    /* captions */
    const cf = (a0, a1, fi = 0.25, fo = 0.25) => pr(t, a0, fi) * (1 - pr(t, a1 - fo, fo));
    T1.setAttribute('opacity', cf(-1, 3.1).toFixed(3)); T2.setAttribute('opacity', cf(2.85, 7.1).toFixed(3)); T3.setAttribute('opacity', cf(6.85, 11.0).toFixed(3)); T4.setAttribute('opacity', cf(14.7, 99, 0.3, 0.1).toFixed(3));
    return { mo, wo, M, rb };
  }
  /* ---------- cues for the soundtrack ---------- */
  fN.events.forEach(e => EVENTS.push({ t: e.t, kind: 'step', gain: 0.9 })); fF.events.forEach(e => EVENTS.push({ t: e.t, kind: 'step', gain: 0.9 }));
  wfN.events.concat(wfF.events).forEach(e => { if (e.t < 12.5) EVENTS.push({ t: e.t, kind: 'stepw', gain: 0.5 }); });
  for (let i = 0; i * PER - OFF < T_END - 0.01; i++) { const tt = i * PER - OFF; if (tt >= 0 || i === 0) EVENTS.push({ t: Math.max(0.02, tt + 0.02), kind: 'pull', idx: i, gain: 0.8 }); }
  [[3.0, 'flip', 0.8], [3.55, 'flip', 0.5], [8.15, 'cloth', 0.4], [10.35, 'cloth', 0.3], [11.15, 'release', 1], [11.55, 'settle', 0.8], [11.9, 'breath', 0.8], [12.6, 'cloth', 0.5], [13.2, 'cloth', 0.3], [15.15, 'cloth', 0.35]].forEach(([tt, k, g]) => EVENTS.push({ t: tt, kind: k, gain: g }));
  window.EVENTS = EVENTS; window.CAM = cam; window.FLOW = Fflow;
  window.renderAt = t => { frame(Math.min(Math.max(t, 0), DUR)); };
  window.__qc = t => { const r = frame(t); return { m: r.mo.err, w: r.wo.err }; };
  window.__dbg = t => { const r = frame(t); return { cam: cam(t), S: r.M.S, hip: r.M.hip, handN: r.mo.handN, handF: r.mo.handF, head: r.mo.head }; };
  window.ready = (async () => {
    try { await document.fonts.load('100px CaveatBrush'); } catch (e) {} await document.fonts.ready; fitText(); window.renderAt(0); })();
})();
