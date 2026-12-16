/* SOMEONE NOTICED. — 15 s vertical reel. Whole scene is a pure function of time: window.renderAt(t).
   Layered SVG, rounded stylised characters with 2-bone arm IK, planted-foot walk cycles,
   umbrellas that are always placed at the holding hand, rain that is blocked by open canopies. */
(() => {
  const NS = 'http://www.w3.org/2000/svg', svg = document.getElementById('art');
  const el = (tag, a = {}, parent) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); if (parent) parent.appendChild(e); return e; };
  const set = (e, a) => { for (const k in a) e.setAttribute(k, a[k]); };
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, u) => a + (b - a) * u;
  const pr = (t, a, d) => clamp((t - a) / d), ss = u => u * u * (3 - 2 * u), sm = (t, a, d) => ss(pr(t, a, d));
  const hash = (i, k = 0) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
  const f1 = v => v.toFixed(1), P = (x, y) => `${f1(x)} ${f1(y)}`;
  const DUR = 15, GROUND = 1700, WALLBASE = 1612, SLANT = -0.08;
  /* keyframe helper: [[t, value], ...] smooth between keys */
  const kf = (keys, t) => { if (t <= keys[0][0]) return keys[0][1]; for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) { const [ta, a] = keys[i - 1], [tb, b] = keys[i], u = ss((t - ta) / (tb - ta)); return Array.isArray(a) ? a.map((v, j) => lerp(v, b[j], u)) : lerp(a, b, u); } return keys[keys.length - 1][1]; };

  /* ---------------- defs ---------------- */
  const defs = el('defs', {}, svg);
  const lg = (id, x1, y1, x2, y2, stops, extra = {}) => { const g = el('linearGradient', { id, x1, y1, x2, y2, ...extra }, defs); stops.forEach(([o, c, op = 1]) => el('stop', { offset: o, 'stop-color': c, 'stop-opacity': op }, g)); return g; };
  const rg = (id, cx, cy, r, stops, extra = {}) => { const g = el('radialGradient', { id, cx, cy, r, ...extra }, defs); stops.forEach(([o, c, op = 1]) => el('stop', { offset: o, 'stop-color': c, 'stop-opacity': op }, g)); return g; };
  lg('gSky', 0, 0, 0, 1, [[0, '#0A1530'], [1, '#18305A']]);
  lg('gWall', 0, 0, 0, 1, [[0, '#14244A'], [0.7, '#1D3462'], [1, '#172A50']]);
  lg('gPave', 0, 0, 0, 1, [[0, '#22396A'], [0.25, '#18294E'], [1, '#0A1430']]);
  rg('gDoor', 0.5, 0.75, 0.8, [[0, '#FFD08A'], [0.45, '#E08B45'], [1, '#6A3218']]);
  lg('gSpill', 0, 0, 0, 1, [[0, '#FFB46A', 0.42], [1, '#FFB46A', 0]]);
  rg('gYellow', 0.36, 0.3, 0.85, [[0, '#FFDB6E'], [0.55, '#F0B12A'], [1, '#B97A0E']]);
  rg('gCoral', 0.36, 0.3, 0.85, [[0, '#FFA88E'], [0.55, '#FF735C'], [1, '#C4453C']]);
  lg('shadeBody', 0, 0, 1, 0, [[0, '#FFFFFF', 0.08], [0.45, '#000000', 0], [1, '#071030', 0.34]]);
  rg('shadeHead', 0.34, 0.3, 0.85, [[0, '#FFFFFF', 0.10], [0.5, '#000000', 0], [1, '#071030', 0.32]]);
  rg('gWarm', 0.5, 0.5, 0.5, [[0, '#FFB27A', 0.55], [0.6, '#FF9A6A', 0.18], [1, '#FF9A6A', 0]]);
  rg('gBokeh', 0.5, 0.5, 0.5, [[0, '#FFFFFF', 1], [1, '#FFFFFF', 0]]);
  rg('gVig', 0.5, 0.45, 0.75, [[0.55, '#000000', 0], [1, '#02050F', 0.62]]);
  lg('gReflMask', 0, 0, 0, 1, [[0, '#FFFFFF', 0.9], [1, '#FFFFFF', 0]], { gradientUnits: 'userSpaceOnUse', x1: 0, y1: GROUND, x2: 0, y2: GROUND + 520 });
  [2, 3, 5, 8, 14, 30].forEach(s => { const f = el('filter', { id: 'b' + s, x: '-50%', y: '-50%', width: '200%', height: '200%' }, defs); el('feGaussianBlur', { stdDeviation: s }, f); });
  { const f = el('filter', { id: 'tsh', x: '-20%', y: '-40%', width: '140%', height: '180%' }, defs); el('feDropShadow', { dx: 0, dy: 6, stdDeviation: 10, 'flood-color': '#020818', 'flood-opacity': 0.75 }, f); }
  { const m = el('mask', { id: 'reflMask', maskUnits: 'userSpaceOnUse', x: -2000, y: GROUND - 10, width: 6000, height: 800 }, defs); el('rect', { x: -2000, y: GROUND, width: 6000, height: 800, fill: 'url(#gReflMask)' }, m); }

  /* ---------------- scene graph ---------------- */
  el('rect', { x: 0, y: 0, width: 1080, height: 1920, fill: '#0B1631' }, svg);
  const world = el('g', {}, svg);
  const farG = el('g', {}, world);          // slight parallax layer
  const wallG = el('g', {}, world);
  const insideG = el('g', {}, world);       // people stepping through the doorway
  const doorFrontG = el('g', {}, world);
  const paveG = el('g', {}, world);
  const reflG = el('g', { mask: 'url(#reflMask)', opacity: 0.32 }, world);
  const splashG = el('g', {}, world);
  const rainBack = el('path', { stroke: '#9FB8E8', 'stroke-width': 1.6, 'stroke-linecap': 'round', opacity: 0.26, fill: 'none' }, world);
  const actorsG = el('g', { id: 'actors' }, world);
  const charG = el('g', {}, actorsG), umbG = el('g', {}, actorsG), fistG = el('g', {}, actorsG);
  const fxG = el('g', {}, world);
  const rainFront = el('path', { stroke: '#CFE0FF', 'stroke-width': 2.4, 'stroke-linecap': 'round', opacity: 0.5, fill: 'none' }, world);
  const warmG = el('g', { style: 'mix-blend-mode:screen' }, world);

  /* far: blurred city lights */
  el('rect', { x: -1500, y: -800, width: 4200, height: 1500, fill: 'url(#gSky)' }, farG);
  for (let i = 0; i < 16; i++) { const warm = hash(i, 3) > 0.45; el('circle', { cx: -400 + hash(i, 1) * 2400, cy: 80 + hash(i, 2) * 420, r: 24 + hash(i, 4) * 46, fill: warm ? '#FFC27A' : '#8FB4FF', opacity: 0.10 + hash(i, 5) * 0.16, filter: 'url(#b8)' }, farG); }
  /* wall + doorway (left) + one window */
  el('rect', { x: -900, y: 560, width: 3400, height: WALLBASE - 560, fill: 'url(#gWall)' }, wallG);
  el('rect', { x: -900, y: 540, width: 3400, height: 26, fill: '#0E1A38' }, wallG);
  for (let k = 0; k < 9; k++) el('rect', { x: -900, y: 640 + k * 108, width: 3400, height: 3, fill: '#0F1D3D', opacity: 0.55 }, wallG); // faint panel lines
  el('rect', { x: 440, y: 650, width: 250, height: 330, rx: 8, fill: '#2B3F6E' }, wallG);
  el('rect', { x: 452, y: 662, width: 226, height: 306, rx: 4, fill: '#E9A766', opacity: 0.55 }, wallG);
  el('rect', { x: 452, y: 662, width: 226, height: 306, rx: 4, fill: '#20345F', opacity: 0.45 }, wallG);
  el('rect', { x: 1240, y: 650, width: 300, height: 330, rx: 8, fill: '#2B3F6E' }, wallG);
  el('rect', { x: 1252, y: 662, width: 276, height: 306, rx: 4, fill: '#6F8FD0', opacity: 0.35 }, wallG);
  // doorway
  el('rect', { x: 40, y: 760, width: 260, height: WALLBASE - 760, fill: 'url(#gDoor)' }, wallG);
  el('path', { d: `M 40 760 L 112 800 L 112 ${WALLBASE - 30} L 40 ${WALLBASE} Z`, fill: '#5B2E16', opacity: 0.85 }, wallG); // open door leaf
  el('rect', { x: 40, y: WALLBASE - 30, width: 260, height: 30, fill: '#8E4F25', opacity: 0.8 }, wallG);
  el('rect', { x: 24, y: 744, width: 22, height: WALLBASE - 744, fill: '#0E1A36' }, doorFrontG);
  el('rect', { x: 294, y: 744, width: 22, height: WALLBASE - 744, fill: '#0E1A36' }, doorFrontG);
  el('rect', { x: 14, y: 730, width: 312, height: 26, fill: '#0E1A36' }, doorFrontG);
  el('path', { d: 'M -10 690 L 350 690 L 372 742 L -32 742 Z', fill: '#2E4A7A' }, doorFrontG); // little awning
  el('path', { d: 'M -32 742 L 372 742 L 372 752 L -32 752 Z', fill: '#1A2C52' }, doorFrontG);
  // pavement
  el('rect', { x: -900, y: WALLBASE, width: 3400, height: 900, fill: 'url(#gPave)' }, paveG);
  el('rect', { x: -900, y: WALLBASE, width: 3400, height: 8, fill: '#0B1634', opacity: 0.8 }, paveG);
  el('path', { d: `M 40 ${WALLBASE} L 300 ${WALLBASE} L 420 ${WALLBASE + 330} L -90 ${WALLBASE + 330} Z`, fill: 'url(#gSpill)' }, paveG);
  el('ellipse', { cx: 170, cy: WALLBASE + 120, rx: 210, ry: 26, fill: '#FFB46A', opacity: 0.22, filter: 'url(#b14)' }, paveG);
  el('ellipse', { cx: 565, cy: WALLBASE + 70, rx: 130, ry: 12, fill: '#E9A766', opacity: 0.14, filter: 'url(#b8)' }, paveG);
  el('ellipse', { cx: 1390, cy: WALLBASE + 70, rx: 150, ry: 12, fill: '#8FB4FF', opacity: 0.12, filter: 'url(#b8)' }, paveG);
  // reflection of the actors in the wet pavement
  const reflUse = el('use', { href: '#actors', transform: `translate(0 ${2 * GROUND}) scale(1 -1)`, filter: 'url(#b3)' }, reflG);

  /* ---------------- characters ---------------- */
  const HAIR = {
    helper: { front: 'M -86 -6 C -94 -72 -50 -114 6 -112 C 62 -112 98 -74 88 -8 C 80 -30 66 -46 44 -48 C 34 -62 12 -66 -6 -56 C -24 -68 -52 -60 -62 -42 C -74 -36 -82 -22 -86 -6 Z' },
    a: { back: 'M -98 -20 C -106 -102 -42 -126 0 -124 C 50 -124 106 -102 98 -20 L 100 52 Q 74 64 62 42 L -62 42 Q -74 64 -100 52 Z', front: 'M -88 -10 C -90 -82 -40 -118 4 -116 C 56 -116 92 -82 88 -10 C 70 -52 40 -66 12 -68 C -10 -52 -50 -42 -88 -10 Z' },
    b: { curls: true },
    s: { front: 'M -86 -4 C -90 -82 -44 -116 2 -114 C 50 -114 92 -84 86 -4 C 76 -48 46 -72 0 -72 C -40 -72 -76 -48 -86 -4 Z', bun: [10, -122, 38] }
  };
  const ik = (sx, sy, tx, ty, l1, l2, out) => { // 2-bone IK; elbow chosen outward (out = -1 / +1) and downward
    let dx = tx - sx, dy = ty - sy, d = Math.hypot(dx, dy) || 1e-3; const dm = Math.min(d, l1 + l2 - 0.5), miss = Math.max(0, d - dm);
    const a = Math.atan2(dy, dx), A = Math.acos(clamp((l1 * l1 + dm * dm - l2 * l2) / (2 * l1 * dm), -1, 1));
    const c1 = [sx + l1 * Math.cos(a + A), sy + l1 * Math.sin(a + A)], c2 = [sx + l1 * Math.cos(a - A), sy + l1 * Math.sin(a - A)];
    const sc = c => (c[0] - sx) * out + (c[1] - sy) * 0.6; const e = sc(c1) >= sc(c2) ? c1 : c2;
    return { e, w: [sx + dx / d * dm, sy + dy / d * dm], miss };
  };
  const ARM1 = 148, ARM2 = 142;
  let maxMiss = 0, missAt = '';
  function makeChar(o) {
    const g = el('g', {}, charG);
    const shadow = el('ellipse', { rx: 125, ry: 20, cy: 6, fill: '#030817', opacity: 0.5, filter: 'url(#b5)' }, g);
    const legs = [-1, 1].map(() => el('path', { fill: 'none', stroke: o.pants, 'stroke-width': 62, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g));
    const shoes = [-1, 1].map(() => el('ellipse', { rx: 44, ry: 21, fill: o.shoe }, g));
    const up = el('g', {}, g);
    const hairBack = o.hair.back ? el('path', { d: o.hair.back, fill: o.hairC }, up) : null; // positioned via head group below (re-parented)
    const torso = el('path', { fill: o.coat }, up), torsoSh = el('path', { fill: 'url(#shadeBody)' }, up);
    const clipId = 'tc' + o.id, cp = el('clipPath', { id: clipId }, defs), cpPath = el('path', {}, cp);
    const wetClip = el('g', { 'clip-path': `url(#${clipId})` }, up), wetT = el('ellipse', { fill: o.wetC || '#000', opacity: 0, filter: 'url(#b5)' }, wetClip);
    const detail = el('path', { fill: 'none', stroke: o.coatD, 'stroke-width': 5, 'stroke-linecap': 'round', opacity: 0.8 }, up);
    const extra = o.hood ? el('path', { fill: o.coatD }, up) : null;
    const scarf = o.scarf ? el('path', { fill: o.scarf }, up) : null;
    const neck = el('rect', { width: 46, height: 66, rx: 18, fill: o.skinD }, up);
    const head = el('g', {}, up);
    if (hairBack) head.appendChild(hairBack);
    const ears = [-1, 1].map(() => el('ellipse', { rx: 14, ry: 20, fill: o.skinD }, head));
    const face = el('ellipse', { rx: 84, ry: 92, fill: o.skin }, head), faceSh = el('ellipse', { rx: 84, ry: 92, fill: 'url(#shadeHead)' }, head);
    const blush = [-1, 1].map(() => el('ellipse', { rx: 15, ry: 9, fill: '#FF7A6A', opacity: 0.22 }, head));
    const nose = el('path', { fill: 'none', stroke: o.skinD, 'stroke-width': 5, 'stroke-linecap': 'round' }, head);
    const eyes = [-1, 1].map(() => el('ellipse', { rx: 10.5, ry: 13, fill: '#23181A' }, head));
    const glints = [-1, 1].map(() => el('circle', { r: 3.6, fill: '#FFFFFF', opacity: 0.9 }, head));
    const brows = [-1, 1].map(() => el('path', { fill: 'none', stroke: o.browC || o.hairC, 'stroke-width': 7, 'stroke-linecap': 'round' }, head));
    const mouth = el('path', { fill: 'none', stroke: '#5A2620', 'stroke-width': 5.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, head);
    const hairG = el('g', {}, head);
    if (o.hair.front) el('path', { d: o.hair.front, fill: o.hairC }, hairG);
    if (o.hair.bun) el('circle', { cx: o.hair.bun[0], cy: o.hair.bun[1], r: o.hair.bun[2], fill: o.hairC }, hairG);
    if (o.hair.curls) { for (let i = 0; i <= 10; i++) { const a = Math.PI * (1.04 + 0.92 * i / 10); el('circle', { cx: Math.cos(a) * 82, cy: Math.sin(a) * 86 - 14, r: 36, fill: o.hairC }, hairG); } [[-30, -96, 40], [24, -100, 40], [0, -78, 36]].forEach(([x, y, r]) => el('circle', { cx: x, cy: y, r, fill: o.hairC }, hairG)); }
    const hairShine = el('path', { d: 'M -50 -76 Q -16 -100 26 -94', fill: 'none', stroke: '#FFFFFF', 'stroke-width': 6, 'stroke-linecap': 'round', opacity: 0.12 }, hairG);
    const wetHair = o.wetC ? el('path', { d: 'M 56 -44 q 8 18 2 34 M 70 -36 q 6 14 2 26 M 40 -50 q 4 12 0 22', fill: 'none', stroke: '#1C120C', 'stroke-width': 6, 'stroke-linecap': 'round', opacity: 0 }, head) : null;
    const drop = o.wetC ? el('g', { opacity: 0 }, head) : null;
    if (drop) { el('path', { d: 'M 0 -15 C 6 -6 11 1 11 7 C 11 13 6 17 0 17 C -6 17 -11 13 -11 7 C -11 1 -6 -6 0 -15 Z', fill: '#BFE0FF', stroke: '#5D86C8', 'stroke-width': 2, opacity: 0.95 }, drop); el('circle', { cx: -4, cy: 5, r: 3, fill: '#FFFFFF' }, drop); }
    const arms = [-1, 1].map(side => ({ side, sleeve: el('path', { fill: 'none', stroke: o.coat, 'stroke-width': 52, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g), wet: el('path', { fill: 'none', stroke: o.wetC || '#000', 'stroke-width': 52, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: 0 }, g), cuff: el('circle', { r: 27, fill: o.coatD }, g), hand: el('circle', { r: 25, fill: o.skin }, g), fist: el('circle', { r: 25, fill: o.skin, stroke: o.skinD, 'stroke-width': 3, opacity: 0 }, fistG) }));
    const wetDrips = o.wetC ? el('path', { fill: 'none', stroke: '#E8F2FF', 'stroke-width': 3, 'stroke-linecap': 'round', opacity: 0 }, g) : null;
    const C = { g, o, last: null };
    C.update = p => {
      const sc = o.scale * (1 - 0.13 * (p.depth || 0)), gy = GROUND - 88 * (p.depth || 0), hx = p.hx;
      set(g, { transform: `translate(${f1(hx)} ${f1(gy)}) scale(${sc.toFixed(4)})`, opacity: (p.opacity ?? 1).toFixed(3) });
      const L = (x, y) => [(x - hx) / sc, (y - gy) / sc], W = (x, y) => [hx + x * sc, gy + y * sc];
      const sq = p.sq ?? 1, hipY = -330 + (p.bob || 0), sy = hipY - 300 - (p.shrug || 0) + (p.breath || 0);
      // legs + shoes
      [p.fl, p.fr].forEach((f, k) => { const fx = (f.x - hx) / sc, lift = f.lift || 0, ax = fx, ay = -26 - lift, hjx = (k ? 1 : -1) * 36 * sq, hjy = hipY + 10; set(legs[k], { d: `M ${P(hjx, hjy)} L ${P(lerp(hjx, ax, 0.5) + (k ? 1 : -1) * 3, lerp(hjy, ay, 0.5))} L ${P(ax, ay)}` }); set(shoes[k], { cx: f1(ax + (p.walkDir || 0) * 8), cy: f1(-14 - lift) }); });
      set(shadow, { rx: f1(120 * sq) });
      // torso (rotated by lean around hip)
      const lean = p.lean || 0, cr = Math.cos(lean * Math.PI / 180), sr = Math.sin(lean * Math.PI / 180), R = (x, y) => [x * cr - (y - hipY) * sr, hipY + x * sr + (y - hipY) * cr];
      up.setAttribute('transform', `rotate(${lean.toFixed(2)} 0 ${f1(hipY)})`);
      const sw = 104 * sq, hw = 116 * sq, hem = hipY + 52;
      const td = `M ${P(-sw * 0.55, sy - 10)} C ${P(-sw * 0.98, sy - 8)} ${P(-sw * 1.12, sy + 12)} ${P(-sw * 1.12, sy + 64)} L ${P(-hw * 1.06, hem - 16)} Q ${P(-hw * 1.06, hem)} ${P(-hw * 0.92, hem)} L ${P(hw * 0.92, hem)} Q ${P(hw * 1.06, hem)} ${P(hw * 1.06, hem - 16)} L ${P(sw * 1.12, sy + 64)} C ${P(sw * 1.12, sy + 12)} ${P(sw * 0.98, sy - 8)} ${P(sw * 0.55, sy - 10)} Z`;
      set(torso, { d: td }); set(torsoSh, { d: td }); set(cpPath, { d: td });
      set(wetT, { cx: f1(sw * 0.95), cy: f1(sy + 40), rx: f1(78 * sq), ry: 96, opacity: (p.wet || 0) * 0.9 });
      set(detail, { d: o.detail === 'hoodie' ? `M ${P(-sw * 0.62, hipY - 40)} L ${P(sw * 0.62, hipY - 40)} M ${P(-14, sy + 10)} L ${P(-18, sy + 90)} M ${P(14, sy + 10)} L ${P(18, sy + 84)}` : `M ${P(0, sy + 16)} L ${P(0, hem - 4)} M ${P(-sw * 0.66, hipY - 20)} l 40 0 M ${P(sw * 0.66, hipY - 20)} l -40 0` });
      if (extra) set(extra, { d: `M ${P(-74 * sq, sy - 4)} Q ${P(0, sy - 46)} ${P(74 * sq, sy - 4)} Q ${P(0, sy + 40)} ${P(-74 * sq, sy - 4)} Z` });
      if (scarf) set(scarf, { d: `M ${P(-62 * sq, sy - 14)} Q ${P(0, sy + 30)} ${P(62 * sq, sy - 14)} L ${P(56 * sq, sy + 14)} Q ${P(0, sy + 58)} ${P(-56 * sq, sy + 14)} Z M ${P(20, sy + 20)} l 26 0 l 6 110 l -30 4 Z` });
      // head
      const turn = p.turn || 0, hcx = turn * 10, hcy = sy - 106;
      set(neck, { x: f1(hcx - 23), y: f1(sy - 52) });
      head.setAttribute('transform', `translate(${f1(hcx)} ${f1(hcy)}) rotate(${(p.tilt || 0).toFixed(2)} 0 70)`);
      hairG.setAttribute('transform', `translate(${f1(turn * 9)} 0)`); if (hairBack) hairBack.setAttribute('transform', `translate(${f1(-turn * 6)} 0)`);
      ears.forEach((e, k) => { const s = k ? 1 : -1; set(e, { cx: f1(s * 82 * (1 - 0.18 * Math.abs(turn)) - turn * 12), cy: 10, opacity: (s * turn < -0.45 ? 0 : 1) }); });
      const frx = 84 * (1 - 0.05 * Math.abs(turn)); set(face, { rx: f1(frx) }); set(faceSh, { rx: f1(frx) });
      const gx = (p.gaze || [0, 0])[0], gyz = (p.gaze || [0, 0])[1], blink = p.blink || 0;
      [-1, 1].forEach((s, k) => {
        const ex = s * 31 * (1 - 0.22 * Math.abs(turn)) + turn * 26 + gx * 5, ey = 6 + gyz * 4;
        const sq_ = clamp(1 - blink - (k ? (p.squintR || 0) : 0) * 0.55, 0.08, 1);
        set(eyes[k], { cx: f1(ex), cy: f1(ey), ry: f1(13 * sq_) }); set(glints[k], { cx: f1(ex - 3 + gx * 1.5), cy: f1(ey - 4), opacity: sq_ > 0.5 ? 0.9 : 0 });
        const by = ey - 27 - (p.raise || 0) * 9, inner = ex - s * 13, outer = ex + s * 15, wy = (p.worry || 0);
        set(brows[k], { d: `M ${P(outer, by + wy * 3)} Q ${P((inner + outer) / 2, by - 4 - wy * 2)} ${P(inner, by - wy * 9)}` });
        set(blush[k], { cx: f1(s * 46 + turn * 24), cy: 40, opacity: (0.16 + 0.2 * clamp(p.smile || 0)).toFixed(3) });
      });
      set(nose, { d: `M ${P(turn * 34 - 6, 30)} Q ${P(turn * 34, 37)} ${P(turn * 34 + 6, 30)}` });
      const sm_ = p.smile || 0, mw = 19 + 6 * clamp(sm_), mx = turn * 28, my = 56, op = p.mouthOpen || 0;
      if (sm_ > 0.55 || op > 0.05) { const lo = my + Math.max(sm_, 0) * 18 + op * 14, hi = my + Math.max(0, sm_ - 0.4) * 4; set(mouth, { d: `M ${P(mx - mw, my)} Q ${P(mx, lo + 6)} ${P(mx + mw, my)} Q ${P(mx, hi)} ${P(mx - mw, my)} Z`, fill: '#7A2E2A' }); }
      else set(mouth, { d: `M ${P(mx - mw, my)} Q ${P(mx, my + sm_ * 22)} ${P(mx + mw, my)}`, fill: 'none' });
      if (wetHair) wetHair.setAttribute('opacity', ((p.wet || 0) * 0.7).toFixed(3));
      if (drop) { const u = p.dropU ?? -1; if (u >= 0 && u <= 1) { const x = lerp(78, 86, u), y = lerp(-52, 62, ss(u)); set(drop, { opacity: Math.min(1, (1 - u) * 6, u * 12).toFixed(3), transform: `translate(${f1(x + turn * 20)} ${f1(y)}) scale(${(1 - 0.25 * u).toFixed(3)})` }); } else drop.setAttribute('opacity', 0); }
      // arms (world-space targets -> local IK; umbrella will be placed at the real wrist)
      const outW = {};
      arms.forEach(A => {
        const [shx, shy] = R(A.side * 94 * sq, sy + 32), tgt = A.side < 0 ? p.handL : p.handR, [tx, ty] = L(tgt[0], tgt[1]);
        const fo = A.side < 0 ? (p.foreL ?? 1) : (p.foreR ?? 1), r = ik(shx, shy, tx, ty, ARM1 * fo, ARM2 * fo, A.side); if (p.check && (p.opacity ?? 1) > 0.05 && r.miss > maxMiss) { maxMiss = r.miss; missAt = o.id + (A.side < 0 ? 'L' : 'R') + '@' + p.t; }
        const d = `M ${P(shx, shy)} L ${P(r.e[0], r.e[1])} L ${P(r.w[0], r.w[1])}`;
        set(A.sleeve, { d }); set(A.wet, { d, opacity: A.side === o.wetSide ? ((p.wet || 0) * 0.95).toFixed(3) : 0 });
        const fx = r.w[0] - r.e[0], fy = r.w[1] - r.e[1], fl = Math.hypot(fx, fy) || 1, cx = r.w[0] - fx / fl * 24, cy = r.w[1] - fy / fl * 24;
        set(A.cuff, { cx: f1(cx), cy: f1(cy), fill: (A.side === o.wetSide && (p.wet || 0) > 0.3) ? (o.wetD || o.coatD) : o.coatD });
        set(A.hand, { cx: f1(r.w[0]), cy: f1(r.w[1]) });
        const w = W(r.w[0], r.w[1]), grip = A.side < 0 ? p.gripL : p.gripR; set(A.fist, { cx: f1(w[0]), cy: f1(w[1]), r: f1(25 * sc), opacity: grip ? (p.opacity ?? 1) : 0 });
        outW[A.side] = { wrist: w, elbow: W(r.e[0], r.e[1]), shoulder: W(shx, shy) };
        if (wetDrips && A.side === o.wetSide) { const mxs = (shx + r.e[0]) / 2, mys = (shy + r.e[1]) / 2; set(wetDrips, { d: `M ${P(mxs - 8, mys - 10)} l 2 20 M ${P(r.e[0] + 6, r.e[1] + 4)} l 1 16 M ${P(shx + 8, shy + 6)} l 2 14`, opacity: ((p.wet || 0) * 0.55).toFixed(3) }); }
      });
      C.last = { arms: outW, headW: W(...R(hcx, hcy)), sc, hx, sy: gy + sy * sc };
      return C.last;
    };
    return C;
  }
  const A = makeChar({ id: 'A', scale: 1.02, skin: '#F2C7A4', skinD: '#D9A27E', coat: '#B88A55', coatD: '#8E6638', pants: '#3A3B4C', shoe: '#2A2228', hair: HAIR.a, hairC: '#E2BD72', browC: '#A9844A', detail: 'coat' });
  const B = makeChar({ id: 'B', scale: 0.93, skin: '#7D4E34', skinD: '#653B25', coat: '#7D4A74', coatD: '#5C3256', pants: '#2E2E3E', shoe: '#1E1A22', hair: HAIR.b, hairC: '#1D1614', detail: 'coat' });
  const S = makeChar({ id: 'S', scale: 1.0, skin: '#E3A97F', skinD: '#C88760', coat: '#3F6E55', coatD: '#2C5040', pants: '#2C3242', shoe: '#231E24', hair: HAIR.s, hairC: '#1E191D', detail: 'coat', scarf: '#EFE3CF' });
  const Hc = makeChar({ id: 'H', scale: 1.0, skin: '#B97A52', skinD: '#9A6040', coat: '#EADFC8', coatD: '#C8B898', wetC: '#8F98A0', wetD: '#78828C', wetSide: 1, pants: '#33466E', shoe: '#2A2A34', hair: HAIR.helper, hairC: '#3A2417', detail: 'hoodie', hood: true });
  // draw order: A, B behind; helper; stranger
  charG.appendChild(Hc.g); charG.appendChild(S.g);

  /* ---------------- umbrellas ---------------- */
  function makeUmb(o) {
    const g = el('g', {}, umbG);
    const shaft = el('line', { x1: 0, y1: 0, stroke: '#2C2C34', 'stroke-width': 7, 'stroke-linecap': 'round' }, g);
    const handle = el('path', { d: 'M 0 0 L 0 40 Q 0 70 -24 70 Q -44 70 -44 50', fill: 'none', stroke: '#3B2A22', 'stroke-width': 11, 'stroke-linecap': 'round' }, g);
    const dome = el('path', { fill: o.grad }, g);
    const under = el('path', { fill: o.under }, g);
    const spokes = el('path', { fill: 'none', stroke: o.rib, 'stroke-width': 3, opacity: 0.55 }, g);
    const ribs = el('path', { fill: 'none', stroke: o.rib, 'stroke-width': 3.2, opacity: 0.5 }, g);
    const hi = el('path', { fill: '#FFFFFF', opacity: 0.2 }, g);
    const tips = el('path', { fill: 'none', stroke: '#2C2C34', 'stroke-width': 6, 'stroke-linecap': 'round' }, g);
    const tip = el('line', { x1: 0, x2: 0, stroke: '#2C2C34', 'stroke-width': 7, 'stroke-linecap': 'round' }, g);
    const strap = el('path', { fill: 'none', stroke: o.rib, 'stroke-width': 8, 'stroke-linecap': 'round', opacity: 0 }, g);
    const U = { geo: null };
    U.update = (gx, gy, ang, len, R, open, op = 1) => {
      const n = 8, Rw = lerp(24, R, open), Hd = lerp(0.82 * R, 0.46 * R, open), yr = -len + Hd, sc_ = 16 * open;
      g.setAttribute('transform', `translate(${f1(gx)} ${f1(gy)}) rotate(${ang.toFixed(2)})`); g.setAttribute('opacity', op);
      set(shaft, { x2: 0, y2: f1(-len) });
      let d = `M ${P(-Rw, yr)} C ${P(-Rw, yr - Hd * 0.72)} ${P(-Rw * 0.55, -len)} ${P(0, -len)} C ${P(Rw * 0.55, -len)} ${P(Rw, yr - Hd * 0.72)} ${P(Rw, yr)}`;
      const pts = []; for (let i = 0; i <= n; i++) pts.push(Rw - i * 2 * Rw / n);
      for (let i = 1; i <= n; i++) d += ` Q ${P((pts[i - 1] + pts[i]) / 2, yr - sc_)} ${P(pts[i], yr)}`;
      set(dome, { d: d + ' Z' });
      const ud = 34 * open; let u = `M ${P(-Rw, yr)} Q ${P(0, yr + ud * 2)} ${P(Rw, yr)}`; for (let i = 1; i <= n; i++) u += ` Q ${P((pts[i - 1] + pts[i]) / 2, yr - sc_)} ${P(pts[i], yr)}`;
      set(under, { d: u + ' Z', opacity: open > 0.05 ? 1 : 0 });
      let sp = ''; for (let i = 1; i < n; i++) sp += `M ${P(0, yr + ud * 0.9)} L ${P(pts[i], yr)} `; set(spokes, { d: sp, opacity: 0.5 * open });
      let rb = ''; for (let i = 1; i < n; i++) { const x = pts[i]; rb += `M 0 ${f1(-len)} Q ${P(x * 0.8, yr - Hd * 0.82)} ${P(x, yr)} `; } set(ribs, { d: rb });
      let tp = ''; for (let i = 0; i <= n; i++) tp += `M ${P(pts[i], yr)} l 0 5 `; set(tips, { d: tp, opacity: open });
      set(hi, { d: `M ${P(-Rw * 0.74, yr - Hd * 0.3)} C ${P(-Rw * 0.66, yr - Hd * 0.86)} ${P(-Rw * 0.22, -len + 3)} ${P(-2, -len + 6)} C ${P(-Rw * 0.26, -len + Hd * 0.36)} ${P(-Rw * 0.5, yr - Hd * 0.5)} ${P(-Rw * 0.74, yr - Hd * 0.3)} Z`, opacity: 0.2 * open + 0.06 });
      set(tip, { y1: f1(-len), y2: f1(-len - 24) });
      set(strap, { d: `M ${P(-Rw - 4, yr - Hd * 0.45)} L ${P(Rw + 4, yr - Hd * 0.45 + 6)}`, opacity: clamp(1 - open * 4) * 0.9 });
      const ca = Math.cos(ang * Math.PI / 180), sa = Math.sin(ang * Math.PI / 180), Wt = (x, y) => [gx + x * ca - y * sa, gy + x * sa + y * ca];
      U.geo = { open, p1: Wt(-Rw, yr), p2: Wt(Rw, yr), apex: Wt(0, -len), Hd, Rw, Wt, yr, len, pts };
      return U.geo;
    };
    return U;
  }
  const UY = makeUmb({ grad: 'url(#gYellow)', under: '#9C6A10', rib: '#7A520C' });
  const UC = makeUmb({ grad: 'url(#gCoral)', under: '#A53A33', rib: '#8C2F2A' });
  const shelters = () => [UY.geo, UC.geo].filter(g => g && g.open > 0.4);
  const sheltered = (x, y) => { for (const u of shelters()) { const ym = (u.p1[1] + u.p2[1]) / 2, xr = x - SLANT * (y - ym), xa = Math.min(u.p1[0], u.p2[0]), xb = Math.max(u.p1[0], u.p2[0]); if (xr < xa || xr > xb) continue; const k = (xr - u.p1[0]) / (u.p2[0] - u.p1[0]), yRim = lerp(u.p1[1], u.p2[1], k), q = (xr - (xa + xb) / 2) / ((xb - xa) / 2); if (y > yRim - u.Hd * Math.sqrt(Math.max(0, 1 - q * q)) * 0.95) return true; } return false; };

  /* ---------------- walking ---------------- */
  const STEPS = [];
  function walker(name, x0, x1, t0, t1, n, lead) {
    const sep = 36, dir = Math.sign(x1 - x0), d = (t1 - t0) / n, E = u => 0.45 * u + 0.55 * ss(u);
    const hipAt = t => x0 + (x1 - x0) * E(pr(t, t0, t1 - t0)); const feet = { '-1': x0 - sep, '1': x0 + sep }, steps = [];
    for (let k = 0; k < n; k++) { const m = k % 2 === 0 ? lead : -lead, te = t0 + (k + 1) * d, target = k >= n - 2 ? x1 + m * sep : hipAt(te) + m * sep + dir * 26; steps.push({ m, ts: t0 + k * d, te, from: feet[m], to: target }); feet[m] = target; STEPS.push({ t: te, who: name }); }
    return t => {
      const out = { hx: hipAt(t), bob: 0, walking: t > t0 && t < t1 }, F = { '-1': { x: x0 - sep, lift: 0 }, '1': { x: x0 + sep, lift: 0 } };
      for (const s of steps) { if (t < s.ts) break; if (t < s.te) { const u = (t - s.ts) / d; F[s.m] = { x: lerp(s.from, s.to, ss(u)), lift: 34 * Math.sin(Math.PI * u) }; out.bob = -7 * Math.sin(Math.PI * u); out.phase = s.m * Math.sin(Math.PI * u); } else F[s.m] = { x: s.to, lift: 0 }; }
      out.hx += -lead * 12 * Math.sin(Math.PI * pr(t, t0 - 0.22, 0.22 + d * 0.7)); // weight shift onto the standing foot before the first step
      out.fl = F['-1']; out.fr = F['1']; out.dir = dir; return out;
    };
  }
  const wA = walker('A', 285, 178, 3.0, 3.75, 2, -1);
  const wB = walker('B', 470, 240, 3.15, 4.35, 3, -1);
  const wS1 = walker('S', 1550, 1292, 6.0, 7.05, 3, -1);
  const wS2 = walker('S', 1292, 1036, 8.15, 8.8, 2, -1);
  const blinkAt = (t, off) => { const c = (t + off) % 3.9; return c < 0.13 ? Math.sin(Math.PI * c / 0.13) : 0; };
  const breath = (t, ph) => 3 * Math.sin(2 * Math.PI * (t / 3.4 + ph));

  /* ---------------- poses ---------------- */
  function poseSide(w, t, o) { // generic sheltered friend (A or B)
    const s = w(t), sy = GROUND - 630 * o.scale;
    const swing = s.phase || 0;
    const p = { hx: s.hx, fl: s.fl, fr: s.fr, bob: s.bob, walkDir: s.walking ? s.dir : 0, sq: s.walking ? 0.88 : 1, lean: s.walking ? -2.5 : 0, breath: breath(t, o.ph),
      handL: [s.hx - 112 * o.scale + swing * 22, GROUND - 330 * o.scale + 20], handR: [s.hx + 112 * o.scale - swing * 22, GROUND - 330 * o.scale + 20], blink: blinkAt(t, o.ph * 3) };
    return { s, p, sy };
  }
  function depthAdj(p, hx0, s0) { const sc = s0 * (1 - 0.13 * p.depth), gy = GROUND - 88 * p.depth, m = ([x, y]) => [p.hx + (x - hx0) / s0 * sc, gy + (y - GROUND) / s0 * sc]; p.handL = m(p.handL); p.handR = m(p.handR); p.fl = { ...p.fl, x: p.hx + (p.fl.x - hx0) / s0 * sc }; p.fr = { ...p.fr, x: p.hx + (p.fr.x - hx0) / s0 * sc }; return p; }
  function poseA(t) {
    const { s, p } = poseSide(wA, t, { scale: 1.02, ph: 0.1 });
    // chatting with B while sheltered; then walk; then wave back; then step inside
    p.turn = kf([[0, 0.42], [2.9, 0.42], [3.1, -0.5], [4.0, -0.5], [4.2, 0.55], [4.6, 0.55], [4.75, -0.2]], t);
    p.gaze = kf([[0, [0.8, 0.1]], [2.9, [0.8, 0.1]], [3.1, [-0.7, 0]], [4.0, [-0.7, 0]], [4.2, [1, -0.1]], [4.6, [1, -0.1]], [4.75, [-0.5, 0]]], t);
    p.smile = kf([[0, 0.7], [3, 0.5], [4.15, 0.75]], t); p.mouthOpen = t < 2.9 ? 0.35 * Math.max(0, Math.sin(t * 11)) * (Math.sin(t * 2.3) > -0.2 ? 1 : 0) : 0;
    const wave = sm(t, 4.05, 0.2) * (1 - sm(t, 4.55, 0.2));
    p.handR = [lerp(p.handR[0], s.hx + 175, wave) + Math.sin(t * 22) * 16 * wave, lerp(p.handR[1], GROUND - 800, wave)];
    p.depth = sm(t, 4.45, 0.55); const hx0 = p.hx; p.hx = lerp(p.hx, 172, p.depth); p.opacity = 1 - pr(t, 4.72, 0.3);
    return depthAdj(p, hx0, 1.02);
  }
  function poseB(t) {
    const { s, p } = poseSide(wB, t, { scale: 0.93, ph: 0.55 });
    p.turn = kf([[0, -0.4], [3.05, -0.4], [3.25, -0.5], [4.38, -0.5], [4.55, 0.5], [5.0, 0.5], [5.15, -0.2]], t);
    p.gaze = kf([[0, [-0.8, -0.15]], [3.05, [-0.8, -0.15]], [3.25, [-0.7, 0]], [4.38, [-0.7, 0]], [4.55, [1, -0.15]], [5.0, [1, -0.15]], [5.15, [-0.5, 0]]], t);
    p.smile = kf([[0, 0.8], [3.1, 0.5], [4.5, 0.8]], t); p.mouthOpen = t < 2.9 ? 0.25 * Math.max(0, Math.sin(t * 9 + 1)) * (Math.sin(t * 2.3) < 0.2 ? 1 : 0) : 0;
    const wave = sm(t, 4.42, 0.2) * (1 - sm(t, 4.95, 0.2));
    p.handR = [lerp(p.handR[0], s.hx + 150, wave) + Math.sin(t * 20 + 1) * 14 * wave, lerp(p.handR[1], GROUND - 660, wave)];
    p.depth = sm(t, 4.98, 0.6); const hx0 = p.hx; p.hx = lerp(p.hx, 180, p.depth); p.opacity = 1 - pr(t, 5.3, 0.3);
    return depthAdj(p, hx0, 0.93);
  }
  // helper umbrella grip (left hand) and angle, right hand
  const H_X = 760;
  function poseH(t) {
    const br = breath(t, 0.3);
    const p = { hx: H_X + Math.sin(t * 1.3) * 2, fl: { x: H_X - 34, lift: 0 }, fr: { x: H_X + 34, lift: 0 }, breath: br, gripL: true, wet: 0.6 + 0.4 * pr(t, 0, 3) };
    p.shrug = kf([[0, 8], [3, 8], [3.6, 0], [5.6, -2], [9.6, -4], [10.35, -4], [10.8, 4], [12, 3]], t) + (t > 10.5 ? -6 * sm(t, 10.5, 0.4) : 0);
    p.lean = kf([[0, 1.5], [3.2, 1.5], [3.8, 0], [6, -1.2], [10.3, -1.2], [10.8, 0.5], [13, 0.8]], t);
    const trem = t < 5.0 ? [Math.sin(t * 23) * 1.6, Math.sin(t * 19) * 1.6] : [0, 0];
    p.handL = kf([[0, [540, 880]], [3.2, [544, 884]], [5.0, [548, 890]], [5.8, [612, 1105]], [10.9, [612, 1105]], [11.65, [612, 1105]], [12.45, [662, 1325]]], t).map((v, i) => v + trem[i] + (t > 4 ? br * 0.6 : 0));
    p.umbAng = kf([[0, -16], [5.0, -16], [5.8, -9], [11.65, -9], [12.45, -5]], t); p.foreL = kf([[0, 1], [5.0, 1], [5.8, 0.6], [11.65, 0.6], [12.45, 1]], t);
    p.umbOpen = 1 - sm(t, 11.0, 0.62);
    const hang = [H_X + 120, 1362 + br];
    let hr = hang;
    // look at / shake water off the wet sleeve
    const lift = sm(t, 4.62, 0.3) * (1 - sm(t, 5.5, 0.35)), shake = pr(t, 4.92, 0.05) * (1 - pr(t, 5.42, 0.05));
    hr = [lerp(hang[0], H_X + 150, lift) + Math.sin(t * 64) * 11 * shake, lerp(hang[1], 1196, lift) + Math.cos(t * 64) * 5 * shake];
    p.shakeU = pr(t, 4.92, 0.5);
    p.hrHang = hang; p.hr = hr; // right hand to umbrella shaft is set in frame() (needs the umbrella geometry)
    // head & face
    p.turn = kf([[0, -0.22], [2.9, -0.22], [3.2, -0.38], [4.3, -0.38], [4.62, 0.3], [5.55, 0.3], [5.9, -0.05], [9.3, -0.05], [9.6, 0], [10.1, 0.08], [10.4, 0.36], [10.95, 0.36], [11.15, 0.12], [11.6, 0.12], [11.8, 0.36], [13.6, 0.36], [14.1, 0.18]], t);
    p.gaze = kf([[0, [-0.7, 0.05]], [2.9, [-0.7, 0.05]], [3.2, [-1, 0]], [4.3, [-1, 0]], [4.62, [0.7, 0.9]], [5.55, [0.7, 0.9]], [5.9, [-0.3, 0.6]], [9.3, [-0.3, 0.6]], [9.55, [0, -0.2]], [9.85, [0.35, -1]], [10.15, [0.35, -1]], [10.4, [1, -0.15]], [10.95, [1, -0.15]], [11.15, [-0.5, 0.5]], [11.6, [-0.5, 0.5]], [11.8, [1, -0.1]], [13.6, [1, -0.1]], [14.1, [0.3, 0]]], t);
    p.tilt = kf([[0, 0], [4.62, 0], [4.9, 6], [5.5, 6], [5.9, 2], [9.4, 2], [9.8, -7], [10.2, -7], [10.45, 2], [12, 3]], t);
    p.worry = kf([[0, 0.5], [3, 0.4], [4.4, 0.2], [4.7, 0.65], [9.3, 0.7], [9.6, 0.3], [10.5, 0], [15, 0]], t);
    p.raise = kf([[0, 0.25], [9.35, 0], [9.6, 0.55], [10.2, 0.4], [10.6, 0.1]], t);
    p.smile = kf([[0, 0.18], [3, 0.15], [4.25, 0.4], [4.6, 0.4], [4.8, -0.12], [9.3, -0.12], [9.6, 0], [10.4, 0.1], [10.9, 0.78], [11.1, 0.6], [11.6, 0.6], [11.85, 0.8], [15, 0.72]], t);
    p.squintR = t < 3.4 ? 0.45 : 0.2 * (1 - pr(t, 9.4, 0.4));
    p.blink = blinkAt(t, 1.7) + (t > 9.38 && t < 9.5 ? Math.sin(Math.PI * (t - 9.38) / 0.12) : 0);
    p.dropU = pr(t, 0.25, 2.3) < 1 && t >= 0.25 ? pr(t, 0.25, 2.3) : -1;
    return p;
  }
  function poseS(t) {
    const w = t < 8 ? wS1(t) : wS2(t), br = breath(t, 0.75);
    const p = { hx: w.hx, fl: w.fl, fr: w.fr, bob: w.bob, walkDir: w.walking ? w.dir : 0, sq: w.walking ? 0.88 : 1, lean: w.walking ? -2.5 : 0, breath: br, gripL: true };
    const own = [w.hx - 108, 1142 + (w.bob || 0) + br * 0.6], over = [960, 1120 + br * 0.5], raise = sm(t, 8.3, 0.72);
    p.handL = [lerp(own[0], over[0], raise), lerp(own[1], over[1], raise)];
    p.umbAng = lerp(-2, -9, raise); p.foreL = lerp(0.5, 0.35, raise);
    p.handR = [w.hx + 116 + (w.phase || 0) * -20, 1372 + br];
    p.turn = kf([[0, -0.45], [7.05, -0.45], [7.2, -0.5], [8.8, -0.42], [9.2, -0.42], [15, -0.42]], t);
    p.gaze = kf([[0, [-0.6, 0]], [7.0, [-0.6, 0]], [7.15, [-1, 0.75]], [7.5, [-1, 0.75]], [7.68, [-1, -0.2]], [8.0, [-1, -0.2]], [8.15, [-0.8, 0]], [15, [-1, -0.05]]], t);
    p.tilt = kf([[0, 0], [7.9, 0], [8.0, 6], [8.12, -1], [8.3, 0], [12, -3], [15, -4]], t);
    p.worry = kf([[0, 0], [7.05, 0], [7.25, 0.5], [7.9, 0.5], [8.1, 0.15], [10.2, 0.1], [10.6, 0]], t);
    p.raise = kf([[0, 0.1], [7.9, 0.1], [8.0, 0.45], [8.25, 0.2]], t);
    p.smile = kf([[0, 0.1], [7.05, 0.05], [7.9, 0.0], [8.1, 0.32], [10.3, 0.35], [10.8, 0.78], [15, 0.72]], t);
    p.blink = blinkAt(t, 0.4);
    return p;
  }

  /* ---------------- fx pools ---------------- */
  const RAIN_F = 520, RAIN_B = 480;
  const rainDrop = (i, t, k, x0, x1) => { const land = GROUND - 60 + hash(i, k + 4) * 320, top = -300, v = 1900 + 800 * hash(i, k + 2), Pd = (land - top) / v, ph = hash(i, k + 3) * Pd; const y = top + ((t + ph) % Pd) * v, x = x0 + hash(i, k + 1) * (x1 - x0) + SLANT * (y - top); return [x, y, 34 + 26 * hash(i, k + 5)]; };
  const splashes = []; for (let i = 0; i < 70; i++) splashes.push(el('ellipse', { fill: 'none', stroke: '#AFC6F2', 'stroke-width': 2 }, splashG));
  const sparks = []; for (let i = 0; i < 30; i++) sparks.push(el('path', { fill: 'none', stroke: '#F4F8FF', 'stroke-width': 2.4, 'stroke-linecap': 'round' }, fxG));
  const drips = []; for (let i = 0; i < 16; i++) drips.push(el('ellipse', { rx: 3.2, ry: 6, fill: '#D5E6FF' }, fxG));
  const flyDrops = []; for (let i = 0; i < 12; i++) flyDrops.push(el('ellipse', { rx: 4, ry: 6, fill: '#D5E6FF' }, fxG));
  const warmGlow = el('ellipse', { fill: 'url(#gWarm)' }, warmG);
  const coralGlow = el('ellipse', { fill: '#FF9C7A', filter: 'url(#b30)' }, warmG);

  /* ---------------- text + overlays (screen space) ---------------- */
  const vig = el('rect', { x: 0, y: 0, width: 1080, height: 1920, fill: 'url(#gVig)', 'pointer-events': 'none' }, svg);
  const grade = el('rect', { x: 0, y: 0, width: 1080, height: 1920, fill: '#FF9A55', opacity: 0, style: 'mix-blend-mode:soft-light' }, svg);
  const mkText = (lines, ys, size, fills) => { const g = el('g', { filter: 'url(#tsh)' }, svg); lines.forEach((s, i) => { const tx = el('text', { x: 540, y: ys[i], 'text-anchor': 'middle', 'font-family': 'Nunito', 'font-weight': 900, 'font-size': size, fill: fills[i], 'letter-spacing': 1, 'paint-order': 'stroke', stroke: '#0A1430', 'stroke-width': 10, 'stroke-linejoin': 'round' }, g); tx.textContent = s; }); return g; };
  const T1 = mkText(['ALWAYS THERE', 'FOR EVERYONE?'], [282, 384], 92, ['#FFFFFF', '#FFD45C']);
  const T2 = mkText(['YOU DESERVE', 'KINDNESS TOO.'], [282, 384], 96, ['#FFFFFF', '#FF9A84']);
  const fit = () => [T1, T2].forEach(g => [...g.children].forEach(tx => { const w = tx.getComputedTextLength(); if (w > 900) tx.setAttribute('font-size', (parseFloat(tx.getAttribute('font-size')) * 900 / w).toFixed(1)); }));

  /* ---------------- camera (five shots, hard cuts) ---------------- */
  const SHOTS = [
    [0, 3, u => ({ Z: lerp(1.30, 1.345, u), cx: lerp(500, 508, u), cy: 905 })],
    [3, 6, u => ({ Z: lerp(1.0, 1.035, u), cx: lerp(506, 494, u), cy: 1150 })],
    [6, 9, u => ({ Z: lerp(1.0, 1.05, u), cx: lerp(1045, 950, ss(pr(u, 0.4, 0.6))), cy: 1110 })],
    [9, 12, u => ({ Z: lerp(1.42, 1.475, u), cx: lerp(880, 872, u), cy: 1000 })],
    [12, 15.01, u => ({ Z: lerp(1.31, 1.28, u), cx: 878, cy: lerp(878, 884, u) })]];
  const cam = t => { for (const [a, b, f] of SHOTS) if (t < b) return f((t - a) / (b - a)); };

  /* ---------------- frame ---------------- */
  function frame(t, check = false) {
    const c = cam(t);
    world.setAttribute('transform', `translate(540 960) scale(${c.Z.toFixed(4)}) translate(${f1(-c.cx)} ${f1(-c.cy)})`);
    farG.setAttribute('transform', `translate(${f1((c.cx - 700) * 0.35)} ${f1((c.cy - 1000) * 0.3)})`);
    // characters
    const pa = poseA(t), pb = poseB(t), ph = poseH(t), ps = poseS(t);
    [pa, pb, ph, ps].forEach(p => { p.check = check; p.t = t.toFixed(2); });
    [[A, pa], [B, pb]].forEach(([C, p]) => { const want = (p.depth || 0) > 0.35 ? insideG : charG; if (C.g.parentNode !== want) want.insertBefore(C.g, want === charG ? Hc.g : null); C.g.style.display = (p.opacity ?? 1) <= 0.001 ? 'none' : ''; });
    // helper: first pass with provisional right hand to obtain the umbrella grip, then right hand may reach the shaft
    ph.handR = ph.hr; let h = Hc.update(ph);
    let gy = UY.update(h.arms[-1].wrist[0], h.arms[-1].wrist[1], ph.umbAng, 330, 270, ph.umbOpen);
    const sres = S.update(ps); const gc = UC.update(sres.arms[-1].wrist[0], sres.arms[-1].wrist[1], ps.umbAng, 610, 350, 1, t >= 6 ? 1 : 0);
    if (t < 6) UC.geo.open = 0; // stranger is not on this pavement section yet
    S.g.style.display = t < 6 ? 'none' : ''; fistG.children;
    A.update(pa); B.update(pb);
    // rain (front layer is blocked by open canopies)
    let df = '', db = '';
    for (let i = 0; i < RAIN_F; i++) { const [x, y, Ld] = rainDrop(i, t, 0, -500, 1900); if (sheltered(x, y)) continue; df += `M ${P(x - SLANT * Ld, y - Ld)} L ${P(x, y)} `; }
    for (let i = 0; i < RAIN_B; i++) { const [x, y, Ld] = rainDrop(i, t, 50, -500, 1900); db += `M ${P(x - SLANT * Ld * 0.6, y - Ld * 0.6)} L ${P(x, y)} `; }
    rainFront.setAttribute('d', df); rainBack.setAttribute('d', db);
    // ground splashes (none where an open canopy keeps the pavement dry)
    splashes.forEach((e, i) => { const Pd = 0.42 + 0.2 * hash(i, 9), cyc = Math.floor((t + hash(i, 8) * Pd) / Pd), u = ((t + hash(i, 8) * Pd) % Pd) / Pd, x = -400 + hash(i, cyc + 0.3) * 2100, y = GROUND - 70 + hash(i, cyc + 0.7) * 300; if (sheltered(x, y) || u > 0.7) { e.setAttribute('opacity', 0); return; } const r = 4 + 26 * u / 0.7; set(e, { cx: f1(x), cy: f1(y), rx: f1(r), ry: f1(r * 0.26), opacity: ((1 - u / 0.7) * 0.55).toFixed(3) }); });
    // rain hitting things: canopy tops + the helper's exposed head/shoulder
    let si = 0; const crown = (x, y, a, s = 1) => { if (si >= sparks.length) return; set(sparks[si++], { d: `M ${P(x - 9 * s, y - 2)} l ${f1(-6 * s)} ${f1(-8 * s)} M ${P(x, y - 4)} l 0 ${f1(-11 * s)} M ${P(x + 9 * s, y - 2)} l ${f1(6 * s)} ${f1(-8 * s)}`, opacity: a.toFixed(3) }); };
    [UY.geo, UC.geo].forEach((u, ui) => { if (!u || u.open < 0.5) return; for (let k = 0; k < 7; k++) { const Pd = 0.16, cyc = Math.floor((t + k * 0.023) / Pd), ph_ = ((t + k * 0.023) % Pd) / Pd, q = -0.85 + 1.7 * hash(k + ui * 10, cyc), wp = u.Wt(q * u.Rw * 0.98, u.yr - u.Hd * Math.sqrt(1 - q * q) * 0.98); if (sheltered(wp[0] - 2, wp[1] - 30) && ui === 0) continue; crown(wp[0], wp[1], (1 - ph_) * 0.8); } });
    const hw_ = h.headW; const exposed = [[hw_[0] + 52, hw_[1] - 84], [hw_[0] + 78, hw_[1] - 56], [H_X + 98, h.sy + 6], [H_X + 120, h.sy + 40], [H_X + 70, h.sy - 6]];
    for (let k = 0; k < 6; k++) { const Pd = 0.2, cyc = Math.floor((t + k * 0.037) / Pd), ph_ = ((t + k * 0.037) % Pd) / Pd, pt = exposed[Math.floor(hash(k, cyc) * exposed.length)]; if (sheltered(pt[0], pt[1] - 4)) continue; crown(pt[0], pt[1], (1 - ph_) * 0.95, 0.9); }
    for (; si < sparks.length; si++) sparks[si].setAttribute('opacity', 0);
    // drips falling from canopy rims
    let di = 0; [UY.geo, UC.geo].forEach((u, ui) => { if (!u || u.open < 0.6) return; for (let k = 0; k < 8; k++) { const Pd = 0.7 + 0.5 * hash(k, ui + 3), ph_ = ((t + hash(k, ui) * Pd) % Pd) / Pd, xi = u.pts[k + (k > 3 ? 1 : 0)] ?? 0, wp = u.Wt(xi, u.yr + 4); const yy = wp[1] + 900 * ph_ * ph_ * Pd * Pd; set(drips[di++], { cx: f1(wp[0] + SLANT * (yy - wp[1])), cy: f1(yy), opacity: (yy < GROUND ? 0.85 : 0) * (1 - ph_ * 0.3) }); } });
    for (; di < drips.length; di++) drips[di].setAttribute('opacity', 0);
    // water flicked off the sleeve
    flyDrops.forEach((e, k) => { const u = ph.shakeU, td = u * 0.5 - hash(k, 2) * 0.25; if (u <= 0 || u >= 1 || td < 0) { e.setAttribute('opacity', 0); return; } const w0 = h.arms[1].elbow, vx = 260 + 300 * hash(k, 3), vy = -260 - 200 * hash(k, 4); set(e, { cx: f1(w0[0] + 20 + vx * td), cy: f1(w0[1] + vy * td + 1400 * td * td), opacity: (0.9 * (1 - td / 0.3)).toFixed(3) }); });
    // warm light (end): under the shared umbrella, no change to the weather
    const warm = sm(t, 11.7, 1.6);
    set(warmGlow, { cx: 880, cy: 960, rx: 420, ry: 330, opacity: (0.38 * warm).toFixed(3) });
    if (gc) { const m = gc.Wt(0, gc.yr + 40); set(coralGlow, { cx: f1(m[0]), cy: f1(m[1] + 40), rx: f1(gc.Rw * 0.8), ry: 70, opacity: t >= 6 ? (0.08 + 0.12 * warm).toFixed(3) : 0 }); }
    grade.setAttribute('opacity', (0.12 * warm).toFixed(3));
    // captions: opening question from frame 0; final line held for the last three seconds
    T1.setAttribute('opacity', (1 - pr(t, 2.72, 0.26)).toFixed(3)); T2.setAttribute('opacity', pr(t, 11.82, 0.18).toFixed(3));
    return { gy, gc, h };
  }

  /* ---------------- cues for the soundtrack ---------------- */
  const EVENTS = STEPS.map(s => ({ t: +s.t.toFixed(3), kind: 'step', who: s.who }));
  EVENTS.push({ t: 2.95, kind: 'arm' }, { t: 4.55, kind: 'door' }, { t: 5.55, kind: 'door', soft: 1 }, { t: 4.92, kind: 'shake' }, { t: 8.3, kind: 'fabric' }, { t: 8.95, kind: 'shelter' },
    { t: 9.6, kind: 'lookup' }, { t: 10.85, kind: 'smile' }, { t: 11.0, kind: 'close' }, { t: 11.6, kind: 'snap' }, { t: 12.0, kind: 'final' });
  window.EVENTS = EVENTS; window.SHOTS = SHOTS.map(s => [s[0], s[1]]);
  window.renderAt = t => frame(Math.min(Math.max(t, 0), DUR - 1e-6));
  window.__check = () => { maxMiss = 0; for (let f = 0; f < 450; f++) frame(f / 30, true); return { maxMiss, missAt }; };
  window.ready = (async () => { try { await document.fonts.load('900 92px Nunito'); } catch (e) {} await document.fonts.ready; fit(); window.renderAt(0); })();
})();
