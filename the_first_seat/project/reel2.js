/* THE FIRST SEAT. (v2, 24 s) — pure function of time: window.renderAt(t).
   One locked wide shot FROM THE STAGE: the performer in the foreground (seen from behind), the house facing camera.
   The supporter (mustard coat) is always in the front-row seat just right of the aisle (row 0, right block, seat 0).
   Every clap is computed here and exported (window.CLAPS) so the sound lands on the hands. */
(() => {
  const NS = 'http://www.w3.org/2000/svg', svg = document.getElementById('art');
  const el = (tag, a = {}, parent) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); if (parent) parent.appendChild(e); return e; };
  const set = (e, a) => { for (const k in a) e.setAttribute(k, a[k]); };
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, u) => a + (b - a) * u;
  const pr = (t, a, d) => clamp((t - a) / d), ss = u => u * u * (3 - 2 * u), sm = (t, a, d) => ss(pr(t, a, d));
  const f1 = v => (+v).toFixed(1), P = (x, y) => `${f1(x)} ${f1(y)}`, L2 = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
  const hash = (i, k = 0) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
  const pick = (arr, i, k) => arr[Math.floor(hash(i, k) * arr.length) % arr.length];

  const DUR = 24, CUT2 = 3.0, CUT3 = 5.0, FULL = 7.0;
  const MUSTARD = '#D1A02E', MUSTARD_D = '#A27A1E', IVORY = '#F3E6CC', TEXT = '#F6EDDD';
  const nightAt = t => t >= FULL ? 3 : t >= CUT3 ? 2 : t >= CUT2 ? 1 : 0;

  /* ---------- defs ---------- */
  const defs = el('defs', {}, svg);
  const lin = (id, x1, y1, x2, y2, stops) => { const g = el('linearGradient', { id, x1, y1, x2, y2 }, defs); stops.forEach(([o, c, op = 1]) => el('stop', { offset: o, 'stop-color': c, 'stop-opacity': op }, g)); };
  const rad = (id, stops, extra = {}) => { const g = el('radialGradient', { id, ...extra }, defs); stops.forEach(([o, c, op = 1]) => el('stop', { offset: o, 'stop-color': c, 'stop-opacity': op }, g)); };
  lin('gWall', 0, 0, 0, 1, [[0, '#0B0908'], [1, '#1A1210']]);
  lin('gStage', 0, 0, 0, 1, [[0, '#3A2A1E'], [0.35, '#251A13'], [1, '#100C0A']]);
  lin('gHouseDark', 0, 0, 0, 1, [[0, '#000', 0.62], [0.45, '#000', 0.3], [1, '#000', 0]]);
  rad('gPool', [[0, '#FFE9C4', 0.5], [0.6, '#FFE0B0', 0.16], [1, '#FFE0B0', 0]]);
  rad('gSconce', [[0, '#FFD18A', 0.55], [1, '#FFD18A', 0]]);
  rad('gVig', [[0.6, '#000', 0], [1, '#000', 0.7]], { cx: '0.5', cy: '0.5', r: '0.75' });
  [['b2', 2], ['b6', 6], ['b14', 14], ['b30', 30]].forEach(([id, s]) => { const f = el('filter', { id, x: '-50%', y: '-50%', width: '200%', height: '200%' }, defs); el('feGaussianBlur', { stdDeviation: s }, f); });
  const grain = el('filter', { id: 'grain', x: 0, y: 0, width: '100%', height: '100%' }, defs);
  el('feTurbulence', { type: 'fractalNoise', baseFrequency: 0.85, numOctaves: 2, seed: 5 }, grain);
  el('feColorMatrix', { type: 'matrix', values: '0 0 0 0 1  0 0 0 0 0.9  0 0 0 0 0.78  0 0 0 0.045 0' }, grain);
  // warm rim light on the performer (house lights are in front of them, so their back is dark)
  const rim = el('filter', { id: 'rim', x: '-20%', y: '-20%', width: '140%', height: '140%' }, defs);
  el('feMorphology', { in: 'SourceAlpha', operator: 'dilate', radius: 2.5, result: 'd' }, rim);
  el('feOffset', { in: 'd', dx: -1, dy: -4, result: 'o' }, rim);
  el('feFlood', { 'flood-color': '#F6DDB0', 'flood-opacity': 0.75, result: 'c' }, rim);
  el('feComposite', { in: 'c', in2: 'o', operator: 'in', result: 'r' }, rim);
  el('feGaussianBlur', { in: 'r', stdDeviation: 1.2, result: 'rb' }, rim);
  const mg = el('feMerge', {}, rim); el('feMergeNode', { in: 'rb' }, mg); el('feMergeNode', { in: 'SourceGraphic' }, mg);
  const tf = el('filter', { id: 'tsh', x: '-20%', y: '-50%', width: '140%', height: '200%' }, defs); el('feDropShadow', { dx: 0, dy: 3, stdDeviation: 8, 'flood-color': '#000', 'flood-opacity': 0.9 }, tf);

  /* ---------- house (back wall) ---------- */
  el('rect', { width: 1080, height: 1920, fill: 'url(#gWall)' }, svg);
  [[150, 560], [930, 560]].forEach(([x, y]) => { el('circle', { cx: x, cy: y, r: 70, fill: 'url(#gSconce)' }, svg); el('rect', { x: x - 7, y: y - 12, width: 14, height: 22, rx: 4, fill: '#E8C27A', opacity: 0.8 }, svg); });
  const houseLight = el('rect', { x: 0, y: 480, width: 1080, height: 900, fill: '#FFE4BA', opacity: 0.0 }, svg);

  /* ---------- seats & people ---------- */
  const ROWS = [0, 1, 2, 3, 4].map(r => { const k = [1.5, 1.26, 1.06, 0.9, 0.77][r]; return { r, k, y: [1238, 1066, 928, 816, 724][r], ax: lerp(372, 455, r / 4), hw: 26 * k, sp: 120 * k }; });
  const SEATS = [];
  ROWS.forEach(R => { for (const side of [-1, 1]) for (let i = 0; i < 12; i++) { const x = R.ax + side * (R.hw + R.sp * (i + 0.5)); if (x < -R.sp * 0.4 || x > 1080 + R.sp * 0.4) break; SEATS.push({ r: R.r, k: R.k, y: R.y, x, side, i, sp: R.sp }); } });
  SEATS.forEach((s, n) => s.id = n);
  const SUP = SEATS.find(s => s.r === 0 && s.side === 1 && s.i === 0);   // the supporter's seat
  const near = s => s !== SUP && ((s.r === 0 && Math.abs(s.x - SUP.x) < SUP.sp * 2.6) || (s.r === 1 && Math.abs(s.x - SUP.x) < SUP.sp * 1.6));

  // who is there: night 1 = only the supporter; nights 2 and 3 a few more; full = everyone
  const rankOf = s => hash(s.id, 9);
  const present = (s, n) => s === SUP || n === 3 || (n === 1 && rankOf(s) < 0.08 && s.r > 0) || (n === 2 && rankOf(s) < 0.2 && !(s.r === 0 && s.side === 1 && s.i === 1));

  const CLOTH = ['#3B4656', '#4A3B33', '#2F3B35', '#5A3434', '#3D3A48', '#46443C', '#2D3442', '#523F2E', '#3A3F3F', '#5B4A3A', '#383038'];
  const SKIN = ['#E3B796', '#C99A78', '#B07C5A', '#8E5E40', '#6E452E', '#D9A88A', '#A8714E', '#F0C8A8'];
  const HAIRC = ['#1A1310', '#2B1E16', '#3D2A1C', '#5A4030', '#151515', '#7B6A5C', '#B9AEA2', '#2A2020', '#6B4A2A'];
  const STYLES = ['short', 'long', 'bun', 'curly', 'cap', 'bald', 'pony', 'bob', 'short', 'long'];
  const houseG = el('g', {}, svg);
  const persons = [];
  [4, 3, 2, 1, 0].forEach(r => {
    SEATS.filter(s => s.r === r).forEach(s => {
      const k = s.k, x = s.x, y = s.y, sup = s === SUP;
      const g = el('g', {}, houseG);
      // seat back (behind the person) and the folded seat when empty
      el('rect', { x: x - s.sp * 0.44, y: y - 20 * k, width: s.sp * 0.88, height: 150 * k, rx: 16 * k, fill: '#3A1916' }, g);
      el('rect', { x: x - s.sp * 0.44, y: y - 20 * k, width: s.sp * 0.88, height: 10 * k, rx: 5 * k, fill: '#7A3B2E', opacity: 0.55 }, g);
      const empty = el('rect', { x: x - s.sp * 0.36, y: y + 66 * k, width: s.sp * 0.72, height: 52 * k, rx: 10 * k, fill: '#2C1210' }, g);
      if (sup) el('rect', { x: x - s.sp * 0.44 - 6 * k, y: y + 40 * k, width: 7 * k, height: 12 * k, rx: 2, fill: '#C29445', opacity: 0.9 }, g);   // brass aisle plate
      const pg = el('g', {}, g);
      const v = 0.9 + hash(s.id, 1) * 0.22, W = 98 * k * (sup ? 1.0 : v), hy = y - 6 * k + (hash(s.id, 2) - 0.5) * 10 * k;
      const cloth = sup ? MUSTARD : pick(CLOTH, s.id, 3), skin = sup ? '#D7A684' : pick(SKIN, s.id, 4), hairC = sup ? '#2A1C15' : pick(HAIRC, s.id, 5), style = sup ? 'bob' : pick(STYLES, s.id, 6);
      const torso = el('path', { d: `M ${P(x - W / 2, y + 130 * k)} L ${P(x - W / 2, hy + 22 * k)} Q ${P(x - W / 2, hy)} ${P(x - W / 2 + 22 * k, hy)} L ${P(x + W / 2 - 22 * k, hy)} Q ${P(x + W / 2, hy)} ${P(x + W / 2, hy + 22 * k)} L ${P(x + W / 2, y + 130 * k)} Z`, fill: cloth }, pg);
      el('path', { d: `M ${P(x - W / 2 + 6 * k, hy + 8 * k)} Q ${P(x, hy - 4 * k)} ${P(x + W / 2 - 6 * k, hy + 8 * k)}`, stroke: '#FFE6C0', 'stroke-width': 3 * k, fill: 'none', opacity: 0.25 }, pg);   // stage light on the shoulders
      if (sup) { el('path', { d: `M ${P(x - 18 * k, hy)} L ${P(x, hy + 30 * k)} L ${P(x + 18 * k, hy)}`, stroke: MUSTARD_D, 'stroke-width': 4 * k, fill: 'none' }, pg);
        el('line', { x1: x, y1: hy + 30 * k, x2: x, y2: y + 130 * k, stroke: MUSTARD_D, 'stroke-width': 2.5 * k }, pg); }
      el('rect', { x: x - 9 * k, y: hy - 14 * k, width: 18 * k, height: 18 * k, fill: skin, opacity: 0.85 }, pg);   // neck
      const head = el('g', {}, pg);
      const hr = 25 * k * (0.96 + hash(s.id, 7) * 0.1), hcy = hy - 38 * k;
      // hair behind the face
      const back = el('path', { fill: hairC }, head), face = el('ellipse', { cx: x, cy: hcy, rx: hr * 0.9, ry: hr * 1.08, fill: skin }, head), front = el('path', { fill: hairC }, head);
      const eyes = [el('circle', { r: f1(Math.max(1.6, 2.6 * k)), fill: '#231814' }, head), el('circle', { r: f1(Math.max(1.6, 2.6 * k)), fill: '#231814' }, head)];
      const hairPaths = (cx) => {
        const r = hr, c = [cx, hcy];
        const cap = `M ${P(c[0] - r * 0.98, c[1] - r * 0.05)} C ${P(c[0] - r, c[1] - r * 1.35)} ${P(c[0] + r, c[1] - r * 1.35)} ${P(c[0] + r * 0.98, c[1] - r * 0.05)} C ${P(c[0] + r * 0.5, c[1] - r * 0.6)} ${P(c[0] - r * 0.5, c[1] - r * 0.6)} ${P(c[0] - r * 0.98, c[1] - r * 0.05)} Z`;
        switch (style) {
          case 'long': return [`M ${P(c[0] - r * 1.05, c[1] - r * 0.3)} C ${P(c[0] - r * 1.2, c[1] - r * 1.5)} ${P(c[0] + r * 1.2, c[1] - r * 1.5)} ${P(c[0] + r * 1.05, c[1] - r * 0.3)} L ${P(c[0] + r * 1.15, c[1] + r * 1.6)} L ${P(c[0] - r * 1.15, c[1] + r * 1.6)} Z`, cap];
          case 'bun': return [`M ${P(c[0] - r * 0.4, c[1] - r * 1.1)} a ${f1(r * 0.42)} ${f1(r * 0.42)} 0 1 1 ${f1(r * 0.8)} 0 Z`, cap];
          case 'curly': return [`M ${P(c[0] - r * 1.3, c[1] + r * 0.2)} C ${P(c[0] - r * 1.6, c[1] - r * 1.7)} ${P(c[0] + r * 1.6, c[1] - r * 1.7)} ${P(c[0] + r * 1.3, c[1] + r * 0.2)} Z`, cap];
          case 'cap': return ['', `M ${P(c[0] - r * 1.02, c[1] - r * 0.25)} C ${P(c[0] - r, c[1] - r * 1.45)} ${P(c[0] + r, c[1] - r * 1.45)} ${P(c[0] + r * 1.02, c[1] - r * 0.25)} Z`];
          case 'bald': return ['', `M ${P(c[0] - r * 0.95, c[1] - r * 0.1)} C ${P(c[0] - r, c[1] - r * 0.5)} ${P(c[0] - r * 0.8, c[1] - r * 0.6)} ${P(c[0] - r * 0.7, c[1] - r * 0.4)} Z M ${P(c[0] + r * 0.95, c[1] - r * 0.1)} C ${P(c[0] + r, c[1] - r * 0.5)} ${P(c[0] + r * 0.8, c[1] - r * 0.6)} ${P(c[0] + r * 0.7, c[1] - r * 0.4)} Z`];
          case 'pony': return [`M ${P(c[0] + r * 0.6, c[1] - r * 0.6)} C ${P(c[0] + r * 1.6, c[1] - r * 0.4)} ${P(c[0] + r * 1.5, c[1] + r * 0.9)} ${P(c[0] + r * 1.1, c[1] + r * 1.2)} Z`, cap];
          case 'bob': return [`M ${P(c[0] - r * 1.08, c[1] - r * 0.2)} C ${P(c[0] - r * 1.2, c[1] - r * 1.5)} ${P(c[0] + r * 1.2, c[1] - r * 1.5)} ${P(c[0] + r * 1.08, c[1] - r * 0.2)} L ${P(c[0] + r * 1.08, c[1] + r * 0.75)} L ${P(c[0] - r * 1.08, c[1] + r * 0.75)} Z`, cap];
          default: return ['', cap];
        }
      };
      // arms: forearms (sleeves) from elbows to hands, hands in front of the chest
      const shade = c => '#' + c.slice(1).match(/\w\w/g).map(h => Math.round(parseInt(h, 16) * 0.68).toString(16).padStart(2, '0')).join('');
      const armL = el('path', { stroke: sup ? MUSTARD_D : shade(cloth), 'stroke-width': f1(17 * k), 'stroke-linecap': 'round', fill: 'none' }, pg);
      const armR = el('path', { stroke: sup ? MUSTARD_D : shade(cloth), 'stroke-width': f1(17 * k), 'stroke-linecap': 'round', fill: 'none' }, pg);
      const hL = el('ellipse', { rx: f1(9 * k), ry: f1(11 * k), fill: skin }, pg), hR = el('ellipse', { rx: f1(9 * k), ry: f1(11 * k), fill: skin }, pg);
      // clapping behaviour (per night)
      const f = 2.5 + hash(s.id, 8) * 1.1, start = sup ? null : 7.0 + hash(s.id, 10) * 0.55;
      const keepOn = !sup && !near(s) && hash(s.id, 11) < 0.25;
      const stopAt = sup ? 14.25 : near(s) ? 14.9 + hash(s.id, 12) * 0.4 : keepOn ? 16.8 + hash(s.id, 13) * 0.8 : 13.9 + hash(s.id, 14) * 2.0;
      const P_ = { s, k, x, y, hy, hcy, hr, W, sup, g, pg, empty, back, face, front, eyes, hairPaths, armL, armR, hL, hR, f, start, stopAt, keepOn, turnBase: (hash(s.id, 15) - 0.3) * 0.5 };
      persons.push(P_);
    });
  });
  // clapping schedule: [start, stop, freq] per person per night
  const clapWin = (p, n) => {
    if (p.sup) return n === 0 ? [0.32, 2.95] : n === 1 ? [3.05, 4.95] : n === 2 ? [5.05, 6.95] : [7.0, p.stopAt];
    if (n === 3) return [p.start, p.stopAt];
    return n === 1 ? [3.35 + hash(p.s.id, 16) * 0.4, 4.95] : [5.25 + hash(p.s.id, 17) * 0.4, 6.95];
  };
  const clapAmp = (p, t) => (p.keepOn && t > 14.2) ? lerp(1, 0.35, sm(t, 14.2, 1.5)) : 1;
  window.CLAPS = (() => {   // every hand-meet moment, for the sound
    const out = [];
    persons.forEach(p => [0, 1, 2, 3].forEach(n => {
      if (!present(p.s, n)) return; const [a, b] = clapWin(p, n); const f = p.sup ? 2.9 : p.f;
      for (let t = a + 1 / f; t < b - 0.02; t += 1 / f) out.push({ t: +t.toFixed(4), x: p.x, r: p.s.r, sup: p.sup, a: clapAmp(p, t), n });
    }));
    return out.sort((u, v) => u.t - v.t);
  })();

  // the stage lip (front edge) covers the front row's laps
  el('rect', { x: 0, y: 1372, width: 1080, height: 600, fill: 'url(#gStage)' }, svg);
  for (let i = 0; i < 14; i++) { const x0 = -400 + i * 140; el('line', { x1: lerp(x0, 540, 0.0), y1: 1384, x2: lerp(x0, 540, -1.2), y2: 1920, stroke: '#000', 'stroke-width': 2, opacity: 0.25 }, svg); }
  el('rect', { x: 0, y: 1366, width: 1080, height: 12, fill: '#1A110D' }, svg);
  el('line', { x1: 0, x2: 1080, y1: 1373, y2: 1373, stroke: '#F0D5A8', 'stroke-width': 2.5, opacity: 0.4 }, svg);
  const pool = el('ellipse', { rx: 360, ry: 110, fill: 'url(#gPool)' }, svg);
  const houseDark = el('rect', { x: 0, y: 440, width: 1080, height: 940, fill: 'url(#gHouseDark)' }, svg);
  houseG.parentNode.insertBefore(houseDark, houseG.nextSibling);

  /* ---------- performer (foreground, from behind; turns to their left to face the supporter) ---------- */
  const perf = el('g', { filter: 'url(#rim)' }, svg);
  const DARK = '#141110', DARK2 = '#1B1715';
  const pe = {
    legB: el('path', { stroke: DARK, 'stroke-linecap': 'round', fill: 'none' }, perf), footB: el('ellipse', { fill: '#0E0C0B' }, perf),
    legF: el('path', { stroke: DARK, 'stroke-linecap': 'round', fill: 'none' }, perf), footF: el('ellipse', { fill: '#0E0C0B' }, perf),
    armFar: el('path', { stroke: DARK2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', fill: 'none' }, perf),
    torso: el('path', { fill: DARK2 }, perf), head: el('circle', { fill: '#16110F' }, perf),
    face: el('path', { fill: '#C79B7C' }, perf), hair: el('path', { fill: '#120D0B' }, perf),
    armNear: el('path', { stroke: '#201B18', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', fill: 'none' }, perf), hand: el('ellipse', { fill: '#B98E70' }, perf),
  };
  const ik = (a, b, l1, l2, bend) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.min(Math.hypot(dx, dy), l1 + l2 - 0.5), ang = Math.atan2(dy, dx);
    const off = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)) * bend;
    const j = [a[0] + l1 * Math.cos(ang + off), a[1] + l1 * Math.sin(ang + off)];
    return { j, e: [a[0] + d * Math.cos(ang), a[1] + d * Math.sin(ang)] };
  };
  function drawPerformer(p) {
    const H = 640 * p.s, turn = p.turn, hipH = 0.5 * H;
    const feetMid = L2(p.feet[0], p.feet[1], 0.5);
    const hip = [feetMid[0] + p.lean, Math.min(p.feet[0][1], p.feet[1][1]) - hipH + p.bob + 6 * H / 640];
    const T = 0.31 * H, a = p.bowSide * 0.95, fore = 1 - 0.3 * p.bowAway;
    const dir = [-Math.sin(a), -Math.cos(a) * fore];
    const sh = [hip[0] + dir[0] * T, hip[1] + dir[1] * T];
    const perp = [-dir[1], dir[0]];                                   // across the torso
    const Wh = lerp(0.2, 0.15, turn) * H, Ws = lerp(0.27, 0.16, turn) * H;
    const quad = [[hip[0] - perp[0] * Wh / 2, hip[1] - perp[1] * Wh / 2], [sh[0] - perp[0] * Ws / 2, sh[1] - perp[1] * Ws / 2], [sh[0] + perp[0] * Ws / 2, sh[1] + perp[1] * Ws / 2], [hip[0] + perp[0] * Wh / 2, hip[1] + perp[1] * Wh / 2]];
    const r = 0.068 * H;
    set(pe.torso, { d: `M ${P(...quad[0])} L ${P(...quad[1])} Q ${P(sh[0] + dir[0] * 0.03 * H, sh[1] + dir[1] * 0.03 * H)} ${P(...quad[2])} L ${P(...quad[3])} Z` });
    // legs (2-bone, knees forward = away from camera, i.e. barely bent from behind)
    const hipB = [hip[0] + Wh * 0.28 * (1 - turn), hip[1]], hipF = [hip[0] - Wh * 0.28 * (1 - turn) + turn * 4, hip[1]];
    const lB = ik(hipB, p.feet[1], 0.27 * H, 0.265 * H, -0.3), lF = ik(hipF, p.feet[0], 0.27 * H, 0.265 * H, 0.3);
    set(pe.legB, { d: `M ${P(...hipB)} L ${P(...lB.j)} L ${P(...lB.e)}`, 'stroke-width': f1(0.085 * H) });
    set(pe.legF, { d: `M ${P(...hipF)} L ${P(...lF.j)} L ${P(...lF.e)}`, 'stroke-width': f1(0.085 * H) });
    const footRx = lerp(0.032, 0.058, turn) * H, footOff = -turn * 0.03 * H;
    set(pe.footB, { cx: f1(lB.e[0] + footOff), cy: f1(lB.e[1] + 4), rx: f1(footRx), ry: f1(0.021 * H) });
    set(pe.footF, { cx: f1(lF.e[0] + footOff), cy: f1(lF.e[1] + 4), rx: f1(footRx), ry: f1(0.021 * H) });
    // head (tilts toward the supporter when looking down at them)
    const neck = 0.1 * H * (1 - 0.25 * p.bowAway);
    const head = [sh[0] + dir[0] * neck + p.look[0] * 0.02 * H, sh[1] + dir[1] * neck + p.look[1] * 0.02 * H];
    set(pe.head, { cx: f1(head[0]), cy: f1(head[1]), r: f1(r) });
    // hair from behind; in profile the lit face appears on the left
    const fu = clamp((turn - 0.35) / 0.5);
    set(pe.hair, { d: `M ${P(head[0] - r * 1.02 + fu * r * 0.7, head[1] + r * 0.35)} C ${P(head[0] - r * 1.15, head[1] - r * 1.4)} ${P(head[0] + r * 1.2, head[1] - r * 1.35)} ${P(head[0] + r * 1.04, head[1] + r * 0.45)} C ${P(head[0] + r * 0.6, head[1] + r * 0.9)} ${P(head[0] - r * 0.4 + fu * r * 0.7, head[1] + r * 0.8)} ${P(head[0] - r * 1.02 + fu * r * 0.7, head[1] + r * 0.35)} Z` });
    const nose = [head[0] - r * 1.14, head[1] + r * 0.1 + p.look[1] * r * 0.15];
    set(pe.face, { opacity: fu.toFixed(3), d: `M ${P(head[0] - r * 0.25, head[1] - r * 0.95)} A ${f1(r)} ${f1(r)} 0 0 0 ${P(head[0] - r * 0.3, head[1] + r * 0.96)} L ${P(head[0] - r * 0.62, head[1] + r * 0.7)} L ${P(head[0] - r * 0.95, head[1] + r * 0.45)} L ${P(nose[0] + r * 0.12, head[1] + r * 0.32)} L ${P(...nose)} L ${P(head[0] - r * 0.98, head[1] - r * 0.1)} Z` });
    // arms: far arm hangs; near arm hangs or goes to the heart
    const shN = [sh[0] + perp[0] * Ws * 0.46 * (1 - turn) + turn * 6, sh[1] + perp[1] * Ws * 0.46 * (1 - turn)], shF = [sh[0] - perp[0] * Ws * 0.46 * (1 - turn) - turn * 6, sh[1] - perp[1] * Ws * 0.46 * (1 - turn)];
    const hang = s0 => [s0[0] + (s0 === shN ? 6 : -6) * (1 - turn), s0[1] + 0.34 * H];
    const heartPt = [sh[0] + dir[0] * -0.1 * H - Math.cos(a) * 0.075 * H, sh[1] + dir[1] * -0.1 * H + Math.sin(a) * 0.02 * H];
    const handN = L2(hang(shN), heartPt, p.heart);
    const aF = ik(shF, hang(shF), 0.17 * H, 0.17 * H, 0.2), aN = ik(shN, handN, 0.17 * H, 0.17 * H, -1);
    set(pe.armFar, { d: `M ${P(...shF)} L ${P(...aF.j)} L ${P(...aF.e)}`, 'stroke-width': f1(0.07 * H) });
    set(pe.armNear, { d: `M ${P(...shN)} L ${P(...aN.j)} L ${P(...aN.e)}`, 'stroke-width': f1(0.072 * H) });
    set(pe.hand, { cx: f1(aN.e[0]), cy: f1(aN.e[1]), rx: f1(0.03 * H), ry: f1(0.036 * H), opacity: (0.35 + 0.65 * p.heart).toFixed(2) });
    return { head, hip, feetMid };
  }
  // planted-foot steps: feet [left(screen-left), right]; one foot moves at a time
  const STAND0 = [[770, 1590], [866, 1590]], STAND1 = [[748, 1512], [838, 1512]];
  const feetAt = t => {
    if (t < 12.0) return STAND0.map(q => q.slice());
    const s1 = sm(t, 12.0, 0.42), s2 = sm(t, 12.42, 0.42);     // step 1: left foot; step 2: right foot
    const fl = L2(STAND0[0], STAND1[0], s1), fr = L2(STAND0[1], STAND1[1], s2);
    fl[1] -= 16 * Math.sin(Math.PI * s1); fr[1] -= 16 * Math.sin(Math.PI * s2);
    // the turn: pivot on the left foot, right foot swings in behind (13.75-14.2)
    const pv = sm(t, 13.75, 0.45); const fr2 = L2(fr, [STAND1[1][0] - 14, STAND1[1][1] + 6], pv); fr2[1] -= 10 * Math.sin(Math.PI * pv);
    return [fl, fr2];
  };
  window.STEPS = [12.42, 12.84, 14.2];

  /* ---------- text ---------- */
  const textG = el('g', {}, svg);
  const txt = (lines, y0) => { const g = el('g', { filter: 'url(#tsh)' }, textG); lines.forEach(([s, size, dy]) => { const e = el('text', { x: 540, y: y0 + dy, 'text-anchor': 'middle', 'font-family': 'Nunito', 'font-weight': 900, 'font-size': size, 'letter-spacing': 1, fill: TEXT }, g); e.textContent = s; }); return g; };
  const tFirst = txt([['MY FIRST SHOW.', 84, 0]], 330);
  const tFinal = txt([['YOU SHOWED UP WHEN NOBODY ELSE DID.', 52, 0], ['I REMEMBER.', 92, 104]], 300);
  el('rect', { width: 1080, height: 1920, fill: 'url(#gVig)' }, svg);
  el('rect', { width: 1080, height: 1920, filter: 'url(#grain)' }, svg);
  const flash = el('rect', { width: 1080, height: 1920, fill: '#000', opacity: 0 }, svg);

  /* ---------- per frame ---------- */
  const NIGHT_LIGHT = [['#FFE7C4', 0.0, 0.9], ['#FFDDB0', 0.02, 0.95], ['#FFEAD0', 0.03, 1.0], ['#FFE8C8', 0.06, 1.1]];
  window.renderAt = t => {
    const n = nightAt(t), NL = NIGHT_LIGHT[n];
    set(houseLight, { opacity: f1(NL[1] + (n === 3 ? 0.03 * Math.exp(-(t - FULL) / 1.2) : 0)) });
    set(houseDark, { opacity: (n === 3 ? 0.75 : 1).toFixed(2) });
    // performer
    const feet = feetAt(t), stepBob = t > 12 && t < 12.85 ? -8 * Math.abs(Math.sin((t - 12) / 0.42 * Math.PI)) : 0;
    const bowAway = sm(t, 12.95, 0.35) * (1 - sm(t, 13.35, 0.3));                 // starts a bow to the house...
    const turn = sm(t, 13.7, 0.55);                                                  // ...then turns to the aisle seat
    const bowSide = sm(t, 15.3, 0.9) * 0.62 * (1 - sm(t, 17.15, 0.75) * 0.92);       // a deliberate bow to the supporter
    const heart = sm(t, 14.65, 0.5);
    const look = [lerp(0, -0.6, sm(t, 13.8, 0.5)), lerp(0, 0.9, sm(t, 13.9, 0.5))];
    const nod = n < 3 ? 0.06 * Math.sin(Math.PI * pr(t, [1.2, 3.6, 5.6][n] || 0, 0.9)) : 0;
    const ps = 1.22 * (1 - (1590 - L2(feet[0], feet[1], 0.5)[1]) * 0.0008);
    const info = drawPerformer({ s: ps, feet, turn, bowAway: Math.max(bowAway, nod), bowSide, heart, look, lean: 0, bob: stepBob });
    set(pool, { cx: f1(info.feetMid[0] - 10), cy: f1(info.feetMid[1] - 6), opacity: f1(n === 3 ? 1 : 0.85) });
    // house
    persons.forEach(p => {
      const on = present(p.s, n); p.pg.style.display = on ? '' : 'none'; p.empty.style.display = on ? 'none' : '';
      if (!on) return;
      const k = p.k, x = p.x, chestY = p.hy + 52 * k;
      let [c0, c1] = clapWin(p, n); const f = p.sup ? 2.9 : p.f;
      const up = sm(t, c0 - 0.3, 0.3) * (1 - sm(t, c1, 0.4));
      const amp = clapAmp(p, t), gap = (5 + 15 * Math.abs(Math.sin(Math.PI * f * (t - c0)))) * k * amp * (t >= c0 && t < c1 ? 1 : 0.6);
      const rest = [[x - 22 * k, p.y + 108 * k], [x + 22 * k, p.y + 108 * k]];
      const clapY = chestY - 6 * k * up;
      let hl = L2(rest[0], [x - gap - 7 * k, clapY], up), hrr = L2(rest[1], [x + gap + 7 * k, clapY], up);
      // supporter: stops clapping when the performer turns, then a hand over the heart
      let turnHead = p.turnBase * 0.4, gazeY = 0;
      if (p.sup) {
        const heartS = sm(t, 15.55, 0.55);
        const restB = [[x - 20 * k, p.y + 108 * k], [x + 20 * k, p.y + 108 * k]];
        if (t >= 14.25) { const dn = sm(t, 14.25, 0.4); hl = L2(hl, restB[0], dn); hrr = L2(hrr, restB[1], dn); }
        hl = L2(hl, [x + 16 * k, chestY - 4 * k], heartS);                   // their right hand (screen left) to their heart
        turnHead = lerp(0.35, 0.6, sm(t, 13.8, 0.5)); gazeY = lerp(-0.2, -0.6, sm(t, 13.8, 0.5));   // looking up at the performer
      } else if (n === 3 && near(p.s)) {
        const tt = sm(t, 15.25 + hash(p.s.id, 20) * 0.35, 0.5);
        turnHead = lerp(turnHead, p.x < SUP.x ? 1.1 : -1.1, tt);              // neighbours turn to look at the supporter
        if (p.s.r === 1) gazeY = 0.5 * tt;
      }
      // arms from elbows
      const elL = [x - p.W * 0.42, chestY + 30 * k], elR = [x + p.W * 0.42, chestY + 30 * k];
      set(p.armL, { d: `M ${P(...elL)} L ${P(...hl)}` }); set(p.armR, { d: `M ${P(...elR)} L ${P(...hrr)}` });
      set(p.hL, { cx: f1(hl[0]), cy: f1(hl[1]) }); set(p.hR, { cx: f1(hrr[0]), cy: f1(hrr[1]) });
      // head turn: face slides, hair stays slightly behind
      const hx = x + turnHead * 4 * k, fx = x + turnHead * 7 * k;
      const [b, fr] = p.hairPaths(hx); set(p.back, { d: b }); set(p.front, { d: fr });
      set(p.face, { cx: f1(fx) });
      const ex = fx + turnHead * 6 * k, ey = p.hcy + 2 * k + gazeY * 3 * k;
      set(p.eyes[0], { cx: f1(ex - 8 * k), cy: f1(ey) }); set(p.eyes[1], { cx: f1(ex + 8 * k), cy: f1(ey) });
      p.eyes.forEach(e => e.style.display = k > 0.6 ? '' : 'none');
    });
    // hard cuts between nights get a 2-frame dip so they read as different nights
    const dip = [CUT2, CUT3].reduce((m, c) => Math.max(m, t >= c && t < c + 0.07 ? 0.85 : 0), 0);
    set(flash, { opacity: dip });
    set(tFirst, { opacity: (sm(t, 0.15, 0.3) * (1 - sm(t, 2.5, 0.4))).toFixed(3) });
    set(tFinal, { opacity: sm(t, 19.2, 0.6).toFixed(3), transform: `translate(0 ${f1(8 * (1 - sm(t, 19.2, 0.6)))})` });
  };
  window.CONT = { SUP: { x: SUP.x, y: SUP.y, r: SUP.r, side: SUP.side, i: SUP.i }, count: n => persons.filter(p => present(p.s, n)).length };
  const fit = () => textG.querySelectorAll('text').forEach(e => { const w = e.getComputedTextLength(); if (w > 960) e.setAttribute('font-size', f1(+e.getAttribute('font-size') * 960 / w)); });
  window.ready = (async () => { try { await document.fonts.load('900 84px Nunito'); } catch (e) {} await document.fonts.ready; fit(); window.renderAt(0); })();
})();
