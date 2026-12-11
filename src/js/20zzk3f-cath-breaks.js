/* ---------- v491 ZP: CATH_BREAKS: everything that stands in Rift 12 breaks (but the machines, the doors and the puzzles) ----------
   The user (v490 play of the Radiant Nave): "Make sure that all props are breakable, I noticed that some props are unbreakable. The
   only things that shouldn't be breakable are the transistor points (jumping machine, zip lining) and doors to the next level."
   What did not break before, and what this file (with the engine's hunks tagged "v491 ZP" in 20l / 20b) changes:
   - The rift's tile props (XE / YE's candles, banners, urns, models, ribs, arches, armillaries, blossoms, lamps, sun / eclipse windows,
     lightning rods; the thirty sculptures of 20zzk3c) always were engine props, but they could only be hit on their FOOT TILE: a tall
     piece tapped on its picture (a rod five tiles high, a rose window, an arch, a tall sculpture) let the shot fly past it. Each now
     carries a BODY (20l setBody: its picture's column above the foot): a pet shot crossing it hits it. The toughest (arch, rib: 6
     blows) take 4 like the other tall ones.
   - Three normal attacks never touched any prop anywhere (20b): the claw swing (shadowclaw), the spark (sparkzap: monsters only) and
     the boomerangs (n_boomerang, starboom: flew through). Now the swing breaks what it sweeps, the spark arcs to a prop it is aimed at
     when no foe is in reach, a boomerang strikes each prop it crosses once.
   - THE CITY INSIDE THE COFFIN (stage 1): its 44 buildings were stage objects (pictures on the district's blocked lots). Each is now an
     EXTRA breakable (20l addExtra): a shot stopped on its lot, an area, a swing hits the nearest one; hit it jolts, sparks, flares in its
     district's colour (GPU); broken it shatters (BREAK_FX, its own picture), a burst of the land's mint and gold light leaves it, and its
     cut-off base stays (the lot stays solid: breaking never opens a street the model has not made).
   NOT breakable, on purpose: the islands' machines (launch pads, zip masts and trolleys, zoom rings: 20zzk3d), the doors (the exit
   archway, the cathedral doors of the city), the puzzles' pieces (the model coffin, the four district windows (they show each district's
   turn), every station / plinth / seal / socket / the dais, the worlds, Irix's gates and pedestals, Ulthess's pylons, Orryg's anchor,
   gates and pedestals), the shrine (walked into for its boon), the traps (hazards: mines, fences, saws).
   GPU: one onOver fn on CATH_PROPS (the buildings' hit flares and break bursts); nothing without the painter (BREAK_FX's own break
   stays). lowFx: fewer rays; reduced motion: no jolt. window.__CATHB = 0 turns this file off (the engine hunks stay). */
var CATH_BREAKS = (() => {
  const HAS_W = typeof window !== 'undefined', TAU = Math.PI * 2;
  const off = () => HAS_W && (window.__CATHB === 0 || window.__CATHP === 0);
  const lowFx = () => !!(typeof st !== 'undefined' && st && st.lowFx);
  const stillFx = () => { try { return !!(typeof reduceMotion !== 'undefined' && reduceMotion); } catch (e) { return false; } };
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const STATS = { bodies: 0, extras: 0, breaks: 0, bursts: 0 };
  /* the toughest pieces (arch, rib: 6) take as many blows as the other tall ones */
  const HP_MAX = 4;
  function tune() { try { const CP = typeof CATH_PROPS !== 'undefined' ? CATH_PROPS : null; if (CP && CP.HPK) for (const k in CP.HPK) if (CP.HPK[k] > HP_MAX) CP.HPK[k] = HP_MAX; } catch (e) {} }
  /* a prop's body: half its picture's width and its height above the feet (tiles), from the kind's own box */
  const BODY = new Map();
  function bodyOf(kind, v) { const key = kind + '|' + (v | 0); if (BODY.has(key)) return BODY.get(key); let out = null;
    try { const CS = typeof CATH_SCULPT !== 'undefined' ? CATH_SCULPT : null, CP = typeof CATH_PROPS !== 'undefined' ? CATH_PROPS : null;
      if (CS && CS.DEF && CS.DEF[kind]) { const e = CS.DEF[kind].ext || [1, 2.2]; out = [clamp(e[0] * 0.45, 0.32, 0.62), clamp(e[1] * 0.92, 1, 4.5)]; }
      else if (CP && CP.DEF && CP.DEF[kind] && CP.DEF[kind].box) { const pv = CP.vOf ? CP.vOf(kind, v).pv : 0, b = CP.DEF[kind].box(pv); out = [clamp(Math.max(-b[0], b[2]) * 0.72, 0.3, 0.7), clamp(-b[1] - 0.1, 0.9, 5.6)]; } } catch (e) { out = null; }
    BODY.set(key, out); return out; }
  /* ---- the walked city's buildings (stage 1) ---- */
  const BURSTS = []; let LIVE = null;
  const CATHT = () => (typeof CATH_TRIALS_GL !== 'undefined' ? CATH_TRIALS_GL : null);
  const glBld = () => { try { const G = CATHT(); return !!(G && G.on && G.on()); } catch (e) { return false; } };
  const MINT = '#9CF0DE', GOLD = '#E6CC8E', BONE = '#F7F3E4';
  function cityPieces(X, mod) { if (!X.breakable || !mod || !mod.blds || !mod.DC) return 0; const M = X.M, MW = M.MW, DC = mod.DC, COL = (mod.CF && mod.CF.COL) || {}; let n = 0;
    for (const B of mod.blds) { const o = B.o; if (!o || o.__zp491) continue; o.__zp491 = 1; const col = COL[B.d] || MINT;
      const e = X.breakable({ kind: 'cathbld', get x() { return o.x; }, get y() { return o.y; }, r: 0.95, h: B.h + 0.5, hp: B.h >= 2.2 ? 4 : 3, el: 'gold', B, col,
        // (a shot stopped on a blocked tile of its district's lot: the nearest standing building within 3.8 tiles takes it)
        at(tx, ty) { const D = DC[B.d]; if (!D || tx < D.x0 || ty < D.y0 || tx >= D.x0 + 13 || ty >= D.y0 + 13) return -1; if (M.props.get(ty * MW + tx) !== 'blank') return -1; const d = Math.hypot(tx + 0.5 - o.x, ty + 0.5 - (o.y - 0.45)); return d < 3.8 ? d : -1; },
        onBreak(q) { STATS.breaks++; const gl = glBld(), h = B.h + (B.kind === 0 ? 1.3 : 0.6);
          try { if (typeof BREAK_FX !== 'undefined' && BREAK_FX.burst) BREAK_FX.burst(X, o.x, o.y - (gl ? 0.45 : 0), { paint: (c, P) => od.call(o, c, 0, 0, P, o), key: 'cathbld|' + B.d + B.i + (gl ? 'g' : ''), w: 2.4, h: h + 0.6, mat: 'pottery', mix: 'stone', size: clamp(h, 1.4, 3.6), rubble: false, cols: [col, '#6E6480', BONE], quiet: !!(q && q.quiet) }); } catch (err) {}
          burst(X, o.x, o.y - (gl ? 0.45 : 0), h, col, GOLD, BONE, MINT, 0.7);
          for (let i = 0; i < (lowFx() ? 5 : 10); i++) { const a = Math.random() * TAU, v = 1 + Math.random() * 2; X.part({ kind: 'glow', x: o.x + (Math.random() - 0.5) * 0.8, y: o.y - 0.3 - Math.random() * h * 0.6, vx: Math.cos(a) * v * 0.5, vy: -0.6 - Math.random() * 0.8, drag: 1, life: 0.6, max: 0.6, size: 0.1 + Math.random() * 0.08, color: i % 3 ? MINT : GOLD }); } } });
      if (!e) continue; n++;
      const od = o.draw; o.zpE = e;
      o.draw = function (c, Xs, Ys, T, oo) { if (e.broken) return stump(c, Xs, Ys, T, oo, B, od, this); if (e.flash > 0 && !stillFx()) { c.save(); c.translate(Math.sin((X.g ? X.g.t : 0) * 60) * T * 0.07, 0); try { od.call(this, c, Xs, Ys, T, oo); } finally { c.restore(); } return; } return od.call(this, c, Xs, Ys, T, oo); }; }
    STATS.extras += n; return n; }
  // (a broken building: its own picture cut off low along a jagged line: its base stays on the lot)
  function stump(c, Xs, Ys, T, oo, B, od, self) { const cut = Ys - T * (glBld() ? 0.98 : 0.5), w = T * 1.7; c.save(); c.beginPath(); c.moveTo(Xs - w, Ys + T); c.lineTo(Xs - w, cut);
    for (let i = 0; i <= 8; i++) { const x = Xs - w + (i / 8) * w * 2, j = ((B.i * 7 + i * 5) % 4) / 3; c.lineTo(x, cut - T * (0.05 + 0.2 * j)); } c.lineTo(Xs + w, Ys + T); c.closePath(); c.clip();
    try { od.call(self, c, Xs, Ys, T, oo); } catch (e) {} c.restore(); }
  /* ---- the light (GPU, through CATH_PROPS's over pass): the buildings' hit flares, their breaks' bursts ---- */
  let REG = false;
  function reg() { if (REG) return; const CP = typeof CATH_PROPS !== 'undefined' ? CATH_PROPS : null; if (!CP || !CP.onOver) return; REG = true; CP.onOver.push((Q, X) => layOver(Q, X)); }
  function layOver(Q, X) { if (off() || !LIVE || LIVE.X !== X) return 0; const T = X.Tz(), lf = lowFx(); let n = 0;
    for (const e of LIVE.extras) { if (e.broken || !(e.flash > 0)) continue; const k = Math.min(1, e.flash * 8), Xs = X.sx(e.x), Ys = X.sy(e.y) - T * (e.B.h * 0.5 + 0.45); Q.glow(Xs, Ys, T * 1.3, e.col, 0.3 * k); Q.glow(Xs, Ys, T * 0.6, BONE, 0.22 * k); n += 2; }
    for (const b of BURSTS) { if (b.X !== X) continue; const u = b.t / b.life, f = Math.pow(1 - u, 1.5), Xs = X.sx(b.x), Yb = X.sy(b.y), Ym = Yb - T * b.h * 0.5;
      Q.glow(Xs, Ym, T * (0.9 + b.h * 0.35) * (0.7 + u * 0.5), b.col, 0.3 * f); Q.glow(Xs, Ym, T * (0.5 + u * 0.4), b.hi, 0.32 * f); Q.glow(Xs, Yb, T * (1.2 + u * 1.2), b.gnd, 0.16 * f, 0.4);
      Q.ring(Xs, Yb, T * (0.5 + u * 1.6), b.ring, 0.2 * f, T * 0.22 * (1 - u * 0.5), 0.45); n += 4;
      if (!lf) { for (let i = 0; i < 5; i++) { const a = b.ph + i / 5 * TAU, r0 = T * 0.3, r1 = T * (0.6 + u * 1.8) * Math.min(1, 0.5 + b.h * 0.25); Q.beam(Xs + Math.cos(a) * r0, Ym + Math.sin(a) * r0 * 0.7, Xs + Math.cos(a) * r1, Ym + Math.sin(a) * r1 * 0.7, T * 0.08 * (1 - u), i % 2 ? b.ring : b.gnd, 0.4 * f); } Q.star(Xs, Ym, T * 0.5 * (1 - u * 0.6) * Math.min(1, 0.6 + b.h * 0.2), 0.6 * f, b.hi); n += 6; } }
    return n; }
  function burst(X, x, y, h, col, ring, hi, gnd, life) { if (BURSTS.length < 16) BURSTS.push({ X, x, y, h, col, ring, hi, gnd, t: 0, life, ph: Math.random() * TAU }); STATS.bursts++; }
  /* the pots and chests of the rift (the engine's, drawn as the land's urns): their break gets a burst of the land's own light too */
  const LANDC = { cathlight: ['#FFB3E0', '#F2D88E', '#FFF0F8'], cathdark: ['#9C88D6', '#C9B8FF', '#E4DAFF'], cathstorm: ['#FFD447', '#C8743E', '#FFFBE0'] };
  function hookPots() { try { const TA = HAS_W ? window.TRAP_ART : null; if (!TA || !TA.broke || TA.broke.__zp491) return; const ob = TA.broke;
      const f = function (p) { const r = ob.apply(this, arguments); try { const X = LIVE && LIVE.X; if (p && X && !off() && X.F) { const C = LANDC[X.F.biome] || [MINT, GOLD, BONE]; burst(X, p.x, p.y + 0.3, p.kind === 'chest' ? 0.9 : 0.7, C[0], C[1], C[2], C[0], 0.5); } } catch (e) {} return r; };
      f.__zp491 = 1; TA.broke = f; } catch (e) {} }
  function tick(dt) { for (let i = BURSTS.length - 1; i >= 0; i--) { BURSTS[i].t += dt; if (BURSTS[i].t >= BURSTS[i].life) BURSTS.splice(i, 1); } }
  /* ---- a stage: bodies on the rift's tall props, the city's buildings ---- */
  function setup(X, self) { let nb = 0; tune();
    if (X.propBody && X.props) for (const p of X.props) { if (p.broken) continue; const b = bodyOf(p.kind, p.v | 0); if (!b) continue; X.propBody(p, b[0], b[1]); nb++; }
    STATS.bodies += nb; const ex = cityPieces(X, self && self.mod);
    BURSTS.length = 0; LIVE = { X, extras: [] }; if (ex) for (const B of self.mod.blds) if (B.o && B.o.zpE) LIVE.extras.push(B.o.zpE); reg(); return nb + ex; }
  function hookRift() { try { const Rf = typeof RIFT_BY_ID !== 'undefined' && RIFT_BY_ID.threshold; if (!Rf || Rf.__zp491 || !Rf.stages) return false; Rf.__zp491 = 1; tune();
    const oe = Rf.everyStage; Rf.everyStage = function (X, self, H) { let a = {}; try { a = oe ? oe.apply(this, arguments) || {} : {}; } catch (e) { a = {}; }
      if (off() || !X || !X.F) return a; try { setup(X, self); } catch (e) { if (typeof console !== 'undefined') console.warn('CATH_BREAKS', e); }
      hookPots(); return Object.assign({}, a, { update(dt) { if (a.update) a.update(dt); tick(dt); } }); };
    return true; } catch (e) { return false; } }
  // (a floor left: nothing of a stage kept)
  function hookDrop() { try { if (typeof DunWorld === 'undefined' || !DunWorld.dropProps || DunWorld.dropProps.__zp491) return; const od = DunWorld.dropProps; const f = function () { try { return od.apply(this, arguments); } finally { LIVE = null; BURSTS.length = 0; } }; for (const k in od) f[k] = od[k]; f.__zp491 = 1; DunWorld.dropProps = f; } catch (e) {} }
  tune(); hookDrop();
  if (!hookRift() && typeof setTimeout === 'function') setTimeout(() => { hookRift(); }, 0);
  const API = { STATS, BURSTS, bodyOf, setup, hookRift, HP_MAX, get live() { return LIVE; } };
  if (HAS_W) window.CATH_BREAKS = API;
  return API;
})();
