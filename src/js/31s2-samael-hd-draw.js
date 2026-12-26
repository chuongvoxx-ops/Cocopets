/* ---------- HD (v646) · SAMAEL: his new body (31s1, HDSM) behind the old model's own door (02f5, SAMAEL_GL) ----------
   Everything that shows him asks SAMAEL_GL (AnimaArt, 20g4's fight, the Gate of Aries, the menus); SAMAEL_GL asks SAMAEL_HD first and draws the old model
   when that says no: no WebGL2 or a software rasteriser (unless window.__AF_GL = 1), fewer effects, window.__HD = 0, a lost context, a model not made yet.
     on()            may the new body be drawn here?            ready(lv)   is a level of it made and its program linked?
     warm(who)       someone wants him in a fight: the kit held (AF_ART.hold), his fight level made a few ms at a time, never in one go;  release(who): gone
     draw(c, o)      as SAMAEL_GL.draw: { X, Y (his feet), K (px a unit of the OLD model), P, k, alpha, inst } -> the points his effects need, in the old model's
                     names and sizes (hornTips, eyes, core, coreR, feet, unit, bb ...), or null
     under(c, o)     the third form's orbit rings, in a fight only: laid on the ground pass, so that every red warning and every body lies over them; the body's own
                     picture then shows them only where they pass before him
   A picture without an instance (a menu, the Ascension): the full level when it is large; whichever level is made stands in for the other. Nothing here is ever made in one
   go: until he is ready the old model draws, and a menu shows a stand-in and asks to be told (soon). He is let go five seconds after the last picture.
     soon(who, f)    make him in idle slices, then f() (also when he cannot be made);   keep(f)   hold him while f() says so (a page that leads to the Ascension)
     whole()         his fight level now, in one go: only for a ceremony that starts before the slices are done ---------- */
var SAMAEL_HD = (() => {
  if (typeof HDSM === 'undefined' || !HDSM) return null;
  const { cl, add, sub, mul, mad } = AF_BM, { mv, mm, mT, rotX, rotY, rotZ } = HDB1, W1 = typeof window !== 'undefined' ? window : {}, K1 = HDSM.K1, EL = 0.62, PITCH = EL * 180 / Math.PI, SE = Math.sin(EL), CE = Math.cos(EL), VIEW = [0, CE, SE];
  const now = () => performance.now(), low = () => { try { return !!(typeof st !== 'undefined' && st && st.lowFx); } catch (e) { return false; } };
  let bad = 0, badAt = 0, menuT = 0, ticking = 0; const seen = { menu: 0, card: 0, page: 0, seen: 0 }, PIC = ['menu', 'card', 'page'], fought = () => HDSM.wanted.some(w => !PIC.includes(w)); const stats = { ms: 0, n: 0, W: 0, H: 0, fell: 0 };
  const fail = e => { bad++; badAt = now(); try { console.warn('Samael HD: ' + String(e && e.message || e)); } catch (q) {} };
  /* (asked once with the kit held for a moment, so that the question alone leaves no context open) */
  let can = null; const able = () => { if (AF_ART.gl) return AF_ART.usable(); if (can == null) { can = AF_ART.hold('samael:ask', {}); AF_ART.release('samael:ask'); } return can; };
  const on = () => W1.__HD !== 0 && !low() && bad < 3 && able();
  const ready = lv => HDSM.made(lv) && AF_ART.ready('samael', false);
  /* vNEXT: for a fight, after him, what Wrath of the Fallen is made of (31s5): in slices too, and let go with him */ const WR1 = () => (typeof SAMAEL_WRATH !== 'undefined' ? SAMAEL_WRATH : null), ruin = wait => { const Q = WR1(); return !Q || !fought() || Q.make(wait); };
  /* made in the browser's idle moments, a few ms each, until whoever wants him has him */
  function run() { if (ticking) return; ticking = 1; const go = () => { const f = ms => { ticking = 0; if (fought() && HDSM.made(1) && typeof SAMAEL_FX !== 'undefined' && SAMAEL_FX) SAMAEL_FX.warm(); try { if (!HDSM.wanted.length || (HDSM.tick(ms) && ruin(false))) return; } catch (e) { fail(e); return; } if (bad < 3) { ticking = 1; go(); } }; if (typeof requestIdleCallback === 'function') requestIdleCallback(d => { const fight = fought(); f(d.didTimeout ? (fight ? 4 : 9) : Math.max(1, Math.min(fight ? 6 : 12, d.timeRemaining() - 1))); }, { timeout: fought() ? 60 : 20 }); else setTimeout(() => f(fought() ? 3 : 8), 24); };   /* (a page that never idles still gives him a share: a menu more than a fight) */ go(); }
  function warm(who) { if (!on()) return false; try { if (!HDSM.want(who || 'party', 1)) return false; run(); return true; } catch (e) { fail(e); return false; } }
  /* behind a loading screen: the same, whole when its last job is done (his shapes in slices, then his programs and his meshes) */
  const jobs = who => { const L = [() => warm(who)], t = f => () => { if (HDSM.wanted.length) try { f(); } catch (e) { fail(e); } }; for (let i = 0; i < 24; i++) L.push(t(() => HDSM.step(20, 1))); L.push(t(() => HDSM.step(1e9, 1)), t(() => AF_ART.ready('samael', true)), t(() => { for (let i = 0; i < 20 && !HDSM.tick(2); i++); })); for (let i = 0; i < 14; i++) L.push(t(() => { const t0 = now(); while (now() - t0 < 24 && !ruin(true)); })); L.push(t(() => { for (let i = 0; i < 400 && !ruin(true); i++); })); /* vNEXT */ return L; };
  const release = who => { try { { const Q = WR1(), w = who || 'party'; if (Q && HDSM.wanted.includes(w) && !HDSM.wanted.some(v => v !== w && !PIC.includes(v))) Q.drop(); } /* vNEXT */ return HDSM.let(who || 'party'); } catch (e) { return false; } };
  /* the two names nobody ends (a picture in a menu; a fight that never asked ahead): let go when they have not been drawn for five seconds */
  function passing(who) { seen[who] = now(); if (!HDSM.wanted.includes(who) && !HDSM.want(who, who === 'menu' ? 0 : 1)) return false; if (!menuT) menuT = setInterval(() => { let n = 0; for (const k in seen) if (HDSM.wanted.includes(k)) { if (now() - seen[k] > 5000) release(k); else n++; } if (!n) { clearInterval(menuT); menuT = 0; } }, 1500); return true; }
  /* a picture's level is not made: ask for it, in slices; true when the other one can stand in (in a fight the full one is never made). Small pictures take the fight's level, whose rings are fewer and thicker */
  function menu(lv) { if (lv === 0 && ready(1) && fought()) return true; const have = ready(1) || ready(0); passing('card'); if (!lv) passing('menu'); run(); return have; }
  function soon(who, f) { if (!on()) { setTimeout(f, 0); return false; } passing(who); run(); const t0 = now(), iv = setInterval(() => { seen[who] = now(); if (ready(1) || !on() || now() - t0 > 60000) { clearInterval(iv); f(); } else run(); }, 50); return true; }
  let kept = 0; function keep(f) { if (!on() || kept) return; passing('page'); run(); kept = setInterval(() => { let y = false; try { y = !!f(); } catch (e) {} if (y && on()) { if (!HDSM.wanted.includes('page')) { passing('page'); run(); } seen.page = now(); } else { clearInterval(kept); kept = 0; } }, 400); }
  function whole() { if (!on() || ready(1)) return; try { passing('card'); HDSM.step(1e9, 1); AF_ART.ready('samael', true); } catch (e) { fail(e); } }

  /* the places the effects ask for, on his body at rest: [bone, place] */
  const at = (n, p) => { const r = HDSM.rest()[n]; return [n, mv(mT(r.R), sub(p, r.o))]; }, loc = (n, p) => [n, p]; let PT = null;
  function points() { if (PT) return PT; const T = HDSM.HL * HDSM.HS, H = HDSM.HS, tip = s => { const L = HDSM.hornPts(s); return L[L.length - 1]; }, seg = (s, u) => { const L = HDSM.hornPts(s); return L[Math.round(u * (L.length - 1))]; };
    return (PT = { hornTips: [1, -1].map(s => at(s > 0 ? 'hornR' : 'hornL', tip(s))), hornSegs: [1, -1].flatMap(s => [0.12, 0.34, 0.56, 0.78].map(u => at(s > 0 ? 'hornR' : 'hornL', seg(s, u)))), hornRings: [1, -1].flatMap(s => [0.2, 0.45, 0.7].map(u => at(s > 0 ? 'hornR' : 'hornL', seg(s, u)))),
      eyes: [1, -1].map(s => loc('head', [0.56 * T, s * 0.19 * H, 0.05 * H])), mouth: loc('head', [0.80 * T, 0, -0.13 * H]), nose: loc('head', [0.98 * T, 0, -0.10 * H]), head: loc('head', [0.35 * T, 0, 0]), vents: [1, -1].map(s => at('body', [0.30, s * 0.55, 1.80])), jp: [1, -1].map(s => at('body', [0.15, s * 0.56, 1.95])), jq: [1, -1].map(s => at('body', [-0.10, s * 0.92, 2.45])),
      fparts: [1, -1].flatMap(s => [at('crown', [-0.55, s * 0.60, 2.62]), at('crown', [-0.90, s * 0.66, 3.10])]), dorsal: [0.35, 0.05, -0.25, -0.55].map(x => at('body', [x, 0, 2.20])), back: at('body', [0.0, 0, 2.05]), top: at('head', [0.95, 0, 3.05]), chest: at('body', [1.18, 0, 1.35]), flank: [1, -1].map(s => at('body', [-0.2, s * 0.42, 1.5])), tail: loc('tip', [0.2, 0, 0]) }); }
  /* his reach round each bone, for the frame his effects are laid round (his whole body, the crown too, not the orbits) */
  const REACH = [['body', 0.7], ['rump', 0.5], ['head', 0.5], ['hornL', 0.95], ['hornR', 0.95], ['h0', 0.25], ['h1', 0.25], ['h2', 0.25], ['h3', 0.25], ['t5', 0.2], ['t8', 0.2], ['t11', 0.2], ['tip', 0.3], ['r0', 0.9], ['r3', 0.95], ['r1', 0.85]];

  /* vNEXT (Wrath of the Fallen, 31s4..31s6): o.M his hooves and tail given, not planted by 02f5 (his film knows where each stands); o.whole { th, ro, c, d, st }: all of him turned about c (nose down, rolled),
     moved by d, drawn out by st along his length (his crown laid back and close); o.more: other things in the same picture (the rock he stands on, rings, chains: what is before what is right), o.skip a part of him left out, o.into a texture of the caller's (30a2 live: no copy) */
  function turned(N, w) { const R = mm(rotY(w.th || 0), rotX(w.ro || 0)), c = w.c, d = w.d; for (const k in N) { const n = N[k]; n.R = mm(R, n.R); { const v = sub(n.o, c); if (w.st) { v[0] *= w.st; if (/^r\d/.test(k)) { const k0 = N0R(N, c, w.st); v[0] = k0[0] + (v[0] - k0[0]) * 0.62; v[1] *= 0.62; v[2] = k0[2] + (v[2] - k0[2]) * 0.62; n.s = (n.s == null ? 1 : n.s) * 0.66; } } n.o = add(add(c, d), mv(R, v)); } if (n.leg) n.leg = mm(R, n.leg); } return N; }
  const CR0 = [0, 0, 0], N0R = (N, c, st) => { CR0[0] = -0.62 * st; CR0[2] = 0.62; return CR0; };   /* (where his crown is drawn together when he is stretched: behind the withers) */
  let IDS = 0;
  /* one picture's frame: the pose with its turnings summed up, his bones, the way from his space to the canvas */
  function look(o, inst) { const P = o.P, q = o.K * (o.scale || 1) / K1; let Q = P; if (inst) { const S = inst.hdS || (inst.hdS = { t: P.t || 0, a: P.t || 0, b: P.t || 0 }), dt = cl((P.t || 0) - S.t, 0, 0.1); S.t = P.t || 0; S.a += dt * (0.4 + 0.6 * (P.hornSpin || 1) + 2.5 * cl(P.mech || 0) + 2 * cl(P.heat || 0)); S.b += dt * (0.6 + 0.4 * (P.hornSpin || 1) + 3 * cl(P.heat || 0) + 5 * cl(P.crown || 0)); Q = Object.assign({}, P, { sp1: S.a, sp2: S.b }); } return { P: Q, q }; }
  function out(o, N, P, q, M) { const Rz = rotZ(P.yaw || 0), X0 = o.X, Y0 = o.Y, scr = p => { const w = mv(Rz, p); return [X0 + w[0] * q, Y0 + (w[1] * SE - w[2] * CE) * q]; }, on1 = a => { const n = N[a[0]]; return scr(add(n.o, mul(mv(n.R, a[1]), n.s == null ? 1 : n.s))); }, S = points(), u = q * K1, r = { hd: true, fparts: S.fparts.map(on1), jets: S.jp.map((a, i) => ({ p: on1(a), q: on1(S.jq[i]) })) };
    for (const k of ['hornTips', 'hornSegs', 'hornRings', 'eyes', 'vents', 'dorsal']) r[k] = S[k].map(on1); for (const k of ['mouth', 'nose', 'head', 'back', 'top', 'chest']) r[k] = on1(S[k]); r.tailTip = on1(S.tail); r.flankWin = S.flank.map(on1);
    r.feet = [0, 1, 2, 3].map(i => { const f = N['h' + i].o; return scr([f[0], f[1], 0]); }); r.lifts = [0, 1, 2, 3].map(i => N['h' + i].o[2] / K1); let b = [1e9, 1e9, -1e9, -1e9]; for (const [n, d] of REACH) { const m = N[n], z = m.s == null ? 1 : m.s; if (z < 0.05) continue; const p = scr(m.o), e = d * z * q; b = [Math.min(b[0], p[0] - e), Math.min(b[1], p[1] - e), Math.max(b[2], p[0] + e), Math.max(b[3], p[1] + e)]; } if (b[2] < b[0]) b = [X0 - u * 6, Y0 - u * 14, X0 + u * 6, Y0]; r.bb = b;
    r.unit = u; r.core = scr(N.core.o); r.coreR = 0.62 * u * (N.core.s || 1); r.ground = [X0, Y0]; r.coreVis = cl((Math.sin(P.yaw || 0) * CE + 0.5) / 0.7 + 0.15); r.steps = M ? M.steps : null; return r; }
  const dev = c => { const m = c.getTransform ? c.getTransform() : null; return m ? Math.max(0.25, Math.hypot(m.a, m.b)) : 1; };
  const lightOf = () => HDSM.LIGHT;

  function draw(c, o) {
    if (!on()) return null; const G = SAMAEL_GL, inst = o.inst || null, P0 = o.P, lv = inst || o.K / K1 * dev(c) < 100 ? 1 : 0;
    try {
      if (inst) { if (!HDSM.wanted.some(w => w !== 'menu' && w !== 'card')) passing('seen'); if (!ready(1)) { run(); HDSM.tick((P0.asm == null ? 1 : P0.asm) < 0.55 ? 12 : 4); if (!ready(1) && !(HDSM.made(0) && AF_ART.ready('samael', false))) { if ((P0.asm == null ? 1 : P0.asm) < 0.55) { const v = look(o, null); return out(o, HDSM.pose(v.P, null, null, null), v.P, v.q, null); } stats.fell++; return null; } } }      /* (while he is still being put together out of the air there is little to see: better a moment of light than another body) */
      else if (!ready(lv) && !menu(lv)) return null; { const n = inst ? 'seen' : lv ? 'card' : 'menu'; if (HDSM.wanted.includes(n)) seen[n] = now(); else if (!inst && !fought()) passing(n); }
      const t0 = now(), LF = G.life(P0), M = o.M || (inst ? G.motion(inst, P0, HDSM.RIG, LF) : null), gait = M ? null : G.gait(P0.ph || 0, cl(P0.mv || 0), P0.gaitK || 1, cl(P0.gal || 0)), v = look(o, inst), P = v.P, q = v.q, N0 = HDSM.pose(P, M, LF, gait), N = o.whole ? turned(N0, o.whole) : N0, r = out(o, N, P, q, M), alpha = o.alpha == null ? 1 : o.alpha;
      if (alpha > 0.004 && ((P.dis || 0) < 0.995 || o.more) && q > 0.5) { const d = dev(c) * (inst && typeof GQ !== 'undefined' ? GQ.animaK() : 1), span = Math.max(r.bb[2] - r.bb[0], r.bb[3] - r.bb[1]) * (P.shell > 0.02 ? 1.5 : 1.25) / q, px = o.px ? Math.min(q * d, o.px) : Math.max(12, Math.min(q * d, (inst ? 1100 : 1700) / Math.max(1, span)));
        let it = (P.dis || 0) < 0.995 && !o.gone ? HDSM.items(P, { M, LF, G: gait, view: VIEW, lv, atop: !!inst, N, skip: o.skip }) : []; if (o.more) it = (typeof o.more === 'function' ? o.more(N, P.yaw || 0) : o.more).concat(it); if (!it.length) { if (o.into) o.into.on = 0; return r; } const l = AF_ART.live(it, { px, pitch: PITCH, light: lightOf(), shadow: 0, ink: 0.6, inkFire: 1, t: (P.t || 0) % 600, sky: inst ? 0 : 1, ss: inst ? 1.6 : 2, wait: !inst, box: o.box || null, slot: inst && !o.into ? 'samael ' + (inst.hdId || (inst.hdId = ++IDS)) : null, flex: inst ? 1 : 0, into: o.into || null });   /* vNEXT: on the kit's sheet (30a2: one copy a frame for all that lives) */
        if (!l) { if (inst) stats.fell++; return null; } if (o.into) { const t = o.into; t.sw = l.sw; t.sh = l.sh; t.bb = [o.X - l.ax * q / l.k, o.Y - l.ay * q / l.k, o.X + (l.sw - l.ax) * q / l.k, o.Y + (l.sh - l.ay) * q / l.k]; t.on = 1; } else { c.save(); c.imageSmoothingEnabled = true; AF_ART.blit(c, l, o.X, o.Y, q, alpha); c.restore(); } stats.W = l.sw; stats.H = l.sh; }
      stats.ms = stats.ms * 0.9 + (now() - t0) * 0.1; stats.n++; if (bad && now() - badAt > 20000) bad = 0; if (inst && !AF_ART.staged) AF_ART.pump(2); return r;
    } catch (e) { fail(e); return null; }
  }
  function under(c, o) {
    if (!on() || !o.P || (o.P.k || o.k) !== 3 || !ready(1) || (o.P.asm != null && o.P.asm < 0.97) || (o.alpha != null && o.alpha < 0.01)) return false;
    try { const inst = o.inst, S = inst && inst.hdS, v = look(o, null), P = S ? Object.assign({}, v.P, { sp1: S.a, sp2: S.b }) : v.P, M = inst && inst.smM || null, it = HDSM.items(P, { M, view: VIEW, lv: 1, only: 'orbit' }); if (!it.length) return false;
      const l = AF_ART.live(it, { px: Math.min(v.q * dev(c), 260), pitch: PITCH, light: lightOf(), shadow: 0, ink: 0.4, t: (P.t || 0) % 600, ss: 1.4, slot: 'samael orbits' /* vNEXT */ }); if (!l) return false; AF_ART.blit(c, l, o.X, o.Y, v.q, o.alpha == null ? 1 : o.alpha); return true; } catch (e) { fail(e); return false; }
  }
  return { get gl() { return AF_ART.gl; } /* (tests: to lose it) */, kit: () => AF_ART.mem(), on, ready, warm, soon, keep, whole, jobs, release, draw, under, stats, PITCH, VIEW, get fails() { return bad; }, reset() { bad = 0; } };
})();
if (typeof window !== 'undefined') window.SAMAEL_HD = SAMAEL_HD;
