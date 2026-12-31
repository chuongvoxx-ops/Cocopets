/* ---------- (v529 AQ) Gate 06's boss: Jörmungandr, The World Serpent, on the Yuggoth lake ----------
   The Serpent Sluice (20u7) floods its floodgate open, the door seals, and the gate calls AQUARIUS_BOSS.begin(X, H, self, A). An
   ordinary gate boss with the GEMINI_BOSS / SCORPIO_BOSS contract: begin, update, drawGround / drawOver (empty: its layers are H.obj
   objects), cam, goal, hideHud, onBossDeath, active, stop, warm, attach, floor, TUNE; one health bar, four phases, a defeat cinematic,
   X.winStage at its end. Music: the gate's phase 'boss' makes 05b's v449 rule play The Summoning as the door seals.

   The serpent IS the Aquarius Anima's own rig and powers, turned on the pet: JORM_MOVES.create (20g8) runs one private instance whose
   "summoner" is a slow anchor wandering over the lake (never the pet, so the serpent does not back away from it), whose only "monster"
   is the pet (an X view whose mons list is just the pet), and whose blows land through hurtPet. So the model (JORM_GL, 02f9), the
   head-led body, the eight wings, every effect, and every hit volume (the beam's own line, the body points low enough to touch, the
   vortex's and the cylinder's discs) are the anima's own: what is drawn is what hits. Its mind is this file's, not the anima's: before
   every power the target point is fixed and lit on the floor (light only, never a dark cover), then the power's own wind-up plays.
     Tidal Lance     a lit point, then a lit wedge from its mouth (the beam's real sweep, +-0.6 rad, to 1.3 tiles past the point); 3 sweeps
                     and, from phase III, the eight-wing convergence blast (a lit disc, 3 tiles, at the point).
     Coiling Deluge  a lit disc (the loop's reach, 3 tiles) round the point; the body loops round it; phase III+ the wave detonation.
     Aether Current  a lit disc of the vortex; it drags (pulls on the pet at 55%, so a walking pet always escapes), wears, and bursts
                     (the burst's ring lights 1.2 s before).
     World Bind      a lit disc where the cylinder will rise (1.2 s of its own rise and form after the lit point): leave before it closes.
   Phases (of its health): I 100%: Lance, Deluge; II 72%: + Current; III 45%: + Bind, 3-sweep lances with the blast; IV 18%: Ocean
   Sovereignty forced on (the anima's own +20% and extra shock waves), the Current chained into a Lance, shorter waits.
   Not used: Drowned World (20g8b) is a long camera cinematic that ends by sending the anima away (a.st 'leave'); as a gate move it
   would take the camera and be unavoidable, so the fight keeps to the four powers (20g8c's water is the Current's and Bind's floor).

   Numbers (Rift 06, level 60; from Gemini's gate after level 40: hp 2,640,000 in 36 bars, dmg 192): a pet's attack grows 8 + 1.6 L
   (72 -> 104, x1.44) and its health 80 + 12 L (610 -> 850, x1.39) (02d). Health 2.64 M x 1.44 = 3.8 M, so the fight lasts as long for
   the stronger pet: 3,840,000 in 40 bars. The unit blow 192 x 1.39 = 268 keeps the same share of the reference pet's health (31%); a
   power's own coefficient (the anima's CFG numbers: a beam hit 1.5, a tick 0.16, a burst 3.4..4.6) x 0.45 is the blow in units, capped
   at 1.5 units (a burst) and 0.2 (a tick, at most every 0.45 s); other blows at most every 0.6 s; the Deluge's x0.8 (its
   three windows, crest and detonation land close together). Phase III x1.05, IV x1.15. */
const AQUARIUS_BOSS = (() => {
  const W0 = typeof window !== 'undefined' ? window : (typeof self !== 'undefined' ? self : {});
  const { sin, cos, hypot, max, min, atan2, PI } = Math, TAU = PI * 2;
  const cl = u => (u < 0 ? 0 : u > 1 ? 1 : u), lerp = (a, b, u) => a + (b - a) * u, sstep = (a, b, x) => { const u = cl((x - a) / (b - a)); return u * u * (3 - 2 * u); };
  const TUNE = {
    hp: 3840000, bars: 40, dmg: 536, bodyR: 1.5,   // (v535: doubled at the user's word, every blow and orb x2; was 268)
    intro: 6.4, trans: 2.6, phaseAt: [1, 1, 0.72, 0.45, 0.18],
    tel: [0, 1.25, 1.05, 0.9, 0.8], gap: [0, [2.4, 3.0], [1.9, 2.5], [1.5, 2.0], [1.1, 1.5]], dmgK: [0, 1, 1, 1.05, 1.15],
    kinds: [null, ['lance', 'del'], ['lance', 'del', 'curr'], ['lance', 'del', 'curr', 'bind'], ['lance', 'del', 'curr', 'bind']],
    volley: { every: 10, tell: 0.8, dur: 4.0, k: 0.4, oz: 1.8 },   // (v534) the blue water-ball barrage (20t9): every 10 s of fight (v535), 4 s of orbs to dodge; an orb 0.4 units
    coef: 0.45, kindK: { del: 0.8 }, cap: 1.5, tickCap: 0.2, tickGap: 0.45, hitGap: 0.6, pullK: 0.55, wander: 2.2,
  };
  const COL = { cyan: '#5FD4FF', pale: '#BFEFFF', white: '#FFFFFF', gold: '#E8C26A', warn: '#FFD36B' };
  const PHN = [null, 'The Tide Rises', 'The Current Turns', 'The Bind Tightens', 'Ocean Sovereignty'], ROMAN = [null, 'I', 'II', 'III', 'IV'];
  const BARCOL = ['#5FD4FF', '#2F7BE0', '#46E0E6', '#7FA8FF', '#BFEFFF', '#E8C26A'];
  const NAMES = { lance: 'Tidal Lance', del: 'Coiling Deluge', curr: 'Aether Current', bind: 'World Bind' };
  const rmo = () => typeof reduceMotion !== 'undefined' && !!reduceMotion;
  const GLJ = () => (typeof JORM_GL !== 'undefined' ? JORM_GL : null);
  const NMv = () => (typeof self !== 'undefined' && self.NIDHOGG_MOVES) || null;
  let S = null; const VIEW = { X: null };
  const PL = [];   // the serpent's whole world of "monsters": the pet, or nothing
  const AIM = { x: 0, y: 0, r: 0.45, boss: true, still: true, dead: false, hp: 1, maxhp: 1 };   // the fixed, lit target a power is cast at
  const AIML = [AIM], NONE = [];

  /* ================= begin: the door has sealed ================= */
  function attach(X) { VIEW.X = X || null; }
  function begin(X, H, self, A) {
    if (S) stop();
    A = A || {}; VIEW.X = X; const g = X.g, me = X.me;
    if (W0.__AQ_BOSS_SKIP === 1) { X.banner('THE WORLD SERPENT', 'Skipped (test)', COL.cyan, 1.5, true); X.after(1.0, () => { try { X.winStage(); } catch (e) {} }); return null; }
    if (typeof JORM_MOVES === 'undefined') return null;
    const cx = A.cx != null ? A.cx : me.x, cy = A.cy != null ? A.cy : me.y - 8, R = A.r || 10;
    const hp = TUNE.hp, sx0 = cx, sy0 = cy - 1.5;
    const m = { type: 'boss', boss: 'jormungandr', fiend: 'jormungandr', aqBoss: true, bk: { id: 'jormungandr', name: 'Jörmungandr', title: 'The World Serpent', ai: 'jormungandr', spd: 1 }, mini: false, lesser: false, bname: 'Jörmungandr',
      x: sx0, y: sy0, r: TUNE.bodyR, hp, maxhp: hp, spd: 1, dmg: TUNE.dmg, xp: 480, color: '#0B2A66', glow: COL.cyan, aggro: true, act: 'enter', actT: 0, phase: 1, cd: 9, z: 0, t: 0, flash: 0, burn: 0, burnD: 0, venom: 0, venomT: 0,
      chill: 0, freeze: 0, stun: 0, kbx: 0, kby: 0, atkCd: 0, mv: 2, hitSq: 0, ph: 0, wob: 0, face: 1, step: 0, flank: 0, still: true, landed: true, noTouch: true };
    // the anima object the 20g8 rig drives (form 3: the full serpent), and its summoner: the wandering anchor
    const a = { id: 'aquarius', k: 3, x: sx0, y: sy0, at: 0, t: 0, st: 'enter', en: 0, life: 30, scale: 1, alpha: 1, side: -1, face: 1, hold: false, judg: false, jA: 1, feet: true, dropZ: 0, mv: 0, A: { glow: COL.cyan } };
    const anc = { x: cx, y: cy - 0.5, r: 0.4, dead: false, hp: 1, maxhp: 1 };
    // the serpent's view of the game: its only monster is the pet; its pulls on the pet are softened; everything else is the game's own
    const XV = Object.create(X);
    Object.defineProperty(XV, 'mons', { get: () => PL, configurable: true });
    XV.W = null;   // (the anima keeps itself on the pet's screen; here the anchor's own ellipse keeps it on the lake, and the camera frames both)
    XV.moveEnt = (e, dx, dy, mode) => (e === me ? X.moveEnt(e, dx * TUNE.pullK, dy * TUNE.pullK, mode) : X.moveEnt(e, dx, dy, mode));
    S = { X, H, self, g, me, m, a, anc, A, cx, cy, R, XV, JR: null, mode: 'intro', t: 0, introT: 0, phase: 1, idleT: 2.0, tel: null, lastAct: null, last: null, last2: null,
      hitT: 0, dotT: 0, chain: null, LIST: null, trans: null, dead: null, objs: [], lastG: null, lastM: hp, cine: false, err: 0,
      stat: { t0: g.t, dmgIn: 0, hits: 0, by: {}, casts: {}, phaseAt: {}, big: 0 } };
    const LIST = S.LIST = [a];
    try {
      S.JR = JORM_MOVES.create({ X: XV, me: anc, g, S: { list: LIST }, T: () => X.Tz(), ST: () => (X.ST ? X.ST() : null), P: () => 1 / 1.4,
        near: (x, y, r) => nearFn(x, y, r), living: () => PL, hit: (mm, d, o) => hitFn(mm, d, o), emote: () => {}, who: 'gate' /* v720 HD */ });
      S.JR.seed(7331);
    } catch (e) { S.JR = null; try { console.warn('Jormungandr boss: ' + (e && e.message)); } catch (e2) {} }
    S.vol = typeof ORB_VOLLEY !== 'undefined' ? ORB_VOLLEY.create({ pal: 'water', k: TUNE.volley.k, tell: TUNE.volley.tell, dur: TUNE.volley.dur, every: TUNE.volley.every }) : null;   // (v534)
    X.mons.push(m); g.boss = m; g.bossShow = null; g.shownBoss = true; g.bossIntro = TUNE.intro;
    m.ownBar = (c, W) => safe(c, cc => drawHud(cc, W)); m.goalFn = () => goalText(); m.guardFn = mm => guard(mm);
    if (H && H.obj) {
      S.objs.push(H.obj({ x: m.x, y: m.y, dy: -1e5, kind: 'aqGround', r: 0, label: '', draw: c => safe(c, drawGroundLayer) }));
      S.objs.push(H.obj({ x: m.x, y: m.y, dy: 0.25, kind: 'aqBody', r: 0, label: '', draw: c => safe(c, drawBodyLayer) }));
      S.objs.push(H.obj({ x: m.x, y: m.y, dy: 1e5, kind: 'aqSky', r: 0, label: '', draw: c => safe(c, drawSkyLayer) }));
    }
    warm(); note(55, 3.0, 'sine', 0.22); note(82.4, 3.0, 'sine', 0.12, null, 0.4);
    return m;
  }
  const sfx = k => { const s = S && S.X.sfx; if (s && s[k]) try { s[k](); } catch (e) { /* no sound */ } };
  const note = (f, d, ty, v, f1, dl) => { try { const s = S && S.X.sfx; if (s && s.note) s.note(f, d, ty, v, f1, dl); } catch (e) { /* no sound */ } };
  const U = () => S.m.dmg * TUNE.dmgK[S.phase];
  const ab = () => S.a.jr;

  /* the serpent's senses: while a power is being aimed, the lit point; otherwise the pet (when it is alive and on the lake) */
  let aiming = false;
  function nearFn(x, y, r) { if (!S) return NONE; if (aiming) return AIML; const me = S.me; return PL.length && hypot(me.x - x, me.y - y) < r + 0.5 ? PL : NONE; }
  // a blow of a power on the pet: its coefficient (the anima's own numbers) in units, capped; ticks at most every tickGap
  function hitFn(mm, d, o) {
    if (!S || mm !== S.me || S.mode !== 'fight' && S.mode !== 'trans') return 0; o = o || {}; const g = S.g, me = S.me, tick = !!(o.dot || o.tick);
    if (tick) { if (g.t < S.dotT) return 0; S.dotT = g.t + TUNE.tickGap; } else { if (g.t < S.hitT && !o.big) return 0; S.hitT = g.t + TUNE.hitGap; }
    const J0 = ab(), kk = (J0 && J0.act && TUNE.kindK[J0.act.kind]) || 1, k = tick ? min(TUNE.tickCap, d * TUNE.coef) : max(0.15, min(TUNE.cap, d * TUNE.coef * kk)), before = me.hp; let ok = false;
    try { ok = S.X.hurtPet(U() * k, S.m, { el: 'bubble', dot: tick, kb: o.kb || 0 }); } catch (e) { ok = false; }
    if (ok) { const dd = max(0, before - me.hp), J = ab(), kd = (J && J.act && J.act.kind) || (S.JR && S.JR.vortex ? 'vortex' : 'other'); S.stat.dmgIn += dd; S.stat.by[kd] = (S.stat.by[kd] || 0) + Math.round(dd); if (!tick) S.stat.hits++; if (k >= 1.2) S.stat.big++; return dd; } return 0;
  }

  // (v534) an orb of the barrage: its own small blow, through the pet's usual harm
  function orbHurt(k) { const me = S.me, before = me.hp; let ok = false; try { ok = S.X.hurtPet(U() * k, S.m, { el: 'bubble' }); } catch (e) { ok = false; } if (ok) { const dd = max(0, before - me.hp); S.stat.dmgIn += dd; S.stat.by.orb = (S.stat.by.orb || 0) + Math.round(dd); S.stat.hits++; } return ok; }

  /* ================= the step ================= */
  function update(dt) {
    if (!S) return; const g = S.g; if (S.lastG === g.t) return; S.lastG = g.t;
    dt = min(0.25, max(0, dt || 0)); const m = S.m, a = S.a, me = S.me;
    const held = g.stopT > 0 || (g.cineT > 0 && !S.cine) || g.hitStop > 0, da = held ? 0 : dt;
    S.t += da; a.at += da; a.t += da;
    if ((S.mode === 'fight' || S.mode === 'trans') && !(m.hp > 0)) m.dead = true;
    if (S.mode !== 'over' && m.dead && S.mode !== 'dead') { if (S.mode === 'intro') { m.dead = false; m.hp = max(1, S.lastM || 1); } else startDefeat(); }
    PL.length = 0; if (!me.dead && S.mode !== 'dead' && S.mode !== 'intro') PL.push(me);
    wander(da);
    if (S.mode === 'intro') introTick(da);
    else if (S.mode === 'fight') fightTick(da);
    else if (S.mode === 'trans') transTick(da);
    else if (S.mode === 'dead') deadTick(dt);
    if (!S || S.mode === 'over') return;
    if (S.mode === 'intro' && m.hp < S.lastM) m.hp = S.lastM;
    S.lastM = m.hp;
    const JR = S.JR;
    if (JR) {
      try { if (S.mode !== 'dead' && (S.mode !== 'intro' || S.introT >= 4.3)) { if (!ab() || !ab().act) { if (a.jr) a.jr.gap = 99; } JR.tick(a, da); }
        JR.update(da, held ? 0 : dt); } catch (e) { if (S.err++ < 3) try { console.warn('Jormungandr boss: ' + (e && e.message)); } catch (e2) {} }
    }
    m.x = a.x; m.y = a.y; m.face = a.face;
    if (S.vol && (S.mode === 'fight' || S.mode === 'trans')) { const J = ab(); S.vol.tick(da, { ox: J && J.hx != null ? J.hx : m.x, oy: J && J.hy != null ? J.hy : m.y, oz: J && J.hz > 0 ? min(3, max(0.8, J.hz)) : TUNE.volley.oz, me, hurt: orbHurt, cx: S.cx, cy: S.cy, R: S.R }); }
    for (const o of S.objs) { o.x = m.x; o.y = m.y; }
    if (S.cine) g.cineT = max(g.cineT || 0, 0.05);
  }
  // the anchor (the anima's "summoner"): a slow loop over the lake, so the serpent roams the arena and never backs off the pet
  function wander(da) { const c = S.anc, th = S.t * 0.16; c.x = S.cx + cos(th) * TUNE.wander; c.y = S.cy - 0.5 + sin(th * 1.3) * TUNE.wander * 0.6; }
  function guard(mm) { if (!S || mm !== S.m) return 1; return S.mode === 'intro' || S.mode === 'dead' ? 0 : 1; }

  function introTick(da) {
    const t0 = S.introT; S.introT += da; const t = S.introT, X = S.X, cross = x => t0 < x && t >= x;
    if (cross(0.2)) X.banner('THE WORLD SERPENT', 'The Yuggoth Lake', COL.cyan, 2.4, true, true);
    if (cross(2.0)) { X.shake(rmo() ? 0 : 8, 0.5); sfx('whoosh'); lakeFx('rise', S.a.x, S.a.y, 3.2); }
    if (cross(4.4)) { X.banner('JÖRMUNGANDR', 'The World Serpent', COL.white, 2.6, true, true); note(250, 1.2, 'sine', 0.09, 165); note(55, 1.6, 'sine', 0.3, 46); if (!rmo()) X.flash(0.15, '#BFEFFF'); lakeFx('roar', S.a.x, S.a.y, 5.5); }
    if (t >= 4.2 && S.a.st === 'enter') S.a.st = 'fight';
    if (cross(4.3)) { const J = ab(); if (J) { J.hsp = 0; J.relaxT = 1; } }   // (out of the entrance's swim: it settles, then hovers over the lake)
    if (t >= TUNE.intro) { S.g.bossIntro = 0; S.m.act = 'fight'; S.mode = 'fight'; S.a.st = 'fight'; S.idleT = 1.4; S.stat.phaseAt[1] = S.t; say('PHASE I', 'Jörmungandr · ' + PHN[1], COL.cyan, 2.0); }
  }
  const say = (a, b, col, d) => { try { S.X.banner(a, b, col, d, true); } catch (e) {} };
  const realK = () => (S ? S.m.hp / S.m.maxhp : 1);
  /* (v532) the lake answering the serpent's big moments (look only: the pooled water effects and particles of its moves, never a hit) */
  const PJ = () => (S && S.JR && S.JR.parts) || null;
  function lakeFx(kind, x, y, R, k) { const P = PJ(); if (!P) return; try {
    if (kind === 'rise') { P.fx('column', x, y, 2.2, 1, 1); P.fx('crest', x, y, 1.4, R, 1.2); P.ring(x, y, 0.1, 22, 0.8, 3.0, 7, 1.3); P.mist(x, y, 0.5, 5, 1.4, 2.0); P.light(x, y, R * 1.3, 0.3); }
    else if (kind === 'roar') { P.fx('shock', x, y, 1.5, R, 1.1); P.fx('crest', x, y, 1.5, R * 0.8, 1.0); P.mist(x, y, 0.6, 6, R * 0.4, 2.2); P.light(x, y, R, 0.35); }
    else if (kind === 'phase') { P.fx('blast', x, y, 1.4, R, k || 1); P.fx('shock', x, y, 1.6, R * 1.6, 1.1); P.ring(x, y, 0.2, 26, R * 0.4, R * 1.3, 6, 1.3); P.bubs(x, y, 0.3, 10, R * 0.6, 1.2); }
    else if (kind === 'fall') { P.fx('blast', x, y, 1.6, R, 1.4); P.fx('crest', x, y, 1.6, R * 1.3, 1.3); P.ring(x, y, 0.2, 30, R * 0.4, R * 1.4, 7.5, 1.4); P.mist(x, y, 0.5, 8, R * 0.6, 2.4); P.foam(x, y, 14, R, 1.4); }
    else if (kind === 'sink') { P.fx('crest', x, y, 1.8, R, 1.3); P.fx('impact', x, y, 1.0, 1, 1.6); P.drops(x, y, 0.3, 30, 2.6, 8, 1.3); P.mist(x, y, 0.4, 7, R * 0.5, 2.2); P.foam(x, y, 16, R * 0.9, 1.4); P.light(x, y, R * 1.2, 0.3); }
    else if (kind === 'diss') { for (let i = 0; i < 2; i++) { const an = Math.random() * TAU, d = Math.random() * R; P.bead(x + cos(an) * d, y + sin(an) * d * 0.8, 0.1, x + cos(an) * d * 0.4, y + sin(an) * d * 0.3, 3 + 2 * Math.random(), 1.0 + 0.4 * Math.random(), 1.2); } P.bubs(x, y, 0.2, 1, R * 0.8, 1.3); }
  } catch (e) {} }

  function fightTick(da) {
    // a phase threshold crossed: the serpent rears, the current act runs out, then the next phase
    const nx = S.phase + 1; if (nx <= 4 && realK() <= TUNE.phaseAt[nx]) { startTrans(nx); return; }
    const vd = S.vol ? S.vol.due(da) : false;   // (v534) the barrage's clock runs through the blows; it starts once the blow in flight has ended
    if (S.tel) { telTick(da); return; }
    const J = ab(); if (J && J.act) { S.lastAct = J.act.kind; return; }
    if (S.lastAct) { S.lastAct = null; S.idleT = lerp(TUNE.gap[S.phase][0], TUNE.gap[S.phase][1], Math.random()); if (S.chain) { const k = S.chain; S.chain = null; S.idleT = 0.35; S.nextKind = k; } }
    if (S.vol && S.vol.busy) return;
    if (vd) { S.vol.start(S.phase >= 3 ? 2 : 1); S.chain = null; note(392, 0.6, 'sine', 0.06, 784); note(587, 0.5, 'triangle', 0.03, null, 0.1); S.X.shake(rmo() ? 0 : 3, 0.3); S.idleT = 0.6; return; }
    S.idleT -= da; if (S.idleT > 0) return;
    const kind = S.nextKind || pick(); S.nextKind = null; startTel(kind);
  }
  function pick() {
    const L = TUNE.kinds[S.phase], vt = S.JR && S.JR.vortex; let best = null, bs = -1;
    for (const k of L) { let s = 0.5 + Math.random() * 0.5; if (k === S.last) s *= 0.4; else if (k === S.last2) s *= 0.75; if (k === 'curr' && vt) s = 0; if (k === 'lance' && vt) s += 0.3; if (s > bs) { bs = s; best = k; } }
    return best || 'lance';
  }
  // the lit point: fixed where the pet stands now (the Deluge and the Bind a little ahead of a moving pet), lit for tel s, then cast
  function startTel(kind) {
    const me = S.me; let x = me.x, y = me.y; if (kind === 'curr' || kind === 'bind') { x += (me.vx || 0) * 0.3; y += (me.vy || 0) * 0.3; }
    const A = S.A; if (A && A.inside && !A.inside(x, y)) { x = lerp(x, S.cx, 0.3); y = lerp(y, S.cy, 0.3); }
    S.tel = { kind, x, y, t: 0, dur: TUNE.tel[S.phase] }; S.last2 = S.last; S.last = kind; note(523, 0.25, 'triangle', 0.04); note(784, 0.35, 'sine', 0.03, null, 0.08);
  }
  function telTick(da) {
    const T0 = S.tel; T0.t += da; if (T0.t < T0.dur) return; S.tel = null;
    AIM.x = T0.x; AIM.y = T0.y; aiming = true; let ok = false;
    try { ok = S.JR ? S.JR.cast(S.a, T0.kind) : false; } catch (e) { ok = false; } aiming = false;
    if (ok) { S.lastAct = T0.kind; S.stat.casts[T0.kind] = (S.stat.casts[T0.kind] || 0) + 1; const J = ab(); if (J && J.act) J.act.aqX = T0.x, J.act.aqY = T0.y;
      if (S.phase >= 4 && T0.kind === 'curr') S.chain = 'lance'; }
    else S.idleT = 0.6;
  }
  function startTrans(ph) {
    S.mode = 'trans'; S.trans = { ph, t: 0 }; S.tel = null; if (S.vol) S.vol.stop(); S.phase = ph; S.stat.phaseAt[ph] = S.t; const J = ab(); if (J) J.relaxT = 1;
    say('PHASE ' + ROMAN[ph], 'Jörmungandr · ' + PHN[ph], ph >= 4 ? COL.gold : COL.cyan, 2.2); note(250, 1.2, 'sine', 0.09, 165); note(375, 0.9, 'sine', 0.035, 240, 0.2); S.X.shake(rmo() ? 0 : 9, 0.5); lakeFx('phase', S.a.x, S.a.y, 2.8, ph >= 4 ? 1.4 : 1.1);
    if (ph >= 4 && J) { J.pr = 8; J.sov = true; J.sovT = 0; }
  }
  function transTick(da) { const T0 = S.trans; T0.t += da; const J = ab(); if (T0.t >= TUNE.trans && !(J && J.act)) { S.trans = null; S.mode = 'fight'; S.idleT = 0.8; } }
  function onBossDeath(mm) {
    if (!S || mm !== S.m) return false;
    if (S.mode === 'fight' || S.mode === 'trans') { startDefeat(); return true; }
    if (S.mode === 'dead') return true; mm.dead = false; mm.hp = max(1, S.lastM || 1); return true;
  }
  /* ---- the fall: it rears, the wings fold, the turbines go dark, the body sinks into the lake and dissolves into light ---- */
  function startDefeat() {
    const m = S.m, X = S.X, g = S.g; if (S.mode === 'dead' || S.mode === 'over') return; S.tel = null; S.chain = null; if (S.vol) S.vol.clear();
    try { if (S.JR) S.JR.interrupt(S.a, true); } catch (e) {}
    m.dead = false; m.hp = 1; S.mode = 'dead'; S.dead = { t: 0, won: false }; S.cine = true; g.cineT = max(g.cineT || 0, 0.1); m.guardFn = () => 0;
    if (!rmo()) { X.flash(0.5, '#FFFFFF'); X.shake(14, 0.7); } g.hitStop = max(g.hitStop || 0, 0.08); S.stat.wonAt = S.t; lakeFx('fall', S.a.x, S.a.y, 3.4);
    const J = ab(); if (J) { J.relaxT = 1; J.sov = false; } S.a.st = 'leave';
  }
  const DEF = { cry: 0.5, sink: 1.8, diss: 3.4, text: 6.6, win: 9.4 };
  function deadTick(dt) {
    const D = S.dead, t0 = D.t; D.t += dt; const t = D.t, X = S.X, cross = x => t0 < x && t >= x, P = S.a.jmS;
    if (cross(DEF.cry)) { note(196, 0.55, 'triangle', 0.12, 131); note(147, 0.7, 'sine', 0.09, 98, 0.08); sfx('crash'); }
    if (cross(DEF.sink)) { note(70, 1.2, 'sine', 0.2, 40); try { X.splash(S.a.x, S.a.y, 3); } catch (e) {} lakeFx('sink', S.a.x, S.a.y, 4.0); }
    if (cross(DEF.diss)) { [392, 494, 587, 784].forEach((f, i) => note(f, 1.4, 'sine', 0.05, null, i * 0.12)); }
    if (P) { P.dissolve = sstep(DEF.diss, DEF.text + 0.8, t); P.lanternGlow = 1 - sstep(DEF.sink, DEF.diss, t) * 0.8; P.wingShape = 'fold'; }
    S.a.alpha = 1 - sstep(DEF.text - 0.6, DEF.text + 1.2, t);
    if (t > DEF.diss && t < DEF.text + 0.6 && Math.random() < dt * 12) lakeFx('diss', S.a.x, S.a.y, 2.4);
    if (t > DEF.diss && t < DEF.text + 1 && Math.random() < dt * 14) X.part({ kind: 'star', x: S.a.x + (Math.random() - 0.5) * 4, y: S.a.y - Math.random() * 3, vx: (Math.random() - 0.5) * 0.6, vy: -1.4 - Math.random(), life: 1.3, max: 1.3, size: 3, color: Math.random() < 0.5 ? COL.cyan : COL.pale });
    if (cross(DEF.text)) { const done = (() => { try { return typeof gateDone === 'function' && gateDone('yuggoth'); } catch (e) { return false; } })(); D.first = !done; X.banner('AQUARIUS GATE CONQUERED', 'JÖRMUNGANDR — THE WORLD SERPENT', COL.white, 3.0, true, true); sfx('fanfare'); }
    if (t >= DEF.win && !D.won) { D.won = true; const X2 = X; finish(); try { X2.winStage(); } catch (e) { /* (already ended) */ } }
  }

  /* ================= clean-up ================= */
  function finish() { if (!S) return; const m = S.m; cleanup(); try { if (m && !m.dead) { m.hp = 0; m.dead = true; } } catch (e) {} S.mode = 'over'; }
  function cleanup() {
    if (!S) return; const g = S.g, m = S.m; S.tel = null; PL.length = 0; if (S.vol) S.vol.clear();
    try { if (S.JR) { S.JR.stop(); if (S.LIST) S.LIST.length = 0; S.JR.update(0, 0); } } catch (e) {}
    try { if (S.cine) { S.cine = false; if (g.cineT > 0) g.cineT = 0; } } catch (e) {}
    try { const R = S.X && S.X.rift, list = R && R.objs; if (list) for (const o of S.objs) { const i = list.indexOf(o); if (i >= 0) list.splice(i, 1); } for (const o of S.objs) o.draw = null; S.objs.length = 0; } catch (e) {}
    try { if (m) { m.ownBar = null; m.goalFn = null; m.guardFn = null; } } catch (e) {}
  }
  function stop() { if (!S) return; const s = S; try { cleanup(); } catch (e) {} try { const g = s.g, m = s.m; if (m && !m.dead) m.dead = true; if (g && g.boss === m) g.boss = null; } catch (e) {} S = null; }
  function warm() { try { const G = GLJ(); if (G && G.warm) G.warm('gate'); /* v720 HD */ } catch (e) {} try { const N = NMv(); if (N && N.FGFX) N.FGFX.usable(); } catch (e) {} }
  const active = () => !!S && S.mode !== 'over';
  function goalText() {
    if (!S) return ''; if (S.mode === 'dead' || S.mode === 'over') return 'The World Serpent sinks'; if (S.mode === 'intro') return 'Jörmungandr rises';
    const n = max(0, Math.ceil(S.m.hp / (S.m.maxhp / TUNE.bars) - 1e-9)), tl = S.tel ? ` · ${NAMES[S.tel.kind]}: leave the light!` : '';
    return `Jörmungandr · ${n} bar${n === 1 ? '' : 's'} · Phase ${ROMAN[S.phase]}${tl}`;
  }
  const goal = () => (S ? goalText() : '');
  const objectives = () => [];
  const hideHud = () => false;
  // the camera: the pet, drawn a third of the way toward the serpent, so the boss stays on screen
  const CAMV = { x: 0, y: 0, k: 0.35 };
  const cam = () => { if (!S || S.mode === 'over' || S.mode === 'intro' && S.introT < 0.5) return null; const me = S.me, a = S.a, w = S.mode === 'dead' ? 0.5 : 0.33; CAMV.x = lerp(me.x, a.x, w); CAMV.y = lerp(me.y, a.y - 1, w); return CAMV; };

  /* ================= drawing ================= */
  function safe(c, f) { if (!S || S.mode === 'over') return; c.save(); try { f(c); } catch (e) { if (!S.drawErr) { S.drawErr = 1; try { console.warn('Jormungandr boss draw: ' + (e && e.message || e)); } catch (e2) {} } } c.restore(); }
  const sx = x => S.X.sx(x), sy = y => S.X.sy(y), Tz = () => S.X.Tz();
  // a lit disc on the floor (a true circle in tiles, the hit volume's own): a soft fill, a bright rim, and a sweep of light round it
  /* (v532) the telegraphs on the painter: the same exact reach as the 2D ones (the disc's rim and the wedge's edges and arc sit on the hit
     area itself), dressed as water: caustic light inside the disc, waves flowing in, a bright double rim with glints running round it, the
     closing ring; the wedge filled with light that brightens towards its reach, its edges and arc as bright water lines, and pressure
     waves running out through it. The 2D versions stay for when the painter cannot draw (and lowFx thins the GPU ones) */
  let TQ = null;
  const lowF = () => !!(typeof st !== 'undefined' && st && st.lowFx);
  const fgU = () => { try { const N = NMv(); return N && N.FGFX && N.FGFX.usable() ? N.FGFX : null; } catch (e) { return null; } };
  function gDisc(Q, x, y, r, u, col, ring) {
    const T = Tz(), X0 = sx(x), Y0 = sy(y), R = r * T, a = 0.5 + 0.5 * sin(S.t * 10), lo = lowF(), sd = (x * 7.3 + y * 3.1) % 40, w = max(1.6, T * 0.075);
    if (!(R > 1)) return;
    if (!ring) { if (!lo) Q.caustic(X0, Y0, R, col, 0.2 + 0.22 * u, sd + S.t * 0.35, 1); Q.glow(X0, Y0, R, col, 0.12 + 0.12 * u, 1);
      if (!lo) for (let i = 0; i < 2; i++) { const v = (S.t * 0.55 + i * 0.5) % 1; Q.ring(X0, Y0, R * (1 - 0.8 * v), COL.pale, 0.24 * u * sin(PI * v), max(1, T * 0.035), 1); } }
    Q.ring(X0, Y0, R, col, 0.5 + 0.4 * a * u, w, 1); Q.ring(X0, Y0, R, '#FFFFFF', 0.2 + 0.35 * u, max(1, T * 0.025), 1);
    if (u < 1) Q.ring(X0, Y0, R * (1.6 - 0.6 * u), COL.white, 0.55, max(1, T * 0.04), 1);
    if (!lo) for (let i = 0; i < 4; i++) { const an = S.t * 1.3 + i * TAU / 4 + sd; Q.star(X0 + cos(an) * R, Y0 + sin(an) * R, T * (0.2 + 0.1 * a), 0.5 * (0.4 + 0.6 * u), '#FFFFFF'); }
  }
  function gWedge(Q, c, x, y, th, half, len, u) {
    const T = Tz(), X0 = sx(x), Y0 = sy(y), L = len * T, lo = lowF(), e0 = th - half, e1 = th + half, w = max(1.2, T * 0.05); if (!(L > 2)) return;
    c.globalCompositeOperation = 'lighter'; const gr = c.createRadialGradient(X0, Y0, 0, X0, Y0, L); gr.addColorStop(0, 'rgba(95,212,255,0)'); gr.addColorStop(0.4, `rgba(95,212,255,${0.07 + 0.07 * u})`); gr.addColorStop(1, `rgba(191,239,255,${0.15 + 0.15 * u})`);
    c.fillStyle = gr; c.beginPath(); c.moveTo(X0, Y0); c.arc(X0, Y0, L, e0, e1); c.closePath(); c.fill(); c.globalCompositeOperation = 'source-over';
    for (const e of [e0, e1]) Q.rbeam(X0, Y0, X0 + cos(e) * L, Y0 + sin(e) * L, w, COL.pale, 0.55 + 0.35 * u, 0.2, 1);
    const n = lo ? 8 : 16; for (let i = 0; i < n; i++) { const a0 = e0 + (e1 - e0) * i / n, a1 = e0 + (e1 - e0) * (i + 1) / n; Q.rbeam(X0 + cos(a0) * L, Y0 + sin(a0) * L, X0 + cos(a1) * L, Y0 + sin(a1) * L, w * 1.2, COL.pale, 0.6 + 0.35 * u, 1, 1); }
    if (!lo) { for (let k = 0; k < 3; k++) { const v = (S.t * 0.9 + k / 3) % 1, rr = L * (0.15 + 0.85 * v), al = 0.4 * u * sin(PI * v), m = 10;
        for (let i = 0; i < m; i++) { const a0 = e0 + (e1 - e0) * i / m, a1 = e0 + (e1 - e0) * (i + 1) / m; Q.rbeam(X0 + cos(a0) * rr, Y0 + sin(a0) * rr, X0 + cos(a1) * rr, Y0 + sin(a1) * rr, w * 0.8, COL.cyan, al, 1, 1); } }
      for (const e of [e0, e1]) Q.star(X0 + cos(e) * L, Y0 + sin(e) * L, T * 0.32, 0.6 * u, '#FFFFFF'); }
  }
  /* v720 HD: his warnings are one soft red without an outline, as everywhere (LEVI_WARN, 35c, plain 2D); `__HD = 0`: the old lit marks. The areas are the same */
  const LW = () => (typeof LEVI_WARN !== 'undefined' && LEVI_WARN && (typeof window === 'undefined' || window.__HD !== 0) ? LEVI_WARN : null);
  function litDisc(c, x, y, r, u, col, ring) {
    { const w = LW(); if (w) { w.disc(x, y, r, u, 0, ring ? 0.62 : 1); return; } }
    if (TQ) { gDisc(TQ, x, y, r, u, col, ring); return; }
    const T = Tz(), X0 = sx(x), Y0 = sy(y), R = r * T, a = 0.5 + 0.5 * sin(S.t * 10);
    c.globalCompositeOperation = 'lighter';
    if (!ring) { c.globalAlpha = 0.10 + 0.10 * u; c.fillStyle = col; c.beginPath(); c.arc(X0, Y0, R, 0, TAU); c.fill(); }
    c.globalAlpha = 0.45 + 0.4 * a * u; c.strokeStyle = col; c.lineWidth = max(1.5, T * 0.07); c.beginPath(); c.arc(X0, Y0, R, 0, TAU); c.stroke();
    // the closing ring: how long until it lands
    if (u < 1) { c.globalAlpha = 0.6; c.lineWidth = max(1, T * 0.04); c.strokeStyle = COL.white; c.beginPath(); c.arc(X0, Y0, R * (1.6 - 0.6 * u), 0, TAU); c.stroke(); }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  }
  function litWedge(c, x, y, th, half, len, u) {
    { const w = LW(); if (w) { w.sector(x, y, len, th - half, half * 2, 0, 0, 1, u); return; } }
    if (TQ) { gWedge(TQ, c, x, y, th, half, len, u); return; }
    const T = Tz(), X0 = sx(x), Y0 = sy(y), L = len * T; c.globalCompositeOperation = 'lighter';
    c.globalAlpha = 0.10 + 0.12 * u; c.fillStyle = COL.cyan; c.beginPath(); c.moveTo(X0, Y0); c.arc(X0, Y0, L, th - half, th + half); c.closePath(); c.fill();
    c.globalAlpha = 0.55 + 0.35 * sin(S.t * 12) * u; c.strokeStyle = COL.pale; c.lineWidth = max(1.2, T * 0.05); c.stroke();
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  }
  // the telegraphs: the lit point while it is aimed, then each power's own reach until it lands
  function drawTells(c) { drawTells_(c); const w = LW(); if (w && w.n) { if (TQ) { const F = fgU(); if (F) F.flush(c); } w.flush(c, sx, sy, Tz()); if (TQ) { const F = fgU(); if (F) TQ = F.begin(c, null); } } }
  function drawTells_(c) {
    const T0 = S.tel; if (T0) { const u = cl(T0.t / T0.dur), r = T0.kind === 'lance' ? 1.2 : T0.kind === 'bind' ? bindR() + 0.3 : T0.kind === 'curr' ? currR() + 0.6 : 3.0; litDisc(c, T0.x, T0.y, r, u, T0.kind === 'lance' ? COL.pale : COL.cyan); return; }
    const J = ab(), A = J && J.act; const C = JORM_MOVES.CFG;
    if (A) {
      if (A.kind === 'lance') { const n = A.n || 3, tEnd = C.lance.wind + n * (C.lance.sweep + C.lance.gap) - C.lance.gap, tx = A.tx, ty = A.ty;
        if (A.t < tEnd) { const hx = J.hx, hy = J.hy, d = hypot(tx - hx, ty - hy); litWedge(c, hx, hy, atan2(ty - hy, tx - hx), C.lance.arc + 0.12, min(C.lance.reach, d + 1.3) + 0.6, A.t < C.lance.wind ? cl(A.t / C.lance.wind) : 1); }
        if (A.k >= 3 && A.t > tEnd - 1.2 && A.t < tEnd + 0.45) litDisc(c, tx, ty, C.lance.convR, cl((A.t - (tEnd - 1.2)) / 1.65), COL.gold); }
      else if (A.kind === 'del' && A.G) { const last = A.G[A.G.length - 1]; for (const q of A.G) litDisc(c, q.x, q.y, C.del.R + C.del.w + 0.3, 1, COL.cyan, true); if (A.k >= 3 && last) { const tE = C.del.fold + A.n * C.del.sweep; if (A.t > tE - 1.2 && A.t < tE + 0.8) litDisc(c, last.x, last.y, C.del.detR, cl((A.t - (tE - 1.2)) / 2), COL.gold); } }
      else if (A.kind === 'bind') { if (A.t < (A.tB || 3) + C.bind.imp) litDisc(c, A.cx, A.cy, A.R + 0.2, cl(A.t / (C.bind.rise + C.bind.form)), COL.cyan); }
      else if (A.kind === 'curr' && A.cx != null && A.t < C.curr.cast) litDisc(c, A.cx, A.cy, currR() + 0.6, cl(A.t / C.curr.cast), COL.cyan);
    }
    const V = S.JR && S.JR.vortex; if (V && V.a === S.a) { const left = V.dur - V.t; if (left < 1.4) litDisc(c, V.x, V.y, C.curr.burstR[(V.k || 3) - 1], cl(1 - left / 1.4), COL.gold); else litDisc(c, V.x, V.y, V.R + 0.6, 1, COL.cyan, true); }
  }
  const bindR = () => JORM_MOVES.CFG.bind.R[2], currR = () => JORM_MOVES.CFG.curr.R[2];
  function drawGroundLayer(c) { if (S.JR) { try { S.JR.drawGround(c); } catch (e) {} } if (S.mode === 'fight' || S.mode === 'trans') { const F = fgU(); if (F) { try { F.flush(c); TQ = F.begin(c, null); drawTells(c); if (S.vol) S.vol.drawGround(TQ, sx, sy, Tz(), lowF()); } finally { TQ = null; try { F.flush(c); F.begin(c, null); } catch (e) {} } } else drawTells(c); } }
  function drawBodyLayer(c) {
    const a = S.a; if (!(a.alpha > 0.01)) return; const T = Tz(), X0 = sx(a.x), Y0 = sy(a.y), size = T * ANIMA_SIZE[3] * (JORM_MOVES.BIG || 1);
    if (typeof AnimaArt !== 'undefined') AnimaArt.draw(c, 'aquarius', 3, X0, Y0 - T * 0.02, size, a.at, { inst: a, fk: a.face, flip: false, alpha: a.alpha, mv: 0, ph: 0, tile: T });
    if (S.JR) { try { S.JR.drawBodyFx(c, a); } catch (e) {} }
    // its body is struck at the chest: a faint lit ring marks it for the pet
    if (S.mode === 'fight' || S.mode === 'trans') { c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.18 + 0.08 * sin(S.t * 3); c.strokeStyle = COL.cyan; c.lineWidth = max(1, T * 0.04); c.beginPath(); c.arc(X0, Y0, TUNE.bodyR * T, 0, TAU); c.stroke(); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
  }
  function drawSkyLayer(c) { if (S.JR) { try { S.JR.drawFx(c); } catch (e) {} }
    const V = S.vol; if (V && (V.busy || V.orbs.length || V.pops.length)) { const F = fgU(); if (F) { const Q = F.begin(c, null); V.draw(Q, sx, sy, Tz(), lowF()); F.flush(c); } else V.draw2D(c, sx, sy, Tz()); } }   // (v534) the barrage
  function drawHud(c, W) {
    if (S.mode === 'over') return; const m = S.m, bar = m.maxhp / TUNE.bars, left = S.mode === 'dead' ? 0 : max(0, m.hp);
    const n = max(0, Math.ceil(left / bar - 1e-9)), cur = n ? (left - (n - 1) * bar) / bar : 0;
    S.barShow = S.barShow == null ? n - 1 + cur : S.barShow + ((n - 1 + cur) - S.barShow) * 0.06; if (Math.abs(S.barShow - (n - 1 + cur)) > 1.2) S.barShow = n - 1 + cur;
    const bw = min(150, W * 0.38), BP = hudBarPos(W, bw), x0 = BP.x, by = BP.y;
    c.globalAlpha = 0.92; GFX.labelS(c, 'Jörmungandr, The World Serpent', x0 + bw, by - 11, 8, 900, '#FFFFFF', 'rgba(0,0,0,.7)', 3, 'right');
    for (let i = 0; i < 4; i++) { const px = x0 + bw - 26 - (3 - i) * 8; c.fillStyle = i < S.phase ? (i === 3 ? COL.gold : COL.cyan) : 'rgba(255,255,255,.25)'; c.beginPath(); c.moveTo(px, by - 3.5); c.lineTo(px + 3, by); c.lineTo(px, by + 3.5); c.lineTo(px - 3, by); c.closePath(); c.fill(); }
    const bh = 5, yb = by + 7, ci = max(0, n - 1), under = n > 1 ? BARCOL[(ci - 1) % BARCOL.length] : null, colNow = BARCOL[ci % BARCOL.length];
    c.fillStyle = 'rgba(0,0,0,.55)'; GFX.rr(c, x0 - 1, yb - 1, bw + 2, bh + 2, 4); c.fill();
    if (under) { c.globalAlpha = 0.55; c.fillStyle = under; GFX.rr(c, x0, yb, bw, bh, 3); c.fill(); c.globalAlpha = 0.92; }
    const showCur = cl(S.barShow - ci); if (showCur > cur) { c.fillStyle = 'rgba(255,255,255,.7)'; GFX.rr(c, x0, yb, max(6, bw * showCur), bh, 3); c.fill(); }
    if (cur > 0) { c.fillStyle = colNow; GFX.rr(c, x0, yb, max(6, bw * cur), bh, 3); c.fill(); c.fillStyle = 'rgba(255,255,255,.3)'; GFX.rr(c, x0, yb, max(6, bw * cur), bh * 0.4, 2); c.fill(); }
    GFX.labelS(c, `×${n}`, x0 + bw, by, 9, 900, '#FFFFFF', 'rgba(0,0,0,.7)', 3, 'right');
    const J = ab(); if (J && J.sov && S.mode !== 'dead') GFX.labelS(c, 'OCEAN SOVEREIGNTY', x0 + bw, yb + bh + 9, 6.5, 800, COL.gold, 'rgba(0,0,0,.75)', 2.5, 'right');
    if (S.tel) GFX.labelS(c, NAMES[S.tel.kind].toUpperCase(), W / 2, by + 30, 8, 900, COL.warn, 'rgba(0,0,0,.7)', 3, 'center');
    if (S.mode === 'dead' && S.dead.t > DEF.text) { c.globalAlpha = sstep(DEF.text, DEF.text + 0.6, S.dead.t); GFX.labelS(c, S.dead.first === false ? 'TRIAL COMPLETE' : 'LEGENDARY ANIMA UNLOCKED', W / 2, S.X.H() * 0.36, 13, 900, COL.gold, 'rgba(0,0,0,.75)', 4, 'center'); }
    c.globalAlpha = 1;
  }

  /* ---- for the harness ---- */
  const test = {
    get S() { return S; }, realK: () => (S ? realK() : 0),
    skipIntro() { if (S && S.mode === 'intro') S.introT = TUNE.intro - 0.01; },
    setK(k) { if (!S) return; S.m.hp = max(1, S.m.maxhp * k); S.lastM = S.m.hp; },
    // (is (x, y) lit now, or inside a power that lands within lead s: for the bots)
    danger(x, y) { if (!S) return false; const T0 = S.tel; if (T0) { const r = T0.kind === 'lance' ? 1.2 : T0.kind === 'bind' ? bindR() + 0.3 : T0.kind === 'curr' ? currR() + 0.6 : 3.0; if (hypot(x - T0.x, y - T0.y) < r + 1.4) return true; }
      const J = ab(), A = J && J.act; if (A) { const px = A.tx != null ? A.tx : A.cx != null ? A.cx : A.G && A.G[0] ? A.G[0].x : null, py = A.ty != null ? A.ty : A.cy != null ? A.cy : A.G && A.G[0] ? A.G[0].y : null; if (px != null && hypot(x - px, y - py) < 4.6) return true;
        if (A.kind === 'lance' && hypot(x - J.hx, y - J.hy) < 9) { const th = atan2(A.ty - J.hy, A.tx - J.hx), b = atan2(y - J.hy, x - J.hx); let d = Math.abs(b - th) % TAU; if (d > PI) d = TAU - d; if (d < 0.9) return true; } }
      const V = S.JR && S.JR.vortex; if (V && hypot(x - V.x, y - V.y) < 4.2) return true; return false; },
  };
  /* v720 HD: the new body behind the gate's loading screen */ function preload() { const G = GLJ(); if (!G || !G.hd) return [() => warm()]; const L = G.jobs('gate').map(j => () => { try { j(); } catch (e) {} }); L[0](); return L.slice(1).concat(() => warm()); }
  return { begin, update, stop, active, attach, warm, preload, floor: () => null, drawGround() {}, drawOver() {}, cam, goal, objectives, hideHud, onBossDeath, TUNE, test };
})();
if (typeof self !== 'undefined') self.AQUARIUS_BOSS = AQUARIUS_BOSS;
