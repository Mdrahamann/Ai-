/* I SAVED YOU SOME. — 38 s vertical short. The whole film is a pure function of time: window.renderAt(t).
   Layered SVG. Sets: kitchen table (hero angle, reused), front hall, three close inserts (switch, chipped plate, chair+foot).
   Characters: Mum (young / older) and Daughter (young / older) built from one rounded rig with 2-bone arm IK. */
(() => {
  const NS = 'http://www.w3.org/2000/svg', svg = document.getElementById('art');
  const el = (tag, a = {}, parent) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); if (parent) parent.appendChild(e); return e; };
  const set = (e, a) => { for (const k in a) e.setAttribute(k, a[k]); };
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, u) => a + (b - a) * u;
  const pr = (t, a, d) => clamp((t - a) / d), ss = u => u * u * (3 - 2 * u), sm = (t, a, d) => ss(pr(t, a, d));
  const hash = (i, k = 0) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
  const f1 = v => (+v).toFixed(1), P = (x, y) => `${f1(x)} ${f1(y)}`, L2 = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
  const kf = (keys, t) => { if (t <= keys[0][0]) return keys[0][1]; for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) { const [ta, a] = keys[i - 1], [tb, b] = keys[i], u = ss((t - ta) / (tb - ta)); return Array.isArray(a) ? a.map((v, j) => lerp(v, b[j], u)) : lerp(a, b, u); } return keys[keys.length - 1][1]; };
  const DUR = 38;

  /* ---------------- defs ---------------- */
  const defs = el('defs', {}, svg);
  const lg = (id, x1, y1, x2, y2, stops, extra = {}) => { const g = el('linearGradient', { id, x1, y1, x2, y2, ...extra }, defs); stops.forEach(([o, c, op = 1]) => el('stop', { offset: o, 'stop-color': c, 'stop-opacity': op }, g)); };
  const rg = (id, cx, cy, r, stops, extra = {}) => { const g = el('radialGradient', { id, cx, cy, r, ...extra }, defs); stops.forEach(([o, c, op = 1]) => el('stop', { offset: o, 'stop-color': c, 'stop-opacity': op }, g)); };
  rg('gKWall', 0.5, 0.32, 0.75, [[0, '#F3D9AE'], [0.45, '#D9B07E'], [1, '#6E4A33']]);
  lg('gTableTop', 0, 0, 0, 1, [[0, '#E9D6B4'], [1, '#F6E7CB']]);
  lg('gCloth', 0, 0, 0, 1, [[0, '#E8D2AE'], [0.7, '#B89A72'], [1, '#5E4630']]);
  lg('gFloor', 0, 0, 0, 1, [[0, '#4A3021'], [1, '#22150E']]);
  rg('gLampGlow', 0.5, 0.5, 0.5, [[0, '#FFE2A8', 0.85], [0.4, '#FFC77A', 0.35], [1, '#FFC77A', 0]]);
  lg('gCone', 0, 0, 0, 1, [[0, '#FFE6B0', 0.30], [1, '#FFE6B0', 0]]);
  lg('gHall', 0, 0, 1, 0, [[0, '#7A5A44'], [0.35, '#3C3F55'], [1, '#232B45']]);
  lg('gDoorGlass', 0, 0, 0, 1, [[0, '#9EC2F0'], [1, '#5D7FB8']]);
  lg('gNight', 0, 0, 0, 1, [[0, '#0D1A38'], [1, '#26406E']]);
  lg('gHallFloor', 0, 0, 0, 1, [[0, '#4B3A33'], [1, '#1F1A1C']]);
  rg('gWarmSpill', 0.0, 0.5, 0.9, [[0, '#FFC48A', 0.55], [1, '#FFC48A', 0]]);
  rg('gVig', 0.5, 0.46, 0.78, [[0.55, '#000000', 0], [1, '#0B0605', 0.6]]);
  lg('shadeBody', 0, 0, 1, 0, [[0, '#FFF2DA', 0.10], [0.45, '#000000', 0], [1, '#1A0E08', 0.30]]);
  rg('shadeHead', 0.36, 0.3, 0.85, [[0, '#FFF2DA', 0.12], [0.5, '#000000', 0], [1, '#20100A', 0.28]]);
  lg('gBowl', 0, 0, 1, 0, [[0, '#9DB7D4'], [0.45, '#6F8FB6'], [1, '#41608A']]);
  lg('gPlate', 0, 0, 1, 0, [[0, '#FFFDF7'], [1, '#E5DCCB']]);
  lg('gWall2', 0, 0, 0, 1, [[0, '#E6C9A0'], [1, '#B88E63']]);
  [2, 3, 5, 8, 14, 30].forEach(s => { const f = el('filter', { id: 'b' + s, x: '-50%', y: '-50%', width: '200%', height: '200%' }, defs); el('feGaussianBlur', { stdDeviation: s }, f); });
  { const f = el('filter', { id: 'tsh', x: '-20%', y: '-40%', width: '140%', height: '180%' }, defs); el('feDropShadow', { dx: 0, dy: 5, stdDeviation: 9, 'flood-color': '#120A06', 'flood-opacity': 0.8 }, f); }
  { const p = el('pattern', { id: 'check', width: 48, height: 48, patternUnits: 'userSpaceOnUse' }, defs); el('rect', { width: 48, height: 48, fill: '#F2E3C6' }, p); el('rect', { width: 48, height: 9, y: 20, fill: '#C9715E', opacity: 0.22 }, p); el('rect', { height: 48, width: 9, x: 20, fill: '#C9715E', opacity: 0.22 }, p); }

  el('rect', { width: 1080, height: 1920, fill: '#120B08' }, svg);
  const sets = {}; const mkSet = n => (sets[n] = el('g', {}, svg));

  /* ======================= CHARACTER RIG ======================= */
  const ik = (sx, sy, tx, ty, l1, l2, out) => {
    let dx = tx - sx, dy = ty - sy, d = Math.hypot(dx, dy) || 1e-3; const dm = Math.min(d, l1 + l2 - 0.5), miss = Math.max(0, d - dm);
    const a = Math.atan2(dy, dx), A = Math.acos(clamp((l1 * l1 + dm * dm - l2 * l2) / (2 * l1 * dm), -1, 1));
    const c1 = [sx + l1 * Math.cos(a + A), sy + l1 * Math.sin(a + A)], c2 = [sx + l1 * Math.cos(a - A), sy + l1 * Math.sin(a - A)];
    const sc = c => (c[0] - sx) * out + (c[1] - sy) * 0.6; const e = sc(c1) >= sc(c2) ? c1 : c2;
    return { e, w: [sx + dx / d * dm, sy + dy / d * dm], miss };
  };
  const ARM1 = 166, ARM2 = 156; let maxMiss = 0, missAt = '';
  const HAIR = {
    mum: { back: 'M -30 -150 a 40 40 0 1 0 80 0 a 40 40 0 1 0 -80 0 Z', front: 'M -88 -4 C -92 -84 -46 -120 4 -118 C 56 -118 96 -86 88 -6 C 78 -44 46 -66 6 -62 C -24 -78 -66 -48 -88 -4 Z' },
    dau: { back: 'M 46 -100 C 124 -100 138 -6 116 64 C 108 86 88 80 94 56 C 108 -2 98 -60 36 -84 Z', front: 'M -88 -4 C -94 -86 -40 -120 0 -120 C 40 -120 94 -86 88 -4 C 80 -52 50 -74 8 -78 L 0 -62 L -8 -78 C -50 -74 -80 -52 -88 -4 Z' }
  };
  function makeChar(o, parent) {
    const wrap = el('g', o.clipY ? { 'clip-path': `url(#clip${o.id})` } : {}, parent);
    if (o.clipY) { const cp = el('clipPath', { id: 'clip' + o.id, clipPathUnits: 'userSpaceOnUse' }, defs); el('rect', { x: -2000, y: -2000, width: 6000, height: o.clipY + 2000 }, cp); }
    const g = el('g', {}, wrap);
    const legs = [-1, 1].map(() => el('path', { fill: 'none', stroke: o.pants, 'stroke-width': 62, 'stroke-linecap': 'round' }, g));
    const up = el('g', {}, g);
    const torso = el('path', { fill: o.coat }, up), torsoSh = el('path', { fill: 'url(#shadeBody)' }, up);
    const vneck = o.vneck ? el('path', { fill: o.vneck }, up) : null;
    const detail = el('path', { fill: 'none', stroke: o.coatD, 'stroke-width': 5, 'stroke-linecap': 'round', opacity: 0.75 }, up);
    const damp = o.damp ? el('g', {}, up) : null;
    if (damp) { for (let i = 0; i < 9; i++) el('ellipse', { rx: 16 + hash(i, 1) * 22, ry: 12 + hash(i, 2) * 16, fill: '#2A1520', opacity: 0.14, filter: 'url(#b5)' }, damp); for (let i = 0; i < 10; i++) el('circle', { r: 2.5 + hash(i, 4) * 2, fill: '#E6F0FF', opacity: 0.6 }, damp); }
    const scarf = o.scarf ? el('path', { fill: o.scarf }, up) : null;
    const badge = o.badge ? el('g', {}, up) : null;
    if (badge) { el('rect', { x: -2, y: -58, width: 4, height: 40, fill: '#20304F' }, badge); el('rect', { x: -20, y: -20, width: 40, height: 54, rx: 5, fill: '#F7F7F2', stroke: '#8A9AB0', 'stroke-width': 2 }, badge); el('rect', { x: -20, y: -20, width: 40, height: 12, rx: 4, fill: '#3E7FC1' }, badge); el('circle', { cx: 0, cy: 8, r: 8, fill: '#C9B8A6' }, badge); el('rect', { x: -12, y: 20, width: 24, height: 4, fill: '#9AA5B5' }, badge); }
    const neck = el('rect', { width: 46, height: 66, rx: 18, fill: o.skinD }, up);
    const head = el('g', {}, up);
    const hairBack = o.hair.back ? el('path', { d: o.hair.back, fill: o.hairC }, head) : null;
    const ears = [-1, 1].map(() => el('ellipse', { rx: 14, ry: 20, fill: o.skinD }, head));
    const face = el('ellipse', { rx: 84, ry: 92, fill: o.skin }, head), faceSh = el('ellipse', { rx: 84, ry: 92, fill: 'url(#shadeHead)' }, head);
    const blush = [-1, 1].map(() => el('ellipse', { rx: 15, ry: 9, fill: '#E8705E', opacity: 0.22 }, head));
    const lines = o.lines ? el('path', { fill: 'none', stroke: o.skinD, 'stroke-width': 3.2, 'stroke-linecap': 'round', opacity: 0.75 }, head) : null;
    const nose = el('path', { fill: 'none', stroke: o.skinD, 'stroke-width': 5, 'stroke-linecap': 'round' }, head);
    const eyes = [-1, 1].map(() => el('ellipse', { rx: 10.5, ry: 13, fill: '#23181A' }, head));
    const glints = [-1, 1].map(() => el('circle', { r: 3.6, fill: '#FFFFFF', opacity: 0.9 }, head));
    const lids = [-1, 1].map(() => el('path', { fill: 'none', stroke: '#3A2420', 'stroke-width': 4.5, 'stroke-linecap': 'round', opacity: 0 }, head));
    const brows = [-1, 1].map(() => el('path', { fill: 'none', stroke: o.browC || o.hairC, 'stroke-width': 7, 'stroke-linecap': 'round' }, head));
    const mouth = el('path', { fill: 'none', stroke: '#5A2620', 'stroke-width': 5.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, head);
    const hairG = el('g', {}, head); el('path', { d: o.hair.front, fill: o.hairC }, hairG);
    if (o.streak) el('path', { d: 'M -60 -70 C -40 -96 -10 -104 6 -100 L 2 -86 C -20 -88 -44 -76 -58 -56 Z', fill: o.streak }, hairG);
    el('path', { d: 'M -50 -78 Q -16 -102 26 -96', fill: 'none', stroke: '#FFFFFF', 'stroke-width': 6, 'stroke-linecap': 'round', opacity: 0.14 }, hairG);
    const glasses = o.glasses ? el('g', {}, head) : null; const lens = [];
    if (glasses) [-1, 1].forEach(() => lens.push(el('rect', { width: 50, height: 38, rx: 14, fill: '#FFFFFF', 'fill-opacity': 0.14, stroke: '#6B3E26', 'stroke-width': 5 }, glasses)));
    const bridge = glasses ? el('path', { fill: 'none', stroke: '#6B3E26', 'stroke-width': 5 }, glasses) : null;
    const armG = el('g', {}, o.armLayer || g);
    const arms = [-1, 1].map(side => ({ side, sleeve: el('path', { fill: 'none', stroke: o.coat, 'stroke-width': 52, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, armG), shade: el('path', { fill: 'none', stroke: '#1A0E08', 'stroke-width': 18, 'stroke-linecap': 'round', opacity: 0.12 }, armG), cuff: el('circle', { r: 27, fill: o.coatD }, armG), hand: el('circle', { r: 25, fill: o.skin, stroke: o.skinD, 'stroke-width': 2.5 }, armG) }));
    const C = { g, armG, wrap, o, last: null };
    C.show = v => { wrap.style.display = v ? '' : 'none'; armG.style.display = v ? '' : 'none'; };
    C.update = p => {
      const depth = p.depth || 0, sc = (o.scale || 1) * (1 - 0.14 * depth), gy = (p.gy ?? 1700) - 90 * depth, hx = p.hx;
      const tr = `translate(${f1(hx)} ${f1(gy)}) scale(${sc.toFixed(4)})`;
      g.setAttribute('transform', tr); armG.setAttribute('transform', tr); wrap.setAttribute('opacity', (p.opacity ?? 1).toFixed(3)); armG.setAttribute('opacity', (p.opacity ?? 1).toFixed(3));
      const Lc = (x, y) => [(x - hx) / sc, (y - gy) / sc], W = (x, y) => [hx + x * sc, gy + y * sc];
      const sq = p.sq ?? 1, hipY = -330 + (p.bob || 0) - (p.hipUp || 0), th = 300 * (1 - 0.4 * (p.bend || 0)), sy = hipY - th - (p.shrug || 0) + (p.breath || 0);
      const fl = p.fl || { x: hx - 36, lift: 0 }, fr = p.fr || { x: hx + 36, lift: 0 };
      [fl, fr].forEach((f, k) => { const fx = (f.x - hx) / sc, ay = -26 - (f.lift || 0), hjx = (k ? 1 : -1) * 36 * sq; set(legs[k], { d: `M ${P(hjx, hipY + 10)} L ${P(fx, ay)}` }); });
      const lean = p.lean || 0, cr = Math.cos(lean * Math.PI / 180), sr = Math.sin(lean * Math.PI / 180), R = (x, y) => [x * cr - (y - hipY) * sr, hipY + x * sr + (y - hipY) * cr];
      up.setAttribute('transform', `rotate(${lean.toFixed(2)} 0 ${f1(hipY)})`);
      const sw = 104 * sq, hw = 116 * sq, hem = hipY + 52;
      const td = `M ${P(-sw * 0.55, sy - 10)} C ${P(-sw * 0.98, sy - 8)} ${P(-sw * 1.12, sy + 12)} ${P(-sw * 1.12, sy + 64)} L ${P(-hw * 1.06, hem - 16)} Q ${P(-hw * 1.06, hem)} ${P(-hw * 0.92, hem)} L ${P(hw * 0.92, hem)} Q ${P(hw * 1.06, hem)} ${P(hw * 1.06, hem - 16)} L ${P(sw * 1.12, sy + 64)} C ${P(sw * 1.12, sy + 12)} ${P(sw * 0.98, sy - 8)} ${P(sw * 0.55, sy - 10)} Z`;
      set(torso, { d: td }); set(torsoSh, { d: td });
      if (vneck) set(vneck, { d: `M ${P(-40 * sq, sy - 8)} L ${P(0, sy + 110)} L ${P(40 * sq, sy - 8)} Z` });
      set(detail, { d: o.detail === 'cardigan' ? `M ${P(-40 * sq, sy - 6)} L ${P(-2, sy + 112)} L ${P(-2, hem - 4)} M ${P(40 * sq, sy - 6)} L ${P(2, sy + 112)} M ${P(-6, sy + 150)} l 0 1 M ${P(-6, sy + 200)} l 0 1 M ${P(-6, sy + 250)} l 0 1` : o.detail === 'knit' ? `M ${P(-sw * 0.8, hem - 30)} L ${P(sw * 0.8, hem - 30)} M ${P(-sw * 0.8, hem - 18)} L ${P(sw * 0.8, hem - 18)} M ${P(-46 * sq, sy - 4)} Q ${P(0, sy + 30)} ${P(46 * sq, sy - 4)}` : `M ${P(0, sy + 16)} L ${P(0, hem - 4)} M ${P(-sw * 0.66, hipY - 20)} l 40 0 M ${P(sw * 0.66, hipY - 20)} l -40 0 M ${P(-30, sy - 6)} L ${P(0, sy + 40)} L ${P(30, sy - 6)}` });
      if (damp) [...damp.children].forEach((e, i) => { if (e.tagName === 'ellipse') set(e, { cx: f1((hash(i, 5) - 0.5) * 2 * sw), cy: f1(sy + 20 + hash(i, 6) * 220) }); else set(e, { cx: f1((hash(i, 7) - 0.5) * 2 * sw * 1.05), cy: f1(sy + 6 + hash(i, 8) * 120) }); });
      if (scarf) set(scarf, { d: `M ${P(-64 * sq, sy - 16)} Q ${P(0, sy + 34)} ${P(64 * sq, sy - 16)} L ${P(58 * sq, sy + 16)} Q ${P(0, sy + 62)} ${P(-58 * sq, sy + 16)} Z M ${P(-30, sy + 24)} l 30 0 l 10 120 l -34 6 Z` });
      if (badge) badge.setAttribute('transform', `translate(${f1(sw * 0.52)} ${f1(sy + 96)})`);
      const turn = p.turn || 0, hcx = turn * 10, hcy = sy - 106;
      set(neck, { x: f1(hcx - 23), y: f1(sy - 52) });
      head.setAttribute('transform', `translate(${f1(hcx)} ${f1(hcy)}) rotate(${(p.tilt || 0).toFixed(2)} 0 70)`);
      hairG.setAttribute('transform', `translate(${f1(turn * 9)} 0)`); if (hairBack) hairBack.setAttribute('transform', `translate(${f1(-turn * 8)} 0)`);
      ears.forEach((e, k) => { const s = k ? 1 : -1; set(e, { cx: f1(s * 82 * (1 - 0.18 * Math.abs(turn)) - turn * 12), cy: 10, opacity: (s * turn < -0.45 ? 0 : 1) }); });
      const frx = 84 * (1 - 0.05 * Math.abs(turn)); set(face, { rx: f1(frx) }); set(faceSh, { rx: f1(frx) });
      const gz = p.gaze || [0, 0], blink = clamp(p.blink || 0); let ld = '';
      const EX = [];
      [-1, 1].forEach((s, k) => {
        const ex = s * 31 * (1 - 0.22 * Math.abs(turn)) + turn * 26 + gz[0] * 5, ey = 6 + gz[1] * 4; EX.push([ex, ey]);
        const o_ = clamp(1 - blink, 0, 1);
        set(eyes[k], { cx: f1(ex), cy: f1(ey), ry: f1(Math.max(1.2, 13 * o_)), opacity: o_ < 0.15 ? 0 : 1 }); set(glints[k], { cx: f1(ex - 3 + gz[0] * 1.5), cy: f1(ey - 4), opacity: o_ > 0.5 ? 0.9 : 0 });
        set(lids[k], { d: `M ${P(ex - 12, ey + 1)} Q ${P(ex, ey + 8)} ${P(ex + 12, ey + 1)}`, opacity: o_ < 0.15 ? 1 : 0 });
        const by = ey - 27 - (p.raise || 0) * 9, inner = ex - s * 13, outer = ex + s * 15, wy = (p.worry || 0);
        set(brows[k], { d: `M ${P(outer, by + wy * 3)} Q ${P((inner + outer) / 2, by - 4 - wy * 2)} ${P(inner, by - wy * 9)}` });
        set(blush[k], { cx: f1(s * 46 + turn * 24), cy: 40, opacity: (0.14 + 0.2 * clamp(p.smile || 0)).toFixed(3) });
        if (lines) ld += `M ${P(ex + s * 20, ey - 6)} l ${f1(s * 9)} -5 M ${P(ex + s * 21, ey + 3)} l ${f1(s * 9)} 3 `;
      });
      if (lines) { const mxx = turn * 28; ld += o.lines > 1 ? `M ${P(mxx - 34, 30)} Q ${P(mxx - 40, 48)} ${P(mxx - 32, 62)} M ${P(mxx + 34, 30)} Q ${P(mxx + 40, 48)} ${P(mxx + 32, 62)}` : ''; set(lines, { d: ld }); }
      if (glasses) { const on = p.glassesOn ?? true; glasses.style.display = on ? '' : 'none'; EX.forEach(([ex, ey], k) => set(lens[k], { x: f1(ex - 25 - gz[0] * 5), y: f1(ey - 19 - gz[1] * 4) })); const a = EX[0], b = EX[1]; set(bridge, { d: `M ${P(a[0] + 25 - gz[0] * 5, a[1] - 6)} Q ${P((a[0] + b[0]) / 2 - gz[0] * 5, a[1] - 14)} ${P(b[0] - 25 - gz[0] * 5, b[1] - 6)} M ${P(a[0] - 25 - gz[0] * 5, a[1] - 6)} L ${P(-80 - turn * 10, -2)} M ${P(b[0] + 25 - gz[0] * 5, b[1] - 6)} L ${P(80 - turn * 10, -2)}` }); }
      set(nose, { d: `M ${P(turn * 34 - 6, 30)} Q ${P(turn * 34, 37)} ${P(turn * 34 + 6, 30)}` });
      const sm_ = p.smile || 0, mw = 18 + 6 * clamp(sm_), mx = turn * 28, my = 56, op = p.mouthOpen || 0;
      if (sm_ > 0.62 || op > 0.05) { const lo = my + Math.max(sm_, 0) * 16 + op * 16, hi = my + Math.max(0, sm_ - 0.4) * 4 - op * 3; set(mouth, { d: `M ${P(mx - mw, my)} Q ${P(mx, lo + 6)} ${P(mx + mw, my)} Q ${P(mx, hi)} ${P(mx - mw, my)} Z`, fill: '#7A2E2A' }); }
      else set(mouth, { d: `M ${P(mx - mw, my)} Q ${P(mx, my + sm_ * 22)} ${P(mx + mw, my)}`, fill: 'none' });
      const outW = {};
      arms.forEach(A => {
        const [shx, shy] = R(A.side * 94 * sq, sy + 32), tgt = A.side < 0 ? p.handL : p.handR, [tx, ty] = Lc(tgt[0], tgt[1]);
        const fo = A.side < 0 ? (p.foreL ?? 1) : (p.foreR ?? 1), r = ik(shx, shy, tx, ty, ARM1 * fo, ARM2 * fo, A.side);
        if (p.check && (p.opacity ?? 1) > 0.05 && r.miss > maxMiss) { maxMiss = r.miss; missAt = o.id + (A.side < 0 ? 'L' : 'R') + '@' + p.t; }
        const d = `M ${P(shx, shy)} L ${P(r.e[0], r.e[1])} L ${P(r.w[0], r.w[1])}`; set(A.sleeve, { d }); set(A.shade, { d });
        const fx = r.w[0] - r.e[0], fy = r.w[1] - r.e[1], fl_ = Math.hypot(fx, fy) || 1;
        set(A.cuff, { cx: f1(r.w[0] - fx / fl_ * 24), cy: f1(r.w[1] - fy / fl_ * 24) }); set(A.hand, { cx: f1(r.w[0]), cy: f1(r.w[1]) });
        outW[A.side] = W(r.w[0], r.w[1]);
      });
      C.last = { hands: outW, head: W(...R(hcx, hcy)), mouth: W(...R(hcx + turn * 28, hcy + 56)), sc };
      return C.last;
    };
    return C;
  }
  const LOOK = {
    mumY: { id: 'mumY', skin: '#D59A70', skinD: '#B97A52', coat: '#C97E86', coatD: '#A55E68', vneck: '#F3E6D2', detail: 'cardigan', pants: '#5B4A55', hair: HAIR.mum, hairC: '#6B4430', browC: '#5A3828', glasses: true, lines: 1 },
    mumO: { id: 'mumO', skin: '#D49A72', skinD: '#B37650', coat: '#6E3B4E', coatD: '#4E2636', scarf: '#D98A90', detail: 'coat', pants: '#3D3440', hair: HAIR.mum, hairC: '#D9D4CE', browC: '#A29A92', glasses: true, lines: 2, damp: true },
    dauY: { id: 'dauY', skin: '#C88760', skinD: '#A86A45', coat: '#2F7175', coatD: '#1F5256', badge: true, detail: 'coat', pants: '#2A3442', hair: HAIR.dau, hairC: '#2A1C17', browC: '#24160F' },
    dauO: { id: 'dauO', skin: '#C88760', skinD: '#A86A45', coat: '#5E8E83', coatD: '#456F65', detail: 'knit', pants: '#3A4150', hair: HAIR.dau, hairC: '#2A1C17', browC: '#24160F', streak: '#8E8A86', lines: 1 }
  };

  /* ---------------- small props ---------------- */
  function makeBowl(parent) { // upside-down bowl; origin = centre of its rim on the plate
    const g = el('g', {}, parent);
    el('ellipse', { cx: 0, cy: 6, rx: 104, ry: 20, fill: '#1A0F0A', opacity: 0.25, filter: 'url(#b5)' }, g);
    el('path', { d: 'M -98 0 C -98 -70 -52 -96 0 -96 C 52 -96 98 -70 98 0 Q 0 26 -98 0 Z', fill: 'url(#gBowl)' }, g);
    el('path', { d: 'M -98 0 Q 0 26 98 0 L 98 -10 Q 0 16 -98 -10 Z', fill: '#F3EEE2' }, g);
    el('ellipse', { cx: 0, cy: -96, rx: 38, ry: 10, fill: '#5878A0' }, g);
    el('path', { d: 'M -70 -40 C -66 -70 -40 -86 -12 -88', fill: 'none', stroke: '#FFFFFF', 'stroke-width': 8, 'stroke-linecap': 'round', opacity: 0.35 }, g);
    return g;
  }
  function makePlate(parent, chip, food) { // origin = plate centre
    const g = el('g', {}, parent);
    el('ellipse', { cx: 4, cy: 10, rx: 118, ry: 34, fill: '#1A0F0A', opacity: 0.25, filter: 'url(#b5)' }, g);
    el('ellipse', { rx: 114, ry: 36, fill: 'url(#gPlate)', stroke: '#BDB3A2', 'stroke-width': 2 }, g);
    el('ellipse', { rx: 84, ry: 25, fill: '#F1EADB', stroke: '#6F8FB6', 'stroke-width': 2.5, opacity: 0.95 }, g);
    if (chip) el('path', { d: 'M 104 -12 l 9 3 l -4 9 l -8 -1 Z', fill: '#C8B59A', stroke: '#8C7A62', 'stroke-width': 1.5 }, g);
    const fd = food ? el('g', {}, g) : null;
    if (fd) { el('path', { d: 'M -66 2 C -60 -34 -20 -44 6 -42 C 40 -42 66 -26 66 2 Q 0 20 -66 2 Z', fill: '#D9772E' }, fd); el('path', { d: 'M -50 -8 q 14 -14 30 -4 M -18 -26 q 16 -10 30 2 M 12 -10 q 16 -14 32 -2 M -36 -20 q 10 -8 20 0', fill: 'none', stroke: '#F0A24E', 'stroke-width': 6, 'stroke-linecap': 'round' }, fd); [[-30, -18], [10, -30], [30, -12], [-6, -6], [44, -4]].forEach(([x, y]) => el('ellipse', { cx: x, cy: y, rx: 6, ry: 3.5, fill: '#5E8F3A' }, fd)); }
    return { g, food: fd };
  }
  function makeSteam(parent, n = 3, scale = 1) {
    const ps = []; for (let i = 0; i < n; i++) ps.push(el('path', { fill: 'none', stroke: '#FFFFFF', 'stroke-width': 9 * scale, 'stroke-linecap': 'round', filter: 'url(#b3)' }, parent));
    return (cx, cy, t, a) => ps.forEach((e, i) => { const ph = t * 0.9 + i * 0.37, x0 = cx + (i - (n - 1) / 2) * 34 * scale; let d = `M ${P(x0, cy)}`; for (let k = 1; k <= 6; k++) { const y = cy - k * 34 * scale, x = x0 + Math.sin(ph * 4 + k * 0.9 + i) * 12 * scale * (k / 6 + 0.3); d += ` L ${P(x, y)}`; } set(e, { d, opacity: (a * (0.35 + 0.15 * Math.sin(ph * 3 + i))).toFixed(3) }); });
  }
  function makeFork(parent, s = 1) { const g = el('g', {}, parent); el('path', { d: `M 0 0 L 0 ${-80 * s}`, stroke: '#B8BCC4', 'stroke-width': 7 * s, 'stroke-linecap': 'round' }, g); el('path', { d: `M ${-9 * s} ${-80 * s} L ${-9 * s} ${-112 * s} M ${-3 * s} ${-80 * s} L ${-3 * s} ${-114 * s} M ${3 * s} ${-80 * s} L ${3 * s} ${-114 * s} M ${9 * s} ${-80 * s} L ${9 * s} ${-112 * s} M ${-10 * s} ${-80 * s} L ${10 * s} ${-80 * s}`, stroke: '#C9CDD4', 'stroke-width': 4 * s, 'stroke-linecap': 'round' }, g); return g; }
  function makeGlassesObj(parent) { const g = el('g', {}, parent); el('rect', { x: -48, y: -14, width: 42, height: 28, rx: 11, fill: '#FFFFFF', 'fill-opacity': 0.2, stroke: '#6B3E26', 'stroke-width': 5 }, g); el('rect', { x: 6, y: -14, width: 42, height: 28, rx: 11, fill: '#FFFFFF', 'fill-opacity': 0.2, stroke: '#6B3E26', 'stroke-width': 5 }, g); el('path', { d: 'M -6 -6 Q 0 -12 6 -6 M -48 -6 L -66 4 M 48 -6 L 66 4', fill: 'none', stroke: '#6B3E26', 'stroke-width': 5 }, g); return g; }
  function makeBag(parent, kind) { // origin = handle grip point (hand); hangs down
    const g = el('g', {}, parent);
    if (kind === 'work') { el('path', { d: 'M -40 70 Q -36 0 0 0 Q 36 0 40 70', fill: 'none', stroke: '#2C2A30', 'stroke-width': 9 }, g); el('path', { d: 'M -86 64 L 86 64 L 98 236 Q 0 248 -98 236 Z', fill: '#3B3842' }, g); el('path', { d: 'M -80 100 L 80 100', stroke: '#55515E', 'stroke-width': 5 }, g); }
    else { el('path', { d: 'M -46 70 Q -40 0 0 0 Q 40 0 46 70', fill: 'none', stroke: '#C8B48E', 'stroke-width': 10 }, g); el('path', { d: 'M 40 76 l 28 -120 l 18 4 l -20 118 Z', fill: '#E2B46A' }, g); el('path', { d: 'M -60 70 l -10 -80 l 14 -2 l 8 82 Z M -44 70 l 2 -70 l 12 0 l -2 70 Z', fill: '#6FA45A' }, g); el('path', { d: 'M -92 66 L 92 66 L 100 238 Q 0 250 -100 238 Z', fill: '#EDE2CC' }, g); el('path', { d: 'M -92 66 L 92 66 L 92 84 L -92 84 Z', fill: '#D4C6A8' }, g); el('circle', { cx: 0, cy: 150, r: 22, fill: 'none', stroke: '#C97E86', 'stroke-width': 6 }, g); }
    return g;
  }

  /* ======================= SET: KITCHEN TABLE (hero angle) ======================= */
  const hero = mkSet('hero'); const heroW = el('g', {}, hero);
  const TB = 1150; // back edge of the table top
  el('rect', { x: -400, y: -400, width: 1900, height: 1700, fill: 'url(#gKWall)' }, heroW);
  // window (left) with night outside, rain only in part 2
  el('rect', { x: 40, y: 380, width: 230, height: 300, rx: 10, fill: '#5B3B28' }, heroW);
  el('rect', { x: 56, y: 396, width: 198, height: 268, rx: 6, fill: 'url(#gNight)' }, heroW);
  const winRain = el('path', { stroke: '#9FB8E8', 'stroke-width': 2, opacity: 0.0, 'stroke-linecap': 'round' }, heroW);
  el('path', { d: 'M 155 396 L 155 664 M 56 530 L 254 530', stroke: '#5B3B28', 'stroke-width': 10 }, heroW);
  el('rect', { x: 30, y: 676, width: 250, height: 16, rx: 4, fill: '#6E4A33' }, heroW);
  el('rect', { x: 70, y: 640, width: 38, height: 36, rx: 6, fill: '#7FA36A' }, heroW); el('path', { d: 'M 89 640 q -16 -30 -4 -52 M 89 640 q 14 -26 4 -48 M 89 640 q 0 -30 0 -50', stroke: '#5E8F3A', 'stroke-width': 8, fill: 'none', 'stroke-linecap': 'round' }, heroW);
  // shelf with jars (right)
  el('rect', { x: 740, y: 700, width: 280, height: 14, fill: '#6E4A33' }, heroW);
  [[770, 640, 44, '#C9715E'], [830, 620, 50, '#E2B46A'], [895, 650, 40, '#7FA0C0'], [950, 630, 46, '#D8C6A0']].forEach(([x, y, w, c]) => { el('rect', { x, y, width: w, height: 700 - y, rx: 8, fill: c, opacity: 0.9 }, heroW); el('rect', { x: x - 2, y: y - 10, width: w + 4, height: 12, rx: 3, fill: '#5B3B28' }, heroW); });
  // clock
  const CLK = [860, 470];
  el('circle', { cx: CLK[0], cy: CLK[1], r: 84, fill: '#5B3B28' }, heroW); el('circle', { cx: CLK[0], cy: CLK[1], r: 72, fill: '#FBF3E2' }, heroW);
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; el('line', { x1: CLK[0] + Math.sin(a) * 60, y1: CLK[1] - Math.cos(a) * 60, x2: CLK[0] + Math.sin(a) * (i % 3 ? 66 : 70), y2: CLK[1] - Math.cos(a) * (i % 3 ? 66 : 70), stroke: '#3A2A20', 'stroke-width': i % 3 ? 3 : 6, 'stroke-linecap': 'round' }, heroW); }
  const hourH = el('line', { x1: CLK[0], y1: CLK[1], stroke: '#2A1D16', 'stroke-width': 9, 'stroke-linecap': 'round' }, heroW), minH = el('line', { x1: CLK[0], y1: CLK[1], stroke: '#2A1D16', 'stroke-width': 6, 'stroke-linecap': 'round' }, heroW), secH = el('line', { x1: CLK[0], y1: CLK[1], stroke: '#C9502F', 'stroke-width': 2.5 }, heroW);
  el('circle', { cx: CLK[0], cy: CLK[1], r: 7, fill: '#2A1D16' }, heroW);
  const setClock = (h, m, s) => { const ah = (h % 12 + m / 60) * Math.PI / 6, am = (m + s / 60) * Math.PI / 30, as = s * Math.PI / 30; set(hourH, { x2: CLK[0] + Math.sin(ah) * 36, y2: CLK[1] - Math.cos(ah) * 36 }); set(minH, { x2: CLK[0] + Math.sin(am) * 56, y2: CLK[1] - Math.cos(am) * 56 }); set(secH, { x2: CLK[0] + Math.sin(as) * 60, y2: CLK[1] - Math.cos(as) * 60 }); };
  // pendant lamp
  el('line', { x1: 540, y1: -400, x2: 540, y2: 250, stroke: '#2A1D16', 'stroke-width': 4 }, heroW);
  el('ellipse', { cx: 540, cy: 330, rx: 260, ry: 120, fill: 'url(#gLampGlow)', filter: 'url(#b14)' }, heroW);
  el('path', { d: 'M 540 330 L 120 1160 L 960 1160 Z', fill: 'url(#gCone)' }, heroW);
  el('path', { d: 'M 470 316 C 470 266 500 246 540 246 C 580 246 610 266 610 316 Z', fill: '#2F5B57' }, heroW);
  el('ellipse', { cx: 540, cy: 316, rx: 70, ry: 12, fill: '#FFE9B8' }, heroW);
  // chairs (behind people)
  const chairs = {};
  [['L', 360], ['R', 745]].forEach(([k, cx]) => { const g = el('g', {}, heroW); el('rect', { x: -96, y: 0, width: 22, height: 230, rx: 8, fill: '#7A4E30' }, g); el('rect', { x: 74, y: 0, width: 22, height: 230, rx: 8, fill: '#7A4E30' }, g); el('rect', { x: -108, y: -22, width: 216, height: 40, rx: 14, fill: '#8B5A37' }, g); el('rect', { x: -84, y: 70, width: 168, height: 16, rx: 6, fill: '#8B5A37' }, g); el('path', { d: 'M -100 -12 L 100 -12', stroke: '#B07A4E', 'stroke-width': 4, opacity: 0.6 }, g); chairs[k] = { g, cx }; });
  const heroPeople = el('g', {}, heroW);
  // table
  el('path', { d: `M 90 ${TB} L 990 ${TB} L 1140 1360 L -60 1360 Z`, fill: 'url(#check)' }, heroW);
  el('path', { d: `M 90 ${TB} L 990 ${TB} L 1140 1360 L -60 1360 Z`, fill: '#FFD9A0', opacity: 0.18 }, heroW);
  el('path', { d: 'M -60 1360 L 1140 1360 L 1140 1600 Q 540 1630 -60 1600 Z', fill: 'url(#gCloth)' }, heroW);
  for (let i = 0; i < 9; i++) el('path', { d: `M ${-40 + i * 140} 1366 Q ${-20 + i * 140} 1480 ${-30 + i * 140} 1606`, stroke: '#7A5A3E', 'stroke-width': 10, opacity: 0.18, fill: 'none', filter: 'url(#b3)' }, heroW);
  el('rect', { x: -400, y: 1600, width: 1900, height: 600, fill: 'url(#gFloor)' }, heroW);
  el('path', { d: `M 90 ${TB} L 990 ${TB}`, stroke: '#B89A72', 'stroke-width': 3 }, heroW);
  // objects on the table
  const objT = el('g', {}, heroW);
  const crossword = el('g', { transform: 'translate(0 -60)' }, objT);
  el('path', { d: 'M 150 1262 L 330 1250 L 352 1340 L 160 1352 Z', fill: '#FBF7EC', stroke: '#C8BEA8', 'stroke-width': 2 }, crossword);
  for (let i = 1; i < 6; i++) { el('path', { d: `M ${lerp(150, 160, i / 6)} ${lerp(1262, 1352, i / 6)} L ${lerp(330, 352, i / 6)} ${lerp(1250, 1340, i / 6)}`, stroke: '#8E8577', 'stroke-width': 1.5 }, crossword); el('path', { d: `M ${lerp(150, 330, i / 6)} ${lerp(1262, 1250, i / 6)} L ${lerp(160, 352, i / 6)} ${lerp(1352, 1340, i / 6)}`, stroke: '#8E8577', 'stroke-width': 1.5 }, crossword); }
  [[0, 0], [2, 1], [4, 3], [1, 4], [3, 2]].forEach(([a, b]) => { const x = lerp(lerp(150, 330, a / 6), lerp(160, 352, a / 6), b / 6), y = lerp(lerp(1262, 1250, a / 6), lerp(1352, 1340, a / 6), b / 6); el('path', { d: `M ${P(x, y)} l 30 -2 l 3 15 l -30 2 Z`, fill: '#2A1D16' }, crossword); });
  const plateMum1 = makePlate(objT, false, false); // Mum's own (finished) plate, part 1
  const plateDau2 = makePlate(objT, false, true);  // Daughter's own plate, part 2
  const plateChip = makePlate(objT, true, true);   // THE chipped plate
  const forkMum1 = makeFork(objT, 0.8); forkMum1.setAttribute('transform', 'translate(250 1222) rotate(68) scale(1 0.55)');
  const steamHero = makeSteam(el('g', {}, objT));
  const bowlHero = makeBowl(objT);
  const glassesT = makeGlassesObj(objT);
  const pen = el('path', { d: 'M 0 0 L 70 -8', stroke: '#2E4A8A', 'stroke-width': 8, 'stroke-linecap': 'round' }, objT);
  const forkH = { mum: makeFork(objT, 0.9), dau: makeFork(objT, 0.9) };
  const heroArms = el('g', {}, heroW);
  const outsideArm = el('g', {}, heroW); // B shot: Mum's arm reaching in from off-frame
  const oaSleeve = el('path', { fill: 'none', stroke: LOOK.mumY.coat, 'stroke-width': 54, 'stroke-linecap': 'round' }, outsideArm), oaHand = el('circle', { r: 25, fill: LOOK.mumY.skin, stroke: LOOK.mumY.skinD, 'stroke-width': 2.5 }, outsideArm);
  el('rect', { x: -400, y: -400, width: 1900, height: 2700, fill: 'url(#gVig)' }, heroW);
  const heroChars = {};
  ['mumY', 'dauY', 'mumO', 'dauO'].forEach(k => { heroChars[k] = makeChar({ ...LOOK[k], id: k + 'H', clipY: TB + 2, armLayer: heroArms }, heroPeople); });

  /* ======================= SET: FRONT HALL ======================= */
  const hall = mkSet('hall'); const hallW = el('g', {}, hall);
  const DH = 800, DW = 340, DT = 380, FLOOR = 1700; // hinge x (right), door width, top
  el('rect', { x: -600, y: -200, width: 2200, height: 2200, fill: 'url(#gHall)' }, hallW);
  el('rect', { x: -600, y: FLOOR - 20, width: 2200, height: 600, fill: 'url(#gHallFloor)' }, hallW);
  el('rect', { x: -600, y: 1080, width: 2200, height: 10, fill: '#2B2C3C', opacity: 0.6 }, hallW);
  el('ellipse', { cx: -80, cy: 1100, rx: 520, ry: 900, fill: 'url(#gWarmSpill)' }, hallW); // kitchen light from the left
  // coat hooks
  [880, 960].forEach(x => { el('rect', { x: x - 6, y: 700, width: 12, height: 40, rx: 5, fill: '#B89A72' }, hallW); });
  el('path', { d: 'M 950 740 C 900 760 890 900 920 1060 L 1010 1060 C 1030 900 1010 760 970 740 Z', fill: '#3B4A63' }, hallW);
  // outside (seen through the open door)
  const outside = el('g', {}, hallW);
  el('rect', { x: DH - DW, y: DT, width: DW, height: FLOOR - DT, fill: 'url(#gNight)' }, outside);
  el('circle', { cx: DH - 60, cy: DT + 140, r: 90, fill: '#FFE2A8', opacity: 0.25, filter: 'url(#b14)' }, outside);
  const outRain = el('path', { stroke: '#BFD3F5', 'stroke-width': 2.2, opacity: 0.55, 'stroke-linecap': 'round' }, outside);
  el('rect', { x: DH - DW, y: FLOOR - 120, width: DW, height: 120, fill: '#16233F' }, outside);
  const hallOutClip = el('clipPath', { id: 'clipDoorway', clipPathUnits: 'userSpaceOnUse' }, defs); el('rect', { x: DH - DW, y: -2000, width: DW, height: FLOOR + 2400 }, hallOutClip);
  const hallOut = el('g', { 'clip-path': 'url(#clipDoorway)' }, hallW);  // people still outside / in the doorway (only seen through the opening)
  // frame
  el('rect', { x: DH - DW - 30, y: DT - 30, width: 30, height: FLOOR - DT + 30, fill: '#1C2236' }, hallW);
  el('rect', { x: DH, y: DT - 30, width: 30, height: FLOOR - DT + 30, fill: '#1C2236' }, hallW);
  el('rect', { x: DH - DW - 30, y: DT - 40, width: DW + 60, height: 34, fill: '#1C2236' }, hallW);
  const leaf = el('path', { fill: '#2C4F5E', stroke: '#1C3440', 'stroke-width': 4 }, hallW);
  const leafGlass = el('path', { fill: 'url(#gDoorGlass)', opacity: 0.85 }, hallW);
  const handle = el('path', { fill: 'none', stroke: '#C9B37A', 'stroke-width': 10, 'stroke-linecap': 'round' }, hallW);
  // hall table (left)
  el('rect', { x: 30, y: 1360, width: 310, height: 26, rx: 6, fill: '#6E4A33' }, hallW);
  el('rect', { x: 50, y: 1386, width: 20, height: 330, fill: '#5B3B28' }, hallW); el('rect', { x: 300, y: 1386, width: 20, height: 330, fill: '#5B3B28' }, hallW);
  el('ellipse', { cx: 100, cy: 1352, rx: 46, ry: 12, fill: '#C97E86' }, hallW);
  const hallBagG = el('g', {}, hallW);
  const hallPeople = el('g', {}, hallW);
  const hallChars = { dauY: makeChar({ ...LOOK.dauY, id: 'dauYd' }, hallPeople), mumO: makeChar({ ...LOOK.mumO, id: 'mumOd' }, hallPeople), dauO: makeChar({ ...LOOK.dauO, id: 'dauOd' }, hallPeople) };
  const bagWork = makeBag(hallBagG, 'work'), bagShop = makeBag(hallBagG, 'shop');
  const keys = el('g', {}, hallBagG); el('circle', { r: 12, fill: 'none', stroke: '#D8C690', 'stroke-width': 4 }, keys); el('path', { d: 'M 8 8 l 16 22 l 6 -4 M -6 10 l -6 26 l 6 2', stroke: '#C9B37A', 'stroke-width': 6, fill: 'none', 'stroke-linecap': 'round' }, keys);
  el('rect', { x: -600, y: -200, width: 2200, height: 2400, fill: 'url(#gVig)' }, hallW);
  const doorAt = th => { const c = Math.cos(th * Math.PI / 180), s = Math.sin(th * Math.PI / 180), fx = DH - DW * c; return { fx, top: DT - 40 * s, bot: FLOOR + 70 * s }; };

  /* ======================= INSERT: LIGHT SWITCH ======================= */
  const sw = mkSet('switch'); const swW = el('g', {}, sw);
  el('rect', { x: -200, y: -200, width: 1500, height: 2400, fill: 'url(#gWall2)' }, swW);
  el('ellipse', { cx: 300, cy: 500, rx: 700, ry: 600, fill: '#FFE2A8', opacity: 0.35, filter: 'url(#b30)' }, swW);
  el('rect', { x: 400, y: 700, width: 280, height: 420, rx: 26, fill: '#F7F1E6', stroke: '#C9B898', 'stroke-width': 4 }, swW);
  el('rect', { x: 408, y: 708, width: 264, height: 404, rx: 22, fill: 'none', stroke: '#FFFFFF', 'stroke-width': 3, opacity: 0.6 }, swW);
  el('rect', { x: 490, y: 790, width: 100, height: 240, rx: 18, fill: '#E9E1D2', stroke: '#BFAF92', 'stroke-width': 3 }, swW);
  el('rect', { x: 500, y: 800, width: 80, height: 108, rx: 14, fill: '#FFFDF8' }, swW);
  el('circle', { cx: 540, cy: 740, r: 7, fill: '#BFAF92' }, swW); el('circle', { cx: 540, cy: 1080, r: 7, fill: '#BFAF92' }, swW);
  el('ellipse', { cx: 560, cy: 1140, rx: 170, ry: 24, fill: '#5E4630', opacity: 0.18, filter: 'url(#b8)' }, swW);
  const swHand = el('g', {}, swW);

  /* ======================= INSERT: CHIPPED PLATE (top view) ======================= */
  const pl = mkSet('plate'); const plW = el('g', {}, pl);
  el('rect', { x: -400, y: -400, width: 1900, height: 2700, fill: 'url(#check)' }, plW);
  el('rect', { x: -400, y: -400, width: 1900, height: 2700, fill: '#FFD9A0', opacity: 0.2 }, plW);
  el('ellipse', { cx: 520, cy: 760, rx: 700, ry: 700, fill: '#FFE6B0', opacity: 0.3, filter: 'url(#b30)' }, plW);
  const PC = [540, 980], PR = [360, 250];
  const bigPlate = el('g', {}, plW);
  el('ellipse', { cx: 14, cy: 30, rx: PR[0] + 6, ry: PR[1] + 4, fill: '#2A1A10', opacity: 0.28, filter: 'url(#b14)' }, bigPlate);
  el('ellipse', { rx: PR[0], ry: PR[1], fill: 'url(#gPlate)', stroke: '#B9AE9A', 'stroke-width': 3 }, bigPlate);
  el('ellipse', { rx: PR[0] * 0.74, ry: PR[1] * 0.72, fill: '#F2EBDC', stroke: '#6F8FB6', 'stroke-width': 7 }, bigPlate);
  { const a = -0.42, x = Math.cos(a) * PR[0], y = Math.sin(a) * PR[1]; el('path', { d: `M ${P(x - 30, y - 16)} q 18 4 34 -2 q 4 18 -6 34 q -14 -8 -28 -32 Z`, fill: '#C9B497', stroke: '#7E6A50', 'stroke-width': 3, transform: `rotate(-24 ${f1(x)} ${f1(y)})` }, bigPlate); el('path', { d: `M ${P(x - 22, y - 10)} l 12 6`, stroke: '#A8936F', 'stroke-width': 3 }, bigPlate); }
  const bigFood = el('g', {}, bigPlate);
  el('path', { d: 'M -200 30 C -210 -90 -80 -150 10 -148 C 120 -146 216 -80 206 30 C 180 120 -170 130 -200 30 Z', fill: '#D9772E' }, bigFood);
  for (let i = 0; i < 16; i++) { const x = -160 + hash(i, 1) * 320, y = -110 + hash(i, 2) * 180; el('path', { d: `M ${P(x, y)} q ${f1(20 + hash(i, 3) * 30)} ${f1(-26 + hash(i, 4) * 20)} ${f1(56)} ${f1(-4)}`, fill: 'none', stroke: '#F2A650', 'stroke-width': 13, 'stroke-linecap': 'round' }, bigFood); }
  for (let i = 0; i < 10; i++) el('ellipse', { cx: -150 + hash(i, 5) * 300, cy: -100 + hash(i, 6) * 160, rx: 16, ry: 10, fill: '#5E8F3A', transform: `rotate(${hash(i, 7) * 180})` }, bigFood);
  const bigFork = makeFork(plW, 2.4);
  const steamBig = makeSteam(el('g', {}, plW), 4, 2.2);
  const bigBowl = el('g', {}, plW);
  rg('gPlVig', 540, 940, 1150, [[0.4, '#2A140A', 0], [1, '#2A140A', 0.6]], { gradientUnits: 'userSpaceOnUse' });
  el('rect', { x: -400, y: -400, width: 1900, height: 2700, fill: 'url(#gPlVig)', 'pointer-events': 'none' }, pl);
  el('ellipse', { rx: 300, ry: 214, fill: 'url(#gBowl)' }, bigBowl); el('ellipse', { rx: 300, ry: 214, fill: 'none', stroke: '#F3EEE2', 'stroke-width': 16 }, bigBowl);
  el('ellipse', { cy: -24, rx: 112, ry: 76, fill: '#5878A0' }, bigBowl); el('ellipse', { cy: -24, rx: 92, ry: 60, fill: '#6F8FB6' }, bigBowl);
  el('path', { d: 'M -220 -60 C -190 -150 -100 -190 -20 -196', fill: 'none', stroke: '#FFFFFF', 'stroke-width': 18, 'stroke-linecap': 'round', opacity: 0.3 }, bigBowl);
  const plHand = el('g', {}, plW);

  /* ======================= INSERT: CHAIR + FOOT ======================= */
  const cf = mkSet('chairfoot'); const cfW = el('g', {}, cf);
  el('rect', { x: -200, y: -200, width: 1500, height: 1300, fill: '#3A2A20' }, cfW);
  el('rect', { x: -200, y: 1050, width: 1500, height: 1100, fill: 'url(#gFloor)' }, cfW);
  for (let i = 0; i < 9; i++) el('path', { d: `M -200 ${1080 + i * i * 14} L 1300 ${1080 + i * i * 14}`, stroke: '#1A100A', 'stroke-width': 3, opacity: 0.5 }, cfW);
  el('path', { d: 'M -200 -200 L 260 -200 L 230 520 Q 0 560 -200 520 Z', fill: 'url(#gCloth)' }, cfW); // table cloth edge (left)
  el('rect', { x: 120, y: 520, width: 54, height: 900, fill: '#5B3B28' }, cfW);
  el('ellipse', { cx: 700, cy: 900, rx: 700, ry: 260, fill: '#FFC77A', opacity: 0.14, filter: 'url(#b30)' }, cfW);
  const chairSide = el('g', {}, cfW);
  el('ellipse', { cx: 150, cy: 1350, rx: 300, ry: 26, fill: '#0E0805', opacity: 0.5, filter: 'url(#b8)' }, chairSide);
  el('rect', { x: -10, y: 690, width: 330, height: 46, rx: 10, fill: '#8B5A37' }, chairSide);
  el('rect', { x: 0, y: 736, width: 30, height: 620, rx: 9, fill: '#7A4E30' }, chairSide); el('rect', { x: 280, y: 736, width: 30, height: 620, rx: 9, fill: '#7A4E30' }, chairSide);
  el('rect', { x: 280, y: 60, width: 30, height: 640, rx: 9, fill: '#7A4E30' }, chairSide); el('rect', { x: 20, y: 1060, width: 270, height: 18, rx: 6, fill: '#6A4228' }, chairSide);
  const foot = el('g', {}, cfW);
  el('path', { d: 'M 1180 -200 L 820 1150', stroke: LOOK.dauO.pants, 'stroke-width': 150, 'stroke-linecap': 'round' }, foot);
  el('path', { d: 'M 1180 -200 L 820 1150', stroke: '#000', 'stroke-width': 40, 'stroke-linecap': 'round', opacity: 0.12, transform: 'translate(40 0)' }, foot);
  el('path', { d: 'M 900 1150 C 900 1240 860 1300 760 1310 L 380 1318 C 320 1318 300 1270 330 1240 C 380 1196 520 1180 640 1160 C 700 1150 740 1120 760 1090 Z', fill: '#D98A90' }, foot);
  el('path', { d: 'M 330 1290 C 500 1300 700 1300 880 1288', stroke: '#F3E6D2', 'stroke-width': 18, fill: 'none', 'stroke-linecap': 'round' }, foot);
  el('path', { d: 'M 760 1090 C 820 1070 880 1090 900 1150', stroke: '#B86A72', 'stroke-width': 10, fill: 'none' }, foot);
  /* ======================= TEXT ======================= */
  const textG = el('g', {}, svg);
  const mkText = (s, size, fill) => { const tx = el('text', { x: 540, y: 0, 'text-anchor': 'middle', 'font-family': 'Nunito', 'font-weight': 800, 'font-size': size, fill, 'paint-order': 'stroke', stroke: '#1A0F0A', 'stroke-width': 9, 'stroke-linejoin': 'round', filter: 'url(#tsh)', opacity: 0 }, textG); tx.textContent = s; return tx; };
  const say1 = mkText('“I saved you some.”', 74, '#FFF6E8'), say2 = mkText('“I saved you some.”', 74, '#FFF6E8'), years = mkText('Years later', 96, '#FFFFFF');

  /* ======================= SHOTS ======================= */
  const SHOTS = [
    ['A', 0, 2.0, 'switch'], ['B', 2.0, 4.0, 'hero'], ['C', 4.0, 6.9, 'hall'], ['D', 6.9, 9.6, 'hero'], ['E', 9.6, 12.5, 'hero'],
    ['F', 12.5, 14.5, 'plate'], ['G', 14.5, 17.0, 'plate'], ['H', 17.0, 20.4, 'hall'], ['I', 20.4, 24.0, 'hall'], ['J1', 24.0, 25.0, 'chairfoot'],
    ['J2', 25.0, 27.5, 'hero'], ['K', 27.5, 33.0, 'hero'], ['L', 33.0, 38.01, 'hero']];
  const shotAt = t => SHOTS.find(s => t < s[2]);
  const camT = (g, Z, cx, cy) => g.setAttribute('transform', `translate(540 960) scale(${Z.toFixed(4)}) translate(${f1(-cx)} ${f1(-cy)})`);
  const HERO_CAM = [1.45, 560, 1060];

  /* ---------- hero-table state ---------- */
  const CHIP0 = [540, 1205];
  function heroFrame(t, shot, check) {
    const part2 = t >= 14.5; const hc = heroChars;
    Object.values(hc).forEach(c => c.show(false)); outsideArm.style.display = 'none';
    // camera
    let cam = HERO_CAM;
    if (shot === 'B') cam = [lerp(1.40, 1.47, pr(t, 2, 2)), 560, 1060];
    if (shot === 'D') cam = [lerp(2.05, 2.14, pr(t, 6.9, 2.7)), lerp(372, 380, pr(t, 6.9, 2.7)), 1020];
    if (shot === 'E' || shot === 'K' || shot === 'J2') cam = HERO_CAM;
    if (shot === 'L') cam = [lerp(1.45, 1.36, ss(pr(t, 33, 5))), 560, lerp(1060, 1072, ss(pr(t, 33, 5)))];
    camT(heroW, ...cam);
    // clock & window rain
    if (!part2) setClock(11, 48, ((t - 2) * 1) % 60 + 10); else setClock(8, 20, (t * 1) % 60);
    let wr = ''; if (part2) for (let i = 0; i < 40; i++) { const x = 60 + hash(i, 1) * 190, y = 396 + ((t * 700 + hash(i, 2) * 268) % 268); wr += `M ${P(x, y)} l -3 22 `; } set(winRain, { d: wr, opacity: part2 ? 0.5 : 0 });
    // default object states
    plateMum1.g.style.display = part2 ? 'none' : ''; plateDau2.g.style.display = part2 ? '' : 'none'; forkMum1.style.display = part2 ? 'none' : '';
    crossword.style.display = part2 ? 'none' : ''; pen.style.display = part2 ? 'none' : '';
    plateMum1.g.setAttribute('transform', 'translate(282 1218)'); plateDau2.g.setAttribute('transform', 'translate(800 1218)');
    let chip = CHIP0.slice(), bowl = { x: CHIP0[0], y: CHIP0[1] - 2, on: true }, steam = 0, glassesObj = null, penP = [266, 1246], forks = { mum: null, dau: null };
    let chairL = [0, 0];
    chairs.L.g.setAttribute('transform', `translate(${chairs.L.cx} 1005)`); chairs.R.g.setAttribute('transform', `translate(${chairs.R.cx} 1005)`);
    const brM = Math.sin(t * 1.9) * 3, brD = Math.sin(t * 1.7 + 1) * 3;
    if (!part2) {
      /* ---------- PART 1 ---------- */
      if (shot === 'B') { // still life; Mum's hand (off-frame) nudges the bowl snug, then her chair is pulled back as she sits
        const reach = sm(t, 2.3, 0.45) * (1 - sm(t, 3.15, 0.45)), touch = sm(t, 2.62, 0.25) * (1 - sm(t, 3.0, 0.1));
        outsideArm.style.display = reach > 0.01 ? '' : 'none';
        const hand = L2([-80, 1240], [CHIP0[0] - 96, CHIP0[1] - 30], reach); bowl.x += 5 * touch;
        set(oaSleeve, { d: `M ${P(-160, 1300)} L ${P(hand[0] - 20, hand[1] + 6)}` }); set(oaHand, { cx: f1(hand[0]), cy: f1(hand[1]) });
        chairL = [-10 * sm(t, 3.45, 0.35), -6 * sm(t, 3.45, 0.35)];
        glassesObj = null;
      }
      if (shot === 'D' || shot === 'E') {
        const m = hc.mumY; m.show(true);
        const p = { hx: 360, gy: 1240 + 330, breath: brM * 0.8, check, t: t.toFixed(2) };
        if (shot === 'D') {
          const wake = sm(t, 7.3, 0.35);
          p.tilt = lerp(9, 0, wake) + (wake < 0.05 ? Math.sin(t * 1.4) * 1.5 : 0); p.lean = lerp(2, 0, wake); p.shrug = lerp(-6, 0, wake);
          p.blink = t < 7.3 ? 1 : (t < 7.42 ? 1 - pr(t, 7.3, 0.12) : 0) + (t > 8.9 && t < 9.02 ? 1 : 0);
          p.gaze = kf([[7.3, [0, 0.9]], [7.55, [-0.6, 0.1]], [7.8, [-1, 0]], [8.2, [-1, 0]], [8.4, [0, 0.4]], [9.1, [0.2, 0.6]], [9.4, [-0.8, 0]]], t);
          p.turn = kf([[7.3, 0], [7.6, -0.4], [8.25, -0.4], [8.45, 0], [9.2, 0], [9.5, -0.3]], t);
          p.smile = kf([[7.3, 0.05], [7.7, 0.1], [8.0, 0.55], [9.6, 0.5]], t); p.raise = kf([[7.3, 0], [7.55, 0.5], [7.9, 0.15]], t);
          // pen: in right hand while asleep; put down at 8.1. Glasses: right hand to face 8.3-8.55, off 8.55-9.05 onto crossword
          const penHand = [262, 1236], face = [m.last ? m.last.head[0] + 78 : 440, m.last ? m.last.head[1] - 40 : 790];
          const toFace = sm(t, 8.28, 0.27), down = sm(t, 8.58, 0.45);
          p.handR = t < 8.28 ? L2([penHand[0] + 10, penHand[1] - 4], [300, 1240], sm(t, 8.0, 0.2)) : L2(L2([300, 1240], face, toFace), [292, 1226], down);
          p.handL = [228, 1214 + brM * 0.3];
          p.glassesOn = t < 8.55; if (!p.glassesOn) glassesObj = { at: t < 9.05 ? [p.handR[0] + 4, p.handR[1] - 14] : [292, 1212], r: t < 9.05 ? -10 : -6 };
          penP = t < 8.1 ? [p.handR[0] - 20, p.handR[1] + 8] : [266, 1246];
        } else { // E: Mum lifts the bowl for her daughter and slides the plate across
          p.glassesOn = false; glassesObj = { at: [292, 1212], r: -6 };
          const rch = sm(t, 9.75, 0.4), lift = sm(t, 10.18, 0.42), place = sm(t, 10.6, 0.3), rel = sm(t, 10.95, 0.2), toRim = sm(t, 11.05, 0.2), push = sm(t, 11.25, 0.5), back = sm(t, 11.85, 0.35);
          const foot = [CHIP0[0], CHIP0[1] - 96]; const aside = [410, 1243];
          bowl.on = lift < 0.01; const bpos = L2(L2(CHIP0, [CHIP0[0] - 40, CHIP0[1] - 90], lift), aside, place);
          bowl.x = bpos[0]; bowl.y = bpos[1] - 2;
          let h = L2([330, 1214], foot, rch); if (lift > 0) h = [bpos[0], bpos[1] - 96];
          if (rel > 0) h = L2([aside[0], aside[1] - 96], [aside[0] + 10, aside[1] - 120], rel);
          if (toRim > 0) h = L2(h, [CHIP0[0] - 100, CHIP0[1] - 4], toRim);
          chip = [CHIP0[0] + 70 * push, CHIP0[1]]; if (push > 0) h = [chip[0] - 100, chip[1] - 4];
          if (back > 0) h = L2(h, [440, 1206], back);
          p.handR = h; p.handL = [230, 1214 + brM * 0.3]; p.lean = 4 * rch * (1 - back) + 3 * push * (1 - back);
          steam = sm(t, 10.25, 0.5);
          p.turn = kf([[9.6, -0.1], [9.8, 0.25], [10.5, 0.3], [10.7, 0.45], [12.5, 0.45]], t); p.gaze = kf([[9.6, [0.2, 0.5]], [10.4, [0.4, 0.8]], [10.6, [1, -0.3]], [12.5, [1, -0.35]]], t);
          p.smile = kf([[9.6, 0.5], [10.5, 0.5], [11.0, 0.72], [12.5, 0.7]], t); p.mouthOpen = t > 10.5 && t < 11.05 ? 0.35 * Math.abs(Math.sin((t - 10.5) * 17)) : 0;
          p.blink = (t > 11.7 && t < 11.82) ? 1 : 0;
          const d = hc.dauY; d.show(true);
          d.update({ hx: 815, gy: 970 + 330, breath: brD, lean: -2, turn: kf([[9.6, -0.35], [10.4, -0.2], [10.6, -0.4], [12.5, -0.4]], t), gaze: kf([[9.6, [-1, 0.2]], [10.3, [-0.5, 0.95]], [10.6, [-1, 0.1]], [12.5, [-1, 0.15]]], t),
            smile: kf([[9.6, 0.15], [10.6, 0.2], [11.1, 0.65], [12.5, 0.7]], t), worry: kf([[9.6, 0.35], [10.8, 0.0]], t), raise: kf([[10.2, 0], [10.5, 0.35], [11, 0.1]], t), blink: (t > 12.1 && t < 12.22) ? 1 : 0,
            handL: [703, 1000 + brD], handR: [927, 1002 + brD], check, t: t.toFixed(2) });
        }
        m.update(p);
      }
    } else {
      /* ---------- PART 2 ---------- */
      const m = hc.mumO, d = hc.dauO; m.show(true); d.show(true);
      chairL = [-14, -10];
      const pm = { hx: 360, gy: 1570, breath: brM, check, t: t.toFixed(2), glassesOn: true }, pd = { hx: 680, gy: 1370, breath: brD, check, t: t.toFixed(2) };
      forks.dau = null;
      if (shot === 'J2') {
        const sit = sm(t, 25.25, 0.9);
        pm.gy = lerp(1370, 1570, sit); pm.lean = 6 * Math.sin(Math.PI * sit); pm.hx = lerp(372, 360, sit);
        pm.handL = L2([258, 1072], [250, 1180], sit); pm.handR = L2([486, 1074], [440, 1184], sit);
        const relief = sm(t, 26.2, 0.5) * (1 - sm(t, 27.1, 0.4) * 0.6);
        pm.shrug = 4 * (1 - sit) - 10 * relief; pm.tilt = -5 * relief; pm.blink = t > 26.25 && t < 26.95 ? 1 : (t > 26.95 && t < 27.05 ? 1 - pr(t, 26.95, 0.1) : 0);
        pm.mouthOpen = relief > 0.3 && t < 26.9 ? 0.22 : 0; pm.smile = kf([[25, 0.05], [26.9, 0.05], [27.4, 0.35]], t); pm.gaze = kf([[25, [-0.2, 0.6]], [27.1, [0.2, 0.3]], [27.5, [0.6, -0.1]]], t); pm.turn = kf([[25, -0.1], [27.1, 0.05], [27.5, 0.2]], t);
        pd.handL = [568, 1072 + brD]; pd.handR = [792, 1074 + brD]; pd.turn = -0.35; pd.gaze = [-1, 0.45]; pd.smile = kf([[25, 0.2], [26.6, 0.35]], t); pd.worry = kf([[25, 0.35], [26.6, 0.05]], t);
      }
      if (shot === 'K' || shot === 'L') {
        const bend = sm(t, 27.55, 0.3) * (1 - sm(t, 29.6, 0.5) * 0.4) * (1 - sm(t, 33.05, 0.3));
        const rch = sm(t, 27.6, 0.35), lift = sm(t, 27.98, 0.42), place = sm(t, 28.4, 0.3), rel = sm(t, 28.75, 0.15), toRim = sm(t, 28.85, 0.2), push = sm(t, 29.05, 0.5), rest = sm(t, 29.6, 0.35);
        const foot = [CHIP0[0], CHIP0[1] - 96], aside = [668, 1172];
        bowl.on = lift < 0.01; const bpos = L2(L2(CHIP0, [CHIP0[0] + 40, CHIP0[1] - 90], lift), aside, place); bowl.x = bpos[0]; bowl.y = bpos[1] - 2;
        let h = L2([568, 1072], foot, rch); if (lift > 0) h = [bpos[0], bpos[1] - 96];
        if (rel > 0) h = L2([aside[0], aside[1] - 96], [aside[0] - 10, aside[1] - 120], rel);
        if (toRim > 0) h = L2(h, [CHIP0[0] + 100, CHIP0[1] - 4], toRim);
        chip = [CHIP0[0] - 70 * push, CHIP0[1]]; if (push > 0) h = [chip[0] + 100, chip[1] - 4];
        const wrist = [chip[0] + 120, chip[1] - 5];
        if (rest > 0) h = L2(h, wrist, rest);
        steam = sm(t, 28.05, 0.5);
        // Mum's hand on her daughter's wrist 30.2-32.5
        const touch = sm(t, 30.15, 0.45) * (1 - sm(t, 32.45, 0.4));
        pm.handL = [250, 1182]; pm.handR = L2([440, 1184], [wrist[0] + 18, wrist[1] - 34], touch);
        pm.turn = kf([[27.5, 0.2], [28.5, 0.15], [28.7, 0.05], [29.6, 0.05], [29.85, 0.38], [33, 0.38], [33.4, 0.1]], t);
        pm.gaze = kf([[27.5, [0.6, 0.2]], [28.6, [0.5, 0.6]], [28.8, [0.6, 1]], [29.6, [0.6, 1]], [29.85, [1, -0.4]], [33, [1, -0.3]], [33.4, [0.2, 0.7]]], t);
        pm.raise = kf([[28.6, 0], [28.9, 0.5], [29.8, 0.3], [30.4, 0.1]], t); pm.smile = kf([[27.5, 0.3], [29.6, 0.25], [30.1, 0.55], [31, 0.62], [33, 0.6]], t);
        pm.blink = (t > 30.0 && t < 30.14) || (t > 31.9 && t < 32.04) ? 1 : 0; pm.tilt = kf([[29.8, 0], [30.4, 3], [32.6, 3], [33, 0]], t);
        // daughter
        pd.bend = bend; pd.lean = -3 * bend; pd.handL = h; pd.handR = [792, 1074 + brD];
        pd.turn = kf([[27.5, -0.3], [28.4, -0.2], [28.6, -0.35], [33, -0.35]], t); pd.gaze = kf([[27.5, [-0.5, 0.9]], [28.4, [-0.3, 0.9]], [28.6, [-1, 0.2]], [29.9, [-1, 0.25]], [30.25, [-0.6, 0.8]], [30.8, [-1, 0.2]], [33, [-1, 0.2]]], t);
        pd.smile = kf([[27.5, 0.3], [28.5, 0.35], [30.4, 0.45], [30.9, 0.7], [33, 0.68]], t); pd.mouthOpen = t > 28.5 && t < 29.05 ? 0.32 * Math.abs(Math.sin((t - 28.5) * 17)) : 0; pd.blink = (t > 31.2 && t < 31.32) ? 1 : 0;
        if (shot === 'L') {
          // daughter sits in her own chair, then both eat
          const sit = sm(t, 33.25, 0.95), mv = sm(t, 33.1, 0.9);
          pd.hx = lerp(680, 745, mv); pd.gy = lerp(1370, 1570, sit); pd.bend = 0; pd.lean = -4 * Math.sin(Math.PI * sit);
          pd.handL = L2(L2(h, [600, 1090], sm(t, 33.05, 0.35)), [706, 1206], sm(t, 33.6, 0.6)); pd.handR = L2([792, 1074], [858, 1206], sm(t, 33.5, 0.7));
          pd.turn = kf([[33, -0.35], [34.3, -0.2], [35.2, -0.05], [36.6, -0.3], [37.2, -0.3], [38, -0.1]], t); pd.gaze = kf([[33, [-1, 0.2]], [34.2, [-0.5, 0.8]], [35.4, [0, 0.4]], [36.5, [-1, 0.1]], [37.3, [-1, 0.1]], [38, [-0.2, 0.6]]], t);
          pd.smile = kf([[33, 0.68], [34.5, 0.5], [36.4, 0.55], [36.8, 0.7], [38, 0.6]], t);
          pm.handR = L2(pm.handR, [chip[0] + 30, chip[1] - 6], sm(t, 33.1, 0.6)); pm.turn = kf([[33, 0.38], [33.5, 0.1], [36.5, 0.1], [36.8, 0.3], [37.6, 0.3], [38, 0.15]], t); pm.gaze = kf([[33, [1, -0.3]], [33.5, [0.2, 0.8]], [36.5, [0.3, 0.6]], [36.8, [1, -0.2]], [37.6, [1, -0.2]], [38, [0.3, 0.5]]], t);
          // forkfuls (plate -> mouth -> plate)
          const bite = (t0, plate, mouthP) => { const u = pr(t, t0, 1.25); if (u <= 0 || u >= 1) return null; const a = ss(clamp(u / 0.45)), b = ss(clamp((u - 0.6) / 0.4)); return L2(L2(plate, mouthP, a), plate, b); };
          const mumPlate = [chip[0] + 30, chip[1] - 6], dauPlate = [858, 1212];
          const mm = [m.last ? m.last.mouth[0] + 34 : 400, m.last ? m.last.mouth[1] + 40 : 900], dm = [d.last ? d.last.mouth[0] + 30 : 760, d.last ? d.last.mouth[1] + 40 : 900];
          const bm = bite(34.3, mumPlate, mm) || bite(36.0, mumPlate, mm), bd = bite(34.9, dauPlate, dm) || bite(36.9, dauPlate, dm);
          if (t > 33.7) { pm.handR = bm || mumPlate; forks.mum = true; } if (t > 34.2) { pd.handR = bd || dauPlate; forks.dau = true; }
          pm.mouthOpen = bm && pr(t, 34.3, 1.25) > 0.4 && pr(t, 34.3, 1.25) < 0.55 ? 0.3 : 0; pd.mouthOpen = 0;
        }
      }
      d.update(pd); m.update(pm);
    }
    chairs.L.g.setAttribute('transform', `translate(${f1(chairs.L.cx + chairL[0])} ${f1(1005 + chairL[1])})`);
    // objects
    plateChip.g.setAttribute('transform', `translate(${P(chip[0], chip[1])})`);
    bowlHero.setAttribute('transform', `translate(${P(bowl.x, bowl.y)})`);
    steamHero(chip[0], chip[1] - 30, t, steam * (1 - (part2 ? 0 : 0)));
    glassesT.style.display = glassesObj && !part2 ? '' : 'none'; if (glassesObj) glassesT.setAttribute('transform', `translate(${P(...glassesObj.at)}) rotate(${glassesObj.r}) scale(0.9 0.8)`);
    pen.setAttribute('transform', `translate(${P(...penP)}) rotate(-12)`);
    // forks held in hands (part 2 ending)
    const hm = hc.mumO.last, hd = hc.dauO.last;
    forkH.mum.style.display = part2 && forks.mum && hm ? '' : 'none'; if (part2 && forks.mum && hm) forkH.mum.setAttribute('transform', `translate(${P(hm.hands[1][0] - 6, hm.hands[1][1] - 6)}) rotate(-28)`);
    forkH.dau.style.display = part2 && forks.dau && hd ? '' : 'none'; if (part2 && forks.dau && hd) forkH.dau.setAttribute('transform', `translate(${P(hd.hands[1][0] - 6, hd.hands[1][1] - 6)}) rotate(-24)`);
    return cam;
  }

  /* ---------- hall ---------- */
  function hallFrame(t, shot, check) {
    Object.values(hallChars).forEach(c => c.show(false)); bagWork.style.display = 'none'; bagShop.style.display = 'none'; keys.style.display = 'none';
    camT(hallW, lerp(1.42, 1.46, pr(t, shot === 'C' ? 4 : 17, 3.5)), 470, 1010);
    let th = 0; let rainOn = 0;
    const brA = Math.sin(t * 1.8) * 3;
    if (shot === 'C') {
      th = kf([[4.0, 0], [4.45, 70], [6.4, 70], [6.85, 0]], t);
      const c = hallChars.dauY; c.show(true);
      const dep = 1 - sm(t, 4.25, 0.7), x = t < 4.95 ? lerp(600, 560, sm(t, 4.25, 0.7)) : lerp(560, 340, sm(t, 5.0, 0.5));
      const stepBob = t > 5.0 && t < 5.5 ? -8 * Math.abs(Math.sin((t - 5.0) / 0.5 * Math.PI * 2)) : (t > 4.3 && t < 4.95 ? -8 * Math.abs(Math.sin((t - 4.3) / 0.65 * Math.PI * 2)) : 0);
      // bag: left hand; lift over the hall table edge, lower gently, linger, release
      const up_ = sm(t, 5.5, 0.3), down = sm(t, 5.8, 0.45), letgo = sm(t, 6.3, 0.25);
      const hang = [x - 126, 1388 + stepBob];
      let hl = L2(L2(hang, [205, 1100], up_), [205, 1138], down);
      const bagRest = down > 0.99; const bagP = bagRest ? [205, 1138] : hl;
      if (letgo > 0) hl = L2([205, 1138], [x - 110, 1330], letgo);
      // right hand: closes the door gently 6.4-6.85
      const dA = doorAt(th), hr = t > 6.2 ? L2([x + 120, 1380], [dA.fx + 14, 1160], sm(t, 6.2, 0.22)) : [x + 120, 1380 + stepBob];
      c.update({ hx: x, gy: 1700 + stepBob * 0, bob: stepBob, depth: dep, breath: brA, handL: hl, handR: hr, turn: kf([[4.0, -0.1], [4.95, -0.1], [5.1, -0.45], [6.25, -0.45], [6.4, 0.4], [6.9, 0.35]], t), gaze: kf([[4, [-0.6, 0]], [5.5, [-1, 0.6]], [6.3, [-1, 0.7]], [6.45, [1, 0.2]], [6.9, [1, 0.2]]], t),
        smile: 0.05, worry: kf([[4, 0.4], [5.6, 0.6], [6.4, 0.3]], t), shrug: -4, check, t: t.toFixed(2) });
      bagWork.style.display = ''; bagWork.setAttribute('transform', `translate(${P(...bagP)}) scale(0.92)`);
      (dep > 0.35 ? hallOut : hallPeople).appendChild(c.wrap); rainOn = th / 70;
    } else {
      // H: keys, door opens, Mum steps in (rain-damp), closes door, notices the light. I: daughter takes the bag
      th = kf([[17.0, 0], [17.6, 0], [18.1, 66], [18.85, 66], [19.3, 0]], t);
      const m = hallChars.mumO; m.show(true);
      const inS = sm(t, 17.95, 0.85), dep = 1 - inS, x = lerp(612, 560, inS);
      const stepBob = t > 18.0 && t < 18.8 ? -7 * Math.abs(Math.sin((t - 18.0) / 0.8 * Math.PI * 2)) : 0;
      const dA = doorAt(th);
      const pm = { hx: x, bob: stepBob, depth: dep, breath: brA, check, t: t.toFixed(2), glassesOn: true, lean: -1.5 };
      const hangL = [x - 124, 1392 + stepBob];
      // bag in LEFT hand until the daughter takes it
      const give = sm(t, 21.45, 0.3), release = sm(t, 21.8, 0.3);
      pm.handL = release > 0 ? L2([hangL[0] + 30 * give, hangL[1] - 20 * give], [x - 116, 1384], release) : [hangL[0] + 30 * give, hangL[1] - 20 * give];
      pm.handR = t > 18.85 && t < 19.35 ? L2([x + 120, 1380], [dA.fx + 14, 1170], Math.sin(Math.PI * pr(t, 18.85, 0.5))) : [x + 118, 1380 + stepBob];
      pm.turn = kf([[17, -0.1], [18.8, -0.1], [19.0, 0.35], [19.3, 0.35], [19.5, -0.45], [21.0, -0.45], [21.3, -0.35], [24, -0.35]], t);
      pm.gaze = kf([[17, [0, 0.3]], [18.8, [0.2, 0.3]], [19.0, [1, 0]], [19.3, [1, 0]], [19.5, [-1, -0.1]], [20.6, [-1, -0.1]], [21.2, [-1, 0.2]], [24, [-1, 0.1]]], t);
      pm.raise = kf([[19.4, 0], [19.65, 0.7], [20.4, 0.4], [21, 0.2]], t); pm.smile = kf([[17, 0], [19.4, 0], [19.6, -0.05], [20.1, 0.3], [21.6, 0.45], [23.5, 0.55]], t);
      pm.worry = kf([[17, 0.35], [19.4, 0.35], [20.1, 0.1]], t); pm.mouthOpen = t > 19.55 && t < 20.0 ? 0.18 : 0; pm.shrug = -4;
      m.update(pm); (dep > 0.35 ? hallOut : hallPeople).appendChild(m.wrap);
      // bag + keys
      let bagP = m.last.hands[-1].slice(), bagS = 0.92 * (m.last.sc || 1);
      keys.style.display = ''; const mh = m.last.hands[1]; keys.setAttribute('transform', `translate(${P(mh[0] + 6, mh[1] + 18)}) rotate(${f1(Math.sin(t * 30) * (t < 17.6 ? 14 : 3))})`);
      if (shot === 'I') {
        const d = hallChars.dauO; d.show(true); hallPeople.appendChild(d.wrap);
        const xin = lerp(-140, 300, sm(t, 20.4, 0.75)), dBob = t < 21.15 ? -8 * Math.abs(Math.sin((t - 20.4) / 0.75 * Math.PI * 2)) : 0;
        const take = sm(t, 21.2, 0.3), carry = sm(t, 22.05, 0.45), lower = sm(t, 22.5, 0.4), letgo = sm(t, 23.0, 0.25), gest = sm(t, 23.35, 0.3) * (1 - sm(t, 23.85, 0.15));
        const bagHand = [hangL[0] + 30, hangL[1] - 20];
        let hr = L2([xin + 120, 1384 + dBob], bagHand, take);
        if (carry > 0) hr = L2(L2(bagHand, [210, 1100], carry), [210, 1138], lower);
        if (letgo > 0) hr = L2([210, 1138], [xin + 120, 1300], letgo);
        if (gest > 0) hr = L2(hr, [xin + 200, 1220], gest);
        d.update({ hx: xin, bob: dBob, breath: brA, handR: hr, handL: [xin - 120, 1384 + dBob], turn: kf([[20.4, 0.4], [21.9, 0.4], [22.1, -0.3], [23.0, -0.3], [23.2, 0.4], [24, 0.4]], t), gaze: kf([[20.4, [1, 0]], [21.1, [1, 0.5]], [21.5, [1, -0.1]], [22.0, [1, -0.1]], [22.2, [-1, 0.6]], [23.0, [-1, 0.6]], [23.2, [1, -0.1]], [24, [1, -0.1]]], t),
          smile: kf([[20.4, 0.45], [21.6, 0.6], [24, 0.6]], t), check, t: t.toFixed(2) });
        if (take > 0.98) { bagP = letgo > 0 || lower > 0.99 ? [210, 1138] : d.last.hands[1].slice(); bagS = 0.92; }
      }
      bagShop.style.display = ''; bagShop.setAttribute('transform', `translate(${P(...bagP)}) scale(${f1(bagS)})`);
      if (dep > 0.35) { hallOut.appendChild(bagShop); hallOut.appendChild(keys); } else { if (bagShop.parentNode !== hallBagG) hallBagG.appendChild(bagShop); if (keys.parentNode !== hallBagG) hallBagG.appendChild(keys); }
      rainOn = th / 66;
    }
    // door leaf
    const dA = doorAt(th), c_ = Math.cos(th * Math.PI / 180);
    set(leaf, { d: `M ${P(DH, DT)} L ${P(dA.fx, dA.top)} L ${P(dA.fx, dA.bot)} L ${P(DH, FLOOR)} Z` });
    const gl = (u, v) => [lerp(DH, dA.fx, u), lerp(lerp(DT, FLOOR, v), lerp(dA.top, dA.bot, v), u)];
    set(leafGlass, { d: `M ${P(...gl(0.18, 0.08))} L ${P(...gl(0.82, 0.08))} L ${P(...gl(0.82, 0.42))} L ${P(...gl(0.18, 0.42))} Z` });
    const hp = gl(0.9, 0.56), jig = (t > 17.0 && t < 17.6) ? Math.sin(t * 60) * 4 : 0;
    set(handle, { d: `M ${P(hp[0], hp[1])} l ${f1(28 * c_ * (dA.fx < DH ? 1 : 1))} ${f1(jig)}` });
    let r = ''; for (let i = 0; i < 70; i++) { const x = DH - DW + hash(i, 1) * DW, y = DT + ((t * 1500 + hash(i, 2) * 1400) % (FLOOR - DT)); r += `M ${P(x, y)} l -4 34 `; }
    set(outRain, { d: r, opacity: 0.55 * clamp(rainOn * 3) });
  }

  /* ---------- inserts ---------- */
  function mittenPath(kind) {
    if (kind === 'point') return 'M -6 -30 C 30 -40 60 -38 78 -30 L 132 -30 C 146 -30 146 -12 132 -12 L 86 -12 C 96 0 94 24 78 30 C 50 40 10 38 -6 26 Z';
    if (kind === 'grip') return 'M -6 -30 C 30 -40 70 -40 90 -26 C 104 -12 104 18 88 30 C 60 42 14 38 -6 26 Z';
    return 'M -6 -30 C 30 -40 70 -40 112 -32 C 132 -28 132 26 112 30 C 70 40 14 38 -6 26 Z';
  }
  function drawArm(g, o) { // insert-scale forearm + mitten hand (origin wrist), o: {from, wrist, ang, kind, sleeve, skin, skinD, ring, w}
    while (g.firstChild) g.removeChild(g.firstChild);
    const w = o.w || 96;
    el('path', { d: `M ${P(...o.from)} L ${P(...o.wrist)}`, stroke: o.sleeve, 'stroke-width': w, 'stroke-linecap': 'round' }, g);
    el('path', { d: `M ${P(...o.from)} L ${P(...o.wrist)}`, stroke: '#1A0E08', 'stroke-width': w * 0.3, 'stroke-linecap': 'round', opacity: 0.12, transform: `translate(0 ${w * 0.25})` }, g);
    const hg = el('g', { transform: `translate(${P(...o.wrist)}) rotate(${f1(o.ang)}) scale(${o.s || 1.6})` }, g);
    el('path', { d: mittenPath(o.kind), fill: o.skin, stroke: o.skinD, 'stroke-width': 2.2 }, hg);
    el('ellipse', { cx: 34, cy: -34, rx: 26, ry: 12, fill: o.skin, stroke: o.skinD, 'stroke-width': 2, transform: 'rotate(-22 34 -34)' }, hg);
    if (o.kind !== 'point') el('path', { d: 'M 60 -14 l 26 0 M 60 2 l 28 0 M 58 16 l 24 0', stroke: o.skinD, 'stroke-width': 2, opacity: 0.6 }, hg);
    if (o.ring) el('rect', { x: 66, y: -14, width: 8, height: 16, rx: 3, fill: '#D9D9E0', stroke: '#9A9AA6', 'stroke-width': 1.5 }, hg);
    el('rect', { x: -26, y: -36, width: 26, height: 72, rx: 10, fill: o.cuff || o.sleeve }, hg);
    if (o.lines) el('path', { d: 'M 20 -10 q 10 6 20 0 M 22 6 q 10 6 20 0', stroke: o.skinD, 'stroke-width': 1.6, fill: 'none', opacity: 0.6 }, hg);
  }
  function switchFrame(t) {
    camT(swW, lerp(1.0, 1.05, pr(t, 0, 2)), 540, 960);
    const reach = sm(t, 0.15, 0.85), stop = t > 1.0 ? 1 : 0, back = sm(t, 1.32, 0.6);
    let tip = L2([1180, 1500], [470, 880], reach); if (t > 1.0) tip = [470 + 4 * Math.sin((t - 1) * 40) * (1 - pr(t, 1.0, 0.3)), 880]; tip = L2(tip, [1250, 1620], back);
    // tip is the index fingertip; wrist sits behind it
    const ang = 200 + 6 * back, wr = [tip[0] + 205, tip[1] + 60];
    drawArm(swHand, { from: [wr[0] + 600, wr[1] + 300], wrist: wr, ang: ang, kind: 'point', sleeve: LOOK.mumY.coat, cuff: LOOK.mumY.coatD, skin: LOOK.mumY.skin, skinD: LOOK.mumY.skinD, s: 1.55, w: 120 });
  }
  function plateFrame(t, shot) {
    const zoom = shot === 'F' ? lerp(1.0, 1.1, ss(pr(t, 12.5, 2))) : lerp(1.1, 1.0, ss(pr(t, 15.3, 1.7)));
    const cx = shot === 'F' ? lerp(540, 640, ss(pr(t, 12.5, 2))) : lerp(640, 540, ss(pr(t, 15.3, 1.7))), cy = shot === 'F' ? lerp(980, 920, ss(pr(t, 12.5, 2))) : lerp(920, 980, ss(pr(t, 15.3, 1.7)));
    camT(plW, zoom, cx, cy);
    let pp = PC.slice(), ps = 1, steamA = 1, bowlOn = false, bowlP = null, bowlS = 1;
    if (shot === 'F') {
      bigFork.style.display = '';
      const reach = sm(t, 12.7, 0.45), lift = sm(t, 13.3, 0.8);
      const forkRest = [960, 1220], forkUp = [1180, 760];
      const fk = L2(forkRest, forkUp, lift); bigFork.setAttribute('transform', `translate(${P(...fk)}) rotate(${f1(lerp(-24, -40, lift))}) scale(${f1(1 + 0.15 * lift)})`);
      const wr = L2([1350, 1600], [fk[0] + 40, fk[1] + 60], reach);
      drawArm(plHand, { from: [wr[0] + 500, wr[1] + 420], wrist: wr, ang: 215, kind: 'grip', sleeve: LOOK.dauY.coat, cuff: LOOK.dauY.coatD, skin: LOOK.dauY.skin, skinD: LOOK.dauY.skinD, s: 1.5, w: 118 });
      plHand.style.display = reach > 0.01 ? '' : 'none';
    } else {
      bigFork.style.display = 'none';
      const set_ = sm(t, 14.5, 0.55), off = sm(t, 15.05, 0.3), bring = sm(t, 15.45, 0.45), lower = sm(t, 15.9, 0.4), leave = sm(t, 16.4, 0.4);
      pp = L2([PC[0] + 90, PC[1] - 150], PC, set_); ps = lerp(1.06, 1, set_);
      const rim = [pp[0] + PR[0] * 0.96, pp[1] - 20];
      let wr = rim, kind = 'flat', show = true;
      if (off > 0) wr = L2(rim, [1300, 700], off);
      if (bring > 0) { bowlOn = true; bowlP = L2([PC[0] + 260, PC[1] - 520], [PC[0], PC[1] - 40], bring); bowlS = lerp(1.12, 1.05, bring); if (lower > 0) { bowlP = L2(bowlP, PC, lower); bowlS = lerp(1.05, 1.0, lower); } wr = [bowlP[0] + 40, bowlP[1] - 40]; kind = 'grip'; }
      if (leave > 0) { wr = L2([PC[0] + 40, PC[1] - 40], [1350, 560], leave); }
      steamA = 1 - lower;
      drawArm(plHand, { from: [wr[0] + 520, wr[1] - 380], wrist: wr, ang: bring > 0 && leave < 0.5 ? 150 : 160, kind, sleeve: LOOK.dauO.coat, cuff: LOOK.dauO.coatD, skin: LOOK.dauO.skin, skinD: LOOK.dauO.skinD, ring: true, lines: true, s: 1.5, w: 124 });
      plHand.style.display = show ? '' : 'none';
    }
    bigPlate.setAttribute('transform', `translate(${P(...pp)}) scale(${ps.toFixed(3)})`);
    bigBowl.style.display = bowlOn ? '' : 'none'; if (bowlOn) bigBowl.setAttribute('transform', `translate(${P(...bowlP)}) scale(${bowlS.toFixed(3)})`);
    steamBig(pp[0], pp[1] - 60, t, steamA);
  }
  function chairFootFrame(t) {
    camT(cfW, lerp(1.0, 1.04, pr(t, 24, 1)), 560, 960);
    const hook = sm(t, 24.05, 0.3), pull = sm(t, 24.35, 0.45), away = sm(t, 24.8, 0.2);
    const cx = 180 + 200 * pull + 4 * Math.sin(t * 70) * (pull > 0 && pull < 1 ? 1 : 0);
    chairSide.setAttribute('transform', `translate(${f1(cx)} 0)`);
    const fx = lerp(520, -110, hook) + 200 * pull + 520 * away; foot.setAttribute('transform', `translate(${f1(fx)} ${f1(-6 * Math.sin(Math.PI * hook))})`);
  }

  /* ======================= FRAME ======================= */
  function frame(t, check = false) {
    const s = shotAt(t), name = s[0], set_ = s[3];
    Object.entries(sets).forEach(([k, g]) => g.style.display = k === set_ ? '' : 'none');
    if (set_ === 'hero') heroFrame(t, name, check);
    if (set_ === 'hall') hallFrame(t, name, check);
    if (set_ === 'switch') switchFrame(t);
    if (set_ === 'plate') plateFrame(t, name);
    if (set_ === 'chairfoot') chairFootFrame(t);
    // dialogue under the speaker (on the tablecloth area), "Years later" on the time-jump insert
    const sx1 = 400, sx2 = 720;
    set(say1, { x: sx1, y: 1500, opacity: (name === 'E' ? pr(t, 10.45, 0.2) * (1 - pr(t, 12.3, 0.2)) : 0).toFixed(3) });
    set(say2, { x: sx2, y: 1500, opacity: (name === 'K' ? pr(t, 28.45, 0.2) * (1 - pr(t, 31.6, 0.3)) : 0).toFixed(3) });
    set(years, { x: 540, y: 330, opacity: (name === 'G' ? pr(t, 14.6, 0.25) * (1 - pr(t, 16.75, 0.25)) : 0).toFixed(3) });
  }

  /* ======================= SOUND CUES ======================= */
  const EVENTS = [
    { t: 0.95, kind: 'keys' }, { t: 2.62, kind: 'bowlscrape' }, { t: 3.45, kind: 'chair' }, { t: 4.0, kind: 'door_open' }, { t: 4.45, kind: 'step' }, { t: 4.75, kind: 'step' }, { t: 5.15, kind: 'step' }, { t: 5.42, kind: 'step' },
    { t: 6.05, kind: 'bag_soft' }, { t: 6.82, kind: 'latch' }, { t: 7.3, kind: 'wake' }, { t: 8.1, kind: 'pen' }, { t: 9.02, kind: 'glasses' },
    { t: 10.18, kind: 'lift', n: 1 }, { t: 10.85, kind: 'bowl_down' }, { t: 11.3, kind: 'plate_slide' }, { t: 13.25, kind: 'fork' }, { t: 14.95, kind: 'plate_down' }, { t: 16.25, kind: 'bowl_cover' },
    { t: 17.0, kind: 'keys' }, { t: 17.55, kind: 'unlock' }, { t: 17.65, kind: 'door_open' }, { t: 18.15, kind: 'step' }, { t: 18.55, kind: 'step' }, { t: 19.28, kind: 'latch' }, { t: 20.55, kind: 'step' }, { t: 20.85, kind: 'step' },
    { t: 21.5, kind: 'bag_rustle' }, { t: 22.85, kind: 'bag_soft' }, { t: 24.35, kind: 'chair_drag' }, { t: 25.95, kind: 'sit' }, { t: 26.4, kind: 'sigh' },
    { t: 27.98, kind: 'lift', n: 2 }, { t: 28.65, kind: 'bowl_down' }, { t: 29.1, kind: 'plate_slide' }, { t: 33.6, kind: 'chair' }, { t: 34.6, kind: 'clink' }, { t: 35.2, kind: 'clink' }, { t: 36.3, kind: 'clink' }, { t: 37.2, kind: 'clink' }];
  window.EVENTS = EVENTS; window.SHOTS = SHOTS.map(s => [s[1], s[2], s[0]]);
  window.renderAt = t => frame(Math.min(Math.max(t, 0), DUR - 1e-6));
  window.__check = () => { maxMiss = 0; missAt = ''; for (let f = 0; f < DUR * 30; f += 2) frame(f / 30, true); return { maxMiss, missAt }; };
  window.ready = (async () => { try { await document.fonts.load('800 74px Nunito'); } catch (e) {} await document.fonts.ready; window.renderAt(0); })();
})();
