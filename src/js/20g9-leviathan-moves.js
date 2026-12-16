/* ---------- (v549 LV) Leviathan, The Glacial Sovereign, in a fight: four Ice powers and Exodus ----------
   Summoned, Leviathan (the Pisces Anima, 02e key 'pisces'; its model LEVI_GL, 02fa) fights through the Anima cycle (20g calls tick / fin /
   update and the draw hooks below). Ice (the game's 'frost'). 30 s: the entrance is not counted; about 24 s of powers, then Exodus (6 s),
   started by this module as the time reaches CFG.ult.len, so the whole of it plays inside the 30 s; the expiry never cuts it short (a.judg
   holds the Anima until the last beat). One ordinary power at a time; Exodus interrupts any of them; every timer is state on the Anima
   (no callbacks left behind when it leaves).
   It hovers beside the pet (a stable spot on its own side, a damped follow, a keep-out round the pet), its heading eased, the head leading
   toward a target, the tail in a vertical wave (the model's), a bank into turns; a power has its anticipation, release and recovery, and the
   oracle on its back gestures with it.
     Glacial Surge      the jaw opens and the reactor brightens; a breath of ice from the real mouth to a target, tracking it slowly, leaving
                        a frost trace on the floor: Ice damage each tick and chill.
     Polar Vortex       fins spread, the oracle sweeps an arm: a blizzard turns round a group, wearing and slowing it, drawing eligible
                        monsters in a little (never a boss, a stationary monster or a proxy).
     Winter's Lament    the oracle raises both arms: three rings of frost run out from under it; the third freezes (bosses resist: chill).
     Permafrost Prison  a telegraph on the floor, then pillars of ice (visual only: nothing to collide with) and a heavy blow with a freeze
                        (bosses: chill and a short stun).
   Freezes follow the game's rules (hitMon: a boss never freezes) and a monster frozen by Leviathan cannot be frozen by it again for
   CFG.st.imm s. Exodus: Frost Awakens, Blizzard Rises, World Freezes, Bound One Rises, then the dome: one great blow per target at about
   4.8 s (it stays below Bahamut's Final Judgement). Effects: the FGFX painter's ice kinds (Raziel's FXP, 20g6) and pillars drawn by the
   model (P.props); without the painter the powers act in full with the game's particles. lowFx thins the cosmetics only; reduced motion:
   no shake or flash. Pooled FX, capped by quality. */
const LEVI_MOVES = (() => {
  const { sin, cos, hypot, max, min, abs, exp, atan2, sqrt } = Math, PI = Math.PI, TAU = PI * 2;
  const cl = u => (u < 0 ? 0 : u > 1 ? 1 : u), lerp = (a, b, u) => a + (b - a) * u;
  const sstep = (a, b, x) => { const u = cl((x - a) / (b - a)); return u * u * (3 - 2 * u); }, eout = u => 1 - Math.pow(1 - cl(u), 3);
  const bump = (t, a, b, c, d) => sstep(a, b, t) * (1 - sstep(c, d, t)), ex = (r, dt) => 1 - exp(-r * dt);
  const angD = (a, b) => { let d = (a - b) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };
  const FSY = 0.55, SE = sin(0.62);
  /* ---- the numbers, all in one place: damage x P (the pet's attack x ANIMA_POWER[form] x 2 in a finale) x formK[form] ---- */
  const CFG = {
    life: 30, enter: 2.4, lvK: 9, formK: [1.15, 1.1, 1.0], hover: 1.0,
    move: { side: 1.2, up: 2.5, lean: 3.0, spd: 3.4, acc: 2.2, keep: 2.2, tele: 14, turn: 1.8 },   // (above the pet on screen, a little to its side: long as it is, it stays in view on a narrow screen)
    st: { freeze: 1.0, imm: 3.0 },   // (chill is the game's own: 2.2 s, a boss 1 s)
    surge: { wind: 0.5, dur: 1.1, rec: 0.45, reach: 8.5, w: 0.55, tick: 0.15, dmg: 0.42, track: 1.1, cd: 2.4 },
    vortex: { cast: 0.9, dur: 3.2, R: 2.6, tick: 0.4, dmg: 0.36, pull: 1.2, reach: 8, min: 3, cd: 7 },
    lament: { raise: 0.7, n: 3, gap: 0.35, R: 6.5, spd: 10, dmg: 1.0, rec: 0.5, min: 2, cd: 9 },
    prison: { cast: 0.5, tell: 0.9, R: 1.8, dmg: 2.8, bossStun: 0.6, pillars: 2.2, reach: 10, cd: 8 },
    ult: { len: 6, hit: 4.8, R: 9.5, dmg: 3.6, tick: 0.4, tickD: 0.15 },
    fx: { cap: [40, 18], pillars: [5, 3], ultPillars: [9, 5] },
  };
  const COL = { ice: '#9FE8FF', pale: '#EAF8FF', deep: '#14284A', cyan: '#5FE0FF', gold: '#E8D49A', white: '#FFFFFF', mist: '#DDF4FF' };
  const lowFx = () => !!(typeof st !== 'undefined' && st && st.lowFx), rmo = () => typeof reduceMotion !== 'undefined' && !!reduceMotion;
  const GLL = () => (typeof LEVI_GL !== 'undefined' ? LEVI_GL : null), RFX = () => (typeof RAZIEL_MOVES !== 'undefined' && RAZIEL_MOVES.FXP) || null;

  function create(H) {
    const X = H.X, me = H.me, g = H.g, T = H.T, S = H.S;
    const NMv = () => (typeof self !== 'undefined' && self.NIDHOGG_MOVES) || null;
    const gpu = () => { try { const F = NMv(); return !!(F && F.FGFX && F.FGFX.usable() && RFX()); } catch (e) { return false; } };
    const fgOpen = c => { const F = NMv().FGFX; F.flush(c); return F.begin(c, null); };
    const fgClose = c => { const F = NMv().FGFX; F.flush(c); F.begin(c, null); };
    const WARN = new Set(), wn = (w, e) => { const k = w + ':' + (e && e.message); if (WARN.has(k) || WARN.size > 40) return; WARN.add(k); try { console.warn('Leviathan ' + w + ': ' + (e && e.message)); } catch (e2) {} };
    const sf = X.sfx || {}, sfx = n => { try { if (sf[n]) sf[n](); } catch (e) {} };
    const note = (f, d, ty, v, f1, dl) => { try { if (sf.note) sf.note(f, d, ty, v, f1, dl); } catch (e) {} }, hiss = (d, v, f, dl) => { try { if (sf.hiss) sf.hiss(d, v, f, dl); } catch (e) {} };
    const chime = (f, v) => { try { if (sf.chime) sf.chime(f, v); } catch (e) {} };
    /* the voice: a deep whale tone, the reactor's hum, crystal chimes, wind, cracking ice */
    const SND = { hum() { note(49, 1.4, 'sine', 0.26, 44); note(98, 1.1, 'sine', 0.06, 92, 0.05); }, song() { note(220, 1.3, 'sine', 0.08, 147); note(330, 1.0, 'sine', 0.03, 196, 0.25); },
      chime(f) { chime(f || 1568, 0.3); }, charge(d) { note(247, d, 'sine', 0.07, 740); hiss(d, 0.04, 3200); }, breath(d) { hiss(d, 0.16, 2400); note(123, d, 'triangle', 0.04, 110); },
      wind(d, v) { hiss(d, v || 0.08, 700); note(87, d, 'sine', 0.04, 98); }, ring() { chime(1976, 0.25); note(660, 0.5, 'sine', 0.05, 1320); },
      crack() { hiss(0.18, 0.2, 5200); note(1046, 0.12, 'square', 0.02, 523); }, freeze() { chime(2349, 0.3); hiss(0.4, 0.1, 6000); },
      rise(u) { note(60 + 160 * u, 0.6, 'sine', 0.1 + 0.08 * u, 70 + 190 * u); hiss(0.4, 0.04 + 0.08 * u, 900 + 2000 * u); },
      boom() { note(41, 1.2, 'sine', 0.42, 30); hiss(0.9, 0.3, 1800); chime(1318, 0.4); } };
    const shk = (m, t) => { if (!rmo()) X.shake(m, t); }, fla = (a, c) => { if (!rmo()) X.flash(a, c); };
    let RS = ((Math.random() * 2147483645) | 0) + 1; const rnd = () => (RS = RS * 16807 % 2147483647) / 2147483647;
    const kOf = a => (a.st === 'awaken' || a.lvUlt ? 3 : max(1, min(3, a.k | 0)));
    const pwr = a => H.P(a) * CFG.formK[kOf(a) - 1];
    const list = () => S.list.filter(a => a.id === 'pisces');
    const sizeT = a => ANIMA_SIZE[kOf(a)] * (a.st === 'awaken' || a.lvUlt ? 1.18 : 1);   // the model's size in tiles (20g's formula)
    const unitT = a => ((a.lvS && a.lvS.sz) || sizeT(a)) / CFG.lvK;                       // tiles a model unit (its eased size)
    const LV = [], liv = () => { LV.length = 0; for (const m of X.mons) if (!m.dead && !m.under && !m.falling && !(m.fobj && m.forward)) LV.push(m); return LV; };
    const pullable = m => !m.boss && !m.still && !m.fobj && !m.under && !m.dead && !m.falling;
    const FX = [], POOL = [];
    let released = true, VORT = null;
    /* (pooled effects; cosmetic, so over the cap a new one is simply not made) */
    function fx(kind, x, y, life, R, k) { if (FX.length >= CFG.fx.cap[lowFx() ? 1 : 0]) return null; const f = POOL.pop() || {}; f.kind = kind; f.x = x; f.y = y; f.t = 0; f.life = life; f.R = R == null ? 1 : R; f.k = k == null ? 1 : k; f.s = rnd() * 40; f.a = null; f.x1 = f.y1 = 0; FX.push(f); return f; }
    /* ---- Ice damage and its control (the game's chill and freeze; a freeze from Leviathan leaves CFG.st.imm s of immunity to its next) ---- */
    function ice(a, m, d, o) { if (!m || m.dead || !(d > 0)) return 0; o = o || {}; const opt = { el: 'frost', noProxy: true };
      if (o.chill) opt.chill = true;
      if (o.freeze) { if (!m.boss && !(m._lvImm > g.t)) { opt.freeze = o.freeze; m._lvImm = g.t + o.freeze + CFG.st.imm; } else opt.chill = true; }
      if (o.stun && m.boss) opt.stun = o.stun; if (o.big) opt.big = true; if (o.noCrit) opt.noCrit = true;
      return H.hit(m, d, opt); }
    function pull(m, x, y, v, dt) { if (!pullable(m)) return; const dx = x - m.x, dy = y - m.y, d = hypot(dx, dy); if (d < 0.35) return; const s = min(d - 0.3, v * dt); X.moveEnt(m, dx / d * s, dy / d * s); }
    /* the densest group: a monster with the most others within rr of it, among those within reach of (x, y) */
    function crowd(x, y, reach, rr) { const tg = H.near(x, y, reach); let best = null, bn = 0; for (const m of tg) { let n = 0; for (const o of tg) if (hypot(o.x - m.x, o.y - m.y) < rr + o.r) n++; if (n > bn) { bn = n; best = m; } } return best ? { m: best, n: bn } : null; }

    /* ---- its state on the Anima: a.lvS ---- */
    function stOf(a) { if (a.lvS && a.lvS.P) return a.lvS;
      const G = GLL(), P = G ? G.idlePose(kOf(a), 0) : { ora: {} };
      a.lvS = { P, en: -1, ready: false, clock: 0, act: null, gap: 0.6, cd: { surge: 0, vortex: 1.5, lament: 3, prison: 4 }, vx: 0, vy: 0, yaw: 0.35, face: 1, side: 0, hy: 0, hp: 0,
        swim: 0, turn: 0, bob: -1.2, spill: 1, frost: 0.2, glow: 0, jaw: 0.05, arms: [0, 0], reach: 0, look: 0, ogl: 0.6, spin: 0, pitch: 0, react: 0.85, wave: 0, props: [], vap: 0, ult: null, beats: {}, gone: 0 };
      a.lvP = P; a.lvK = CFG.lvK; a.feet = true; P.props = a.lvS.props;
      a.lvPre = () => propsScreen(a);   // (the model calls this as it draws: the pillars placed on screen with the camera of that frame)
      return a.lvS; }
    function propsScreen(a) { const L = a.lvS; if (!L) return; for (const q of L.props) { q.x = X.sx(q.wx); q.y = X.sy(q.wy); } }
    function pillar(a, x, y, ht, life, delay) { const L = a.lvS; if (L.props.length >= 16) return; const s = ht / (2.7 * unitT(a)); L.props.push({ wx: x, wy: y, x: 0, y: 0, s, h: 0, a: 1, spin: rnd() * TAU, glow: 0.5, frost: 0.7, spill: 0, t: -(delay || 0), life }); }
    function propsStep(a, dt) { const L = a.lvS, Q = L.props; for (let i = Q.length - 1; i >= 0; i--) { const q = Q[i]; q.t += dt; if (q.t < 0) { q.h = 0; continue; }
      q.h = eout(q.t / 0.28); q.spill = sstep(q.life - 0.55, q.life, q.t); q.glow = 0.35 + 0.5 * (1 - sstep(0, 0.6, q.t));
      if (q.t >= q.life) { Q[i] = Q[Q.length - 1]; Q.pop(); } } }

    /* ---- moving: a stable spot beside the pet on its own side, a damped follow, a keep-out round the pet ---- */
    const halfLen = a => 9 * unitT(a);
    function spot(a, o) { const L = a.lvS; if (!L.side) L.side = a.x < me.x ? -1 : 1;
      const pv = hypot(me.vx || 0, me.vy || 0); if (pv > 1.2 && abs(me.vx || 0) > 0.8 && Math.sign(me.vx) === -L.side && rnd() < 0.01) L.side = -L.side;   // (now and then it swaps to the trailing side as the pet travels)
      o.x = me.x + L.side * CFG.move.side + (me.vx || 0) * 0.35; o.y = me.y - CFG.move.up + (me.vy || 0) * 0.35;
      const foe = H.near(me.x, me.y, 13)[0]; if (foe) { const dx = foe.x - o.x, dy = foe.y - o.y, d = hypot(dx, dy), k = min(CFG.move.lean, max(0, d - 6)); if (d > 0.01) { o.x += dx / d * k; o.y += dy / d * k; } }   // (it leans toward a fight out of its reach)
      return o; }
    const SP = { x: 0, y: 0 };
    function follow(a, dt, slow) { const L = a.lvS, M = CFG.move; spot(a, SP);
      const dp = hypot(me.x - a.x, me.y - a.y);
      if (dp > M.tele) { const p = X.walkPoint ? X.walkPoint(SP.x, SP.y, { r: 0.35, mv: 0, x: me.x, y: me.y }) : SP; burst(a, 0.6); a.x = p.x; a.y = p.y; L.vx = L.vy = 0; burst(a, 1); return; }
      const dx = SP.x - a.x, dy = SP.y - a.y, d = hypot(dx, dy), pv = hypot(me.vx || 0, me.vy || 0);
      const want = min((M.spd + pv * 0.9) * (slow ? 0.35 : 1) * (dp > 7 ? 1.8 : 1), d * 1.6);
      L.vx += ((d > 0.05 ? dx / d * want : 0) - L.vx) * ex(M.acc, dt); L.vy += ((d > 0.05 ? dy / d * want : 0) - L.vy) * ex(M.acc, dt);
      const kp = M.keep; if (dp < kp && dp > 0.01) { const k = (kp - dp) * 3 * dt; L.vx += (a.x - me.x) / dp * k * 4; L.vy += (a.y - me.y) / dp * k * 4; }
      a.x += L.vx * dt; a.y += L.vy * dt; a.vx = L.vx; a.vy = L.vy; }
    /* its heading: toward a target when it has one, else along its travel or its side; never straight at or away from the camera */
    function aimYaw(dx, dy) { const sx = dx, sy = dy / SE; let f = sx >= 0 ? 1 : -1; const th = atan2(sy, abs(sx) < 1e-4 ? 1e-4 : abs(sx)), c = max(-0.55, min(0.8, th)); return f > 0 ? c : PI - c; }
    function steerYaw(a, dt, want) { const L = a.lvS, d = angD(want, L.yaw), r = CFG.move.turn * dt, s = max(-r, min(r, d * ex(2.5, dt) * 3)); L.yaw += s; L.turn += ((dt > 0 ? s / dt : 0) - L.turn) * ex(4, dt); }

    /* ---- choosing and running a power (one at a time) ---- */
    function headW(a, o) { const L = a.lvS, u = unitT(a), hx = 8.6 * u; o.x = a.x + cos(L.yaw) * hx; o.y = a.y + sin(L.yaw) * hx * SE; return o; }
    const HW = { x: 0, y: 0 };
    function choose(a) { const L = a.lvS, C = L.cd; headW(a, HW);
      if (C.vortex <= 0 && !VORT) { const cr = crowd(a.x, a.y, CFG.vortex.reach, CFG.vortex.R); if (cr && cr.n >= CFG.vortex.min) return { kind: 'vortex', m: cr.m }; }
      if (C.prison <= 0) { const tg = H.near(a.x, a.y, CFG.prison.reach), b = tg.find(m => m.boss); if (b) return { kind: 'prison', m: b }; const cr = crowd(a.x, a.y, CFG.prison.reach, CFG.prison.R); if (cr && cr.n >= 2) return { kind: 'prison', m: cr.m }; }
      if (C.lament <= 0) { const n = H.near(a.x, a.y, CFG.lament.R * 0.85).length; if (n >= CFG.lament.min) return { kind: 'lament' }; }
      if (C.surge <= 0) { const m = H.near(HW.x, HW.y, CFG.surge.reach)[0]; if (m) return { kind: 'surge', m }; }
      return null; }
    function start(a, ch) { const L = a.lvS, m = ch.m; L.act = { kind: ch.kind, t: 0, m, tx: m ? m.x : a.x, ty: m ? m.y : a.y, tick: 0, hit: null, n: 0, ang: 0, ex: 0, ey: 0, tr: 0, done: 0, V: null, f: null };
      const A = L.act; if (A.kind === 'surge') { headW(a, HW); A.ang = atan2(A.ty - HW.y, A.tx - HW.x); SND.charge(CFG.surge.wind); }
      else if (A.kind === 'vortex') { SND.chime(1175); } else if (A.kind === 'lament') { SND.song(); A.hit = [new Set(), new Set(), new Set()]; } else if (A.kind === 'prison') SND.chime(988); }
    function endAct(a) { const L = a.lvS, A = L.act; if (!A) return; L.act = null; L.gap = 0.35 + rnd() * 0.3;
      if (A.kind === 'surge') L.cd.surge = CFG.surge.cd; else if (A.kind === 'vortex') L.cd.vortex = CFG.vortex.cd; else if (A.kind === 'lament') L.cd.lament = CFG.lament.cd; else if (A.kind === 'prison') L.cd.prison = CFG.prison.cd; }
    function interrupt(a) { const L = a.lvS; if (!L || !L.act) return; const A = L.act; if (A.kind === 'prison' && A.f) A.f.life = min(A.f.life, A.f.t + 0.2); endAct(a); L.gap = 0.3; }
    function act(a, dt) { const L = a.lvS, A = L.act; A.t += dt;
      try { if (A.kind === 'surge') surge(a, A, dt); else if (A.kind === 'vortex') vortex(a, A, dt); else if (A.kind === 'lament') lament(a, A, dt); else prison(a, A, dt); } catch (e) { wn(A.kind, e); endAct(a); } }
    const alive = m => m && !m.dead && !m.under && !m.falling;
    /* Glacial Surge: anticipation (the jaw opens, the reactor brightens, it draws back), the breath (tracking the target slowly), recovery */
    function surge(a, A, dt) { const C = CFG.surge, t = A.t, u = unitT(a); headW(a, HW);
      if (alive(A.m)) { A.tx = A.m.x; A.ty = A.m.y; }
      const want = atan2(A.ty - HW.y, A.tx - HW.x), d = angD(want, A.ang); A.ang += max(-C.track * dt, min(C.track * dt, d * (t < C.wind ? 1 : 0.6)));
      steerYaw(a, dt, aimYaw(A.tx - a.x, A.ty - a.y)); follow(a, dt, true);
      const on = t >= C.wind && t < C.wind + C.dur; A.on = on ? min(1, (t - C.wind) / 0.12) * (1 - sstep(C.wind + C.dur - 0.15, C.wind + C.dur, t)) : 0;
      if (on && !A.snd) { A.snd = 1; SND.breath(C.dur); shk(2, 0.2); }
      const reach = min(C.reach, hypot(A.tx - HW.x, A.ty - HW.y) + 0.6); A.ex = HW.x + cos(A.ang) * reach; A.ey = HW.y + sin(A.ang) * reach;
      if (on) { A.tick -= dt; if (A.tick <= 0) { A.tick = C.tick; const x0 = HW.x, y0 = HW.y, vx = A.ex - x0, vy = A.ey - y0, L2 = vx * vx + vy * vy || 1, P0 = pwr(a) * C.dmg;
          for (const m of liv()) { const s = cl(((m.x - x0) * vx + (m.y - y0) * vy) / L2), qx = x0 + vx * s - m.x, qy = y0 + vy * s - m.y; if (qx * qx + qy * qy < (C.w + m.r) * (C.w + m.r)) ice(a, m, P0, { chill: true }); } }
        A.tr -= dt; if (A.tr <= 0) { A.tr = lowFx() ? 0.2 : 0.11; fx('trace', A.ex, A.ey, 1.6, 0.9 + rnd() * 0.3); if (!gpu() && rnd() < 0.5) X.sparks(A.ex, A.ey, COL.ice, 3, 2); } }
      if (t >= C.wind + C.dur + C.rec) endAct(a); void u; }
    /* Polar Vortex: the cast (fins spread, an arm sweeps), then the blizzard lives on its own; only one at a time */
    function vortex(a, A, dt) { const C = CFG.vortex, t = A.t; steerYaw(a, dt, aimYaw(A.tx - a.x, A.ty - a.y)); follow(a, dt, true);
      if (t >= C.cast * 0.6 && !A.done) { A.done = 1; const cx = alive(A.m) ? A.m.x : A.tx, cy = alive(A.m) ? A.m.y : A.ty; VORT = { a, x: cx, y: cy, t: 0, tick: 0.2, f: fx('vortex', cx, cy, C.dur, C.R) }; SND.wind(C.dur, 0.09); if (!gpu()) X.ring(cx, cy, 0.4, C.R, 0.6, COL.ice, 0.25); }
      if (t >= C.cast) endAct(a); }
    function vortStep(dt) { const V = VORT, C = CFG.vortex; if (!V) return; V.t += dt; if (V.t >= C.dur || !V.a || !S.list.includes(V.a)) { if (V.f) V.f.life = min(V.f.life, V.f.t + 0.4); VORT = null; return; }
      const P0 = pwr(V.a) * C.dmg; V.tick -= dt; const tk = V.tick <= 0; if (tk) V.tick = C.tick;
      for (const m of liv()) { const d = hypot(m.x - V.x, m.y - V.y); if (d > C.R + m.r + 1.2) continue; if (d < C.R + 1.2) pull(m, V.x, V.y, C.pull * (1 - V.t / C.dur * 0.5), dt); if (tk && d < C.R + m.r) ice(V.a, m, P0, { chill: true }); }
      if (!gpu() && tk) X.sparks(V.x + (rnd() - 0.5) * C.R * 2, V.y + (rnd() - 0.5) * C.R, COL.pale, 4, 2); }
    /* Winter's Lament: the oracle raises both arms (the anticipation), three rings run out from under it, it lowers them */
    function lament(a, A, dt) { const C = CFG.lament, t = A.t; follow(a, dt, true); const tg = H.near(a.x, a.y, C.R)[0]; if (tg) steerYaw(a, dt, aimYaw(tg.x - a.x, tg.y - a.y));
      for (let i = 0; i < C.n; i++) { const t0 = C.raise + i * C.gap; if (t < t0) continue; if (!(A.n & (1 << i))) { A.n |= 1 << i; fx('ring', a.x, a.y, C.R / C.spd + 0.35, C.R, i); SND.ring(); if (i === C.n - 1) shk(3, 0.25); if (!gpu()) X.ring(a.x, a.y, 0.4, C.R, C.R / C.spd + 0.2, i === 2 ? COL.white : COL.ice, 0.25); }
        const R = (t - t0) * C.spd; if (R > C.R + 1) continue; const P0 = pwr(a) * C.dmg, H0 = A.hit[i];
        for (const m of liv()) { if (H0.has(m)) continue; const d = hypot(m.x - a.x, m.y - a.y); if (d < R + m.r && d > R - 1.2 - m.r) { H0.add(m); ice(a, m, P0, i === C.n - 1 ? { freeze: CFG.st.freeze } : { chill: true }); if (i === C.n - 1 && !m.boss) SND.freeze(); } } }
      if (t >= C.raise + (C.n - 1) * C.gap + C.R / C.spd + C.rec) endAct(a); }
    /* Permafrost Prison: a gesture, the telegraph closing in, then the pillars rise and the blow falls */
    function prison(a, A, dt) { const C = CFG.prison, t = A.t; steerYaw(a, dt, aimYaw(A.tx - a.x, A.ty - a.y)); follow(a, dt, true);
      if (t >= C.cast && !A.f && !A.done) { if (alive(A.m)) { A.tx = A.m.x; A.ty = A.m.y; } A.f = fx('tele', A.tx, A.ty, C.tell + 0.7, C.R) || { t: 0, life: 9 }; if (!gpu()) X.ring(A.tx, A.ty, C.R, 0.4, C.tell, COL.ice, 0.2); }
      if (t >= C.cast + C.tell && !A.done) { A.done = 1; const P0 = pwr(a) * C.dmg; let n = 0;
        for (const m of liv()) if (hypot(m.x - A.tx, m.y - A.ty) < C.R + m.r) { ice(a, m, P0, { freeze: CFG.st.freeze, stun: C.bossStun, big: true }); n++; }
        const np = CFG.fx.pillars[lowFx() ? 1 : 0]; pillar(a, A.tx, A.ty, 1.9, C.pillars, 0); for (let i = 1; i < np; i++) { const an = (i / (np - 1)) * TAU + rnd(); pillar(a, A.tx + cos(an) * C.R * 0.75, A.ty + sin(an) * C.R * 0.6, 1.0 + rnd() * 0.35, C.pillars - 0.1 * i, 0.05 * i); }
        fx('shock', A.tx, A.ty, 0.8, C.R * 1.6); SND.crack(); SND.freeze(); shk(5, 0.3); if (n) X.light && X.light(A.tx, A.ty, 3, 0.6); if (!gpu()) { X.ring(A.tx, A.ty, 0.3, C.R * 1.4, 0.5, COL.white, 0.3); X.sparks(A.tx, A.ty, COL.pale, 14, 5); } }
      if (t >= C.cast + C.tell + 0.6) endAct(a); }

    /* ---- the pose: everything the model reads, eased (all in real time, blended by dt) ---- */
    function pose(a, dt) { const L = a.lvS, P = L.P, A = L.act, U = L.ult, k = kOf(a);
      const sp = hypot(L.vx, L.vy); L.swim += (cl(sp / 4) - L.swim) * ex(3, dt);
      let jaw = 0.05, arms0 = 0, arms1 = 0, reach = 0, ogl = 0.6, react = 0.85, pitch = 0, glow = 0, hlook = 0, hp = 0, frost = 0.22, spin = 0;
      if (A) { const t = A.t;
        if (A.kind === 'surge') { const C = CFG.surge, an = sstep(0, C.wind, t), rel = A.on || 0, rec = sstep(C.wind + C.dur, C.wind + C.dur + C.rec, t); jaw = lerp(0.05, 0.95, an * (1 - rec)); react = 0.85 + 0.9 * an * (1 - rec); pitch = 0.08 * an * (1 - rel) - 0.07 * rel;
          hp = 0.12 * (an - rec); reach = 0.4 * an * (1 - rec); arms0 = 0.25 * an * (1 - rec); glow = 0.3 * rel; frost = 0.22 + 0.4 * rel; headW(a, HW); hlook = max(-0.4, min(0.4, angD(aimYaw(A.ex - a.x, A.ey - a.y), L.yaw))); }
        else if (A.kind === 'vortex') { const C = CFG.vortex, u = bump(t, 0, 0.3, C.cast - 0.25, C.cast); arms0 = 0.55 * u; arms1 = 0.15 * u; reach = 0.6 * u; ogl = 0.6 + 0.6 * u; spin = 1.5 * u; frost = 0.3 + 0.3 * u; }
        else if (A.kind === 'lament') { const C = CFG.lament, end = C.raise + (C.n - 1) * C.gap + C.R / C.spd, u = sstep(0, C.raise, t) * (1 - sstep(end, end + C.rec, t)); arms0 = arms1 = u; ogl = 0.6 + 0.9 * u; spin = 3 * u; glow = 0.25 * u; react = 0.85 + 0.4 * u; pitch = -0.05 * u; frost = 0.25 + 0.4 * u; }
        else if (A.kind === 'prison') { const C = CFG.prison, u = bump(t, 0, C.cast, C.cast + C.tell, C.cast + C.tell + 0.4); reach = u; arms0 = 0.7 * u; arms1 = 0.3 * u; ogl = 0.6 + 0.7 * u; hp = 0.15 * u; pitch = 0.05 * u; frost = 0.3 + 0.35 * u; } }
      if (U) { const t = U.t, Cu = CFG.ult; const a1 = sstep(0, 1, t), a4 = sstep(3.6, 4.6, t) * (1 - sstep(Cu.hit + 0.2, Cu.len, t)), hitk = bump(t, Cu.hit - 0.05, Cu.hit, Cu.hit + 0.3, Cu.hit + 1.0);
        react = 0.9 + 1.2 * a1 + 1.4 * hitk; frost = 0.4 + 0.6 * sstep(0, 2.4, t); glow = 0.25 * a1 + 0.6 * a4 + 0.8 * hitk; arms0 = arms1 = max(0.45 * a1, a4); ogl = 0.8 + 1.4 * a4 + hitk; spin = 1 + 5 * a4; reach = 0.3 * a4; pitch = -0.12 * a4 + 0.05 * hitk; jaw = 0.05 + 0.75 * a4 * (1 - hitk); hp = -0.2 * a4; }
      const e = ex(6, dt), e2 = ex(3.5, dt); L.jaw += (jaw - L.jaw) * e; L.arms[0] += (arms0 - L.arms[0]) * e2; L.arms[1] += (arms1 - L.arms[1]) * e2; L.reach += (reach - L.reach) * e2; L.ogl += (ogl - L.ogl) * e2; L.react += (react - L.react) * e; L.pitch += (pitch - L.pitch) * e2;
      L.glow += (glow - L.glow) * e; L.frost += (frost - L.frost) * ex(1.5, dt); L.hy += (hlook - L.hy) * e2; L.hp += (hp - L.hp) * e2; L.spin += spin * dt;
      L.wave += dt * (1.3 + 2.6 * L.swim + (U ? 0.5 : 0));
      P.k = k; P.t = L.clock; P.yaw = L.yaw; P.pitch = L.pitch - 0.04 * L.swim; P.roll = max(-0.22, min(0.22, -L.turn * 0.12)); P.bob = CFG.hover + L.bob + (U ? 0.45 * sstep(0, 1, U.t) * (1 - sstep(5.2, 6, U.t)) : 0);
      P.wave = L.wave; P.amp = 0.02 + 0.06 * L.swim + (U ? 0.03 : 0); P.swim = L.swim; P.head = [L.hy, L.hp]; P.jaw = L.jaw; P.breath = sin(L.clock * 1.2); P.reactor = L.react;
      P.fin = [0.35 * L.swim * sin(L.clock * 3.2) + (A && A.kind === 'vortex' ? -0.5 * L.arms[0] : 0), 0.35 * L.swim * sin(L.clock * 3.2 + 0.3) + (A && A.kind === 'vortex' ? -0.5 * L.arms[0] : 0)];
      P.fluke = 0; P.live = A || U ? 0.6 : 1; P.frost = L.frost; P.spill = L.spill; P.glow = L.glow;
      const O = P.ora || (P.ora = {}); O.arms = O.arms || [0, 0]; O.arms[0] = L.arms[0]; O.arms[1] = L.arms[1]; O.reach = L.reach; O.look = L.hy * 1.5; O.glow = L.ogl; O.haloSpin = L.spin;
      P.props = L.props; }

    /* ---- the cycle (20g: tick in 'fight', fin at the end) ---- */
    function tick(a, dt) { const L = stOf(a); a.feet = true;
      if (!L.ready) { a.life += dt; return; }   // (the entrance is not counted: update runs it)
      for (const k in L.cd) L.cd[k] -= dt;
      if (!L.ult && a.life <= CFG.ult.len) { begin(a); a.life = 0; return; }   // (Exodus starts here, so all of it plays within the summon's time)
      if (me.dead) { interrupt(a); follow(a, dt); steerYaw(a, dt, L.face > 0 ? 0.35 : PI - 0.35); return; }
      if (L.act) { act(a, dt); return; }
      L.gap -= dt; const ch = L.gap <= 0 ? choose(a) : null; if (ch) { start(a, ch); act(a, dt); return; }
      follow(a, dt); const sp = hypot(L.vx, L.vy); if (sp > 0.6) L.face = L.vx >= 0 ? 1 : -1; else { const foe = H.near(a.x, a.y, 8)[0]; if (foe) L.face = foe.x >= a.x ? 1 : -1; else L.face = L.side || 1; }
      steerYaw(a, dt, sp > 0.6 ? aimYaw(L.vx, L.vy) : L.face > 0 ? 0.35 : PI - 0.35); }
    function fin(a) { begin(a); }
    function begin(a) { const L = stOf(a); if (L.ult) return; interrupt(a); a.lvUlt = true; a.hold = true; a.judg = true; a.jA = 1; L.ult = { t: 0, beats: {}, hit: new Set(), tick: 0, cx: me ? me.x : a.x, cy: me ? me.y : a.y }; L.vx = L.vy = 0; }
    /* ---- Exodus (6 s): Frost Awakens, Blizzard Rises, World Freezes, Bound One Rises, the dome ---- */
    function ultStep(a, dt) { const L = a.lvS, U = L.ult, Cu = CFG.ult; U.t += dt; const cx = U.cx, cy = U.cy, t = U.t, B = U.beats, once = (n, at, f) => { if (!B[n] && t >= at) { B[n] = 1; try { f(); } catch (e) { wn('exodus ' + n, e); } } };
      once('awake', 0, () => { SND.hum(); fx('sigil', cx, cy, 2.2, 4.2); X.light && X.light(cx, cy, 5, 0.8); });
      once('blizzard', 1.0, () => { SND.wind(2.6, 0.12); fx('blizzard', cx, cy, Cu.len - 1.0, Cu.R); SND.rise(0.25); });
      once('freeze', 2.4, () => { SND.crack(); SND.rise(0.5); fx('field', cx, cy, Cu.len - 2.4, Cu.R * 0.9); shk(3, 0.4);
        const np = CFG.fx.ultPillars[lowFx() ? 1 : 0], tg = H.near(cx, cy, Cu.R); for (let i = 0; i < np; i++) { const m = tg[i]; let x, y; if (m && i < np - 2) { x = m.x + (rnd() - 0.5) * 1.2; y = m.y + 0.6 + rnd() * 0.4; } else { const an = rnd() * TAU, r = 3 + rnd() * 4; x = cx + cos(an) * r; y = cy + sin(an) * r * 0.7; } pillar(a, x, y, 1.4 + rnd() * 0.8, Cu.len - 2.4 - 0.1 - i * 0.04, i * 0.07); } });
      once('rise', 3.6, () => { SND.rise(0.85); SND.chime(2093); fx('gather', cx, cy, Cu.hit - 3.6 + 0.3, 1); });
      once('dome', Cu.hit, () => { SND.boom(); shk(9, 0.6); fla(0.4, COL.pale); fx('dome', cx, cy, Cu.len - Cu.hit + 0.2, Cu.R); fx('shock', cx, cy, 1.0, Cu.R); if (g) { g.zoomP = 0.97; g.zoomT = 0.5; }
        const P0 = pwr(a) * Cu.dmg; for (const m of liv()) if (!U.hit.has(m) && hypot(m.x - cx, m.y - cy) < Cu.R + m.r) { U.hit.add(m); ice(a, m, P0, { freeze: CFG.st.freeze, stun: 0.8, big: true, noCrit: true }); }
        for (const q of L.props) q.life = min(q.life, q.t + 0.7);
        if (!gpu()) { X.ring(cx, cy, 0.5, Cu.R, 0.8, COL.white, 0.35); X.sparks(cx, cy, COL.pale, 30, 7); } });
      if (t >= 1.0 && t < 3.6) { U.tick -= dt; if (U.tick <= 0) { U.tick = Cu.tick; const P0 = pwr(a) * Cu.tickD; for (const m of liv()) if (hypot(m.x - cx, m.y - cy) < Cu.R + m.r) ice(a, m, P0, { chill: true }); if (!gpu()) X.sparks(cx + (rnd() - 0.5) * 10, cy + (rnd() - 0.5) * 6, COL.pale, 5, 3); } }
      if (t >= Cu.len) { a.judg = false; a.hold = false; L.ult.done = true; } }

    /* ---- the loop (every frame, from 20g's update) ---- */
    function burst(a, k) { fx('frost', a.x, a.y, 0.9, 2.2 * k); if (!gpu()) X.sparks(a.x, a.y - 0.6, COL.pale, 10, 3); }
    function update(dt, dtReal) {
      const Ls = list();
      for (const a of Ls) { const L = stOf(a); a.feet = true; L.clock += dtReal;
        { const aw = a.st === 'awaken', T1 = ANIMA_SIZE[aw ? 3 : max(1, min(3, a.k | 0))] * (aw ? 1.18 : 1), T0 = ANIMA_SIZE[aw ? 3 : max(1, min(3, a.k | 0))]; if (!L.sz) L.sz = T0; L.sz += (T0 - L.sz) * ex(1.6, dtReal); a.lvK = CFG.lvK * T1 / L.sz; }   // (20g's size jumps as it awakens: the model grows into it)
        if (a.st === 'enter') { a.dropZ = 0; a.scale = 1; a.alpha = 1; if (L.en < 0 && a.en >= 0) entranceStart(a); }
        if (L.en >= 0 && !L.ready) { L.en += dtReal; entranceBeats(a); if (L.en >= CFG.enter) { L.ready = true; a.life = CFG.life - 1e-6; } }
        if (a.st === 'awaken' && !L.ult) begin(a);
        if (L.ult && !L.ult.done) { a.hold = true; a.judg = true; ultStep(a, dt); const U = L.ult, e = ex(2.2, dtReal); a.x += (U.cx + 0.5 * (L.face || 1) - a.x) * e; a.y += (U.cy - 1.1 - a.y) * e; }
        if (a.st !== 'fight' && L.act) interrupt(a);
        if (a.st === 'leave') { if (!L.gone) { L.gone = 1; burst(a, 1.3); SND.chime(1318); } L.spill = min(1, L.spill + dtReal / 0.7); L.bob += dtReal * 0.6; }
        else if (L.ready || L.en >= 0) { const e = L.en >= 0 && !L.ready ? L.en : 99; L.spill = 1 - sstep(0.35, 1.7, e); L.bob = lerp(-1.2, 0, eout((e - 0.2) / 1.6)); }
        if ((a.st === 'awaken' || a.st === 'leave') && !(L.ult && !L.ult.done)) follow(a, dtReal, true);
        if (a.st === 'awaken' || a.st === 'leave' || a.st === 'enter') { if (L.ult && !L.ult.done) steerYaw(a, dtReal, L.face > 0 ? 0.3 : PI - 0.3); }
        propsStep(a, dtReal); pose(a, dtReal);
        L.vap -= dtReal; if (L.vap <= 0 && gpu() && !lowFx() && a.st !== 'leave') { L.vap = 0.5 + rnd() * 0.4; const f = fx('vapour', a.x, a.y, 1.8, 1); if (f) f.a = a; }
        released = false; }
      vortStep(dt);
      for (let i = FX.length - 1; i >= 0; i--) { const f = FX[i]; f.t += dtReal; if (f.t >= f.life) { FX[i] = FX[FX.length - 1]; FX.pop(); f.a = null; POOL.push(f); } }
      if (!Ls.length) { if (!released) { released = true; for (const f of FX) { f.a = null; POOL.push(f); } FX.length = 0; cleanup(); } }   // (Leviathan gone: its effects go with it, and every GPU buffer)
      if (me.dead) for (const a of Ls) interrupt(a);
    }
    function cleanup() { VORT = null; const G = GLL(); if (G) try { G.free(); } catch (e) {} }
    function stop() { for (const a of S.list) if (a.id === 'pisces') { interrupt(a); a.hold = false; a.judg = false; a.jA = 1; if (a.lvS) a.lvS.props.length = 0; }
      for (const f of FX) { f.a = null; POOL.push(f); } FX.length = 0; cleanup(); released = true; }
    /* ---- the entrance: a frost sigil, the whale forming out of the frost and rising, a ring of frost ---- */
    function descent(a) { const L = stOf(a); L.en = 0; L.ready = false; L.beats = {}; a.feet = true; a.dropZ = 0; a.scale = 1; a.life = CFG.life; L.spill = 1; L.bob = -1.2; L.side = a.x < me.x ? -1 : 1; L.face = L.side; L.yaw = L.side > 0 ? 0.35 : PI - 0.35; entranceStart(a); SND.hum(); }
    function entranceStart(a) { const L = stOf(a); if (L.seal) return; L.seal = 1; if (L.en < 0) L.en = 0; fx('sigil', a.x, a.y, CFG.enter + 0.4, 3.2); X.light && X.light(a.x, a.y, 4, 0.8); }
    function entranceBeats(a) { const L = a.lvS, e = L.en, B = L.beats, once = (n, at, f) => { if (!B[n] && e >= at) { B[n] = 1; f(); } };
      once('chime', 0.15, () => SND.chime(1568));
      once('form', 0.4, () => { burst(a, 1.2); SND.charge(1.2); });
      once('song', 1.4, () => SND.song());
      once('ring', 1.9, () => { fx('shock', a.x, a.y, 0.9, 3.8); fx('ring', a.x, a.y, 0.8, 3.6, 0); shk(3, 0.3); SND.ring(); if (!gpu()) X.ring(a.x, a.y, 0.4, 3.6, 0.6, COL.ice, 0.25); }); }
    function entrance(a) { stOf(a); }

    /* ---- drawing (the painter's ice kinds; screen px) ---- */
    const sx = x => X.sx(x), sy = y => X.sy(y);
    function drawGround(c) { if (!FX.length || !gpu()) return; const F = RFX(), Tz = T(); let Q = null;
      try { Q = fgOpen(c);
        for (const f of FX) { const u = f.t / f.life, X0 = sx(f.x), Y0 = sy(f.y), k2 = 1 - sstep(0.7, 1, u);
          if (f.kind === 'trace') F.iceField(Q, X0, Y0, f.R * Tz, eout(u * 4), 0.75 * k2, f.s, FSY);
          else if (f.kind === 'sigil') { F.seal(Q, X0, Y0, f.R * Tz, 'R', eout(u * 2.2), f.t * 0.3, 0.9 * (1 - sstep(0.75, 1, u)), FSY); F.iceField(Q, X0, Y0, f.R * Tz * 0.8, eout(u * 2), 0.5 * k2, f.s, FSY); }
          else if (f.kind === 'tele') { const C = CFG.prison, pg = f.t < C.tell ? f.t / C.tell : 1 + cl((f.t - C.tell) / 0.7); Q.quad(540, X0, Y0, f.R * Tz, 0, 0, f.R * Tz * FSY, '#FFFFFF', 1, pg, f.s, 0); if (pg > 1) F.iceField(Q, X0, Y0, f.R * Tz * 1.1, eout((pg - 1) * 3), 0.8 * (1 - sstep(1.6, 2, pg)), f.s, FSY); }
          else if (f.kind === 'field') F.iceField(Q, X0, Y0, f.R * Tz, eout(f.t / 1.0), 0.85 * (1 - sstep(0.8, 1, u)), f.s, FSY);
          else if (f.kind === 'vortex') { const R = f.R * Tz, k3 = sstep(0, 0.4, f.t) * k2; F.iceField(Q, X0, Y0, R * 1.1, eout(f.t * 2), 0.55 * k3, f.s, FSY); Q.glow(X0, Y0, R * 1.2, '#5FB8FF', 0.12 * k3, FSY); } }
      } catch (e) { wn('ground', e); } finally { if (Q) fgClose(c); } }
    function drawFx(c) { if (!FX.length || !gpu()) return; const F = RFX(), Tz = T(); let Q = null;
      try { Q = fgOpen(c);
        for (const f of FX) { const u = f.t / f.life, X0 = sx(f.x), Y0 = sy(f.y), k2 = 1 - sstep(0.7, 1, u);
          if (f.kind === 'ring') F.frostRing(Q, X0, Y0, f.R * Tz * eout(u * 1.1), 0.9, (f.k === 2 ? 1.2 : 0.95) * (1 - u * 0.6), f.s, FSY);
          else if (f.kind === 'shock') F.shock(Q, X0, Y0, f.R * Tz * eout(u), u, 0.8, f.s, FSY);
          else if (f.kind === 'frost') { F.snow(Q, X0, Y0 - Tz * 0.8, f.R * Tz, u, 0.9 * k2, f.s, 1, 0.3); Q.glow(X0, Y0 - Tz * 0.8, f.R * Tz * 0.8, COL.ice, 0.18 * (1 - u)); }
          else if (f.kind === 'vortex') { const R = f.R * Tz, k3 = sstep(0, 0.4, f.t) * k2; F.snow(Q, X0, Y0 - R * 0.35, R * 1.25, (f.t * 0.45) % 1, 0.95 * k3, f.s, lowFx() ? 0.6 : 1, 0.95); F.frostRing(Q, X0, Y0, R, 0.85 + 0.1 * sin(f.t * 3), 0.6 * k3, f.s + 1, FSY); }
          else if (f.kind === 'blizzard') { const R = f.R * Tz, k3 = sstep(0, 0.6, f.t) * (1 - sstep(f.life - 0.8, f.life, f.t)), n = lowFx() ? 2 : 4; for (let i = 0; i < n; i++) { const an = i / n * TAU + f.t * 0.6; F.snow(Q, X0 + cos(an) * R * 0.45, Y0 - Tz * 1.2 + sin(an) * R * 0.25, R * 0.75, (f.t * 0.35 + i * 0.25) % 1, 0.85 * k3, f.s + i, 1, 0.95); } }
          else if (f.kind === 'gather') { const A = f.a; const r = Tz * (0.6 + 1.4 * eout(u)); F.charge(Q, X0, Y0 - Tz * 3.2, r, 'R', u, 0.9 * (1 - sstep(0.85, 1, u)), f.s); }
          else if (f.kind === 'dome') { const R = f.R * Tz, ag = cl(f.t / f.life), k3 = (1 - sstep(0.5, 1, ag)); F.frostRing(Q, X0, Y0, R, 0.92, 1.1 * k3, f.s, FSY); Q.glow(X0, Y0 - R * 0.3, R * 1.05, '#BFEFFF', 0.16 * k3, 0.8);
            for (let i = 1; i <= 3; i++) { const h = i / 4, rr = R * sqrt(1 - h * h); F.frostRing(Q, X0, Y0 - R * h * 0.85, rr, 0.92, 0.45 * k3 * (1 - h * 0.4), f.s + i, FSY); } } }
      } catch (e) { wn('fx', e); } finally { if (Q) fgClose(c); } }
    /* on the body, right after the model is drawn (its anchors fresh): the breath, the mouth's charge, the cold vapour, the oracle's gathering light */
    function drawBodyFx(c, a) { const L = a.lvS; if (!L || !gpu()) return; const r = a.lvOut; if (!r || !r.mouth) return; const F = RFX(), Tz = T(), A = L.act, al = a.alpha == null ? 1 : a.alpha; let Q = null;
      try { Q = fgOpen(c); const mx = r.mouth[0], my = r.mouth[1];
        if (A && A.kind === 'surge') { const C = CFG.surge, an = sstep(0, C.wind, A.t) * (1 - sstep(C.wind, C.wind + 0.2, A.t));
          if (an > 0.01) { F.charge(Q, mx, my, Tz * 0.7, 'R', an, 0.9 * an * al, 3); Q.glow(mx, my, Tz * 0.8, COL.ice, 0.35 * an * al); }
          if (A.on > 0.01) { const x1 = sx(A.ex), y1 = sy(A.ey), w = Tz * 0.6 * (0.85 + 0.15 * sin(L.clock * 23)); F.iceStream(Q, mx, my, x1, y1, w, min(1.15, A.on * 1.15) * al, 5.3, 0.08 * sin(L.clock * 1.7)); Q.glow(mx, my, Tz * 0.7, '#BFEFFF', 0.4 * A.on * al); F.snow(Q, x1, y1 - Tz * 0.3, Tz * 1.1, (L.clock * 0.9) % 1, 0.8 * A.on * al, 7, 0.8, 0.6); } }
        for (const f of FX) if (f.kind === 'vapour' && f.a === a) { const u = f.t / f.life; Q.smoke(mx + r.mouthDir[0] * 0.3 * u * Tz, my - u * Tz * 0.5, Tz * (0.25 + 0.5 * u), 0.22 * (1 - u) * al, f.s, COL.mist, 0.25); }
        if (L.ult && r.halo) { const t = L.ult.t, k3 = bump(t, 3.4, 4.2, CFG.ult.hit, CFG.ult.hit + 0.5); if (k3 > 0.01) { F.charge(Q, r.halo[0], r.halo[1], Tz * (0.8 + 0.6 * k3), 'R', k3, 0.9 * k3 * al, 11); Q.glow(r.halo[0], r.halo[1], Tz * 1.6, '#DFF6FF', 0.35 * k3 * al); } }
      } catch (e) { wn('body', e); } finally { if (Q) fgClose(c); } }
    /* Exodus's cold over the whole screen: a navy veil while the world freezes, a pale flash at the dome */
    function drawCine(c, W, Hh) { for (const a of list()) { const U = a.lvS && a.lvS.ult; if (!U || U.done) continue; const t = U.t, k = 0.16 * sstep(0, 1.2, t) * (1 - sstep(CFG.ult.hit, CFG.ult.len, t)); if (k > 0.005) { c.save(); c.globalAlpha = k; c.fillStyle = COL.deep; c.fillRect(0, 0, W, Hh); c.restore(); } } }
    return { tick, fin, update, stop, descent, entrance, interrupt, begin, drawGround, drawFx, drawBodyFx, drawCine, CFG, camFocus: () => null,
      get fx() { return FX; }, get vortex() { return VORT; }, seed: v => { RS = (abs(v | 0) % 2147483646) + 1; } };
  }
  return { create, CFG, COL };
})();
if (typeof self !== 'undefined') self.LEVI_MOVES = LEVI_MOVES;
