/* "Did AI Actually Break Bitcoin?": the whole short as a pure function of time. window.renderAt(t) draws the frame at t seconds.
   All timing comes from timeline.js (written by build/narrate.py from the real narration). Safe area: content x 100..900, y 200..1600. */
(function () {
  const TL = window.TIMELINE, EV = TL.events, CAPS = TL.captions, DUR = TL.duration;
  const C = { bg: '#0B0D10', ink: '#F2EFE8', coral: '#F04438', teal: '#39C6AD', mute: '#8D897F', panel: '#161B21', panel2: '#222A33', line: '#3C4552' };
  const NS = 'http://www.w3.org/2000/svg', svg = document.getElementById('art');
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, x) => a + (b - a) * x;
  const pr = (t, a, d) => clamp((t - a) / d);
  const eo = x => 1 - Math.pow(1 - x, 3), eio = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  const eb = x => { const c1 = 1.4, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
  function el(tag, a, parent) { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); (parent || svg).appendChild(e); return e; }
  const g = p => el('g', {}, p);
  const text = (p, s, a) => { const e = el('text', Object.assign({ 'font-family': 'Inter', 'font-weight': 800, fill: C.ink }, a), p); e.textContent = s; return e; };
  const rich = (p, parts, a) => { const e = el('text', Object.assign({ 'font-family': 'Inter', fill: C.ink }, a), p); parts.forEach(([s, col]) => { const t = document.createElementNS(NS, 'tspan'); t.textContent = s; if (col) t.setAttribute('fill', col); e.appendChild(t); }); return e; };
  const pop = (e, x, y, s, op) => { e.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${s.toFixed(4)})`); e.setAttribute('opacity', op.toFixed(3)); };
  const fade = (e, op, dy = 0) => { e.setAttribute('opacity', op.toFixed(3)); e.setAttribute('transform', `translate(0 ${dy.toFixed(2)})`); };
  const draw = (path, p) => { const L = path.getTotalLength(); path.setAttribute('stroke-dasharray', L); path.setAttribute('stroke-dashoffset', (L * (1 - p)).toFixed(2)); };

  /* background */
  el('rect', { x: 0, y: 0, width: 1080, height: 1920, fill: C.bg });
  const defs = el('defs', {}); const rg = el('radialGradient', { id: 'glow', cx: '50%', cy: '40%', r: '70%' }, defs);
  el('stop', { offset: '0%', 'stop-color': '#12161C' }, rg); el('stop', { offset: '100%', 'stop-color': C.bg }, rg);
  el('rect', { x: 0, y: 0, width: 1080, height: 1920, fill: 'url(#glow)' });

  /* ---------- reusable vector art ---------- */
  function btc(p, r, col) {   // original Bitcoin-style mark: ring + B with two vertical ticks, tilted
    const gg = g(p); el('circle', { cx: 0, cy: 0, r, fill: 'none', stroke: col, 'stroke-width': r * 0.09 }, gg);
    const b = g(gg); b.setAttribute('transform', 'rotate(14)');
    text(b, 'B', { x: 0, y: r * 0.42, 'font-family': 'Anton', 'font-weight': 400, 'font-size': r * 1.25, 'text-anchor': 'middle', fill: col });
    [-0.14, 0.14].forEach(dx => { el('line', { x1: r * dx, y1: -r * 0.62, x2: r * dx, y2: -r * 0.44, stroke: col, 'stroke-width': r * 0.07, 'stroke-linecap': 'round' }, b); el('line', { x1: r * dx, y1: r * 0.44, x2: r * dx, y2: r * 0.62, stroke: col, 'stroke-width': r * 0.07, 'stroke-linecap': 'round' }, b); });
    return gg;
  }
  function key(p, col, s = 1) {   // key pointing right: ring head + shaft + two teeth, centred on 0,0
    const gg = g(p); const k = g(gg); k.setAttribute('transform', `scale(${s})`);
    el('circle', { cx: -52, cy: 0, r: 30, fill: 'none', stroke: col, 'stroke-width': 9 }, k); el('circle', { cx: -52, cy: 0, r: 8, fill: col }, k);
    el('path', { d: 'M-22 0 L60 0 M38 0 L38 22 M58 0 L58 16', fill: 'none', stroke: col, 'stroke-width': 9, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, k); return gg;
  }
  function doc(p) {   // transaction card
    const gg = g(p); el('rect', { x: -70, y: -90, width: 140, height: 180, rx: 14, fill: C.panel, stroke: C.ink, 'stroke-width': 5 }, gg);
    [-52, -30].forEach(y => el('line', { x1: -42, y1: y, x2: 42, y2: y, stroke: C.line, 'stroke-width': 6, 'stroke-linecap': 'round' }, gg)); return gg;
  }
  function atom(p, col) {
    const gg = g(p); [0, 60, 120].forEach(a => el('ellipse', { cx: 0, cy: 0, rx: 70, ry: 26, fill: 'none', stroke: col, 'stroke-width': 6, transform: `rotate(${a})` }, gg)); el('circle', { cx: 0, cy: 0, r: 12, fill: col }, gg); return gg;
  }
  function bubble(p, col) {
    const gg = g(p); el('path', { d: 'M-70 -52 Q-70 -66 -56 -66 L56 -66 Q70 -66 70 -52 L70 24 Q70 38 56 38 L-14 38 L-42 66 L-40 38 L-56 38 Q-70 38 -70 24 Z', fill: 'none', stroke: col, 'stroke-width': 6, 'stroke-linejoin': 'round' }, gg);
    [-30, 0, 30].forEach(x => el('circle', { cx: x, cy: -14, r: 7, fill: col }, gg)); return gg;
  }
  function neq(p, w, col) { const gg = g(p), h = w * 0.34, sw = w * 0.14; [-h, h].forEach(y => el('line', { x1: -w / 2, y1: y, x2: w / 2, y2: y, stroke: col, 'stroke-width': sw, 'stroke-linecap': 'butt' }, gg)); el('line', { x1: w * 0.26, y1: -h * 1.9, x2: -w * 0.26, y2: h * 1.9, stroke: col, 'stroke-width': sw * 0.9, 'stroke-linecap': 'butt' }, gg); return gg; }
  const tag = (p, s, col, x, y, fs = 28, ls = 4) => text(p, s, { x, y, 'font-size': fs, 'letter-spacing': ls, 'text-anchor': 'middle', fill: col });
  const sceneTag = (p, s, col) => { el('rect', { x: 100, y: 240, width: 16, height: 16, rx: 3, fill: col }, p); text(p, s, { x: 132, y: 256, 'font-size': 28, 'letter-spacing': 5, fill: C.mute }); };

  /* ================= SCENE 1: hook ================= */
  const gHook = g();
  const gBtc = g(gHook); btc(gBtc, 150, C.ink);
  const gCard = g(gHook);
  el('rect', { x: -330, y: -122, width: 660, height: 236, rx: 22, fill: C.panel, stroke: C.line, 'stroke-width': 4 }, gCard);
  el('rect', { x: -330, y: -122, width: 22, height: 236, rx: 11, fill: C.coral }, gCard);
  text(gCard, 'FICTIONAL HEADLINE CARD', { x: -280, y: -72, 'font-size': 28, 'letter-spacing': 4, fill: C.mute });
  text(gCard, 'AI BROKE BITCOIN', { x: -280, y: 56, 'font-family': 'Anton', 'font-weight': 400, 'font-size': 100, fill: C.ink });
  const gQ = g(gHook); text(gQ, '?', { x: 0, y: 0, 'font-family': 'Anton', 'font-weight': 400, 'font-size': 320, 'text-anchor': 'middle', fill: C.coral });
  const gStamp = g(gHook); el('rect', { x: -330, y: -52, width: 660, height: 104, rx: 16, fill: 'none', stroke: C.teal, 'stroke-width': 6 }, gStamp);
  text(gStamp, 'NO DEMONSTRATED ATTACK', { x: 0, y: 17, 'font-family': 'Anton', 'font-weight': 400, 'font-size': 58, 'letter-spacing': 3, 'text-anchor': 'middle', fill: C.teal });
  text(gHook, 'SO FAR  ·  BASED ON THE SOURCES BELOW', { x: 500, y: 1150, 'font-size': 28, 'letter-spacing': 3, 'text-anchor': 'middle', fill: C.mute }).setAttribute('opacity', 0);
  const hookNote = gHook.lastChild;

  /* ================= SCENE 2: evidence check ================= */
  const gEv = g(); sceneTag(gEv, 'EVIDENCE CHECK', C.ink);
  const gClaim = g(gEv), gDemo = g(gEv);
  const PX = 100, PW = 800;
  el('rect', { x: 104, y: 304, width: 792, height: 322, rx: 22, fill: C.panel, stroke: C.coral, 'stroke-width': 4 }, gClaim);
  text(gClaim, "WHAT'S CLAIMED", { x: 140, y: 364, 'font-size': 30, 'letter-spacing': 5, fill: C.coral });
  const claimA = text(gClaim, '“AI broke Bitcoin?”', { x: 140, y: 470, 'font-family': 'Anton', 'font-weight': 400, 'font-size': 78 });
  text(gClaim, 'A headline, and a market scare', { x: 140, y: 532, 'font-size': 36, 'font-weight': 600, fill: C.mute });
  text(gClaim, 'Not the same as a security failure', { x: 140, y: 584, 'font-size': 36, 'font-weight': 600, fill: C.mute });
  el('rect', { x: 104, y: 674, width: 792, height: 552, rx: 22, fill: C.panel, stroke: C.teal, 'stroke-width': 4 }, gDemo);
  text(gDemo, "WHAT'S DEMONSTRATED", { x: 140, y: 734, 'font-size': 30, 'letter-spacing': 5, fill: C.teal });
  const mkItem = (y, l1, l2) => { const gg = g(gDemo); el('circle', { cx: 160, cy: y - 12, r: 14, fill: C.teal }, gg); text(gg, l1, { x: 196, y, 'font-size': 38, 'font-weight': 700 }); if (l2) text(gg, l2, { x: 196, y: y + 48, 'font-size': 38, 'font-weight': 700 }); return gg; };
  const it1 = mkItem(806, 'US agencies (Dec 2): AI advances', 'pose no immediate, widespread threat');
  const it1b = text(gDemo, 'to current cryptography', { x: 196, y: 902, 'font-size': 38, 'font-weight': 700 });
  const it2 = mkItem(1000, 'The statement names no', 'specific algorithm');
  const gSrc = g(gDemo); text(gSrc, 'SOURCE: ONCD / NSA / CISA JOINT', { x: 140, y: 1138, 'font-size': 28, 'letter-spacing': 1, fill: C.mute });
  text(gSrc, 'STATEMENT, DEC 2, 2026 (AS REPORTED)', { x: 140, y: 1182, 'font-size': 28, 'letter-spacing': 1, fill: C.mute });

  /* ================= SCENE 3: keys + quantum ================= */
  const gEx = g(); sceneTag(gEx, 'HOW A SIGNATURE WORKS', C.ink);
  text(gEx, 'ILLUSTRATION', { x: 900, y: 256, 'font-size': 28, 'letter-spacing': 5, 'text-anchor': 'end', fill: C.mute });
  const NY = 470;
  const gPriv = g(gEx), gDoc = g(gEx), gPub = g(gEx);
  key(gPriv, C.coral, 1.3); tag(gPriv, 'PRIVATE KEY', C.coral, 0, 110, 30); tag(gPriv, 'SECRET', C.mute, 0, 150, 28, 3);
  doc(gDoc); tag(gDoc, 'TRANSACTION', C.ink, 0, 140, 28);
  const sig = el('path', { d: 'M-38 24 Q-26 -8 -14 22 T10 20 T38 8', fill: 'none', stroke: C.coral, 'stroke-width': 6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, gDoc);
  key(gPub, C.teal, 1.3); tag(gPub, 'PUBLIC KEY', C.teal, 0, 110, 30); tag(gPub, 'SHARED', C.mute, 0, 150, 28, 3);
  const arr1 = el('path', { d: 'M330 470 L372 470 M358 454 L374 470 L358 486', fill: 'none', stroke: C.coral, 'stroke-width': 7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, gEx);
  const arr2 = el('path', { d: 'M590 470 L632 470 M618 454 L634 470 L618 486', fill: 'none', stroke: C.teal, 'stroke-width': 7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, gEx);
  const gChk = g(gEx); el('circle', { cx: 0, cy: 0, r: 34, fill: C.teal }, gChk); el('path', { d: 'M-16 2 L-4 14 L18 -12', fill: 'none', stroke: C.bg, 'stroke-width': 9, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, gChk); tag(gChk, 'SIGNATURE CHECKS OUT', C.teal, 0, 80, 28, 1);
  // quantum panel
  const gQP = g(gEx); el('rect', { x: 104, y: 804, width: 792, height: 392, rx: 22, fill: C.panel, stroke: C.line, 'stroke-width': 4, 'stroke-dasharray': '14 12' }, gQP);
  tag(gQP, 'TWO DIFFERENT THINGS', C.mute, 500, 850, 28, 5);
  const gAtom = g(gQP), gBot = g(gQP), gNeq = g(gQP);
  atom(gAtom, C.ink); tag(gAtom, 'FUTURE QUANTUM', C.ink, 0, 112, 28, 1); tag(gAtom, 'COMPUTER', C.ink, 0, 148, 28, 2);
  bubble(gBot, C.ink); tag(gBot, "TODAY'S AI", C.ink, 0, 112, 28, 2); tag(gBot, 'CHATBOT', C.ink, 0, 148, 28, 2);
  neq(gNeq, 90, C.coral);
  const back = el('path', { d: 'M765 410 L765 330 Q765 300 735 300 L265 300 Q235 300 235 330 L235 436', fill: 'none', stroke: C.coral, 'stroke-width': 6, 'stroke-dasharray': '2 14', 'stroke-linecap': 'round' }, gEx);
  const backHead = el('path', { d: 'M219 414 L235 438 L253 416', fill: 'none', stroke: C.coral, 'stroke-width': 7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, gEx);
  const gBackL = g(gEx); tag(gBackL, 'FUTURE: PUBLIC → PRIVATE?', C.coral, 500, 346, 28, 3);
  const gNd = g(gEx); el('rect', { x: -250, y: -34, width: 500, height: 68, rx: 14, fill: C.bg, stroke: C.teal, 'stroke-width': 5 }, gNd); text(gNd, 'NOT DEMONSTRATED', { x: 0, y: 12, 'font-family': 'Anton', 'font-weight': 400, 'font-size': 44, 'letter-spacing': 3, 'text-anchor': 'middle', fill: C.teal });

  /* ================= SCENE 4: present vs future ================= */
  const gDi = g(); sceneTag(gDi, 'PRESENT VS FUTURE', C.ink);
  const gNow = g(gDi), gFut = g(gDi), gMk = g(gDi), gCh = [g(gDi), g(gDi), g(gDi)], gNo = g(gDi);
  el('rect', { x: 104, y: 304, width: 792, height: 282, rx: 22, fill: C.panel, stroke: C.teal, 'stroke-width': 4 }, gNow);
  tag(gNow, 'PRESENT EVIDENCE', C.teal, 500, 358, 30, 5).setAttribute('text-anchor', 'middle');
  text(gNow, 'No demonstrated attack on', { x: 140, y: 440, 'font-size': 38, 'font-weight': 700 }); text(gNow, "Bitcoin's cryptography", { x: 140, y: 490, 'font-size': 38, 'font-weight': 700 });
  text(gNow, 'Agencies: no immediate threat', { x: 140, y: 548, 'font-size': 32, 'font-weight': 600, fill: C.mute });
  el('rect', { x: 104, y: 624, width: 792, height: 242, rx: 22, fill: C.panel, stroke: C.mute, 'stroke-width': 4, 'stroke-dasharray': '14 12' }, gFut);
  tag(gFut, 'FUTURE CAPABILITY · UNCERTAIN', C.mute, 500, 678, 30, 4);
  text(gFut, 'A far more capable quantum computer', { x: 140, y: 758, 'font-size': 36, 'font-weight': 700 }); text(gFut, 'could change the picture. No date here.', { x: 140, y: 806, 'font-size': 36, 'font-weight': 700 });
  tag(gMk, 'PRICE FELL — CAUSE NOT PROVEN', C.ink, 500, 960, 30, 4);
  [['FEAR', 150], ['FUND OUTFLOWS', 270], ['FORCED SELLING', 300]].forEach(([s, w], i) => { const gg = gCh[i]; el('rect', { x: -w / 2, y: -36, width: w, height: 72, rx: 36, fill: C.panel2, stroke: C.line, 'stroke-width': 3 }, gg); text(gg, s, { x: 0, y: 10, 'font-size': 28, 'text-anchor': 'middle' }); });
  text(gNo, 'NO SINGLE CAUSE PROVEN', { x: 500, y: 1205, 'font-family': 'Anton', 'font-weight': 400, 'font-size': 74, 'letter-spacing': 2, 'text-anchor': 'middle', fill: C.teal });
  const cx3 = [180, 420, 735];

  /* ================= SCENE 5: takeaway ================= */
  const gTk = g(); const gTb = g(gTk); btc(gTb, 56, C.mute);
  const tkA = text(gTk, 'HEADLINE', { x: 500, y: 625, 'font-family': 'Anton', 'font-weight': 400, 'font-size': 230, 'text-anchor': 'middle', fill: C.coral });
  const tkN = g(gTk); neq(tkN, 130, C.ink);
  const tkB = text(gTk, 'PROOF', { x: 500, y: 1060, 'font-family': 'Anton', 'font-weight': 400, 'font-size': 230, 'text-anchor': 'middle', fill: C.teal });
  const tkU = el('rect', { x: 300, y: 1100, width: 400, height: 8, rx: 4, fill: C.teal }, gTk);
  const tkS = text(gTk, 'CHECK WHAT WAS DEMONSTRATED', { x: 500, y: 1186, 'font-size': 38, 'letter-spacing': 3, 'text-anchor': 'middle', fill: C.ink });

  /* captions */
  const capEl = document.getElementById('captionText');
  const capHtml = md => md.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\[(c|t|b)\]/g, '<span class="$1">').replace(/\[\/[ctb]\]/g, '</span>').replace(/([A-Za-z]+-[A-Za-z]+)/g, '<span class="nb">$1</span>');
  let lastCap = -1;
  const win = (t, a, b, f = 0.35) => Math.min(pr(t, a, f), 1 - pr(t, b - f, f));   // fade in at a, out before b

  function renderAt(t) {
    // scene visibility
    const out1 = EV.claimP - 0.05, out2 = EV.keys - 0.1, out3 = EV.dist - 0.15, out4 = EV.take - 0.05;
    const sHook = 1 - pr(t, out1 - 0.35, 0.35), sEv = win(t, EV.claimP, out2, 0.35), sEx = win(t, EV.keys, out3, 0.35), sDi = win(t, EV.dist, out4, 0.35), sTk = pr(t, EV.take, 0.4);
    gHook.setAttribute('opacity', sHook.toFixed(3)); gEv.setAttribute('opacity', sEv.toFixed(3)); gEx.setAttribute('opacity', sEx.toFixed(3)); gDi.setAttribute('opacity', sDi.toFixed(3)); gTk.setAttribute('opacity', sTk.toFixed(3));
    [gHook, gEv, gEx, gDi, gTk].forEach((e, i) => e.setAttribute('display', [sHook, sEv, sEx, sDi, sTk][i] > 0.001 ? 'inline' : 'none'));

    // hook
    pop(gBtc, 500, 400, eb(pr(t, EV.btc, 0.7)) * (1 + 0.02 * Math.sin(t * 1.4)), eo(pr(t, EV.btc, 0.4)));
    pop(gCard, 500, 730, eb(pr(t, EV.card, 0.6)), eo(pr(t, EV.card, 0.35)));
    const qp = eb(pr(t, EV.qmark, 0.6)); pop(gQ, 500, 1140, qp, eo(pr(t, EV.qmark, 0.3)));
    gStamp.setAttribute('opacity', eo(pr(t, EV.stamp, 0.18)).toFixed(3));
    gStamp.setAttribute('transform', `translate(500 1285) rotate(-3) scale(${lerp(1.15, 1, eo(pr(t, EV.stamp, 0.3))).toFixed(3)})`);
    hookNote.setAttribute('opacity', 0);

    // evidence check
    const cl = pr(t, EV.claimP, 0.5), dm = pr(t, EV.demoP, 0.5);
    fade(gClaim, eo(cl), (1 - eo(cl)) * 30); fade(gDemo, eo(dm), (1 - eo(dm)) * 30);
    const f1 = eo(pr(t, EV.i1, 0.4)), f1b = eo(pr(t, EV.i2, 0.4)), f2 = eo(pr(t, EV.i3, 0.4));
    fade(it1, f1, (1 - f1) * 16); it1b.setAttribute('opacity', f1b.toFixed(3)); fade(it2, f2, (1 - f2) * 16); gSrc.setAttribute('opacity', eo(pr(t, EV.src, 0.5)).toFixed(3));
    gClaim.lastChild; // keep

    // explanation
    const kp = eo(pr(t, EV.priv, 0.5)); fade(gPriv, kp, (1 - kp) * 20); gPriv.setAttribute('transform', `translate(235 ${NY - 20 + (1 - kp) * 20})`);
    const dp = eo(pr(t, EV.priv + 0.15, 0.5)); gDoc.setAttribute('transform', `translate(500 ${NY + (1 - dp) * 20})`); gDoc.setAttribute('opacity', dp.toFixed(3));
    sig.setAttribute('opacity', 1); draw(sig, eo(pr(t, EV.sign, 0.7)));
    arr1.setAttribute('opacity', eo(pr(t, EV.sign + 0.5, 0.3)).toFixed(3));
    const pp = eo(pr(t, EV.pub, 0.5)); gPub.setAttribute('transform', `translate(765 ${NY - 20 + (1 - pp) * 20})`); gPub.setAttribute('opacity', pp.toFixed(3));
    arr2.setAttribute('opacity', eo(pr(t, EV.pub + 0.2, 0.3)).toFixed(3));
    const ck = eb(pr(t, EV.check, 0.5)); pop(gChk, 500, 650, ck, eo(pr(t, EV.check, 0.25)));
    // the checkmark sits under the card at y 640; move quantum parts below it
    gQP.setAttribute('opacity', eo(pr(t, EV.qc, 0.5)).toFixed(3));
    pop(gAtom, 250, 960, eb(pr(t, EV.qc + 0.1, 0.6)), eo(pr(t, EV.qc + 0.1, 0.3))); pop(gBot, 750, 960, eb(pr(t, EV.bot, 0.6)), eo(pr(t, EV.bot, 0.3))); pop(gNeq, 500, 960, eb(pr(t, EV.neq, 0.5)), eo(pr(t, EV.neq, 0.25)));
    const bk = eio(pr(t, EV.back, 0.9)); draw(back, bk); back.setAttribute('opacity', pr(t, EV.back, 0.1).toFixed(3)); backHead.setAttribute('opacity', pr(t, EV.back + 0.8, 0.2).toFixed(3));
    gBackL.setAttribute('opacity', eo(pr(t, EV.back + 0.4, 0.5)).toFixed(3));
    pop(gNd, 500, 1290, lerp(1.4, 1, eo(pr(t, EV.ndem, 0.3))), eo(pr(t, EV.ndem, 0.2)));

    // present vs future
    const np = eo(pr(t, EV.dist, 0.5)), fp = eo(pr(t, EV.dist + 0.35, 0.5)); fade(gNow, np, (1 - np) * 24); fade(gFut, fp, (1 - fp) * 24);
    gMk.setAttribute('opacity', eo(pr(t, EV.chips - 0.1, 0.4)).toFixed(3));
    [EV.chips, EV.chip2, EV.chip3].forEach((a, i) => { const q = eb(pr(t, a, 0.5)); pop(gCh[i], cx3[i], 1040, q, eo(pr(t, a, 0.25))); });
    gNo.setAttribute('opacity', eo(pr(t, EV.noone, 0.4)).toFixed(3));

    // takeaway (with subtle motion through the final hold)
    const drift = Math.sin(t * 1.6) * 5, k = t - EV.take;
    pop(gTb, 500, 300 + drift * 0.5, 1, 1);
    const a1 = eo(pr(t, EV.take, 0.5)), a2 = eo(pr(t, EV.check2, 0.45)), a3 = eb(pr(t, EV.check2 + 0.25, 0.6));
    fade(tkA, a1, (1 - a1) * 40 + drift * 0.6); tkN.setAttribute('opacity', a2.toFixed(3)); tkN.setAttribute('transform', `translate(500 ${(780 + (1 - a2) * 40 - drift * 0.4).toFixed(2)})`); fade(tkB, eo(pr(t, EV.check2 + 0.25, 0.4)), (1 - a3) * 40 + drift * 0.6);
    tkU.setAttribute('width', (400 * eo(pr(t, EV.sub, 0.6))).toFixed(2)); tkU.setAttribute('x', (500 - 200 * eo(pr(t, EV.sub, 0.6))).toFixed(2)); tkU.setAttribute('opacity', (0.55 + 0.45 * Math.sin(t * 2.2) ** 2).toFixed(3));
    fade(tkS, eo(pr(t, EV.sub, 0.5)), (1 - eo(pr(t, EV.sub, 0.5))) * 16);

    // captions
    const idx = CAPS.findIndex(c => t >= c.start && t < c.end);
    if (idx !== lastCap) { capEl.innerHTML = idx >= 0 ? capHtml(CAPS[idx].md) : ''; lastCap = idx; }
    if (idx >= 0) {
      const c = CAPS[idx], prev = CAPS[idx - 1], next = CAPS[idx + 1];
      const inA = idx === 0 || (prev && c.start - prev.end < 0.06) ? 1 : pr(t, c.start, 0.12), outA = next && next.start - c.end < 0.06 ? 1 : 1 - pr(t, c.end - 0.12, 0.12);
      capEl.style.opacity = Math.min(inA, outA).toFixed(3);
    } else capEl.style.opacity = 0;
  }
  window.renderAt = renderAt; window.DURATION = DUR;
  window.ready = (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(() => { renderAt(0); return true; });
})();
