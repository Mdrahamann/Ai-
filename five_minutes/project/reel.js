/* "JUST FIVE MORE MINUTES." — 15 s, layered-SVG renderer (no Blender available). Pure function of time: window.renderAt(t).
   Three hero objects: hourglass (glass + sand volume model), phone (floating, scrolling feed), sand (particle stream with conserved volume). */
(function () {
  const NS = 'http://www.w3.org/2000/svg', DUR = 15;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, x) => a + (b - a) * x, pr = (t, a, d) => clamp((t - a) / d);
  const ss = x => x * x * (3 - 2 * x), eo = x => 1 - Math.pow(1 - x, 3), rad = d => d * Math.PI / 180;
  const frac = x => x - Math.floor(x), hash = (i, s) => frac(Math.sin(i * 12.9898 + s * 78.233) * 43758.5453);
  function el(tag, attrs, parent) { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); (parent || svg).appendChild(e); return e; }
  const svg = document.getElementById('art');
  const HX = 360, NY = 1010, FLOOR = 1460, PX0 = 800, PY0 = 1010, SYc = 1010;
  const T_LOCK = 8.38, T_FALL0 = 8.6, V0 = 0.82, V_LOW0 = 0.08, FALL_TOTAL = 0.055, KG = 4500;
  /* ---------- hourglass profile + volume tables ---------- */
  const hw = u => { const s = clamp(u / 400, 0, 1); return 9 + 176 * Math.pow(Math.sin(Math.PI * Math.pow(s, 0.78)), 0.7); };
  const UT = [], VT = []; { let a = 0; for (let u = 0; u <= 400; u += 1) { UT.push(u); a += hw(u) ** 2; VT.push(a); } const cap = VT[VT.length - 1]; for (let i = 0; i < VT.length; i++) VT[i] /= cap; }
  const uFromV = v => { v = clamp(v, 0, 1); let i = 1; while (i < VT.length - 1 && VT[i] < v) i++; return lerp(UT[i - 1], UT[i], (v - VT[i - 1]) / Math.max(1e-9, VT[i] - VT[i - 1])); };   // height above neck holding volume v (upper bulb)
  /* ---------- sand model: sideways suction (bursts per scroll) then gravity fall ---------- */
  const FLICKS = [[-0.75, .04], [-0.15, .04], [0.45, .04], [1.05, .04], [1.65, .04], [2.2, .052], [2.66, .052], [3.1, .052], [3.52, .052], [3.92, .052], [4.3, .052], [4.66, .052], [5.5, .045], [6.35, .045], [7.2, .045]];
  const FLICK_DUR = 0.52, H = u => 1 - Math.pow(1 - clamp(u), 2.2);
  const suckCum = t => { t = Math.min(t, T_LOCK); let s = 0; for (const [ti, a] of FLICKS) s += a * H((t - ti) / FLICK_DUR); return s; };
  const fallCum = t => FALL_TOTAL * Math.pow(clamp((t - T_FALL0) / 6.4), 0.95) * ss(pr(t, T_FALL0, 0.5) * 0 + 1) * 1;
  const rateSuck = t => { if (t >= T_LOCK) return 0; let r = 0; for (const [ti, a] of FLICKS) { const u = (t - ti) / FLICK_DUR; if (u > 0 && u < 1) r += a * 2.2 * Math.pow(1 - u, 1.2) / FLICK_DUR; } return r; };
  const rateFall = t => t < T_FALL0 ? 0 : (FALL_TOTAL / 6.4) * 0.95 * Math.pow(Math.max(clamp((t - T_FALL0) / 6.4), 1e-4), -0.05) * ss(pr(t, T_FALL0, 0.6));
  const Vup = t => V0 - suckCum(t) - fallCum(t), Vlow = t => V_LOW0 + fallCum(t);
  /* ---------- scroll model ---------- */
  const SCROLL_D = 200, flickT = FLICKS.map(f => f[0]).filter(x => x < T_LOCK);
  const scrollY = t => { let s = 0; for (const ti of flickT) s += SCROLL_D * (1 - Math.pow(1 - clamp((t - ti) / 0.3), 3)); return s; };
  /* ---------- defs ---------- */
  const defs = el('defs', {});
  const lg = (id, x1, y1, x2, y2, stops, units) => { const g = el('linearGradient', { id, x1, y1, x2, y2, gradientUnits: units || 'objectBoundingBox' }, defs); stops.forEach(([o, c, a]) => el('stop', { offset: o, 'stop-color': c, 'stop-opacity': a === undefined ? 1 : a }, g)); };
  const rgr = (id, stops, extra) => { const g = el('radialGradient', Object.assign({ id }, extra || {}), defs); stops.forEach(([o, c, a]) => el('stop', { offset: o, 'stop-color': c, 'stop-opacity': a }, g)); };
  lg('bg', 0, 0, 0, 1, [[0, '#071533'], [0.55, '#0B1F44'], [1, '#050E22']]);
  rgr('bgGlow', [[0, '#1B3F7A', 0.55], [1, '#1B3F7A', 0]]);
  lg('floorG', 0, 0, 0, 1, [[0, '#0E2146'], [0.25, '#091A38'], [1, '#040B1B']]);
  lg('sandG', HX - 200, 0, HX + 200, 0, [[0, '#FFE39A'], [0.35, '#F6C45C'], [0.75, '#D98F2B'], [1, '#9C5F18']], 'userSpaceOnUse');
  lg('sandShade', 0, 0, 0, 1, [[0, '#FFF1C4', 0.35], [0.4, '#FFF1C4', 0], [1, '#5A2E05', 0.35]]);
  lg('glassTint', 0, 0, 1, 0, [[0, '#BFD8FF', 0.20], [0.3, '#7FA8E8', 0.07], [0.75, '#5F8FD8', 0.07], [1, '#BFD8FF', 0.20]]);
  lg('plateG', 0, 0, 0, 1, [[0, '#6C717D'], [0.45, '#3A3F49'], [1, '#14171D']]);
  lg('pillarG', 0, 0, 1, 0, [[0, '#7C818C'], [0.5, '#30343C'], [1, '#14171D']]);
  lg('phoneBody', 0, 0, 1, 1, [[0, '#4A505B'], [0.45, '#262A31'], [1, '#0F1115']]);
  lg('screenG', 0, 0, 0, 1, [[0, '#0A2F63'], [1, '#0B2147']]);
  lg('cardG', 0, 0, 0, 1, [[0, '#1B4A8A'], [1, '#12315F']]);
  lg('tileG', 0, 0, 0, 1, [[0, '#FFE9A8'], [1, '#F0A93C']]);
  lg('skin', 0, 0, 0, 1, [[0, '#F0C29C'], [1, '#C98E66']]);
  lg('sleeve', 0, 0, 0, 1, [[0, '#4A5568'], [1, '#222834']]);
  lg('reflMask', 0, FLOOR, 0, FLOOR + 420, [[0, '#fff', 0.42], [1, '#fff', 0]], 'userSpaceOnUse');
  rgr('warm', [[0, '#FFC878', 0.9], [0.45, '#F59A3E', 0.38], [1, '#E27B22', 0]]);
  rgr('blueCast', [[0, '#4FA2FF', 0.55], [1, '#4FA2FF', 0]]);
  rgr('vig', [[0.5, '#000', 0], [1, '#000', 0.55]]);
  const blur = (id, sd) => { const f = el('filter', { id, x: '-50%', y: '-50%', width: '200%', height: '200%' }, defs); el('feGaussianBlur', { stdDeviation: sd }, f); };
  blur('b2', 2); blur('b5', 5); blur('b10', 10); blur('b18', 18); blur('b30', 30);
  const mask = el('mask', { id: 'reflM', maskUnits: 'userSpaceOnUse', x: -900, y: FLOOR, width: 3400, height: 520 }, defs); el('rect', { x: -900, y: FLOOR, width: 3400, height: 520, fill: 'url(#reflMask)' }, mask);
  /* ---------- background (parallax) ---------- */
  el('rect', { x: 0, y: 0, width: 1080, height: 1920, fill: 'url(#bg)' });
  const bgG = el('g', {}); el('circle', { cx: 540, cy: 900, r: 720, fill: 'url(#bgGlow)' }, bgG);
  for (let i = 0; i < 14; i++) el('circle', { cx: 60 + hash(i, 1) * 1000, cy: 160 + hash(i, 2) * 1100, r: 14 + hash(i, 3) * 38, fill: i % 3 ? '#2C5FB0' : '#3F7FD6', opacity: 0.05 + hash(i, 4) * 0.07, filter: 'url(#b10)' }, bgG);
  const world = el('g', {}); const floor = el('rect', { x: -1200, y: FLOOR, width: 4000, height: 1200, fill: 'url(#floorG)' }, world);
  el('rect', { x: -1200, y: FLOOR - 1, width: 4000, height: 2, fill: '#2B5CA8', opacity: 0.35 }, world);
  /* ---------- hourglass group ---------- */
  const HG = el('g', { id: 'HG' }, world);
  const poly = (fn, ex) => { let d = ''; for (let u = 400; u >= 0; u -= 8) d += (d ? 'L' : 'M') + (HX - hw(u) - ex).toFixed(1) + ' ' + (NY - u) + ' '; for (let u = 8; u <= 400; u += 8) d += 'L' + (HX - hw(u) - ex).toFixed(1) + ' ' + (NY + u) + ' ';
    for (let u = 400; u >= 0; u -= 8) d += 'L' + (HX + hw(u) + ex).toFixed(1) + ' ' + (NY + u) + ' '; for (let u = 8; u <= 400; u += 8) d += 'L' + (HX + hw(u) + ex).toFixed(1) + ' ' + (NY - u) + ' '; return d + 'Z'; };
  const sideP = (sgn, dx, u0, u1, side) => { let d = ''; for (let u = u0; u <= u1; u += 10) d += (d ? 'L' : 'M') + (HX + sgn * (hw(u) * dx)).toFixed(1) + ' ' + (NY + side * u).toFixed(1) + ' '; return d; };
  const upperPoly = (() => { let d = ''; for (let u = 400; u >= 0; u -= 4) d += (d ? 'L' : 'M') + (HX - hw(u)).toFixed(1) + ' ' + (NY - u) + ' '; for (let u = 0; u <= 400; u += 4) d += 'L' + (HX + hw(u)).toFixed(1) + ' ' + (NY - u) + ' '; return d + 'Z'; })();
  const lowerPoly = (() => { let d = ''; for (let u = 0; u <= 400; u += 4) d += (d ? 'L' : 'M') + (HX - hw(u)).toFixed(1) + ' ' + (NY + u) + ' '; for (let u = 400; u >= 0; u -= 4) d += 'L' + (HX + hw(u)).toFixed(1) + ' ' + (NY + u) + ' '; return d + 'Z'; })();
  [['upClip', upperPoly], ['lowClip', lowerPoly]].forEach(([id, d]) => el('path', { d }, el('clipPath', { id }, defs)));
  el('path', { d: poly(0, 11), fill: 'url(#glassTint)', stroke: 'none' }, HG);
  el('rect', { x: HX - 208, y: 612, width: 12, height: 796, rx: 6, fill: 'url(#pillarG)' }, HG); el('rect', { x: HX + 196, y: 612, width: 12, height: 796, rx: 6, fill: 'url(#pillarG)' }, HG);
  const sandUp = el('g', { 'clip-path': 'url(#upClip)' }, HG), sandLow = el('g', { 'clip-path': 'url(#lowClip)' }, HG);
  const mkSand = g => ({ base: el('path', { fill: 'url(#sandG)' }, g), shade: el('path', { fill: 'url(#sandShade)' }, g), lip: el('path', { fill: 'none', stroke: '#FFF0C0', 'stroke-width': 3, opacity: 0.75, 'stroke-linecap': 'round' }, g), glow: el('path', { fill: '#FFC24D', opacity: 0, filter: 'url(#b18)' }, g) });
  const SU = mkSand(sandUp), SL = mkSand(sandLow);
  const warmRim = el('path', { d: poly(0, 11), fill: 'none', stroke: '#FFC878', 'stroke-width': 7, opacity: 0, filter: 'url(#b5)' }, HG), blueRim = el('path', { d: sideP(1, 1, 8, 400, -1) + sideP(1, 1, 400, 8, 1).replace(/M/, 'L'), fill: 'none', stroke: '#6AB4FF', 'stroke-width': 9, opacity: 0, filter: 'url(#b5)', 'stroke-linecap': 'round' }, HG);
  el('path', { d: poly(0, 11), fill: 'none', stroke: '#CFE2FF', 'stroke-width': 3.2, opacity: 0.7, 'stroke-linejoin': 'round' }, HG);
  el('path', { d: poly(0, 0), fill: 'none', stroke: '#fff', 'stroke-width': 1.6, opacity: 0.26 }, HG);
  el('path', { d: sideP(-1, 0.72, 40, 380, -1), fill: 'none', stroke: '#fff', 'stroke-width': 11, 'stroke-linecap': 'round', opacity: 0.32, filter: 'url(#b2)' }, HG); el('path', { d: sideP(-1, 0.72, 40, 380, 1), fill: 'none', stroke: '#fff', 'stroke-width': 11, 'stroke-linecap': 'round', opacity: 0.26, filter: 'url(#b2)' }, HG);
  el('path', { d: sideP(1, 0.78, 70, 330, -1), fill: 'none', stroke: '#9CC8FF', 'stroke-width': 5, 'stroke-linecap': 'round', opacity: 0.2 }, HG); el('path', { d: sideP(1, 0.78, 70, 330, 1), fill: 'none', stroke: '#9CC8FF', 'stroke-width': 5, 'stroke-linecap': 'round', opacity: 0.16 }, HG);
  const plate = y => { el('rect', { x: HX - 222, y, width: 444, height: 52, rx: 14, fill: 'url(#plateG)', stroke: '#8D93A0', 'stroke-width': 1.6, 'stroke-opacity': 0.5 }, HG); el('rect', { x: HX - 214, y: y + 5, width: 428, height: 5, rx: 2.5, fill: '#fff', opacity: 0.22 }, HG); };
  plate(560); plate(1408);
  /* ---------- phone group ---------- */
  const PH = el('g', { id: 'PH' }, world), phoneT = el('g', {}, PH);
  el('rect', { x: -168, y: -348, width: 336, height: 696, rx: 64, fill: '#05070A', opacity: 0.6, transform: 'translate(7 9)' }, phoneT);                 // thickness
  el('rect', { x: -165, y: -345, width: 330, height: 690, rx: 62, fill: 'url(#phoneBody)', stroke: '#9AA3B2', 'stroke-width': 2, 'stroke-opacity': 0.55 }, phoneT);
  el('rect', { x: -156, y: -336, width: 312, height: 672, rx: 54, fill: '#07090C' }, phoneT);
  const sbtn = el('rect', { x: 164, y: -160, width: 9, height: 76, rx: 4, fill: '#8F98A8', stroke: '#C5CCD8', 'stroke-width': 1.2, 'stroke-opacity': 0.5 }, phoneT);
  const scr = el('g', { 'clip-path': 'url(#scrClip)' }, phoneT); el('rect', { x: -146, y: -326, width: 292, height: 652, rx: 46 }, el('clipPath', { id: 'scrClip' }, defs));
  const scrBase = el('rect', { x: -146, y: -326, width: 292, height: 652, fill: 'url(#screenG)' }, scr);
  const feed = el('g', {}, scr), cards = []; for (let k = 0; k < 4; k++) { const g = el('g', {}, feed); const c = { g, box: el('rect', { x: -128, y: 0, width: 256, height: 214, rx: 22, fill: 'url(#cardG)', stroke: '#6FB0FF', 'stroke-opacity': 0.28, 'stroke-width': 1.5 }, g), tiles: [], bars: [] };
    for (let j = 0; j < 8; j++) { const tx = -104 + (j % 4) * 54, ty = 18 + Math.floor(j / 4) * 54; c.tiles.push([el('rect', { x: tx, y: ty, width: 42, height: 42, rx: 10, fill: '#2A5C9E' }, g), el('rect', { x: tx - 4, y: ty - 4, width: 50, height: 50, rx: 14, fill: '#FFC24D', opacity: 0, filter: 'url(#b5)' }, g)]); }
    c.bars = [el('rect', { x: -104, y: 134, width: 150, height: 12, rx: 6, fill: '#8FB8F0', opacity: 0.5 }, g), el('rect', { x: -104, y: 158, width: 100, height: 12, rx: 6, fill: '#8FB8F0', opacity: 0.3 }, g), el('rect', { x: -104, y: 182, width: 60, height: 12, rx: 6, fill: '#8FB8F0', opacity: 0.22 }, g)]; cards.push(c); }
  const entryGlow = el('rect', { x: -146, y: -190, width: 70, height: 200, fill: '#FFC24D', opacity: 0, filter: 'url(#b18)' }, scr);
  const scrOff = el('rect', { x: -146, y: -326, width: 292, height: 652, fill: '#04060A', opacity: 0 }, scr);
  el('path', { d: 'M -146 -326 L 40 -326 L -60 326 L -146 326 Z', fill: '#fff', opacity: 0.045 }, scr);                                                  // restrained reflection
  el('rect', { x: -48, y: -312, width: 96, height: 26, rx: 13, fill: '#020305' }, phoneT);
  const phoneGlow = el('circle', { cx: 0, cy: 0, r: 560, fill: 'url(#blueCast)', opacity: 0, filter: 'url(#b30)' }, PH); PH.insertBefore(phoneGlow, phoneT);
  /* ---------- sand stream (particles) ---------- */
  const streamG = el('g', {}, world), glowG = el('g', { filter: 'url(#b5)', opacity: 0.9 }, world), POOL = 560, grains = [], glows = [];
  for (let i = 0; i < POOL; i++) { grains.push(el('circle', { r: 3, fill: '#FFD97A', opacity: 0 }, streamG)); glows.push(el('circle', { r: 6, fill: '#FFB43A', opacity: 0 }, glowG)); }
  const fallG = el('g', {}, world), fallCore = el('line', { stroke: '#FFD27A', 'stroke-width': 3.2, 'stroke-linecap': 'round', opacity: 0 }, fallG), fgrains = []; for (let i = 0; i < 90; i++) fgrains.push(el('circle', { r: 2.4, fill: '#FFD97A', opacity: 0 }, fallG));
  /* births (deterministic): integrate rate -> grain birth times */
  const births = [], fbirths = []; { let acc = 0, accf = 0; for (let k = -960; k < DUR * 960; k++) { const t = k / 960; acc += rateSuck(t) * KG / 960; accf += rateFall(t) * KG / 960; while (acc >= 1) { births.push(t); acc -= 1; } while (accf >= 1) { fbirths.push(t); accf -= 1; } } }
  const TF = 0.62;
  /* ---------- hand ---------- */
  const handShadow = el('ellipse', { rx: 70, ry: 34, fill: '#000', opacity: 0, filter: 'url(#b10)' }, world);
  const hand = el('g', {}, world), handT = el('g', {}, hand);
  el('path', { d: 'M 280 -66 L 1500 -90 L 1500 190 L 280 158 Z', fill: 'url(#sleeve)' }, handT);
  el('rect', { x: 130, y: -28, width: 190, height: 150, rx: 62, fill: 'url(#skin)' }, handT);
  el('line', { x1: 24, y1: 2, x2: 190, y2: 14, stroke: '#C48A62', 'stroke-width': 49, 'stroke-linecap': 'round' }, handT); el('line', { x1: 24, y1: -2, x2: 190, y2: 10, stroke: '#EDB98F', 'stroke-width': 42, 'stroke-linecap': 'round' }, handT); el('line', { x1: 34, y1: -9, x2: 150, y2: -1, stroke: '#F9D9BC', 'stroke-width': 11, 'stroke-linecap': 'round', opacity: 0.55 }, handT);
  el('line', { x1: 150, y1: 64, x2: 292, y2: 62, stroke: '#D89E75', 'stroke-width': 42, 'stroke-linecap': 'round' }, handT);
  for (let i = 0; i < 3; i++) el('path', { d: `M ${160 + i * 26} ${40 + i * 24} q 40 12 96 ${4}`, fill: 'none', stroke: '#B07850', 'stroke-width': 3, 'stroke-linecap': 'round', opacity: 0.5 }, handT);
  el('ellipse', { cx: 28, cy: -6, rx: 10, ry: 8, fill: '#FFE5CF', opacity: 0.55 }, handT);
  /* ---------- warm light, dust, text ---------- */
  const warmG = el('g', { style: 'mix-blend-mode:screen' }, world), warm = el('circle', { cx: HX, cy: 1010, r: 700, fill: 'url(#warm)', opacity: 0 }, warmG), warm2 = el('ellipse', { cx: HX, cy: FLOOR + 6, rx: 420, ry: 60, fill: '#FFB255', opacity: 0, filter: 'url(#b18)' }, warmG);
  const motes = []; for (let i = 0; i < 22; i++) motes.push(el('circle', { r: 1.8 + hash(i, 5) * 2.2, fill: '#FFDDA0', opacity: 0 }, warmG));
  el('rect', { x: 0, y: 0, width: 1080, height: 1920, fill: 'url(#vig)' });
  const texts = [];
  function mkText(lines, bl, size, cols, maxW) { const g = el('g', { opacity: 0 }); const ts = lines.map((s, i) => { const e = el('text', { x: 520, y: bl[i], 'text-anchor': 'middle', 'font-family': 'Anton', 'font-size': size, fill: cols[i], 'letter-spacing': 1.5 }, g); e.textContent = s; return e; });
    g.userData = { ts, maxW, size }; texts.push(g); return g; }
  const T1 = mkText(['JUST FIVE MORE', 'MINUTES.'], [318, 436], 120, ['#FFF6E6', '#FFC95E'], 840);
  const T2 = mkText(['ANOTHER SCROLL?'], [372], 132, ['#FFF6E6'], 840);
  const T3 = mkText(['YOU CAN SCROLL BACK.', 'YOU CAN’T REWIND TODAY.'], [296, 392], 100, ['#FFF6E6', '#FFC95E'], 840);
  texts.forEach(g => g.querySelectorAll('text').forEach(e => { e.setAttribute('stroke', '#04101F'); e.setAttribute('stroke-width', 7); e.setAttribute('paint-order', 'stroke'); e.setAttribute('stroke-linejoin', 'round'); }));
  const fit = () => texts.forEach(g => { const { ts, maxW, size } = g.userData; const w = Math.max(...ts.map(e => e.getComputedTextLength())); const s = Math.min(size, size * maxW / w); ts.forEach(e => e.setAttribute('font-size', s.toFixed(1))); });
  /* ---------- camera ---------- */
  const camZ = t => t < 2 ? 1.0 : t < 5 ? lerp(1.0, 1.08, ss(pr(t, 2, 3))) : t < 8.3 ? lerp(1.08, 1.15, pr(t, 5, 3.3)) : t < 10.8 ? lerp(1.15, 1.145, pr(t, 8.3, 2.5)) : lerp(1.145, 1.05, ss(pr(t, 10.8, 2.6)));
  const camX = t => t < 2 ? 575 : t < 5 ? lerp(575, 578, ss(pr(t, 2, 3))) : t < 10.9 ? lerp(578, 576, pr(t, 5, 5.9)) : lerp(576, HX, ss(pr(t, 10.9, 2.4)));
  /* ---------- phone transform ---------- */
  const phonePose = t => { const aside = ss(pr(t, 10.95, 1.9)); return { x: PX0 + 720 * aside, y: PY0 + 5 * Math.sin(t * 1.3) + 70 * aside, rot: -4 + 0.7 * Math.sin(t * 0.9) - 10 * aside }; };
  const pw = (P, lx, ly) => { const c = Math.cos(rad(P.rot)), s = Math.sin(rad(P.rot)); return [P.x + lx * c - ly * s, P.y + lx * s + ly * c]; };
  const BTN = [172, -122];
  /* ---------- frame ---------- */
  function frame(t) {
    const Z = camZ(t), cx = camX(t), tr = `translate(540 ${SYc}) scale(${Z.toFixed(4)}) translate(${(-cx).toFixed(2)} ${-SYc})`;
    world.setAttribute('transform', tr); bgG.setAttribute('transform', `translate(${(-(cx - 575) * 0.25).toFixed(2)} 0)`);
    const P = phonePose(t), on = 1 - ss(pr(t, T_LOCK, 0.09)), warmK = ss(pr(t, 10.9, 2.6));
    phoneT.setAttribute('transform', `translate(${P.x.toFixed(2)} ${P.y.toFixed(2)}) rotate(${P.rot.toFixed(3)})`); phoneGlow.setAttribute('transform', `translate(${P.x.toFixed(1)} ${P.y.toFixed(1)})`); phoneGlow.removeAttribute('cx'); phoneGlow.setAttribute('cx', 0);
    PH.setAttribute('data-x', P.x);
    /* hourglass sand */
    const vu = Vup(t), vl = Vlow(t), uU = uFromV(vu), yU = NY - uU;
    const pull = rateSuck(t) > 0.0 ? 1 : 0, dip = 26 * clamp(rateSuck(t) * 3.2);
    const surfUp = x => yU + dip * Math.exp(-Math.pow((x - (HX + hw(uU) * 0.55)) / 70, 2)) * 1 - 4 * Math.sin((x - HX) * 0.04);
    let d = ''; for (let x = HX - 200; x <= HX + 200; x += 10) d += (d ? 'L' : 'M') + x + ' ' + surfUp(x).toFixed(1) + ' '; const surfU = d;
    const dU = surfU + `L${HX + 200} ${NY + 6} L${HX - 200} ${NY + 6}Z`;
    [SU.base, SU.shade, SU.glow].forEach(p => p.setAttribute('d', dU)); SU.lip.setAttribute('d', surfU); const empty = vu < 0.004; sandUp.setAttribute('opacity', empty ? 0 : 1);
    const uL = (() => { let v = clamp(vl, 0, 0.98), i = 1; const vb = u => 1 - VT[Math.min(400, Math.max(0, Math.round(u)))]; let lo = 0, hi = 400; for (let k = 0; k < 24; k++) { const m = (lo + hi) / 2; if (vb(m) > v) lo = m; else hi = m; } return (lo + hi) / 2; })();
    const yL = NY + uL, hump = Math.min(34, 8 + 90 * Math.max(0, vl - V_LOW0)) + 8, wl = hw(uL) + 6;
    const surfLow = x => yL - hump * Math.pow(Math.max(0, 1 - Math.abs(x - HX) / (wl * 1.05)), 1.35);
    d = ''; for (let x = HX - 200; x <= HX + 200; x += 8) d += (d ? 'L' : 'M') + x + ' ' + surfLow(x).toFixed(1) + ' '; const dL = d + `L${HX + 200} ${NY + 420} L${HX - 200} ${NY + 420}Z`;
    [SL.base, SL.shade, SL.glow].forEach(p => p.setAttribute('d', dL)); SL.lip.setAttribute('d', d);
    SU.glow.setAttribute('opacity', (0.28 * warmK).toFixed(3)); SL.glow.setAttribute('opacity', (0.28 * warmK).toFixed(3));
    warmRim.setAttribute('opacity', (0.55 * warmK).toFixed(3)); blueRim.setAttribute('opacity', (0.5 * on * (t < 11 ? 1 : 0)).toFixed(3));
    /* stream path: from the sand surface near the right wall, through the glass, into the phone's left screen edge */
    const exit = [HX + hw(uU) * 0.72, yU + 6 + dip * 0.4], wall = [HX + hw(Math.max(uU, 20)) + 12, yU], entry = pw(P, -146, -60 + 20), ctlA = [exit[0] + 110, exit[1] - 90 - 20 * clamp(rateSuck(t) * 2)], ctlB = [entry[0] - 150, entry[1] - 60];
    const bez = u => { const a = 1 - u; return [a * a * a * exit[0] + 3 * a * a * u * ctlA[0] + 3 * a * u * u * ctlB[0] + u * u * u * entry[0], a * a * a * exit[1] + 3 * a * a * u * ctlA[1] + 3 * a * u * u * ctlB[1] + u * u * u * entry[1]]; };
    let hi = births.length ? bisect(births, t) : 0, n = 0;
    for (let i = hi; i >= 0 && n < POOL; i--) { const age = t - births[i]; if (age > TF * 1.15) break; const tf = TF * (0.9 + 0.2 * hash(i, 9)), u = age / tf; if (u < 0 || u >= 1 || t > T_LOCK + 0.7) continue;
      const s = Math.pow(u, 1.15), p = bez(s), nx = bez(Math.min(1, s + 0.02)), dx = nx[0] - p[0], dy = nx[1] - p[1], m = Math.hypot(dx, dy) || 1, off = (hash(i, 2) - 0.5) * 2 * (6 + 16 * Math.sin(Math.PI * u)) * (0.5 + 0.5 * hash(i, 3)), ox = p[0] - dy / m * off, oy = p[1] + dx / m * off;
      const r = (1.8 + 2.6 * hash(i, 4)) * (u > 0.88 ? 1 - (u - 0.88) / 0.12 * 0.7 : 1), vis = u < 0.04 ? u / 0.04 : 1;
      const g = grains[n], gl = glows[n]; g.setAttribute('cx', ox.toFixed(1)); g.setAttribute('cy', oy.toFixed(1)); g.setAttribute('r', r.toFixed(2)); g.setAttribute('opacity', vis.toFixed(2)); g.setAttribute('fill', hash(i, 6) > 0.6 ? '#FFEBB0' : '#F9C95F');
      gl.setAttribute('cx', ox.toFixed(1)); gl.setAttribute('cy', oy.toFixed(1)); gl.setAttribute('r', (r * 2.3).toFixed(2)); gl.setAttribute('opacity', (0.5 * vis).toFixed(2)); n++; }
    for (let i = n; i < POOL; i++) { grains[i].setAttribute('opacity', 0); glows[i].setAttribute('opacity', 0); }
    /* falling grains through the neck */
    const topY = Math.min(yL - hump, NY + 330); let m = 0, fh = fbirths.length ? bisect(fbirths, t) : -1;
    for (let i = fh; i >= 0 && m < fgrains.length; i--) { const age = t - fbirths[i]; if (age > 1.0) break; const y = NY + 20 + 140 * age + 0.5 * 2200 * age * age; if (y >= topY) continue; const g = fgrains[m++]; g.setAttribute('cx', (HX + (hash(i, 7) - 0.5) * 5).toFixed(1)); g.setAttribute('cy', y.toFixed(1)); g.setAttribute('opacity', 0.95); }
    for (let i = m; i < fgrains.length; i++) fgrains[i].setAttribute('opacity', 0);
    const fr = rateFall(t) / (FALL_TOTAL / 6.4); fallCore.setAttribute('x1', HX); fallCore.setAttribute('x2', HX); fallCore.setAttribute('y1', NY + 4); fallCore.setAttribute('y2', topY.toFixed(1)); fallCore.setAttribute('opacity', (0.55 * clamp(fr)).toFixed(3));
    /* feed */
    const sc = scrollY(t), pitch = 240, cum = suckCum(t), dens = clamp(0.1 + cum / 0.5);
    cards.forEach((c, k) => { const base = Math.floor(sc / pitch), idx = base + k, y = -318 + 12 + k * pitch - (sc - base * pitch); c.g.setAttribute('transform', `translate(0 ${y.toFixed(1)})`);
      c.tiles.forEach(([tile, gl], j) => { const lit = hash(idx * 8 + j, 11) < dens ? 1 : 0; tile.setAttribute('fill', lit ? 'url(#tileG)' : '#2A5C9E'); tile.setAttribute('opacity', lit ? 1 : 0.55); gl.setAttribute('opacity', lit ? (0.55 + 0.25 * Math.sin(t * 5 + idx + j)).toFixed(2) : 0); });
      c.bars.forEach((b, j) => b.setAttribute('width', (40 + hash(idx, 20 + j) * 110).toFixed(0))); });
    feed.setAttribute('opacity', on.toFixed(3)); entryGlow.setAttribute('opacity', (on * clamp(rateSuck(t) * 3.6) * 0.85).toFixed(3)); scrOff.setAttribute('opacity', (1 - on).toFixed(3)); scrBase.setAttribute('opacity', on.toFixed(3));
    phoneGlow.setAttribute('opacity', (0.5 * on).toFixed(3));
    /* hand */
    const hov = pw(P, 70, 170), btnW = pw(P, BTN[0], BTN[1]), press = ss(pr(t, 8.2, 0.16)) * (1 - ss(pr(t, 8.46, 0.14))), contact = pr(t, 8.17, 0.1);
    sbtn.setAttribute('x', (164 - 6 * press).toFixed(2));
    const tipBtn = pw(P, 172 - 6 * press, BTN[1]), apr = [tipBtn[0] + 44, tipBtn[1]];
    let tip, sc2, shO = 0, shOff = 0, vis = 1;
    if (t < 5.3) vis = 0;
    else if (t < 6.3) { const u = ss(pr(t, 5.35, 0.95)); tip = [lerp(hov[0] + 780, hov[0], u), lerp(hov[1] - 20, hov[1], u)]; sc2 = 1.12; shO = 0.28 * u; shOff = 44; }
    else if (t < 7.9) { const dipK = ss(pr(t, 7.15, 0.25)) * (1 - ss(pr(t, 7.4, 0.3))); tip = [hov[0] + 10 * Math.sin(t * 2.1) - 16 * dipK, hov[1] + 8 * Math.sin(t * 1.7) + 18 * dipK]; sc2 = 1.12 - 0.08 * dipK; shO = 0.28 + 0.2 * dipK; shOff = 44 - 24 * dipK; }
    else if (t < 8.17) { const u = ss(pr(t, 7.9, 0.27)); tip = [lerp(hov[0] - 0, apr[0], u), lerp(hov[1], apr[1], u)]; sc2 = lerp(1.12, 1.0, u); shO = lerp(0.28, 0, u); shOff = 40; }
    else if (t < 8.6) { tip = [lerp(apr[0], tipBtn[0], ss(contact)), tipBtn[1]]; sc2 = 1.0; }
    else if (t < 9.7) { const u = ss(pr(t, 8.62, 0.9)); tip = [lerp(tipBtn[0], tipBtn[0] + 900, u * u), tipBtn[1] - 30 * u]; sc2 = 1.0; }
    else vis = 0;
    hand.setAttribute('opacity', vis); handShadow.setAttribute('opacity', vis ? shO : 0);
    if (vis) { hand.setAttribute('transform', `translate(${tip[0].toFixed(2)} ${tip[1].toFixed(2)}) rotate(${(-5 + 0 * Math.sin(t)).toFixed(2)}) scale(${sc2.toFixed(3)})`); handShadow.setAttribute('cx', (tip[0] - 20).toFixed(1)); handShadow.setAttribute('cy', (tip[1] + shOff + 20).toFixed(1)); }
    /* floor shadows + warm light */
    warm.setAttribute('r', (260 + 480 * warmK).toFixed(1)); warm.setAttribute('opacity', (0.95 * warmK).toFixed(3)); warm2.setAttribute('opacity', (0.5 * warmK).toFixed(3));
    motes.forEach((e, i) => { const ph = frac(t * 0.05 + hash(i, 8)), k = ss(pr(t, 11.6, 1.2)); e.setAttribute('cx', (HX + (hash(i, 9) - 0.5) * 520 + 20 * Math.sin(t * 0.7 + i)).toFixed(1)); e.setAttribute('cy', (1420 - 760 * ph).toFixed(1)); e.setAttribute('opacity', (0.7 * k * Math.sin(Math.PI * ph)).toFixed(3)); });
    shadows(t, P, Z);
    /* text */
    const cf = (a0, a1, fi = 0.2, fo = 0.2) => pr(t, a0, fi) * (1 - pr(t, a1 - fo, fo));
    T1.setAttribute('opacity', cf(-1, 4.85).toFixed(3)); T2.setAttribute('opacity', cf(5.0, 8.1).toFixed(3)); T3.setAttribute('opacity', cf(10.85, 99, 0.3, 0.1).toFixed(3));
    return { P, vu, vl };
  }
  function bisect(a, t) { let lo = 0, hi = a.length - 1, r = -1; while (lo <= hi) { const m = (lo + hi) >> 1; if (a[m] <= t) { r = m; lo = m + 1; } else hi = m - 1; } return r; }
  /* shadows + mirrored reflections live in the world group, created once */
  const shG = el('g', {}, world); world.insertBefore(shG, HG);
  const shH = el('ellipse', { cx: HX + 24, cy: FLOOR + 10, rx: 250, ry: 30, fill: '#000', opacity: 0.55, filter: 'url(#b10)' }, shG), shP = el('ellipse', { rx: 150, ry: 32, fill: '#000', opacity: 0.4, filter: 'url(#b18)' }, shG);
  const refl = el('g', { mask: 'url(#reflM)', opacity: 0.9 }, world); world.insertBefore(refl, shG);
  el('use', { href: '#HG', transform: `translate(0 ${2 * FLOOR}) scale(1 -1)` }, refl); const reflP = el('use', { href: '#PH' }, refl);
  function shadows(t, P) { shP.setAttribute('cx', (P.x + 40).toFixed(1)); shP.setAttribute('cy', (FLOOR + 62).toFixed(1)); shP.setAttribute('opacity', (0.42 * (1 - 0.3 * ss(pr(t, 10.95, 1.9)))).toFixed(3)); reflP.setAttribute('transform', `translate(0 ${2 * FLOOR}) scale(1 -1)`); }
  /* ---------- cues for the soundtrack ---------- */
  const EVENTS = []; flickT.forEach(ti => EVENTS.push({ t: Math.max(0.02, ti), kind: 'scroll' }));
  EVENTS.push({ t: 5.4, kind: 'swish' }, { t: 7.2, kind: 'scroll', soft: 1 }, { t: 8.28, kind: 'press' }, { t: T_LOCK, kind: 'lock' }, { t: 9.0, kind: 'swish', gain: 0.5 });
  const RS = [], RF = []; for (let k = 0; k <= DUR * 100; k++) { RS.push(+rateSuck(k / 100).toFixed(4)); RF.push(+rateFall(k / 100).toFixed(5)); }
  window.EVENTS = EVENTS; window.RATES = { suck: RS, fall: RF, lock: T_LOCK };
  window.renderAt = t => frame(Math.min(Math.max(t, 0), DUR));
  window.__dbg = t => { const r = frame(t); return { vu: r.vu, vl: r.vl, grains: births.length, fb: fbirths.length }; };
  window.ready = (async () => { try { await document.fonts.load('100px Anton'); } catch (e) {} await document.fonts.ready; fit(); window.renderAt(0); })();
})();
