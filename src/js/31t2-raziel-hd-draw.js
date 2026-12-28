/* ---------- HD (v664) · RAZIEL: his new body (31t1, HDRZ) behind the old model's own door (02f7, RAZIEL_GL), as 31s2 is behind SAMAEL_GL ----------
   Everything that shows him asks RAZIEL_GL (AnimaArt, 20g6's fight, the Gemini gate's boss, menus, cards, the Ascension); RAZIEL_GL asks RAZIEL_HD first and
   draws the old model when that says no: no WebGL2 or a software rasteriser (unless window.__AF_GL = 1), fewer effects, window.__HD = 0, a lost context, a
   model not made yet.
     on()            may the new body be drawn here?            ready(lv)   is a level of it made and its program linked?
     warm(who)       someone wants him in a fight: the kit held, the fight level made a few ms at a time, never in one go;   release(who): gone
     jobs(who)       the same behind a loading screen (a list of short jobs)
     draw(c, x, y, size, S, o)   as RAZIEL_GL.draw -> the old anchors (the rules measure from mouthL/R.wx, wy, the feet, the ground: untouched) with the places his
                     effects start from moved onto the new body.  More words in o: into (a texture of the caller's, no copy), more (other things in the same
                     picture), box, pre(N, out) (a last word on his bones), skip, only, px, f0, f1, flow, noDraw (the anchors alone)
     soon(who, f), keep(f), whole()   for menus and the ceremony, as in 31s2 ---------- */
var RAZIEL_HD = (() => {
  if (typeof HDRZ === 'undefined' || !HDRZ) return null;
  const { cl, add, sub, mul, mad, ss } = AF_BM, { mv, mm, mT, rotZ, frame } = HDB1, W1 = typeof window !== 'undefined' ? window : {}, EL = 0.62, PITCH = EL * 180 / Math.PI, SE = Math.sin(EL), CE = Math.cos(EL), VIEW = [0, CE, SE], LR = ['L', 'R'];
  const now = () => performance.now(), low = () => { try { return !!(typeof st !== 'undefined' && st && st.lowFx); } catch (e) { return false; } };
  let bad = 0, badAt = 0, menuT = 0, ticking = 0; const seen = { menu: 0, card: 0, page: 0, seen: 0 }, PIC = ['menu', 'card', 'page'], fought = () => HDRZ.wanted.some(w => !PIC.includes(w)), stats = { ms: 0, n: 0, W: 0, H: 0, fell: 0 };
  const fail = e => { bad++; badAt = now(); try { console.warn('Raziel HD: ' + String(e && e.stack || e)); } catch (q) {} };
  let can = null; const able = () => { if (AF_ART.gl) return AF_ART.usable(); if (can == null) { can = AF_ART.hold('raziel:ask', {}); AF_ART.release('raziel:ask'); } return can; };
  const on = () => W1.__HD !== 0 && !low() && bad < 3 && able(), ready = lv => HDRZ.made(lv) && AF_ART.ready('raziel', false);
  /* for a fight, after him: what his powers and The Book of Two Heavens are made of (31t3, 31t6), in slices too, let go with him */
  const WRK = () => [typeof RAZIEL_PEN !== 'undefined' ? RAZIEL_PEN : null, typeof RAZIEL_BOOK !== 'undefined' ? RAZIEL_BOOK : null].filter(Boolean), extra = wait => !fought() || WRK().every(q => q.make(wait));
  /* made in the browser's idle moments, a few ms each, until whoever wants him has him (a page that never idles still gives him a share: a menu more than a fight) */
  function run() { if (ticking) return; ticking = 1; const go = () => { const f = ms => { ticking = 0; try { if (!HDRZ.wanted.length || (HDRZ.tick(ms) && extra(false))) return; } catch (e) { fail(e); return; } if (bad < 3) { ticking = 1; go(); } }; if (typeof requestIdleCallback === 'function') requestIdleCallback(d => { const fight = fought(); f(d.didTimeout ? (fight ? 4 : 9) : Math.max(1, Math.min(fight ? 6 : 12, d.timeRemaining() - 1))); }, { timeout: fought() ? 60 : 20 }); else setTimeout(() => f(fought() ? 3 : 8), 24); }; go(); }
  function warm(who) { if (!on()) return false; try { if (!HDRZ.want(who || 'party', 1)) return false; run(); return true; } catch (e) { fail(e); return false; } }
  const jobs = who => { const L = [() => warm(who)], t = f => () => { if (HDRZ.wanted.length) try { f(); } catch (e) { fail(e); } }; for (let i = 0; i < 26; i++) L.push(t(() => HDRZ.step(20, 1))); L.push(t(() => HDRZ.step(1e9, 1)), t(() => AF_ART.ready('raziel', true)), t(() => { for (let i = 0; i < 24 && !HDRZ.tick(2); i++); })); for (let i = 0; i < 14; i++) L.push(t(() => { const t0 = now(); while (now() - t0 < 24 && !extra(true)); })); L.push(t(() => { for (let i = 0; i < 400 && !extra(true); i++); })); return L; };
  const release = who => { try { const w = who || 'party'; if (HDRZ.wanted.includes(w) && !HDRZ.wanted.some(v => v !== w && !PIC.includes(v))) for (const q of WRK()) q.drop(); return HDRZ.let(w); } catch (e) { return false; } };
  function passing(who) { seen[who] = now(); if (!HDRZ.wanted.includes(who) && !HDRZ.want(who, who === 'menu' ? 0 : 1)) return false; if (!menuT) menuT = setInterval(() => { let n = 0; for (const k in seen) if (HDRZ.wanted.includes(k)) { if (now() - seen[k] > 5000) release(k); else n++; } if (!n) { clearInterval(menuT); menuT = 0; } }, 1500); return true; }
  function menu(lv) { if (lv === 0 && ready(1) && fought()) return true; const have = ready(1) || ready(0); passing('card'); if (!lv) passing('menu'); run(); return have; }
  function soon(who, f) { if (!on()) { setTimeout(f, 0); return false; } passing(who); run(); const t0 = now(), iv = setInterval(() => { seen[who] = now(); if (ready(1) || !on() || now() - t0 > 60000) { clearInterval(iv); f(); } else run(); }, 50); return true; }
  let kept = 0; function keep(f) { if (!on() || kept) return; passing('page'); run(); kept = setInterval(() => { let y = false; try { y = !!f(); } catch (e) {} if (y && on()) { if (!HDRZ.wanted.includes('page')) { passing('page'); run(); } seen.page = now(); } else { clearInterval(kept); kept = 0; } }, 400); }
  function whole() { if (!on() || ready(1)) return; try { passing('card'); HDRZ.step(1e9, 1); AF_ART.ready('raziel', true); } catch (e) { fail(e); } }

  /* his reach round each bone, for the frame he is drawn in and his effects are laid round */
  const REACH = [['body', 0.75], ['rump', 0.5], ['skL', 0.8], ['skR', 0.8], ['f0', 0.36], ['f1', 0.36], ['f2', 0.34], ['f3', 0.34], ['t6', 0.25], ['t12', 0.25], ['tip', 0.65], ['nL5', 0.35], ['nR5', 0.35]];
  /* the old anchors moved onto the new body: P its bones, q px a unit */
  function out(r0, N, X, Y, q, S) { const yaw = r0.yaw || 0, Rz = rotZ(yaw), HS = HDRZ.HS, scr = p => { const w = mv(Rz, p); return [X + w[0] * q, Y + (w[1] * SE - w[2] * CE) * q]; }, xy = (p, o) => { const s = scr(p); o.x = s[0]; o.y = s[1]; return o; }, at = (b, p) => { const n = N[b]; return add(n.o, mul(mv(n.R, p), n.s == null ? 1 : n.s)); };
    const r = Object.assign({}, r0); r.hd = true; r.steps = r0.steps.slice(); r.feet = r0.feet.map(f => Object.assign({}, f)); let b = [1e9, 1e9, -1e9, -1e9]; const put = (p, d) => { const s = scr(p), e = d * q; b = [Math.min(b[0], s[0] - e), Math.min(b[1], s[1] - e), Math.max(b[2], s[0] + e), Math.max(b[3], s[1] + e)]; }; for (const [n, d] of REACH) put(N[n].o, d);
    for (let s = 0; s < 2; s++) { const l = LR[s], g = s ? -1 : 1, m = r0['mouth' + l], jw = m.open || 0, mp = at('sk' + l, [0.96 * HS, 0, (-0.13 - 0.10 * jw) * HS]), md = mv(N['sk' + l].R, [Math.cos(jw * 0.3), 0, -Math.sin(jw * 0.3)]), s0 = scr(mp), s1 = scr(mad(mp, md, 0.2)), dx = s1[0] - s0[0], dy = s1[1] - s0[1], dl = Math.hypot(dx, dy) || 1;
      r['mouth' + l] = Object.assign({}, m, { x: s0[0], y: s0[1], dx: dx / dl, dy: dy / dl, p3: mul(mp, 10), f3: md }); r['throat' + l] = xy(at('sk' + l, [0.25 * HS, 0, -0.12 * HS]), {}); r['head' + l] = xy(at('sk' + l, [0.30 * HS, 0, 0.08 * HS]), {}); r['eyes' + l] = [1, -1].map(e => scr(at('sk' + l, [0.43 * HS, e * 0.19 * HS, 0.09 * HS]))); r['vent' + l] = xy(at('sk' + l, [0.90 * HS, 0.07 * HS, 0.05 * HS]), {});
      const c = N['co' + l]; r['core' + l] = xy(c.o, { r: HDRZ.CR * (c.s || 1) * q, p3: mul(c.o, 10) }); const w = N['k0' + l], w2 = mv(Rz, w.R.x), cr = r0['crown' + l]; if (cr) r['crown' + l] = Object.assign({}, cr, xy(w.o, { r: Math.max(w.s * q, 0.001) > 1 ? w.s * q : cr.r, p3: mul(w.o, 10), nrm: w.R.x, ang: Math.atan2(-(w2[1] * SE - w2[2] * CE), w2[0]) })); if (w.s > 0.05) put(w.o, w.s * 1.45);
      r['wingRoot' + l] = xy(N['wu' + l].o, {}); const tp = at('f' + l + 4, [HDRZ.FT[4][3], 0, 0]), t2 = at('f' + l + 6, [HDRZ.FT[6][3], 0, 0]), t3 = at('f' + l + 21, [HDRZ.FT[21][3], 0, 0]), t4 = at('f' + l + 1, [HDRZ.FT[1][3], 0, 0]); r['wingTip' + l] = xy(t2, { p3: mul(t2, 10) }); for (const p of [tp, t2, t3, t4]) put(p, 0.42); put(N['wm' + l].o, 0.6); r['wrist' + l] = xy(N['wm' + l].o, {}); }
    const tt = at('tip', [0.42, 0, 0.12]); r.tailTip = xy(tt, {}); r.tailBladeL = xy(at('tip', [0.36, -0.16, 0.1]), {}); r.tailBladeR = xy(at('tip', [0.36, 0.16, 0.1]), {}); r.bb = b; r.scr = scr; r.q = q; r.N = N; return r; }
  const dev = c => { const m = c.getTransform ? c.getTransform() : null; return m ? Math.max(0.25, Math.hypot(m.a, m.b)) : 1; };
  /* the light in him: f0 the reactors and the charges, f1 the eyes, the plates, the coming and the going */
  const FLOW = [0, 0.35, 0.75, 1];
  function light(S, r) { const rz = S._rz || {}, t = S.t || 0, fin = cl(S.final || 0), up = Math.max(cl(rz.cUp || 0) * 0.5, cl(rz.cDet || 0) * 0.35), k = r.k, chL = cl(S.chargeL || 0), chR = cl(S.chargeR || 0), al = cl(rz.cAl || 0), base = [0, 0.70, 0.85, 0.95][k], roar = cl(rz.roar || 0), en = S.enter == null ? 1 : cl(S.enter), dis = cl(S.dissolve || 0);
    return { f0: [base + 0.10 * Math.sin(t * 2.6) + fin * 0.8 + up + al * 0.35 + chL * 0.4, base + 0.07 * Math.sin(t * 1.7) + fin * 0.8 + up + al * 0.35 + chR * 0.4, chL, chR], f1: [0, 1 + fin * 0.7 + roar * 0.4 + 0.2 * Math.max(chL, chR), 0.25 * roar + 0.55 * Math.max(chL, chR) + 0.5 * fin + 0.10 * Math.sin(t * 1.15), dis > 0 ? dis : en < 1 ? 1 - ss(0.12, 0.92, en) : 0], flow: FLOW[k] * (1 - dis) * ss(0.7, 1, en) }; }

  let IDS = 0;
  const BALL = [0, -0.8, 1.3, 8.0];   /* v667: (he always lies within this ball: it is not measured from every bone again, 30a2 pass) */
  function draw(c, X, Y, size, S, o) {
    o = o || {}; if (!on() || !S) return null; const RG = RAZIEL_GL, k = (S.evo || 1) >= 7 ? 3 : (S.evo || 1) >= 4 ? 2 : 1, q = size / RG.HEIGHT[k] * 10, inst = !o.still, lv = inst || q * dev(c) < 95 ? 1 : 0, gone = (S.dissolve || 0) > 0.985;
    try {
      if (inst) { if (!HDRZ.wanted.some(w => w !== 'menu' && w !== 'card')) passing('seen'); if (!ready(1)) { run(); const en = S.enter == null ? 1 : S.enter; HDRZ.tick(en < 0.6 ? 12 : 4); if (!ready(1) && !(HDRZ.made(0) && AF_ART.ready('raziel', false))) { if (en < 0.6) return RG.solve(X, Y, size, S, o); stats.fell++; return null; } } }      /* (while he is still being put together there is little to see: better a moment of light than another body) */
      else if (!ready(lv) && !menu(lv)) return null; { const n = inst ? 'seen' : lv ? 'card' : 'menu'; if (HDRZ.wanted.includes(n)) seen[n] = now(); else if (!inst && !fought()) passing(n); }
      const t0 = now(); let O = o; if (o.vw == null && o.fit !== false && RG.H.visBox) { const vb = RG.H.visBox(c); if (vb) O = Object.assign({}, o, { vw: vb[2] - vb[0] - 4 }); }      /* (the same measure of the view as the old one takes: its wings are cut to it once) */
      const R = HDRZ.read(S, X, Y, size, O); if (!R) return null; if (o.pre) o.pre(R.N, R.out); const N = R.N, r = out(R.out, N, X, Y, q, S), alpha = o.alpha == null ? 1 : o.alpha, L = light(S, r);
      if (!o.noDraw && alpha > 0.004 && (!gone || o.more) && q > 0.5) { const d = dev(c) * (inst && typeof GQ !== 'undefined' ? GQ.animaK() : 1), span = Math.max(r.bb[2] - r.bb[0], r.bb[3] - r.bb[1]) * 1.12 / q, px = o.px ? Math.min(q * d, o.px) : Math.max(12, Math.min(q * d, (inst ? 1200 : 1800) / Math.max(1, span)));
        let it = gone ? [] : HDRZ.items(N, { lv, yaw: r.yaw, view: VIEW, f0: o.f0 || L.f0, f1: o.f1 || L.f1, flow: o.flow == null ? L.flow : o.flow, skip: o.skip, only: o.only }); if (o.more) it = (typeof o.more === 'function' ? o.more(N, r) : o.more).concat(it); if (!it.length) { if (o.into) o.into.on = 0; return r; }
        const l = AF_ART.live(it, { px, pitch: PITCH, light: HDRZ.LIGHT, shadow: 0, ink: 0.6, inkFire: 1, t: (S.t || 0) % 600, sky: inst ? 0 : 1, ss: inst ? 1.6 : 2, relief: HDRZ.RELIEF, most: inst ? 0 : 2.4e6, wait: !inst, box: o.box || null, slot: inst && !o.into ? 'raziel ' + (S._hrId || (S._hrId = ++IDS)) : null, first: 1, flex: inst ? 1 : 0, into: o.into || null, ball: inst ? BALL : null });
        if (!l) { if (inst) stats.fell++; return null; } const bb = [X - l.ax * q / l.k, Y - l.ay * q / l.k, X + (l.sw - l.ax) * q / l.k, Y + (l.sh - l.ay) * q / l.k]; if (o.into) { const t = o.into; t.sw = l.sw; t.sh = l.sh; t.bb = bb; t.on = 1; } else { c.save(); c.imageSmoothingEnabled = true; AF_ART.blit(c, l, X, Y, q, alpha); c.restore(); } if (!o.box) r.bb = bb; stats.W = l.sw; stats.H = l.sh; } else if (o.into) o.into.on = 0;
      stats.ms = stats.ms * 0.9 + (now() - t0) * 0.1; stats.n++; if (bad && now() - badAt > 20000) bad = 0; if (inst && !AF_ART.staged) AF_ART.pump(2); return r;
    } catch (e) { fail(e); return null; }
  }
  return { get gl() { return AF_ART.gl; } /* (tests: to lose it) */, kit: () => AF_ART.mem(), on, ready, warm, soon, keep, whole, jobs, release, draw, light, run, stats, PITCH, VIEW, get fails() { return bad; }, reset() { bad = 0; } };
})();
if (typeof window !== 'undefined') window.RAZIEL_HD = RAZIEL_HD;
