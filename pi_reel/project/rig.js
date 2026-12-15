/* Chalk rig v2: easing, tracks, foot tracks (planted by construction), jointed figure with IK, facing direction `dir` (continuous, so a turn is
   a smooth squash through 0), size factor `k` (depth scaling without moving planted feet), hair/skirt silhouettes, open/closed hands. */
window.Rig = (function () {
  const C = { ink: '#F5EFE0', inkFar: '#D4CDBB', dark: '#233140', coral: '#E4766B', coralL: '#F4B9A8', coralD: '#B6524F', amber: '#FFC36B' };
  const NS = 'http://www.w3.org/2000/svg';
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, x) => a + (b - a) * x, pr = (t, a, d) => clamp((t - a) / d);
  const eo = x => 1 - Math.pow(1 - x, 3), ss = x => x * x * (3 - 2 * x), rad = d => d * Math.PI / 180;
  function el(tag, attrs, parent) { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); (parent || document.getElementById('art')).appendChild(e); return e; }
  const lerpV = (a, b, x) => Array.isArray(a) ? a.map((v, i) => lerp(v, b[i], x)) : lerp(a, b, x);
  function track(keys, ease) {
    return t => { if (t <= keys[0][0]) return keys[0][1];
      for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) { const a = keys[i - 1], b = keys[i], u = (t - a[0]) / Math.max(1e-9, b[0] - a[0]); return lerpV(a[1], b[1], (b[2] || ease || ss)(u)); }
      return keys[keys.length - 1][1]; };
  }
  /* footTrack keys [t,[x,y],lift,kind]: differing endpoints = swing ending at the key time, equal = planted exactly. Heel-lift / clearance / heel-strike pitch included. */
  function footTrack(keys) {
    const f = t => {
      if (t <= keys[0][0]) return { x: keys[0][1][0], y: keys[0][1][1], by: keys[0][1][1], air: 0, pitch: 0 };
      for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) {
        const a = keys[i - 1], b = keys[i], u = clamp((t - a[0]) / (b[0] - a[0])), mv = a[1][0] !== b[1][0] || a[1][1] !== b[1][1], e = ss(u), lift = mv ? (b[2] || 0) : 0;
        const by = lerp(a[1][1], b[1][1], mv ? e : 0);
        const pitch = mv ? Math.min(1, lift / 14) * 30 * ss(clamp(u / 0.25)) * (1 - ss(clamp((u - 0.25) / 0.3))) - 13 * Math.sin(Math.PI * clamp((u - 0.62) / 0.38)) : 0;
        return { x: lerp(a[1][0], b[1][0], mv ? e : 0), y: by - lift * Math.sin(Math.PI * u), by, air: mv && u > 0 && u < 1 ? 1 : 0, pitch };
      }
      const l = keys[keys.length - 1][1]; return { x: l[0], y: l[1], by: l[1], air: 0, pitch: 0 };
    };
    f.events = keys.filter((k, i) => i > 0 && (keys[i - 1][1][0] !== k[1][0] || keys[i - 1][1][1] !== k[1][1])).map(k => ({ t: k[0], kind: k[3] || 'step', x: k[1][0], y: k[1][1] }));
    return f;
  }
  function ik(px, py, tx, ty, a, b, d) {   // two-bone IK; the bend side is mirrored continuously by d (+1 / -1), straight leg at d = 0
    const dx = tx - px, dy = ty - py, dist = Math.hypot(dx, dy), dd = Math.min(a + b - 0.05, Math.max(Math.abs(a - b) + 0.05, dist)), th = Math.atan2(dy, dx);
    const al = Math.acos(clamp((a * a + dd * dd - b * b) / (2 * a * dd), -1, 1));
    const jx = px + a * Math.cos(th + al), jy = py + a * Math.sin(th + al), cx = px + a * Math.cos(al) * Math.cos(th), cy = py + a * Math.cos(al) * Math.sin(th);
    return { j: [cx + d * (jx - cx), cy + d * (jy - cy)], e: [px + dd * Math.cos(th), py + dd * Math.sin(th)], err: Math.max(0, dist - (a + b - 0.05)) };
  }
  const THIGH = 64, SHIN = 64, TORSO = 96, NECK = 12, HEADR = 22, UARM = 58, FARM = 58;
  function Figure(parent, o) {
    o = o || {}; const g = el('g', {}, parent), far = el('g', {}, g), mid = el('g', {}, g), near = el('g', {}, g);
    const pl = (p, col) => el('polyline', { fill: 'none', stroke: col, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, p);
    const dot = (p, col) => el('circle', { fill: col }, p);
    const part = (p, col) => ({ leg: pl(p, col), foot: pl(p, col), arm: pl(p, col), kj: dot(p, col), ej: dot(p, col), hand: dot(p, col), fing: [0, 1, 2].map(() => el('line', { stroke: col, 'stroke-linecap': 'round' }, p)) });
    const F = part(far, C.inkFar), N = part(near, C.ink);
    let skirt = null; if (o.skirt) skirt = el('path', { fill: C.inkFar, stroke: C.ink, 'stroke-linejoin': 'round', opacity: 0.96 }, mid);
    const torso = pl(mid, C.ink), neck = pl(mid, C.ink), pelvis = dot(mid, C.ink);
    const headG = el('g', {}, mid), headC = el('circle', { r: HEADR, fill: C.ink }, headG);
    let hair = [];
    if (o.hair === 'man') hair = [['M-7 -19 L-13 -32', 5], ['M1 -21 L0 -35', 5], ['M9 -19 L17 -30', 5], ['M-14 -12 L-25 -20', 5]].map(([d, w]) => el('path', { d, stroke: C.ink, 'stroke-width': w, 'stroke-linecap': 'round', fill: 'none' }, headG));
    let pony = null; if (o.hair === 'woman') { pony = el('path', { fill: 'none', stroke: C.ink, 'stroke-width': 7.5, 'stroke-linecap': 'round' }, headG); hair = [el('path', { d: 'M-4 -21 Q8 -26 17 -14', stroke: C.ink, 'stroke-width': 5, fill: 'none', 'stroke-linecap': 'round' }, headG)]; }
    const eye = el('ellipse', { rx: 2.9, ry: 3.2, fill: C.dark }, headG), brow = el('line', { stroke: C.dark, 'stroke-width': 2.6, 'stroke-linecap': 'round' }, headG), mouth = el('path', { fill: 'none', stroke: C.dark, 'stroke-width': 2.4, 'stroke-linecap': 'round' }, headG);
    const pts = a => a.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');
    function update(S) {
      const k = S.k || 1, d = S.dir === undefined ? 1 : S.dir, sw = (S.sw || 8) * k, hip = S.hip, lr = rad(S.lean), hr = rad(S.lean + S.tilt), tw = o.torsoW || 1;
      const top = [hip[0] + d * k * TORSO * Math.sin(lr), hip[1] - k * TORSO * Math.cos(lr)];
      const shoulder = [hip[0] + d * k * (TORSO - 8) * Math.sin(lr), hip[1] - k * (TORSO - 8) * Math.cos(lr)];
      const hc = [top[0] + d * k * (NECK + HEADR) * Math.sin(hr), top[1] - k * (NECK + HEADR) * Math.cos(hr)];
      const set = (e, w) => e.setAttribute('stroke-width', w.toFixed(2));
      torso.setAttribute('points', pts([hip, top])); set(torso, sw * 1.12 * tw); neck.setAttribute('points', pts([top, [top[0] + d * k * NECK * 1.3 * Math.sin(hr), top[1] - k * NECK * 1.3 * Math.cos(hr)]])); set(neck, sw * 0.85);
      pelvis.setAttribute('cx', hip[0]); pelvis.setAttribute('cy', hip[1]); pelvis.setAttribute('r', (sw * 0.9 * tw).toFixed(2));
      headG.setAttribute('transform', `translate(${hc[0].toFixed(2)} ${hc[1].toFixed(2)}) rotate(${(d * (S.lean + S.tilt)).toFixed(2)}) scale(${(d * k).toFixed(3)} ${k})`);
      if (pony) { const sway = S.pony || 0, ex = -30 - 5 * sway; pony.setAttribute('d', `M-17 -4 Q${(-36 - 7 * sway).toFixed(1)} 4 ${ex.toFixed(1)} ${(24 - Math.abs(sway) * 2).toFixed(1)}`); }
      const fc = S.face || {}, look = fc.look === undefined ? 1 : fc.look, sg = look >= 0 ? 1 : -1, ex = 9.5 * look, op = fc.eye === undefined ? 1 : fc.eye, bw = fc.brow || 0, mc = fc.mouth === undefined ? 0 : fc.mouth;
      eye.setAttribute('cx', ex.toFixed(2)); eye.setAttribute('cy', -2); eye.setAttribute('ry', Math.max(0.5, 3.2 * op).toFixed(2));
      brow.setAttribute('x1', ex - sg * 6); brow.setAttribute('x2', ex + sg * 6); brow.setAttribute('y1', (-11 + 5 * Math.sin(rad(bw))).toFixed(2)); brow.setAttribute('y2', (-11 - 5 * Math.sin(rad(bw))).toFixed(2));
      const mx = 11.5 * look; mouth.setAttribute('d', `M${(mx - 6).toFixed(2)} 10 Q${mx.toFixed(2)} ${(10 + 6 * mc).toFixed(2)} ${(mx + 6).toFixed(2)} 10`);
      const out = { err: {}, shoulder, hip, head: hc, top };
      const leg = (P, ft, name) => { const r = ik(hip[0], hip[1], ft.x, ft.y - 4.5 * k, THIGH * k, SHIN * k, d), p = rad(ft.pitch || 0);
        P.leg.setAttribute('points', pts([hip, r.j, r.e])); set(P.leg, sw); P.foot.setAttribute('points', pts([r.e, [r.e[0] + d * 17 * k * Math.cos(p), r.e[1] + 17 * k * Math.sin(p)]])); set(P.foot, sw);
        P.kj.setAttribute('cx', r.j[0]); P.kj.setAttribute('cy', r.j[1]); P.kj.setAttribute('r', (sw * 0.55).toFixed(2)); out['knee' + name] = r.j; out['ankle' + name] = r.e;
        out.err['foot' + name] = Math.hypot(r.e[0] - ft.x, r.e[1] - (ft.y - 4.5 * k)) * (ft.air ? 0 : 1); };
      leg(F, S.footF, 'F'); leg(N, S.footN, 'N');
      const arm = (P, sp, name) => { let e, el_;
        const fk = a => { const x1 = shoulder[0] + d * UARM * k * Math.sin(rad(a[0])), y1 = shoulder[1] + UARM * k * Math.cos(rad(a[0])); return { j: [x1, y1], e: [x1 + d * FARM * k * Math.sin(rad(a[1])), y1 + FARM * k * Math.cos(rad(a[1]))] }; };
        const w = sp.t ? (sp.w === undefined ? 1 : sp.w) : 0;
        if (w > 0) { const base = fk(sp.a || [4, 16]).e; const tg = [lerp(base[0], sp.t[0], w), lerp(base[1], sp.t[1], w)]; const r = ik(shoulder[0], shoulder[1], tg[0], tg[1], UARM * k, FARM * k, d); el_ = r.j; e = r.e; out.err['hand' + name] = w > 0.99 ? Math.hypot(e[0] - sp.t[0], e[1] - sp.t[1]) : 0; }
        else { const r = fk(sp.a || [4, 16]); el_ = r.j; e = r.e; out.err['hand' + name] = 0; }
        P.arm.setAttribute('points', pts([shoulder, el_, e])); set(P.arm, sw); P.ej.setAttribute('cx', el_[0]); P.ej.setAttribute('cy', el_[1]); P.ej.setAttribute('r', (sw * 0.52).toFixed(2));
        const open = sp.open || 0; P.hand.setAttribute('cx', e[0]); P.hand.setAttribute('cy', e[1]); P.hand.setAttribute('r', (sw * (0.78 - 0.18 * open)).toFixed(2));
        const dirv = [e[0] - el_[0], e[1] - el_[1]], ang = Math.atan2(dirv[1], dirv[0]);
        P.fing.forEach((f, i) => { const a = ang + (i - 1) * 0.5 * open, L = 15 * k * open; f.setAttribute('x1', e[0]); f.setAttribute('y1', e[1]); f.setAttribute('x2', (e[0] + L * Math.cos(a)).toFixed(2)); f.setAttribute('y2', (e[1] + L * Math.sin(a)).toFixed(2)); set(f, sw * 0.42); f.setAttribute('opacity', open > 0.04 ? 1 : 0); });
        out['hand' + name] = e; out['elbow' + name] = el_; };
      arm(F, S.armF(out), 'F'); arm(N, S.armN(out), 'N');
      if (skirt) { const up = [d * Math.sin(lr), -Math.cos(lr)], wst = [hip[0] + up[0] * 30 * k, hip[1] + up[1] * 30 * k], hy = hip[1] + 40 * k, hw = 24 * k;
        skirt.setAttribute('d', `M${(wst[0] - 6 * k).toFixed(1)} ${wst[1].toFixed(1)} L${(hip[0] - hw).toFixed(1)} ${hy.toFixed(1)} Q${hip[0].toFixed(1)} ${(hy + 7 * k).toFixed(1)} ${(hip[0] + hw).toFixed(1)} ${hy.toFixed(1)} L${(wst[0] + 6 * k).toFixed(1)} ${wst[1].toFixed(1)} Z`); set(skirt, sw * 0.4); }
      return out;
    }
    return { g, far, mid, near, update };
  }
  return { C, el, clamp, lerp, pr, eo, ss, track, footTrack, Figure, ik, rad, THIGH, SHIN, TORSO, UARM, FARM };
})();
