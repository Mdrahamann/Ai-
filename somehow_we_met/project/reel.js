/* SOMEHOW, WE MET. — 14 s vertical reel. Pure function of time: window.renderAt(t).
   Two glowing dots draw two real lines in graph space:
     amber  y = x        from (0, 0) to (2, 2)
     rose   y = -x + 4   from (4, 0) to (2, 2)
   Graph -> screen: X = 540 + (x - 2) * S,  Y = 960 - (y - 2) * S   (the crossing sits at the frame centre). */
(() => {
  const NS = 'http://www.w3.org/2000/svg', svg = document.getElementById('art');
  const el = (tag, a = {}, parent) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); if (parent) parent.appendChild(e); return e; };
  const set = (e, a) => { for (const k in a) e.setAttribute(k, a[k]); };
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, u) => a + (b - a) * u;
  const pr = (t, a, d) => clamp((t - a) / d), ss = u => u * u * (3 - 2 * u), sm = (t, a, d) => ss(pr(t, a, d));
  const f1 = v => (+v).toFixed(1);
  const mix = (c1, c2, u) => { const a = c1.match(/\w\w/g).map(h => parseInt(h, 16)), b = c2.match(/\w\w/g).map(h => parseInt(h, 16)); return '#' + a.map((v, i) => Math.round(lerp(v, b[i], u)).toString(16).padStart(2, '0')).join(''); };

  const DUR = 14, MEET = 5.5;
  const S = 215, G = (x, y) => [540 + (x - 2) * S, 960 - (y - 2) * S];
  const AMBER = '#FFB443', ROSE = '#FF6F98', WARM = '#FFD7A6';
  // the two equations -- every on-screen position of each dot is computed from these
  const amberY = x => x, roseY = x => -x + 4;
  const solve = () => { const x = 4 / 2; return [x, amberY(x)]; };   // x = -x + 4  ->  x = 2
  const MP = solve();                                                // (2, 2)

  /* timing: cubic Hermite so both dots are already moving at t = 0, amber leads early, rose catches up, both arrive at MEET */
  const herm = (x, v0, v1) => (-2 * x ** 3 + 3 * x ** 2) + (x ** 3 - 2 * x ** 2 + x) * v0 + (x ** 3 - x ** 2) * v1;
  const U0 = 0.05;
  const prog = (t, v0, v1) => t >= MEET ? 1 : U0 + (1 - U0) * herm(clamp(t / MEET), v0, v1);
  const amberAt = u => { const x = 0 + (MP[0] - 0) * u; return [x, amberY(x)]; };
  const roseAt = u => { const x = 4 + (MP[0] - 4) * u; return [x, roseY(x)]; };

  /* ---------- defs ---------- */
  const defs = el('defs', {}, svg);
  const rg = (id, stops, extra = {}) => { const g = el('radialGradient', { id, ...extra }, defs); stops.forEach(([o, c, op = 1]) => el('stop', { offset: o, 'stop-color': c, 'stop-opacity': op }, g)); };
  rg('gBg', [[0, '#16285A'], [0.55, '#0E1B3D'], [1, '#070E22']], { cx: '0.5', cy: '0.5', r: '0.75' });
  rg('gGlow', [[0, '#FFFFFF', 1], [0.25, '#FFFFFF', 0.55], [1, '#FFFFFF', 0]]);
  [['b4', 4], ['b8', 8], ['b16', 16], ['b30', 30]].forEach(([id, s]) => { const f = el('filter', { id, x: '-100%', y: '-100%', width: '300%', height: '300%' }, defs); el('feGaussianBlur', { stdDeviation: s }, f); });
  const tf = el('filter', { id: 'tsh', x: '-20%', y: '-40%', width: '140%', height: '180%' }, defs); el('feDropShadow', { dx: 0, dy: 3, stdDeviation: 6, 'flood-color': '#030714', 'flood-opacity': 0.8 }, tf);

  /* ---------- layers ---------- */
  el('rect', { width: 1080, height: 1920, fill: 'url(#gBg)' }, svg);
  // a few very faint, fixed specks for depth (no axes, no grid)
  const specks = el('g', { opacity: 0.5 }, svg);
  for (let i = 0; i < 46; i++) { const h = k => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
    el('circle', { cx: f1(h(1) * 1080), cy: f1(h(2) * 1920), r: f1(0.8 + h(3) * 1.6), fill: '#C9D6FF', opacity: f1(0.12 + h(4) * 0.25) }, specks); }
  const trailGlow = el('g', { filter: 'url(#b8)', opacity: 0.55 }, svg), trails = el('g', {}, svg), pulses = el('g', {}, svg), dots = el('g', {}, svg), labels = el('g', {}, svg), texts = el('g', {}, svg);

  const mkTrail = c => ({ glow: el('line', { stroke: c, 'stroke-width': 16, 'stroke-linecap': 'round' }, trailGlow), line: el('line', { stroke: c, 'stroke-width': 5, 'stroke-linecap': 'round' }, trails) });
  const tA = mkTrail(AMBER), tR = mkTrail(ROSE);
  const mkDot = () => { const g = el('g', {}, dots); return { g, halo: el('circle', { r: 70, fill: AMBER, opacity: 0.35, filter: 'url(#b30)' }, g), mid: el('circle', { r: 22, fill: AMBER, filter: 'url(#b4)' }, g), core: el('circle', { r: 11, fill: '#FFF6E8' }, g) }; };
  const dA = mkDot(), dR = mkDot(), dM = mkDot();
  const ring = el('circle', { fill: 'none', stroke: WARM, 'stroke-width': 4 }, dots), ring2 = el('circle', { fill: 'none', stroke: WARM, 'stroke-width': 3 }, dots);
  const mkPulse = c => ({ glow: el('line', { stroke: '#FFE9CC', 'stroke-width': 22, 'stroke-linecap': 'round', filter: 'url(#b8)' }, pulses), core: el('line', { stroke: '#FFF7EC', 'stroke-width': 7, 'stroke-linecap': 'round' }, pulses) });
  const pA = mkPulse(), pR = mkPulse();

  const txt = (lines, size, y0, gap) => { const g = el('g', { filter: 'url(#tsh)' }, texts); lines.forEach((s, i) => { const e = el('text', { x: 540, y: y0 + i * gap, 'text-anchor': 'middle', 'font-family': 'Nunito', 'font-weight': 900, 'font-size': size, 'letter-spacing': 3, fill: '#FFFFFF' }, g); e.textContent = s; }); return g; };
  const cap1 = txt(['WE STARTED IN', 'DIFFERENT PLACES.'], 80, 330, 100);
  const cap2 = txt(['AND SOMEHOW,', 'WE MET.'], 92, 330, 112);
  const cap3 = txt(['DIFFERENT PATHS.', 'SAME MOMENT.'], 86, 330, 108);

  const lab = (s, c, x, y, rot, size = 58) => { const e = el('text', { x: 0, y: 0, transform: `translate(${f1(x)} ${f1(y)}) rotate(${rot})`, 'text-anchor': 'middle', 'font-family': 'Nunito', 'font-weight': 800, 'font-size': size, fill: c, 'font-style': 'normal' }, labels); e.textContent = s; return e; };
  // labels sit just outside each line, rotated to follow it (midpoint of each drawn segment)
  const la = G(...amberAt(0.5)), lr = G(...roseAt(0.5)), off = 46;
  const labA = lab('y = x', AMBER, la[0] - off * 0.7071, la[1] - off * 0.7071, -45);
  const labR = lab('y = −x + 4', ROSE, lr[0] + off * 0.7071, lr[1] - off * 0.7071, 45);
  const mp = G(...MP), labM = lab('(2, 2)', WARM, mp[0], mp[1] + 118, 0, 60);

  const showDot = (d, p, c, r = 1, op = 1) => { set(d.g, { transform: `translate(${f1(p[0])} ${f1(p[1])}) scale(${r.toFixed(3)})`, opacity: op.toFixed(3) }); set(d.halo, { fill: c }); set(d.mid, { fill: c }); set(d.core, { fill: mix(c.slice(1), 'FFFFFF', 0.75) }); };
  const seg = (o, a, b, op) => { [o.glow, o.line || o.core].forEach(e => set(e, { x1: f1(a[0]), y1: f1(a[1]), x2: f1(b[0]), y2: f1(b[1]) })); if (o.glow) set(o.glow, { opacity: op }); };

  window.renderAt = t => {
    const uA = prog(t, 1.7, 0.3), uR = prog(t, 0.6, 0.3);
    const a = G(...amberAt(uA)), r = G(...roseAt(uR)), sA = G(...amberAt(0)), sR = G(...roseAt(0));
    // trails (always visible once drawn)
    [[tA, sA, a], [tR, sR, r]].forEach(([tr, s, p]) => { set(tr.glow, { x1: f1(s[0]), y1: f1(s[1]), x2: f1(p[0]), y2: f1(p[1]) }); set(tr.line, { x1: f1(s[0]), y1: f1(s[1]), x2: f1(p[0]), y2: f1(p[1]) }); });
    // dots -> blend into one warm point at contact
    const near = sm(t, MEET - 0.35, 0.35), merged = t >= MEET;
    if (!merged) {
      showDot(dA, a, mix(AMBER.slice(1), WARM.slice(1), near * 0.6), 1 + 0.08 * Math.sin(t * 6)); showDot(dR, r, mix(ROSE.slice(1), WARM.slice(1), near * 0.6), 1 + 0.08 * Math.sin(t * 6 + 2));
      dM.g.setAttribute('opacity', 0);
    } else {
      dA.g.setAttribute('opacity', 0); dR.g.setAttribute('opacity', 0);
      const flash = Math.exp(-(t - MEET) / 0.35), breathe = t > 9 ? 0.07 * Math.sin((t - 9) * 2 * Math.PI / 1.6) * sm(t, 9, 0.8) : 0;
      showDot(dM, mp, WARM, 1.25 + 0.9 * flash + breathe, 1);
    }
    // contact ring + slow pulses at the meeting point in the final hold
    const ringAt = (e, t0, dur, rMax, w) => { const u = pr(t, t0, dur); set(e, { cx: mp[0], cy: mp[1], r: f1(20 + rMax * ss(u)), opacity: (u > 0 && u < 1 ? (1 - u) * 0.85 : 0).toFixed(3), 'stroke-width': w }); };
    ringAt(ring, MEET, 1.1, 150, 5);
    if (t > 9.0) { const k = Math.floor((t - 9.0) / 1.6); ringAt(ring2, 9.0 + k * 1.6, 1.5, 85, 3); } else set(ring2, { opacity: 0 });
    // one soft pulse travelling from the meeting point back along both trails
    const pu = pr(t, MEET + 0.05, 1.5), pop = pu > 0 && pu < 1 ? Math.sin(Math.PI * pu) : 0;
    [[pA, amberAt], [pR, roseAt]].forEach(([p, at]) => {
      const c = 1 - ss(pu), h = 0.11, b0 = G(...at(clamp(c + h))), b1 = G(...at(clamp(c - h)));
      seg(p, b0, b1, pop.toFixed(3)); p.core.setAttribute('opacity', (pop * 0.95).toFixed(3));
    });
    // captions
    const o1 = t >= MEET ? 0 : 1 - 0.5 * sm(t, MEET - 0.1, 0.1), o2 = (t >= MEET ? 0.75 + 0.25 * sm(t, MEET, 0.12) : 0) * (1 - sm(t, 8.0, 0.35)), o3 = sm(t, 8.35, 0.5);
    set(cap1, { opacity: o1.toFixed(3) }); set(cap2, { opacity: o2.toFixed(3), transform: `translate(0 ${f1(10 * (1 - sm(t, MEET, 0.25)))})` }); set(cap3, { opacity: o3.toFixed(3), transform: `translate(0 ${f1(12 * (1 - sm(t, 8.35, 0.5)))})` });
    // quiet math reveal
    set(labA, { opacity: sm(t, 8.6, 0.8).toFixed(3) }); set(labR, { opacity: sm(t, 9.0, 0.8).toFixed(3) }); set(labM, { opacity: sm(t, 9.4, 0.8).toFixed(3) });
  };
  window.MATH = { amberY, roseY, MP, G, amberAt, roseAt, prog, MEET, S };
  window.ready = (async () => { try { await document.fonts.load('900 80px Nunito'); } catch (e) {} await document.fonts.ready; window.renderAt(0); })();
})();
