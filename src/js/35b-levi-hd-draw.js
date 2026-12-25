/* ---------- HD (v650) · LEVIATHAN: the new body (35a, HDLV) behind the old model's own door (02fa, LEVI_GL), as 31s2 is behind SAMAEL_GL ----------
   Everything that shows it asks LEVI_GL (AnimaArt, 20g9's fight, the boss of the Gate of Pisces, menus, cards, the Ascension); LEVI_GL asks LEVI_HD first and
   draws the old model when that says no: no WebGL2 or a software rasteriser (unless window.__AF_GL = 1), fewer effects, window.__HD = 0, a lost context, a model
   not made yet.
     on()            may the new body be drawn here?            ready(lv)   is a level of it made and its program linked?
     warm(who)       someone wants it in a fight: the kit held, the fight level made a few ms at a time, never in one go;   release(who): gone
     jobs(who)       the same behind a loading screen (a list of short jobs)
     draw(c, o)      as LEVI_GL.draw: { X, Y (the floor under it), K (px a unit), P, k, alpha, scale, inst (a fight's own record, else a picture) } -> the points its
                     powers start from, in the old model's names (mouth, mouthDir, throat, reac, turb, vents, thr, hands, halo, wake, hairTips, bb, unit ...), or null
     soon(who, f), keep(f), whole()   for menus and the ceremony, as in 31s2.  A picture without a fight takes the full level when it is large; whichever level is
                     made stands in for the other; it is let go five seconds after the last picture ---------- */
var LEVI_HD = (() => {
  if (typeof HDLV === 'undefined' || !HDLV) return null;
  const { cl, add, sub, mul, mad } = AF_BM, { mv, mm, mT, rotZ } = HDB1, W1 = typeof window !== 'undefined' ? window : {}, K1 = HDLV.K1, EL = 0.62, PITCH = EL * 180 / Math.PI, SE = Math.sin(EL), CE = Math.cos(EL), VIEW = [0, CE, SE];
  const now = () => performance.now(), low = () => { try { return !!(typeof st !== 'undefined' && st && st.lowFx); } catch (e) { return false; } };
  let bad = 0, badAt = 0, menuT = 0, ticking = 0; const seen = { menu: 0, card: 0, page: 0, seen: 0 }, PIC = ['menu', 'card', 'page'], fought = () => HDLV.wanted.some(w => !PIC.includes(w)), stats = { ms: 0, n: 0, W: 0, H: 0, fell: 0 };
  const fail = e => { bad++; badAt = now(); try { console.warn('Leviathan HD: ' + String(e && e.message || e)); } catch (q) {} };
  let can = null; const able = () => { if (AF_ART.gl) return AF_ART.usable(); if (can == null) { can = AF_ART.hold('levi:ask', {}); AF_ART.release('levi:ask'); } return can; };
  const on = () => W1.__HD !== 0 && !low() && bad < 3 && able(), ready = lv => HDLV.made(lv) && AF_ART.ready('levi', false);
  /* made in the browser's idle moments, a few ms each, until whoever wants it has it (a page that never idles still gives it a share: a menu more than a fight) */
  function run() { if (ticking) return; ticking = 1; const go = () => { const f = ms => { ticking = 0; try { if (!HDLV.wanted.length || HDLV.tick(ms)) return; } catch (e) { fail(e); return; } if (bad < 3) { ticking = 1; go(); } }; if (typeof requestIdleCallback === 'function') requestIdleCallback(d => { const fight = fought(); f(d.didTimeout ? (fight ? 4 : 9) : Math.max(1, Math.min(fight ? 6 : 12, d.timeRemaining() - 1))); }, { timeout: fought() ? 60 : 20 }); else setTimeout(() => f(fought() ? 3 : 8), 24); }; go(); }
  function warm(who) { if (!on()) return false; try { if (!HDLV.want(who || 'party', 1)) return false; run(); return true; } catch (e) { fail(e); return false; } }
  const jobs = who => { const L = [() => warm(who)], t = f => () => { if (HDLV.wanted.length) try { f(); } catch (e) { fail(e); } }; for (let i = 0; i < 20; i++) L.push(t(() => HDLV.step(20, 1))); L.push(t(() => HDLV.step(1e9, 1)), t(() => AF_ART.ready('levi', true)), t(() => { for (let i = 0; i < 24 && !HDLV.tick(2); i++); })); return L; };
  const release = who => { try { return HDLV.let(who || 'party'); } catch (e) { return false; } };
  function passing(who) { seen[who] = now(); if (!HDLV.wanted.includes(who) && !HDLV.want(who, who === 'menu' ? 0 : 1)) return false; if (!menuT) menuT = setInterval(() => { let n = 0; for (const k in seen) if (HDLV.wanted.includes(k)) { if (now() - seen[k] > 5000) release(k); else n++; } if (!n) { clearInterval(menuT); menuT = 0; } }, 1500); return true; }
  function menu(lv) { if (lv === 0 && ready(1) && fought()) return true; const have = ready(1) || ready(0); passing('card'); if (!lv) passing('menu'); run(); return have; }
  function soon(who, f) { if (!on()) { setTimeout(f, 0); return false; } passing(who); run(); const t0 = now(), iv = setInterval(() => { seen[who] = now(); if (ready(1) || !on() || now() - t0 > 60000) { clearInterval(iv); f(); } else run(); }, 50); return true; }
  let kept = 0; function keep(f) { if (!on() || kept) return; passing('page'); run(); kept = setInterval(() => { let y = false; try { y = !!f(); } catch (e) {} if (y && on()) { if (!HDLV.wanted.includes('page')) { passing('page'); run(); } seen.page = now(); } else { clearInterval(kept); kept = 0; } }, 400); }
  function whole() { if (!on() || ready(1)) return; try { passing('card'); HDLV.step(1e9, 1); AF_ART.ready('levi', true); } catch (e) { fail(e); } }

  /* a place on a bone, given where it is at rest */
  const at = (N, b, p) => { const r = HDLV.rest()[b], n = N[b], k = (n.s == null ? 1 : n.s) / (r.s == null ? 1 : r.s); return add(n.o, mul(mv(n.R, mv(mT(r.R), sub(p, r.o))), k)); }, loc = (N, b, p) => { const n = N[b]; return add(n.o, mul(mv(n.R, p), n.s == null ? 1 : n.s)); };
  /* how far it reaches round each bone (in units): the frame its effects are laid round */
  const REACH = [['head', 3.2], ['jaw', 3.0], ['body', 2.4], ['v4', 2.0], ['v9', 1.2], ['hub', 0.8], ['ftR', 3.4], ['ftL', 3.4], ['ohl', 2.4], ['odR', 0.7], ['odL', 0.7], ['h4_5', 1.2], ['h9_5', 1.0], ['fhR', 1.6], ['fhL', 1.6]];
  function out(o, N, P, q) { const Rz = rotZ(P.yaw || 0), X0 = o.X, Y0 = o.Y, K = q * K1, scr = p => { const w = mv(Rz, p); return [X0 + w[0] * K, Y0 + (w[1] * SE - w[2] * CE) * K]; }, HB = HDLV.FB, tip = (n, i) => { const s = n === 'R' ? 1 : -1, r = HDLV.rest()['fb' + n + i], b = HB[i], d = mul([b[1][0], s * b[1][1], b[1][2]], b[2] / Math.hypot(...b[1])); return at(N, 'fb' + n + i, add(r.o, d)); };
    const m = at(N, 'head', [8.7, 0, 2.75]), m0 = scr(m), m1 = scr(add(m, mv(N.head.R, [1, 0, -0.08 - N.jawK * 0.25]))), tips = [tip('R', 1), tip('L', 1)], fl = s => at(N, s > 0 ? 'ftR' : 'ftL', add(HDLV.rest()[s > 0 ? 'fkR' : 'fkL'].o, mv(HDLV.rest()[s > 0 ? 'fkR' : 'fkL'].R, [-1.4, s * 4.4, 0.1])));
    let b = [1e9, 1e9, -1e9, -1e9]; const put = (p, d) => { const s = scr(p), e = d * K; b = [Math.min(b[0], s[0] - e), Math.min(b[1], s[1] - e), Math.max(b[2], s[0] + e), Math.max(b[3], s[1] + e)]; }; for (const [n, d] of REACH) put(N[n].o, d); tips.forEach(p => put(p, 0.4)); put(m, 0.8);
    return { hd: true, mouth: m0, mouthDir: [m1[0] - m0[0], m1[1] - m0[1]], jawTip: scr(at(N, 'jaw', [8.6, 0, 2.95])), head: scr(at(N, 'head', [5.4, 0, 3.9])), eye: scr(at(N, 'nk', [2.42, 1.9, 3.02])), throat: scr(at(N, 'head', [5.4, 0, 2.9])),
      reac: ['R', 'L'].map(n => scr(mad(N['re' + n].o, N['re' + n].R.x, 0.3))), tail: scr(N.hub.o), flukes: [scr(fl(1)), scr(fl(-1))], fins: ['R', 'L'].map(n => scr(at(N, 'fb' + n + 1, HDLV.rest()['fb' + n + 1].o))), finTips: tips.map(scr),
      ora: scr(loc(N, 'or', [0, 0, 0.75])), oraHead: scr(loc(N, 'oh', [0, 0, 0.10])), hands: ['R', 'L'].map(n => scr(loc(N, 'od' + n, [0.14, 0, 0]))), halo: scr(N.ohl.o), crown: scr(loc(N, 'oh', [-0.02, 0, 0.50])), chest: scr(N.gO.o),
      vents: [scr(N.jv0.o), scr(N.jv1.o)], thr: [scr(N.je0.o), scr(N.je1.o)], turb: [0, 3, 1, 4, 2, 5].map(i => scr(N['jt' + i].o)), wake: [m0, scr(N.head.o), scr(N.v1.o), scr(N.v5.o), scr(N.v11.o), scr(N.hub.o)], spineTop: scr(at(N, 'v1', add(HDLV.rest().v1.o, [0, 0, 1.9]))), hairTips: [1, 4, 7, 9, 11].map(i => scr(N['htip' + i])), mid: scr(N.at([0, 0, 3.2])), belly: scr(N.at([0.5, 0, 1.3])), bb: b, unit: K }; }
  const dev = c => { const m = c.getTransform ? c.getTransform() : null; return m ? Math.max(0.25, Math.hypot(m.a, m.b)) : 1; };

  let IDS = 0;   /* vNEXT */
  function draw(c, o) {
    if (!on()) return null; const inst = o.inst || null, P = o.P, q = o.K * (o.scale || 1) / K1, lv = inst || q * dev(c) < 95 ? 1 : 0, gone = (P.spill || 0) > 0.985;
    try {
      if (inst) { if (!HDLV.wanted.some(w => w !== 'menu' && w !== 'card')) passing('seen'); if (!ready(1)) { run(); HDLV.tick((P.spill || 0) > 0.6 ? 12 : 4); if (!ready(1) && !(HDLV.made(0) && AF_ART.ready('levi', false))) { if ((P.spill || 0) > 0.6) return out(o, HDLV.pose(P), P, q); stats.fell++; return null; } } }      /* (while it is still frost in the air there is little to see: better a moment of cold than another body) */
      else if (!ready(lv) && !menu(lv)) return null; { const n = inst ? 'seen' : lv ? 'card' : 'menu'; if (HDLV.wanted.includes(n)) seen[n] = now(); else if (!inst && !fought()) passing(n); }
      const t0 = now(), N = HDLV.pose(P), r = out(o, N, P, q), alpha = o.alpha == null ? 1 : o.alpha;
      if (alpha > 0.004 && !gone && q > 0.5) { const d = dev(c) * (inst && typeof GQ !== 'undefined' ? GQ.animaK() : 1), span = Math.max(r.bb[2] - r.bb[0], r.bb[3] - r.bb[1]) * 1.15 / q, px = Math.max(12, Math.min(q * d, (inst ? 1100 : 1700) / Math.max(1, span)));
        const props = P.props && P.props.length ? P.props.map(p => ({ x: (p.x - o.X) / q, y: (p.y - o.Y) / (q * SE), s: p.s, h: p.h, a: p.a, spin: p.spin })) : null, it = HDLV.items(P, { view: VIEW, lv, N, props });
        const l = AF_ART.live(it, { px, pitch: PITCH, light: inst ? HDLV.LIGHT1 : HDLV.LIGHT, shadow: 0, ink: 0.55, inkFire: 1, t: (P.t || 0) % 600, sky: inst ? 0 : 1, ss: inst ? 1.6 : 2, wait: !inst, slot: inst && !o.into ? 'levi body ' + (inst.hdId || (inst.hdId = ++IDS)) : null, first: 1, flex: inst ? 1 : 0 /* vNEXT: (30a2, the sheet) */, into: o.into || null /* vNEXT: into a texture of Exodus's own (35d2): one body, laid under the water and over it, no copy */ });
        if (!l) { if (inst) stats.fell++; return null; } c.save(); c.imageSmoothingEnabled = true; if (!o.into) AF_ART.blit(c, l, o.X, o.Y, q, alpha); c.restore(); stats.W = l.sw; stats.H = l.sh; r.bb = [o.X - l.ax * q / l.k, o.Y - l.ay * q / l.k, o.X + (l.sw - l.ax) * q / l.k, o.Y + (l.sh - l.ay) * q / l.k]; if (o.into) { o.into.sw = l.sw; o.into.sh = l.sh; o.into.bb = r.bb; o.into.on = 1; } } else if (o.into) o.into.on = 0;
      stats.ms = stats.ms * 0.9 + (now() - t0) * 0.1; stats.n++; if (bad && now() - badAt > 20000) bad = 0; if (inst && !AF_ART.staged) AF_ART.pump(2); return r;
    } catch (e) { fail(e); return null; }
  }
  return { get gl() { return AF_ART.gl; } /* (tests: to lose it) */, kit: () => AF_ART.mem(), on, ready, warm, soon, keep, whole, jobs, release, draw, stats, PITCH, VIEW, get fails() { return bad; }, reset() { bad = 0; } };
})();
if (typeof window !== 'undefined') window.LEVI_HD = LEVI_HD;
