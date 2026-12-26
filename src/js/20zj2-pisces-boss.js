/* ---------- (PB) Gate 08's boss: Leviathan, The Glacial Sovereign, on the Hollow Moon ----------
   The Pisces gate (20zj) seals its boss arena and calls PISCES_BOSS.begin(X, H, self, A) (A = { cx, cy, r, inside? } the round arena it
   built). An ordinary gate boss with the AQUARIUS_BOSS contract: begin, update, drawGround / drawOver (empty: its layers are H.obj
   objects), cam, goal, hideHud, onBossDeath, active, stop, warm, attach, floor, TUNE; one health bar, four phases, a defeat cinematic,
   X.winStage at its end. Music: the gate's phase 'boss' plays The Summoning as for every gate boss.

   The whale IS the Pisces Anima's own rig and powers, turned on the pet (as 20u7b turns Jörmungandr's): LEVI_MOVES.create (20g9) runs one
   private instance whose "summoner" is a slow anchor wandering over the arena (never the pet, so the whale never backs off it), whose
   only "monster" is the pet (an X view whose mons list is just the pet), its blows landing through hurtPet. So the model (LEVI_GL 02fa),
   its flight patterns, idles and springs, the Glacial Oracle, the GPU ice (LEVI_ICE 20g9b) and every hit volume of the four powers are
   the anima's own: what is drawn is what hits. Its mind is this file's: before every power the target is fixed and lit on the floor
   (light only, never a dark cover), then the power's own wind-up plays.
     Glacial Surge      a lit point and the breath's own lane from its head (the tracked line, its width, its reach), then the breath.
     Polar Vortex       a lit disc of the blizzard (its reach + a margin); it wears and drags (the pull on the pet at 55%: walking escapes).
     Winter's Lament    a lit disc round the whale as far as the rings reach (6.5 tiles + their 1.2 band); leave it before the third.
     Permafrost Prison  a lit disc of the prison's blow; the anima's own telegraph closes in on it; pillars and the blow.
     Exodus (phase IV)  made fair: its centre is lit 7.2 tiles off the arena's middle toward the pet, so the far side of the arena lies
                        outside its 9.5-tile reach (a crescent 8 tiles deep); its whole edge is lit gold, 5.8 s before the dome falls.
   New moves (this file's, drawn on the GPU: FGFX kinds PB-FX 1290..1309 in 20k6h, the anima's LEVI_ICE crystals, shards and particles):
     Frost Breath Sweep the whale's head settles over a point and the breath (the anima's own picture, from the real mouth) sweeps the whole
                        floor round it but one wedge: the swept sector lit, the safe wedge lit gold, 1.9 s ahead; the body swings round its head.
     Breach             it dives into the floor (dissolving into frost, untouchable), surfaces under a lit landing zone at the arena's edge
                        near the pet, and an ice shockwave rolls out from it over the whole arena with three gaps, their lanes lit gold.
     Hail of Ice Spears waves of lit marks (the first on the pet), each lit 1.15 s before a spear of ice falls on it and stands there.
     Glacial Wall       a ring of ice rises round the arena's middle (its band lit 1.4 s first) and closes in, one opening drifting round
                        it: walk out through the opening; whoever is still inside when it meets is struck by the last of it (lit).
     The Oracle's Song  the Oracle sings rings of frost runes round the whale, each with gaps, turning and breathing: touching one slows and
                        wears; they show faint for 1.3 s before they bite.
   Glacial orbs: between moves, waves of icy energy orbs in four patterns (a rotating spiral, staggered fans, expanding rings with a gap,
   crossing walls from the rim with an opening), drawn fresh each cast, never the same pattern twice running (a shuffled bag); their
   lanes are lit on the floor before they fly, and each cast is checked for a straight route to a place no orb and no hazard on the floor
   reaches (redrawn up to five times, else the orbs in the way left out), as Rift 13's waves (20zzm4). Paused while a phase begins,
   every orb in flight bursting harmlessly when a phase ends, the pet falls, or the fight ends.
   Phases (of its health): I 100%: Surge, Prison, Hail; II 75%: + Vortex, Sweep, Breach; III 50%: + Lament, Wall, Song; IV 25%: Exodus at
   once (then every 40 s), every move, shorter waits, the Vortex chained into a Surge.

   Numbers (Rift 08, level 80; from the Aquarius gate at level 60: 3,840,000 in 40 bars, unit 268 before the user's v535 doubling): a pet's
   attack grows 8 + 1.6 L (104 -> 136, x1.31) and its health 80 + 12 L (850 -> 1040, x1.22) (02d). Health 3.84 M x 1.31 = 5,020,000 in 44
   bars; the unit blow 268 x 1.22 = 328, doubled as every gate boss's at the user's word (v535): 656. A power's own coefficient (the
   anima's CFG numbers) x 0.45 is the blow in units, capped at 1.5 units (a blow) and 0.2 (a tick, at most every 0.45 s); other blows at
   most every 0.6 s. The new moves' blows in TUNE.k (units). Phase III x1.05, IV x1.15. */
const PISCES_BOSS = (() => {
  const W0 = typeof window !== 'undefined' ? window : (typeof self !== 'undefined' ? self : {});
  const { sin, cos, hypot, max, min, atan2, abs, sqrt, exp, PI } = Math, TAU = PI * 2;
  const cl = u => (u < 0 ? 0 : u > 1 ? 1 : u), lerp = (a, b, u) => a + (b - a) * u, sstep = (a, b, x) => { const u = cl((x - a) / (b - a)); return u * u * (3 - 2 * u); };
  const eout = u => 1 - Math.pow(1 - cl(u), 3), angW = a => { a = (a + PI) % TAU; if (a < 0) a += TAU; return a - PI; }, bump = (t, a, b, c, d) => sstep(a, b, t) * (1 - sstep(c, d, t));
  const rnd = (a, b) => a + Math.random() * (b - a);
  const SE = sin(0.62), CE = 0.835;
  const TUNE = {
    hp: 5020000, bars: 44, dmg: 656, bodyR: 1.6,
    intro: 6.6, trans: 2.6, phaseAt: [1, 1, 0.75, 0.5, 0.25],
    tel: [0, 1.2, 1.05, 0.95, 0.85], gap: [0, [2.3, 2.9], [1.9, 2.5], [1.6, 2.1], [1.2, 1.6]], dmgK: [0, 1, 1, 1.05, 1.15],
    kinds: [null, ['surge', 'prison', 'hail'], ['surge', 'prison', 'hail', 'vortex', 'sweep', 'breach'], ['surge', 'prison', 'hail', 'vortex', 'sweep', 'breach', 'lament', 'wall', 'song'],
      ['surge', 'prison', 'hail', 'vortex', 'sweep', 'breach', 'lament', 'wall', 'song']],
    coef: 0.45, cap: 1.5, tickCap: 0.2, tickGap: 0.45, hitGap: 0.6, pullK: 0.55, wander: 2.0, P: 0.2,
    k: { orb: 0.3, sweep: 0.8, breach: 1.3, quake: 0.6, hail: 0.55, wall: 0.45, crush: 1.2, song: 0.12 },   // (units of the new moves' blows)
    orbs: { every: [0, 10, 9, 8, 7], hold: 2.4, r: 0.3, v: [0, [3.0, 3.5], [3.2, 3.8], [3.5, 4.1], [3.7, 4.4]], tell: [0, 1.0, 0.95, 0.9, 0.85], life: 7, z: 0.85 },
    sweep: { tell: 1.9, dur: 2.6, rec: 0.7, hw: 0.5, pad: 0.22, w: 0.62, r0: 4.2 },
    breach: { dive: 1.2, under: 1.5, R: 2.6, spd: 7, thick: 0.45, gaps: 6, ghw: 0.3, reach: 17, rec: 1.2 },   // (six gaps round the landing point: two or three of them open onto the arena)
    hail: { waves: [0, 3, 3, 4, 4], per: [0, 7, 8, 9, 10], tell: 1.15, gap: 0.75, R: 0.95, stand: 1.6, minD: 1.9 },
    wall: { rise: 1.4, R0: 8.6, R1: 2.2, close: 6.0, hw: 0.55, om: 0.3, band: 0.5, n: 40, crushR: 2.6, crushTell: 1.2 },
    song: { tell: 1.3, dur: 5.0, fade: 0.6, R: [2.6, 4.8, 7.0], om: [0.55, -0.45, 0.38], ng: [2, 3, 2], hw: 0.42, th: 0.35, breathe: 0.55, slow: 0.5 },
    exodus: { off: 7.2, every: 40, tell: 1.0 },
  };
  const COL = { ice: '#9FE8FF', pale: '#EAF8FF', cyan: '#5FE0FF', white: '#FFFFFF', gold: '#E8C26A', warn: '#FFD36B', deep: '#14284A' };
  const PHN = [null, 'The Ice Wakes', 'The Deep Stirs', 'The Oracle Sings', 'Exodus'], ROMAN = [null, 'I', 'II', 'III', 'IV'];
  const BARCOL = ['#9FE8FF', '#3F86E8', '#5FE0FF', '#8FA8FF', '#EAF8FF', '#E8C26A'];
  const NAMES = { surge: 'Glacial Surge', vortex: 'Polar Vortex', lament: "Winter's Lament", prison: 'Permafrost Prison', exodus: 'Exodus', sweep: 'Frost Breath Sweep', breach: 'Breach', hail: 'Hail of Ice Spears', wall: 'Glacial Wall', song: "The Oracle's Song", orbs: 'Glacial Orbs' };
  const ANIMA_K = { surge: 1, vortex: 1, lament: 1, prison: 1 };
  const rmo = () => typeof reduceMotion !== 'undefined' && !!reduceMotion;
  const lowF = () => !!(typeof st !== 'undefined' && st && st.lowFx);
  const GLL = () => (typeof LEVI_GL !== 'undefined' ? LEVI_GL : null), ICE = () => (typeof LEVI_ICE !== 'undefined' ? LEVI_ICE : null);
  const NMv = () => (typeof self !== 'undefined' && self.NIDHOGG_MOVES) || null;
  const CFG = () => LEVI_MOVES.CFG;
  /* v650 HD: the new ice (35c, LEVI_FX) and the warnings' one soft red (LEVI_WARN, plain 2D, for every phone; `__HD = 0`: the old lit marks) */
  const HFX = () => (S && S.JR && S.JR.env && typeof LEVI_FX !== 'undefined' && LEVI_FX && LEVI_FX.can() ? LEVI_FX : null), LW = () => (typeof LEVI_WARN !== 'undefined' && LEVI_WARN && W0.__HD !== 0 ? LEVI_WARN : null), fgOK = () => !!HFX() || !!fgU();
  let S = null; const VIEW = { X: null };
  const PL = [];   // the whale's whole world of "monsters": the pet, or nothing
  const AIM = { x: 0, y: 0, r: 0.45, boss: true, still: true, dead: false, hp: 1, maxhp: 1 };   // the fixed, lit target a power is cast at
  const AIML = [AIM], NONE = [];

  /* ================= begin: the arena has sealed ================= */
  function attach(X) { VIEW.X = X || null; }
  function begin(X, H, self, A) {
    if (S) stop();
    A = A || {}; VIEW.X = X; const g = X.g, me = X.me;
    if (W0.__PB_SKIP === 1) { X.banner('THE GLACIAL SOVEREIGN', 'Skipped (test)', COL.ice, 1.5, true); X.after(1.0, () => { try { X.winStage(); } catch (e) {} }); return null; }
    if (typeof LEVI_MOVES === 'undefined') return null;
    const cx = A.cx != null ? A.cx : A.x != null ? A.x : me.x, cy = A.cy != null ? A.cy : A.y != null ? A.y : me.y - 8, R = A.r || 10.5;
    const hp = TUNE.hp, sx0 = cx, sy0 = cy - 1.2;
    const m = { type: 'boss', boss: 'leviathan', fiend: 'leviathan', pbBoss: true, bk: { id: 'leviathan', name: 'Leviathan', title: 'The Glacial Sovereign', ai: 'leviathan', spd: 1 }, mini: false, lesser: false, bname: 'Leviathan',
      x: sx0, y: sy0, r: TUNE.bodyR, hp, maxhp: hp, spd: 1, dmg: TUNE.dmg, xp: 520, color: '#14284A', glow: COL.ice, aggro: true, act: 'enter', actT: 0, phase: 1, cd: 9, z: 0, t: 0, flash: 0, burn: 0, burnD: 0, venom: 0, venomT: 0,
      chill: 0, freeze: 0, stun: 0, kbx: 0, kby: 0, atkCd: 0, mv: 2, hitSq: 0, ph: 0, wob: 0, face: 1, step: 0, flank: 0, still: true, landed: true, noTouch: true };
    // the anima object the 20g9 rig drives (form 3) and its summoner: the wandering anchor
    const a = { id: 'pisces', k: 3, x: sx0, y: sy0, at: 0, t: 0, st: 'enter', en: -1, life: 30, scale: 1, alpha: 1, side: -1, face: 1, hold: false, judg: false, jA: 1, feet: true, dropZ: 0, mv: 0, A: { glow: COL.ice, color: '#9FE8FF' } };
    const anc = { x: cx, y: cy + 0.5, r: 0.4, dead: false, hp: 1, maxhp: 1, vx: 0, vy: 0 };
    const XV = Object.create(X);
    Object.defineProperty(XV, 'mons', { get: () => PL, configurable: true });
    XV.lvMid = { x: cx, y: cy }; XV.lvPet = me;   /* vNEXT: (Exodus at the gate, 20g9 exoOn) */
    XV.W = null; XV.lvFy = 1; /* v650 HD: (his circles on the floor are drawn as they strike) */
    XV.moveEnt = (e, dx, dy, mode) => (e === me ? X.moveEnt(e, dx * TUNE.pullK, dy * TUNE.pullK, mode) : X.moveEnt(e, dx, dy, mode));
    S = { X, H, self, g, me, m, a, anc, A, cx, cy, R, XV, JR: null, mode: 'intro', t: 0, introT: 0, phase: 1, idleT: 2.0, tel: null, mv: null, lastAct: null, last: null, last2: null,
      hitT: 0, dotT: 0, chain: null, LIST: null, trans: null, dead: null, objs: [], lastG: null, lastM: hp, cine: false, err: 0, ov: null, held: false, exoT: 0, exoN: 0,
      orbBag: [], orbLast: null, orbSince: 0, orbHold: 0, orbLog: [], wave: null, spikes: [], fx: [], hits: [], songK: 0,
      stat: { t0: g.t, dmgIn: 0, hits: 0, by: {}, casts: {}, phaseAt: {}, big: 0, waves: 0 } };
    const LIST = S.LIST = [a];
    try {
      S.JR = LEVI_MOVES.create({ X: XV, me: anc, g, S: { list: LIST }, T: () => X.Tz(), ST: () => (X.ST ? X.ST() : null), P: () => TUNE.P,
        near: (x, y, r) => nearFn(x, y, r), living: () => PL, hit: (mm, d, o) => hitFn(mm, d, o), emote: () => {} });
      S.JR.seed(8081);
    } catch (e) { S.JR = null; try { console.warn('Leviathan boss: ' + (e && e.message)); } catch (e2) {} }
    X.mons.push(m); g.boss = m; g.bossShow = null; g.shownBoss = true; g.bossIntro = TUNE.intro;
    m.ownBar = (c, W) => safe(c, cc => drawHud(cc, W)); m.goalFn = () => goalText(); m.guardFn = mm => guard(mm);
    if (H && H.obj) {
      S.objs.push(H.obj({ x: m.x, y: m.y, dy: -1e5, kind: 'pbGround', r: 0, label: '', draw: c => safe(c, drawGroundLayer) }));
      S.objs.push(H.obj({ x: m.x, y: m.y, dy: 0.25, kind: 'pbBody', r: 0, label: '', draw: c => safe(c, drawBodyLayer) }));
      S.objs.push(H.obj({ x: m.x, y: m.y, dy: 1e5, kind: 'pbSky', r: 0, label: '', draw: c => safe(c, drawSkyLayer) }));
    }
    warm(); note(49, 3.0, 'sine', 0.22); note(73.4, 3.0, 'sine', 0.12, null, 0.4);
    return m;
  }
  const sfx = k => { const s = S && S.X.sfx; if (s && s[k]) try { s[k](); } catch (e) { /* no sound */ } };
  const note = (f, d, ty, v, f1, dl) => { try { const s = S && S.X.sfx; if (s && s.note) s.note(f, d, ty, v, f1, dl); } catch (e) { /* no sound */ } };
  const hiss = (d, v, f, dl) => { try { const s = S && S.X.sfx; if (s && s.hiss) s.hiss(d, v, f, dl); } catch (e) {} };
  const chime = (f, v) => { try { const s = S && S.X.sfx; if (s && s.chime) s.chime(f, v); } catch (e) {} };
  const U = () => S.m.dmg * TUNE.dmgK[S.phase];
  const LS = () => S.a.lvS;
  const pr = () => (S.me.r || 0.35);
  const shk = (m, t) => { if (!rmo()) S.X.shake(m, t); };

  /* the whale's senses: while a power is being aimed, the lit point; otherwise the pet (alive, on the floor) */
  let aiming = false;
  function nearFn(x, y, r) { if (!S) return NONE; if (aiming) return AIML; const me = S.me; return PL.length && hypot(me.x - x, me.y - y) < r + 0.5 ? PL : NONE; }
  // which anima power struck (its blow's coefficient is its CFG number exactly: P x formK x dmgK = 1)
  function kindOfD(d, o) { const C = CFG(); if (o && o.big && abs(d - C.ult.dmg) < 1e-3) return 'exodus'; if (abs(d - C.ult.tickD) < 1e-3) return 'exodus';
    if (abs(d - C.surge.dmg) < 1e-3) return 'surge'; if (abs(d - C.vortex.dmg) < 1e-3) return 'vortex'; if (abs(d - C.lament.dmg) < 1e-3) return 'lament'; if (abs(d - C.prison.dmg) < 1e-3) return 'prison'; return 'other'; }
  // a blow of an anima power on the pet: its coefficient in units, capped; ticks at most every tickGap
  function hitFn(mm, d, o) {
    if (!S || mm !== S.me || S.mode !== 'fight' && S.mode !== 'trans') return 0; o = o || {}; const g = S.g, me = S.me, kd = kindOfD(d, o), tick = kd === 'surge' || kd === 'vortex' || (kd === 'exodus' && !o.big);
    if (tick) { if (g.t < S.dotT) return 0; S.dotT = g.t + TUNE.tickGap; } else { if (g.t < S.hitT && !o.big) return 0; S.hitT = g.t + TUNE.hitGap; }
    const k = tick ? min(TUNE.tickCap, d * TUNE.coef) : max(0.15, min(TUNE.cap, d * TUNE.coef));
    return hurt(kd, k, { dot: tick, el: 'frost' });
  }
  // every blow on the pet goes through here: the game's own harm, and a record (where it landed, and whether that place was lit)
  function hurt(kind, k, o) { const me = S.me, before = me.hp, x = me.x, y = me.y, lit = litAt(kind, x, y); let ok = false;
    try { ok = S.X.hurtPet(U() * k, S.m, { el: (o && o.el) || 'frost', dot: !!(o && o.dot), kb: (o && o.kb) || 0 }); } catch (e) { ok = false; }
    if (S.hits.length < 400) S.hits.push({ kind, k: +k.toFixed(3), x: +x.toFixed(2), y: +y.toFixed(2), lit, ok, t: +S.t.toFixed(2), ph: S.phase });
    if (!ok) return 0; const dd = max(0, before - me.hp); S.stat.dmgIn += dd; S.stat.by[kind] = (S.stat.by[kind] || 0) + Math.round(dd); if (!(o && o.dot)) S.stat.hits++; if (k >= 1.2) S.stat.big++; return dd; }

  /* ================= the step ================= */
  function update(dt) {
    if (!S) return; const g = S.g; if (S.lastG === g.t) return; S.lastG = g.t;
    dt = min(0.25, max(0, dt || 0)); const m = S.m, a = S.a, me = S.me;
    const held = g.stopT > 0 || (g.cineT > 0 && !S.cine) || g.hitStop > 0, da = held ? 0 : dt; S.held = held;
    S.t += da; a.at += da; a.t += da;
    if ((S.mode === 'fight' || S.mode === 'trans') && !(m.hp > 0)) m.dead = true;
    if (S.mode !== 'over' && m.dead && S.mode !== 'dead') { if (S.mode === 'intro') { m.dead = false; m.hp = max(1, S.lastM || 1); } else startDefeat(); }
    PL.length = 0; if (!me.dead && S.mode !== 'dead' && S.mode !== 'intro') PL.push(me);
    if (me.dead && S.wave) clearOrbs(true);
    wander(da); S.ov = null;
    if (S.mode === 'intro') introTick(da);
    else if (S.mode === 'fight') fightTick(da);
    else if (S.mode === 'trans') transTick(da);
    else if (S.mode === 'dead') deadTick(dt);
    if (!S || S.mode === 'over') return;
    if (S.mode === 'intro' && m.hp < S.lastM) m.hp = S.lastM;
    S.lastM = m.hp;
    orbTick(da); spikesStep(da); fxStep(da); songSlow(da);
    const JR = S.JR;
    if (JR) {
      try { a.life = 30; const L = a.lvS, ult = L && L.ult && !L.ult.done;
        if (L && L.ult && L.ult.done) { L.ult = null; a.lvUlt = false; a.hold = false; a.judg = false; S.anc.hold = false; }
        const own = S.mv && S.mv.own;   // (a move of this file's places the whale itself)
        if (S.mode !== 'dead' && a.st === 'fight' && !ult && !own) { if (L && !L.act) L.gap = 99; JR.tick(a, da); }
        JR.update(da, held ? 0 : dt);
        if (S.ov) applyOv(S.ov); else if (a.alpha < 1 && S.mode !== 'dead') a.alpha = min(1, a.alpha + dt * 4); } catch (e) { if (S.err++ < 3) try { console.warn('Leviathan boss: ' + (e && e.message)); } catch (e2) {} }
    }
    m.x = a.x; m.y = a.y; m.face = a.face;
    for (const o of S.objs) { o.x = m.x; o.y = m.y; }
    if (S.cine) g.cineT = max(g.cineT || 0, 0.05);
  }
  // (a move's own pose laid over the rig's, after its update: dissolving into frost, its height, its pitch, its jaw)
  function applyOv(o) { const L = S.a.lvS, P = L && L.P; if (!P) return; if (o.spill != null) { L.spill = o.spill; P.spill = o.spill; } if (o.bob != null) P.bob = o.bob; if (o.pitch != null) P.pitch = o.pitch; if (o.jaw != null) P.jaw = o.jaw; if (o.react != null) P.reactor = o.react; if (o.turbo != null) P.turbo = o.turbo; if (o.alpha != null) S.a.alpha = o.alpha; }
  // the anchor (the anima's "summoner"): a slow loop over the arena's middle, so the whale roams and never backs off the pet
  function wander(da) { const c = S.anc; if (c.hold) return; const th = S.t * 0.15; c.x = S.cx + cos(th) * TUNE.wander; c.y = S.cy + 0.6 + sin(th * 1.3) * TUNE.wander * 0.55; }
  function guard(mm) { if (!S || mm !== S.m) return 1; if (S.mode === 'intro' || S.mode === 'dead') return 0; if (S.mv && S.mv.kind === 'breach' && S.mv.under) return 0; return 1; }
  const inArena = (x, y, pad) => hypot(x - S.cx, y - S.cy) < S.R - (pad == null ? 0.6 : pad) && (!S.A.inside || S.A.inside(x, y));
  const clampIn = (x, y, pad) => { const dx = x - S.cx, dy = y - S.cy, d = hypot(dx, dy), lim = S.R - (pad == null ? 0.8 : pad); if (d <= lim) return { x, y }; return { x: S.cx + dx / d * lim, y: S.cy + dy / d * lim }; };

  function introTick(da) {
    const t0 = S.introT; S.introT += da; const t = S.introT, X = S.X, cross = x => t0 < x && t >= x, a = S.a;
    if (cross(0.2)) X.banner('THE GLACIAL SOVEREIGN', 'The Hollow Moon', COL.ice, 2.4, true, true);
    if (cross(1.0)) { try { S.JR && S.JR.descent(a); } catch (e) {} shk(6, 0.5); sfx('whoosh'); nova(a.x, a.y, 3.4, 1.2); }
    if (cross(3.8)) { X.banner('LEVIATHAN', 'The Glacial Sovereign', COL.white, 2.6, true, true); note(220, 1.3, 'sine', 0.09, 147); note(49, 1.6, 'sine', 0.3, 41); if (!rmo()) X.flash(0.15, '#EAF8FF'); lfx('shock', a.x, a.y, 1.0, 5.5); lfx('ring', a.x, a.y, 1.0, 5, 0); }
    const L = a.lvS; if (a.st === 'enter' && L && L.ready) a.st = 'fight';
    if (t >= TUNE.intro) { if (L && !L.ready) { L.ready = true; } a.st = 'fight'; S.g.bossIntro = 0; S.m.act = 'fight'; S.mode = 'fight'; S.idleT = 1.4; S.orbSince = 0; S.stat.phaseAt[1] = S.t; say('PHASE I', 'Leviathan · ' + PHN[1], COL.ice, 2.0); }
  }
  const say = (a, b, col, d) => { try { S.X.banner(a, b, col, d, true); } catch (e) {} };
  const realK = () => (S ? S.m.hp / S.m.maxhp : 1);
  // the anima's own pooled pictures (its frost, rings, mist, columns) pushed straight into its list
  function lfx(kind, x, y, life, R, k) { const F = S.JR && S.JR.fx; if (!F || F.length > 60) return null; const f = { kind, x, y, t: 0, life, R: R == null ? 1 : R, k: k == null ? 1 : k, s: Math.random() * 40, a: null, z: 0, x1: 0, y1: 0 }; F.push(f); return f; }
  // this file's own effects: novas (PB-FX 1295) and falling spears; and standing crystals (LEVI_ICE spires)
  function nova(x, y, R, life) { if (S.fx.length < 40) S.fx.push({ kind: 'nova', x, y, R, t: 0, life: life || 0.9, s: Math.random() * 40 }); }
  function spike(x, y, h, life, o) { if (S.spikes.length >= (lowF() ? 40 : 90)) return null; o = o || {}; const q = { x, y, h, life, t: -(o.delay || 0), rise: o.rise || 0.16, rr: o.rr || 0.2, lean: o.lean == null ? rnd(0, 0.3) : o.lean, az: o.az == null ? rnd(0, TAU) : o.az, seed: (Math.random() * 900) | 0, glow: o.glow == null ? 0.55 : o.glow, shat: false }; S.spikes.push(q); return q; }
  function spikesStep(da) { for (let i = S.spikes.length - 1; i >= 0; i--) { const q = S.spikes[i]; q.t += da; if (!q.shat && q.t >= q.life) { q.shat = true; shatter(q.x, q.y, q.h * 0.5, 4, q.h * 0.3); } if (q.t >= q.life + 0.14) { S.spikes[i] = S.spikes[S.spikes.length - 1]; S.spikes.pop(); } } }
  function fxStep(da) { for (let i = S.fx.length - 1; i >= 0; i--) { const f = S.fx[i]; f.t += da; if (f.t >= f.life) { S.fx[i] = S.fx[S.fx.length - 1]; S.fx.pop(); } } }
  function shatter(x, y, z, n, sz) { const I = ICE(); if (!I || !fgOK()) return; const lo = lowF(); for (let i = 0; i < (lo ? Math.ceil(n / 2) : n); i++) { const an = Math.random() * TAU, sp = 1.4 + Math.random() * 2.2; I.emit({ x, y, z: z * (0.4 + Math.random() * 0.8), vx: cos(an) * sp, vy: sin(an) * sp * 0.7, vz: 1.5 + Math.random() * 2.5, life: 0.7 + Math.random() * 0.4, size: (sz || 0.3) * (0.5 + Math.random() * 0.6), spin: Math.random() * TAU, spinV: 9, mode: 4, drag: 1.2, grav: 7, seed: (Math.random() * 900) | 0 }); }
    for (let i = 0; i < (lo ? 3 : 7); i++) { const an = Math.random() * TAU, sp = 1 + Math.random() * 3; I.emit({ x, y, z: z * Math.random(), vx: cos(an) * sp, vy: sin(an) * sp * 0.7, vz: 1 + Math.random() * 3, life: 0.5 + Math.random() * 0.5, size: 0.06 + Math.random() * 0.08, spin: Math.random() * TAU, spinV: 12, mode: i % 3 === 0 ? 3 : 1, drag: 1.5, grav: 6, seed: i }); } }
  function snowBurst(x, y, R, n, vz) { const I = ICE(); if (!I || !fgOK()) return; for (let i = 0; i < (lowF() ? Math.ceil(n / 3) : n); i++) { const an = Math.random() * TAU, rr = R * sqrt(Math.random()), sp = 1 + Math.random() * 3; I.emit({ x: x + cos(an) * rr, y: y + sin(an) * rr * 0.75, z: 0.1 + Math.random() * 0.4, vx: cos(an) * sp, vy: sin(an) * sp * 0.7, vz: (vz || 2.5) * (0.5 + Math.random()), life: 0.9 + Math.random() * 0.6, size: 0.08 + Math.random() * 0.1, spin: Math.random() * TAU, spinV: 4, mode: Math.random() < 0.6 ? 0 : 3, drag: 1.1, grav: 3, seed: i }); } }

  /* ================= the fight ================= */
  function fightTick(da) {
    const nx = S.phase + 1; if (nx <= 4 && realK() <= TUNE.phaseAt[nx]) { startTrans(nx); return; }
    if (S.orbHold > 0) S.orbHold -= da;
    const L = LS(), busyA = L && (L.act || (L.ult && !L.ult.done));
    if (!S.wave) S.orbSince += da;   // (the waves' clock runs through the moves: a wave starts at the next quiet moment once it is due)
    if (S.tel) { telTick(da); return; }
    if (S.mv) { mvTick(da); return; }
    if (busyA) { if (L.act) S.lastAct = L.act.kind; else S.lastAct = 'exodus'; return; }
    if (S.lastAct) { S.lastAct = null; S.idleT = lerp(TUNE.gap[S.phase][0], TUNE.gap[S.phase][1], Math.random()); if (S.chain) { S.nextKind = S.chain; S.chain = null; S.idleT = 0.35; } }
    if (S.wave || S.noAI) return;
    if (S.phase >= 4) { S.exoT += da; if (S.exoN === 0 || S.exoT >= TUNE.exodus.every) { S.nextKind = 'exodus'; } }
    if (orbsDue()) { startOrbs(); S.idleT = max(S.idleT, 0.5); return; }
    S.idleT -= da; if (S.idleT > 0) return;
    const kind = S.nextKind || pick(); S.nextKind = null; startKind(kind);
  }
  function pick() {
    const Lk = TUNE.kinds[S.phase], vt = S.JR && S.JR.vortex; let best = null, bs = -1;
    for (const k of Lk) { let s = 0.5 + Math.random() * 0.5; if (k === S.last) s *= 0.25; else if (k === S.last2) s *= 0.65; if (k === 'vortex' && vt) s = 0; if (k === 'surge' && vt) s += 0.25;
      if (ANIMA_K[k] && S.phase >= 3) s *= 0.85; if (s > bs) { bs = s; best = k; } }
    return best || 'surge';
  }
  function startKind(kind) {
    S.last2 = S.last; S.last = kind; S.stat.casts[kind] = (S.stat.casts[kind] || 0) + 1;
    if (ANIMA_K[kind] || kind === 'exodus') return startTel(kind);
    const f = MOVES[kind]; if (!f) return; S.mv = f.start(); S.mv.kind = kind; S.mv.t = 0;
    note(523, 0.25, 'triangle', 0.04); note(784, 0.35, 'sine', 0.03, null, 0.08);
  }
  // the lit point: fixed where the pet stands (the Vortex and the Prison a little ahead of a moving pet), lit for tel s, then cast
  function startTel(kind) {
    const me = S.me; let x = me.x, y = me.y; if (kind === 'vortex' || kind === 'prison') { x += (me.vx || 0) * 0.3; y += (me.vy || 0) * 0.3; }
    if (kind === 'exodus') { const dx = me.x - S.cx, dy = me.y - S.cy, d = hypot(dx, dy), an = d > 0.8 ? atan2(dy, dx) : Math.random() * TAU; x = S.cx + cos(an) * TUNE.exodus.off; y = S.cy + sin(an) * TUNE.exodus.off; S.anc.hold = true; S.anc.x = x; S.anc.y = y; }
    else { const p = clampIn(x, y, 0.6); x = p.x; y = p.y; }
    S.tel = { kind, x, y, t: 0, dur: kind === 'exodus' ? TUNE.exodus.tel : kind === 'lament' ? TUNE.tel[S.phase] + 0.5 : TUNE.tel[S.phase] };
    note(523, 0.25, 'triangle', 0.04); note(784, 0.35, 'sine', 0.03, null, 0.08);
    if (kind === 'exodus') { say('EXODUS', 'Leave the light: the far side is safe', COL.gold, 2.4); note(49, 2.0, 'sine', 0.25, 41); }
  }
  function telTick(da) {
    const T0 = S.tel; T0.t += da; if (T0.t < T0.dur) return; S.tel = null;
    let ok = false;
    if (T0.kind === 'exodus') { try { S.anc.x = T0.x; S.anc.y = T0.y; S.JR.begin(S.a); ok = !!(S.a.lvS && S.a.lvS.ult); } catch (e) { ok = false; } if (ok) { S.exoN++; S.exoT = 0; S.a.lvS.ult.pbX = T0.x; S.a.lvS.ult.pbY = T0.y; } else S.anc.hold = false; }
    else { AIM.x = T0.x; AIM.y = T0.y; aiming = true; try { ok = S.JR ? S.JR._force(S.a, T0.kind, AIM) : false; } catch (e) { ok = false; } aiming = false;
      if (ok) { const A = S.a.lvS.act; if (A) { A.pbX = T0.x; A.pbY = T0.y; } if (S.phase >= 4 && T0.kind === 'vortex') S.chain = 'surge'; } }
    if (ok) S.lastAct = T0.kind; else S.idleT = 0.6;
  }
  function startTrans(ph) {
    S.mode = 'trans'; S.trans = { ph, t: 0 }; S.tel = null; endMove(true); clearOrbs(true); S.orbHold = TUNE.orbs.hold; S.phase = ph; S.stat.phaseAt[ph] = S.t;
    try { if (S.JR) S.JR.interrupt(S.a); } catch (e) {}
    say('PHASE ' + ROMAN[ph], 'Leviathan · ' + PHN[ph], ph >= 4 ? COL.gold : COL.ice, 2.2); note(220, 1.2, 'sine', 0.09, 147); note(330, 0.9, 'sine', 0.035, 220, 0.2); shk(9, 0.5);
    const a = S.a; nova(a.x, a.y, 3.2, 1.0); lfx('shock', a.x, a.y, 1.0, 4.5); lfx('ring', a.x, a.y, 1.0, 4, 2); lfx('frost', a.x, a.y, 2.2, 3.4, 0); snowBurst(a.x, a.y, 2.4, 24, 3);
    if (ph >= 4) { S.exoN = 0; S.exoT = 0; }
  }
  function transTick(da) { const T0 = S.trans; T0.t += da; const L = LS(); if (T0.t >= TUNE.trans && !(L && (L.act || (L.ult && !L.ult.done)))) { S.trans = null; S.mode = 'fight'; S.idleT = 0.8; } }
  function onBossDeath(mm) {
    if (!S || mm !== S.m) return false;
    if (S.mode === 'fight' || S.mode === 'trans') { startDefeat(); return true; }
    if (S.mode === 'dead') return true; mm.dead = false; mm.hp = max(1, S.lastM || 1); return true;
  }

  /* ================= the new moves ================= */
  // the head's floor point (the anima's own: 8.6 model units ahead along its yaw) and the whale's centre placed so the head is at (x, y)
  const unitT = () => ((S.a.lvS && S.a.lvS.sz) || ANIMA_SIZE[3]) / CFG().lvK;
  function headAt(o) { const a = S.a, L = a.lvS, hx = 8.6 * unitT(), yw = L ? L.yaw : 0.35; o.x = a.x + cos(yw) * hx; o.y = a.y + sin(yw) * hx * SE; return o; }
  function placeHead(x, y) { const a = S.a, L = a.lvS, hx = 8.6 * unitT(); a.x = x - cos(L.yaw) * hx; a.y = y - sin(L.yaw) * hx * SE; }
  function aimYaw(dx, dy) { const sx0 = dx, sy0 = dy / SE, f = sx0 >= 0 ? 1 : -1, th = atan2(sy0, abs(sx0) < 1e-4 ? 1e-4 : abs(sx0)), c = max(-0.5, min(0.62, th)); return f > 0 ? c : PI - c; }
  function turnTo(want, rate, da) { const L = LS(); const d = angW(want - L.yaw); L.yaw += max(-rate * da, min(rate * da, d * 4 * da + Math.sign(d) * min(abs(d), rate * da * 0.4))); L.turn = d * 0.5; }
  // fly the whale's centre toward (x, y) (eased; its swim and pose follow its speed)
  function flyTo(x, y, k, da) { const a = S.a, L = LS(), e = 1 - exp(-k * da), ox = a.x, oy = a.y; a.x += (x - a.x) * e; a.y += (y - a.y) * e; if (da > 0) { L.vx = (a.x - ox) / da; L.vy = (a.y - oy) / da; } }
  const HW = { x: 0, y: 0 };
  function endMove(cut) { const M = S.mv; if (!M) return; const L = LS(); if (L && L.act && L.act.pb) L.act = null; if (M.end) try { M.end(cut); } catch (e) {} S.mv = null; S.lastAct = M.kind; S.anc.hold = false; if (L) { L.gap = 99; L.pushX = L.pushY = 0; } }
  function mvTick(da) { const M = S.mv; M.t += da; let done = false; try { done = MOVES[M.kind].tick(M, da); } catch (e) { done = true; if (S.err++ < 3) try { console.warn('Leviathan move ' + M.kind + ': ' + (e && e.message)); } catch (e2) {} } if (done) endMove(false); }
  // a fake act of the anima's (pose and picture only: its own breath, its own raised arms; this file's move moves it on)
  function fakeAct(kind, t, o) { const L = LS(); if (!L) return null; let A = L.act; if (!A || !A.pb || A.kind !== kind) { A = L.act = { kind, pb: 1, t: 0, m: null, tx: 0, ty: 0, tick: 0, hit: [new Set(), new Set(), new Set()], n: 7, ang: 0, ex: 0, ey: 0, tr: 0, done: 1, V: null, f: null, on: 0, sp: 0, snd: 1 }; } A.t = t; if (o) Object.assign(A, o); return A; }

  const MOVES = {
    /* ---- Frost Breath Sweep: the head over O, the breath sweeping round O but for one wedge ---- */
    sweep: {
      start() { const C = TUNE.sweep, me = S.me, dir = Math.random() < 0.5 ? 1 : -1; let ox = S.cx + rnd(-1.2, 1.2), oy = S.cy + rnd(-1.0, 0.6);
        const psi = atan2(me.y - oy, me.x - ox) + rnd(-0.9, 0.9), half = C.hw + C.pad, a0 = psi + dir * half, span = TAU - 2 * half;
        const tel = C.tell + (S.phase >= 4 ? -0.2 : 0);
        return { own: true, ox, oy, psi, dir, a0, span, tel, L: S.R + hypot(ox - S.cx, oy - S.cy) + 0.6, phi: a0, on: 0, hit: false, trT: 0 }; },
      phi(M) { const C = TUNE.sweep; return M.a0 + M.dir * M.span * sstep(0, 1, (M.t - M.tel) / C.dur); },
      tick(M, da) { const C = TUNE.sweep, L = LS(), t = M.t; const ph = t < M.tel ? M.a0 : this.phi(M); M.phi = ph;
        turnTo(aimYaw(cos(ph), sin(ph)), t < M.tel ? 2.2 : 3.2, da);
        if (t < M.tel) { const hx = 8.6 * unitT(), tx = M.ox - cos(L.yaw) * hx, ty = M.oy - sin(L.yaw) * hx * SE; flyTo(tx, ty, 3.2, da); if (t > M.tel - 0.35) placeHead(M.ox, M.oy); }
        else { const ox = S.a.x, oy = S.a.y; placeHead(M.ox, M.oy); if (da > 0) { L.vx = (S.a.x - ox) / da; L.vy = (S.a.y - oy) / da; } }
        const live = t >= M.tel && t < M.tel + C.dur; M.on = live ? min(1, (t - M.tel) / 0.12) * (1 - sstep(M.tel + C.dur - 0.15, M.tel + C.dur, t)) : 0;
        const ex = M.ox + cos(ph) * M.L, ey = M.oy + sin(ph) * M.L;
        const W = CFG().surge.wind, ft = t < M.tel ? W * sstep(M.tel - 1.2, M.tel, t) : live ? W + 0.5 : W + CFG().surge.dur + (t - M.tel - C.dur);
        fakeAct('surge', ft, { on: M.on, ex, ey, tx: ex, ty: ey, ang: ph });
        if (live && !M.snd) { M.snd = 1; hiss(C.dur, 0.18, 2400); note(110, C.dur, 'triangle', 0.05, 98); shk(3, 0.3); }
        if (M.on > 0.2) { // the breath's own line, from the head over O to its end: a blow once
          const me = S.me, vx = ex - M.ox, vy = ey - M.oy, L2 = vx * vx + vy * vy, s = cl(((me.x - M.ox) * vx + (me.y - M.oy) * vy) / L2), qx = M.ox + vx * s - me.x, qy = M.oy + vy * s - me.y;
          if (!M.hit && !me.dead && qx * qx + qy * qy < (C.w + pr()) * (C.w + pr())) { if (hurt('sweep', TUNE.k.sweep, { kb: 1 })) M.hit = true; }
          M.trT -= da; if (M.trT <= 0) { M.trT = lowF() ? 0.14 : 0.07; const u = 0.35 + 0.6 * Math.random(), px = M.ox + vx * u, py = M.oy + vy * u; if (inArena(px, py, 0.2)) { lfx('trace', px, py, 1.6, 0.9 + Math.random() * 0.3); if (Math.random() < 0.45) spike(px, py, rnd(0.3, 0.7), rnd(0.8, 1.3), { rise: 0.1, rr: 0.2, lean: rnd(0.3, 0.7) }); } } }
        return t >= M.tel + C.dur + C.rec; },
      lit(M, x, y) { const C = TUNE.sweep, d = hypot(x - M.ox, y - M.oy); if (d < C.r0 + 0.2) return true; const an = angW(atan2(y - M.oy, x - M.ox) - M.psi); return abs(an) > C.hw - 0.02; },
      draw(M, Q) { const C = TUNE.sweep, u = cl(M.t / M.tel), done = M.t > M.tel + C.dur, fa = done ? 1 - cl((M.t - M.tel - C.dur) / C.rec) : 1, half = C.hw;
        if (fa < 0.01) return;
        // the swept sector (danger, from the head out) and the safe wedge (gold, from C.r0 out)
        const a0 = M.dir > 0 ? M.a0 : M.a0 - M.span, sp = M.span; litSector(Q, M.ox, M.oy, M.L, a0, sp, 0, 0, (0.55 + 0.45 * u) * fa);
        litSector(Q, M.ox, M.oy, M.L, M.psi - half, 2 * half, (C.r0 + (LW() ? 0.2 : 0)) / M.L, 1, (0.6 + 0.4 * u) * fa);
        litSector(Q, M.ox, M.oy, C.r0 + 0.2, M.psi - half, 2 * half, 0, 0, (0.55 + 0.45 * u) * fa);   // (the wedge's inner part, near the head: the breath's width reaches it)
        if (M.t < M.tel + C.dur) { const ph = M.phi, k = M.t < M.tel ? 0.5 + 0.5 * sin(S.t * 10) : 1; arrow(Q, M.ox, M.oy, ph, M.L, M.dir, k * fa); } } },
    /* ---- Breach: it dives, surfaces under a lit zone at the edge, and an ice shockwave rolls out with three gaps ---- */
    breach: {
      start() { const C = TUNE.breach, me = S.me, an = atan2(me.y - S.cy, me.x - S.cx) + rnd(-0.5, 0.5), rr = S.R - C.R + 0.2; const px = S.cx + cos(an) * rr, py = S.cy + sin(an) * rr;
        const back = atan2(S.cy - py, S.cx - px), g0 = back + rnd(-0.25, 0.25);
        return { own: true, px, py, gp: g0, ng: C.gaps, ghw: C.ghw, under: false, impact: false, wave: 0, hitW: false, hitI: false, sx: S.a.x, sy: S.a.y, tU: C.dive + C.under + (S.phase >= 4 ? -0.2 : 0) }; },
      tick(M, da) { const C = TUNE.breach, t = M.t, a = S.a, L = LS(), tU = M.tU;
        if (t < C.dive) { const u = t / C.dive; S.ov = { spill: sstep(0.35, 1, u), bob: 1 - 2.6 * sstep(0.1, 1, u) * u, pitch: 0.35 * sstep(0, 0.5, u), turbo: 1.5 }; flyTo(M.sx, M.sy + 0.3, 2, da);
          if (!M.dv && u > 0.55) { M.dv = 1; lfx('frost', a.x, a.y, 1.8, 2.8, 0); lfx('ring', a.x, a.y, 0.9, 3.2, 1); lfx('mist', a.x, a.y, 1.2, 1.8); snowBurst(a.x, a.y, 2, 20, 2.5); shk(4, 0.3); sfx('whoosh'); note(65, 1.2, 'sine', 0.2, 41); } }
        else if (t < tU) { M.under = true; S.ov = { spill: 1, bob: -1.6, alpha: 0 }; flyTo(M.px, M.py - 0.4, 3, da);
          if (!M.cr) { M.cr = 1; lfx('frost', M.px, M.py, tU - t + 1.2, C.R * 1.2, 1); note(98, tU - t, 'sine', 0.12, 196); hiss(tU - t, 0.06, 1200); } }
        else { if (!M.impact) { M.impact = true; M.under = false; a.x = M.px; a.y = M.py - 0.4; L.vx = L.vy = 0; L.yaw = aimYaw(S.cx - a.x, S.cy - a.y);
            const me = S.me; if (!me.dead && hypot(me.x - M.px, me.y - M.py) < C.R + pr()) { hurt('breach', TUNE.k.breach, { kb: 2 }); M.hitI = true; }
            nova(M.px, M.py, C.R * 1.5, 0.9); lfx('column', M.px, M.py, 1.1, 1.0); lfx('shock', M.px, M.py, 0.8, C.R * 1.8); lfx('frost', M.px, M.py, 2.4, C.R * 1.4, 0); lfx('mist', M.px, M.py, 1.3, 2.0);
            for (let i = 0; i < (lowF() ? 5 : 9); i++) { const an2 = i / 9 * TAU + Math.random() * 0.4, rr = C.R * rnd(0.5, 1.0); spike(M.px + cos(an2) * rr, M.py + sin(an2) * rr * 0.8, rnd(0.7, 1.4), rnd(1.2, 1.8), { lean: 0.35, az: an2 }); }
            snowBurst(M.px, M.py, C.R, 36, 4); shk(10, 0.5); if (!rmo()) S.X.flash(0.12, '#EAF8FF'); note(41, 1.2, 'sine', 0.4, 30); hiss(0.9, 0.3, 1800); chime(1318, 0.4); }
          const te = t - tU, u = cl(te / 0.5); S.ov = { spill: 1 - sstep(0, 0.3, te), bob: lerp(-1.2, 0, eout(u)) + 1.4 * bump(te, 0, 0.25, 0.4, 1.0), pitch: -0.3 * bump(te, 0, 0.1, 0.35, 0.9), turbo: 1.8 * (1 - u) };
          // the shockwave: its front from the zone's rim outward; standing in a gap's lane, it passes
          M.wave = C.R * 0.6 + te * C.spd; const me = S.me;
          if (!M.hitW && !me.dead && M.wave < C.reach) { const d = hypot(me.x - M.px, me.y - M.py); if (abs(d - M.wave) < C.thick + pr() && !inGap(M, me.x, me.y)) { if (hurt('quake', TUNE.k.quake, { kb: 1 })) M.hitW = true; } }
          M.sp = (M.sp || 0) - da; if (M.wave < S.R * 2 && M.sp <= 0) { M.sp = lowF() ? 0.16 : 0.08; const an2 = Math.random() * TAU; const x = M.px + cos(an2) * M.wave, y = M.py + sin(an2) * M.wave; if (inArena(x, y, 0.2) && !inGap(M, x, y)) spike(x, y, rnd(0.25, 0.5), rnd(0.4, 0.7), { rise: 0.06, lean: 0.5, az: an2 }); }
          if (te >= C.reach / C.spd && te >= C.rec + 0.6) return true; }
        return false; },
      end() { S.ov = null; },
      lit(M, x, y) { const C = TUNE.breach, d = hypot(x - M.px, y - M.py); if (d < C.R + 0.3) return true; return !inGap(M, x, y, 0.05); },
      draw(M, Q) { const C = TUNE.breach, tU = M.tU, u = cl((M.t - C.dive * 0.5) / (tU - C.dive * 0.5)), te = M.t - tU, fa = te > 0 ? 1 - cl((te - 0.1) / 0.4) : 1;
        if (fa > 0.01) litDisc(Q, M.px, M.py, C.R + 0.1, u, 0, sstep(0, 0.4, M.t) * fa);
        const lanes = te < C.reach / C.spd ? (te > 0 ? 1 : sstep(C.dive * 0.4, C.dive, M.t)) * (te > 0 ? 1 - sstep(C.reach / C.spd - 0.4, C.reach / C.spd, te) : 1) : 0;
        if (lanes > 0.01) for (let i = 0; i < M.ng; i++) { const ga = M.gp + i * TAU / M.ng, ex = exitD(M.px, M.py, ga); if (ex < C.R + 1) continue; litSector(Q, M.px, M.py, ex, ga - M.ghw, 2 * M.ghw, (C.R + 0.3) / ex, 1, 0.6 * lanes); }   // (each gap's lane lit as far as the arena's rim)
        if (te > 0 && M.wave < C.reach) gRing(Q, M.px, M.py, M.wave, C.thick, M.gp, M.ng, M.ghw, 0, 1 - sstep(C.reach - 3, C.reach, M.wave), '#FFFFFF'); } },
    /* ---- Hail of Ice Spears: waves of lit marks, a spear falling on each ---- */
    hail: {
      start() { const C = TUNE.hail, nW = C.waves[S.phase], per = C.per[S.phase], marks = []; let t0 = 0.4;
        for (let w = 0; w < nW; w++) { const me = S.me, pts = []; const first = clampIn(me.x + (me.vx || 0) * 0.35, me.y + (me.vy || 0) * 0.35, 0.8); pts.push(first);
          for (let tries = 0; pts.length < per && tries < 200; tries++) { const an = Math.random() * TAU, rr = (S.R - 0.9) * sqrt(Math.random()), x = S.cx + cos(an) * rr, y = S.cy + sin(an) * rr; if (pts.some(p => hypot(p.x - x, p.y - y) < C.minD)) continue; pts.push({ x, y }); }
          for (const p of pts) marks.push({ x: p.x, y: p.y, at: t0 + C.tell, t0, done: false, seed: (Math.random() * 900) | 0, w }); t0 += C.gap; }
        const L = LS(); if (L) L.ges = { kind: 'bless', t: 0, dur: 2.4, tx: S.me.x, ty: S.me.y, arm: 0, fx: 0 };
        return { own: false, marks, end: t0 + C.tell + 0.6 }; },
      tick(M, da) { const C = TUNE.hail, t = M.t, me = S.me;
        for (const k of M.marks) { if (k.done || t < k.at) continue; k.done = true; spike(k.x, k.y, rnd(1.1, 1.6), C.stand, { rise: 0.07, rr: 0.18, lean: rnd(0, 0.15) }); nova(k.x, k.y, 1.3, 0.6); lfx('frost', k.x, k.y, 1.4, 1.2, 0); snowBurst(k.x, k.y, 0.5, 8, 3);
          if (!me.dead && hypot(me.x - k.x, me.y - k.y) < C.R + pr()) hurt('hail', TUNE.k.hail, { kb: 1 }); if (Math.random() < 0.5) { hiss(0.18, 0.14, 5200); } }
        if (M.marks.some(k => !k.done && k.at - t < 0.05 && k.at - t > 0.05 - da)) shk(2, 0.12);
        return t >= M.end; },
      lit(M, x, y) { const C = TUNE.hail; return M.marks.some(k => (k.done ? M.t - k.at < 0.2 : M.t >= k.t0) && hypot(x - k.x, y - k.y) < C.R + pr() + 0.1); },
      draw(M, Q) { const C = TUNE.hail; for (const k of M.marks) { if (M.t < k.t0 || M.t > k.at + 0.25) continue; const u = cl((M.t - k.t0) / C.tell), fa = M.t > k.at ? 1 - (M.t - k.at) / 0.25 : sstep(0, 0.2, M.t - k.t0); litDisc(Q, k.x, k.y, C.R, u, 0, fa); } },
      drawSky(M, Q, T) { const C = TUNE.hail, I = ICE(), H = HFX(); for (const k of M.marks) { const f = k.at - M.t; if (f < 0 || f > 0.32) continue; if (H) { H.B.spear(EV, k.x, k.y, f, k.seed); continue; } /* v650 HD */ const z = 9 * (f / 0.32) * (f / 0.32), X0 = sx(k.x), Y0 = sy(k.y) - z * CE * T, Lp = T * 1.5;
          Q.rbeam(X0, Y0 - Lp * 2.5, X0, Y0, T * 0.12, COL.pale, 0.55, 0, 1); if (I) I.shard(Q, X0, Y0, Lp, k.seed, PI / 2, k.seed * 0.7, 0.8, 1, 1); } } },
    /* ---- Glacial Wall: a ring of ice rising round the middle, closing in, one opening drifting round it ---- */
    wall: {
      start() { const C = TUNE.wall, me = S.me; return { own: false, R: C.R0, th0: atan2(me.y - S.cy, me.x - S.cx) + rnd(-1.2, 1.2), om: (Math.random() < 0.5 ? -1 : 1) * C.om, risen: false, crushed: false, side: 0, hitT: 0 }; },
      R(M) { const C = TUNE.wall; return M.t < C.rise ? C.R0 : lerp(C.R0, C.R1, sstep(0, 1, (M.t - C.rise) / C.close)); },
      open(M) { return M.th0 + M.om * M.t; }, ohw(M) { return max(TUNE.wall.hw, 1.2 / max(1, this.R(M))); },
      inOpen(M, x, y, pad) { return abs(angW(atan2(y - S.cy, x - S.cx) - this.open(M))) < this.ohw(M) - (pad || 0); },
      tick(M, da) { const C = TUNE.wall, t = M.t, me = S.me, Rw = this.R(M); M.Rw = Rw; const d = hypot(me.x - S.cx, me.y - S.cy), band = C.band + pr();
        if (t >= C.rise && !M.risen) { M.risen = true; shk(5, 0.35); note(65, 1.4, 'sine', 0.22, 49); hiss(0.6, 0.2, 3000); chime(988, 0.3);
          if (!me.dead && abs(d - Rw) < band && !this.inOpen(M, me.x, me.y)) { hurt('wall', TUNE.k.wall, { kb: 1 }); pushTo(me, d < Rw ? Rw - band - 0.05 : Rw + band + 0.05); }
          for (let i = 0; i < 10; i++) { const an = Math.random() * TAU; snowBurst(S.cx + cos(an) * Rw, S.cy + sin(an) * Rw, 0.4, 4, 2); } }
        if (t < C.rise) { M.side = d < Rw ? -1 : 1; return false; }
        const closing = t < C.rise + C.close;
        if (closing && !me.dead) { const open = this.inOpen(M, me.x, me.y, 0.0);
          if (!open && abs(d - Rw) < band) { const inside = M.side < 0; pushTo(me, inside ? max(0.2, Rw - band - 0.05) : Rw + band + 0.05); if (S.t > M.hitT) { M.hitT = S.t + 0.8; hurt('wall', TUNE.k.wall, {}); } }
          const d2 = hypot(me.x - S.cx, me.y - S.cy); M.side = d2 < Rw ? -1 : 1; }
        if (closing && Math.random() < da * 6) { const an = Math.random() * TAU; if (!this.inOpen(M, S.cx + cos(an) * Rw, S.cy + sin(an) * Rw)) { const I = ICE(); if (I && fgOK()) I.emit({ x: S.cx + cos(an) * Rw, y: S.cy + sin(an) * Rw, z: 0.1, vx: -cos(an) * 1.2, vy: -sin(an) * 0.8, vz: 1.2, life: 0.8, size: 0.08, spin: 0, spinV: 6, mode: 1, drag: 1.5, grav: 4, seed: 1 }); } }
        if (t >= C.rise + C.close && !M.crushed) { M.crushed = true; const dd = hypot(me.x - S.cx, me.y - S.cy); if (!me.dead && dd < C.crushR + pr()) hurt('crush', TUNE.k.crush, { kb: 2 });
          nova(S.cx, S.cy, C.crushR * 1.6, 0.9); lfx('shock', S.cx, S.cy, 0.8, C.crushR * 2); for (let i = 0; i < 12; i++) { const an = i / 12 * TAU; shatter(S.cx + cos(an) * C.R1, S.cy + sin(an) * C.R1, 0.9, 3, 0.4); } shk(9, 0.45); note(41, 1.0, 'sine', 0.35, 30); hiss(0.6, 0.25, 6000); }
        return t >= C.rise + C.close + 0.5; },
      lit(M, x, y) { const C = TUNE.wall, Rw = M.Rw || C.R0, d = hypot(x - S.cx, y - S.cy); if (M.t >= C.rise + C.close - C.crushTell && d < C.crushR + pr() + 0.1) return true; return abs(d - Rw) < C.band + pr() + 0.15; },
      draw(M, Q) { const C = TUNE.wall, Rw = M.Rw || C.R0, u = cl(M.t / C.rise), op = this.open(M), ohw = this.ohw(M), fa = M.crushed ? 1 - cl((M.t - C.rise - C.close) / 0.4) : 1;
        gRing(Q, S.cx, S.cy, Rw, C.band, op, 1, ohw, 1, (M.risen ? 0.9 : 0.4 + 0.5 * u) * fa, M.risen ? '#FFFFFF' : '#CFEFFF');   // (its one gap: the opening)
        litSector(Q, S.cx, S.cy, Rw + C.band + 0.4, op - ohw, 2 * ohw, max(0, Rw - C.band - 0.4) / (Rw + C.band + 0.4), 1, (M.risen ? 0.55 : 0.8) * fa);
        if (M.t >= C.rise + C.close - C.crushTell && !M.crushed) litDisc(Q, S.cx, S.cy, C.crushR, cl((M.t - (C.rise + C.close - C.crushTell)) / C.crushTell), 0, 1); },
      crystals(M, Q, T, front) { const C = TUNE.wall, I = ICE(); if (!I || M.crushed) return; const Rw = M.Rw || C.R0, n = lowF() ? 24 : C.n, op = this.open(M), ohw = this.ohw(M), rise = eout((M.t - C.rise + 0.25) / 0.35), py = S.me.y;
        for (let i = 0; i < n; i++) { const an = i / n * TAU + 0.03, x = S.cx + cos(an) * Rw, y = S.cy + sin(an) * Rw; if ((y >= py) !== front) continue; const da = abs(angW(an - op)), sk = 1 - sstep(ohw - 0.05, ohw + 0.25, da); { const H = HFX(); if (H) { H.B.wallOf(EV, x, y, i, sk, rise); continue; } } /* v650 HD */
          if (sk > 0.97 || rise <= 0) continue; const h = (1.5 + 0.5 * sin(i * 2.3)) * T * CE, X0 = sx(x), Y0 = sy(y); if (!front) I.shade(Q, X0, Y0 + T * 0.05, T * 0.7, 0.5);
          I.spire(Q, X0, Y0, h, { seed: i * 37 + 5, rr: 0.24, lean: 0.12 * sin(i * 1.7), az: an + PI / 2, sink: max(1 - rise, sk), glow: 0.5 + 0.3 * (1 - sstep(0, 0.6, M.t - C.rise)), crack: 0, rime: 0.8, band: 0 }, 1); } } },
    /* ---- The Oracle's Song: rings of frost runes round the whale, turning, breathing, with gaps ---- */
    song: {
      start() { const a = S.a; const n = S.phase >= 4 ? 3 : 3; const L = LS(); return { own: true, x: a.x, y: a.y, n, hx: a.x, hy: a.y, slowT: 0, tickT: 0, ph0: Math.random() * TAU }; },
      Ri(M, i) { const C = TUNE.song; return C.R[i] + C.breathe * sin((M.t - C.tell) * 1.1); },
      ph(M, i) { const C = TUNE.song; return M.ph0 + i * 1.3 + C.om[i] * max(0, M.t - 0.0); },
      onRune(M, x, y, pad) { const C = TUNE.song; for (let i = 0; i < M.n; i++) { const R = this.Ri(M, i), d = hypot(x - M.x, y - M.y); if (abs(d - R) > C.th + pad) continue; const per = TAU / C.ng[i], aa = ((atan2(y - M.y, x - M.x) - this.ph(M, i)) % per + per) % per, dg = min(aa, per - aa); if (dg > C.hw - 0.02) return true; } return false; },
      tick(M, da) { const C = TUNE.song, t = M.t, a = S.a; flyTo(M.hx, M.hy, 2, da); S.a.lvS.vx *= 0.9;
        const up = sstep(0, 0.6, t) * (1 - sstep(C.tell + C.dur, C.tell + C.dur + C.fade, t)); fakeAct('lament', 0.6 + 0.4 * up, null);
        if (!M.sung && t > 0.3) { M.sung = 1; note(330, 1.6, 'sine', 0.07, 392); note(494, 1.8, 'sine', 0.04, 587, 0.4); note(659, 2.0, 'sine', 0.03, null, 0.9); }
        const live = t >= C.tell && t < C.tell + C.dur, me = S.me;
        if (live && !me.dead && this.onRune(M, me.x, me.y, pr())) { S.songK = 0.8; M.tickT -= da; if (M.tickT <= 0) { M.tickT = TUNE.tickGap; hurt('song', TUNE.k.song, { dot: true }); } } else M.tickT = min(M.tickT, 0.1);
        return t >= C.tell + C.dur + C.fade; },
      end() { },
      lit(M, x, y) { return this.onRune(M, x, y, pr() + 0.15); },
      draw(M, Q) { const C = TUNE.song, t = M.t, fa = sstep(0, 0.5, t) * (1 - sstep(C.tell + C.dur, C.tell + C.dur + C.fade, t)), live = t >= C.tell, k = live ? 1 : 0.35 + 0.15 * sin(S.t * 12);
        for (let i = 0; i < M.n; i++) gRing(Q, M.x, M.y, this.Ri(M, i), C.th, this.ph(M, i), C.ng[i], C.hw, 2, fa * k, live ? '#FFFFFF' : '#BFE6FF'); } },
  };
  // how far from (x, y) along angle an to the arena's rim (0 if it points straight out)
  function exitD(x, y, an) { const ox = x - S.cx, oy = y - S.cy, dx = cos(an), dy = sin(an), b = ox * dx + oy * dy, c = ox * ox + oy * oy - S.R * S.R, D = b * b - c; return D < 0 ? 0 : max(0, -b + sqrt(D)) + 0.3; }
  function inGap(M, x, y, pad) { const d = hypot(x - M.px, y - M.py), an = atan2(y - M.py, x - M.px); for (let i = 0; i < M.ng; i++) { const ga = M.gp + i * TAU / M.ng; if (abs(angW(an - ga)) < M.ghw - (pr() + 0.05 + (pad || 0)) / max(1, d)) return true; } return false; }
  function pushTo(me, r) { const dx = me.x - S.cx, dy = me.y - S.cy, d = hypot(dx, dy) || 1; const tx = S.cx + dx / d * r, ty = S.cy + dy / d * r; try { S.X.moveEnt(me, tx - me.x, ty - me.y); } catch (e) { me.x = tx; me.y = ty; } }
  // (the Song's frost: the pet slowed while it touches a rune, a moment after)
  function songSlow(da) { const g = S.g; if (S.songK > 0) { S.songK -= da; g.mvMods = g.mvMods || {}; g.mvMods.pbSong = TUNE.song.slow; } else if (g.mvMods && g.mvMods.pbSong) delete g.mvMods.pbSong; }

  /* ---- the defeat: it rears and sings once more, frost climbs it, it dissolves into the frost and shatters ---- */
  function startDefeat() {
    const m = S.m, X = S.X, g = S.g; if (S.mode === 'dead' || S.mode === 'over') return; S.tel = null; S.chain = null; endMove(true); clearOrbs(true);
    try { if (S.JR) S.JR.interrupt(S.a); const L = LS(); if (L && L.ult && !L.ult.done) { L.ult.done = true; } } catch (e) {}
    m.dead = false; m.hp = 1; S.mode = 'dead'; S.dead = { t: 0, won: false }; S.cine = true; g.cineT = max(g.cineT || 0, 0.1); m.guardFn = () => 0;
    if (!rmo()) { X.flash(0.5, '#FFFFFF'); X.shake(14, 0.7); } g.hitStop = max(g.hitStop || 0, 0.08); S.stat.wonAt = S.t; nova(S.a.x, S.a.y, 4, 1.0); lfx('shock', S.a.x, S.a.y, 1.0, 6);
    if (g.mvMods && g.mvMods.pbSong) delete g.mvMods.pbSong;
  }
  const DEF = { cry: 0.5, frost: 1.6, diss: 2.6, shat: 5.2, text: 6.6, win: 9.4 };
  function deadTick(dt) {
    const D = S.dead, t0 = D.t; D.t += dt; const t = D.t, X = S.X, cross = x => t0 < x && t >= x, a = S.a;
    fakeAct('lament', 0.6 + 0.4 * bump(t, 0.3, 0.8, DEF.diss, DEF.shat), null);
    S.ov = { spill: sstep(DEF.diss, DEF.shat, t), bob: 0.6 * sstep(0, 1.5, t) - 1.0 * sstep(DEF.diss, DEF.shat + 0.4, t), alpha: 1 - sstep(DEF.shat - 0.2, DEF.shat + 0.6, t), react: 0.85 + 1.5 * bump(t, 0.3, 1.0, DEF.diss, DEF.shat) };
    if (cross(DEF.cry)) { note(220, 1.3, 'sine', 0.12, 147); note(330, 1.0, 'sine', 0.05, 196, 0.25); sfx('crash'); }
    if (cross(DEF.frost)) { lfx('frost', a.x, a.y, 5, 4.2, 2); for (let i = 0; i < (lowF() ? 6 : 12); i++) { const an = i / 12 * TAU, rr = rnd(1.2, 3.2); spike(a.x + cos(an) * rr, a.y + sin(an) * rr * 0.8, rnd(0.6, 1.5), DEF.shat - DEF.frost + rnd(-0.3, 0.3), { delay: i * 0.05, az: an, lean: 0.3 }); } hiss(0.8, 0.16, 6000); chime(2349, 0.3); }
    if (t > DEF.diss && t < DEF.shat && Math.random() < dt * 14) snowBurst(a.x + rnd(-2, 2), a.y + rnd(-1, 1), 0.6, 4, 2.5);
    if (cross(DEF.shat)) { nova(a.x, a.y, 5, 1.2); lfx('shock', a.x, a.y, 1.0, 7); lfx('ringS', a.x, a.y, 0.9, 6); shatter(a.x, a.y, 2.0, 16, 0.6); for (let i = 0; i < 6; i++) shatter(a.x + rnd(-2.5, 2.5), a.y + rnd(-1, 1), 1.5, 4, 0.4); if (!rmo()) X.flash(0.3, '#EAF8FF'); shk(12, 0.6); note(41, 1.4, 'sine', 0.4, 30); [392, 494, 587, 784].forEach((f, i) => note(f, 1.4, 'sine', 0.05, null, i * 0.12)); }
    if (t > DEF.shat && t < DEF.text + 1 && Math.random() < dt * 14) X.part({ kind: 'star', x: a.x + (Math.random() - 0.5) * 4, y: a.y - Math.random() * 3, vx: (Math.random() - 0.5) * 0.6, vy: -1.4 - Math.random(), life: 1.3, max: 1.3, size: 3, color: Math.random() < 0.5 ? COL.ice : COL.pale });
    if (cross(DEF.text)) { const done = (() => { try { return typeof gateDone === 'function' && gateDone('moon'); } catch (e) { return false; } })(); D.first = !done; X.banner('PISCES GATE CONQUERED', 'LEVIATHAN — THE GLACIAL SOVEREIGN', COL.white, 3.0, true, true); sfx('fanfare'); }
    if (t >= DEF.win && !D.won) { D.won = true; const X2 = X; S.stat.winCalls = (S.stat.winCalls || 0) + 1; finish(); try { X2.winStage(); } catch (e) { /* (already ended) */ } }
  }

  /* ================= the glacial orbs ================= */
  const ORB_N = 180, ORBS = []; for (let i = 0; i < ORB_N; i++) ORBS.push({ on: false, x: 0, y: 0, vx: 0, vy: 0, age: 0, z: 0.85, z0: 0.85, seed: i * 0.37 });
  let orbLive = 0;
  const OPAT = ['spiral', 'fans', 'rings', 'cross'];
  function clearOrbs(pop) { let n = 0; for (const o of ORBS) { if (!o.on) continue; if (pop && n < 24) { n++; shatter(o.x, o.y, o.z, 2, 0.18); S && S.fx.length < 40 && S.fx.push({ kind: 'pop', x: o.x, y: o.y, z: o.z, t: 0, life: 0.35, R: 0.6 }); } o.on = false; } orbLive = 0; if (S) S.wave = null; }
  function orbsDue() { if (S.orbHold > 0 || S.mode !== 'fight' || S.wave) return false; return S.orbSince >= TUNE.orbs.every[S.phase]; }
  function nextPat() { if (!S.orbBag.length) { const b = OPAT.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } if (b[0] === S.orbLast) b.push(b.shift()); S.orbBag = b; }
    let k = S.orbBag.shift(); if (k === S.orbLast) { S.orbBag.push(k); k = S.orbBag.shift(); } return k; }
  // the sources: the whale's mouth (its head's floor point, at its height) and its body; the arena's rim for the walls
  function orbSrc() { headAt(HW); const a = S.a, r = a.lvOut, T = S.X.Tz(); let z = 2.2; if (r && r.mouth) z = max(1.2, min(4, (sy(a.y) - r.mouth[1]) / (CE * T)));
    const p = clampIn(HW.x, HW.y, 1.0), b = clampIn(a.x, a.y, 1.0); return { M: { x: p.x, y: p.y, z }, B: { x: b.x, y: b.y, z: max(1.2, z - 0.4) } }; }
  function genWave(pat, k, relax) { const me = S.me, T = TUNE.orbs, SR = orbSrc(), O = SR.M, sh = [], vr = T.v[k], v = rnd(vr[0], vr[1]) * (1 - 0.08 * relax), tell = T.tell[k] + 0.1 * relax, toP = atan2(me.y - O.y, me.x - O.x);
    const W = { pat, tell, v, shots: sh, srcs: [], info: {} };
    if (pat === 'spiral') { const n = max(2, (k >= 4 ? 4 : k >= 2 ? 3 : 2) - (relax >= 2 ? 1 : 0)), dir = Math.random() < 0.5 ? 1 : -1, om = rnd(0.8, 1.2), dt = rnd(0.2, 0.26) * (1 + 0.12 * relax), dur = rnd(2.2, 3.0), th0 = toP + rnd(-0.6, 0.6);
      for (let t = 0; t < dur; t += dt) for (let j = 0; j < n; j++) { const a = th0 + j * TAU / n + dir * om * t; sh.push({ at: tell + t, x: O.x, y: O.y, z: O.z, vx: cos(a) * v, vy: sin(a) * v }); }
      W.srcs.push(O); Object.assign(W.info, { arms: n, dir, om: +om.toFixed(2), dt: +dt.toFixed(2) }); }
    else if (pat === 'fans') { const srcs = k >= 2 && Math.random() < 0.5 ? [O, SR.B] : [O], nf = Math.round(rnd(3, k >= 2 ? 5.2 : 4.3)) - (relax >= 2 ? 1 : 0), m = Math.round(rnd(5, 7.4)) - (relax >= 1 ? 1 : 0), spread = rnd(0.9, 1.25), gap0 = rnd(0.45, 0.65) * (1 + 0.1 * relax);
      let at = tell, drift = 0;
      for (let f = 0; f < nf; f++) { const s0 = srcs[f % srcs.length], aim = atan2(me.y - s0.y, me.x - s0.x) + drift, step = spread / (m - 1), off = f % 2 ? step / 2 : 0;
        for (let i = 0; i < m - (f % 2 ? 1 : 0); i++) { const a = aim - spread / 2 + off + i * step; sh.push({ at, x: s0.x, y: s0.y, z: s0.z, vx: cos(a) * v, vy: sin(a) * v }); }
        at += gap0 + rnd(-0.08, 0.08); drift += rnd(-0.12, 0.12); }
      W.srcs.push(...srcs); Object.assign(W.info, { fans: nf, per: m, spread: +spread.toFixed(2), sources: srcs.length }); }
    else if (pat === 'rings') { const s0 = SR.B, nr = Math.round(rnd(3, k >= 2 ? 4.4 : 3.6)), N = Math.round(rnd(24, 30)), gapW = rnd(0.65, 0.85) * (1 + 0.15 * relax), iv = rnd(0.65, 0.85) * (1 + 0.1 * relax);
      let gc = atan2(me.y - s0.y, me.x - s0.x) + rnd(-0.6, 0.6), at = tell;
      for (let r = 0; r < nr; r++) { const rot = Math.random() * TAU / N, vv = v * 0.85;
        for (let i = 0; i < N; i++) { const a = rot + i / N * TAU; if (abs(angW(a - gc)) < gapW / 2) continue; sh.push({ at, x: s0.x, y: s0.y, z: s0.z, vx: cos(a) * vv, vy: sin(a) * vv }); }
        at += iv + rnd(-0.06, 0.06); gc += (Math.random() < 0.5 ? -1 : 1) * rnd(0.2, 0.45); }
      W.srcs.push(s0); Object.assign(W.info, { rings: nr, per: N, gap: +gapW.toFixed(2) }); }
    else { const R = S.R, walls = Math.round(rnd(2, k >= 2 ? 3.4 : 2.6)) - (relax >= 2 ? 1 : 0), sp = rnd(0.95, 1.2) * (1 + 0.1 * relax), gw = rnd(2.3, 2.8) * (1 + 0.12 * relax), iv = rnd(0.8, 1.1), lag = rnd(0.3, 0.6), vv = v * 0.9, first = Math.random() < 0.5 ? -1 : 1, base = rnd(0, TAU);
      for (const sd of [-1, 1]) { const a = base + (sd < 0 ? 0 : PI) + rnd(-0.5, 0.5) + (sd < 0 ? 0 : 0), dx = cos(a), dy = sin(a), px = -dy, py = dx; let g0 = rnd(-R * 0.55, R * 0.55), at = tell + (sd === first ? 0 : lag);
        for (let w = 0; w < walls; w++) { const cx = S.cx - dx * (R + 0.6), cy = S.cy - dy * (R + 0.6);
          for (let u = -R * 1.05; u <= R * 1.05; u += sp) { if (abs(u - g0) < gw / 2) continue; const x = cx + px * u, y = cy + py * u, dl = abs((S.cx - x) * dy - (S.cy - y) * dx); if (dl > R + 0.2) continue; sh.push({ at, x, y, z: 1.2, vx: dx * vv, vy: dy * vv, rim: 1 }); }
          at += iv + rnd(-0.08, 0.08); g0 = max(-R * 0.6, min(R * 0.6, g0 + (Math.random() < 0.5 ? -1 : 1) * rnd(0.8, 1.6))); } }
      Object.assign(W.info, { walls, spacing: +sp.toFixed(2), opening: +gw.toFixed(2) }); }
    sh.sort((a, b) => a.at - b.at); return W; }
  function orbExit(s) { const R = S.R + 1.5, ox = s.x - S.cx, oy = s.y - S.cy, a = s.vx * s.vx + s.vy * s.vy, b = 2 * (ox * s.vx + oy * s.vy), c = ox * ox + oy * oy - R * R, D = b * b - 4 * a * c; if (D < 0 || a < 1e-6) return 0; return min(TUNE.orbs.life, max(0, (-b + sqrt(D)) / (2 * a))); }
  // the danger already on the floor at time tt from now (the Vortex's blizzard, a standing move's lit area)
  function hazardAt(x, y, tt, rr) { const V = S.JR && S.JR.vortex; if (V) { const left = CFG().vortex.dur - V.t; if (tt < left + 0.1 && hypot(x - V.x, y - V.y) < CFG().vortex.R + rr) return true; }
    if (S.mv && MOVES[S.mv.kind].lit(S.mv, x, y)) return true; return false; }
  function runHits(W, P0, Q, vp, react, rp, end) { const T = hypot(Q.x - P0.x, Q.y - P0.y) / vp, ux = T > 0 ? (Q.x - P0.x) / T : 0, uy = T > 0 ? (Q.y - P0.y) / T : 0, hit = [];
    const pos = t => (t <= react ? [P0.x, P0.y] : t >= react + T ? [Q.x, Q.y] : [P0.x + ux * (t - react), P0.y + uy * (t - react)]);
    if ((S.JR && S.JR.vortex) || S.mv) for (let tt = 0; tt <= end; tt += 0.08) { const p = pos(tt); if (hazardAt(p[0], p[1], tt, rp)) return null; }
    const pieces = [[0, react, P0.x, P0.y, 0, 0], [react, react + T, P0.x - ux * react, P0.y - uy * react, ux, uy], [react + T, 1e9, Q.x, Q.y, 0, 0]], rr = TUNE.orbs.r + rp;
    for (let i = 0; i < W.shots.length; i++) { const s = W.shots[i], t0 = s.at, t1 = s.at + (s.exit == null ? (s.exit = orbExit(s)) : s.exit);
      for (const [a, b, px, py, vx, vy] of pieces) { const lo = max(a, t0), hi = min(b, t1); if (hi <= lo) continue;
        const dx0 = s.x - s.vx * s.at - px, dy0 = s.y - s.vy * s.at - py, dvx = s.vx - vx, dvy = s.vy - vy, vv = dvx * dvx + dvy * dvy;
        let tm = vv > 1e-9 ? -(dx0 * dvx + dy0 * dvy) / vv : lo; tm = max(lo, min(hi, tm)); const ex = dx0 + dvx * tm, ey = dy0 + dvy * tm;
        if (ex * ex + ey * ey < rr * rr) { hit.push(i); break; } } }
    return hit; }
  function findRoute(W) { const me = S.me, mk = (() => { let k = 1; const mm = S.g.mvMods; if (mm) for (const q in mm) k *= mm[q]; return k; })(), vp = 4.3 * mk * 0.8 * (me.chill > 0 ? 0.6 : 1), react = 0.3, rp = (me.r || 0.35) * 0.55 + 0.12;
    const end = W.shots.length ? W.shots[W.shots.length - 1].at + 3 : 3, P0 = { x: me.x, y: me.y }, cand = [P0];
    for (const rr of [0, 2, 4, 6, 8]) { if (rr > S.R - 1) continue; const n = rr ? Math.round(rr * 2.4) : 1; for (let i = 0; i < n; i++) { const a = i / n * TAU + rr, x = S.cx + cos(a) * rr, y = S.cy + sin(a) * rr; if (!inArena(x, y, 0.8)) continue; cand.push({ x, y }); } }
    cand.sort((a, b) => hypot(a.x - P0.x, a.y - P0.y) - hypot(b.x - P0.x, b.y - P0.y));
    let best = null; for (const Q of cand) { const h = runHits(W, P0, Q, vp, react, rp, end); if (!h) continue; if (!best || h.length < best.hits.length) best = { Q, hits: h }; if (!h.length) break; }
    return best ? { P0, Q: best.Q, vp, react, rp, hits: best.hits, T: hypot(best.Q.x - P0.x, best.Q.y - P0.y) / vp } : null; }
  function startOrbs(pat) { const k = S.phase, t0 = typeof performance !== 'undefined' ? performance.now() : 0; pat = pat || nextPat(); let W = null, route = null, tries = 0, carved = 0;
    for (let relax = 0; relax < 5; relax++) { tries++; W = genWave(pat, k, relax); route = findRoute(W); if (route && !route.hits.length) break; }
    S.orbSince = 0;
    if (!route) { S.orbLog.push({ pat, phase: S.phase, t: +S.t.toFixed(2), skipped: 'no route past the hazards' }); return null; }
    if (route.hits.length) { const drop = new Set(route.hits); carved = drop.size; W.shots = W.shots.filter((s, i) => !drop.has(i)); route.hits = []; }
    const A = { t: 0, pat, W, si: 0, tell: W.tell, dur: (W.shots.length ? W.shots[W.shots.length - 1].at : 0) + 0.6, route };
    S.orbLast = pat; S.stat.waves++; S.orbLog.push({ pat, phase: S.phase, t: +S.t.toFixed(2), n: W.shots.length, tries, carved, ms: typeof performance !== 'undefined' ? +(performance.now() - t0).toFixed(2) : 0, route: { P0: route.P0, Q: route.Q, vp: +route.vp.toFixed(2), T: +route.T.toFixed(2) }, info: W.info });
    if (S.orbLog.length > 80) S.orbLog.shift();
    if (!S.seenOrbs) { S.seenOrbs = true; say('GLACIAL ORBS', 'Read the lanes on the floor: they show where the orbs will fly', COL.ice, 2.0); }
    note(392, 0.6, 'sine', 0.06, 784); chime(1568, 0.2); S.wave = A; return A; }
  function orbSpawn(s) { let o = null; for (const q of ORBS) if (!q.on) { o = q; break; } if (!o) return null; o.on = true; o.x = s.x; o.y = s.y; o.vx = s.vx; o.vy = s.vy; o.age = 0; o.z0 = s.z || 1.6; o.z = o.z0; orbLive++; return o; }
  function orbTick(da) { const A = S.wave; if (A) { A.t += da; const W = A.W; while (A.si < W.shots.length && W.shots[A.si].at <= A.t) { orbSpawn(W.shots[A.si]); A.si++; if (A.si % 6 === 1) chime(1760 + Math.random() * 400, 0.06); } if (A.si >= W.shots.length && !orbLive && A.t > A.dur) S.wave = null; }
    if (!orbLive) return; const me = S.me, T = TUNE.orbs, rr = T.r + (me.r || 0.35) * 0.55; let n = 0;
    for (const o of ORBS) { if (!o.on) continue; o.age += da; o.x += o.vx * da; o.y += o.vy * da; o.z = T.z + (o.z0 - T.z) * exp(-o.age * 6);
      if (o.age > T.life || hypot(o.x - S.cx, o.y - S.cy) > S.R + 1.5) { o.on = false; continue; }
      if (!me.dead && hypot(o.x - me.x, o.y - me.y) < rr && S.mode === 'fight') { if (hurt('orb', TUNE.k.orb, { el: 'frost' })) { o.on = false; shatter(o.x, o.y, o.z, 3, 0.2); S.fx.length < 40 && S.fx.push({ kind: 'pop', x: o.x, y: o.y, z: o.z, t: 0, life: 0.35, R: 0.7 }); continue; } }
      n++; }
    orbLive = n; }

  /* ================= what is lit, for the record of every blow ================= */
  function headLane() { const L = LS(), A = L && L.act; if (!A || A.kind !== 'surge' || A.pb) return null; headAt(HW); return { x0: HW.x, y0: HW.y, x1: A.ex, y1: A.ey }; }
  function litAt(kind, x, y) { const r = pr(), a = S.a, L = LS(), C = CFG();
    if (kind === 'orb') return true;
    if (S.mv && S.mv.kind === kind) return MOVES[kind].lit(S.mv, x, y);
    if (kind === 'crush' && S.mv && S.mv.kind === 'wall') return MOVES.wall.lit(S.mv, x, y);
    if (kind === 'quake' && S.mv && S.mv.kind === 'breach') return MOVES.breach.lit(S.mv, x, y);
    if (kind === 'surge') { const A = L && L.act; if (!A || A.kind !== 'surge') return false; headAt(HW); const vx = A.ex - HW.x, vy = A.ey - HW.y, L2 = vx * vx + vy * vy || 1, s = cl(((x - HW.x) * vx + (y - HW.y) * vy) / L2), qx = HW.x + vx * s - x, qy = HW.y + vy * s - y; return hypot(qx, qy) < C.surge.w + r + 0.3; }
    if (kind === 'vortex') { const V = S.JR && S.JR.vortex; return !!V && hypot(x - V.x, y - V.y) < C.vortex.R + 0.6 + r; }
    if (kind === 'lament') return hypot(x - a.x, y - a.y) < C.lament.R + 1.2 + r + 0.2;
    if (kind === 'prison') { const A = L && L.act; return !!A && hypot(x - A.tx, y - A.ty) < C.prison.R + r + 0.3; }
    if (kind === 'exodus') { const U = L && L.ult; return !!U && hypot(x - U.cx, y - U.cy) < C.ult.R + r + 0.4; }
    return false; }

  /* ================= clean-up ================= */
  function finish() { if (!S) return; const m = S.m; cleanup(); try { if (m && !m.dead) { m.hp = 0; m.dead = true; } } catch (e) {} S.mode = 'over'; }
  function cleanup() {
    if (!S) return; const g = S.g, m = S.m; S.tel = null; S.mv = null; PL.length = 0; clearOrbs(false); S.spikes.length = 0; S.fx.length = 0;
    try { if (g.mvMods && g.mvMods.pbSong) delete g.mvMods.pbSong; } catch (e) {}
    try { if (S.JR) { S.JR.stop(); if (S.LIST) S.LIST.length = 0; S.JR.update(0, 0); } } catch (e) {}
    try { if (S.cine) { S.cine = false; if (g.cineT > 0) g.cineT = 0; } } catch (e) {}
    try { const R = S.X && S.X.rift, list = R && R.objs; if (list) for (const o of S.objs) { const i = list.indexOf(o); if (i >= 0) list.splice(i, 1); } for (const o of S.objs) o.draw = null; S.objs.length = 0; } catch (e) {}
    try { if (m) { m.ownBar = null; m.goalFn = null; m.guardFn = null; } } catch (e) {}
  }
  function stop() { if (!S) return; const s = S; try { cleanup(); } catch (e) {} try { const g = s.g, m = s.m; if (m && !m.dead) m.dead = true; if (g && g.boss === m) g.boss = null; } catch (e) {} S = null; }
  function warm() { try { const G = GLL(); if (S && S.JR && S.JR.warm) S.JR.warm(); /* v650 HD: under the fight's own name */ else if (G && G.warm) G.warm(G.hd ? 'pisgate' : undefined); } catch (e) {} try { const N = NMv(); if (N && N.FGFX) N.FGFX.usable(); } catch (e) {} }
  const active = () => !!S && S.mode !== 'over';
  function goalText() {
    if (!S) return ''; if (S.mode === 'dead' || S.mode === 'over') return 'The Glacial Sovereign shatters'; if (S.mode === 'intro') return 'Leviathan rises';
    const n = max(0, Math.ceil(S.m.hp / (S.m.maxhp / TUNE.bars) - 1e-9)), k = S.tel ? S.tel.kind : S.mv ? S.mv.kind : null;
    const tl = k === 'exodus' ? ' · Exodus: leave the light!' : k === 'sweep' ? ' · stand in the gold wedge!' : k === 'breach' ? ' · stand in a gold lane!' : k === 'wall' ? ' · out through the opening!' : k ? ` · ${NAMES[k]}: leave the light!` : S.wave ? ' · dodge the orbs!' : '';
    return `Leviathan · ${n} bar${n === 1 ? '' : 's'} · Phase ${ROMAN[S.phase]}${tl}`;
  }
  const goal = () => (S ? goalText() : '');
  const objectives = () => [];
  const hideHud = () => false;
  const CAMV = { x: 0, y: 0, k: 0.35 };
  const cam = () => { if (!S || S.mode === 'over' || S.mode === 'intro' && S.introT < 0.5) return null; const me = S.me, a = S.a, M = S.mv;
    let w = S.mode === 'dead' ? 0.5 : 0.3, tx = a.x, ty = a.y - 1; if (M && M.kind === 'breach' && M.under) { tx = M.px; ty = M.py; w = 0.4; } else if (M && M.kind === 'wall') { tx = S.cx; ty = S.cy; w = 0.3; }
    CAMV.x = lerp(me.x, tx, w); CAMV.y = lerp(me.y, ty, w); return CAMV; };

  /* ================= drawing ================= */
  function safe(c, f) { if (!S || S.mode === 'over') return; c.save(); try { f(c); } catch (e) { if (!S.drawErr) { S.drawErr = 1; try { console.warn('Leviathan boss draw: ' + (e && e.message || e)); } catch (e2) {} } } c.restore(); }
  const sx = x => S.X.sx(x), sy = y => S.X.sy(y), Tz = () => S.X.Tz();
  const fgU = () => { try { const N = NMv(); return N && N.FGFX && N.FGFX.usable() ? N.FGFX : null; } catch (e) { return null; } };
  let C2 = null;   // (the 2D canvas, when the painter cannot draw: every picture below has a plain 2D form, in deeper ice blue and gold laid over so it reads on the pale dais)
  /* the lit warnings (PB-FX 1292..1294), true circles and sectors in tiles: the hit volumes' own */
  function litDisc(Q, x, y, r, pg, mode, a) { { const w = LW(); if (w) { w.disc(x, y, r, pg, mode, a); return; } } const T = Tz(), X0 = sx(x), Y0 = sy(y), R = r * T; if (!(R > 1) || !(a > 0.01)) return;
    if (Q) { Q.quad(1292, X0, Y0, R, 0, 0, R, '#FFFFFF', a, pg, (x * 7.3 + y * 3.1) % 40, mode); return; }
    const c = C2, col = mode ? '#D9A520' : '#2F9AD8'; c.globalCompositeOperation = 'source-over'; c.globalAlpha = (0.12 + 0.1 * pg) * a; c.fillStyle = col; c.beginPath(); c.arc(X0, Y0, R, 0, TAU); c.fill();
    c.globalAlpha = 0.7 * a; c.strokeStyle = col; c.lineWidth = max(1.5, T * 0.07); c.stroke(); if (pg < 1) { c.globalAlpha = 0.5 * a; c.strokeStyle = COL.white; c.lineWidth = max(1, T * 0.04); c.beginPath(); c.arc(X0, Y0, R * pg, 0, TAU); c.stroke(); } c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
  function litSector(Q, x, y, r, a0, span, r0f, mode, a) { { const w = LW(); if (w) { w.sector(x, y, r, a0, span, r * r0f, mode, a); return; } } const T = Tz(), X0 = sx(x), Y0 = sy(y), R = r * T; if (!(R > 1) || !(a > 0.01)) return;
    if (Q) { let s = a0 % TAU; if (s < 0) s += TAU; Q.quad(1293, X0, Y0, R, 0, 0, R, '#FFFFFF', a, s, min(TAU, span), mode + 0.99 * cl(r0f)); return; }
    const c = C2, col = mode ? '#D9A520' : '#2F9AD8'; c.globalCompositeOperation = 'source-over'; c.globalAlpha = 0.14 * a; c.fillStyle = col; c.beginPath(); c.arc(X0, Y0, R, a0, a0 + span); c.arc(X0, Y0, R * r0f, a0 + span, a0, true); c.closePath(); c.fill();
    c.globalAlpha = 0.6 * a; c.strokeStyle = col; c.lineWidth = max(1.2, T * 0.05); c.stroke(); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
  // a ring with gaps (rr its radius, th its half thickness, tiles; n gaps of half width hw round phase; mode 0 shockwave, 1 wall band, 2 runes)
  function gRing(Q, x, y, rr, th, phase, n, hw, mode, a, col) {
    { const w = LW(), H = HFX(); if (w) { const gold = col === COL.gold, live = col === '#FFFFFF'; w.ring(x, y, gold ? rr + th : rr, th, phase, n, hw, gold, a, mode === 2 && !live ? 0.35 : 1); if (gold || (mode === 1 && !n)) return;   /* v650 HD: what strikes is red, the ice stands on it */
        if (H) { if (mode === 0) H.B.wave(EV, x, y, rr, th, phase, n, hw, a); else if (mode === 1) H.B.wallBand(EV, x, y, rr, th, phase, hw, a * 0.8, live ? 1 : 0.4); else H.B.song(EV, x, y, rr, th, phase, n, hw, live ? a : min(1, a * 1.5), live); return; } } }
    const T = Tz(); if (!(rr * T > 2) || !(a > 0.01)) return; const X0 = sx(x), Y0 = sy(y);
    if (Q) { const Rq = rr + th * 3.5, rf = rr / Rq, tf = th / Rq, q0 = Math.floor(min(0.999, tf) * 1000) + min(0.999, rf), q2 = mode * 100 + min(9, n) * 10 + min(3.14, hw); Q.shape(1294, X0, Y0, Rq * T, 0, 0, Rq * T, col || '#FFFFFF', a, q0, phase % TAU, q2, max(0, rf - tf * 3.2), min(1, rf + tf * 3.2)); return; }
    const c = C2; c.globalCompositeOperation = 'source-over'; c.strokeStyle = mode === 2 ? '#2F9AD8' : '#5FB8E8'; c.lineWidth = max(1.5, th * 2 * T * (mode === 0 ? 0.6 : 1) * (LW() ? 0.22 : 1)); if (LW()) c.strokeStyle = '#DFF4FF'; /* v650 HD: a line of ice in the red */ c.globalAlpha = 0.6 * a;
    if (n > 0) { const per = TAU / n; for (let i = 0; i < n; i++) { const g0 = phase + i * per; c.beginPath(); c.arc(X0, Y0, rr * T, g0 + hw, g0 + per - hw); c.stroke(); } } else { c.beginPath(); c.arc(X0, Y0, rr * T, 0, TAU); c.stroke(); }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
  // the sweep's head: an arrow of light along the breath's current line and its turning
  function arrow(Q, x, y, ph, len, dir, a) { { const H = HFX(); if (H) { H.B.line(EV, x, y, x + cos(ph) * len, y + sin(ph) * len, a); return; } if (!Q && !C2) return; } const T = Tz(), X0 = sx(x), Y0 = sy(y), X1 = sx(x + cos(ph) * len), Y1 = sy(y + sin(ph) * len); if (Q) { Q.rbeam(X0, Y0, X1, Y1, T * 0.16, COL.pale, 0.7 * a, 1, 0.2); const ta = ph + dir * 0.18; Q.rbeam(X1, Y1, sx(x + cos(ta) * (len - 1.2)), sy(y + sin(ta) * (len - 1.2)), T * 0.1, COL.white, 0.6 * a, 1, 0.3); return; }
    const c = C2; c.globalAlpha = 0.6 * a; c.strokeStyle = COL.pale; c.lineWidth = max(1.5, T * 0.1); c.beginPath(); c.moveTo(X0, Y0); c.lineTo(X1, Y1); c.stroke(); c.globalAlpha = 1; }
  // the anima powers' lit targets and reach (the lit point first, then the power's own volume while it lives)
  function drawTells(Q) { const C = CFG(), a = S.a, L = LS(), T0 = S.tel;
    if (T0) { const u = cl(T0.t / T0.dur);
      if (T0.kind === 'surge') { litDisc(Q, T0.x, T0.y, 1.1, u, 0, 1); headAt(HW); const d = hypot(T0.x - HW.x, T0.y - HW.y), reach = min(C.surge.reach, d + 0.6), th = atan2(T0.y - HW.y, T0.x - HW.x); lane(Q, HW.x, HW.y, HW.x + cos(th) * reach, HW.y + sin(th) * reach, C.surge.w + 0.1, u); }
      else if (T0.kind === 'vortex') litDisc(Q, T0.x, T0.y, C.vortex.R + 0.6, u, 0, 1);
      else if (T0.kind === 'prison') litDisc(Q, T0.x, T0.y, C.prison.R + 0.3, u, 0, 1);
      else if (T0.kind === 'lament') litDisc(Q, a.x, a.y, C.lament.R + 1.2 + 0.2, u, 0, 1);
      else if (T0.kind === 'exodus') { litDisc(Q, T0.x, T0.y, C.ult.R + 0.35, u * 0.17, 0, 1); gRing(Q, T0.x, T0.y, C.ult.R + 0.35, 0.18, 0, 0, 0, 1, 1, COL.gold); } }
    const A = L && L.act;
    if (A && !A.pb) {
      if (A.kind === 'surge') { const lt = C.surge.wind + C.surge.dur; if (A.t < lt) { headAt(HW); lane(Q, HW.x, HW.y, A.t < C.surge.wind ? HW.x + cos(atan2(A.ty - HW.y, A.tx - HW.x)) * min(C.surge.reach, hypot(A.tx - HW.x, A.ty - HW.y) + 0.6) : A.ex, A.t < C.surge.wind ? HW.y + sin(atan2(A.ty - HW.y, A.tx - HW.x)) * min(C.surge.reach, hypot(A.tx - HW.x, A.ty - HW.y) + 0.6) : A.ey, C.surge.w + 0.1, 1); } }
      else if (A.kind === 'prison') { const tl = C.prison.cast + C.prison.tell; if (A.t < tl + 0.15) litDisc(Q, A.tx, A.ty, C.prison.R + 0.3, cl(A.t / tl), 0, 1); }
      else if (A.kind === 'lament') { const e = C.lament.raise + (C.lament.n - 1) * C.lament.gap + (C.lament.R + 1) / C.lament.spd; if (A.t < e) litDisc(Q, a.x, a.y, C.lament.R + 1.2 + 0.2, cl(A.t / (C.lament.raise + (C.lament.n - 1) * C.lament.gap)), 0, 1); }
      else if (A.kind === 'vortex' && A.t < C.vortex.cast) litDisc(Q, A.tx, A.ty, C.vortex.R + 0.6, cl(A.t / C.vortex.cast), 0, 1); }
    const V = S.JR && S.JR.vortex; if (V && LW()) litDisc(Q, V.x, V.y, C.vortex.R + 0.6, 1, 0, 0.6 * (1 - sstep(C.vortex.dur - 0.4, C.vortex.dur, V.t))); /* v650 HD */ else if (V) gRing(Q, V.x, V.y, C.vortex.R + 0.6, 0.1, 0, 0, 0, 1, 0.7 * (1 - sstep(C.vortex.dur - 0.4, C.vortex.dur, V.t)), '#FFFFFF');   // (while it lives: its reach as a thin band of light, the blizzard itself left to be seen)
    const Uu = L && L.ult; if (Uu && !Uu.done) { const C9 = C.ult, k = 1 - sstep(C9.hit + 0.1, C9.hit + 0.5, Uu.t); if (k > 0.01) { litDisc(Q, Uu.cx, Uu.cy, C9.R + 0.35, cl(Uu.t / C9.hit), 0, k); gRing(Q, Uu.cx, Uu.cy, C9.R + 0.35, 0.18, 0, 0, 0, 1, k, COL.gold); } } }
  // a lit lane (the breath's line): a soft band of light with bright rails, as wide as the breath's hit
  function lane(Q, x0, y0, x1, y1, w, u) { { const k = LW(); if (k) { k.lane(x0, y0, x1, y1, w, u, 0, 1); return; } } const T = Tz(), X0 = sx(x0), Y0 = sy(y0), X1 = sx(x1), Y1 = sy(y1), dx = X1 - X0, dy = Y1 - Y0, Lp = hypot(dx, dy); if (Lp < 2) return; const nx = -dy / Lp * w * T, ny = dx / Lp * w * T;
    if (Q) { Q.rbeam(X0, Y0, X1, Y1, w * T, COL.ice, 0.3 + 0.2 * u, 0.8, 1); Q.rbeam(X0 + nx, Y0 + ny, X1 + nx, Y1 + ny, max(1.2, T * 0.05), COL.pale, 0.7, 1, 1); Q.rbeam(X0 - nx, Y0 - ny, X1 - nx, Y1 - ny, max(1.2, T * 0.05), COL.pale, 0.7, 1, 1); Q.glow(X1, Y1, T * 0.9, COL.pale, 0.35 * u); return; }
    const c = C2; c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.25; c.strokeStyle = COL.ice; c.lineWidth = w * 2 * T; c.beginPath(); c.moveTo(X0, Y0); c.lineTo(X1, Y1); c.stroke(); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
  // the orbs: lanes on the floor ahead of their firing, the floor light under each (the hit), the orb itself up in the air and its trail
  function drawOrbsGround(Q) { const A = S.wave, T = Tz(), r = TUNE.orbs.r, H = HFX(), w = LW();
    if (w && A) { let n = 0; for (let i = A.si; i < A.W.shots.length && n < 48; i++) { const s = A.W.shots[i], f = s.at - A.t; if (f > 0.75) break; n++; const L = 3.2 * sstep(0.75, 0.35, f); if (L > 0.3) w.lane(s.x, s.y, s.x + s.vx / A.W.v * L, s.y + s.vy / A.W.v * L, r, 1, 0, 0.85); } }   /* v650 HD: the lanes they will fly, in the one red */
    if (H) { if (A && A.t < A.tell) for (const s of A.W.srcs) H.B.gather(EV, s.x, s.y, s.z, sstep(0, 0.3, A.t), A.t / A.tell); if (orbLive) for (const o of ORBS) if (o.on) H.B.orbFloor(EV, o, r); return; }
    if (A) { if (A.t < A.tell) { const k = sstep(0, 0.3, A.t); for (const s of A.W.srcs) { if (Q) { Q.glow(sx(s.x), sy(s.y) - s.z * CE * T, T * (0.6 + 0.8 * A.t / A.tell), COL.ice, 0.5 * k); Q.glow(sx(s.x), sy(s.y), T * 1.2, COL.cyan, 0.25 * k); } } }
      let n = 0; for (let i = A.si; i < A.W.shots.length && n < 48; i++) { const s = A.W.shots[i], f = s.at - A.t; if (f > 0.75) break; n++; const k = sstep(0.75, 0.25, f), L = 3.2, x1 = s.x + s.vx / A.W.v * L, y1 = s.y + s.vy / A.W.v * L;
        if (Q) Q.rbeam(sx(s.x), sy(s.y), sx(x1), sy(y1), T * r * 0.9, COL.ice, 0.5 * k, 1, 0); else if (!w) { const c = C2; c.globalAlpha = 0.35 * k; c.strokeStyle = COL.ice; c.lineWidth = T * r; c.beginPath(); c.moveTo(sx(s.x), sy(s.y)); c.lineTo(sx(x1), sy(y1)); c.stroke(); c.globalAlpha = 1; } } }
    if (!orbLive) return; for (const o of ORBS) { if (!o.on) continue; const X0 = sx(o.x), Y0 = sy(o.y); if (Q) { Q.glow(X0, Y0, T * r * 1.6, COL.cyan, 0.4); Q.ring(X0, Y0, T * r, COL.pale, 0.35, max(1, T * 0.03), 1); } else { const c = C2; c.globalAlpha = 0.3; c.fillStyle = COL.ice; c.beginPath(); c.arc(X0, Y0, T * r, 0, TAU); c.fill(); c.globalAlpha = 1; } } }
  function drawOrbsSky(Q) { if (!orbLive) return; { const H = HFX(); if (H) { for (const o of ORBS) if (o.on) H.B.orb(EV, o, TUNE.orbs.r); return; } } const T = Tz(), r = TUNE.orbs.r * T, pul = 0.5 + 0.5 * sin(S.t * 6);
    for (const o of ORBS) { if (!o.on) continue; const X0 = sx(o.x), Y0 = sy(o.y) - o.z * CE * T, fi = min(1, o.age / 0.12);
      if (Q) { const vx = o.vx, vy = o.vy - 0, vl = hypot(vx, vy) || 1, ux = -vx / vl, uy = -vy / vl, hl = r * 3.2; Q.quad(1291, X0 + ux * hl, Y0 + uy * hl, ux * hl, uy * hl, -uy * r * 1.3, ux * r * 1.3, '#FFFFFF', 0.9 * fi, 0, o.seed, 0);
        Q.quad(1290, X0, Y0, r * 2.2, 0, 0, r * 2.2, '#FFFFFF', fi, pul, o.seed, S.t * 1.7 + o.seed); }
      else { const c = C2; c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.8 * fi; c.fillStyle = COL.ice; c.beginPath(); c.arc(X0, Y0, r, 0, TAU); c.fill(); c.fillStyle = COL.white; c.beginPath(); c.arc(X0, Y0, r * 0.45, 0, TAU); c.fill(); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; } } }
  function drawFxSky(Q) { { const H = HFX(); if (H) { for (const f of S.fx) H.B.one(EV, f, 1); return; } } const T = Tz(); for (const f of S.fx) { const u = f.t / f.life, X0 = sx(f.x), Y0 = sy(f.y);
      if (f.kind === 'nova') { if (Q) Q.quad(1295, X0, Y0, f.R * T, 0, 0, f.R * T, '#FFFFFF', 1, u, f.s, 0); else { const c = C2; c.globalAlpha = 0.5 * (1 - u); c.strokeStyle = COL.pale; c.lineWidth = 3; c.beginPath(); c.arc(X0, Y0, f.R * T * u, 0, TAU); c.stroke(); c.globalAlpha = 1; } }
      else if (f.kind === 'pop') { const Yz = Y0 - (f.z || 0) * CE * T; if (Q) Q.quad(1295, X0, Yz, f.R * T, 0, 0, f.R * T, '#FFFFFF', 0.8, u, 3, 0); } } }
  function drawSpikes(Q, front) { { const H = HFX(); if (H) { const py = S.me.y; for (const q of S.spikes) if (q.t >= 0 && (q.y >= py) === front) H.B.crystal(EV, q, front); return; } } const I = ICE(); if (!I) return; const T = Tz(), py = S.me.y;
    for (const q of S.spikes) { if (q.t < 0 || (q.y >= py) !== front) continue; const h = q.h * T * CE, rise = eout(q.t / q.rise), crack = q.life - q.t < 0.3 ? 1 - (q.life - q.t) / 0.3 : 0, al = q.t > q.life ? 1 - (q.t - q.life) / 0.14 : 1, X0 = sx(q.x), Y0 = sy(q.y);
      if (!front) I.shade(Q, X0, Y0 + T * 0.04, T * q.h * 0.42, 0.6 * al * rise);
      I.spire(Q, X0, Y0, h, { seed: q.seed, rr: q.rr, lean: q.lean, az: q.az, sink: 1 - rise, glow: q.glow + 0.4 * (1 - sstep(0, 0.5, q.t)), crack: min(2, crack + (q.t > q.life ? 1 + (q.t - q.life) / 0.14 : 0)), rime: 0.8, band: q.t < 0.6 ? q.t / 0.6 : 0 }, al); } }
  function drawSpikes2D(c, front) { const T = Tz(), py = S.me.y; for (const q of S.spikes) { if (q.t < 0 || q.t > q.life || (q.y >= py) !== front) continue; const h = q.h * T * CE * eout(q.t / q.rise), w = h * q.rr * 0.9, X0 = sx(q.x), Y0 = sy(q.y);
      c.globalAlpha = 0.85; c.fillStyle = '#9FD8F5'; c.strokeStyle = '#EAF8FF'; c.lineWidth = 1; c.beginPath(); c.moveTo(X0 - w, Y0); c.lineTo(X0 - w * 0.7, Y0 - h * 0.6); c.lineTo(X0, Y0 - h); c.lineTo(X0 + w * 0.7, Y0 - h * 0.6); c.lineTo(X0 + w, Y0); c.closePath(); c.fill(); c.stroke(); c.globalAlpha = 1; } }
  const live = () => S.mode === 'fight' || S.mode === 'trans';
  /* v650 HD: one layer under the bodies, one over them: 20g9's ice and this file's gathered and laid together (one GPU copy each); between the light on the floor and what stands on it the warnings */
  let EV = null; const env = () => { EV = S.JR.env(); EV.inside = (x, y) => inArena(x, y, 0.1); EV.t = S.t; return EV; };
  function groundHD(c, H) { env(); if (!H.join(c)) return; const M = S.mv && MOVES[S.mv.kind], T = Tz(); S.JR.drawGround(c); if (live()) { drawTells(null); if (M && M.draw) M.draw(S.mv, null); drawOrbsGround(null); } for (const f of S.fx) H.B.one(EV, f, 0); drawSpikes(null, false); if (M && M.crystals) M.crystals(S.mv, null, T, false); const w = LW(); H.done(c, S.t, w ? () => w.flush(c, sx, sy, T, H.away ? 1 : 0.62, !H.away) : null, w ? () => w.flush(c, sx, sy, T, S.JR.staged(S.a) ? 0.62 : 0.42) /* vNEXT: (the sea hides the coat under it) */ : null, false); }
  function skyHD(c, H) { env(); if (!H.join(c)) return; const M = S.mv && MOVES[S.mv.kind], T = Tz(); S.JR.drawFx(c); drawSpikes(null, true); if (M && M.crystals) M.crystals(S.mv, null, T, true); if (M && M.drawSky) M.drawSky(S.mv, null, T); drawOrbsSky(null); drawFxSky(null); H.done(c, S.t, null, null, true); }
  function drawGroundLayer(c) { C2 = null; { const H = HFX(); if (H) { groundHD(c, H); return; } } if (S.JR) { try { S.JR.drawGround(c); } catch (e) {} }
    const F = fgU(); let Q = null;
    if (F) { try { F.flush(c); Q = F.begin(c, null);
        if (live()) { drawTells(Q); if (S.mv && MOVES[S.mv.kind].draw) MOVES[S.mv.kind].draw(S.mv, Q); drawOrbsGround(Q); { const w = LW(); if (w) { F.flush(c); w.flush(c, sx, sy, Tz()); Q = F.begin(c, null); } } /* v650 HD */ }
        drawSpikes(Q, false); if (S.mv && MOVES[S.mv.kind].crystals) MOVES[S.mv.kind].crystals(S.mv, Q, Tz(), false);
      } finally { try { F.flush(c); F.begin(c, null); } catch (e) {} } }
    else { C2 = c; if (live()) { drawTells(null); if (S.mv && MOVES[S.mv.kind].draw) MOVES[S.mv.kind].draw(S.mv, null); drawOrbsGround(null); { const w = LW(); if (w) w.flush(c, sx, sy, Tz()); } /* v650 HD */ } drawSpikes2D(c, false); } }
  function drawBodyLayer(c) {
    const a = S.a; if (!(a.alpha > 0.01) || (S.JR && S.JR.staged(a))) /* vNEXT */ return; const T = Tz(), X0 = sx(a.x), Y0 = sy(a.y), size = T * ANIMA_SIZE[3];
    if (typeof AnimaArt !== 'undefined') AnimaArt.draw(c, 'pisces', 3, X0, Y0 - T * 0.02, size, a.at, { inst: a, fk: a.face, flip: a.face < 0, alpha: a.alpha, mv: 0, ph: 0, tile: T });
    if (S.JR) { try { S.JR.drawBodyFx(c, a); } catch (e) {} }
    if (live() && !(S.mv && S.mv.under) && !HFX() /* v650 HD */) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.16 + 0.08 * sin(S.t * 3); c.strokeStyle = COL.ice; c.lineWidth = max(1, T * 0.04); c.beginPath(); c.arc(X0, Y0, TUNE.bodyR * T, 0, TAU); c.stroke(); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
  }
  function drawSkyLayer(c) { { const H = HFX(); if (H) { skyHD(c, H); return; } } if (S.JR) { try { S.JR.drawFx(c); } catch (e) {} }
    const F = fgU(); if (F) { const Q = F.begin(c, null); try { drawSpikes(Q, true); if (S.mv && MOVES[S.mv.kind].crystals) MOVES[S.mv.kind].crystals(S.mv, Q, Tz(), true); if (S.mv && MOVES[S.mv.kind].drawSky) MOVES[S.mv.kind].drawSky(S.mv, Q, Tz()); drawOrbsSky(Q); drawFxSky(Q); } finally { F.flush(c); } }
    else { C2 = c; drawSpikes2D(c, true); drawOrbsSky(null); drawFxSky(null); } }
  const GFXo = () => (typeof GFX !== 'undefined' ? GFX : null);
  function drawHud(c, W) {
    if (S.mode === 'over') return; const G = GFXo(); if (!G) return; const m = S.m, bar = m.maxhp / TUNE.bars, left = S.mode === 'dead' ? 0 : max(0, m.hp);
    const n = max(0, Math.ceil(left / bar - 1e-9)), cur = n ? (left - (n - 1) * bar) / bar : 0;
    S.barShow = S.barShow == null ? n - 1 + cur : S.barShow + ((n - 1 + cur) - S.barShow) * 0.06; if (abs(S.barShow - (n - 1 + cur)) > 1.2) S.barShow = n - 1 + cur;
    const bw = min(150, W * 0.38), BP = hudBarPos(W, bw), x0 = BP.x, by = BP.y;
    c.globalAlpha = 0.92; G.labelS(c, 'Leviathan, The Glacial Sovereign', x0 + bw, by - 11, 8, 900, '#FFFFFF', 'rgba(0,0,0,.7)', 3, 'right');
    for (let i = 0; i < 4; i++) { const px = x0 + bw - 26 - (3 - i) * 8; c.fillStyle = i < S.phase ? (i === 3 ? COL.gold : COL.ice) : 'rgba(255,255,255,.25)'; c.beginPath(); c.moveTo(px, by - 3.5); c.lineTo(px + 3, by); c.lineTo(px, by + 3.5); c.lineTo(px - 3, by); c.closePath(); c.fill(); }
    const bh = 5, yb = by + 7, ci = max(0, n - 1), under = n > 1 ? BARCOL[(ci - 1) % BARCOL.length] : null, colNow = BARCOL[ci % BARCOL.length];
    c.fillStyle = 'rgba(0,0,0,.55)'; G.rr(c, x0 - 1, yb - 1, bw + 2, bh + 2, 4); c.fill();
    if (under) { c.globalAlpha = 0.55; c.fillStyle = under; G.rr(c, x0, yb, bw, bh, 3); c.fill(); c.globalAlpha = 0.92; }
    const showCur = cl(S.barShow - ci); if (showCur > cur) { c.fillStyle = 'rgba(255,255,255,.7)'; G.rr(c, x0, yb, max(6, bw * showCur), bh, 3); c.fill(); }
    if (cur > 0) { c.fillStyle = colNow; G.rr(c, x0, yb, max(6, bw * cur), bh, 3); c.fill(); c.fillStyle = 'rgba(255,255,255,.3)'; G.rr(c, x0, yb, max(6, bw * cur), bh * 0.4, 2); c.fill(); }
    G.labelS(c, `×${n}`, x0 + bw, by, 9, 900, '#FFFFFF', 'rgba(0,0,0,.7)', 3, 'right');
    const k = S.tel ? S.tel.kind : S.mv ? S.mv.kind : S.wave ? 'orbs' : null; if (k && S.mode !== 'dead') G.labelS(c, NAMES[k].toUpperCase(), W / 2, by + 30, 8, 900, k === 'exodus' ? COL.gold : COL.warn, 'rgba(0,0,0,.7)', 3, 'center');
    if (S.mode === 'dead' && S.dead.t > DEF.text) { c.globalAlpha = sstep(DEF.text, DEF.text + 0.6, S.dead.t); G.labelS(c, S.dead.first === false ? 'TRIAL COMPLETE' : 'LEGENDARY ANIMA UNLOCKED', W / 2, S.X.H() * 0.36, 13, 900, COL.gold, 'rgba(0,0,0,.75)', 4, 'center'); }
    c.globalAlpha = 1;
  }

  /* ---- for the harness ---- */
  const test = {
    get S() { return S; }, realK: () => (S ? realK() : 0), MOVES, ORBS, get orbLive() { return orbLive; },
    skipIntro() { if (S && S.mode === 'intro') S.introT = TUNE.intro - 0.01; },
    setK(k) { if (!S) return; S.m.hp = max(1, S.m.maxhp * k); S.lastM = S.m.hp; },
    hold(on) { if (S) S.noAI = !!on; },
    // force a move now (kind: an anima power, 'exodus' or a new move); its lit target where the pet stands
    force(kind) { if (!S || S.mode !== 'fight') return false; S.tel = null; endMove(true); try { S.JR.interrupt(S.a); } catch (e) {} startKind(kind); return true; },
    orbs(pat) { if (!S) return null; clearOrbs(false); const A = startOrbs(pat); return A ? { pat: A.pat, n: A.W.shots.length, route: A.route && { Q: A.route.Q, T: A.route.T } } : null; },
    routePos() { const A = S && S.wave; if (!A || !A.route) return null; const R = A.route, u = R.T > 0 ? cl((A.t - R.react) / R.T) : 1; return [lerp(R.P0.x, R.Q.x, u), lerp(R.P0.y, R.Q.y, u)]; },
    state() { if (!S) return null; const L = LS(); return { mode: S.mode, phase: S.phase, t: +S.t.toFixed(2), hp: S.m.hp, k: +realK().toFixed(4), tel: S.tel && { kind: S.tel.kind, x: S.tel.x, y: S.tel.y, t: S.tel.t, dur: S.tel.dur }, mv: S.mv && { kind: S.mv.kind, t: +S.mv.t.toFixed(2) }, act: L && L.act ? { kind: L.act.kind, t: +L.act.t.toFixed(2), pb: !!L.act.pb } : null, ult: L && L.ult ? { t: +L.ult.t.toFixed(2), cx: L.ult.cx, cy: L.ult.cy, done: !!L.ult.done } : null, wave: S.wave && { pat: S.wave.pat, t: +S.wave.t.toFixed(2), si: S.wave.si, n: S.wave.W.shots.length }, orbs: orbLive, a: { x: +S.a.x.toFixed(2), y: +S.a.y.toFixed(2), alpha: S.a.alpha, st: S.a.st, ready: !!(L && L.ready) }, stat: S.stat, hits: S.hits.length, dead: S.dead && { t: S.dead.t, won: S.dead.won }, arena: { cx: S.cx, cy: S.cy, R: S.R } }; },
    hits() { return S ? S.hits.slice() : []; }, orbLog() { return S ? S.orbLog.slice() : []; },
    // where is safe right now for a bot (a point outside every lit area, near the pet), null if none found
    safeSpot(x0, y0) { if (!S) return null; let best = null; for (let rr = 0; rr <= S.R; rr += 0.7) { const n = max(1, Math.round(rr * 5)); for (let i = 0; i < n; i++) { const an = i / n * TAU + rr, x = S.cx + cos(an) * rr, y = S.cy + sin(an) * rr; if (!inArena(x, y, 0.8) || test.danger(x, y)) continue; const d = hypot(x - x0, y - y0); if (!best || d < best.d) best = { x, y, d }; } } return best; },
    danger(x, y) { if (!S) return false; const T0 = S.tel, C = CFG(); if (T0) { const r = T0.kind === 'surge' ? 1.6 : T0.kind === 'vortex' ? C.vortex.R + 1.2 : T0.kind === 'prison' ? C.prison.R + 1.0 : T0.kind === 'lament' ? C.lament.R + 2.2 : C.ult.R + 1.0, px = T0.kind === 'lament' ? S.a.x : T0.x, py = T0.kind === 'lament' ? S.a.y : T0.y; if (hypot(x - px, y - py) < r) return true; if (T0.kind === 'surge') { headAt(HW); const vx = T0.x - HW.x, vy = T0.y - HW.y, L2 = vx * vx + vy * vy || 1, s = cl(((x - HW.x) * vx + (y - HW.y) * vy) / L2); if (hypot(HW.x + vx * s - x, HW.y + vy * s - y) < 1.6) return true; } }
      for (const k of ['surge', 'vortex', 'lament', 'prison', 'exodus']) if (litAt(k, x, y)) return true;
      if (S.mv && MOVES[S.mv.kind].lit(S.mv, x, y)) return true; return false; },
  };
  return { begin, update, stop, active, attach, warm, preload: () => { /* v650 HD: the new body behind the gate's loading screen (the first job now: a slow phone's screen runs out of time before its last ones) */ try { const G = GLL(); if (G && G.hd) { const L = G.jobs('pisgate').map(j => () => { try { j(); } catch (e) {} }); L[0](); return L.slice(1); } warm(); } catch (e) {} return []; }, letGo: () => { try { const G = GLL(); if (G && G.release) G.release('pisgate'); } catch (e) {} } /* v650 HD */, floor: () => null, drawGround() {}, drawOver() {}, cam, goal, objectives, hideHud, onBossDeath, TUNE, test };
})();
if (typeof self !== 'undefined') self.PISCES_BOSS = PISCES_BOSS;
