/* THE FIRST SEAT. — 23 s vertical reel. Pure function of time: window.renderAt(t).
   Wide shot (0-15 s): tiny stage at the top, three rows of seats below, locked camera, four nights.
   The mustard coat is always in the front-row LEFT AISLE seat (row 0, left block, seat 0).
   Close shot (15-23 s): profile at the stage edge; the performer kneels and offers a hand; the coat takes it. */
(() => {
  const NS = 'http://www.w3.org/2000/svg', svg = document.getElementById('art');
  const el = (tag, a = {}, parent) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); if (parent) parent.appendChild(e); return e; };
  const set = (e, a) => { for (const k in a) e.setAttribute(k, a[k]); };
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, u) => a + (b - a) * u;
  const pr = (t, a, d) => clamp((t - a) / d), ss = u => u * u * (3 - 2 * u), sm = (t, a, d) => ss(pr(t, a, d));
  const f1 = v => (+v).toFixed(1), P = (x, y) => `${f1(x)} ${f1(y)}`, L2 = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
  const kf = (keys, t) => { if (t <= keys[0][0]) return keys[0][1]; for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) { const [ta, a] = keys[i - 1], [tb, b] = keys[i], u = ss((t - ta) / (tb - ta)); return Array.isArray(a) ? a.map((v, j) => lerp(v, b[j], u)) : lerp(a, b, u); } return keys[keys.length - 1][1]; };
  const hash = (i, k = 0) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };

  const DUR = 23, CUT = 15.0, CLASP = 16.7;
  const MUSTARD = '#D2A12C', MUSTARD_D = '#A97E1C', IVORY = '#F3E8D2', TEXT = '#F5ECDC', SKIN = '#C99F80';
  // nights: [start, poster text, spotlight colour, spotlight strength, house light]
  const NIGHTS = [[0, 'SHOW 01', '#FFF0D2', 0.30, 0.0], [3.15, 'SHOW 02', '#FFDDA8', 0.34, 0.05], [6.6, 'SHOW 03', '#FFEBCB', 0.32, 0.1], [10.0, 'SHOW 04', '#FFF3DE', 0.42, 0.32]];
  const DIPS = [3.15, 6.6, 10.0];
  const nightAt = t => t >= 10.0 ? 3 : t >= 6.6 ? 2 : t >= 3.15 ? 1 : 0;

  /* ---------- defs ---------- */
  const defs = el('defs', {}, svg);
  const lin = (id, x1, y1, x2, y2, stops) => { const g = el('linearGradient', { id, x1, y1, x2, y2 }, defs); stops.forEach(([o, c, op = 1]) => el('stop', { offset: o, 'stop-color': c, 'stop-opacity': op }, g)); };
  const rad = (id, stops, extra = {}) => { const g = el('radialGradient', { id, ...extra }, defs); stops.forEach(([o, c, op = 1]) => el('stop', { offset: o, 'stop-color': c, 'stop-opacity': op }, g)); };
  lin('gCurtain', 0, 0, 1, 0, [[0, '#1A0D0C'], [0.5, '#2A1512'], [1, '#1A0D0C']]);
  lin('gFloor', 0, 0, 0, 1, [[0, '#2A1E16'], [1, '#3A2A1E']]);
  lin('gCone', 0, 0, 0, 1, [[0, '#FFFFFF', 0.0], [0.25, '#FFFFFF', 0.55], [1, '#FFFFFF', 0.9]]);
  rad('gPool', [[0, '#FFFFFF', 1], [1, '#FFFFFF', 0]]);
  rad('gVig', [[0.55, '#000', 0], [1, '#000', 0.75]], { cx: '0.5', cy: '0.45', r: '0.75' });
  lin('gHouse', 0, 0, 0, 1, [[0, '#FFE6BE', 0.16], [1, '#FFE6BE', 0]]);
  [['b2', 2], ['b4', 4], ['b8', 8], ['b14', 14], ['b24', 24], ['b40', 40]].forEach(([id, s]) => { const f = el('filter', { id, x: '-50%', y: '-50%', width: '200%', height: '200%' }, defs); el('feGaussianBlur', { stdDeviation: s }, f); });
  const grain = el('filter', { id: 'grain', x: 0, y: 0, width: '100%', height: '100%' }, defs);
  el('feTurbulence', { type: 'fractalNoise', baseFrequency: 0.85, numOctaves: 2, seed: 3 }, grain);
  el('feColorMatrix', { type: 'matrix', values: '0 0 0 0 1  0 0 0 0 0.9  0 0 0 0 0.78  0 0 0 0.05 0' }, grain);
  const tf = el('filter', { id: 'tsh', x: '-20%', y: '-50%', width: '140%', height: '200%' }, defs); el('feDropShadow', { dx: 0, dy: 3, stdDeviation: 7, 'flood-color': '#000', 'flood-opacity': 0.85 }, tf);

  /* ---------- figure rig: pill silhouettes + two-bone IK limbs, drawn twice for a rim light ---------- */
  const ik = (a, b, l1, l2, bend) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.min(Math.hypot(dx, dy), l1 + l2 - 0.01), ang = Math.atan2(dy, dx);
    const c = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1), off = Math.acos(c) * bend;
    const j = [a[0] + l1 * Math.cos(ang + off), a[1] + l1 * Math.sin(ang + off)], e = [j[0] + l2 * Math.cos(ang), j[1] + l2 * Math.sin(ang)];
    const dd = Math.hypot(dx, dy) || 1, end = Math.hypot(dx, dy) > l1 + l2 ? [a[0] + dx / dd * (l1 + l2), a[1] + dy / dd * (l1 + l2)] : b;
    const c2 = clamp((l1 * l1 + Math.min(dd, l1 + l2) ** 2 - l2 * l2) / (2 * l1 * Math.min(dd, l1 + l2)), -1, 1);
    const j2 = [a[0] + l1 * Math.cos(ang + Math.acos(c2) * bend), a[1] + l1 * Math.sin(ang + Math.acos(c2) * bend)];
    return { j: j2, e: end };
  };
  function makeFig(parent, o) {
    const g = el('g', {}, parent), rimG = el('g', { opacity: o.rimOp ?? 0.55 }, g), body = el('g', {}, g);
    const mk = (grp, col) => ({
      legB: el('path', { fill: 'none', stroke: col.legs, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, grp),
      armB: el('path', { fill: 'none', stroke: col.armB, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, grp),
      legF: el('path', { fill: 'none', stroke: col.legs, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, grp),
      torso: el('path', { fill: 'none', stroke: col.body, 'stroke-linecap': 'round' }, grp),
      head: el('circle', { fill: col.head }, grp), hair: el('path', { fill: col.hair }, grp),
      armF: el('path', { fill: 'none', stroke: col.arm, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, grp),
      handB: el('circle', { fill: col.skinB }, grp), handF: el('circle', { fill: col.skin }, grp),
    });
    const rc = o.rim, R = mk(rimG, { legs: rc, armB: rc, body: rc, head: rc, hair: rc, arm: rc, skin: rc, skinB: rc }), B = mk(body, o.col);
    return { g, update(p) {
      const s = p.s || 1, w = o.w, L = o.len;
      const legB = ik(p.hip, p.feet[0], L.th * s, L.sh * s, p.kneeB ?? p.knee ?? -1), legF = ik(p.hip, p.feet[1], L.th * s, L.sh * s, p.knee ?? -1);
      const armB = ik(p.sh, p.hands[0], L.ua * s, L.fa * s, p.elbowB ?? p.elbow ?? 1), armF = ik(p.sh, p.hands[1], L.ua * s, L.fa * s, p.elbow ?? 1);
      const leg = (k, d) => `M ${P(...p.hip)} L ${P(...k.j)} L ${P(...k.e)} l ${f1(d * 14 * s)} 0`;
      const arm = k => `M ${P(...p.sh)} L ${P(...k.j)} L ${P(...k.e)}`;
      const fd = p.footDir ?? 0, hr = o.hr * s;
      const hairD = o.hairD ? o.hairD(p.head, hr, p.face ?? 0) : '';
      [[R, p.rimOff || [0, 0]], [B, [0, 0]]].forEach(([E, off]) => {
        const tr = `translate(${f1(off[0])} ${f1(off[1])})`;
        set(E.legB, { d: leg(legB, fd), 'stroke-width': f1(w.l * s), transform: tr }); set(E.legF, { d: leg(legF, fd), 'stroke-width': f1(w.l * s), transform: tr });
        set(E.armB, { d: arm(armB), 'stroke-width': f1(w.a * s), transform: tr }); set(E.armF, { d: arm(armF), 'stroke-width': f1(w.a * s), transform: tr });
        set(E.torso, { d: `M ${P(...p.hip)} L ${P(...p.sh)}`, 'stroke-width': f1(w.t * s), transform: tr });
        set(E.head, { cx: f1(p.head[0]), cy: f1(p.head[1]), r: f1(hr), transform: tr }); set(E.hair, { d: hairD, transform: tr });
        const hs = (w.hand || w.a * 0.62) * s;
        set(E.handB, { cx: f1(armB.e[0]), cy: f1(armB.e[1]), r: f1(hs), transform: tr }); set(E.handF, { cx: f1(armF.e[0]), cy: f1(armF.e[1]), r: f1(hs), transform: tr });
      });
      return { handF: armF.e, handB: armB.e };
    } };
  }

  /* ======================= WIDE SHOT ======================= */
  const wideRoot = el('g', {}, svg);
  el('rect', { width: 1080, height: 1920, fill: '#0A0908' }, wideRoot);
  const wide = el('g', { transform: 'translate(540 300) scale(1.22) translate(-540 -300)' }, wideRoot);
  // stage: back curtain, floor, front lip
  const ST = { x0: 285, x1: 795, wallTop: 300, floorBack: 598, floorFront: 652, lip: 700 };
  el('rect', { x: ST.x0, y: ST.wallTop, width: ST.x1 - ST.x0, height: ST.floorBack - ST.wallTop, fill: 'url(#gCurtain)' }, wide);
  for (let i = 0; i < 17; i++) el('line', { x1: ST.x0 + 20 + i * 40, x2: ST.x0 + 20 + i * 40, y1: ST.wallTop, y2: ST.floorBack, stroke: '#000', 'stroke-width': 10, opacity: 0.22, filter: 'url(#b4)' }, wide);
  el('path', { d: `M ${ST.x0} ${ST.floorBack} L ${ST.x1} ${ST.floorBack} L ${ST.x1 + 30} ${ST.floorFront} L ${ST.x0 - 30} ${ST.floorFront} Z`, fill: 'url(#gFloor)' }, wide);
  el('path', { d: `M ${ST.x0 - 30} ${ST.floorFront} L ${ST.x1 + 30} ${ST.floorFront} L ${ST.x1 + 30} ${ST.lip} L ${ST.x0 - 30} ${ST.lip} Z`, fill: '#140E0B' }, wide);
  const lipLine = el('line', { x1: ST.x0 - 30, x2: ST.x1 + 30, y1: ST.floorFront, y2: ST.floorFront, stroke: IVORY, 'stroke-width': 2, opacity: 0.35 }, wide);
  // proscenium side masks
  el('rect', { x: ST.x0 - 40, y: ST.wallTop - 40, width: 44, height: ST.lip - ST.wallTop + 40, fill: '#0F0A09' }, wide);
  el('rect', { x: ST.x1 - 4, y: ST.wallTop - 40, width: 44, height: ST.lip - ST.wallTop + 40, fill: '#0F0A09' }, wide);
  el('rect', { x: ST.x0 - 40, y: ST.wallTop - 40, width: ST.x1 - ST.x0 + 80, height: 40, fill: '#0F0A09' }, wide);
  // spotlight (pool + soft cone), coloured per night
  const cone = el('path', { fill: 'url(#gCone)', filter: 'url(#b14)' }, wide);
  const pool = el('ellipse', { rx: 150, ry: 26, fill: 'url(#gPool)' }, wide);
  // paper poster on the wall beside the stage (left)
  const poster = el('g', { transform: 'translate(146 410) scale(0.76) rotate(-2)' }, wide);
  el('rect', { x: 0, y: 0, width: 132, height: 176, fill: '#E7DCC3', rx: 3 }, poster);
  el('rect', { x: 0, y: 0, width: 132, height: 176, fill: '#000', opacity: 0.18 }, poster);
  el('circle', { cx: 66, cy: 8, r: 4, fill: '#8A6A3A' }, poster);
  el('circle', { cx: 66, cy: 66, r: 30, fill: 'none', stroke: '#2B2018', 'stroke-width': 4 }, poster);   // simple mic glyph
  el('rect', { x: 59, y: 44, width: 14, height: 30, rx: 7, fill: '#2B2018' }, poster); el('line', { x1: 66, y1: 74, x2: 66, y2: 92, stroke: '#2B2018', 'stroke-width': 4 }, poster);
  const posterTxt = el('text', { x: 66, y: 134, 'text-anchor': 'middle', 'font-family': 'Nunito', 'font-weight': 900, 'font-size': 23, fill: '#2B2018', 'letter-spacing': 0 }, poster);
  const soldOut = el('g', { transform: 'translate(66 156) rotate(-8)' }, poster);
  el('rect', { x: -62, y: -20, width: 124, height: 32, fill: '#B2342A' }, soldOut);
  const so = el('text', { x: 0, y: 4, 'text-anchor': 'middle', 'font-family': 'Nunito', 'font-weight': 900, 'font-size': 20, fill: '#F7EBD8', 'letter-spacing': 1 }, soldOut); so.textContent = 'SOLD OUT';
  const posterLit = el('rect', { x: 132, y: 398, width: 125, height: 160, fill: '#FFE2B0', opacity: 0, filter: 'url(#b24)' }, wide);
  // mic stand
  const MIC = [540, 628];
  const performerW = makeFig(wide, { hr: 15, len: { th: 46, sh: 46, ua: 34, fa: 32 }, w: { t: 32, l: 13, a: 10, hand: 5 }, rim: IVORY, rimOp: 0.5,
    col: { legs: '#0B0908', armB: '#0B0908', body: '#0D0B0A', head: '#0D0B0A', hair: '#0D0B0A', arm: '#0D0B0A', skin: '#0D0B0A', skinB: '#0D0B0A' } });
  const nose = el('path', { fill: '#0D0B0A', stroke: IVORY, 'stroke-width': 1, 'stroke-opacity': 0.4 }, performerW.g);
  const micG = el('g', {}, wide);
  el('line', { x1: MIC[0], y1: MIC[1], x2: MIC[0], y2: MIC[1] - 112, stroke: '#3A332D', 'stroke-width': 4 }, micG);
  el('path', { d: `M ${MIC[0] - 22} ${MIC[1]} L ${MIC[0] + 22} ${MIC[1]}`, stroke: '#3A332D', 'stroke-width': 5, 'stroke-linecap': 'round' }, micG);
  el('rect', { x: MIC[0] - 6, y: MIC[1] - 130, width: 12, height: 22, rx: 6, fill: '#4A433C' }, micG);
  el('line', { x1: MIC[0] - 3, y1: MIC[1] - 128, x2: MIC[0] - 3, y2: MIC[1] - 112, stroke: IVORY, 'stroke-width': 1.5, opacity: 0.5 }, micG);
  // house light wash on the seats + seats/audience
  const houseWash = el('rect', { x: 0, y: 700, width: 1080, height: 800, fill: 'url(#gHouse)', opacity: 0 }, wide);
  const ROWS = [{ y: 830, w: 74, a: 42 }, { y: 1010, w: 88, a: 48 }, { y: 1210, w: 104, a: 54 }];
  const SEATS = [];
  ROWS.forEach((r, ri) => { for (const side of [-1, 1]) for (let i = 0; i < 4; i++) SEATS.push({ ri, side, i, x: 540 + side * (r.a + (i + 0.5) * r.w * 1.12), y: r.y, w: r.w }); });
  const isCoat = s => s.ri === 0 && s.side === -1 && s.i === 0;          // front row, left block, aisle seat
  const COAT_SEAT = SEATS.find(isCoat);
  // who is in the room each night (indices into SEATS; the coat seat is always filled)
  const order = [17, 2, 12, 7, 21, 9, 4, 14, 19, 1, 22, 6, 11, 16, 3, 20, 10, 5, 13, 18, 15, 8, 23];   // never 0 (= coat seat)
  const COUNTS = [2, 5, 10, 24];
  const filledAt = n => new Set([0, ...order.slice(0, COUNTS[n] - 1)]);
  el('path', { d: 'M 505 720 L 575 720 L 610 1500 L 470 1500 Z', fill: '#1A0F0C', opacity: 0.6 }, wide);   // aisle carpet
  const audG = el('g', {}, wide), seatEls = [];
  SEATS.forEach((s, k) => {
    const g = el('g', {}, audG), w = s.w, top = s.y - w * 0.72, coat = isCoat(s);
    const person = el('g', {}, g);
    const shoulder = coat ? MUSTARD : ['#2B2521', '#302722', '#262628', '#2E2A24', '#33282A'][k % 5];
    el('rect', { x: s.x - w * 0.42, y: top - w * 0.34, width: w * 0.84, height: w * 0.5, rx: w * 0.24, fill: shoulder }, person);
    if (coat) { el('rect', { x: s.x - w * 0.42, y: top - w * 0.34, width: w * 0.84, height: w * 0.16, rx: w * 0.08, fill: '#E8BC50', opacity: 0.55 }, person);   // stage light catching the coat
      el('path', { d: `M ${P(s.x - w * 0.1, top - w * 0.3)} L ${P(s.x, top - w * 0.12)} L ${P(s.x + w * 0.1, top - w * 0.3)}`, stroke: MUSTARD_D, 'stroke-width': 3, fill: 'none' }, person); }
    el('circle', { cx: s.x, cy: top - w * 0.5, r: w * 0.22, fill: coat ? '#2A1D16' : '#1C1816' }, person);
    el('path', { d: `M ${P(s.x - w * 0.17, top - w * 0.6)} A ${f1(w * 0.22)} ${f1(w * 0.22)} 0 0 1 ${P(s.x + w * 0.17, top - w * 0.6)}`, stroke: IVORY, 'stroke-width': 2, fill: 'none', opacity: 0.28 }, person);
    // seat back
    el('rect', { x: s.x - w * 0.47, y: top, width: w * 0.94, height: w * 0.8, rx: w * 0.14, fill: '#2E1714' }, g);
    el('rect', { x: s.x - w * 0.47, y: top, width: w * 0.94, height: w * 0.12, rx: w * 0.06, fill: '#5A2E24', opacity: 0.7 }, g);
    seatEls.push({ person, g });
  });
  // a faint brass plate on the coat seat's aisle end (continuity mark that survives the cut)
  const plate = el('rect', { x: COAT_SEAT.x + COAT_SEAT.w * 0.32, y: COAT_SEAT.y - COAT_SEAT.w * 0.62, width: 9, height: 12, rx: 2, fill: '#B98B3E', opacity: 0.75 }, audG);
  // aisle carpet strip
  const wideVig = el('rect', { width: 1080, height: 1920, fill: 'url(#gVig)' }, wideRoot);

  /* ======================= CLOSE SHOT (profile at the stage edge) ======================= */
  const close = el('g', { style: 'display:none' }, svg);
  el('rect', { width: 1080, height: 1920, fill: '#0A0908' }, close);
  const cam = el('g', {}, close);
  const EDGE = 600, STOP = 1120, FLOOR = 1520;
  // curtain behind the performer (upper right) lit by the spot
  el('rect', { x: EDGE - 40, y: 0, width: 1200, height: STOP, fill: '#1E0F0D' }, cam);
  for (let i = 0; i < 12; i++) el('line', { x1: EDGE + i * 60, x2: EDGE + i * 60, y1: 0, y2: STOP, stroke: '#000', 'stroke-width': 18, opacity: 0.3, filter: 'url(#b8)' }, cam);
  el('ellipse', { cx: 790, cy: 760, rx: 330, ry: 470, fill: '#FFE7C2', opacity: 0.16, filter: 'url(#b40)' }, cam);
  // house (left): blurred audience rows behind the coat
  const crowd = el('g', { filter: 'url(#b8)' }, cam);
  for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) {
    const x = -60 + i * 78 + (r % 2) * 38 + hash(i, r) * 18, y = 1000 + r * 120 + hash(r, i) * 16, sc = 0.7 + r * 0.17;
    if (x > EDGE - 60 + r * 10) continue;
    el('rect', { x: x - 34 * sc, y: y + 20 * sc, width: 68 * sc, height: 70 * sc, rx: 26 * sc, fill: ['#2C2521', '#332A24', '#28262A'][(i + r) % 3] }, crowd);
    el('circle', { cx: x, cy: y, r: 24 * sc, fill: '#1F1A17' }, crowd);
    el('path', { d: `M ${P(x - 18 * sc, y - 10 * sc)} A ${f1(24 * sc)} ${f1(24 * sc)} 0 0 1 ${P(x + 18 * sc, y - 10 * sc)}`, stroke: '#E9D9BC', 'stroke-width': 3, fill: 'none', opacity: 0.25 }, crowd);
  }
  // stage block (right): top surface + front face with lit lip
  el('rect', { x: EDGE, y: STOP, width: 600, height: FLOOR - STOP + 400, fill: '#140D0A' }, cam);
  el('rect', { x: EDGE, y: STOP - 10, width: 600, height: 12, fill: '#4A3426' }, cam);
  el('line', { x1: EDGE, x2: 1200, y1: STOP - 10, y2: STOP - 10, stroke: IVORY, 'stroke-width': 2.5, opacity: 0.45 }, cam);
  el('line', { x1: EDGE, x2: EDGE, y1: STOP - 10, y2: FLOOR + 400, stroke: '#000', 'stroke-width': 6, opacity: 0.5 }, cam);
  // the same aisle seat, in profile (back + cushion), with its brass plate
  const seatC = el('g', { transform: 'translate(50 0)' }, cam);
  el('path', { d: 'M 210 1080 Q 196 1080 196 1100 L 206 1400 L 250 1400 L 246 1100 Q 244 1080 230 1080 Z', fill: '#3A1C17' }, seatC);
  el('rect', { x: 206, y: 1320, width: 220, height: 46, rx: 14, fill: '#3A1C17' }, seatC);
  el('rect', { x: 226, y: 1366, width: 16, height: 150, fill: '#1A0E0B' }, seatC); el('rect', { x: 396, y: 1366, width: 16, height: 150, fill: '#1A0E0B' }, seatC);
  el('rect', { x: 230, y: 1250, width: 12, height: 18, rx: 3, fill: '#B98B3E', opacity: 0.85 }, seatC);
  const coatFig = makeFig(cam, { hr: 38, len: { th: 120, sh: 120, ua: 112, fa: 108 }, w: { t: 92, l: 40, a: 32, hand: 18 }, rim: '#FFE7C0', rimOp: 0.45,
    col: { legs: '#1C1917', armB: MUSTARD_D, body: MUSTARD, head: '#2A1D16', hair: '#2A1D16', arm: MUSTARD, skin: SKIN, skinB: '#A9826A' },
    hairD: (h, r) => `M ${P(h[0] - r * 1.05, h[1] + r * 0.2)} C ${P(h[0] - r * 1.2, h[1] - r * 1.2)} ${P(h[0] + r * 0.8, h[1] - r * 1.4)} ${P(h[0] + r * 0.9, h[1] - r * 0.3)} L ${P(h[0] + r * 0.2, h[1] - r * 0.5)} L ${P(h[0] - r * 0.6, h[1] + r * 0.9)} Z` });
  const perfFig = makeFig(cam, { hr: 36, len: { th: 118, sh: 116, ua: 112, fa: 108 }, w: { t: 84, l: 38, a: 30, hand: 17 }, rim: IVORY, rimOp: 0.55,
    col: { legs: '#0C0A09', armB: '#0C0A09', body: '#0F0C0B', head: '#0F0C0B', hair: '#0F0C0B', arm: '#110E0C', skin: SKIN, skinB: '#0F0C0B' } });
  const coatFace = el('path', { fill: '#B88E70' }, cam);
  const clasp = el('g', {}, cam);
  const claspGlow = el('circle', { r: 70, fill: '#FFE3B5', opacity: 0, filter: 'url(#b24)' }, clasp);
  const closeVig = el('rect', { x: -500, y: -500, width: 2200, height: 3000, fill: 'url(#gVig)' }, close);

  /* ---------- text + global layers ---------- */
  const textG = el('g', {}, svg);
  const txt = (lines, size, y0, gap) => { const g = el('g', { filter: 'url(#tsh)' }, textG); lines.forEach((s, i) => { const e = el('text', { x: 540, y: y0 + i * gap, 'text-anchor': 'middle', 'font-family': 'Nunito', 'font-weight': 900, 'font-size': size, 'letter-spacing': 2, fill: TEXT }, g); e.textContent = s; }); return g; };
  const tFirst = txt(['THE FIRST SHOW.'], 72, 236, 0);
  const tFinal = txt(['YOU WERE THERE', 'WHEN THE ROOM WAS EMPTY.'], 60, 330, 86);
  el('rect', { width: 1080, height: 1920, filter: 'url(#grain)' }, svg);
  const dip = el('rect', { width: 1080, height: 1920, fill: '#000', opacity: 0 }, svg);

  /* ---------- wide-shot performer poses ---------- */
  // front-facing silhouette standing at (x, footY); look: -1 = toward the coat seat (down-left), lean in px
  const standPose = (x, y, o = {}) => {
    const s = 1.12 * (1 + (y - 628) * 0.004), look = o.look || 0, lean = (o.lean || 0) + look * 3;
    const hip = [x + lean * 0.3, y - 92 * s + (o.bob || 0)], sh = [x + lean, hip[1] - 66 * s], head = [sh[0] + look * 4, sh[1] - 24 * s + Math.abs(look) * 3];
    const fl = o.feet || [[x - 11 * s, y], [x + 11 * s, y]];
    return { lookV: look, s, hip, sh, head, feet: fl, hands: o.hands || [[hip[0] - 24 * s, hip[1] + 8 * s], [hip[0] + 24 * s, hip[1] + 8 * s]], knee: -0.15, kneeB: 0.15, elbow: 0.3, elbowB: -0.3, rimOff: [1.5, -1.5] };
  };
  // planted-foot walk from A to B in n steps between t0 and t1 (one foot moves at a time)
  const walk = (t, t0, t1, A, B, n) => {
    const u = clamp((t - t0) / (t1 - t0)), k = Math.min(n - 1, Math.floor(u * n)), f = u * n - k, e = ss(clamp(f));
    const at = q => L2(A, B, q), half = 10;
    const dir = [B[0] - A[0], B[1] - A[1]], dl = Math.hypot(...dir) || 1, perp = [-dir[1] / dl * half, dir[0] / dl * half];
    // foot j positions: lead foot lands at step k+1
    const footPos = idx => { const q = idx / n; const p = at(q); return p; };
    let f0, f1_;
    const moving = k % 2, stillIdx = k, movIdx = k + 1;
    const still = footPos(stillIdx), from = footPos(Math.max(0, k - 1)), to = footPos(movIdx);
    const mv = L2(from, to, e); mv[1] -= 7 * Math.sin(Math.PI * e);
    if (u >= 1) { const end = footPos(n); return { hipAt: end, feet: [[end[0] - 11, end[1]], [end[0] + 11, end[1]]], bob: 0 }; }
    const fA = moving ? mv : still, fB = moving ? still : mv;
    const hipAt = L2(at(k / n), at((k + 1) / n), ss(clamp(f * 1.05)));
    return { hipAt, feet: [[fA[0] + perp[0] * 0.3 - 8, fA[1]], [fB[0] + 8, fB[1]]], bob: -3 * Math.sin(Math.PI * e) };
  };

  function renderWide(t) {
    const n = nightAt(t), N = NIGHTS[n];
    posterTxt.textContent = N[1]; soldOut.style.display = n === 3 ? '' : 'none';
    set(posterLit, { opacity: (n === 3 ? 0.12 : 0.05).toFixed(3) });
    const filled = filledAt(n); seatEls.forEach((s, k) => s.person.style.display = filled.has(k) ? '' : 'none');
    set(houseWash, { opacity: f1(N[4] + (n === 3 ? 0.25 * Math.exp(-(t - 10) / 1.5) : 0)) });
    // performer per night
    let pose, px;
    if (n === 0) { px = 540; const look = -kf([[0, 0.35], [0.5, 0.35], [0.9, 1], [2.6, 1], [3.0, 0.6]], t); pose = standPose(px, 628, { look, lean: look * 2 }); }
    else if (n === 1) { px = 540; const look = -kf([[3.2, 0.2], [4.3, 0.2], [4.6, 0.9], [5.4, 0.9], [5.8, 0.2]], t); pose = standPose(px, 628, { look }); }
    else if (n === 2) {
      const look = -kf([[6.6, 0], [7.0, 0], [7.35, 1], [8.1, 1], [8.4, 0.2]], t);
      if (t < 8.35) { px = 420; pose = standPose(px, 628, { look }); }
      else { const w = walk(t, 8.35, 9.15, [420, 628], [540, 628], 2); px = w.hipAt[0]; pose = standPose(px, 628, { look, feet: w.feet, bob: w.bob }); }
    } else {
      // full house: enter from stage right, walk to the mic, pause, turn to the front row, walk past the mic to the edge
      const look = -kf([[10, -0.2], [12.4, -0.1], [12.95, -0.1], [13.25, 1], [15, 1]], t);
      if (t < 12.35) { const w = walk(t, 10.55, 12.35, [800, 628], [566, 628], 4); px = w.hipAt[0]; pose = standPose(px, 628, { look, feet: w.feet, bob: w.bob }); }
      else if (t < 13.4) { px = 566; pose = standPose(px, 628, { look, lean: -3 * sm(t, 13.0, 0.3) }); }
      else { const w = walk(t, 13.4, 14.65, [566, 628], [468, 648], 3); px = w.hipAt[0]; pose = standPose(px, w.hipAt[1], { look, feet: w.feet, bob: w.bob, lean: -3 }); }
    }
    performerW.update(pose);
    { const lk = (pose.lookV || 0), h = pose.head, hr = 15 * pose.s, a = Math.abs(lk); set(nose, { opacity: clamp(a * 1.6 - 0.3).toFixed(2), d: `M ${P(h[0] - hr * 0.7 * Math.sign(-lk || 1), h[1] - hr * 0.35)} L ${P(h[0] - (hr + 7) * Math.sign(-lk || 1), h[1] + hr * 0.15)} L ${P(h[0] - hr * 0.7 * Math.sign(-lk || 1), h[1] + hr * 0.5)} Z` }); }
    // the mic sits in front of the performer when they are behind it
    wide.insertBefore(micG, pose.feet[0][1] > 640 ? performerW.g : performerW.g.nextSibling);
    // spotlight follows the performer
    const pc = [pose.hip[0], Math.max(pose.feet[0][1], pose.feet[1][1]) + 2];
    set(pool, { cx: f1(pc[0]), cy: f1(pc[1]), fill: 'url(#gPool)', opacity: f1(N[3] * 1.6) });
    set(cone, { d: `M ${f1(pc[0] - 40)} 250 L ${f1(pc[0] + 40)} 250 L ${f1(pc[0] + 150)} ${f1(pc[1])} L ${f1(pc[0] - 150)} ${f1(pc[1])} Z`, fill: N[2], opacity: f1(N[3] * 0.55) });
    pool.setAttribute('style', `fill:${N[2]}`);
  }

  function renderClose(t) {
    // camera: steady, then a slow push onto the hands for the ending
    const push = sm(t, 18.9, 1.6), s = lerp(1, 1.85, push), cx = lerp(560, 600, push), cy = lerp(1060, 1070, push);
    set(cam, { transform: `translate(540 960) scale(${s.toFixed(4)}) translate(${f1(-cx)} ${f1(-cy)})` });
    const crouch = sm(t, 15.1, 0.85), reach = sm(t, 15.85, 0.75), take = sm(t, 15.9, 0.8);
    const C = [EDGE - 18, STOP - 34];                                    // the clasp point, just past the stage lip
    // performer (on stage, facing left)
    const pHip = L2([735, 890], [752, 1000], crouch), pSh = L2([730, 735], [676, 868], crouch), pHead = L2([724, 684], [644, 822], crouch);
    const pFeet = [L2([762, STOP - 6], [866, STOP - 8], crouch), L2([690, STOP - 6], [652, STOP - 8], crouch)];
    const pHandRest = L2([702, 900], [680, 1030], crouch);
    const pHandF = L2(pHandRest, [C[0] + 8, C[1] - 8], reach);
    const ph = perfFig.update({ hip: pHip, sh: pSh, head: pHead, feet: pFeet, hands: [L2([760, 905], [735, 1040], crouch), pHandF], knee: crouch > 0.5 ? 1 : -1, kneeB: crouch > 0.5 ? 1 : -1, elbow: -0.25, elbowB: -0.2, footDir: -1, rimOff: [3, -3], s: 1 });
    // the coat (seated in the aisle seat, facing right): looks up, leans, reaches, takes the hand
    const lean = sm(t, 15.6, 0.7), look = sm(t, 15.3, 0.5);
    const cHip = [350, 1316], cSh = L2([344, 1146], [398, 1160], lean), cHead = L2([352, 1088], [424, 1100], lean);
    const cHandRest = [452, 1296];
    const cHandF = L2(cHandRest, [C[0] - 8, C[1] + 6], take);
    coatFig.update({ hip: cHip, sh: cSh, head: [cHead[0] + 4 * look, cHead[1] - 6 * look], feet: [[482, FLOOR - 14], [512, FLOOR - 14]], hands: [[430, 1310], cHandF], knee: -1, kneeB: -1, elbow: 0.3, elbowB: 0.2, footDir: 1, rimOff: [3, -3], s: 1 });
    { const h = [cHead[0] + 4 * look, cHead[1] - 6 * look], r = 38; set(coatFace, { d: `M ${P(h[0] + r * 0.25, h[1] - r * 0.85)} A ${r} ${r} 0 0 1 ${P(h[0] + r * 0.55, h[1] + r * 0.82)} Q ${P(h[0] + r * 0.45, h[1])} ${P(h[0] + r * 0.25, h[1] - r * 0.85)} Z` }); }
    // clasp glow (quiet)
    const k = t - CLASP;
    set(claspGlow, { cx: f1(C[0]), cy: f1(C[1]), opacity: (k > 0 ? 0.22 + 0.18 * Math.exp(-k / 0.8) : 0).toFixed(3) });
  }

  window.renderAt = t => {
    const isClose = t >= CUT;
    wideRoot.style.display = isClose ? 'none' : ''; close.style.display = isClose ? '' : 'none';
    if (isClose) renderClose(t); else renderWide(t);
    // quick lighting changes between nights (a short dip, not a fade to black)
    let d = 0; DIPS.forEach(td => { d = Math.max(d, 1 - Math.abs(t - td) / 0.16); });
    set(dip, { opacity: (clamp(d) * 0.92).toFixed(3) });
    set(tFirst, { opacity: (1 - sm(t, 2.6, 0.4)).toFixed(3) });
    set(tFinal, { opacity: sm(t, 19.4, 0.7).toFixed(3), transform: `translate(0 ${f1(10 * (1 - sm(t, 19.4, 0.7)))})` });
  };
  window.CONT = { COAT_SEAT, SEATS, filledAt, COUNTS, isCoat };
  window.ready = (async () => { try { await document.fonts.load('900 72px Nunito'); } catch (e) {} await document.fonts.ready; window.renderAt(0); })();
})();
