/* Shared procedural rig: easing, keyframe tracks, foot tracks, and a jointed stick figure with two-bone IK.
   Side view, figure faces +x. Screen y points down. The figure's feet are planted by construction: a foot only moves
   while a foot-track segment says it swings. Reports IK clamp errors so the QC script can prove no foot/hand detaches. */
window.Rig = (function () {
  const C = { bg: '#090B0E', ink: '#F2EFE8', red: '#ED4055', green: '#47D58A', mute: '#8A877F', gray: '#2A3037', gray2: '#414953', line: '#2B3038' };
  const NS = 'http://www.w3.org/2000/svg';
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, x) => a + (b - a) * x, pr = (t, a, d) => clamp((t - a) / d);
  const eo = x => 1 - Math.pow(1 - x, 3), eio = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2, ss = x => x * x * (3 - 2 * x);
  const hexv = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mixc = (a, b, x) => { const p = hexv(a), q = hexv(b); return '#' + p.map((v, i) => Math.round(lerp(v, q[i], clamp(x))).toString(16).padStart(2, '0')).join(''); };
  function el(tag, attrs, parent) { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); (parent || document.getElementById('art')).appendChild(e); return e; }
  function text(parent, s, a) { const e = el('text', Object.assign({ 'font-family': 'Inter', 'font-weight': 800, fill: C.ink }, a), parent); e.textContent = s; return e; }
  const lerpV = (a, b, x) => Array.isArray(a) ? a.map((v, i) => lerp(v, b[i], x)) : lerp(a, b, x);
  function track(keys, ease) {   // keys: [[t, value, optionalEase], ...]
    return t => { if (t <= keys[0][0]) return keys[0][1];
      for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) { const a = keys[i - 1], b = keys[i]; const u = (t - a[0]) / Math.max(1e-9, b[0] - a[0]); return lerpV(a[1], b[1], (b[2] || ease || ss)(u)); }
      return keys[keys.length - 1][1]; };
  }
  function footTrack(keys) {   // keys: [t, [x,y], lift, kind]; a segment with different endpoints is a swing that ends at its key time
    const f = t => {
      if (t <= keys[0][0]) return { x: keys[0][1][0], y: keys[0][1][1], by: keys[0][1][1], air: 0 };
      for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) {
        const a = keys[i - 1], b = keys[i], u = clamp((t - a[0]) / (b[0] - a[0])), mv = a[1][0] !== b[1][0] || a[1][1] !== b[1][1], e = ss(u), lift = mv ? (b[2] || 0) : 0;
        const by = lerp(a[1][1], b[1][1], mv ? e : 0);
        return { x: lerp(a[1][0], b[1][0], mv ? e : 0), y: by - lift * Math.sin(Math.PI * u), by, air: mv && u > 0 && u < 1 ? 1 : 0 };
      }
      const l = keys[keys.length - 1][1]; return { x: l[0], y: l[1], by: l[1], air: 0 };
    };
    f.events = keys.filter((k, i) => i > 0 && (keys[i - 1][1][0] !== k[1][0] || keys[i - 1][1][1] !== k[1][1])).map(k => ({ t: k[0], kind: k[3] || 'step', x: k[1][0], y: k[1][1] }));
    return f;
  }
  function ik(px, py, tx, ty, a, b, s) {
    const dx = tx - px, dy = ty - py, d = Math.hypot(dx, dy), dd = Math.min(a + b - 0.05, Math.max(Math.abs(a - b) + 0.05, d)), th = Math.atan2(dy, dx);
    const al = Math.acos(clamp((a * a + dd * dd - b * b) / (2 * a * dd), -1, 1));
    return { j: [px + a * Math.cos(th + s * al), py + a * Math.sin(th + s * al)], e: [px + dd * Math.cos(th), py + dd * Math.sin(th)], err: Math.max(0, d - (a + b - 0.05)) };
  }
  const THIGH = 64, SHIN = 64, TORSO = 96, NECK = 12, HEADR = 21, UARM = 50, FARM = 50, W = 9, rad = d => d * Math.PI / 180;
  function Figure(parent) {
    const g = el('g', {}, parent), far = el('g', { opacity: 0.55 }, g), mid = el('g', {}, g), near = el('g', {}, g);
    const pl = (p, w) => el('polyline', { fill: 'none', stroke: C.ink, 'stroke-width': w || W, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, p);
    const dot = (p, r) => el('circle', { r: r || 6, fill: C.ink }, p);
    const part = p => ({ leg: pl(p), foot: pl(p), arm: pl(p), kj: dot(p, 6), ej: dot(p, 5.5), hand: dot(p, 6.5) });
    const F = part(far), N = part(near);
    const torso = pl(mid), neck = pl(mid, 7), pelvis = dot(mid, 8), head = el('circle', { r: HEADR, fill: C.ink }, mid), sh = dot(mid, 6);
    const pts = a => a.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');
    function update(S) {
      const hip = S.hip, lr = rad(S.lean), hr = rad(S.lean + S.tilt);
      const top = [hip[0] + TORSO * Math.sin(lr), hip[1] - TORSO * Math.cos(lr)];
      const shoulder = [hip[0] + (TORSO - 8) * Math.sin(lr), hip[1] - (TORSO - 8) * Math.cos(lr)];
      const hc = [top[0] + (NECK + HEADR) * Math.sin(hr), top[1] - (NECK + HEADR) * Math.cos(hr)];
      torso.setAttribute('points', pts([hip, top])); neck.setAttribute('points', pts([top, [top[0] + NECK * 1.4 * Math.sin(hr), top[1] - NECK * 1.4 * Math.cos(hr)]]));
      pelvis.setAttribute('cx', hip[0]); pelvis.setAttribute('cy', hip[1]); head.setAttribute('cx', hc[0]); head.setAttribute('cy', hc[1]); sh.setAttribute('cx', shoulder[0]); sh.setAttribute('cy', shoulder[1]);
      const out = { err: {}, shoulder, hip, head: hc };
      const leg = (P, ft, name) => { const r = ik(hip[0], hip[1], ft.x, ft.y - 4.5, THIGH, SHIN, -1);
        P.leg.setAttribute('points', pts([hip, r.j, r.e])); P.foot.setAttribute('points', pts([r.e, [r.e[0] + 16, r.e[1]]]));
        P.kj.setAttribute('cx', r.j[0]); P.kj.setAttribute('cy', r.j[1]); out['knee' + name] = r.j; out.err['foot' + name] = Math.hypot(r.e[0] - ft.x, r.e[1] - (ft.y - 4.5)) * (ft.air ? 0 : 1); };
      leg(F, S.footF, 'F'); leg(N, S.footN, 'N');
      const arm = (P, fn, name) => { const sp = fn(Object.assign({ shoulder, hip, kneeN: out.kneeN, kneeF: out.kneeF }, {})); let e, el_;
        const fk = a => { const x1 = shoulder[0] + UARM * Math.sin(rad(a[0])), y1 = shoulder[1] + UARM * Math.cos(rad(a[0])); return { j: [x1, y1], e: [x1 + FARM * Math.sin(rad(a[1])), y1 + FARM * Math.cos(rad(a[1]))] }; };
        const w = sp.t ? (sp.w === undefined ? 1 : sp.w) : 0;
        if (w > 0) { const base = sp.a ? fk(sp.a).e : [shoulder[0], shoulder[1] + 100]; const tg = [lerp(base[0], sp.t[0], w), lerp(base[1], sp.t[1], w)]; const r = ik(shoulder[0], shoulder[1], tg[0], tg[1], UARM, FARM, 1); el_ = r.j; e = r.e; out.err['hand' + name] = w > 0.99 ? Math.hypot(e[0] - sp.t[0], e[1] - sp.t[1]) : 0; }
        else { const r = fk(sp.a || [4, 16]); el_ = r.j; e = r.e; out.err['hand' + name] = 0; }
        P.arm.setAttribute('points', pts([shoulder, el_, e])); P.ej.setAttribute('cx', el_[0]); P.ej.setAttribute('cy', el_[1]); P.hand.setAttribute('cx', e[0]); P.hand.setAttribute('cy', e[1]); out['hand' + name] = e; };
      arm(F, S.armF, 'F'); arm(N, S.armN, 'N');
      return out;
    }
    return { g, update };
  }
  const autoArm = (hipX, oppFootX, k = 28) => { const a = clamp((oppFootX - hipX) / 52, -1, 1) * k; return { a: [a, a + 18] }; };
  return { C, el, text, clamp, lerp, pr, eo, eio, ss, mixc, track, footTrack, Figure, autoArm, ik };
})();
