/* MEET ME HALFWAY. — 13 s vertical reel. Pure function of time: window.renderAt(t).
   Two stacked panels show the same gap: identical dots, starting positions and distance.
   Top: only the gold dot moves. Bottom: gold moves, then ivory moves too, and they touch at the midpoint. */
(() => {
  const NS = 'http://www.w3.org/2000/svg', svg = document.getElementById('art');
  const el = (tag, a = {}, parent) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); if (parent) parent.appendChild(e); return e; };
  const set = (e, a) => { for (const k in a) e.setAttribute(k, a[k]); };
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, u) => a + (b - a) * u;
  const pr = (t, a, d) => clamp((t - a) / d), ss = u => u * u * (3 - 2 * u), sm = (t, a, d) => ss(pr(t, a, d));
  const f1 = v => (+v).toFixed(1);
  const herm = (x, v0, v1) => (-2 * x ** 3 + 3 * x ** 2) + (x ** 3 - 2 * x ** 2 + x) * v0 + (x ** 3 - x ** 2) * v1;

  const DUR = 13;
  const GOLD = '#C9A24E', IVORY = '#EFE6D3', TEXT = '#F6EEDF', R = 24;
  const X0 = 150, X1 = 930, MID = (X0 + X1) / 2;          // identical in both panels
  const PANELS = [{ y: 860, label: 'ONE PERSON TRYING.' }, { y: 1320, label: 'BOTH PEOPLE TRYING.' }];
  const GOLD_STOP = 3.4, IVORY_GO = 5.0, CONTACT = 7.6;     // contact lands exactly on frame 228

  // gold: already moving on frame 1, eases to a stop with its leading edge on the midpoint
  const goldX = t => { const u = t >= GOLD_STOP ? 1 : 0.025 + 0.975 * herm(clamp(t / GOLD_STOP), 0.75, 0); return lerp(X0, MID - R, u); };
  // bottom ivory: waits, then travels until its edge touches the gold dot's edge at the midpoint
  const ivoryX = t => { const u = t <= IVORY_GO ? 0 : t >= CONTACT ? 1 : herm(pr(t, IVORY_GO, CONTACT - IVORY_GO), 0, 0.55); return lerp(X1, MID + R, u); };

  /* ---------- defs ---------- */
  const defs = el('defs', {}, svg);
  const g = el('radialGradient', { id: 'gBg', cx: '0.5', cy: '0.45', r: '0.8' }, defs);
  [[0, '#2A2520'], [0.6, '#1F1B17'], [1, '#141210']].forEach(([o, c]) => el('stop', { offset: o, 'stop-color': c }, g));
  const lg = el('linearGradient', { id: 'gJoin', x1: X0, x2: X1, y1: 0, y2: 0, gradientUnits: 'userSpaceOnUse' }, defs);
  [[0, GOLD], [0.5, '#E6CC92'], [1, IVORY]].forEach(([o, c]) => el('stop', { offset: o, 'stop-color': c }, lg));
  const grain = el('filter', { id: 'grain', x: 0, y: 0, width: '100%', height: '100%' }, defs);
  el('feTurbulence', { type: 'fractalNoise', baseFrequency: 0.9, numOctaves: 2, seed: 7, result: 'n' }, grain);
  el('feColorMatrix', { type: 'matrix', values: '0 0 0 0 1  0 0 0 0 0.92  0 0 0 0 0.8  0 0 0 0.07 0' }, grain);
  [['b3', 3], ['b10', 10], ['b22', 22]].forEach(([id, s]) => { const f = el('filter', { id, x: '-200%', y: '-200%', width: '500%', height: '500%' }, defs); el('feGaussianBlur', { stdDeviation: s }, f); });

  /* ---------- static layers ---------- */
  el('rect', { width: 1080, height: 1920, fill: 'url(#gBg)' }, svg);
  el('rect', { width: 1080, height: 1920, filter: 'url(#grain)' }, svg);   // a little paper-like texture (static)

  const txt = (parent, lines, size, y0, gap, weight = 900, fill = TEXT, ls = 2) => { const gg = el('g', {}, parent); lines.forEach((s, i) => { const e = el('text', { x: 540, y: y0 + i * gap, 'text-anchor': 'middle', 'font-family': 'Nunito', 'font-weight': weight, 'font-size': size, 'letter-spacing': ls, fill }, gg); e.textContent = s; }); return gg; };
  const head1 = txt(svg, ['MEET ME HALFWAY.'], 88, 420, 0);
  const head2 = txt(svg, ['I JUST WANTED YOU', 'TO TAKE A STEP, TOO.'], 74, 330, 96);

  const P = PANELS.map((p, i) => {
    const grp = el('g', {}, svg);
    const label = txt(grp, [p.label], 50, p.y - 110, 0, 800, TEXT, 4);
    el('line', { x1: X0, x2: X1, y1: p.y, y2: p.y, stroke: TEXT, 'stroke-width': 2, opacity: 0.16 }, grp);   // the guide line
    const trailG = el('line', { y1: p.y, y2: p.y, stroke: GOLD, 'stroke-width': 5, 'stroke-linecap': 'round' }, grp);
    const trailI = el('line', { y1: p.y, y2: p.y, stroke: IVORY, 'stroke-width': 5, 'stroke-linecap': 'round', opacity: 0 }, grp);
    const joined = el('line', { x1: X0, x2: X1, y1: p.y, y2: p.y, stroke: 'url(#gJoin)', 'stroke-width': 5, 'stroke-linecap': 'round', opacity: 0 }, grp);
    const glow = el('circle', { cx: MID, cy: p.y, r: 46, fill: '#F2D9A0', opacity: 0, filter: 'url(#b22)' }, grp);
    const ring = el('circle', { cx: MID, cy: p.y, fill: 'none', stroke: '#F2DDB0', 'stroke-width': 3, opacity: 0 }, grp);
    const dot = (c) => { const d = el('g', {}, grp); el('circle', { r: R + 10, fill: c, opacity: 0.22, filter: 'url(#b10)' }, d); el('circle', { r: R, fill: c }, d); return d; };
    const dG = dot(GOLD), dI = dot(IVORY);
    return { ...p, grp, label, trailG, trailI, joined, glow, ring, dG, dI, both: i === 1 };
  });

  window.renderAt = t => {
    const gx = goldX(t);
    // headline swap at 8.5 s
    set(head1, { opacity: (1 - sm(t, 8.5, 0.35)).toFixed(3) });
    set(head2, { opacity: sm(t, 8.7, 0.5).toFixed(3), transform: `translate(0 ${f1(10 * (1 - sm(t, 8.7, 0.5)))})` });
    P.forEach(p => {
      set(p.label, { opacity: sm(t, 1.5, 0.4).toFixed(3) });
      const ix = p.both ? ivoryX(t) : X1, joinedNow = p.both && t >= CONTACT;
      set(p.trailG, { x1: X0, x2: f1(gx), opacity: joinedNow ? 0 : 1 });
      set(p.trailI, { x1: X1, x2: f1(ix), opacity: p.both && t > IVORY_GO && !joinedNow ? 1 : 0 });
      set(p.joined, { opacity: joinedNow ? 1 : 0, 'stroke-width': joinedNow ? f1(5 + 2 * Math.exp(-(t - CONTACT) / 0.5)) : 5 });
      set(p.dG, { transform: `translate(${f1(gx)} ${p.y})` });
      set(p.dI, { transform: `translate(${f1(ix)} ${p.y})` });
      if (p.both) {
        const k = t - CONTACT, pulse = k >= 0 && k < 1.3 ? k / 1.3 : -1;
        set(p.ring, { r: f1(R + 120 * ss(Math.max(0, pulse))), opacity: (pulse >= 0 ? 0.8 * (1 - pulse) : 0).toFixed(3) });
        // contact glow: a soft flash that settles into a small steady glow
        set(p.glow, { opacity: (k >= 0 ? 0.55 + 0.4 * Math.exp(-k / 0.6) : 0).toFixed(3), r: f1(k >= 0 ? 34 + 26 * Math.exp(-k / 0.6) : 34) });
      }
    });
  };
  window.TIMING = { GOLD_STOP, IVORY_GO, CONTACT, MID, R, goldX, ivoryX };
  window.ready = (async () => { try { await document.fonts.load('900 88px Nunito'); } catch (e) {} await document.fonts.ready; window.renderAt(0); })();
})();
