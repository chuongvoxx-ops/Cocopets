/* ---------- (v549 LV) Leviathan, The Glacial Sovereign, in a fight: four Ice powers and Exodus ----------
   Summoned, Leviathan (the Pisces Anima, 02e key 'pisces'; its model LEVI_GL, 02fa) fights through the Anima cycle (20g calls tick / fin /
   update and the draw hooks below). Ice (the game's 'frost'). 30 s: the entrance is not counted; about 24 s of powers, then Exodus (6 s),
   started by this module as the time reaches CFG.ult.len, so the whole of it plays inside the 30 s; the expiry never cuts it short (a.judg
   holds the Anima until the last beat). One ordinary power at a time; Exodus interrupts any of them; every timer is state on the Anima
   (no callbacks left behind when it leaves).
   (v554 LA) Livelier: between powers it flies patterns round the pet (a lazy drift, a sweeping pass over to its other side, a half circle
   round the fight, a breach (rising nose up, rolling over nose down), a dive), banking into its turns, pitching with its climbs and dives,
   and plays idles (looking about, a whale song, a fluke flourish, shaking off snow; the oracle blessing, sweeping an arm, looking down at the
   pet). Every power has its anticipation, release and settle on both the whale and the Glacial Oracle, through springs (overshoot, settle)
   driving the model's pose fields (api: turn, vz, stroke, flukeBeat, turbo, pump, recoil, wind; the oracle's arms, fwd, bend, open, palm,
   lean, twist, nod, tilt, sing, halo). The ice is on the GPU (LEVI_ICE, 20g9b, the painter's kinds 1170..1189): ray-cast faceted crystals
   and pillars, frost ferns spreading over the floor, the freezing breath with crystals forming along it, mist, a spiral blizzard, ringing
   frost, the Exodus dome, pooled snow, chips, glints and tumbling shards; a monster Leviathan freezes is encased in crystals that shatter.
     Glacial Surge      the jaw opens and the reactor brightens; a breath of ice from the real mouth to a target, tracking it slowly, leaving
                        a frost trace on the floor: Ice damage each tick and chill.
     Polar Vortex       fins spread, the oracle sweeps an arm: a blizzard turns round a group, wearing and slowing it, drawing eligible
                        monsters in a little (never a boss, a stationary monster or a proxy).
     Winter's Lament    the oracle raises both arms: three rings of frost run out from under it; the third freezes (bosses resist: chill).
     Permafrost Prison  a telegraph on the floor, then pillars of ice (visual only: nothing to collide with) and a heavy blow with a freeze
                        (bosses: chill and a short stun).
   Freezes follow the game's rules (hitMon: a boss never freezes) and a monster frozen by Leviathan cannot be frozen by it again for
   CFG.st.imm s. Exodus: Frost Awakens, Blizzard Rises, World Freezes, Bound One Rises, then the dome: one great blow per target at about
   4.8 s (it stays below Bahamut's Final Judgement). Without the painter the powers act in full with the game's particles (and the model's
   own pillars on a software GL). lowFx thins the cosmetics only; reduced motion: no shake or flash. Pooled FX, capped by quality. */
const LEVI_MOVES = (() => {
  const { sin, cos, hypot, max, min, abs, exp, atan2, sqrt } = Math, PI = Math.PI, TAU = PI * 2;
  const cl = u => (u < 0 ? 0 : u > 1 ? 1 : u), lerp = (a, b, u) => a + (b - a) * u;
  const sstep = (a, b, x) => { const u = cl((x - a) / (b - a)); return u * u * (3 - 2 * u); }, eout = u => 1 - Math.pow(1 - cl(u), 3);
  const bump = (t, a, b, c, d) => sstep(a, b, t) * (1 - sstep(c, d, t)), ex = (r, dt) => 1 - exp(-r * dt);
  const angD = (a, b) => { let d = (a - b) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };
  const FSY = 0.55, SE = sin(0.62), CE = 0.835;
  /* ---- the numbers, all in one place: damage x P (the pet's attack x ANIMA_POWER[form] x 2 in a finale) x formK[form] ---- */
  const CFG = {
    life: 30, enter: 2.4, lvK: 9, formK: [1.15, 1.1, 1.0], dmgK: 5, hover: 1.0,
    move: { side: 1.2, up: 2.5, lean: 3.0, spd: 3.4, acc: 2.2, keep: 2.2, tele: 14, turn: 1.8 },   // (above the pet on screen, a little to its side: long as it is, it stays in view on a narrow screen)
    st: { freeze: 1.0, imm: 3.0 },   // (chill is the game's own: 2.2 s, a boss 1 s)
    surge: { wind: 0.5, dur: 1.1, rec: 0.45, reach: 8.5, w: 0.55, tick: 0.15, dmg: 0.42, track: 1.1, cd: 2.4 },
    vortex: { cast: 0.9, dur: 3.2, R: 2.6, tick: 0.4, dmg: 0.36, pull: 1.2, reach: 8, min: 3, cd: 7 },
    lament: { raise: 0.7, n: 3, gap: 0.35, R: 6.5, spd: 10, dmg: 1.0, rec: 0.5, min: 2, cd: 9 },
    prison: { cast: 0.5, tell: 0.9, R: 1.8, dmg: 2.8, bossStun: 0.6, pillars: 2.2, reach: 10, cd: 8 },
    ult: { len: 6, hit: 4.8, R: 9.5, dmg: 3.6, tick: 0.4, tickD: 0.15 },
    fx: { cap: [48, 22], pillars: [7, 4], ultPillars: [9, 5], cry: [30, 12], enc: [6, 3] },
    // (v554 LA) flight patterns between powers (s) and idles
    pat: { gap: [2.2, 4.2], sweep: 3.4, circle: 4.6, breach: 2.8, dive: 2.4, circR: 3.1 }, idle: { gap: [2.4, 4.6] },
  };
  const COL = { ice: '#9FE8FF', pale: '#EAF8FF', deep: '#14284A', cyan: '#5FE0FF', gold: '#E8D49A', white: '#FFFFFF', mist: '#DDF4FF' };
  const lowFx = () => !!(typeof st !== 'undefined' && st && st.lowFx), rmo = () => typeof reduceMotion !== 'undefined' && !!reduceMotion;
  const GLL = () => (typeof LEVI_GL !== 'undefined' ? LEVI_GL : null);
  const ICE = () => (typeof LEVI_ICE !== 'undefined' ? LEVI_ICE : null);
  /* (v554 LA) a damped spring on o[k] toward tgt (w rad/s, z damping; its velocity kept on o[k + 'V']) */
  function spring(o, k, tgt, w, z, dt) { const kv = k + 'V'; let x = o[k], v = o[kv] || 0; if (x == null || !isFinite(x)) x = tgt; const n = Math.max(1, Math.ceil(dt * 60)), h = dt / n;
    for (let i = 0; i < n; i++) { v += (w * w * (tgt - x) - 2 * z * w * v) * h; x += v * h; } o[k] = x; o[kv] = v; return x; }

  let NTH = 0;
  function create(H) {
    const WHO = 'levi' + (++NTH); let gone = false;   /* v650 HD: the name this fight holds the new body under (LEVI_GL.warm / release) */
    const X = H.X, me = H.me, g = H.g, T = H.T, S = H.S;
    const NMv = () => (typeof self !== 'undefined' && self.NIDHOGG_MOVES) || null;
    /* v650 HD: the new ice (35c) draws what this file lays down; null: the old pictures, whole */
    const HFX = () => (typeof LEVI_FX !== 'undefined' && LEVI_FX && LEVI_FX.can() ? LEVI_FX : null);
    /* v651: Exodus as the parting of the sea (35d: his film, 35d2: what it is made of, 35d3: the stage). While a.lvS.exo is there the stage shows him and everything round him; the rules below go their old way unseen */
    const EXO = () => (HFX() && typeof LEVI_EXO !== 'undefined' && LEVI_EXO && LEVI_EXO.can() ? LEVI_EXO : null), exoOff = L => { if (L && L.exo) { try { LEVI_EXO.free(L.exo); } catch (e) {} L.exo = null; } };
    const gpu = () => { if (HFX()) return true; try { const F = NMv(); return !!(F && F.FGFX && F.FGFX.usable() && ICE()); } catch (e) { return false; } };
    const fgOpen = c => { const F = NMv().FGFX; F.flush(c); return F.begin(c, null); };
    const fgClose = c => { const F = NMv().FGFX; F.flush(c); F.begin(c, null); };
    const WARN = new Set(), wn = (w, e) => { const k = w + ':' + (e && e.message); if (WARN.has(k) || WARN.size > 40) return; WARN.add(k); try { console.warn('Leviathan ' + w + ': ' + (e && e.message)); } catch (e2) {} };
    const sf = X.sfx || {};
    const note = (f, d, ty, v, f1, dl) => { try { if (sf.note) sf.note(f, d, ty, v, f1, dl); } catch (e) {} }, hiss = (d, v, f, dl) => { try { if (sf.hiss) sf.hiss(d, v, f, dl); } catch (e) {} };
    const chime = (f, v) => { try { if (sf.chime) sf.chime(f, v); } catch (e) {} };
    /* the voice: a deep whale tone, the reactor's hum, crystal chimes, wind, cracking ice */
    const SND = { hum() { note(49, 1.4, 'sine', 0.26, 44); note(98, 1.1, 'sine', 0.06, 92, 0.05); }, song() { note(220, 1.3, 'sine', 0.08, 147); note(330, 1.0, 'sine', 0.03, 196, 0.25); },
      call() { note(110, 1.6, 'sine', 0.07, 82); note(165, 1.2, 'sine', 0.03, 247, 0.4); },
      chime(f) { chime(f || 1568, 0.3); }, charge(d) { note(247, d, 'sine', 0.07, 740); hiss(d, 0.04, 3200); }, breath(d) { hiss(d, 0.16, 2400); note(123, d, 'triangle', 0.04, 110); },
      wind(d, v) { hiss(d, v || 0.08, 700); note(87, d, 'sine', 0.04, 98); }, ring() { chime(1976, 0.25); note(660, 0.5, 'sine', 0.05, 1320); },
      crack() { hiss(0.18, 0.2, 5200); note(1046, 0.12, 'square', 0.02, 523); }, freeze() { chime(2349, 0.3); hiss(0.4, 0.1, 6000); }, shatter() { hiss(0.25, 0.14, 7000); chime(2637, 0.18); },
      rise(u) { note(60 + 160 * u, 0.6, 'sine', 0.1 + 0.08 * u, 70 + 190 * u); hiss(0.4, 0.04 + 0.08 * u, 900 + 2000 * u); },
      boom() { note(41, 1.2, 'sine', 0.42, 30); hiss(0.9, 0.3, 1800); chime(1318, 0.4); } };
    const shk = (m, t) => { if (!rmo()) X.shake(m, t); }, fla = (a, c) => { if (!rmo()) X.flash(a, c); };
    let RS = ((Math.random() * 2147483645) | 0) + 1; const rnd = () => (RS = RS * 16807 % 2147483647) / 2147483647;
    let VS = 977; const vr = () => (VS = VS * 16807 % 2147483647) / 2147483647;   // (cosmetic dice: never the decisions')
    const kOf = a => (a.st === 'awaken' || a.lvUlt ? 3 : max(1, min(3, a.k | 0)));
    const pwr = a => H.P(a) * CFG.formK[kOf(a) - 1] * CFG.dmgK; /* v560: dmgK x5 (the user: too weak) */
    const list = () => S.list.filter(a => a.id === 'pisces');
    const sizeT = a => ANIMA_SIZE[kOf(a)] * (a.st === 'awaken' || a.lvUlt ? 1.18 : 1);   // the model's size in tiles (20g's formula)
    const unitT = a => ((a.lvS && a.lvS.sz) || sizeT(a)) / CFG.lvK;                       // tiles a model unit (its eased size)
    const LV = [], liv = () => { LV.length = 0; for (const m of X.mons) if (!m.dead && !m.under && !m.falling && !(m.fobj && m.forward)) LV.push(m); return LV; };
    const pullable = m => !m.boss && !m.still && !m.fobj && !m.under && !m.dead && !m.falling;
    const FX = [], POOL = [], CRY = [], ENC = [];
    let released = true, VORT = null; const CAM = { x: 0, y: 0, k: 1 };   /* v651 */
    /* (pooled effects; cosmetic, so over the cap a new one is simply not made) */
    function fx(kind, x, y, life, R, k) { if (FX.length >= CFG.fx.cap[lowFx() ? 1 : 0]) return null; const f = POOL.pop() || {}; f.kind = kind; f.x = x; f.y = y; f.t = 0; f.life = life; f.R = R == null ? 1 : R; f.k = k == null ? 1 : k; f.s = vr() * 40; f.a = null; f.z = 0; f.x1 = f.y1 = 0; FX.push(f); return f; }
    /* (v554 LA) crystals standing on the floor (world tiles): pillars, spikes, encasements. h tiles tall; ref y the depth they sort by (behind
       a monster: under the bodies; in front: over them); they rise (t from -delay), stand, crack and shatter into shards at their life's end */
    function crystal(x, y, h, life, o) { if (CRY.length >= CFG.fx.cry[lowFx() ? 1 : 0]) return null; o = o || {}; const q = { x, y, h, life, t: -(o.delay || 0), rise: o.rise || 0.25, rr: o.rr || 0.17, lean: o.lean || 0, az: o.az || 0, seed: (vr() * 900) | 0, glow: o.glow == null ? 0.45 : o.glow, ref: o.ref == null ? y : o.ref, m: o.m || null, ox: 0, oy: 0, shat: false, crackT: o.crackT || 0.35, shards: o.shards == null ? 4 : o.shards };
      CRY.push(q); return q; }
    function crysStep(dt) { for (let i = CRY.length - 1; i >= 0; i--) { const q = CRY[i]; q.t += dt; if (q.m && !q.m.dead) { q.x += (q.m.x + q.ox - q.x) * ex(12, dt); q.y += (q.m.y + q.oy - q.y) * ex(12, dt); q.ref = q.m.y; }
        if (!q.shat && q.t >= q.life) { q.shat = true; shatter(q.x, q.y, q.h * 0.5, q.shards, q.h * 0.35); }
        if (q.t >= q.life + 0.12) { CRY[i] = CRY[CRY.length - 1]; CRY.pop(); } } }
    /* (v554 LA) particles (LEVI_ICE's pool): a burst of shards, chips and glints with a puff of mist */
    function shatter(x, y, z, n, sz) { const I = ICE(); if (!I || !gpu()) { X.sparks(x, y - z, COL.pale, 6, 3); return; } const lo = lowFx(), ns = lo ? Math.ceil(n / 2) : n;
      for (let i = 0; i < ns; i++) { const an = vr() * TAU, sp = 1.4 + vr() * 2.2, ms = 0.5 + vr() * 0.6; I.emit({ x, y, z: z * (0.4 + vr() * 0.8), vx: cos(an) * sp, vy: sin(an) * sp * 0.7, vz: 1.5 + vr() * 2.5, life: 0.7 + vr() * 0.5, size: (sz || 0.3) * ms, spin: vr() * TAU, spinV: (vr() < 0.5 ? -1 : 1) * sp * (4 + 4 / ms), mode: 4, drag: 1.2, grav: 7, seed: (vr() * 900) | 0 }); }
      for (let i = 0; i < (lo ? 3 : 7); i++) { const an = vr() * TAU, sp = 1 + vr() * 3; I.emit({ x, y, z: z * vr(), vx: cos(an) * sp, vy: sin(an) * sp * 0.7, vz: 1 + vr() * 3, life: 0.5 + vr() * 0.6, size: 0.06 + vr() * 0.08, spin: vr() * TAU, spinV: (vr() - 0.5) * 20, mode: i % 3 === 0 ? 3 : 1, drag: 1.5, grav: 6, seed: i }); }
      const f = fx('mist', x, y, 0.9, 0.5 + (sz || 0.3) * 0.8); if (f) f.z = z * 0.6; }
    /* snow falling or drifting: n flakes over a disc of radius R round (x, y), from height z0 */
    function snow(x, y, R, n, z0, o) { const I = ICE(); if (!I || !gpu()) return; o = o || {}; for (let i = 0; i < n; i++) { const an = vr() * TAU, rr = R * sqrt(vr()), px = x + cos(an) * rr, py = y + sin(an) * rr * 0.75;
        I.emit({ x: px, y: py, z: z0 + vr() * (o.zr || 1), vx: (o.vx || 0) + (vr() - 0.5) * 0.6, vy: (o.vy || 0) + (vr() - 0.5) * 0.3, vz: o.vz == null ? -0.4 - vr() * 0.5 : o.vz, life: (o.life || 1.6) * (0.7 + vr() * 0.6), size: (o.size || 0.11) * (0.6 + vr() * 0.8), spin: vr() * TAU, spinV: (vr() - 0.5) * 3, mode: o.mode == null ? (vr() < 0.65 ? 0 : vr() < 0.6 ? 2 : 3) : o.mode, drag: o.drag == null ? 0.8 : o.drag, grav: o.grav == null ? 0.3 : o.grav, cx: o.cx || 0, cy: o.cy || 0, w: o.w || 0, seed: (vr() * 900) | 0 }); } }
    /* ---- Ice damage and its control (the game's chill and freeze; a freeze from Leviathan leaves CFG.st.imm s of immunity to its next) ---- */
    function ice(a, m, d, o) { if (!m || m.dead || !(d > 0)) return 0; o = o || {}; const opt = { el: 'frost', noProxy: true };
      if (o.chill) opt.chill = true;
      if (o.freeze) { if (!m.boss && !(m._lvImm > g.t)) { opt.freeze = o.freeze; m._lvImm = g.t + o.freeze + CFG.st.imm; encase(m, o.freeze); } else opt.chill = true; }
      if (o.stun && m.boss) opt.stun = o.stun; if (o.big) opt.big = true; if (o.noCrit) opt.noCrit = true;
      return H.hit(m, d, opt); }
    /* (v554 LA) a monster frozen by Leviathan: encased in three crystals that crack and shatter as the freeze ends (cosmetic) */
    function encase(m, dur) { if (!gpu()) return; if (typeof REACT_HD !== 'undefined' && REACT_HD && REACT_HD.of('ice')) return; /* v651: one look for every way of freezing: the ice 36a2 grows over any frozen body */ let n = 0; for (const e of ENC) if (e.t < e.life) n++; if (n >= CFG.fx.enc[lowFx() ? 1 : 0]) return; ENC.push({ m, t: 0, life: dur + 0.15 });
      const r = (m.r || 0.4) * 1.05 + 0.18, hb = 0.9 + (m.r || 0.4) * 1.1;
      for (let i = 0; i < 3; i++) { const an = -PI / 2 + (i - 1) * 2.1 + (vr() - 0.5) * 0.4, ox = cos(an) * r, oy = sin(an) * r * 0.55, q = crystal(m.x + ox, m.y + oy, hb * (0.75 + 0.35 * vr()), dur + 0.1, { rise: 0.14, rr: 0.22, lean: 0.22, az: an, glow: 0.6, ref: m.y, m, shards: 3, crackT: 0.3 }); if (q) { q.ox = ox; q.oy = oy; } } }
    function pull(m, x, y, v, dt) { if (!pullable(m)) return; const dx = x - m.x, dy = y - m.y, d = hypot(dx, dy); if (d < 0.35) return; const s = min(d - 0.3, v * dt); X.moveEnt(m, dx / d * s, dy / d * s); }
    /* the densest group: a monster with the most others within rr of it, among those within reach of (x, y) */
    function crowd(x, y, reach, rr) { const tg = H.near(x, y, reach); let best = null, bn = 0; for (const m of tg) { let n = 0; for (const o of tg) if (hypot(o.x - m.x, o.y - m.y) < rr + o.r) n++; if (n > bn) { bn = n; best = m; } } return best ? { m: best, n: bn } : null; }

    /* ---- its state on the Anima: a.lvS ---- */
    const NOPROPS = [];
    function stOf(a) { if (a.lvS && a.lvS.P) return a.lvS;
      const G = GLL(), P = G ? G.idlePose(kOf(a), 0) : { ora: {} };
      a.lvS = { P, en: -1, ready: false, clock: 0, act: null, after: null, gap: 0.6, cd: { surge: 0, vortex: 1.5, lament: 3, prison: 4 }, vx: 0, vy: 0, yaw: 0.35, face: 1, side: 0, hy: 0, hp: 0,
        swim: 0, turn: 0, bob: -1.2, spill: 1, frost: 0.2, glow: 0, react: 0.85, wave: 0, spin: 0, pitch: 0, props: [], vap: 0, ult: null, beats: {}, gone: 0,
        pat: null, patGap: 2.5, patOut: null, ges: null, gesGap: 1.6, pox: 0, poy: 0, roll: 0, lastBob: 0, vz: 0, pushX: 0, pushY: 0, emit: 0, bz: 0, abs: null, absW: 0, snap: 0 };
      a.lvP = P; a.lvK = CFG.lvK; a.feet = true; P.props = a.lvS.props;
      a.lvPre = () => propsScreen(a);   // (the model calls this as it draws: the pillars placed on screen with the camera of that frame)
      return a.lvS; }
    function propsScreen(a) { const L = a.lvS; if (!L) return; for (const q of L.props) { q.x = X.sx(q.wx); q.y = X.sy(q.wy); } }
    /* a pillar: on the GPU painter a ray-cast crystal (CRY); on a software GL the model's own pillar (P.props) */
    function pillar(a, x, y, ht, life, delay, ref, rr) { if (gpu()) { crystal(x, y, ht, life, { delay, rise: 0.26, rr: (rr || 0.2) + vr() * 0.05, lean: vr() * 0.18, az: vr() * TAU, glow: 0.55, ref: ref == null ? y : ref, shards: lowFx() ? 3 : 6 }); return; }
      const L = a.lvS; if (L.props.length >= 16) return; const s = ht / (2.7 * unitT(a)); L.props.push({ wx: x, wy: y, x: 0, y: 0, s, h: 0, a: 1, spin: rnd() * TAU, glow: 0.5, frost: 0.7, spill: 0, t: -(delay || 0), life }); }
    function propsStep(a, dt) { const L = a.lvS, Q = L.props; for (let i = Q.length - 1; i >= 0; i--) { const q = Q[i]; q.t += dt; if (q.t < 0) { q.h = 0; continue; }
      q.h = eout(q.t / 0.28); q.spill = sstep(q.life - 0.55, q.life, q.t); q.glow = 0.35 + 0.5 * (1 - sstep(0, 0.6, q.t));
      if (q.t >= q.life) { Q[i] = Q[Q.length - 1]; Q.pop(); } } }

    /* ---- moving: a stable spot beside the pet on its own side, a damped follow, a keep-out round the pet; (v554 LA) the flight pattern's
       offset (or the point it flies to) laid over it ---- */
    function spot(a, o) { const L = a.lvS; if (!L.side) L.side = a.x < me.x ? -1 : 1;
      const pv = hypot(me.vx || 0, me.vy || 0); if (pv > 1.2 && abs(me.vx || 0) > 0.8 && Math.sign(me.vx) === -L.side && rnd() < 0.01) L.side = -L.side;   // (now and then it swaps to the trailing side as the pet travels)
      o.x = me.x + L.side * CFG.move.side + (me.vx || 0) * 0.35; o.y = me.y - CFG.move.up + (me.vy || 0) * 0.35;
      const foe = H.near(me.x, me.y, 13)[0]; if (foe) { const dx = foe.x - o.x, dy = foe.y - o.y, d = hypot(dx, dy), k = min(CFG.move.lean, max(0, d - 6)); if (d > 0.01) { o.x += dx / d * k; o.y += dy / d * k; } }   // (it leans toward a fight out of its reach)
      o.x += L.pox + L.pushX; o.y += L.poy + L.pushY;
      if (L.abs && L.absW > 0.001) { o.x = lerp(o.x, L.abs.x, L.absW); o.y = lerp(o.y, L.abs.y, L.absW); }
      return o; }
    const SP = { x: 0, y: 0 };
    function follow(a, dt, slow) { const L = a.lvS, M = CFG.move; spot(a, SP);
      const dp = hypot(me.x - a.x, me.y - a.y);
      if (dp > M.tele) { const p = X.walkPoint ? X.walkPoint(SP.x, SP.y, { r: 0.35, mv: 0, x: me.x, y: me.y }) : SP; burst(a, 0.6); a.x = p.x; a.y = p.y; L.vx = L.vy = 0; burst(a, 1); return; }
      const dx = SP.x - a.x, dy = SP.y - a.y, d = hypot(dx, dy), pv = hypot(me.vx || 0, me.vy || 0), pk = L.pat && !slow ? L.pat.spd || 1 : 1;
      const want = min((M.spd * pk + pv * 0.9) * (slow ? 0.35 : 1) * (dp > 7 ? 1.8 : 1), d * 1.6);
      L.vx += ((d > 0.05 ? dx / d * want : 0) - L.vx) * ex(M.acc, dt); L.vy += ((d > 0.05 ? dy / d * want : 0) - L.vy) * ex(M.acc, dt);
      const kp = M.keep; if (dp < kp && dp > 0.01) { const k = (kp - dp) * 3 * dt; L.vx += (a.x - me.x) / dp * k * 4; L.vy += (a.y - me.y) / dp * k * 4; }
      a.x += L.vx * dt; a.y += L.vy * dt; a.vx = L.vx; a.vy = L.vy; }
    /* its heading: toward a target when it has one, else along its travel or its side; never straight at or away from the camera */
    function aimYaw(dx, dy) { const sx = dx, sy = dy / SE; let f = sx >= 0 ? 1 : -1; const th = atan2(sy, abs(sx) < 1e-4 ? 1e-4 : abs(sx)), c = max(-0.5, min(0.62, th)); return f > 0 ? c : PI - c; }   // (v554 LA: a little flatter, so its long side reads)
    function steerYaw(a, dt, want) { const L = a.lvS, d = angD(want, L.yaw), wm = CFG.move.turn, tg = max(-wm, min(wm, d * 2.4)); L.yawV = (L.yawV || 0) + (tg - (L.yawV || 0)) * ex(3.4, dt); L.yaw += L.yawV * dt; L.turn += (L.yawV - L.turn) * ex(4, dt); }   // (v559 LA: a heavy body: its turn rate eases in and out, a slight overshoot settling)

    /* ---- (v554 LA) flight patterns between powers: each gives an offset to its spot (or a point to fly to), a climb, a pitch and its power ---- */
    function patPick(a) { const L = a.lvS, r = rnd(), P = CFG.pat;
      const k = r < 0.3 ? 'sweep' : r < 0.52 ? 'circle' : r < 0.76 ? 'breach' : 'dive';
      L.pat = { kind: k, t: 0, dur: P[k], spd: 1, th0: atan2((a.y - me.y) / 0.72, a.x - me.x), dir: rnd() < 0.5 ? -1 : 1, fx: 0 };
      if (k === 'sweep') L.side = -(L.side || 1); }
    function patStep(a, dt, busy) { const L = a.lvS, P = L.pat, t0 = L.clock;
      // the lazy drift is always there; a pattern rides on it and gives way to a power (busy)
      let ox = 0.7 * sin(t0 * 0.31) + 0.25 * sin(t0 * 0.83 + 1.3), oy = 0.35 * sin(t0 * 0.53 + 1) + 0.12 * sin(t0 * 1.1), bz = 0.22 * sin(t0 * 0.41) + 0.08 * sin(t0 * 1.3 + 2), pitch = 0, stroke = 0, beat = 0, turbo = 0, absW = 0;
      if (P) { P.t += dt; const u = cl(P.t / P.dur), w = busy ? 0 : 1;
        if (P.kind === 'sweep') { const s = sin(PI * u); oy += -1.5 * s; bz += 0.5 * s; P.spd = 1.5; stroke = 0.6 * s; beat = 0.5 * s; }
        else if (P.kind === 'circle') { const th = P.th0 + P.dir * PI * 1.15 * sstep(0, 1, u), R = CFG.pat.circR; L.abs = L.abs || { x: 0, y: 0 }; L.abs.x = me.x + cos(th) * R; L.abs.y = me.y + sin(th) * R * 0.72 - 0.6; absW = bump(u, 0, 0.15, 0.82, 1); P.spd = 1.4; bz += 0.35 * sin(PI * u); stroke = 0.5 * absW; }
        else if (P.kind === 'breach') { const up = sin(PI * u); bz += 1.05 * Math.pow(up, 1.4); pitch = -0.24 * bump(u, 0, 0.18, 0.4, 0.55) + 0.2 * bump(u, 0.45, 0.62, 0.85, 1); beat = 0.9 * bump(u, 0, 0.1, 0.45, 0.6); turbo = 0.9 * bump(u, 0, 0.1, 0.4, 0.6); stroke = 0.8 * up;
          if (!P.fx && u > 0.5 && !busy) { P.fx = 1; snowFromBody(a, lowFx() ? 10 : 24); SND.call(); }
          if (!P.fx2 && u > 0.88 && !busy) { P.fx2 = 1; L.land = 0.55; shk(1.5, 0.15); fx('ring', a.x, a.y, 0.8, 2.6, 9); fx('frost', a.x, a.y, 1.6, 2.2, 0); fx('mist', a.x, a.y, 1.1, 1.4); snow(a.x, a.y, 2.0, lowFx() ? 8 : 22, 0.1, { vz: 2.6, grav: 3.2, life: 1.1, size: 0.1, drag: 1.2 }); } }   // (v559 LA: the landing)
        else if (P.kind === 'dive') { const ant = bump(u, 0, 0.18, 0.22, 0.35), dv = bump(u, 0.25, 0.45, 0.7, 1); bz += 0.35 * ant - 0.55 * dv; pitch = -0.1 * ant + 0.2 * bump(u, 0.25, 0.4, 0.55, 0.8) - 0.08 * bump(u, 0.6, 0.8, 0.9, 1); ox += (L.face || 1) * 1.6 * dv; P.spd = 1 + 0.9 * dv; beat = dv; turbo = 1.4 * dv; stroke = dv;
          if (!P.fx && u > 0.55 && !busy) { P.fx = 1; ventPuff(a, 1); } }
        if (busy) { P.spd = 1; absW = 0; }
        pitch *= w; stroke *= w; beat *= w; turbo *= w; if (u >= 1) L.pat = null; }
      if (!L.pat) { L.patGap -= dt; if (L.patGap <= 0 && !busy) { L.patGap = CFG.pat.gap[0] + rnd() * (CFG.pat.gap[1] - CFG.pat.gap[0]); patPick(a); } }
      const kd = busy ? 0.35 : 1; L.pox += (ox * kd - L.pox) * ex(1.6, dt); L.poy += (oy * kd - L.poy) * ex(1.6, dt); L.absW += (absW - L.absW) * ex(3, dt);
      const O = L.patOut || (L.patOut = {}); O.bz = bz * kd; O.pitch = pitch; O.stroke = stroke; O.beat = beat; O.turbo = turbo; }
    /* ---- (v554 LA) idles: the whale and the oracle each have a few, between powers ---- */
    function gesPick(a) { const L = a.lvS, r = rnd(), foes = H.near(a.x, a.y, 9);
      const k = r < 0.2 ? 'look' : r < 0.34 ? 'song' : r < 0.48 ? 'flourish' : r < 0.64 ? 'bless' : r < 0.8 ? 'sweep' : r < 0.9 ? 'shake' : 'pet';
      const tg = k === 'look' && foes.length ? foes[(rnd() * foes.length) | 0] : me;
      L.ges = { kind: k, t: 0, dur: { look: 2.2, song: 2.4, flourish: 1.6, bless: 2.4, sweep: 2.0, shake: 1.3, pet: 2.0 }[k], tx: tg.x, ty: tg.y, arm: rnd() < 0.5 ? 0 : 1, fx: 0 };
      if (k === 'song') SND.song(); }

    /* ---- choosing and running a power (one at a time) ---- */
    function headW(a, o) { const L = a.lvS, u = unitT(a), hx = 8.6 * u; o.x = a.x + cos(L.yaw) * hx; o.y = a.y + sin(L.yaw) * hx * SE; return o; }
    const HW = { x: 0, y: 0 };
    function choose(a) { const L = a.lvS, C = L.cd; headW(a, HW);
      if (C.vortex <= 0 && !VORT) { const cr = crowd(a.x, a.y, CFG.vortex.reach, CFG.vortex.R); if (cr && cr.n >= CFG.vortex.min) return { kind: 'vortex', m: cr.m }; }
      if (C.prison <= 0) { const tg = H.near(a.x, a.y, CFG.prison.reach), b = tg.find(m => m.boss); if (b) return { kind: 'prison', m: b }; const cr = crowd(a.x, a.y, CFG.prison.reach, CFG.prison.R); if (cr && cr.n >= 2) return { kind: 'prison', m: cr.m }; }
      if (C.lament <= 0) { const n = H.near(a.x, a.y, CFG.lament.R * 0.85).length; if (n >= CFG.lament.min) return { kind: 'lament' }; }
      if (C.surge <= 0) { const m = H.near(HW.x, HW.y, CFG.surge.reach)[0]; if (m) return { kind: 'surge', m }; }
      return null; }
    function start(a, ch) { const L = a.lvS, m = ch.m; L.act = { kind: ch.kind, t: 0, m, tx: m ? m.x : a.x, ty: m ? m.y : a.y, tick: 0, hit: null, n: 0, ang: 0, ex: 0, ey: 0, tr: 0, done: 0, V: null, f: null, on: 0, sp: 0 };
      L.ges = null; L.after = null; if (L.pat && L.pat.kind === 'circle') L.pat = null;
      const A = L.act; if (A.kind === 'surge') { headW(a, HW); A.ang = atan2(A.ty - HW.y, A.tx - HW.x); SND.charge(CFG.surge.wind); }
      else if (A.kind === 'vortex') { SND.chime(1175); } else if (A.kind === 'lament') { SND.song(); A.hit = [new Set(), new Set(), new Set()]; } else if (A.kind === 'prison') SND.chime(988); }
    function endAct(a) { const L = a.lvS, A = L.act; if (!A) return; L.act = null; L.gap = 0.35 + rnd() * 0.3; L.pushX = L.pushY = 0; L.after = { kind: A.kind, t: 0, tx: A.tx, ty: A.ty };
      if (A.kind === 'surge') L.cd.surge = CFG.surge.cd; else if (A.kind === 'vortex') L.cd.vortex = CFG.vortex.cd; else if (A.kind === 'lament') L.cd.lament = CFG.lament.cd; else if (A.kind === 'prison') L.cd.prison = CFG.prison.cd; }
    function interrupt(a) { const L = a.lvS; if (!L || !L.act) return; const A = L.act; if (A.kind === 'prison' && A.f) A.f.life = min(A.f.life, A.f.t + 0.2); endAct(a); L.gap = 0.3; }
    function act(a, dt) { const L = a.lvS, A = L.act; A.t += dt;
      try { if (A.kind === 'surge') surge(a, A, dt); else if (A.kind === 'vortex') vortex(a, A, dt); else if (A.kind === 'lament') lament(a, A, dt); else prison(a, A, dt); } catch (e) { wn(A.kind, e); endAct(a); } }
    const alive = m => m && !m.dead && !m.under && !m.falling;
    /* Glacial Surge: anticipation (the jaw opens, the reactor brightens, it draws back), the breath (tracking the target slowly), recovery */
    function surge(a, A, dt) { const C = CFG.surge, t = A.t, L = a.lvS; headW(a, HW);
      if (alive(A.m)) { A.tx = A.m.x; A.ty = A.m.y; }
      const want = atan2(A.ty - HW.y, A.tx - HW.x), d = angD(want, A.ang); A.ang += max(-C.track * dt, min(C.track * dt, d * (t < C.wind ? 1 : 0.6)));
      steerYaw(a, dt, aimYaw(A.tx - a.x, A.ty - a.y));
      { const dx = a.x - A.tx, dy = a.y - A.ty, dd = hypot(dx, dy) || 1, k = 0.7 * sstep(0, C.wind, t) * (1 - sstep(C.wind + C.dur, C.wind + C.dur + C.rec, t)) + 0.25 * (A.on || 0); L.pushX = dx / dd * k; L.pushY = dy / dd * k * 0.6; }   // (it draws back to breathe, the breath's kick holding it there)
      follow(a, dt, true);
      const on = t >= C.wind && t < C.wind + C.dur; A.on = on ? min(1, (t - C.wind) / 0.12) * (1 - sstep(C.wind + C.dur - 0.15, C.wind + C.dur, t)) : 0;
      if (on && !A.snd) { A.snd = 1; SND.breath(C.dur); shk(2, 0.2); }
      const reach = min(C.reach, hypot(A.tx - HW.x, A.ty - HW.y) + 0.6); A.ex = HW.x + cos(A.ang) * reach; A.ey = HW.y + sin(A.ang) * reach;
      if (on) { A.tick -= dt; if (A.tick <= 0) { A.tick = C.tick; const x0 = HW.x, y0 = HW.y, vx = A.ex - x0, vy = A.ey - y0, L2 = vx * vx + vy * vy || 1, P0 = pwr(a) * C.dmg;
          for (const m of liv()) { const s = cl(((m.x - x0) * vx + (m.y - y0) * vy) / L2), qx = x0 + vx * s - m.x, qy = y0 + vy * s - m.y; if (qx * qx + qy * qy < (C.w + m.r) * (C.w + m.r)) ice(a, m, P0, { chill: true }); } }
        A.tr -= dt; if (A.tr <= 0) { A.tr = lowFx() ? 0.2 : 0.11; fx('trace', A.ex, A.ey, 1.9, 0.9 + rnd() * 0.3);
          if (gpu()) { if (vr() < (lowFx() ? 0.35 : 0.7)) crystal(A.ex + (vr() - 0.5) * 0.6, A.ey + (vr() - 0.5) * 0.4, 0.35 + vr() * 0.45, 1.3 + vr() * 0.5, { rise: 0.12, rr: 0.2, lean: 0.3 + vr() * 0.4, az: vr() * TAU, glow: 0.6, shards: 2 });   // (the trace raises spikes of ice where it passes)
            const I = ICE(); for (let i = 0; i < (lowFx() ? 2 : 5); i++) { const an = vr() * TAU, sp = 1 + vr() * 2.5; I.emit({ x: A.ex, y: A.ey, z: 0.1, vx: cos(an) * sp, vy: sin(an) * sp * 0.7, vz: 1 + vr() * 2, life: 0.5 + vr() * 0.4, size: 0.06 + vr() * 0.07, spin: vr() * TAU, spinV: 10, mode: i & 1 ? 1 : 3, drag: 1.5, grav: 5, seed: i }); } }
          else if (rnd() < 0.5) X.sparks(A.ex, A.ey, COL.ice, 3, 2); } }
      if (t >= C.wind + C.dur + C.rec) endAct(a); }
    /* Polar Vortex: the cast (fins spread, an arm sweeps), then the blizzard lives on its own; only one at a time */
    function vortex(a, A, dt) { const C = CFG.vortex, t = A.t; steerYaw(a, dt, aimYaw(A.tx - a.x, A.ty - a.y)); follow(a, dt, true);
      if (t >= C.cast * 0.6 && !A.done) { A.done = 1; const cx = alive(A.m) ? A.m.x : A.tx, cy = alive(A.m) ? A.m.y : A.ty; A.tx = cx; A.ty = cy; VORT = { a, x: cx, y: cy, t: 0, tick: 0.2, f: fx('vortex', cx, cy, C.dur, C.R), em: 0 }; SND.wind(C.dur, 0.09); if (!gpu()) X.ring(cx, cy, 0.4, C.R, 0.6, COL.ice, 0.25); }
      if (t >= C.cast) endAct(a); }
    function vortStep(dt) { const V = VORT, C = CFG.vortex; if (!V) return; V.t += dt; if (V.t >= C.dur || !V.a || !S.list.includes(V.a)) { if (V.f) V.f.life = min(V.f.life, V.f.t + 0.4); VORT = null; return; }
      const P0 = pwr(V.a) * C.dmg; V.tick -= dt; const tk = V.tick <= 0; if (tk) V.tick = C.tick;
      for (const m of liv()) { const d = hypot(m.x - V.x, m.y - V.y); if (d > C.R + m.r + 1.2) continue; if (d < C.R + 1.2) pull(m, V.x, V.y, C.pull * (1 - V.t / C.dur * 0.5), dt); if (tk && d < C.R + m.r) ice(V.a, m, P0, { chill: true }); }
      if (gpu()) { V.em -= dt; while (V.em <= 0 && V.t < C.dur - 0.5) { V.em += lowFx() ? 0.09 : 0.035; const I = ICE(), an = vr() * TAU, rr = C.R * (0.25 + 0.75 * vr());   // (a funnel of snow and ice chips swirling round it, rising)
          I.emit({ x: V.x + cos(an) * rr, y: V.y + sin(an) * rr * 0.72, z: vr() * 0.4, vx: 0, vy: 0, vz: 0.7 + vr() * 1.4, life: 1.0 + vr() * 0.8, size: 0.07 + vr() * 0.1, spin: vr() * TAU, spinV: 6, mode: vr() < 0.5 ? 0 : vr() < 0.5 ? 1 : 3, drag: 0.3, grav: 0, cx: V.x, cy: V.y, w: 3.2 + vr() * 1.6, seed: (vr() * 99) | 0 }); } }
      else if (tk) X.sparks(V.x + (rnd() - 0.5) * C.R * 2, V.y + (rnd() - 0.5) * C.R, COL.pale, 4, 2); }
    /* Winter's Lament: the oracle raises both arms (the anticipation), three rings run out from under it, it lowers them */
    function lament(a, A, dt) { const C = CFG.lament, t = A.t; follow(a, dt, true); const tg = H.near(a.x, a.y, C.R)[0]; if (tg) steerYaw(a, dt, aimYaw(tg.x - a.x, tg.y - a.y));
      for (let i = 0; i < C.n; i++) { const t0 = C.raise + i * C.gap; if (t < t0) continue; if (!(A.n & (1 << i))) { A.n |= 1 << i; fx('ring', a.x, a.y, C.R / C.spd + 0.35, C.R, i); SND.ring(); if (i === C.n - 1) { shk(3, 0.25); fx('frost', a.x, a.y, 2.4, C.R * 0.85, 1); } if (!gpu()) X.ring(a.x, a.y, 0.4, C.R, C.R / C.spd + 0.2, i === 2 ? COL.white : COL.ice, 0.25); }
        const R = (t - t0) * C.spd; if (R > C.R + 1) continue; const P0 = pwr(a) * C.dmg, H0 = A.hit[i];
        for (const m of liv()) { if (H0.has(m)) continue; const d = hypot(m.x - a.x, m.y - a.y); if (d < R + m.r && d > R - 1.2 - m.r) { H0.add(m); ice(a, m, P0, i === C.n - 1 ? { freeze: CFG.st.freeze } : { chill: true }); if (i === C.n - 1 && !m.boss) SND.freeze(); } }
        if (i === C.n - 1 && gpu() && R < C.R) { A.sp -= dt; if (A.sp <= 0) { A.sp = lowFx() ? 0.12 : 0.06; const an = vr() * TAU; crystal(a.x + cos(an) * R, a.y + sin(an) * R * 0.72, 0.3 + vr() * 0.35, 0.55 + vr() * 0.3, { rise: 0.08, rr: 0.22, lean: 0.45, az: an, glow: 0.7, shards: 2 }); } } }   // (the third ring raises crystals as it runs)
      if (t >= C.raise + (C.n - 1) * C.gap + C.R / C.spd + C.rec) endAct(a); }
    /* Permafrost Prison: a gesture, the telegraph closing in, then the pillars rise and the blow falls */
    function prison(a, A, dt) { const C = CFG.prison, t = A.t; steerYaw(a, dt, aimYaw(A.tx - a.x, A.ty - a.y)); follow(a, dt, true);
      if (t >= C.cast && !A.f && !A.done) { if (alive(A.m)) { A.tx = A.m.x; A.ty = A.m.y; } A.f = fx('tele', A.tx, A.ty, C.tell + 0.7, C.R) || { t: 0, life: 9 }; if (!gpu()) X.ring(A.tx, A.ty, C.R, 0.4, C.tell, COL.ice, 0.2); }
      if (t >= C.cast + C.tell && !A.done) { A.done = 1; const P0 = pwr(a) * C.dmg; let n = 0;
        for (const m of liv()) if (hypot(m.x - A.tx, m.y - A.ty) < C.R + m.r) { ice(a, m, P0, { freeze: CFG.st.freeze, stun: C.bossStun, big: true }); n++; }
        const np = CFG.fx.pillars[lowFx() ? 1 : 0]; pillar(a, A.tx, A.ty, 2.3, C.pillars, 0, A.ty + 0.05, 0.27); for (let i = 1; i < np; i++) { const an = (i / (np - 1)) * TAU + rnd(); pillar(a, A.tx + cos(an) * C.R * 0.75, A.ty + sin(an) * C.R * 0.6, 1.3 + rnd() * 0.45, C.pillars - 0.1 * i, 0.05 * i, null, 0.24); }
        if (HFX()) fx('cage', A.tx, A.ty, C.pillars, C.R); /* v650 HD: the crown and its two rings */ fx('shock', A.tx, A.ty, 0.8, C.R * 1.6); fx('frost', A.tx, A.ty, C.pillars + 0.6, C.R * 1.35, 1); SND.crack(); SND.freeze(); shk(5, 0.3); if (n) X.light && X.light(A.tx, A.ty, 3, 0.6);
        if (gpu()) snow(A.tx, A.ty, C.R, lowFx() ? 6 : 16, 0.2, { vz: 2.5, grav: 3, life: 1.1, mode: 1, size: 0.09 }); else { X.ring(A.tx, A.ty, 0.3, C.R * 1.4, 0.5, COL.white, 0.3); X.sparks(A.tx, A.ty, COL.pale, 14, 5); } }
      if (t >= C.cast + C.tell + 0.6) endAct(a); }

    /* ---- the pose: targets for the whale and the oracle, springs for the whole body (the model springs the oracle's gestures itself) ---- */
    const TG = { arms: [0, 0], fwd: [0, 0], bend: [0, 0], open: [0, 0], palm: [0, 0] };
    function side2(a, tx, ty) { const L = a.lvS, dx = tx - a.x, dy = ty - a.y, ly = -dx * sin(L.yaw) + dy * cos(L.yaw); return ly >= 0 ? 0 : 1; }   // (the oracle's arm on the target's side)
    function twistTo(a, tx, ty) { const L = a.lvS; return max(-0.5, min(0.5, angD(atan2(ty - a.y, tx - a.x), L.yaw) * 0.6)); }
    function pose(a, dt) { const L = a.lvS, P = L.P, A = L.act, U = L.ult && !L.ult.done ? L.ult : null, k = kOf(a), Af = L.after, Gs = L.ges, PO = L.patOut || {};
      const sp = hypot(L.vx, L.vy); L.swim += (cl(sp / 4) - L.swim) * ex(3, dt);
      // whale targets (rest) ...
      let jaw = 0.75, hy = 0, hp = 0, pitch = (PO.pitch || 0) - 0.04 * L.swim, roll = 0, bz = PO.bz || 0, fin0 = 0, fin1 = 0, stroke = 0.25 + 0.75 * L.swim + (PO.stroke || 0), beat = 0.3 + 0.7 * L.swim + (PO.beat || 0), turbo = L.swim + (PO.turbo || 0), pump = 0.3, react = 0.85, recoil = 0, glow = 0, frost = 0.22, spin = 0, wind = null, pulse = 1.1;
      // ... and the oracle's: (v555 LM) at rest her arms hang at her sides, hands soft by her hips (all 0: the model's rest pose, its own idles)
      const O = TG; O.arms[0] = O.arms[1] = 0; O.fwd[0] = O.fwd[1] = 0; O.bend[0] = O.bend[1] = 0; O.open[0] = O.open[1] = 0.25; O.palm[0] = O.palm[1] = 0;
      let reach = 0, lean = 0, twist = twistTo(a, me.x, me.y) * 0.3, nod = 0.05, tilt = 0.04 * sin(L.clock * 0.7), sing = 0, halo = 0.25, ogl = 0.6, look = 0;
      const MIX = (i, u, ar, fw, bd, op, pm) => { if (!(u > 0.001)) return; O.arms[i] = lerp(O.arms[i], ar, u); O.fwd[i] = lerp(O.fwd[i], fw, u); O.bend[i] = lerp(O.bend[i], bd, u); O.open[i] = lerp(O.open[i], op, u); O.palm[i] = lerp(O.palm[i], pm, u); };
      // idles
      if (Gs && !A && !U) { const t = Gs.t, e = bump(t, 0, 0.35, Gs.dur - 0.45, Gs.dur);
        if (Gs.kind === 'look') { const d = angD(atan2(Gs.ty - a.y, Gs.tx - a.x), L.yaw); hy = max(-0.45, min(0.45, d)) * e; twist = lerp(twist, twistTo(a, Gs.tx, Gs.ty), e); look = hy * 1.2; nod = 0.12 * e; }
        else if (Gs.kind === 'song') { const s = bump(t, 0.1, 0.5, 1.4, 2.2); jaw = 0.75 + 0.24 * s; hp = -0.14 * s; pitch -= 0.06 * s; recoil = 0.12 * bump(t, 0.3, 0.45, 0.6, 1.0); sing = 0.55 * s; nod = -0.22 * s; halo = 0.25 + 0.4 * s; MIX(0, s, 0.55, 0, 0.1, 0.8, 0.8); MIX(1, s, 0.55, 0, 0.1, 0.8, 0.8);
          if (!Gs.fx && t > 0.45) { Gs.fx = 1; fx('ring', a.x, a.y, 0.9, 2.2, 9); } }
        else if (Gs.kind === 'flourish') { const s = bump(t, 0, 0.25, 0.9, 1.5); beat += 0.9 * s; turbo += 1.2 * s; stroke += 0.6 * s; fin0 = fin1 = 0.35 * s; if (!Gs.fx && t > 0.4) { Gs.fx = 1; ventPuff(a, 0.8); } }
        else if (Gs.kind === 'bless') { const g1 = bump(t, 0, 0.4, 0.8, 1.1), g2 = bump(t, 0.85, 1.25, 1.9, 2.4); for (let i = 0; i < 2; i++) { MIX(i, g1, 0.25, 0.2, 1, 0.3, 0.6); MIX(i, g2, 0.62, 0.15, 0.05, 1, 1); } nod = 0.25 * g1 - 0.1 * g2; halo = 0.25 + 0.5 * g2; ogl = 0.6 + 0.5 * g2; sing = 0.2 * g2;
          if (!Gs.fx && t > 1.1) { Gs.fx = 1; handMotes(a, lowFx() ? 4 : 10); } }
        else if (Gs.kind === 'sweep') { const i = Gs.arm, s = sstep(0.1, 1.6, t), e2 = bump(t, 0, 0.3, 1.5, 2.0); MIX(i, e2, 0.3 + 0.5 * s, 0.9 - 0.6 * s, 0.1, 1, 0.9); twist = lerp(twist, (i ? 0.35 : -0.35) * (1 - 2 * s), e2); look = (i ? 0.5 : -0.5) * (1 - 2 * s) * e2; }
        else if (Gs.kind === 'shake') { const s = bump(t, 0, 0.15, 0.8, 1.2); recoil = 0.3 * s * (0.5 + 0.5 * sin(t * 18)); roll += 0.05 * s * sin(t * 13); fin0 = fin1 = 0.25 * s * sin(t * 15); if (!Gs.fx && t > 0.25) { Gs.fx = 1; snowFromBody(a, lowFx() ? 8 : 20); } }
        else if (Gs.kind === 'pet') { const d = angD(atan2(me.y - a.y, me.x - a.x), L.yaw); hy = max(-0.35, min(0.35, d)) * e * 0.6; twist = lerp(twist, twistTo(a, me.x, me.y), e); nod = 0.38 * e; lean = 0.18 * e; const i = side2(a, me.x, me.y); MIX(i, e, 0.25, 0.7, 0.2, 0.9, 0.95); } }
      // the powers: anticipation, release, settle
      if (A) { const t = A.t;
        if (A.kind === 'surge') { const C = CFG.surge, an = sstep(0, C.wind * 0.9, t), rel = A.on || 0, end = sstep(C.wind + C.dur, C.wind + C.dur + C.rec, t), kick = bump(t, C.wind - 0.02, C.wind + 0.04, C.wind + 0.12, C.wind + 0.45), hold = an * (1 - end);
          jaw = 0.75 + 0.25 * hold + 0.06 * kick; hp = -0.13 * an * (1 - rel) + 0.06 * rel * (1 - end); pitch += -0.07 * an * (1 - rel) + 0.04 * rel * (1 - end); recoil = kick + 0.25 * rel; react = 0.85 + 1.5 * hold + 0.5 * rel; turbo += 1.3 * hold; pump = 0.3 + 0.6 * hold; fin0 = fin1 = 0.3 * an * (1 - rel) - 0.35 * rel; glow = 0.3 * rel; frost = 0.22 + 0.4 * rel;
          headW(a, HW); hy = max(-0.4, min(0.4, angD(aimYaw(A.ex - a.x, A.ey - a.y), L.yaw)));
          const i = side2(a, A.tx, A.ty); MIX(i, hold, 0.5 + 0.1 * rel, 1, 0.05, 0.2 + 0.8 * cl(rel * 3 + kick), -0.4 - 0.3 * rel); MIX(1 - i, hold, 0.22, 0, 0.65, 0.4, 0); lean = 0.15 * hold + 0.1 * rel; twist = lerp(twist, twistTo(a, A.tx, A.ty), hold); nod = 0.1 * hold; halo = 0.25 + 0.45 * rel; ogl = 0.6 + 0.6 * rel; look = hy; }
        else if (A.kind === 'vortex') { const an = bump(t, 0, 0.3, 0.42, 0.55), sw = sstep(0.42, 0.66, t), i = side2(a, A.tx, A.ty);
          roll += 0.17 * an - 0.1 * sw; fin0 = fin1 = 0.75 * an - 0.6 * sw; stroke += sw; beat += sw; turbo += 1.4 * sw; jaw = 0.75 + 0.12 * sw; wind = [0, 3.2 * sw * (i ? -1 : 1), 1.2 * sw]; hy = max(-0.35, min(0.35, angD(atan2(A.ty - a.y, A.tx - a.x), L.yaw))) * sw;
          MIX(i, an, 0.15, 0, 0.75, 0.3, 0); MIX(i, sw, 0.78, 0.9, 0.05, 1, 0.5); MIX(1 - i, sw, 0.5, 0.1, 0.2, 0.8, 0.4); twist = lerp(lerp(twist, -twistTo(a, A.tx, A.ty), an), twistTo(a, A.tx, A.ty), sw); halo = 0.25 + 0.6 * sw; ogl = 0.6 + 0.6 * sw; spin = 1.5 * (an + sw); frost = 0.3 + 0.3 * sw; look = hy; }
        else if (A.kind === 'lament') { const C = CFG.lament, end = C.raise + (C.n - 1) * C.gap + C.R / C.spd, ga = bump(t, 0, 0.42, 0.55, 0.72), up = sstep(0.6, 0.82, t) * (1 - sstep(end, end + C.rec, t)); let pl = 0; for (let i = 0; i < C.n; i++) { const t0 = C.raise + i * C.gap; pl = max(pl, bump(t, t0, t0 + 0.04, t0 + 0.1, t0 + 0.33)); }
          for (let i = 0; i < 2; i++) { MIX(i, ga, 0.15, 0.2, 1, 0.2, 0.5); MIX(i, up, 1, 0, 0, 1, 1); } nod = 0.35 * ga - 0.32 * up; lean = 0.15 * ga - 0.12 * up; sing = up; halo = 0.1 + 0.9 * up + 0.5 * pl; ogl = 0.6 + 0.9 * up; tilt += 0.06 * up * sin(L.clock * 2.1); spin = 3 * up; recoil = 0.3 * pl;
          jaw = 0.75 + 0.23 * up; hp = -0.15 * up; pitch -= 0.06 * up; glow = 0.25 * up; react = 0.85 + 0.4 * up + 0.5 * pl; fin0 = fin1 = 0.45 * up; stroke = lerp(stroke, 0.15, up); frost = 0.25 + 0.4 * up; pulse = 1.1 + 0.8 * up; }
        else if (A.kind === 'prison') { const C = CFG.prison, sk = C.cast + C.tell, ra = sstep(0, 0.45, t) * (1 - sstep(sk - 0.06, sk + 0.02, t)), sl = bump(t, sk - 0.05, sk + 0.03, sk + 0.2, sk + 0.6), i = side2(a, A.tx, A.ty);
          MIX(i, ra, 1, 0.1, 0.2, cl(0.6 - t), -0.5); MIX(1 - i, ra, 0.2, 0.1, 0.8, 0.5, 0.2); MIX(i, sl, 0.05, 1, 0, 1, -1); lean = -0.15 * ra + 0.35 * sl; nod = -0.2 * ra + 0.3 * sl; halo = 0.25 + 0.6 * ra + 0.6 * sl; ogl = 0.6 + 0.7 * (ra + sl); twist = lerp(twist, twistTo(a, A.tx, A.ty), max(ra, sl));
          bz += 0.45 * ra - 0.35 * sl; pitch += -0.12 * ra + 0.18 * sl; fin0 = fin1 = 0.5 * ra - 0.6 * sl; jaw = 0.75 + 0.12 * ra + 0.1 * sl; recoil = sl; beat += sl; react = 0.85 + 0.6 * ra + 0.4 * sl; frost = 0.3 + 0.35 * (ra + sl); } }
      else if (Af && !U) { const t = Af.t;   // the settle after a power
        if (Af.kind === 'surge') { const s = bump(t, 0, 0.05, 0.4, 0.9); hy = 0.07 * sin(t * 15) * s; jaw = 0.75 - 0.05 * s; }
        else if (Af.kind === 'vortex' && VORT) { const i = side2(a, VORT.x, VORT.y), s = sstep(0, 0.3, t) * (1 - sstep(CFG.vortex.dur - 1.0, CFG.vortex.dur - 0.4, VORT.t)); MIX(i, s, 0.62, 0.6, 0.15, 1, 0.85); twist = lerp(twist, twistTo(a, VORT.x, VORT.y), s); halo = 0.25 + 0.35 * s; look = twist * s; }
        else if (Af.kind === 'prison') { const s = bump(t, 0, 0.1, 0.4, 0.9); recoil = 0.2 * s * (0.5 + 0.5 * sin(t * 20)); } }
      // Exodus
      if (U) { const t = U.t, Cu = CFG.ult, a1 = sstep(0, 0.8, t) * (1 - sstep(1.0, 1.4, t)), a2 = bump(t, 1.0, 1.4, 2.3, 2.6), a3 = bump(t, 2.35, 2.5, 3.3, 3.7), a4 = sstep(3.6, 4.5, t) * (1 - sstep(Cu.hit - 0.06, Cu.hit + 0.02, t)), hitk = bump(t, Cu.hit - 0.05, Cu.hit, Cu.hit + 0.3, Cu.hit + 1.0), aft = sstep(Cu.hit + 0.5, Cu.len, t);
        react = 0.9 + 0.3 * a1 + 0.6 * a2 + 1.2 * hitk + 0.8 * a4; frost = 0.4 + 0.6 * sstep(0, 2.4, t); glow = 0.08 * a1 + 0.35 * a4 + 0.5 * hitk;   // (v554 LA: a bounded glow: the Frost Awakens light no longer whitens its front) spin = 1 + 5 * a4 + 2 * a2; turbo = 0.6 + 1.4 * max(a2, a4); pump = 0.4 + 0.6 * max(a2, a3, a4); stroke = 0.5 + 0.5 * a2; beat = 0.4 + 0.6 * a2; pulse = 1.1 + 1.2 * a4;
        for (let i = 0; i < 2; i++) { MIX(i, a1, 0.6, 0.05, 0.05, 1, 1); MIX(i, a2, 0.5, 0.35, 0.3, 0.9, 0.2); MIX(i, a3, 0.25, 0.4, 0.2, 1, -0.8); MIX(i, a4, 1, 0, 0, 1, 1); MIX(i, hitk, 0.25, 0.7, 0, 1, -1); }
        twist += a2 * 0.35 * sin(t * 2.6); sing = max(0.6 * a2, a4); halo = 0.3 + 0.7 * max(a1, a4) + hitk; ogl = 0.8 + 1.4 * a4 + hitk; nod = -0.25 * a4 + 0.3 * hitk - 0.15 * a1; lean = -0.12 * a4 + 0.3 * hitk + 0.1 * a3;
        jaw = 0.75 + 0.25 * max(a3, a4) * (1 - hitk); hp = -0.2 * a4 - 0.1 * a3; pitch += -0.15 * a4 + 0.12 * hitk - 0.06 * a1; recoil = max(hitk, 0.6 * bump(t, 2.4, 2.45, 2.6, 2.9)); bz += 0.45 * sstep(0, 1, t) * (1 - sstep(5.2, 6, t)) + 0.4 * a4 - 0.3 * hitk; fin0 = fin1 = 0.6 * a1 + 0.5 * a4 - 0.6 * hitk; reach = 0.3 * a4;
        wind = a2 > 0.01 ? [0, 2.5 * a2, 1.5 * a2] : null; if (aft > 0) halo = lerp(halo, 0.4, aft); }
      // the springs: the whole body (its climb, pitch, roll, head) eased with overshoot; the model springs the oracle and the jaw
      { const ac = dt > 0 ? (sp - (L.spPrev == null ? sp : L.spPrev)) / dt : 0; L.spPrev = sp; L.acc = (L.acc || 0) + (max(-6, min(6, ac)) - (L.acc || 0)) * ex(5, dt); const up = cl(L.acc * 0.3), dn = cl(-L.acc * 0.3);   // (v559 LA)
        stroke += 0.6 * up; beat += 0.7 * up; fin0 += -0.3 * up + 0.35 * dn; fin1 += -0.3 * up + 0.35 * dn; pitch += 0.035 * up - 0.025 * dn; if (L.land > 0) { recoil = max(recoil, L.land); beat += L.land; L.land = max(0, L.land - dt * 1.6); } }
      const turnR = L.turn; roll += max(-0.26, min(0.26, -turnR * 0.13 - turnR * L.swim * 0.08));
      spring(L, 'bz', bz, 3.2, 0.62, dt); spring(L, 'pitch', pitch, 5.5, 0.55, dt); spring(L, 'roll', roll, 4.5, 0.5, dt); spring(L, 'hy', hy, 7, 0.55, dt); spring(L, 'hp', hp, 7, 0.55, dt);
      L.react += (react - L.react) * ex(6, dt); L.glow += (glow - L.glow) * ex(6, dt); L.frost += (frost - L.frost) * ex(1.5, dt); L.spin += spin * dt;
      L.wave += dt * (1.3 + 2.6 * L.swim + (U ? 0.5 : 0) + 1.2 * (PO.beat || 0));
      const bob = CFG.hover + L.bob + L.bz; L.vz = dt > 0 ? (bob - L.lastBob) / dt : 0; L.lastBob = bob;
      P.k = k; P.t = L.clock; P.yaw = L.yaw; P.pitch = L.pitch; P.roll = max(-0.32, min(0.32, L.roll)); P.bob = bob; P.turn = turnR; P.vz = max(-6, min(6, L.vz));
      P.wave = L.wave; P.amp = 0.02 + 0.06 * L.swim + (U ? 0.03 : 0); P.swim = L.swim; P.head = P.head || [0, 0]; P.head[0] = L.hy; P.head[1] = L.hp; P.jaw = cl(jaw); P.breath = sin(L.clock * 1.2); P.reactor = L.react; P.pulse = pulse;
      P.fin = P.fin || [0, 0]; P.fin[0] = fin0; P.fin[1] = fin1; P.stroke = cl(stroke); P.flukeBeat = cl(beat); P.turbo = max(0, min(2, turbo)); P.pump = cl(pump); P.recoil = cl(recoil); P.wind = wind;
      P.fluke = 0; P.live = A || U ? 0.6 : 1; P.frost = L.frost; P.spill = L.spill; P.glow = L.glow;
      const Or = P.ora || (P.ora = {}); for (const f of ['arms', 'fwd', 'bend', 'open', 'palm']) { const v = Or[f] || (Or[f] = [0, 0]); v[0] = O[f][0]; v[1] = O[f][1]; }
      { const M = L.mic || (L.mic = { t: 0, n: 0, l: 0, ti: 0 }); M.t -= dt; if (M.t <= 0) { M.t = 0.7 + vr() * 1.6; M.n = (vr() - 0.5) * 0.1; M.l = (vr() - 0.5) * 0.24; M.ti = (vr() - 0.5) * 0.08; }   // (v559 LA)
        nod += M.n; look += M.l; tilt += M.ti; for (let i = 0; i < 2; i++) O.open[i] = cl(O.open[i] + 0.06 * sin(L.clock * 0.9 + i * 1.7) + 0.03 * sin(L.clock * 2.3 + i * 0.6)); }
      Or.reach = reach; Or.look = look + L.hy * 0.8; Or.glow = ogl; Or.haloSpin = L.spin; Or.lean = lean; Or.twist = twist; Or.nod = nod; Or.tilt = tilt; Or.sing = cl(sing); Or.halo = cl(halo);
      if (L.snap) { Or.snap = 1; L.snap = 0; } else Or.snap = 0;
      P.props = gpu() ? NOPROPS : L.props; }

    /* ---- (v554 LA) cosmetic emitters from the model's anchors (screen px back to the floor under the whale + a height) ---- */
    function anc(a, p, o) { const Tz = T(); o.x = a.x + (p[0] - X.sx(a.x)) / Tz; o.y = a.y; o.z = max(0, (X.sy(a.y) - p[1]) / (CE * Tz)); return o; }
    const AW = { x: 0, y: 0, z: 0 };
    function snowFromBody(a, n) { const I = ICE(), r = a.lvOut; if (!I || !gpu() || !r) return; const W = r.wake && r.wake.length ? r.wake : [r.head, r.mid, r.tail].filter(Boolean); if (!W.length) return;
      for (let i = 0; i < n; i++) { const p = W[(vr() * W.length) | 0]; if (!p) continue; anc(a, p, AW); I.emit({ x: AW.x + (vr() - 0.5) * 0.6, y: AW.y + (vr() - 0.5) * 0.3, z: AW.z, vx: (vr() - 0.5) * 0.8, vy: (vr() - 0.5) * 0.4, vz: -0.2 - vr() * 0.6, life: 1.3 + vr() * 0.7, size: 0.08 + vr() * 0.08, spin: vr() * TAU, spinV: (vr() - 0.5) * 3, mode: vr() < 0.6 ? 0 : 3, drag: 0.6, grav: 1.2, seed: i }); } }
    function ventPuff(a, k) { const I = ICE(), r = a.lvOut; if (!I || !gpu() || !r) return; const V = (r.vents || []).concat(r.thr || []); if (!V.length && r.tail) V.push(r.tail);
      for (const p of V) { if (!p) continue; anc(a, p, AW); for (let j = 0; j < (lowFx() ? 1 : 3); j++) I.emit({ x: AW.x, y: AW.y, z: AW.z, vx: -(a.lvS.face || 1) * (1.5 + vr()), vy: (vr() - 0.5) * 0.4, vz: 0.2, life: 0.6, size: 0.3 * k, spin: 0, mode: 6, drag: 1.2, grav: 0, seed: j }); for (let i = 0; i < (lowFx() ? 2 : 6); i++) I.emit({ x: AW.x, y: AW.y, z: AW.z, vx: -(a.lvS.face || 1) * (1 + vr() * 2), vy: (vr() - 0.5), vz: (vr() - 0.3) * 1.5, life: 0.6 + vr() * 0.4, size: 0.06 + vr() * 0.06, spin: vr() * TAU, spinV: 8, mode: 3, drag: 2, grav: 0.4, seed: i }); } }
    /* (v557 LA) the life about it, every frame from its anchors (pooled particles; lowFx thins; never more than part of the pool, so the
       powers keep their room): the Oracle's motes and glints rising round her, frost sparkles off the halo, a sparkle trail at her ribbon
       hair's tips, frost wisps from her hands as they move; the whale's cold vapour streaming off its body, mist from the vents and thrusters,
       snow shed on its turns, glints running along its ice plates, sparkles dripping off its icicles, a wake of mist and snow behind its tail */
    const AW2 = { x: 0, y: 0, z: 0 };
    function ambient(a, dt) { const I = ICE(), r = a.lvOut, L = a.lvS; if (!I || !r || !r.ora || !(dt > 0)) return; const lo = lowFx(), K = lo ? 0.35 : 1, cap = lo ? 80 : 240, P = L.P, Or = P.ora || {}, tb = P.turbo || 0, sw = L.swim, Tz = T();
      const A = L.amb || (L.amb = { m: vr(), h: vr(), t: vr(), v: vr(), w: vr(), s: 0, g: vr(), d: vr(), k: vr(), hp: [null, null], hw: [0, 0] });
      const bx = -cos(L.yaw), by = -sin(L.yaw) * SE, room = () => I.count < cap, E = o => { if (room()) I.emit(o); };
      const at = p => anc(a, p, AW), at2 = p => anc(a, p, AW2), pick = arr => arr[(vr() * arr.length) | 0];
      // the Oracle
      A.m -= dt * K * (3.2 + 3 * (Or.halo || 0)); while (A.m <= 0) { A.m += 1; if (!room()) break; at(r.ora); E({ x: AW.x + (vr() - 0.5) * 1.3, y: AW.y + (vr() - 0.5) * 0.3, z: AW.z + (vr() - 0.6) * 1.2, vx: (vr() - 0.5) * 0.2, vz: 0.3 + vr() * 0.4, life: 1.5 + vr() * 0.9, size: 0.05 + vr() * 0.05, spin: vr() * TAU, spinV: (vr() - 0.5) * 2, mode: vr() < 0.55 ? 3 : 2, drag: 0.6, grav: -0.04, seed: (vr() * 99) | 0 }); }
      if (r.halo) { A.h -= dt * K * (2.4 + 4 * (Or.halo || 0)); while (A.h <= 0) { A.h += 1; if (!room()) break; at(r.halo); const an = vr() * TAU, rr = 0.42 * (1 + 0.3 * (Or.halo || 0)); E({ x: AW.x + cos(an) * rr, y: AW.y, z: AW.z + sin(an) * rr, vx: cos(an) * 0.15, vz: -0.12 + sin(an) * 0.1, life: 0.8 + vr() * 0.5, size: 0.05 + vr() * 0.035, spin: vr() * TAU, mode: 3, drag: 1, grav: 0.05, seed: (vr() * 99) | 0 }); } }
      if (r.oraHead) { const HT = r.hairTips && r.hairTips.length ? r.hairTips : null; A.t -= dt * K * (4 + 6 * min(1, hypot(L.vx, L.vy) / 3) + 3 * abs(L.turn)); while (A.t <= 0) { A.t += 1; if (!room()) break;   // (ribbon tips: LM's hairTips when there, else behind and below her head)
          if (HT) at(pick(HT)); else { at(r.oraHead); AW.x += -(L.face || 1) * (0.25 + 0.55 * vr()) * cos(L.yaw) ; AW.z -= 0.35 + 0.8 * vr(); }
          E({ x: AW.x, y: AW.y, z: AW.z, vz: -0.05, life: 0.55 + vr() * 0.3, size: 0.065 + vr() * 0.035, spin: vr() * TAU, mode: 3, drag: 2, grav: 0, seed: (vr() * 99) | 0 }); } }
      if (r.hands) for (let i = 0; i < 2; i++) { const h = r.hands[i]; if (!h) continue; const hp = A.hp[i], v = hp ? hypot(h[0] - hp[0], h[1] - hp[1]) / dt / Tz : 0; A.hp[i] = A.hp[i] || [0, 0]; A.hp[i][0] = h[0]; A.hp[i][1] = h[1];
        const gest = max((Or.arms && Or.arms[i]) || 0, (Or.fwd && Or.fwd[i]) || 0, (Or.sing || 0) * 0.7); A.hw[i] -= dt * K * (max(0, min(v, 6) - 0.8) * 3 + gest * 3);
        while (A.hw[i] <= 0) { A.hw[i] += 1; if (!room()) break; at(h); const md = vr() < 0.45 ? 5 : 3; E({ x: AW.x + (vr() - 0.5) * 0.15, y: AW.y, z: AW.z, vx: (vr() - 0.5) * 0.3, vz: 0.15 + vr() * 0.25, life: md === 5 ? 0.8 + vr() * 0.4 : 0.6, size: md === 5 ? 0.18 + vr() * 0.12 : 0.035, spin: vr() * TAU, mode: md, drag: 1.2, grav: -0.05, seed: (vr() * 99) | 0 }); } }
      // the whale
      const W = r.wake && r.wake.length ? r.wake : null; if (!W) return;
      A.v -= dt * K * (1.0 + 3.2 * sw + 1.5 * tb); while (A.v <= 0) { A.v += 1; if (!room()) break; const i = 1 + ((vr() * (W.length - 2)) | 0); at(W[i]); const sp = 0.4 + 0.9 * sw; E({ x: AW.x + (vr() - 0.5) * 0.5, y: AW.y + (vr() - 0.5) * 0.3, z: AW.z + 0.15 + vr() * 0.5, vx: bx * sp, vy: by * sp, vz: 0.12 + vr() * 0.15, life: 1.1 + vr() * 0.6, size: 0.42 + vr() * 0.35, spin: 0, mode: 5, drag: 0.8, grav: 0, seed: (vr() * 99) | 0 }); }
      const V = (r.vents || []).concat(r.thr || []); if (V.length) { A.w -= dt * K * (0.7 + 3.8 * tb); while (A.w <= 0) { A.w += 1; if (!room()) break; at(pick(V)); const sp = 1.3 + 1.8 * tb, md = vr() < 0.6 ? 6 : 3; E({ x: AW.x, y: AW.y, z: AW.z, vx: bx * sp + (vr() - 0.5) * 0.3, vy: by * sp, vz: 0.1 + vr() * 0.3, life: md === 6 ? 0.45 + vr() * 0.25 : 0.45, size: md === 6 ? 0.2 + 0.15 * tb : 0.05, spin: vr() * TAU, mode: md, drag: 1.4, grav: 0, seed: (vr() * 99) | 0 }); } }
      A.s -= dt * K * min(3, abs(L.turn)) * 9; while (A.s <= 0) { A.s += 1; if (!room()) break; snowFromBody(a, 1); }
      A.g -= dt * K * 2.6; while (A.g <= 0) { A.g += 1; if (!room()) break; const i = (vr() * (W.length - 1)) | 0; at(W[i]); at2(W[i + 1]); const T0 = 0.5, up = 0.35 + 0.35 * vr();   // (a glint running along its plates)
        E({ x: AW.x, y: AW.y, z: AW.z + up, vx: (AW2.x - AW.x) / T0, vy: (AW2.y - AW.y) / T0, vz: (AW2.z - AW.z) / T0, life: T0, size: 0.05 + vr() * 0.03, spin: vr() * TAU, mode: 3, drag: 0, grav: 0, seed: (vr() * 99) | 0 }); }
      const D = [r.belly, r.jawTip, r.fins && r.fins[0], r.fins && r.fins[1], r.finTips && r.finTips[0], r.finTips && r.finTips[1]].filter(Boolean); if (D.length) { A.d -= dt * K * 2.2; while (A.d <= 0) { A.d += 1; if (!room()) break; at(pick(D)); E({ x: AW.x + (vr() - 0.5) * 0.4, y: AW.y, z: max(0.1, AW.z - 0.1), vz: -0.2, life: 0.6 + vr() * 0.3, size: 0.03 + vr() * 0.02, spin: vr() * TAU, mode: vr() < 0.6 ? 3 : 2, drag: 0.4, grav: 2.4, seed: (vr() * 99) | 0 }); } }
      const TL = [r.tail].concat(r.flukes || []).filter(Boolean); A.k -= dt * K * (0.8 + 5 * sw); while (A.k <= 0) { A.k += 1; if (!room()) break; at(pick(TL)); const md = vr() < 0.55 ? 6 : 0, sp = 0.3 + 0.6 * sw;
        E({ x: AW.x, y: AW.y, z: AW.z, vx: bx * sp + (vr() - 0.5) * 0.3, vy: by * sp + (vr() - 0.5) * 0.2, vz: md === 6 ? 0.1 : -0.3, life: md === 6 ? 0.7 + vr() * 0.3 : 1.3, size: md === 6 ? 0.3 + vr() * 0.2 : 0.08 + vr() * 0.05, spin: vr() * TAU, spinV: 2, mode: md, drag: 0.7, grav: md === 6 ? 0 : 0.6, seed: (vr() * 99) | 0 }); } }
    function handMotes(a, n) { const I = ICE(), r = a.lvOut; if (!I || !gpu() || !r || !r.hands) return; for (const p of r.hands) { if (!p) continue; anc(a, p, AW); for (let i = 0; i < n; i++) I.emit({ x: AW.x + (vr() - 0.5) * 0.3, y: AW.y, z: AW.z, vx: (vr() - 0.5) * 0.6, vy: 0, vz: 0.4 + vr() * 0.8, life: 1 + vr() * 0.6, size: 0.06 + vr() * 0.05, spin: vr() * TAU, spinV: 4, mode: vr() < 0.5 ? 3 : 0, drag: 1, grav: -0.1, seed: i }); } }

    /* ---- the cycle (20g: tick in 'fight', fin at the end) ---- */
    function tick(a, dt) { const L = stOf(a); a.feet = true;
      if (!L.ready) { a.life += dt; return; }   // (the entrance is not counted: update runs it)
      for (const k in L.cd) L.cd[k] -= dt;
      if (!L.ult && a.life <= CFG.ult.len) { begin(a); a.life = 0; return; }   // (Exodus starts here, so all of it plays within the summon's time)
      patStep(a, dt, !!L.act); if (L.after) { L.after.t += dt; if (L.after.t > (L.after.kind === 'vortex' ? CFG.vortex.dur : 1.0)) L.after = null; }
      if (me.dead) { interrupt(a); follow(a, dt); steerYaw(a, dt, L.face > 0 ? 0.35 : PI - 0.35); return; }
      if (L.act) { act(a, dt); return; }
      if (L.ges) { L.ges.t += dt; if (L.ges.t >= L.ges.dur) L.ges = null; } else { L.gesGap -= dt; if (L.gesGap <= 0) { L.gesGap = CFG.idle.gap[0] + rnd() * (CFG.idle.gap[1] - CFG.idle.gap[0]); gesPick(a); } }
      L.gap -= dt; const ch = L.gap <= 0 ? choose(a) : null; if (ch) { start(a, ch); act(a, dt); return; }
      follow(a, dt); const sp = hypot(L.vx, L.vy); if (sp > 0.6) L.face = L.vx >= 0 ? 1 : -1; else { const foe = H.near(a.x, a.y, 8)[0]; if (foe) L.face = foe.x >= a.x ? 1 : -1; else L.face = L.side || 1; }
      steerYaw(a, dt, sp > 0.6 ? aimYaw(L.vx, L.vy) : L.face > 0 ? 0.35 : PI - 0.35); }
    function fin(a) { begin(a); }
    function begin(a) { const L = stOf(a); if (L.ult) return; interrupt(a); L.pat = null; L.ges = null; L.after = null; L.pushX = L.pushY = 0; L.absW = 0; a.lvUlt = true; a.hold = true; a.judg = true; a.jA = 1;
      L.ult = { t: 0, beats: {}, hit: new Set(), tick: 0, cx: me ? me.x : a.x, cy: me ? me.y : a.y, em: 0, th: me ? atan2((a.y - me.y + 1.1) / 0.6, a.x - me.x) : 0 }; L.vx = L.vy = 0; exoOn(a); }
    /* v651: the stage. At the gate the lit place lies out at the arena's edge: the sea opens nearer its middle (X.lvMid), the blow stays where it is lit */
    function exoOn(a) { const L = a.lvS, U = L.ult, E = EXO(); exoOff(L); if (!E || !L.P) return; try { const m = X.lvMid, u = unitT(a), f = cos(L.yaw) >= 0 ? 1 : -1, x0 = m ? m.x + (U.cx - m.x) * 0.58 : U.cx, y0 = m ? m.y + (U.cy - m.y) * 0.58 : U.cy;
        L.exo = E.begin({ cx: x0, cy: y0, x: a.x, y: a.y, z: (L.P.bob + 3.65) * u, yaw: L.yaw, f, u, P: L.P, calm: rmo(), boss: !!m, note, hiss, chime, shake: shk, flash: fla, light: (x, y, r, t) => { if (X.light) X.light(x, y, r, t); } }); L.exo.me = X.lvPet || me; } catch (e) { L.exo = null; wn('exodus stage', e); } }
    const LIVE = { x: 0, y: 0, z: 0, yaw: 0, u: 0.4, P: null };
    function exoStep(a, dt) { const L = a.lvS, S1 = L.exo, U = L.ult; if (!S1) return; if (!HFX()) { exoOff(L); return; } try { LIVE.x = a.x; LIVE.y = a.y; LIVE.yaw = L.yaw; LIVE.u = unitT(a); LIVE.z = ((L.P ? L.P.bob : 1) + 3.65) * LIVE.u; LIVE.P = L.P; S1.live = LIVE; LEVI_EXO.step(S1, U && !U.done ? U.t : S1.t + dt, dt, LIVE); if (S1.t >= S1.end) exoOff(L); } catch (e) { wn('exodus step', e); exoOff(L); } }
    /* ---- Exodus (6 s): Frost Awakens, Blizzard Rises, World Freezes, Bound One Rises, the dome ---- */
    function ultStep(a, dt) { const L = a.lvS, U = L.ult, Cu = CFG.ult; U.t += dt; const cx = U.cx, cy = U.cy, t = U.t, B = U.beats, once = (n, at, f) => { if (!B[n] && t >= at) { B[n] = 1; try { f(); } catch (e) { wn('exodus ' + n, e); } } };
      const sg = L.exo;   /* v651: staged: only what the rules need is done here (the dice are cast the same) */
      once('awake', 0, () => { if (sg) return; SND.hum(); fx('sigil', cx, cy, 2.4, 4.2); fx('frost', cx, cy, Cu.len + 0.3, Cu.R * 1.05, 2); X.light && X.light(cx, cy, 4, 0.4); });   // (v554 LA: no column under the whale here: it whitened its front)
      once('blizzard', 1.0, () => { if (sg) return; SND.wind(2.6, 0.12); fx('blizzard', cx, cy, Cu.len - 1.0, Cu.R); SND.rise(0.25); });
      once('freeze', 2.4, () => { if (!sg) { SND.crack(); SND.rise(0.5); fx('shock', cx, cy, 0.9, Cu.R * 0.8); shk(3, 0.4); }
        const np = CFG.fx.ultPillars[lowFx() ? 1 : 0], tg = H.near(cx, cy, Cu.R); for (let i = 0; i < np; i++) { const m = tg[i]; let x, y; if (m && i < np - 2) { x = m.x + (rnd() - 0.5) * 1.2; y = m.y + 0.6 + rnd() * 0.4; } else { const an = rnd() * TAU, r = 3 + rnd() * 4; x = cx + cos(an) * r; y = cy + sin(an) * r * 0.7; } const h = 1.4 + rnd() * 0.8; if (!sg) pillar(a, x, y, h, Cu.len - 2.4 - 0.1 - i * 0.04, i * 0.07, m ? m.y + 0.01 : y); } });
      once('rise', 3.6, () => { if (sg) return; SND.rise(0.85); SND.chime(2093); });   /* (v651: the beam, the floating ring and the wire dome are gone, in the calm old picture too) */
      once('dome', Cu.hit, () => { if (!sg) { SND.boom(); SND.shatter(); shk(9, 0.6); fla(0.3, COL.pale); fx('shock', cx, cy, 1.0, Cu.R); } if (g && !sg) { g.zoomP = 0.97; g.zoomT = 0.5; }
        const P0 = pwr(a) * Cu.dmg; for (const m of liv()) if (!U.hit.has(m) && hypot(m.x - cx, m.y - cy) < Cu.R + m.r) { U.hit.add(m); ice(a, m, P0, { freeze: CFG.st.freeze, stun: 0.8, big: true, noCrit: true }); }
        for (const q of L.props) q.life = min(q.life, q.t + 0.7); for (const q of CRY) if (!q.m) q.life = min(q.life, max(q.t + 0.05, 0.05 + vr() * 0.25));
        if (!gpu()) { X.ring(cx, cy, 0.5, Cu.R, 0.8, COL.white, 0.35); X.sparks(cx, cy, COL.pale, 30, 7); } });
      if (t >= 1.0 && t < 3.6) { U.tick -= dt; if (U.tick <= 0) { U.tick = Cu.tick; const P0 = pwr(a) * Cu.tickD; for (const m of liv()) if (hypot(m.x - cx, m.y - cy) < Cu.R + m.r) ice(a, m, P0, { chill: true }); if (!gpu()) X.sparks(cx + (rnd() - 0.5) * 10, cy + (rnd() - 0.5) * 6, COL.pale, 5, 3); } }
      // its snow: falling at first, a swirling blizzard, drawn in to the oracle as the Bound One rises, flung out at the dome
      if (gpu() && !sg) { const I = ICE(), lo = lowFx(); U.em -= dt; let guard = 0; while (U.em <= 0 && guard++ < 4) { U.em += lo ? 0.07 : 0.025;
          if (t < 1.0) snow(cx, cy, Cu.R * 0.8, 1, 2.5, { life: 2 });
          else if (t < 3.6) { const an = vr() * TAU, rr = 1.5 + vr() * (Cu.R - 1.5); I.emit({ x: cx + cos(an) * rr, y: cy + sin(an) * rr * 0.72, z: 0.2 + vr() * 2.5, vx: 0, vy: 0, vz: (vr() - 0.4) * 0.6, life: 1.2 + vr() * 0.8, size: 0.08 + vr() * 0.12, spin: vr() * TAU, spinV: 5, mode: vr() < 0.55 ? 0 : vr() < 0.5 ? 2 : 3, drag: 0.2, grav: 0, cx, cy, w: 1.4 + vr() * 0.8, seed: (vr() * 99) | 0 }); }
          else if (t < Cu.hit && a.lvOut && a.lvOut.halo) { anc(a, a.lvOut.halo, AW); const an = vr() * TAU, rr = 2 + vr() * 3; I.emit({ x: AW.x + cos(an) * rr, y: AW.y + sin(an) * rr * 0.5, z: AW.z * (0.3 + vr() * 0.5), vx: -cos(an) * rr * 0.9, vy: -sin(an) * rr * 0.45, vz: AW.z * 0.4, life: 0.9, size: 0.07 + vr() * 0.06, spin: vr() * TAU, spinV: 6, mode: 3, drag: 0.4, grav: 0, seed: 1 }); } }
        if (U.em < -1) U.em = 0;
        if (B.dome && !B.flung) { B.flung = 1; const n = lo ? 14 : 36; for (let i = 0; i < n; i++) { const an = vr() * TAU, sp = 3 + vr() * 5; I.emit({ x: cx + cos(an) * 1.5, y: cy + sin(an) * 1.0, z: 0.3 + vr(), vx: cos(an) * sp, vy: sin(an) * sp * 0.7, vz: 1 + vr() * 2, life: 0.8 + vr() * 0.5, size: 0.07 + vr() * 0.1, spin: vr() * TAU, spinV: 9, mode: i % 3 === 0 ? 3 : i % 3 === 1 ? 1 : 0, drag: 1.4, grav: 2, seed: i }); } }
        if (t > Cu.hit + 0.6 && !B.domeBreak) { B.domeBreak = 1; SND.crack(); } if (t > Cu.len - 0.45 && !B.domeShat) { B.domeShat = 1; SND.shatter(); for (let i = 0; i < (lo ? 4 : 10); i++) { const an = vr() * TAU, rr = Cu.R * (0.3 + 0.6 * vr()); shatter(cx + cos(an) * rr, cy + sin(an) * rr * 0.6, 1 + vr() * 3, 2, 0.4); } } }
      // the whale: rising and circling the fight's middle in the blizzard, rising over it as the Bound One, falling into the dome's blow
      { const e = ex(2.2, dt), orb = bump(t, 0.9, 1.5, 3.3, 3.9); U.th += dt * 0.55 * orb; const R = 2.2 * orb, tx = cx + 0.5 * (L.face || 1) * (1 - orb) + cos(U.th) * R, ty = cy - 1.1 + sin(U.th) * R * 0.6;
        const ox = a.x, oy = a.y; a.x += (tx - a.x) * e; a.y += (ty - a.y) * e; if (dt > 0) { L.vx = (a.x - ox) / dt; L.vy = (a.y - oy) / dt; }
        steerYaw(a, dt, orb > 0.3 ? aimYaw(-sin(U.th), cos(U.th) * 0.6) : L.face > 0 ? 0.3 : PI - 0.3); }
      if (t >= Cu.len) { a.judg = false; a.hold = false; L.ult.done = true; } }

    /* ---- the loop (every frame, from 20g's update) ---- */
    function burst(a, k) { fx('frost', a.x, a.y, 1.1, 2.2 * k, 0); fx('mist', a.x, a.y, 1.0, 1.2 * k); if (gpu()) snow(a.x, a.y, 1.6 * k, lowFx() ? 5 : 14, 1.2, { vz: 1.2, grav: 1.2, life: 1.2 }); else X.sparks(a.x, a.y - 0.6, COL.pale, 10, 3); }
    function update(dt, dtReal) {
      const Ls = list();
      for (const a of Ls) { const L = stOf(a); a.feet = true; L.clock += dtReal;
        { const aw = a.st === 'awaken', T1 = ANIMA_SIZE[aw ? 3 : max(1, min(3, a.k | 0))] * (aw ? 1.18 : 1), T0 = ANIMA_SIZE[aw ? 3 : max(1, min(3, a.k | 0))]; if (!L.sz) L.sz = T0; L.sz += (T0 - L.sz) * ex(1.6, dtReal); a.lvK = CFG.lvK * T1 / L.sz; }   // (20g's size jumps as it awakens: the model grows into it)
        if (a.st === 'enter') { a.dropZ = 0; a.scale = 1; a.alpha = 1; if (L.en < 0 && a.en >= 0) entranceStart(a); }
        if (L.en >= 0 && !L.ready) { L.en += dtReal; entranceBeats(a); if (L.en >= CFG.enter) { L.ready = true; a.life = CFG.life - 1e-6; } }
        if (a.st === 'awaken' && !L.ult) begin(a);
        if (L.ult && !L.ult.done) { a.hold = true; a.judg = true; ultStep(a, dt); }
        exoStep(a, dt);   /* v651 */
        if (a.st !== 'fight' && L.act) interrupt(a);
        if (a.st === 'leave') { if (!L.gone) { L.gone = 1; if (!L.exo) { burst(a, 1.3); SND.chime(1318); } } L.spill = min(1, L.spill + dtReal / 0.7); L.bob += dtReal * 0.6; }
        else if (L.ready || L.en >= 0) { const e = L.en >= 0 && !L.ready ? L.en : 99; L.spill = 1 - sstep(0.35, 1.7, e); L.bob = lerp(-1.2, 0, eout((e - 0.2) / 1.6)); }
        if ((a.st === 'awaken' || a.st === 'leave') && !(L.ult && !L.ult.done)) follow(a, dtReal, true);
        if ((a.st === 'awaken' || a.st === 'leave' || a.st === 'enter') && !(L.ult && !L.ult.done)) steerYaw(a, dtReal, L.face > 0 ? 0.35 : PI - 0.35);
        propsStep(a, dtReal); pose(a, dtReal);
        // the cold about it: vapour at the mouth, snow shed from its body as it swims
        if (gpu() && a.st !== 'leave' && L.ready && !L.exo) { L.vap -= dtReal; if (L.vap <= 0) { L.vap = lowFx() ? 0.9 : 0.5 + vr() * 0.4; const f = fx('vapour', a.x, a.y, 1.8, 1); if (f) f.a = a; }
          L.emit -= dtReal * (0.4 + 1.6 * L.swim + (L.P.turbo || 0)); if (L.emit <= 0) { L.emit = lowFx() ? 0.5 : 0.18; snowFromBody(a, 1); }
          try { ambient(a, dtReal); } catch (e) { wn('ambient', e); } }   // (v557 LA)
        released = false; }
      vortStep(dt); crysStep(dtReal); { const I = ICE(); if (I) I.step(dtReal); }
      for (let i = ENC.length - 1; i >= 0; i--) { const e = ENC[i]; e.t += dtReal; if (e.t >= e.life || !e.m || e.m.dead) { ENC[i] = ENC[ENC.length - 1]; ENC.pop(); } }
      for (let i = FX.length - 1; i >= 0; i--) { const f = FX[i]; f.t += dtReal; if (f.t >= f.life) { FX[i] = FX[FX.length - 1]; FX.pop(); f.a = null; POOL.push(f); } }
      if (!Ls.length) { if (!released) { released = true; if (typeof LEVI_SEA !== 'undefined' && LEVI_SEA) LEVI_SEA.letGo(); /* v651 */ for (const f of FX) { f.a = null; POOL.push(f); } FX.length = 0; cleanup(); } }   // (Leviathan gone: its effects go with it, and every GPU buffer)
      if (me.dead) for (const a of Ls) interrupt(a);
    }
    function cleanup() { VORT = null; CRY.length = 0; ENC.length = 0; const I = ICE(); if (I) I.clear(); const G = GLL(); if (G) try { G.free(); } catch (e) {} }
    function stop() { { const G = GLL(); if (G && G.release) G.release(WHO); gone = true; }   /* v650 HD */ for (const a of S.list) if (a.id === 'pisces') { exoOff(a.lvS); interrupt(a); a.hold = false; a.judg = false; a.jA = 1; if (a.lvS) a.lvS.props.length = 0; }
      for (const f of FX) { f.a = null; POOL.push(f); } FX.length = 0; cleanup(); released = true; }
    /* ---- the entrance: a frost sigil, the whale forming out of the frost and rising, a ring of frost ---- */
    function descent(a) { const L = stOf(a); L.en = 0; L.ready = false; L.beats = {}; a.feet = true; a.dropZ = 0; a.scale = 1; a.life = CFG.life; L.spill = 1; L.bob = -1.2; L.side = a.x < me.x ? -1 : 1; L.face = L.side; L.yaw = L.side > 0 ? 0.35 : PI - 0.35; L.snap = 1; entranceStart(a); SND.hum(); }
    function entranceStart(a) { const L = stOf(a); if (L.seal) return; L.seal = 1; if (L.en < 0) L.en = 0; fx('sigil', a.x, a.y, CFG.enter + 0.4, 3.2); fx('frost', a.x, a.y, CFG.enter + 1.6, 3.4, 1); X.light && X.light(a.x, a.y, 4, 0.8); }
    function entranceBeats(a) { const L = a.lvS, e = L.en, B = L.beats, once = (n, at, f) => { if (!B[n] && e >= at) { B[n] = 1; f(); } };
      once('chime', 0.15, () => SND.chime(1568));
      once('form', 0.4, () => { burst(a, 1.2); SND.charge(1.2); fx('column', a.x, a.y, 1.3, 0.9); });
      once('song', 1.4, () => { SND.song(); snow(a.x, a.y, 2.4, lowFx() ? 8 : 22, 3.2, { life: 2.2 }); });
      once('ring', 1.9, () => { fx('shock', a.x, a.y, 0.9, 3.8); fx('ring', a.x, a.y, 0.8, 3.6, 0); shk(3, 0.3); SND.ring(); if (!gpu()) X.ring(a.x, a.y, 0.4, 3.6, 0.6, COL.ice, 0.25); }); }
    function entrance(a) { stOf(a); }

    /* ---- drawing (LEVI_ICE over the FGFX painter; screen px) ---- */
    const sx = x => X.sx(x), sy = y => X.sy(y);
    function drawCrys(Q, I, Tz, front) { for (const q of CRY) { if (q.t < 0) continue; const inFront = q.y >= q.ref; if (inFront !== front) continue;
        const h = q.h * Tz * CE, rise = eout(q.t / q.rise), crack = q.life - q.t < q.crackT ? 1 - (q.life - q.t) / q.crackT : 0, al = q.t > q.life ? 1 - (q.t - q.life) / 0.12 : 1, X0 = sx(q.x), Y0 = sy(q.y);
        if (!front) I.shade(Q, X0, Y0 + Tz * 0.04, Tz * q.h * 0.42, 0.7 * al * rise);
        I.spire(Q, X0, Y0, h, { seed: q.seed, rr: q.rr, lean: q.lean, az: q.az, sink: 1 - rise, glow: q.glow + 0.4 * (1 - sstep(0, 0.5, q.t)), crack: min(2, crack + (q.t > q.life ? 1 + (q.t - q.life) / 0.12 : 0)), rime: 0.8, band: q.t < 0.6 ? q.t / 0.6 : 0 }, al); } }
    function draw2DCrys(c, front) { const Tz = T(); for (const q of CRY) { if (q.t < 0 || q.t > q.life || (q.y >= q.ref) !== front) continue; const h = q.h * Tz * CE * eout(q.t / q.rise), w = h * q.rr * 0.9, X0 = sx(q.x), Y0 = sy(q.y);
        c.save(); c.globalAlpha = 0.85; c.fillStyle = '#9FD8F5'; c.strokeStyle = '#EAF8FF'; c.lineWidth = 1; c.beginPath(); c.moveTo(X0 - w, Y0); c.lineTo(X0 - w * 0.7, Y0 - h * 0.6); c.lineTo(X0, Y0 - h); c.lineTo(X0 + w * 0.7, Y0 - h * 0.6); c.lineTo(X0 + w, Y0); c.closePath(); c.fill(); c.stroke(); c.restore(); } }
    /* v650 HD: what 35c needs of a frame (one object, used again). fy: how flat a circle on the floor is drawn: the boss's are what strikes, true circles */
    const ENV = { fx: FX, cry: CRY, enc: ENC, CFG, sx: X.sx, sy: X.sy, inside: () => true, dir: f => { const a = list()[0]; return a && f.x < a.x ? -1 : 1; } };
    function env() { const E = ENV; E.sx = sx; E.sy = sy; E.T = T(); E.fy = X.lvFy || 0.72; E.vort = VORT; E.whales = list(); E.low = lowFx(); E.late = typeof EARTH_HD !== 'undefined' && EARTH_HD ? EARTH_HD.late() : false; const a = E.whales[0]; E.t = a && a.lvS ? a.lvS.clock : 0; return E; }
    let laid = false; function drawUnder(c) { const h = HFX(); if (h && (FX.length || CRY.length || list().length)) laid = h.ground(c, env()); }   /* (the party's own: under every warning, as Samael's: 20g drawUnder) */
    function drawGround(c) { if (laid) { laid = false; return; } { const h = HFX(); if (h) { if (FX.length || CRY.length || list().length) h.ground(c, env()); return; } } if (!gpu()) { if (CRY.length) draw2DCrys(c, false); return; } const Ls = list(); if (!FX.length && !CRY.length && !Ls.length) return; const I = ICE(), Tz = T(); let Q = null;
      try { Q = fgOpen(c); for (const a of Ls) underlay(Q, I, Tz, a);
        for (const f of FX) { const u = f.t / f.life, X0 = sx(f.x), Y0 = sy(f.y), k2 = 1 - sstep(0.7, 1, u);
          if (f.kind === 'trace') I.frost(Q, X0, Y0, f.R * Tz * 1.1, eout(u * 5), 0.85 * (1 - sstep(0.55, 1, u)), f.s, 0.3);
          else if (f.kind === 'frost') { const grow = f.k === 2 ? eout(f.t / 2.6) : eout(f.t / (f.k === 0 ? 0.5 : 0.8)); const melt = sstep(f.life - 1.1, f.life - 0.2, f.t); I.frost(Q, X0, Y0, f.R * Tz, grow, (f.k === 2 ? 0.55 : 1) * (1 - sstep(f.life - 0.45, f.life, f.t)), f.s, melt > 0.01 ? 1 + melt : f.k === 2 ? 0.6 : 0.5); }   // (v559 LA: melting)
          else if (f.kind === 'sigil') { const fa = 1 - sstep(0.7, 1, u); I.tele(Q, X0, Y0, f.R * Tz, eout(u * 2.5), 0.85 * fa * sstep(0, 0.25, f.t), f.s, 6); }
          else if (f.kind === 'tele') { const C = CFG.prison, pg = cl(f.t / C.tell), fa = 1 - sstep(C.tell, C.tell + 0.25, f.t); I.tele(Q, X0, Y0, f.R * Tz * 1.15, pg, fa * sstep(0, 0.15, f.t), f.s, CFG.fx.pillars[lowFx() ? 1 : 0] - 1); }
          else if (f.kind === 'vortex') { const R = f.R * Tz, k3 = sstep(0, 0.45, f.t) * k2; I.frost(Q, X0, Y0, R * 1.15, eout(f.t / 0.8), 0.7 * k3, f.s, 0.4); I.vortex(Q, X0, Y0, R * 1.1, 0.95 * k3, 1.3, f.s, 0.6 + 0.4 * k3); }
          else if (f.kind === 'blizzard') { const R = f.R * Tz, k3 = sstep(0, 0.7, f.t) * (1 - sstep(1.2, 2.6, f.t)); I.vortex(Q, X0, Y0, R * 0.95, 0.8 * k3, -1.0, f.s, k3); } }
        floorLight(Q, I, Tz);
        drawCrys(Q, I, Tz, false);
      } catch (e) { wn('ground', e); } finally { if (Q) fgClose(c); } }
    /* (v557 LA) under every body: the whale's cold shade and a faint ice sheen on the floor; up in the air behind the Oracle a soft cold aura
       (drawn now, before the bodies, so the whale and she stand in front of it; its anchors are last frame's) */
    function underlay(Q, I, Tz, a) { const L = a.lvS, r = a.lvOut; if (!L || !r || !r.ora) return; const al = (a.alpha == null ? 1 : a.alpha) * (1 - L.spill), Or = (L.P && L.P.ora) || {}; if (al < 0.02) return;
      const X0 = sx(a.x), Y0 = sy(a.y), R = 9 * unitT(a) * Tz;
      I.shade(Q, X0, Y0 + Tz * 0.1, R * 0.85, 0.32 * al); I.glow(Q, X0, Y0 + Tz * 0.05, R * 0.75, '#5FC0FF', 0.06 * al, FSY); I.glow(Q, X0, Y0, R * 0.35, '#BFEFFF', 0.05 * al, FSY);
      const hx = r.oraHead ? r.oraHead[0] : r.ora[0], hy = r.oraHead ? r.oraHead[1] : r.ora[1], mx = (r.ora[0] + hx) / 2, my = (r.ora[1] + hy) / 2, k = 1 + 0.25 * (Or.halo || 0) + 0.3 * (Or.sing || 0), br = 1 + 0.06 * sin(L.clock * 1.3);
      I.glow(Q, mx, my, Tz * 2.3 * k * br, '#6FCBFF', 0.42 * al, 1.35); I.glow(Q, mx, my - Tz * 0.2, Tz * 1.25 * k, '#D6F4FF', 0.36 * al, 1.6); }
    /* (v559 LA) the cold light the ice throws: soft pools on the floor under the breath's impact, the blizzard, the rings, standing crystals
       and the dome; a cold tint on the monsters it lights (frozen ones brightest). Added light, low, feathered */
    function floorLight(Q, I, Tz) { const C0 = '#7FD4FF';
      for (const a of list()) { const A = a.lvS && a.lvS.act; if (A && A.kind === 'surge' && A.on > 0.01) I.glow(Q, sx(A.ex), sy(A.ey), Tz * 1.8, C0, 0.22 * A.on, FSY); }
      for (const f of FX) { const u = f.t / f.life, X0 = sx(f.x), Y0 = sy(f.y);
        if (f.kind === 'vortex') I.glow(Q, X0, Y0, f.R * Tz * 1.2, C0, 0.12 * sstep(0, 0.4, f.t) * (1 - sstep(0.7, 1, u)), FSY);
        else if (f.kind === 'ring') I.glow(Q, X0, Y0, f.R * Tz * eout(u * 1.05), C0, (f.k === 9 ? 0.04 : 0.1) * (1 - u), FSY);
        else if (f.kind === 'dome') I.glow(Q, X0, Y0, f.R * Tz * 0.7, '#9FE4FF', 0.14 * (1 - sstep(f.life - 0.3, f.life, f.t)), FSY); }
      let n = 0; for (const q of CRY) { if (q.t < 0 || n++ > 14) continue; I.glow(Q, sx(q.x), sy(q.y), Tz * q.h * 0.7, C0, 0.1 * eout(q.t / q.rise) * (q.t > q.life ? 0 : 1), FSY); } }
    function monLight(Q, I, Tz) { let n = 0; const V = VORT;
      for (const m of liv()) { if (n > 12) break; let k = 0; for (const e of ENC) if (e.m === m && e.t < e.life) k = 0.22; if (V && hypot(m.x - V.x, m.y - V.y) < CFG.vortex.R + m.r) k = max(k, 0.12);
        for (const a of list()) { const A = a.lvS && a.lvS.act; if (A && A.kind === 'surge' && A.on > 0.01 && hypot(m.x - A.ex, m.y - A.ey) < 1.6) k = max(k, 0.16 * A.on); }
        if (k > 0) { n++; I.glow(Q, sx(m.x), sy(m.y) - Tz * 0.45, Tz * (0.55 + (m.r || 0.4)), '#A8E6FF', k); } } }
    function drawFx(c) { { const h = HFX(); if (h) { if (FX.length || CRY.length || list().length || ICE().count) h.air(c, env()); return; } }   /* v650 HD */ if (!gpu()) { if (CRY.length) draw2DCrys(c, true); return; } const I = ICE(); if (!FX.length && !CRY.length && !I.count) return; const Tz = T(); let Q = null;
      try { Q = fgOpen(c);
        drawCrys(Q, I, Tz, true);
        for (const f of FX) { const u = f.t / f.life, X0 = sx(f.x), Y0 = sy(f.y), k2 = 1 - sstep(0.7, 1, u);
          if (f.kind === 'ring') { const fr = eout(u * 1.05) * 0.94; I.ring(Q, X0, Y0, f.R * Tz, fr, (f.k === 9 ? 0.45 : 1) * (1 - sstep(0.75, 1, u)), f.s, 0, f.k === 2 ? 1.25 : 0.95); }
          else if (f.kind === 'shock' || f.kind === 'ringS') I.ring(Q, X0, Y0, f.R * Tz, eout(u) * 0.92, (f.kind === 'ringS' ? 0.7 : 1) * (1 - u), f.s, 1, 1);
          else if (f.kind === 'mist') { const z = (f.z || 0) * CE * Tz; I.mist(Q, X0, Y0 - z - Tz * 0.4 * u, f.R * Tz * (0.7 + 0.6 * eout(u)), 0.75 * sstep(0, 0.12, f.t) * (1 - sstep(0.4, 1, u)), f.s, 1); }
          else if (f.kind === 'column') { const k3 = bump(f.t, 0, 0.2, f.life - 0.5, f.life); I.column(Q, X0, Y0, f.R * Tz * 0.32, Tz * 2.6, 0.4 * k3, 1, f.s); }
          else if (f.kind === 'vortex') { const R = f.R * Tz, k3 = sstep(0, 0.4, f.t) * k2; I.mist(Q, X0, Y0 - R * 0.25, R * 0.9, 0.35 * k3, f.s, 0.7); }
          else if (f.kind === 'blizzard') { const R = f.R * Tz, k3 = sstep(0, 0.6, f.t) * (1 - sstep(2.2, 2.9, f.t)); I.veil(Q, X0, Y0 - Tz * 1.4, R * 1.2, R * 0.75, 0.9 * k3, f.s, 0.35, lowFx() ? 0.6 : 1); }
          else if (f.kind === 'gather') { const r = Tz * (0.6 + 1.4 * eout(u)); I.charge(Q, X0, Y0 - Tz * 3.2, r, u, 0.6 * (1 - sstep(0.85, 1, u)), f.s); }
          else if (f.kind === 'dome') { const R = f.R * Tz * 0.62 * (0.55 + 0.45 * eout(f.t / 0.35)), ag = f.t, form = eout(ag / 0.45), crack = sstep(0.55, 1.1, ag) + sstep(f.life - 0.42, f.life, ag), fa = 1 - sstep(f.life - 0.15, f.life, ag); I.dome(Q, X0, Y0, R, 0.95 * fa, f.s, form, crack); } }
        monLight(Q, I, Tz);
        I.drawParts(Q, sx, sy, Tz);
      } catch (e) { wn('fx', e); } finally { if (Q) fgClose(c); } }
    /* on the body, right after the model is drawn (its anchors fresh): the mouth's charge, the breath, the cold vapour, the oracle's light */
    const RF = { mouth: [0, 0], mouthDir: [1, 0] };
    function drawBodyFx(c, a) { const L = a.lvS; if (!L || !gpu() || HFX() /* v650 HD: his breath and lights are in the layer over the bodies */) return; const Tz = T(); let r = a.lvOut;
      if (!r || !r.mouth) { if (!L.act || L.act.kind !== 'surge') return; headW(a, HW); RF.mouth[0] = sx(HW.x); RF.mouth[1] = sy(HW.y) - Tz * (1.2 + 0.9 * unitT(a) * CFG.lvK / 9); RF.mouthDir[0] = cos(L.yaw); RF.mouthDir[1] = sin(L.yaw) * SE; r = RF; }   // (no model drawn this frame: the breath from where its mouth would be)
      const I = ICE(), A = L.act, al = a.alpha == null ? 1 : a.alpha; let Q = null;
      try { Q = fgOpen(c); const mx = r.mouth[0], my = r.mouth[1], th = r.throat || r.mouth;
        if (A && A.kind === 'surge') { const C = CFG.surge, an = sstep(0, C.wind, A.t) * (1 - sstep(C.wind, C.wind + 0.25, A.t));
          if (an > 0.01) { I.charge(Q, mx, my, Tz * (0.5 + 0.5 * an), an, 0.9 * an * al, 3); I.mist(Q, mx, my, Tz * 0.6, 0.35 * an * al, 4, 0.8); }
          if (A.on > 0.01) { const x1 = sx(A.ex), y1 = sy(A.ey), w = Tz * 0.78 * (0.9 + 0.1 * sin(L.clock * 23)); I.breath(Q, (th[0] + mx) / 2, (th[1] + my) / 2, x1, y1, w, min(1, A.on * 1.1) * al, 5.3, 1, 0.9); } }
        for (const f of FX) if (f.kind === 'vapour' && f.a === a) { const u = f.t / f.life, d = r.mouthDir || [1, 0], dl = hypot(d[0], d[1]) || 1; I.mist(Q, mx + d[0] / dl * u * Tz * 0.6, my - u * Tz * 0.5, Tz * (0.22 + 0.45 * u), 0.3 * sstep(0, 0.15, f.t) * (1 - u) * al, f.s, 0.8); }
        if (r !== RF) bodyLights(Q, I, Tz, a, r, al);
        if (L.ult && !L.ult.done && r.halo) { const t = L.ult.t, k3 = bump(t, 3.4, 4.0, CFG.ult.hit, CFG.ult.hit + 0.35); if (k3 > 0.01) { I.charge(Q, r.halo[0], r.halo[1], Tz * (0.8 + 0.7 * k3), k3, 0.9 * k3 * al, 11); I.column(Q, r.halo[0], r.halo[1] + Tz * 0.2, Tz * 0.45 * k3, Tz * 9, 0.8 * k3 * al, 1, 7); } }
        if (A && A.kind === 'lament' && r.halo) { const C = CFG.lament, e0 = C.raise + (C.n - 1) * C.gap + C.R / C.spd, up = sstep(0.6, 0.82, A.t) * (1 - sstep(e0, e0 + C.rec, A.t)); if (up > 0.01) I.charge(Q, r.halo[0], r.halo[1], Tz * 0.8, 0.4 * up, 0.5 * up * al, 9); }
      } catch (e) { wn('body', e); } finally { if (Q) fgClose(c); } }
    /* (v557 LA) the lights on the body: the ice heart's bloom beating with the reactor's pulse and its soft light on her armour, the near
       reactor's glow, a faint light in her hands (brighter as they cast), and a beam of light falling on her from above as she sings */
    function bodyLights(Q, I, Tz, a, r, al) { const L = a.lvS, P = L.P, Or = P.ora || {}, rm = rmo(); al *= 1 - L.spill; if (al < 0.02) return;
      const ph = L.clock * (P.pulse || 1.1), f = ph - Math.floor(ph), beat = rm ? 0.45 : exp(-((f - 0.04) * (f - 0.04)) / 0.003) + 0.6 * exp(-((f - 0.2) * (f - 0.2)) / 0.003);
      if (r.chest) { I.glow(Q, r.chest[0], r.chest[1], Tz * 0.48 * (1 + 0.25 * beat), '#C8F4FF', (0.6 + 0.4 * beat) * al); I.glow(Q, r.chest[0], r.chest[1], Tz * 1.1, '#6FCBFF', (0.24 + 0.12 * beat + 0.1 * (Or.halo || 0)) * al, 1.2); }
      if (r.reac && r.reac.length) { const rc = r.reac[1] && r.reac[1][1] > r.reac[0][1] ? r.reac[1] : r.reac[0], kr = min(2.5, L.react || 0.85); I.glow(Q, rc[0], rc[1], Tz * (0.75 + 0.25 * kr), '#5FD0FF', (0.15 + 0.08 * kr) * (0.85 + 0.15 * beat) * al); }
      if (r.hands) for (let i = 0; i < 2; i++) { const h = r.hands[i]; if (!h) continue; const g = max((Or.arms && Or.arms[i]) || 0, (Or.fwd && Or.fwd[i]) || 0, Or.sing || 0); I.glow(Q, h[0], h[1], Tz * (0.2 + 0.2 * g), '#D8F6FF', (0.1 + 0.3 * g) * al); }
      if (r.halo) I.glow(Q, r.halo[0], r.halo[1], Tz * 0.75, '#BFEFFF', (0.06 + 0.12 * (Or.halo || 0)) * al);
      const sg = Or.sing || 0; if (sg > 0.03 && r.oraHead) { I.column(Q, r.oraHead[0], r.oraHead[1] + Tz * 0.6, Tz * 0.7, Tz * 6.5, 0.32 * sg * al, 1, 13); I.glow(Q, r.oraHead[0], r.oraHead[1] - Tz * 0.8, Tz * 1.2, '#DFF6FF', 0.12 * sg * al, 1.5); } }
    /* Exodus's cold over the whole screen: a navy veil while the world freezes (never white) */
    function drawCine(c, W, Hh) { if (HFX()) return; /* v650 HD */ for (const a of list()) { const U = a.lvS && a.lvS.ult; if (!U || U.done) continue; const t = U.t, k = 0.16 * sstep(0, 1.2, t) * (1 - sstep(CFG.ult.hit, CFG.ult.len, t)); if (k > 0.005) { c.save(); c.globalAlpha = k; c.fillStyle = COL.deep; c.fillRect(0, 0, W, Hh); c.restore(); } } }
    const bossOn = () => !!(g.boss && !g.boss.dead && g.boss.act !== 'sleep' && Math.hypot(g.boss.x - me.x, g.boss.y - me.y) < 16);   /* v665: (one that sleeps somewhere on the map, as on every dungeon floor, does not take the camera from the ultimate) */
    /* v665 LY: what of his lies on the floor now, for 20g layers(): add(x, y, how far to each side, how far up the screen), in tiles; covers: how far his sea lies over the place */
    function floor(add) { for (const f of FX) if (!f.a && f.t >= 0 && f.t < f.life * 0.9 && f.R > 0.3) add(f.x, f.y, f.R, 0.3 + 0.6 * f.R); for (const q of CRY) if (q.t >= 0 && !q.shat) add(q.x, q.y, 0.5, q.h || 1); }
    const covers = () => { let k = 0; for (const a of list()) { const S1 = a.lvS && a.lvS.exo; if (S1) k = max(k, bump(S1.t, 0.1, 0.8, 6.0, 6.8)); } return k; };
    return { warm() { const G = GLL(); if (G && !gone) G.warm(WHO); } /* v650 HD */, floor, covers /* v665 LY */, tick, fin, update, stop, descent, entrance, interrupt, begin, env, drawUnder /* v650 HD */, drawGround, drawFx, drawBodyFx, drawCine, CFG, staged: a => !!(a.lvS && a.lvS.exo),   /* v651: he is drawn by his stage, not by who else draws an Anima */
      /* the camera goes with him a little, never closer or farther (a zoom would have every floor painted anew); a boss's own framing stands */
      camFocus: () => { if (bossOn()) return null; for (const a of list()) { const S1 = a.lvS && a.lvS.exo; if (!S1 || S1.boss || S1.calm) continue; const t = S1.t, k = bump(t, 0.1, 0.6, 5.7, 6.4); if (k < 0.02) continue; CAM.x = me.x + (S1.fr ? 0.16 * max(-3, min(3, S1.fr.x)) : 0) * k; CAM.y = me.y - (0.75 + 0.75 * bump(t, 1.9, 2.3, 4.7, 5.6)) * k; return CAM; } return null; },
      get fx() { return FX; }, get parts() { const I = ICE(); return I ? I.count : 0; }, get crystals() { return CRY.length; }, get vortex() { return VORT; },
      _force(a, kind, m) { const L = stOf(a); if (!L.ready || L.ult) return false; interrupt(a); start(a, { kind, m: m || H.near(a.x, a.y, 12)[0] }); return true; },   // (tests)
      seed: v => { RS = (abs(v | 0) % 2147483646) + 1; } };
  }
  return { create, CFG, COL };
})();
if (typeof self !== 'undefined') self.LEVI_MOVES = LEVI_MOVES;
