/* Procedural chalk rig: easing, keyframe tracks, foot tracks (planted by construction), jointed figure with two-bone IK + simple face.
   Side view, figure faces +x, screen y points down (world ground is y = 0, up is negative). Reports IK reach errors for QC. */
window.Rig = (function () {
  const C = { ink: '#F4EFE1', inkFar: '#D2CCBB', dark: '#25282A', orange: '#D27A3C', orangeD: '#99512A', orangeL: '#EDA766' };
  const NS = 'http://www.w3.org/2000/svg';
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, x) => a + (b - a) * x, pr = (t, a, d) => clamp((t - a) / d);
  const eo = x => 1 - Math.pow(1 - x, 3), eio = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2, ss = x => x * x * (3 - 2 * x);
  function el(tag, attrs, parent) { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); (parent || document.getElementById('art')).appendChild(e); return e; }
  const lerpV = (a, b, x) => Array.isArray(a) ? a.map((v, i) => lerp(v, b[i], x)) : lerp(a, b, x);
  function track(keys, ease) {   // keys: [[t, value, optionalEase], ...]
    return t => { if (t <= keys[0][0]) return keys[0][1];
      for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) { const a = keys[i - 1], b = keys[i]; const u = (t - a[0]) / Math.max(1e-9, b[0] - a[0]); return lerpV(a[1], b[1], (b[2] || ease || ss)(u)); }
      return keys[keys.length - 1][1]; };
  }
  /* footTrack keys: [t, [x,y], lift, kind]. A segment whose endpoints differ is a swing that ends at its key time; equal endpoints = planted (exactly fixed).
     A swing has heel-lift / toe-down at take-off, clearance mid-swing and a toe-up heel strike at landing (pitch in degrees, +toe down). */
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
  function ik(px, py, tx, ty, a, b, s) {
    const dx = tx - px, dy = ty - py, d = Math.hypot(dx, dy), dd = Math.min(a + b - 0.05, Math.max(Math.abs(a - b) + 0.05, d)), th = Math.atan2(dy, dx);
    const al = Math.acos(clamp((a * a + dd * dd - b * b) / (2 * a * dd), -1, 1));
    return { j: [px + a * Math.cos(th + s * al), py + a * Math.sin(th + s * al)], e: [px + dd * Math.cos(th), py + dd * Math.sin(th)], err: Math.max(0, d - (a + b - 0.05)) };
  }
  const THIGH = 64, SHIN = 64, TORSO = 96, NECK = 12, HEADR = 22, UARM = 58, FARM = 58, W = 8, rad = d => d * Math.PI / 180;
  function Figure(parent) {
    const g = el('g', {}, parent), far = el('g', {}, g), mid = el('g', {}, g), near = el('g', {}, g);
    const pl = (p, w, col) => el('polyline', { fill: 'none', stroke: col, 'stroke-width': w || W, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, p);
    const dot = (p, r, col) => el('circle', { r: r || 6, fill: col }, p);
    const part = (p, col) => ({ leg: pl(p, W, col), foot: pl(p, W, col), arm: pl(p, W, col), kj: dot(p, 4.4, col), ej: dot(p, 4.2, col), hand: dot(p, 6.2, col) });
    const F = part(far, C.inkFar), N = part(near, C.ink);
    const torso = pl(mid, W + 1, C.ink), neck = pl(mid, 7, C.ink), pelvis = dot(mid, 7, C.ink);
    const headG = el('g', {}, mid); el('circle', { r: HEADR, fill: C.ink }, headG);
    const eye = el('ellipse', { rx: 2.9, ry: 3.2, fill: C.dark }, headG), brow = el('line', { stroke: C.dark, 'stroke-width': 2.6, 'stroke-linecap': 'round' }, headG), mouth = el('path', { fill: 'none', stroke: C.dark, 'stroke-width': 2.4, 'stroke-linecap': 'round' }, headG);
    const pts = a => a.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');
    function update(S) {
      const hip = S.hip, lr = rad(S.lean), hr = rad(S.lean + S.tilt);
      const top = [hip[0] + TORSO * Math.sin(lr), hip[1] - TORSO * Math.cos(lr)];
      const shoulder = [hip[0] + (TORSO - 8) * Math.sin(lr), hip[1] - (TORSO - 8) * Math.cos(lr)];
      const hc = [top[0] + (NECK + HEADR) * Math.sin(hr), top[1] - (NECK + HEADR) * Math.cos(hr)];
      torso.setAttribute('points', pts([hip, top])); neck.setAttribute('points', pts([top, [top[0] + NECK * 1.3 * Math.sin(hr), top[1] - NECK * 1.3 * Math.cos(hr)]]));
      pelvis.setAttribute('cx', hip[0]); pelvis.setAttribute('cy', hip[1]);
      headG.setAttribute('transform', `translate(${hc[0].toFixed(2)} ${hc[1].toFixed(2)}) rotate(${(S.lean + S.tilt).toFixed(2)})`);
      const fc = S.face || {}, look = fc.look === undefined ? 1 : fc.look, sg = look >= 0 ? 1 : -1, ex = 9.5 * look, op = fc.eye === undefined ? 1 : fc.eye, bw = fc.brow || 0, mc = fc.mouth === undefined ? 0 : fc.mouth;
      eye.setAttribute('cx', ex.toFixed(2)); eye.setAttribute('cy', -2); eye.setAttribute('ry', Math.max(0.5, 3.2 * op).toFixed(2));
      const bx1 = ex - sg * 6, bx2 = ex + sg * 6, by = -11; brow.setAttribute('x1', bx1); brow.setAttribute('x2', bx2); brow.setAttribute('y1', (by + 5 * Math.sin(rad(bw))).toFixed(2)); brow.setAttribute('y2', (by - 5 * Math.sin(rad(bw))).toFixed(2));
      const mx = 11.5 * look; mouth.setAttribute('d', `M${(mx - 6).toFixed(2)} 10 Q${mx.toFixed(2)} ${(10 + 6 * mc).toFixed(2)} ${(mx + 6).toFixed(2)} 10`);
      const out = { err: {}, shoulder, hip, head: hc, top, lean: S.lean };
      const leg = (P, ft, name) => { const r = ik(hip[0], hip[1], ft.x, ft.y - 4.5, THIGH, SHIN, -1), p = rad(ft.pitch || 0);
        P.leg.setAttribute('points', pts([hip, r.j, r.e])); P.foot.setAttribute('points', pts([r.e, [r.e[0] + 17 * Math.cos(p), r.e[1] + 17 * Math.sin(p)]]));
        P.kj.setAttribute('cx', r.j[0]); P.kj.setAttribute('cy', r.j[1]); out['knee' + name] = r.j; out['ankle' + name] = r.e;
        out.err['foot' + name] = Math.hypot(r.e[0] - ft.x, r.e[1] - (ft.y - 4.5)) * (ft.air ? 0 : 1); };
      leg(F, S.footF, 'F'); leg(N, S.footN, 'N');
      const arm = (P, sp, name) => { let e, el_;
        const fk = a => { const x1 = shoulder[0] + UARM * Math.sin(rad(a[0])), y1 = shoulder[1] + UARM * Math.cos(rad(a[0])); return { j: [x1, y1], e: [x1 + FARM * Math.sin(rad(a[1])), y1 + FARM * Math.cos(rad(a[1]))] }; };
        const w = sp.t ? (sp.w === undefined ? 1 : sp.w) : 0;
        if (w > 0) { const base = sp.a ? fk(sp.a).e : [shoulder[0], shoulder[1] + 100]; const tg = [lerp(base[0], sp.t[0], w), lerp(base[1], sp.t[1], w)]; const r = ik(shoulder[0], shoulder[1], tg[0], tg[1], UARM, FARM, 1); el_ = r.j; e = r.e; out.err['hand' + name] = w > 0.99 ? Math.hypot(e[0] - sp.t[0], e[1] - sp.t[1]) : 0; }
        else { const r = fk(sp.a || [4, 16]); el_ = r.j; e = r.e; out.err['hand' + name] = 0; }
        P.arm.setAttribute('points', pts([shoulder, el_, e])); P.ej.setAttribute('cx', el_[0]); P.ej.setAttribute('cy', el_[1]); P.hand.setAttribute('cx', e[0]); P.hand.setAttribute('cy', e[1]); out['hand' + name] = e; out['elbow' + name] = el_; };
      arm(F, S.armF(out), 'F'); arm(N, S.armN(out), 'N');
      return out;
    }
    return { g, far, mid, near, update };
  }
  return { C, el, clamp, lerp, pr, eo, eio, ss, track, footTrack, Figure, ik, rad, THIGH, SHIN, TORSO, UARM, FARM, W };
})();
