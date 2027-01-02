/* ---------- v530 VG: VIRGO_BOSS: Gabriel, The Sacred Oracle (the Virgo Gate's boss, 20zc) ----------
   An ordinary gate boss with GEMINI_BOSS's contract: begin(X, H, self, A), update(dt), drawGround / drawOver, cam(), goal(), hideHud(),
   onBossDeath(m), active(), stop(), warm(), attach(X), floor, TUNE, test. One health bar (36 stacked bars), three phases, a great
   judgement (Eden Reborn) twice, a defeat cinematic; X.winStage() completes the gate. The body is the Anima's own model
   (GABRIEL_GL, 02f8: Eden Incarnate, its petals, wings, halo, heart and bound oracle) posed here, its moves (20g7) turned on the pet:
     PHASE I   THE BOUND SERAPH (100-66%)   Harvest Halo (petal blades along drawn lanes), Thresher of Stars (spears, then a heart wave)
     PHASE II  THE HEART OF MERCY (66-33%)  + Sanctuary Weave (a cage of light closing on the pet), Bloom of Mercy (crystal hearts that
                                            heal it if they reach it: break them)
     PHASE III EDEN INCARNATE (33-0%)       faster; + the Crystal Heart (blades converge into a heart that bursts)
     EDEN REBORN at 33% and 12%: Gabriel rises over the sanctum's heart; the floor's eight petals burst in turn, two always spared and the
     spared pair moving one petal round each wave; after it, Gabriel falls to the floor exposed (damage taken x1.5 for a few seconds).
   Every blow is told by light only, and hits exactly what is drawn: a lane is a curve of width 2 x blade.r, a disc a circle, a wave a
   ring of width 2 x ring.w (a ground wave: a jump clears it), a cage its circle, a petal its pie slice. Damage goes through the engine's
   hurtPet (defence, guards, dodges). window.__VG_NOBOSS = 1: the gate wins without a fight (20zc); __VG_GL = 0: no GPU painting. */
const VIRGO_BOSS = (() => {
  const TAU = Math.PI * 2, PI = Math.PI, cl = u => (u < 0 ? 0 : u > 1 ? 1 : u), lerp = (a, b, u) => a + (b - a) * u;
  const sstep = (a, b, x) => { const u = cl((x - a) / (b - a)); return u * u * (3 - 2 * u); };
  const angD = (a, b) => { let d = (a - b) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };
  const W0 = typeof window !== 'undefined' ? window : {};
  const lowFx = () => !!(typeof st !== 'undefined' && st && st.lowFx);
  const LQ = () => (lowFx() ? 0.5 : 1);
  const GLR = () => (typeof GABRIEL_GL !== 'undefined' ? GABRIEL_GL : null);
  const FXP = () => (typeof GABRIEL_MOVES !== 'undefined' && GABRIEL_MOVES.FXP) || null;
  const NMv = () => (typeof NIDHOGG_MOVES !== 'undefined' ? NIDHOGG_MOVES : (typeof self !== 'undefined' ? self.NIDHOGG_MOVES : null));
  const gpu = () => { try { const N = NMv(); return !!(N && N.FGFX && N.FGFX.usable()) && W0.__VG_GL !== 0 && W0.__DUN_GL !== 0; } catch (e) { return false; } };
  const glOn = () => { const G = GLR(); try { return !!(G && G.ok()) && W0.__VG_GL !== 0; } catch (e) { return false; } };
  const COL = { pink: '#FF6FB5', rose: '#FF9BD2', blush: '#FFD3EA', mag: '#FF2E9A', gold: '#FFC86B', pearl: '#FFF4FA', white: '#FFFFFF', warn: '#FFE6F2', violet: '#C9A8FF' };
  const hexA = (h, a) => { const n = parseInt(String(h).slice(1, 7), 16) || 0; return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; };

  /* ================= the tuning =================
     The Gemini Gate's boss (level 40) is the reference: 2,640,000 health in 36 bars, a unit blow of 192 (both set by the user's own
     "far too easy" report, v469b). The Virgo Gate opens after Rift 07 (level 70). Health scales with the pet's attack and the unit
     blow with the pet's health between those levels, as measured in the sim (tests: the pet's ST at level 40 and 70), so the fight
     lasts about as long and a blow costs about the same share of the pet's health as Raziel's: hp and dmg below (see the report).
     Blows in units of dmg: blade 1.0, spear 1.6, heart wave 1.1, cage 2.2, crystal heart 1.8, an Eden petal 2.0. */
  const TUNE = {
    hp: 4400000, bars: 36, dmg: 632,   // (v535: doubled at the user's word, every blow and orb x2; was 316) (measured: the pet at level 40 has 560 health, 72 attack; at 70, 920 and 120: 2640000 x 120/72, 192 x 920/560)
    size: 4.8, bodyR: 1.5, keep: 4.6, spd: [1.2, 1.4, 1.75], fly: 0.55,
    intro: 6.6, idle: [1.7, 1.4, 1.1], dmgK: [1, 1, 1.1, 1.2], trans: 2.0,
    phaseAt: [1, 1, 0.66, 0.33],
    blade: { tell: 0.95, fly: 0.85, r: 0.6, k: 1.0, n: [5, 5, 7], spread: 2.3, stag: 0.1 },
    spear: { tell: 1.2, R: 1.4, k: 1.6, n: [3, 3, 4], stag: 0.45 },
    ring: { r1: 4.2, w: 0.55, act: 0.9, k: 1.1 },
    cage: { R: 2.6, tell: 2.0, act: 0.3, k: 2.2, chill: 2.0 },
    bloom: { n: 4, fly: 6.5, heal: 0.015, hpBar: 0.25, r0: 7.0 },
    heart: { n: 7, tell: 1.6, fly: 0.6, R: 2.4, k: 1.8, burst: 0.7 },
    eden: { at: [0.33, 0.12], tell: [[2.4, 1.7, 1.7], [2.1, 1.45, 1.45, 1.45]], act: 0.35, k: 2.0, rise: 1.6, expose: 4.0, expK: 1.5 },
    heal: 0.04, healCd: 1.4,
    volley: { every: 10, tell: 0.75, dur: 4.0, k: 0.55, oz: 2.4 },   // (v534) the pink energy-ball barrage (20t9): every 10 s of fight (v535), 4 s of orbs to dodge; an orb 0.55 units
  };
  const PHN = [null, 'The Bound Seraph', 'The Heart of Mercy', 'Eden Incarnate'];
  const ROMAN = [null, 'I', 'II', 'III'];
  const MOVES = [null, ['halo', 'thresher'], ['halo', 'thresher', 'weave', 'bloom'], ['halo', 'thresher', 'weave', 'heart', 'bloom']];
  let S = null;
  const VIEW = { X: null };
  try { if (typeof BEL !== 'undefined' && BEL && Array.isArray(BEL.onRelease)) BEL.onRelease.push(() => { if (S) stop(); VIEW.X = null; }); } catch (e) {}
  const AR = { cx: 22, cy: 13.5, R: 10.5, inside: null };
  function attach(X) { VIEW.X = X || null; }

  function begin(X, H, self, A) {
    if (S) stop();
    const g = X.g, me = X.me; A = A || {}; VIEW.X = X;
    AR.cx = A.cx != null ? A.cx : me.x; AR.cy = A.cy != null ? A.cy : me.y - 8; AR.R = Math.max(7, Math.min(13, A.r || 10.5)); AR.inside = typeof A.inside === 'function' ? A.inside : null;
    if (W0.__VG_NOBOSS === 1) { X.banner('THE SACRED ORACLE', 'Skipped (test)', COL.pink, 1.5, true); X.after(1.0, () => { try { X.winStage(); } catch (e) {} }); return null; }
    const hp = TUNE.hp, home = { x: AR.cx, y: AR.cy - 2.5 };
    const m = { type: 'boss', boss: 'vggabriel', fiend: 'vggabriel', vgBoss: true, bk: { id: 'vggabriel', name: 'Gabriel', title: 'The Sacred Oracle', ai: 'vggabriel', spd: 1 }, mini: false, lesser: false, bname: 'Gabriel',
      x: home.x, y: home.y, r: TUNE.bodyR, hp, maxhp: hp, spd: 1, dmg: TUNE.dmg, xp: 500, color: '#FFD3EA', glow: COL.pink, aggro: true, act: 'enter', actT: 0, phase: 1, cd: 9, z: 0, t: 0, flash: 0, burn: 0, burnD: 0, venom: 0, venomT: 0,
      chill: 0, freeze: 0, stun: 0, kbx: 0, kby: 0, atkCd: 0, mv: 2, hitSq: 0, ph: 0, wob: 0, face: 1, step: 0, flank: 0, still: true, landed: true, noTouch: true };
    const G = GLR(); let P = {}; try { P = G && G.idle ? G.idle(7, 0) : {}; } catch (e) { P = {}; }
    P.evo = 7; P.enter = 0; P.fly = TUNE.fly; P.orHandL = { open: 0, g: 'rest' }; P.orHandR = { open: 0, g: 'rest' }; P.orHead = P.orHead || { yaw: 0, pitch: 0, roll: 0 }; P.orTorso = P.orTorso || { lean: 0, twist: 0, bend: 0 };
    S = { X, H, self, g, me, m, A, P, face0: P.face != null ? P.face : PI / 2, mode: 'intro', t: 0, introT: 0, phase: 1, dmgK: 1, act: null, haz: [], parts: [], fx: [], objs: [], idleT: 2.0, last: '', lastM: hp, lastG: null,
      eden: null, edenN: 0, vuln: null, trans: null, dead: null, healAcc: 0, healCd: 0, cine: false,
      B: { at: 0, fly: TUNE.fly, flyT: TUNE.fly, face: P.face != null ? P.face : PI / 2, pose: 'rest', poseT: 0, cast: 0, cry: 0, glow: 0, obs: 1, A: null, vx: 0, vy: 0, orb: Math.random() * TAU },
      stat: { t0: g.t, dmgIn: 0, hits: {}, eden: [], phaseAt: {}, healed: 0, broke: 0, arrived: 0 } };
    S.vol = typeof ORB_VOLLEY !== 'undefined' ? ORB_VOLLEY.create({ pal: 'pink', k: TUNE.volley.k, tell: TUNE.volley.tell, dur: TUNE.volley.dur, every: TUNE.volley.every }) : null;   // (v534)
    X.mons.push(m); g.boss = m; g.bossShow = null; g.shownBoss = true; g.bossIntro = TUNE.intro;
    m.ownBar = (c, W) => safeHud(c, W); m.goalFn = () => goalText(); m.guardFn = (mm, o) => guard(mm, o);
    if (H && H.obj) {
      S.objs.push(H.obj({ x: m.x, y: m.y, dy: -1e5, kind: 'vgbGround', r: 0, label: '', draw: c => safeDraw(c, drawGroundLayer) }));
      S.objs.push(H.obj({ x: m.x, y: m.y, dy: 0.25, kind: 'vgbBody', r: 0, label: '', draw: c => safeDraw(c, drawBodyLayer) }));
      S.objs.push(H.obj({ x: m.x, y: m.y, dy: 1e5, kind: 'vgbSky', r: 0, label: '', draw: c => safeDraw(c, drawSkyLayer) }));
    }
    sfx('hum'); note(65.4, 3.0, 'sine', 0.2); note(98, 3.0, 'sine', 0.1, null, 0.4);
    try { if (G && glOn()) G.warm(); } catch (e) {}
    return m;
  }
  const sfx = (k, ...a) => { const s = S && S.X.sfx; if (s && s[k]) try { s[k](...a); } catch (e) {} };
  const note = (f, d, ty, v, f1, dl) => { try { const s = S && S.X.sfx; if (s && s.note) s.note(f, d, ty, v, f1, dl); } catch (e) {} };
  const cue = {
    bell: k => { note(1318 * (k || 1), 0.7, 'sine', 0.05); note(1976 * (k || 1), 0.6, 'sine', 0.03, null, 0.07); note(2637 * (k || 1), 0.5, 'triangle', 0.015, null, 0.14); },
    choir: () => { [523, 659, 784].forEach((f, i) => note(f, 1.4, 'sine', 0.04, null, i * 0.05)); },
    tell: () => { note(1568, 0.25, 'sine', 0.04); note(2093, 0.25, 'sine', 0.025, null, 0.06); },
    strike: () => { note(196, 0.4, 'triangle', 0.08, 98); sfx('crash'); },
    cry: () => { note(1760, 0.9, 'sawtooth', 0.03, 2349); note(880, 1.1, 'triangle', 0.05, 1175, 0.05); sfx('whoosh'); },
    pass: () => { [523, 659, 784, 1047].forEach((f, i) => note(f, 0.5, 'sine', 0.06, null, i * 0.09)); },
  };
  const U = () => S.m.dmg * S.dmgK;
  function hurt(k, src, o) { const me = S.me, before = me.hp; let ok = false; try { ok = S.X.hurtPet(U() * k, S.m, o || {}); } catch (e) { ok = false; } if (ok) { S.stat.dmgIn += Math.max(0, before - me.hp); S.stat.hits[src] = (S.stat.hits[src] || 0) + 1; } return ok; }
  const inA = (x, y, mg) => { const d = Math.hypot(x - AR.cx, y - AR.cy); return d < AR.R - (mg || 0) && (!AR.inside || AR.inside(x, y)); };
  const clampA = (p, mg) => { const dx = p.x - AR.cx, dy = p.y - AR.cy, d = Math.hypot(dx, dy), lim = AR.R - (mg || 1); if (d > lim) { p.x = AR.cx + dx / d * lim; p.y = AR.cy + dy / d * lim; } if (p.y > AR.cy + AR.R - 2.5) p.y = AR.cy + AR.R - 2.5; return p; };

  /* ================= the step ================= */
  function update(dt) {
    if (!S) return; const g = S.g; if (S.lastG === g.t) return; S.lastG = g.t;
    dt = Math.min(0.25, Math.max(0, dt || 0)); const m = S.m;
    const held = g.stopT > 0 || (g.cineT > 0 && !S.cine) || g.hitStop > 0, da = held ? 0 : dt;
    S.t += da; S.B.at += dt;
    if (S.mode !== 'over' && m.dead && S.mode !== 'dead') { if (S.mode === 'intro') { m.dead = false; m.hp = Math.max(1, S.lastM || 1); } else startDefeat(); }
    // exposed: every blow that lands counts expK times; the healing drops as Raziel's (a share of a bar dealt)
    const took = Math.max(0, S.lastM - m.hp);
    if (took > 0 && S.vuln && S.mode !== 'dead') { m.hp = Math.max(1, m.hp - took * (TUNE.eden.expK - 1)); }
    if (S.mode === 'intro') introTick(da);
    else if (S.mode === 'fight') fightTick(da);
    else if (S.mode === 'trans') transTick(da);
    else if (S.mode === 'eden') edenTick(da);
    else if (S.mode === 'dead') deadTick(dt);
    if (!S || S.mode === 'over') return;
    if (S.mode === 'intro' && m.hp < S.lastM) m.hp = S.lastM;
    if (S.mode !== 'intro' && S.mode !== 'dead') { S.healAcc += took; S.healCd -= da;
      if (S.healAcc > m.maxhp / TUNE.bars * TUNE.heal && S.healCd <= 0) { S.healAcc = 0; S.healCd = TUNE.healCd; const an = Math.random() * TAU; try { S.X.drop('hp', m.x + Math.cos(an) * (m.r + 0.8), m.y + Math.sin(an) * (m.r + 0.8)); } catch (e) {} } }
    S.lastM = m.hp;
    hazTick(da); partTick(da); fxTick(da); moveTick(da); poseTick(dt);
    if (S.vol) S.vol.tick(da, { ox: m.x, oy: m.y, oz: TUNE.volley.oz, me: S.me, hurt: k => hurt(k, 'orb'), cx: AR.cx, cy: AR.cy, R: AR.R });
    for (const o of S.objs) { o.x = m.x; o.y = m.y; }
    if (S.cine) g.cineT = Math.max(g.cineT || 0, 0.05);
  }
  function guard(mm, o) { if (!S || mm !== S.m) return 1; return S.mode === 'intro' || S.mode === 'dead' || S.mode === 'trans' ? 0 : 1; }
  const realK = () => (S ? S.m.hp / S.m.maxhp : 1);
  function say(t, sub, col, dur) { S.X.banner(t, sub || '', col || COL.pink, dur || 2.0, true); }

  function introTick(da) {
    const t0 = S.introT; S.introT += da; const t = S.introT, X = S.X, cross = x => t0 < x && t >= x;
    if (cross(0.3)) { X.banner('THE SANCTUM OF MERCY', 'Something sacred stirs', COL.pink, 2.4, true, true); cue.choir(); }
    if (cross(1.4)) { cue.bell(0.5); X.shake(4, 0.6); }
    if (cross(3.6)) { cue.cry(); S.B.cry = 1; X.flash(0.25, COL.blush); X.shake(10, 0.6); }
    if (cross(4.4)) { X.banner('GABRIEL', 'The Sacred Oracle', COL.white, 2.6, true, true); sfx('crash'); }
    if (t >= TUNE.intro) { S.g.bossIntro = 0; S.m.act = 'fight'; S.mode = 'fight'; S.idleT = 1.2; S.stat.phaseAt[1] = S.t; say('PHASE I', 'Gabriel · ' + PHN[1], COL.pink, 2.0); }
  }

  /* ---- the fight: a rotation of moves, the phase gates, the great judgement at 33% and 12% ---- */
  function fightTick(da) {
    const k = realK(), vd = S.vol && !(S.act && S.act.kind === 'volley') ? S.vol.due(da) : false;   // (v534) the barrage's clock runs through the blows
    const ei = S.edenN; if (ei < TUNE.eden.at.length && k <= TUNE.eden.at[ei] && !S.act) { startEden(); return; }
    if (S.phase === 1 && k <= TUNE.phaseAt[2]) { startTrans(2); return; }
    if (S.vuln) { S.vuln.t += da; if (S.vuln.t >= S.vuln.dur) S.vuln = null; }
    if (S.act) { actTick(S.act, da); return; }
    if (S.vuln) return;
    if (vd) { startAct('volley'); return; }   // (v534) a barrage is due: it waits for the blow in flight, then has the floor to itself
    S.idleT -= da; if (S.idleT <= 0) { const L = MOVES[S.phase]; let kind; do { kind = L[Math.floor(Math.random() * L.length)]; } while (L.length > 1 && kind === S.last); if (kind === 'bloom' && S.parts.length) kind = 'halo'; startAct(kind); }
  }
  function startTrans(ph) { abortAct(); S.haz.length = 0; if (S.vol) S.vol.clear(); S.trans = { t: 0, ph }; S.mode = 'trans'; S.B.cry = 1; cue.cry(); S.X.flash(0.3, COL.blush); S.X.shake(9, 0.6); }
  function transTick(da) { const T = S.trans; T.t += da; if (T.t >= TUNE.trans) { S.phase = T.ph; S.m.phase = T.ph; S.dmgK = TUNE.dmgK[T.ph]; S.trans = null; S.mode = 'fight'; S.idleT = 1.0; S.stat.phaseAt[S.phase] = S.t; say('PHASE ' + ROMAN[S.phase], 'Gabriel · ' + PHN[S.phase], S.phase === 3 ? COL.gold : COL.pink, 2.2); } }
  function abortAct() { S.act = null; S.B.pose = 'rest'; }

  // a hazard: { kind, x, y, t, tell, act, fade, k, done, ... } (time in its own clock; it hits once, inside its window)
  const haz = o => { const h = Object.assign({ t: 0, fade: 0.4, done: false, src: o.kind }, o); S.haz.push(h); return h; };
  function bez(h, u, out) { const v = 1 - u; out.x = v * v * h.x0 + 2 * u * v * h.cx + u * u * h.x1; out.y = v * v * h.y0 + 2 * u * v * h.cy + u * u * h.y1; return out; }
  const TMP = { x: 0, y: 0 };
  function startAct(kind) {
    S.last = kind; const m = S.m, me = S.me, A = { kind, t: 0, n: 0, end: 2 }; S.act = A; const ph = S.phase;
    if (kind === 'halo') { const C = TUNE.blade, n = C.n[ph - 1]; S.B.pose = 'raise2'; cue.bell(1); A.end = C.tell + C.fly + n * C.stag + 0.6;
      const dx = me.x - m.x, dy = me.y - m.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, px = -uy, py = ux;
      for (let i = 0; i < n; i++) { const off = (i - (n - 1) / 2) * C.spread, q = { x: me.x + px * off, y: me.y + py * off }, a0 = Math.atan2(uy, ux) + PI + (i - (n - 1) / 2) * 0.45;
        const x0 = m.x + Math.cos(a0) * 1.8, y0 = m.y - 1.0 + Math.sin(a0) * 1.2, ex = q.x - x0, ey = q.y - y0, L = Math.hypot(ex, ey) || 1, x1 = x0 + ex / L * (L + 4.5), y1 = y0 + ey / L * (L + 4.5), bend = (i % 2 ? 1 : -1) * 1.4;
        haz({ kind: 'blade', x0, y0, x1, y1, cx: (x0 + x1) / 2 - ey / L * bend, cy: (y0 + y1) / 2 + ex / L * bend, t: -i * C.stag, tell: C.tell, act: C.fly, r: C.r, k: C.k, x: q.x, y: q.y, src: 'halo' }); } }
    else if (kind === 'thresher') { const C = TUNE.spear; S.B.pose = 'cast'; A.n = C.n[ph - 1]; A.end = C.tell + TUNE.ring.act + A.n * C.stag + 0.6; A.spawn = 0; cue.bell(0.75); }
    else if (kind === 'weave') { const C = TUNE.cage; S.B.pose = 'pray'; A.n = ph >= 3 ? 2 : 1; A.spawn = 0; A.end = C.tell + C.act + (A.n - 1) * 1.1 + 0.6; cue.choir(); }
    else if (kind === 'bloom') { const C = TUNE.bloom; S.B.pose = 'open'; A.end = 1.2; cue.choir(); const hp = Math.round(TUNE.hp / TUNE.bars * C.hpBar);
      for (let i = 0; i < C.n; i++) { const a = S.B.orb + i * TAU / C.n, p = clampA({ x: m.x + Math.cos(a) * C.r0, y: m.y + Math.sin(a) * C.r0 * 0.8 }, 1.2); const Pt = part(p.x, p.y, 0.55, hp); if (Pt) { Pt.a = a; Pt.r0 = Math.hypot(p.x - m.x, p.y - m.y); Pt.t = 0; Pt.fly = C.fly; } }
      S.X.banner('BLOOM OF MERCY', 'Break the crystal hearts before they reach Gabriel', COL.rose, 2.2, true); }
    else if (kind === 'volley') { const C = TUNE.volley; S.B.pose = 'open'; cue.choir(); cue.bell(1.5); S.vol.start(S.phase); A.end = C.tell + C.dur + 0.5; }
    else if (kind === 'heart') { const C = TUNE.heart; S.B.pose = 'raise2'; cue.bell(1.25); const q = clampA({ x: me.x, y: me.y }, 2.0); A.end = C.tell + C.fly + C.burst + 0.8;
      for (let i = 0; i < C.n; i++) { const a = -PI / 2 + i * TAU / C.n, x0 = AR.cx + Math.cos(a) * (AR.R - 0.6), y0 = AR.cy + Math.sin(a) * (AR.R - 0.6), bend = 1.6 * (i % 2 ? 1 : -1), ex = q.x - x0, ey = q.y - y0, L = Math.hypot(ex, ey) || 1;
        haz({ kind: 'blade', x0, y0, x1: q.x, y1: q.y, cx: (x0 + q.x) / 2 - ey / L * bend, cy: (y0 + q.y) / 2 + ex / L * bend, tell: C.tell, act: C.fly, r: 0.5, k: 1.0, x: q.x, y: q.y, src: 'heart' }); }
      haz({ kind: 'disc', x: q.x, y: q.y, R: C.R, tell: C.tell + C.fly + C.burst, act: 0.25, k: C.k, src: 'heartburst', crystal: 1 }); }
  }
  function actTick(A, da) { A.t += da; const me = S.me;
    if (A.kind === 'thresher') { const C = TUNE.spear; while (A.spawn < A.n && A.t >= A.spawn * C.stag) { const q = clampA({ x: me.x, y: me.y }, 1.0); haz({ kind: 'disc', x: q.x, y: q.y, R: C.R, tell: C.tell, act: 0.22, k: C.k, src: 'spear', spear: 1 });
        haz({ kind: 'ring', x: q.x, y: q.y, r0: C.R, r1: TUNE.ring.r1, w: TUNE.ring.w, tell: C.tell + 0.12, act: TUNE.ring.act, k: TUNE.ring.k, src: 'wave', o: { ground: true } }); A.spawn++; cue.tell(); } }
    if (A.kind === 'weave') { const C = TUNE.cage; while (A.spawn < A.n && A.t >= A.spawn * 1.1) { const q = clampA({ x: me.x, y: me.y }, 1.0); haz({ kind: 'cage', x: q.x, y: q.y, R: C.R, tell: C.tell, act: C.act, k: C.k, src: 'cage' }); A.spawn++; } }
    S.B.cast = Math.min(1, A.t / 0.5);
    if (A.t >= A.end) { S.act = null; S.B.pose = 'rest'; S.B.cast = 0; S.idleT = TUNE.idle[S.phase - 1] * (0.8 + Math.random() * 0.4); } }

  function hazTick(da) {
    const me = S.me, pr = (me.r || 0.3) * 0.5;
    for (let i = S.haz.length - 1; i >= 0; i--) { const h = S.haz[i], t0 = h.t; h.t += da; const on = h.t >= h.tell && h.t <= h.tell + h.act;
      if (t0 < h.tell && h.t >= h.tell) { S.B.kick = 1; S.B.kickT = S.B.at; onStrike(h); } if (t0 < h.tell && h.t >= h.tell) { if (h.kind === 'disc' || h.kind === 'cage' || h.kind === 'sector') { cue.strike(); S.X.shake(h.kind === 'sector' ? 8 : 5, 0.3); } }
      if (on && !h.done && !me.dead) { let hit = false;
        if (h.kind === 'blade') { bez(h, cl((h.t - h.tell) / h.act), TMP); h.bx = TMP.x; h.by = TMP.y; hit = Math.hypot(me.x - TMP.x, me.y - TMP.y) < h.r + pr; }
        else if (h.kind === 'disc' || h.kind === 'cage') hit = Math.hypot(me.x - h.x, me.y - h.y) < h.R + pr;
        else if (h.kind === 'ring') { const r = lerp(h.r0, h.r1, cl((h.t - h.tell) / h.act)); hit = Math.abs(Math.hypot(me.x - h.x, me.y - h.y) - r) < h.w + pr; }
        else if (h.kind === 'sector') hit = inSector(h.mask, me.x, me.y);
        if (hit) { h.done = true; if (hurt(h.k, h.src, h.o) && h.kind === 'cage') me.chill = Math.max(me.chill || 0, TUNE.cage.chill); } }
      if (h.kind === 'blade' && h.t >= h.tell) { bez(h, cl((h.t - h.tell) / h.act), TMP); h.bx = TMP.x; h.by = TMP.y; if (h.t <= h.tell + h.act && da > 0) bladeFx(h, da); }
      if (h.t > h.tell + h.act + h.fade) S.haz.splice(i, 1); }
  }
  // the eight petals of the sanctum's floor: 0 east, clockwise on the screen (2 south, 4 west, 6 north), each 45 degrees
  const secOf = (x, y) => { let a = Math.atan2(y - AR.cy, x - AR.cx); if (a < 0) a += TAU; return Math.floor(((a + PI / 8) % TAU) / (PI / 4)); };
  const inSector = (mask, x, y) => Math.hypot(x - AR.cx, y - AR.cy) < AR.R + 0.5 && !!(mask & (1 << secOf(x, y)));

  /* ---- Eden Reborn: Gabriel rises over the sanctum's heart; the petals burst in waves, a pair always spared, moving one petal round each wave ---- */
  function startEden() {
    abortAct(); S.haz.length = 0; if (S.vol) S.vol.clear(); const C = TUNE.eden, ei = S.edenN, tells = C.tell[ei]; S.edenN++; S.mode = 'eden'; S.B.pose = 'spread'; S.B.cry = 1; cue.cry(); cue.choir();
    const s0 = (secOf(S.me.x, S.me.y) + 3 + (Math.random() < 0.5 ? 0 : 2)) % 8, dir = Math.random() < 0.5 ? 1 : 7;
    const E = { t: 0, waves: [], ei, done: false, endT: 0, hits0: S.stat.dmgIn }; let t = C.rise;
    tells.forEach((tl, w) => { const safe = [(s0 + dir * w) % 8, (s0 + dir * w + 1) % 8]; let mask = 255; for (const s of safe) mask &= ~(1 << s); E.waves.push({ at: t, tell: tl, mask, safe, spawned: false }); t += tl + C.act + 0.1; });
    E.endT = t + 0.3; S.eden = E;
    S.X.banner('EDEN REBORN', 'Stand in the spared petals of light', COL.gold, 2.4, true, true); S.X.shake(8, 1.0);
  }
  function edenTick(da) {
    const E = S.eden, C = TUNE.eden; E.t += da; const m = S.m;
    // Gabriel rises to the heart of the sanctum
    S.B.flyT = 1.0;   // (v531 GP: moveTick steers it there)
    for (const w of E.waves) if (!w.spawned && E.t >= w.at) { w.spawned = true; haz({ kind: 'sector', x: AR.cx, y: AR.cy, mask: w.mask, safe: w.safe, tell: w.tell, act: C.act, k: C.k, src: 'eden' }); cue.tell(); }
    if (E.t >= E.endT) { const clean = S.stat.dmgIn === E.hits0; S.stat.eden.push(clean ? 'clean' : 'hit'); S.eden = null; S.mode = 'fight'; S.B.pose = 'rest'; S.B.flyT = 0.0;
      S.vuln = { t: 0, dur: C.expose }; S.idleT = C.expose + 0.8; cue.pass(); S.X.banner('GABRIEL FALTERS', 'The Oracle is exposed: strike!', COL.white, 2.0, true);
      if (S.phase < 3) { S.phase = 3; S.m.phase = 3; S.dmgK = TUNE.dmgK[3]; S.stat.phaseAt[3] = S.t; S.X.after(C.expose, () => { if (S && S.mode === 'fight') say('PHASE III', 'Gabriel · ' + PHN[3], COL.gold, 2.2); }); }
      else if (S.phase < 2) { S.phase = 2; S.m.phase = 2; } }
  }

  /* ---- Bloom of Mercy's crystal hearts: the engine's passive parts (struck like monsters); one that reaches Gabriel heals it ---- */
  function part(x, y, r, hp) {
    const X = S.X; let m = null; try { m = X.spawnMon('fobj', x, y, { fobj: true, optional: true, aggro: true, still: true, mv: 1, r, hp, maxhp: hp, z: 0, t: 0, invuln: false, xp: 0, vgPart: 1, color: '#FFB8DA' }); } catch (e) { m = null; }
    if (!m) return null; m.x = x; m.y = y; m.hp = m.maxhp = hp; const P = { m, x, y, t: 0, a: 0, r0: 5, fly: 6 }; S.parts.push(P); return P;
  }
  function dropPart(P) { const i = S.parts.indexOf(P); if (i >= 0) S.parts.splice(i, 1); const m = P.m; if (m) { m.dead = true; try { const L = S.X.mons, j = L.indexOf(m); if (j >= 0) L.splice(j, 1); } catch (e) {} } }
  function partTick(da) {
    const bm = S.m;
    for (let i = S.parts.length - 1; i >= 0; i--) { const P = S.parts[i], m = P.m; P.t += da;
      if (!m || m.dead || m.hp <= 0) { S.stat.broke++; try { S.X.sparks(P.x, P.y, COL.rose, 14); } catch (e) {} burst(P.x, P.y, 0.9, 16, 3.5, { hk: 0.6, up: 2.4 }); cue.bell(1.5); dropPart(P); continue; }
      const u = cl(P.t / P.fly), r = P.r0 * (1 - u * u), a = P.a + P.t * 0.5; P.x = bm.x + Math.cos(a) * r; P.y = bm.y + Math.sin(a) * r * 0.8; m.x = P.x; m.y = P.y;
      if (u >= 1) { const n = Math.round(bm.maxhp * TUNE.bloom.heal); bm.hp = Math.min(bm.maxhp, bm.hp + n); S.lastM = bm.hp; S.stat.healed += n; S.stat.arrived++; try { S.X.text(bm.x, bm.y - 3, '+' + n, COL.rose, 14); } catch (e) {} note(784, 0.6, 'sine', 0.05); dropPart(P); } }
  }

  /* ---- (v531 GP) movement: steered, never set. It keeps a velocity and turns it toward where it wants to be (an orbit round the pet whose
     radius breathes, a slow figure-eight drift on top), so every path curves; now and then between blows it swoops round to another side
     (a faster sweep, a shorter radius); while it casts or lies exposed it drifts on the spot instead of freezing; in Eden Reborn it glides
     to the sanctum's heart ---- */
  function moveTick(da) {
    const m = S.m, me = S.me, B = S.B, ph = S.phase, mode = S.mode; if (!(da > 0)) return;
    B.wt = (B.wt || 0) + da; if (B.dir == null) { B.dir = 1; B.o0 = Math.random() * TAU; }
    const w = B.wt, drx = 0.6 * Math.sin(w * 0.53 + B.o0) + 0.2 * Math.sin(w * 1.37), dry = 0.38 * Math.sin(w * 1.06 + B.o0 * 2) + 0.12 * Math.sin(w * 2.1);
    let gx, gy, vmax, acc = 2.0;
    if (mode === 'eden') { gx = AR.cx + drx * 0.3; gy = AR.cy - 0.5 + dry * 0.3; vmax = 4.5; acc = 2.6; B.hold = null; }
    else if (mode === 'intro' || mode === 'dead') { if (!B.home) B.home = { x: m.x, y: m.y }; gx = B.home.x + drx * 0.5; gy = B.home.y + dry * 0.5; vmax = 0.9; acc = 1.5; }
    else {
      const still = (S.act && S.act.kind !== 'bloom') || S.vuln || mode === 'trans';
      if (still) { if (!B.hold) B.hold = { x: m.x, y: m.y }; gx = B.hold.x + drx; gy = B.hold.y + dry; vmax = 1.0; acc = 1.6; }
      else { B.hold = null; B.swT = (B.swT == null ? 3.5 : B.swT) - da;
        if (B.swT <= 0 && !S.act) { if (Math.random() < 0.35) B.dir = -B.dir; B.orbT = B.orb + B.dir * (1.3 + Math.random() * 1.2); B.swT = [7, 5.5, 4.2][ph - 1] * (0.7 + Math.random() * 0.6); B.swoop = 1.8; }
        if (B.orbT != null) { const d = B.orbT - B.orb; B.orb += Math.sign(d) * Math.min(Math.abs(d), da * 1.15); if (Math.abs(d) < 0.04) B.orbT = null; } else B.orb += da * 0.25 * (ph >= 3 ? 1.4 : 1) * B.dir;
        B.swoop = Math.max(0, (B.swoop || 0) - da);
        const R = TUNE.keep * (1 + 0.16 * Math.sin(w * 0.37) + 0.07 * Math.sin(w * 0.91 + 1)) * (B.swoop > 0 ? 0.8 : 1);
        const q = clampA({ x: me.x + Math.cos(B.orb) * R + drx, y: me.y - Math.abs(Math.sin(B.orb)) * R * 0.9 - 0.8 + dry }, 2.0); gx = q.x; gy = q.y;
        vmax = TUNE.spd[ph - 1] * (B.swoop > 0 ? 2.1 : 1.3); }
    }
    const dx = gx - m.x, dy = gy - m.y, d = Math.hypot(dx, dy), want = Math.min(vmax, d * 1.5), k = 1 - Math.exp(-acc * da);
    B.vx += ((d > 0.01 ? dx / d * want : 0) - B.vx) * k; B.vy += ((d > 0.01 ? dy / d * want : 0) - B.vy) * k;
    m.x += B.vx * da; m.y += B.vy * da;
    if (mode === 'fight' || mode === 'trans') { const p = clampA({ x: m.x, y: m.y }, 2.0); m.x = p.x; m.y = p.y; }
    if (!S.vuln && mode !== 'eden' && mode !== 'dead') B.flyT = TUNE.fly;
  }

  /* ---- the pose: GABRIEL_GL's own fields (02f8), set from the fight's state. (v531 GP) As alive as the summoned Anima's (20g7 poseOf):
     its own wingbeat rhythm (quick and strong as a blow winds up, deep while it sweeps, held in a glide, never metronomic), a kick on every
     strike and a damped settle after it, the bank from its turns, the tail on a spring that swings past and back, the head following the
     pet a beat late, the neck and the Oracle breathing, the Oracle leaning with the bank, the ribbons stronger with the motion ---- */
  const bump = (t, a, b, c, d) => sstep(a, b, t) * (1 - sstep(c, d, t)), exk = (r, dt) => 1 - Math.exp(-r * dt);
  const faceTo = (an) => PI / 2 + Math.max(-1.05, Math.min(1.05, angD(an, PI / 2) * 0.6));
  function poseTick(dt) {
    const P = S.P, B = S.B, m = S.m, me = S.me, t = B.at, mode = S.mode, d1 = Math.max(dt, 1e-3);
    B.cry = Math.max(0, B.cry - dt * 0.8);
    const sp = Math.hypot(B.vx, B.vy), hd = Math.atan2(B.vy, B.vx);
    // the beats of a blow: the wind-up before the nearest hazard strikes, the kick as it does, the settle after
    let rem = 9; for (const h of S.haz) { if (h.t < 0 || h.t > h.tell) continue; rem = Math.min(rem, h.tell - h.t); }
    const wuT = mode === 'fight' && S.act ? sstep(0.6, 0.1, rem) : 0; B.wu = (B.wu || 0) + (wuT - (B.wu || 0)) * exk(8, dt); const wu = B.wu;
    B.kick = Math.max(0, (B.kick || 0) - dt * 2.5); B.st = (B.st || 0) + dt; const fo = B.kickT != null ? Math.exp(-(t - B.kickT) * 3.2) * Math.sin((t - B.kickT) * 8) : 0;
    // the turns: the bank, the sideways pull, the tail's spring
    const tr = sp > 0.5 && B.hd != null ? Math.max(-4, Math.min(4, -angD(hd, B.hd) / d1)) : 0; B.trS = (B.trS || 0) + (tr - (B.trS || 0)) * exk(6, dt); if (sp > 0.3) B.hd = hd;
    const bk = Math.max(-1, Math.min(1, B.trS * 0.62 * Math.min(1, sp / 2.5) + 0.12 * Math.sin(t * 0.41))); B.bank = (B.bank || 0) + (bk - (B.bank || 0)) * exk(4, dt);
    const ax = (B.vx - (B.pvx || 0)) / d1; B.pvx = B.vx; B.axs = (B.axs || 0) + (ax - (B.axs || 0)) * exk(6, dt);
    { const tg = Math.max(-1, Math.min(1, -0.7 * B.bank - 0.06 * B.axs)), k2 = Math.min(dt, 0.04); B.tsV = (B.tsV || 0) + (30 * (tg - (B.tsw || 0)) - 5 * (B.tsV || 0)) * k2; B.tsw = (B.tsw || 0) + B.tsV * k2; }
    const bank = Math.max(-1, Math.min(1, B.bank - 0.012 * B.axs));
    // the height: its hover, a slow breathing bob, a dip as a blow winds up and a lift as it strikes; the climb and dive it shows
    const flyW = B.flyT + (B.flyT > 0.2 ? 0.07 * Math.sin(t * 1.1) + 0.04 * Math.sin(t * 2.3 + 1) - 0.08 * wu + 0.1 * Math.max(0, fo) : 0);
    const f0 = B.fly; B.fly += (flyW - B.fly) * Math.min(1, dt * 2.0); const flyV = (B.fly - f0) / d1; B.flyVs = (B.flyVs || 0) + (flyV - (B.flyVs || 0)) * exk(5, dt);
    const air = cl(B.fly / 0.25), speed = air * cl(sp / 3), cruise = air * cl((sp - 1.4) / 2.2) * (1 - cl(B.flyVs * 4));
    B.glT = sp > 2.2 && B.axs * B.vx < 0 ? 1 : 0; B.glS = (B.glS || 0) + (B.glT - (B.glS || 0)) * exk(3, dt); const glide = B.glS * air;
    // the wingbeat: its own phase, quicker winding up and in the later phases, slow and deep sweeping, stilled in a glide; a drift of its rate
    const rv = 1 + 0.08 * Math.sin(B.st * 0.71) + 0.06 * Math.sin(B.st * 1.93 + 1);
    B.ph = (B.ph || 0) + dt * TAU * (0.5 + 0.12 * S.phase + 0.6 * wu + 0.5 * cl(B.flyVs * 3)) * rv * (1 - 0.3 * cruise) * (1 - 0.75 * glide) * (0.4 + 0.6 * air);
    const wingBeat = air * (0.45 + 0.4 * wu + 0.3 * cruise + 0.1 * S.phase) * (1 - glide);
    // where it looks: the pet, a beat late
    const L = B.lk || (B.lk = { x: me.x, y: me.y }), lk2 = exk(3.5, dt); L.x += (me.x - L.x) * lk2; L.y += (me.y - L.y) * lk2;
    const lookA = me.dead ? PI / 2 : Math.atan2(L.y - m.y, L.x - m.x);
    const faceT = sp > 1.6 && !S.act && mode === 'fight' ? PI / 2 + Math.max(-1.1, Math.min(1.1, angD(hd, PI / 2) * 0.55)) * 0.6 + (faceTo(lookA) - PI / 2) * 0.4 : faceTo(lookA);
    B.face += angD(faceT, B.face) * exk(3, dt);
    const enter = mode === 'intro' ? sstep(0.4, 3.4, S.introT) : 1, dis = mode === 'dead' && S.dead ? sstep(DEF.diss, DEF.diss + 3.0, S.dead.t) : 0;
    const exposed = S.vuln ? sstep(0, 0.4, S.vuln.t) * (1 - sstep(S.vuln.dur - 0.5, S.vuln.dur, S.vuln.t)) : 0;
    const pose = mode === 'dead' ? (S.dead.t < DEF.bind ? 'raise2' : 'pray') : mode === 'trans' ? 'spread' : exposed > 0.3 ? 'rest' : B.pose;
    P.t = t; P.evo = 7; P.lowFx = lowFx(); P.face = B.face; P.fly = B.fly * (1 - 0.8 * exposed); P.enter = enter; P.dissolve = dis; P.alpha = 1;
    P.velX = B.vx; P.velY = B.vy; P.speed = speed; P.glide = glide; P.dive = Math.max(-1, Math.min(1, -B.flyVs * 2.2 * air - 0.35 * wu + 0.45 * fo)); P.bank = bank; P.legsFold = null;
    P.orPose = pose; P.orPoseMix = 1; P.orSide = me.x < m.x ? 'L' : 'R';
    P.wingShape = mode === 'eden' ? 'ult' : pose === 'cast' || pose === 'raise2' ? 'attack' : mode === 'dead' && S.dead.t > DEF.fold ? 'heart' : exposed > 0.3 ? 'fold' : 'full';
    P.wing = Math.min(1, 0.86 + 0.1 * air + 0.04 * Math.sin(t * 0.83) + 0.1 * wu); P.beat = 0; P.wingPhase = B.fly > 0.06 ? B.ph : null; P.wingBeat = wingBeat; P.wingKick = B.kick; P.wingPulse = Math.max(0.6 * wu, Math.max(0, fo) * 0.8);
    P.look = L; P.neck = Math.max(0, Math.min(1, 0.45 + 0.08 * Math.sin(t * 1.5 + 1) - 0.18 * wu + 0.25 * Math.min(1, Math.max(0, fo)) + 0.2 * B.cry));
    P.headYaw = 0.1 * Math.sin(t * 0.57) + 0.05 * Math.sin(t * 1.31); P.headPitch = 0.06 * Math.sin(t * 0.77 + 2) - 0.12 * wu;
    P.tailSwish = Math.max(-1, Math.min(1, B.tsw + 0.22 * Math.sin(t * 1.3) + 0.1 * Math.sin(t * 2.9 + 1)));
    P.tailSpread = Math.min(1, 0.35 + 0.35 * B.cast + 0.2 * wu + 0.25 * cl(B.flyVs * 3) - 0.15 * cruise + 0.12 * Math.sin(t * 0.7) + (mode === 'eden' ? 0.4 : 0));
    P.haloSpin = 0.6 + 0.4 * S.phase + (mode === 'eden' ? 2 : 0) + 1.5 * wu; P.haloGlow = 0.4 + 0.2 * S.phase + B.cast * 0.3; P.haloScale = 1 + (mode === 'eden' ? 0.25 : 0);
    P.heartPulse = 0.5 + 0.5 * Math.sin(t * (2.2 + S.phase * 0.6)); P.heartGlow = 0.3 + 0.25 * S.phase; P.orGlow = 0.3 + 0.5 * B.cast + (mode === 'eden' ? 0.5 : 0);
    P.cry = B.cry; P.beakOpen = Math.max(B.cry * 0.8, 0.3 * Math.max(0, fo)); P.orStruggle = exposed + (mode === 'trans' ? 0.6 : 0) + 0.25 * wu;
    P.restraintsOpen = mode === 'dead' ? sstep(DEF.bind - 0.4, DEF.bind + 0.6, S.dead.t) : S.phase >= 3 ? 0.65 : S.phase >= 2 ? 0.3 : 0;
    P.wristOpen = P.restraintsOpen; P.crownOpen = S.phase >= 3 || mode === 'eden' ? 1 : 0.2;
    P.ribbons = Math.min(1, 0.55 + 0.1 * S.phase + 0.3 * speed + 0.2 * Math.abs(bank) + 0.08 * Math.sin(t * 0.9));
    // the Oracle breathes, leans with the bank (swung out as a turn begins, then into it), its head kept level
    const OT = P.orTorso || (P.orTorso = { lean: 0, twist: 0, bend: 0 }), OH = P.orHead || (P.orHead = { yaw: 0, pitch: 0, roll: 0 });
    B.bkS = (B.bkS || 0) + (bank - (B.bkS || 0)) * exk(2.2, dt);
    OT.lean = 0.035 * Math.sin(t * 1.4) - 0.08 * wu + 0.06 * Math.min(1, Math.max(0, fo)) + 0.1 * Math.max(0, P.dive); OT.twist = 0.05 * Math.sin(t * 0.6) + 0.12 * B.bkS; OT.bend = 0.03 * Math.sin(t * 0.9 + 2) + 0.25 * B.bkS + 0.35 * (B.bkS - bank);
    OH.roll = 0.04 * Math.sin(t * 0.8) - 0.3 * bank; OH.yaw = 0.22 * Math.sin(t * 0.37); OH.pitch = 0.08 * Math.sin(t * 0.6) + (pose === 'pray' ? -0.4 : 0);
    if (P.orHandL) { P.orHandL.open = pose === 'rest' ? 0 : 1; P.orHandL.g = pose === 'cast' ? 'cast' : pose === 'pray' ? 'prayer' : pose === 'rest' ? 'rest' : 'open'; }
    if (P.orHandR) { P.orHandR.open = P.orHandL ? P.orHandL.open : 0; P.orHandR.g = P.orHandL ? P.orHandL.g : 'rest'; }
    if (P.petals) for (let i = 0; i < P.petals.length; i++) { const q = P.petals[i]; q.open = mode === 'eden' ? 1 : 0.3 + 0.2 * S.phase + 0.3 * Math.max(0, Math.sin(t * 1.7 - i * 0.52)) * wu; q.glow = 0.3 + 0.2 * S.phase + (mode === 'eden' ? 0.4 : 0) + 0.4 * wu; }
    P.x = m.x; P.y = m.y;
  }

  /* ================= the defeat: the bindings break, the oracle prays, the wings close into a heart, it dissolves into light ================= */
  function onBossDeath(mm) {
    if (!S || mm !== S.m) return false;
    if (S.mode === 'fight' || S.mode === 'eden' || S.mode === 'trans') { startDefeat(); return true; }
    if (S.mode === 'dead') return true; mm.dead = false; mm.hp = Math.max(1, S.lastM || 1); return true;
  }
  const DEF = { cry: 0.5, bind: 1.6, fold: 2.8, diss: 4.4, text: 7.4, win: 10.2 };
  function startDefeat() {
    const m = S.m, X = S.X, g = S.g; if (S.mode === 'dead' || S.mode === 'over') return;
    S.act = null; S.eden = null; S.trans = null; S.vuln = null; S.haz.length = 0; if (S.vol) S.vol.clear(); for (const P of S.parts.slice()) dropPart(P);
    m.dead = false; m.hp = 1; S.mode = 'dead'; S.dead = { t: 0, won: false }; S.cine = true; g.cineT = Math.max(g.cineT || 0, 0.1); m.guardFn = () => 0; S.B.flyT = 0.3;
    X.flash(0.5, '#FFFFFF'); X.shake(14, 0.7); g.hitStop = Math.max(g.hitStop || 0, 0.08); S.stat.wonAt = S.t;
  }
  function deadTick(dt) {
    const D = S.dead, t0 = D.t; D.t += dt; const t = D.t, X = S.X, cross = x => t0 < x && t >= x, m = S.m;
    if (cross(DEF.cry)) { cue.cry(); S.B.cry = 1; X.shake(10, 0.6); }
    if (cross(DEF.bind)) { sfx('crash'); X.flash(0.3, COL.gold); for (let i = 0; i < 4; i++) try { X.sparks(m.x + (i - 1.5), m.y - 2.4, COL.gold, 12); } catch (e) {} }
    if (cross(DEF.fold)) { cue.choir(); }
    if (cross(DEF.diss)) { [392, 494, 587, 784].forEach((f, i) => note(f, 1.6, 'sine', 0.05, null, i * 0.14)); }
    if (cross(DEF.text)) { const done = (() => { try { return typeof gateDone === 'function' && gateDone('library'); } catch (e) { return false; } })(); D.first = !done; X.banner('VIRGO GATE CONQUERED', 'GABRIEL — THE SACRED ORACLE', COL.white, 3.4, true, true); sfx('fanfare'); }
    if (t > DEF.diss && t < DEF.text + 1 && Math.random() < dt * 18 * LQ()) X.part({ kind: 'ember', x: m.x + (Math.random() - 0.5) * 4, y: m.y - Math.random() * 4.5, vx: (Math.random() - 0.5), vy: -1.2 - Math.random(), life: 1.4, max: 1.4, size: 3.2, color: Math.random() < 0.5 ? COL.pink : COL.gold });
    if (t >= DEF.win && !D.won) { D.won = true; const X2 = X; finish(); try { X2.winStage(); } catch (e) {} }
  }
  function finish() { if (!S) return; const m = S.m; cleanup(); try { if (m && !m.dead) { m.hp = 0; m.dead = true; } } catch (e) {} S.mode = 'over'; }
  function cleanup() {
    if (!S) return; const g = S.g, m = S.m;
    try { S.act = null; S.haz.length = 0; S.eden = null; S.vuln = null; if (S.vol) S.vol.clear(); } catch (e) {}
    try { for (const P of S.parts.slice()) dropPart(P); S.parts.length = 0; } catch (e) {}
    try { if (S.me && S.me.chill > 0) S.me.chill = 0; } catch (e) {}
    try { if (S.cine) { S.cine = false; if (g.cineT > 0) g.cineT = 0; } g.zoomP = 1; } catch (e) {}
    try { const R = S.X && S.X.rift, list = R && R.objs; if (list) for (const o of S.objs) { const i = list.indexOf(o); if (i >= 0) list.splice(i, 1); } for (const o of S.objs) o.draw = null; S.objs.length = 0; } catch (e) {}
    try { if (m) { m.ownBar = null; m.goalFn = null; m.guardFn = null; } } catch (e) {}
    try { const G = GLR(); if (G && G.free) G.release('gate'); /* v666 HD: (the new body too) */ } catch (e) {}
  }
  function stop() { if (!S) return; const s = S; try { cleanup(); } catch (e) {} try { const g = s.g, m = s.m; if (m && !m.dead) m.dead = true; if (g && g.boss === m) g.boss = null; } catch (e) {} S = null; }
  const active = () => !!(S && S.mode !== 'over');
  /* v666 HD: Gabriel's new body in short jobs behind the gate's loading screen (the first asks for it now: a slow phone runs out of time before the last) */
  function preload() { const G = GLR(); if (!G || !glOn() || !G.hd) return [() => warm()]; const L = G.jobs('gate').map(j => () => { try { j(); } catch (e) {} }); L[0](); return L.slice(1).concat(() => warm()); }
  function warm() { try { const G = GLR(); if (G && glOn()) { if (G.hd) G.warm('gate'); G.warm(); } } catch (e) {} try { const N = NMv(); if (N && N.FGFX) N.FGFX.usable(); } catch (e) {} }

  /* ================= the camera: the pet always on screen, Gabriel framed; wider for Eden Reborn ================= */
  function camOf() {
    const me = S.me, m = S.m, X = S.X, g = S.g, mode = S.mode;
    const port = X.W() < X.H(), wide = (mode === 'eden' ? 0.56 : mode === 'intro' || mode === 'dead' ? 0.62 : 0.68) * (port ? 0.85 : 1);
    let fx0 = lerp(m.x, AR.cx, 0.3), fy0 = lerp(m.y - TUNE.size * 0.4, AR.cy, 0.25), k = 0.42;
    if (mode === 'intro' || mode === 'dead') k = 0.75; if (mode === 'eden') { fx0 = AR.cx; fy0 = AR.cy; k = 0.55; }
    const TS = X.Tz() / Math.max(0.05, g.zoom || 1), z = wide, hw = (X.W() / 2 - 46) / (TS * z), hTop = (X.H() / 2 - 150) / (TS * z), hBot = (X.H() / 2 - 190) / (TS * z);
    let ox = (fx0 - me.x) * k, oy = (fy0 - me.y) * k; ox = Math.max(-hw, Math.min(hw, ox)); oy = Math.max(-Math.max(0, hBot), Math.min(Math.max(0, hTop), oy));
    return { x: me.x + ox / Math.max(0.01, k), y: me.y + oy / Math.max(0.01, k), k, zoom: z };
  }
  const cam = () => (S && S.mode !== 'over' ? camOf() : null);
  function goalText() {
    if (!S) return ''; if (S.mode === 'dead' || S.mode === 'over') return 'The Sacred Oracle is freed'; if (S.mode === 'intro') return 'Gabriel awakens';
    if (S.mode === 'eden') return 'EDEN REBORN · stand in the spared petals of light';
    const n = Math.max(0, Math.ceil(S.m.hp / (S.m.maxhp / TUNE.bars) - 1e-9));
    return `Gabriel · ${n} bar${n === 1 ? '' : 's'} · Phase ${ROMAN[S.phase]}${S.vuln ? ' · exposed: strike!' : S.parts.length ? ' · break the crystal hearts' : ''}`;
  }
  const goal = () => (S ? goalText() : '');
  const hideHud = () => false;

  /* ================= drawing ================= */
  function safeDraw(c, f) { if (!S || S.mode === 'over') return; c.save(); try { f(c); } catch (e) { if (!S.drawErr) { S.drawErr = 1; try { console.warn('Virgo boss draw: ' + (e && e.message || e)); } catch (e2) {} } } c.restore(); }
  function safeHud(c, W) { if (!S || S.mode === 'over') return; c.save(); try { drawHud(c, W); } catch (e) { if (!S.hudErr) { S.hudErr = 1; try { console.warn('Virgo boss HUD: ' + (e && e.message || e)); } catch (e2) {} } } c.restore(); }
  const sx = x => S.X.sx(x), sy = y => S.X.sy(y), Tz = () => S.X.Tz();
  function heartPath(c, x, y, s) { c.beginPath(); c.moveTo(x, y + s * 0.9); c.bezierCurveTo(x - s * 1.4, y + s * 0.05, x - s * 0.9, y - s * 1.0, x, y - s * 0.35); c.bezierCurveTo(x + s * 0.9, y - s * 1.0, x + s * 1.4, y + s * 0.05, x, y + s * 0.9); c.closePath(); }
  function lanePath(c, h) { c.beginPath(); c.moveTo(sx(h.x0), sy(h.y0)); c.quadraticCurveTo(sx(h.cx), sy(h.cy), sx(h.x1), sy(h.y1)); }
  function pie(c, i, R) { const X0 = sx(AR.cx), Y0 = sy(AR.cy), a0 = i * PI / 4 - PI / 8; c.beginPath(); c.moveTo(X0, Y0); c.arc(X0, Y0, R, a0, a0 + PI / 4); c.closePath(); }
  // the ground: every tell, drawn exactly as it strikes (2D shapes, with the GPU's glow over them where it runs)
  function drawGround2D(c) {
    const T = Tz(), lo = lowFx(), F = gpu() ? NMv().FGFX : null, FX = FXP();
    // the sanctum's ring of petals (faint; bright during Eden Reborn)
    { const X0 = sx(AR.cx), Y0 = sy(AR.cy), R = AR.R * T, ek = S.mode === 'eden' ? 1 : 0.25; c.save(); c.strokeStyle = hexA(COL.gold, 0.25 + 0.35 * ek); c.lineWidth = 2; c.beginPath(); c.arc(X0, Y0, R, 0, TAU); c.stroke();
      for (let i = 0; i < 8; i++) { const a = i * PI / 4 - PI / 8; c.beginPath(); c.moveTo(X0 + Math.cos(a) * T * 1.2, Y0 + Math.sin(a) * T * 1.2); c.lineTo(X0 + Math.cos(a) * R, Y0 + Math.sin(a) * R); c.stroke(); } c.restore(); }
    c.save(); c.lineCap = 'round';
    for (const h of S.haz) { const u = cl(h.t / Math.max(0.01, h.tell)), live = h.t >= h.tell, out = h.t > h.tell + h.act ? 1 - cl((h.t - h.tell - h.act) / h.fade) : 1; if (h.t < 0) continue;
      if (h.kind === 'blade') { if (h.t > h.tell + h.act) continue; c.lineCap = 'round'; for (const [wk, ak] of [[2.8, 0.18], [2, 0.3], [1.1, 0.35]]) { c.globalAlpha = (0.25 + 0.45 * u) * out * ak; c.strokeStyle = COL.pink; c.lineWidth = h.r * wk * T; lanePath(c, h); c.stroke(); } c.globalAlpha = (0.3 + 0.3 * u) * out; c.strokeStyle = COL.blush; c.lineWidth = Math.max(1, T * 0.06); lanePath(c, h); c.stroke(); c.lineCap = 'butt'; }
      else if (h.kind === 'disc') { const X0 = sx(h.x), Y0 = sy(h.y), R = h.R * T; c.globalAlpha = live ? out : 0.3 + 0.5 * u; c.fillStyle = hexA(live ? COL.white : COL.pink, live ? 0.55 : 0.12 + 0.18 * u); c.beginPath(); c.arc(X0, Y0, R, 0, TAU); c.fill(); c.strokeStyle = h.crystal ? COL.rose : COL.pink; c.lineWidth = Math.max(1.5, T * 0.07); c.stroke(); if (!live) { c.beginPath(); c.arc(X0, Y0, R * u, 0, TAU); c.stroke(); } }
      else if (h.kind === 'ring') { const X0 = sx(h.x), Y0 = sy(h.y); if (!live) { c.globalAlpha = 0.25 * u; c.strokeStyle = COL.rose; c.lineWidth = 1; c.setLineDash && c.setLineDash([4, 5]); c.beginPath(); c.arc(X0, Y0, h.r1 * T, 0, TAU); c.stroke(); c.setLineDash && c.setLineDash([]); continue; } if (h.t > h.tell + h.act) continue;
        const r = lerp(h.r0, h.r1, cl((h.t - h.tell) / h.act)); c.globalAlpha = 0.85; c.strokeStyle = hexA(COL.pink, 0.7); c.lineWidth = h.w * 2 * T; c.beginPath(); c.arc(X0, Y0, r * T, 0, TAU); c.stroke(); c.strokeStyle = COL.white; c.lineWidth = Math.max(1, T * 0.05); c.stroke(); }
      else if (h.kind === 'cage') { const X0 = sx(h.x), Y0 = sy(h.y), R = h.R * T; c.globalAlpha = live ? out : 0.4 + 0.5 * u; c.fillStyle = hexA(live ? COL.white : COL.violet, live ? 0.5 : 0.08 + 0.14 * u); c.beginPath(); c.arc(X0, Y0, R, 0, TAU); c.fill(); c.strokeStyle = COL.violet; c.lineWidth = Math.max(1.5, T * 0.08); c.stroke();
        for (let k2 = 0; k2 < 6; k2++) { const a = k2 * TAU / 6 + h.t * 0.6; c.beginPath(); c.moveTo(X0 + Math.cos(a) * R, Y0 + Math.sin(a) * R); c.lineTo(X0 + Math.cos(a) * R * (1 - u), Y0 + Math.sin(a) * R * (1 - u)); c.stroke(); } }
      else if (h.kind === 'sector') { const R = AR.R * T; for (let i = 0; i < 8; i++) { const safe = !(h.mask & (1 << i)); pie(c, i, R); if (safe) { c.globalAlpha = 0.6 * out; c.fillStyle = hexA(COL.gold, 0.4); c.fill(); c.strokeStyle = COL.gold; c.lineWidth = 3; c.stroke(); } else { c.globalAlpha = (live ? 0.85 : 0.35 + 0.5 * u) * out; c.fillStyle = live ? hexA(COL.white, 0.65) : hexA(COL.mag, 0.5); c.fill(); } } } }
    c.restore();
    if (F && FX && !lo) { const Q = F.begin(c, null);
      for (const h of S.haz) { if (h.t < 0) continue; const u = cl(h.t / Math.max(0.01, h.tell));
        if (h.kind === 'disc' && h.t < h.tell) FX.seal(Q, sx(h.x), sy(h.y), h.R * T, u, S.t * 0.6, 0.35 + 0.4 * u, 1);
        else if (h.kind === 'cage' && h.t < h.tell) FX.ground(Q, sx(h.x), sy(h.y), h.R * T, u, 0.5, h.x * 7 | 0, 1);
        else if (h.kind === 'ring' && h.t >= h.tell && h.t <= h.tell + h.act) FX.wave(Q, sx(h.x), sy(h.y), h.r1 * T, cl((h.t - h.tell) / h.act) * (1 - h.r0 / h.r1) + h.r0 / h.r1, 0.6, 0.7, h.w * 2 * T, 1); }
      if (S.vuln) Q.glow(sx(S.m.x), sy(S.m.y), T * 2.5, COL.white, 0.3);
      F.flush(c); }
  }
  // the body: the Anima's own model (GABRIEL_GL), or its 2D art without the GPU
  function drawBodyLayer(c) {
    const B = S.B, m = S.m, me = S.me, T = Tz(), X0 = sx(m.x), Y0 = sy(m.y), size = T * TUNE.size, G = GLR(), P = S.P;
    const al = S.mode === 'intro' ? sstep(0.2, 2.0, S.introT) : 1;   // (v531 GP: never see-through when the pet comes near; the intro's fade-in alone)
    c.save(); c.globalAlpha = 0.28 * al * (1 - (P.dissolve || 0)); c.fillStyle = '#2A1030'; c.beginPath(); c.ellipse(X0, Y0 + T * 0.1, T * 1.6, T * 0.45, 0, 0, TAU); c.fill(); c.restore();
    if (G && glOn()) { let r = null; try { r = G.draw(c, X0, Y0, size, P, { tile: T, alpha: al }); } catch (e) { r = null; } if (r) { S.glN = (S.glN || 0) + 1; B.A = r; if (gpu() && G.lights) { try { G.lights(c, r, P, al); } catch (e) {} } return; } }
    try { if (G && G.solve) B.A = G.solve(X0, Y0, size, P, { tile: T }); } catch (e) {}
    c.save(); try { AnimaArt.draw(c, 'virgo', 3, X0, Y0 - B.fly * T * 1.2, size, B.at, { alpha: al * (1 - (P.dissolve || 0)), aura: false }); } catch (e) {} c.restore();
  }
  // the air: the blades in flight, the spears' fall, the cages' walls, the crystal hearts, Eden's light, the defeat's light
  function drawSky2D(c) {
    const T = Tz(), F = gpu() ? NMv().FGFX : null, FX = FXP(), lo = lowFx(), t = S.t;
    const Q = F ? F.begin(c, null) : null;
    for (const h of S.haz) { if (h.t < 0) continue;
      if (h.kind === 'blade' && h.t >= h.tell && h.t <= h.tell + h.act && h.bx != null) { const X0 = sx(h.bx), Y0 = sy(h.by) - T * 0.9, ang = Math.atan2(h.y1 - h.y0, h.x1 - h.x0);
        if (Q) { Q.glow(X0, Y0, T * 0.9, COL.pink, 0.5); Q.star(X0, Y0, T * 0.55, 0.9, COL.blush); }
        c.save(); c.translate(X0, Y0); c.rotate(ang + h.t * 14); c.fillStyle = COL.blush; c.strokeStyle = COL.mag; c.lineWidth = 1.5; c.beginPath(); c.ellipse(0, 0, T * 0.55, T * 0.18, 0, 0, TAU); c.fill(); c.stroke(); c.restore(); }
      else if (h.kind === 'disc' && h.spear && h.t < h.tell + 0.3) { const u = cl(h.t / h.tell), X0 = sx(h.x), Y0 = sy(h.y), top = Y0 - T * (10 * (1 - u * u) + 0.2); if (u > 0.55) { c.save(); c.strokeStyle = COL.gold; c.lineWidth = Math.max(2, T * 0.12); c.beginPath(); c.moveTo(X0, top - T * 2.2); c.lineTo(X0, top); c.stroke(); c.restore(); if (Q) Q.beam(X0, top - T * 2.2, X0, top, T * 0.3, COL.pink, 0.6 * u); } }
      else if (h.kind === 'disc' && h.crystal && h.t > h.tell - TUNE.heart.burst && h.t < h.tell + 0.2) { const X0 = sx(h.x), Y0 = sy(h.y) - T * 1.0, u = cl((h.t - h.tell + TUNE.heart.burst) / TUNE.heart.burst); if (Q && FX) FX.heart(Q, X0, Y0, T * (0.6 + 0.4 * u), 0, u, 0.6 + 0.4 * u, 1, 0); else { c.save(); c.fillStyle = COL.rose; heartPath(c, X0, Y0, T * (0.5 + 0.3 * u)); c.fill(); c.restore(); } }
      else if (h.kind === 'cage' && h.t < h.tell + h.act && Q && FX && !lo) FX.dome(Q, sx(h.x), sy(h.y), h.R * T, h.R * T * 1.1, cl(h.t / h.tell), h.t >= h.tell ? 1 : 0, 0.7, 1); }
    for (const P of S.parts) { const X0 = sx(P.x), Y0 = sy(P.y) - T * 0.9, s = T * 0.42; if (Q) Q.glow(X0, Y0, T * 1.0, COL.rose, 0.45); c.save(); const gr = c.createRadialGradient(X0 - s * 0.3, Y0 - s * 0.3, s * 0.1, X0, Y0, s * 1.3); gr.addColorStop(0, '#FFFFFF'); gr.addColorStop(0.5, COL.rose); gr.addColorStop(1, COL.mag); c.fillStyle = gr; heartPath(c, X0, Y0, s); c.fill(); c.strokeStyle = COL.gold; c.lineWidth = 1.2; c.stroke();
      const m = P.m; if (m && m.maxhp) { const w = T * 0.9; c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(X0 - w / 2, Y0 - s * 1.5, w, 3); c.fillStyle = COL.rose; c.fillRect(X0 - w / 2, Y0 - s * 1.5, w * cl(m.hp / m.maxhp), 3); } c.restore(); }
    if (S.vol) S.vol.draw2D(c, sx, sy, T);
    if (Q) { if (S.mode === 'eden' && FX) { const m = S.m; FX.seal(Q, sx(AR.cx), sy(AR.cy), AR.R * T * 0.35, 1, t * 0.4, 0.5, 1); Q.glow(sx(m.x), sy(m.y) - T * 3, T * 3, COL.gold, 0.35); }
      if (S.mode === 'dead' && S.dead) { const D = S.dead, m = S.m, u = sstep(DEF.diss, DEF.text, D.t), k = 1 - sstep(DEF.win - 1.5, DEF.win, D.t); if (D.t > DEF.diss) { Q.glow(sx(m.x), sy(m.y) - T * 3, T * (2 + 3 * u), COL.pearl, 0.5 * k); if (FX) FX.seal(Q, sx(m.x), sy(m.y) - T * 3, T * (1.2 + u), u, D.t * 0.3, 0.6 * k, 1); } }
      F.flush(c); }
  }

  /* ================= (v531 GP) the blows in light, on the GPU (the shared painter 20k6h) at the pink ults' level =================
     Built from the pink moves' own pieces (20k4b LU1: the candy heart kind 41, hearts of light 44 / 48, stars of light 50, strips of light)
     and Gabriel's (20g7 FXP: the crystal heart 690, the seal 694, the pillar 695, the dome 697). Every tell still shows the exact hit area:
     a lane's strip is 2 x blade.r wide with bright edges, a disc's and a cage's edge is its circle, the wave's band its width, a petal its
     slice. A small world particle list (hearts, stars, motes of pink light) carries the hits and bursts. The 2D pictures above stay for a
     device without the painter. */
  const PC = { rose: '#FF5CCB', candy: '#FF8FDB', mag: '#E83EAC', blush: '#FFD4EE', pearl: '#FFF4FC', gold: '#FFC86B', amber: '#FFE2A0', lav: '#D5C4FF', violet: '#C9A8FF', white: '#FFFFFF' };
  const LU = () => (typeof globalThis !== 'undefined' && globalThis.LU1) || null;
  const FXL = () => { const lo = lowFx(); return { n: lo ? 0.5 : 1, cap: lo ? 90 : 180 }; };
  // the particles: k 'h' a heart (candy when c is set, else of light), 's' a star, 'm' a mote; world tiles, z its height
  function fxAdd(k, x, y, z, vx, vy, vz, life, sz, col, o) { const L = S.fx || (S.fx = []); if (L.length >= FXL().cap) return; L.push(Object.assign({ k, x, y, z, vx, vy, vz, t: 0, life, s: sz, col, g: 0, drag: 1.6, rot: (Math.random() - 0.5) * 1.2, vr: (Math.random() - 0.5) * 3 }, o || {})); }
  function burst(x, y, z, n, spd, o) { o = o || {}; n = Math.max(1, Math.round(n * FXL().n));
    for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = spd * (0.4 + 0.6 * Math.random()), r = Math.random(), k = r < (o.hk == null ? 0.45 : o.hk) ? 'h' : r < 0.8 ? 's' : 'm';
      const col = k === 'h' ? (Math.random() < 0.6 ? PC.rose : PC.candy) : k === 's' ? (Math.random() < 0.5 ? PC.pearl : (o.gold ? PC.gold : PC.blush)) : (Math.random() < 0.5 ? PC.rose : PC.pearl);
      fxAdd(k, x, y, z, Math.cos(a) * v, Math.sin(a) * v * 0.7, (o.up == null ? 1.5 : o.up) * (0.5 + Math.random()), (o.life || 0.9) * (0.7 + 0.6 * Math.random()), (k === 'h' ? 0.22 : k === 's' ? 0.2 : 0.14) * (o.sz || 1) * (0.7 + 0.6 * Math.random()), col, { g: o.g == null ? 2.2 : o.g }); } }
  function fxTick(da) { const L = S.fx; if (!L) return; for (let i = L.length - 1; i >= 0; i--) { const p = L[i]; p.t += da; if (p.t >= p.life) { L.splice(i, 1); continue; } const k = Math.exp(-p.drag * da); p.vx *= k; p.vy *= k; p.vz = p.vz * k - p.g * da; p.x += p.vx * da; p.y += p.vy * da; p.z = Math.max(0, p.z + p.vz * da); } }
  // the moment a blow lands (a hazard's tell runs out): its bloom of light
  function onStrike(h) {
    if (h.kind === 'disc' && h.spear) { burst(h.x, h.y, 0.1, 16, 3.2, { up: 2.2, gold: 1 }); h.fl = 1; }
    else if (h.kind === 'disc' && h.crystal) { burst(h.x, h.y, 0.6, 26, 4.2, { up: 2.6, hk: 0.6, sz: 1.2 }); h.fl = 1; }
    else if (h.kind === 'disc') { burst(h.x, h.y, 0.1, 12, 2.8); h.fl = 1; }
    else if (h.kind === 'cage') { for (let i = 0; i < 10; i++) { const a = i * TAU / 10; burst(h.x + Math.cos(a) * h.R, h.y + Math.sin(a) * h.R, 0.2, 1.4, 1.5, { up: 2.5 }); } burst(h.x, h.y, 0.5, 8, 2.5); }
    else if (h.kind === 'ring') burst(h.x, h.y, 0.1, 8, 2.4);
    else if (h.kind === 'sector') { for (let i = 0; i < 8; i++) if (h.mask & (1 << i)) { const a = i * PI / 4; for (const f of [0.4, 0.75]) burst(AR.cx + Math.cos(a) * AR.R * f, AR.cy + Math.sin(a) * AR.R * f, 0.3, 3, 2.5, { up: 3.2 }); } }
  }
  // the flight of a blade: its trail (world points), little hearts and stars shed as it goes
  function bladeFx(h, da) { const tr = h.tr || (h.tr = []); tr.push(h.bx, h.by); if (tr.length > 24) tr.splice(0, 2); h.em = (h.em || 0) + da * 16 * FXL().n; while (h.em >= 1) { h.em -= 1; const r = Math.random(); fxAdd(r < 0.5 ? 'h' : r < 0.85 ? 's' : 'm', h.bx + (Math.random() - 0.5) * 0.4, h.by + (Math.random() - 0.5) * 0.3, 0.9 + (Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.8, (Math.random() - 0.5) * 0.6, 0.3 + Math.random() * 0.6, 0.55 + Math.random() * 0.35, r < 0.5 ? 0.16 : 0.15, r < 0.5 ? (Math.random() < 0.5 ? PC.rose : PC.candy) : PC.pearl, { g: 0.6, drag: 2.4 }); } }
  // small pieces: a candy heart of the pink moves (kind 41), a heart of light (48), a star of light (50), a soft light
  const qHeart = (Q, X, Y, r, ro, a) => { const hy = r * 0.6, c = Math.cos(ro), s2 = Math.sin(ro); Q.quad(41, X, Y, c * hy, s2 * hy, -s2 * hy, c * hy, '#FFFFFF', a, 0.15, 1.7, 1); };
  const lHeart = (Q, X, Y, r, ro, col, a) => { const hy = r * 0.66, c = Math.cos(ro), s2 = Math.sin(ro); Q.quad(48, X, Y, c * hy, s2 * hy, -s2 * hy, c * hy, col, a, 0.06, 0.45, 0); };
  const qStar = (Q, X, Y, r, ro, col, a) => Q.quad(50, X, Y, r * 0.8, 0, 0, r * 0.8, col, a, 0.6, ro || 0, 0);
  function fxDraw(Q, T) { const L = S.fx; if (!L || !L.length) return;
    for (const p of L) { const u = p.t / p.life, a = Math.min(1, u * 6) * (1 - u), r = p.s * T * (1 - 0.3 * u); if (a < 0.02) continue; const X = sx(p.x), Y = sy(p.y) - p.z * T, ro = p.rot + p.vr * p.t * 0.3;
      if (p.k === 'h') { Q.glow(X, Y, r * 1.6, p.col, a * 0.22); if (p.col === PC.rose || p.col === PC.candy) qHeart(Q, X, Y, r * 1.6, ro, a); else lHeart(Q, X, Y, r * 1.6, ro, p.col, a * 0.8); }
      else if (p.k === 's') { Q.glow(X, Y, r * 1.4, p.col, a * 0.4); qStar(Q, X, Y, r * 1.3, ro, p.col, a); }
      else { Q.glow(X, Y, r * 1.8, p.col, a * 0.5); Q.star(X, Y, r * 0.9, a * 0.8, PC.pearl); } } }
  // a lane's points on the screen from u0 to u1 (n of them), lifted z px
  function laneP(h, u0, u1, n, z) { const out = []; for (let i = 0; i <= n; i++) { bez(h, lerp(u0, u1, i / n), TMP); out.push([sx(TMP.x), sy(TMP.y) - (z || 0)]); } return out; }
  // the same lane pushed sideways by d px (its edge)
  function laneEdge(pts, d) { const out = []; for (let i = 0; i < pts.length; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1; out.push([pts[i][0] - dy / L * d, pts[i][1] + dx / L * d]); } return out; }

  function gpuGround(c, F) {
    const T = Tz(), K = LU(), FX = FXP(), lo = lowFx(), t = S.t, nQ = lo ? 0.5 : 1;
    const Q = F.begin(c, null);
    // the sanctum: a faint ring of gold light and its eight petals' seams (bright in Eden Reborn)
    { const X0 = sx(AR.cx), Y0 = sy(AR.cy), R = AR.R * T, ek = S.mode === 'eden' ? 1 : 0.3; Q.ring(X0, Y0, R, PC.gold, 0.35 + 0.4 * ek, Math.max(2, T * 0.08), 1);
      for (let i = 0; i < 8; i++) { const a = i * PI / 4 - PI / 8, ax = X0 + Math.cos(a) * T * 1.2, ay = Y0 + Math.sin(a) * T * 1.2, bx = X0 + Math.cos(a) * R, by = Y0 + Math.sin(a) * R;   // (v534) a soft seam: a wide faint haze, a gentle core fading toward the rim
        Q.rbeam(ax, ay, bx, by, T * 0.42, PC.amber, 0.06 + 0.12 * ek, 1, 0.15); Q.rbeam(ax, ay, bx, by, T * 0.1, PC.gold, 0.08 + 0.2 * ek, 1, 0.05); } }
    for (const h of S.haz) { if (h.t < 0) continue; const u = cl(h.t / Math.max(0.01, h.tell)), live = h.t >= h.tell, act = live && h.t <= h.tell + h.act, post = h.t > h.tell + h.act, out = post ? 1 - cl((h.t - h.tell - h.act) / h.fade) : 1;
      if (h.kind === 'blade' && K) { if (post) continue;
        // the lane: a strip of soft pink light exactly 2 r wide, bright edges, a pearl thread down its middle; once the heart flies, only
        // what is still ahead of it; sparkles run down it while it is told
        const ub = live ? cl((h.t - h.tell) / h.act) : 0, n = lo ? 10 : 22, pts = laneP(h, ub, 1, n, 0), w = h.r * T, al = (0.25 + 0.5 * u) * out;
        // (v534) its body is a chain of round soft glows, not straight slabs: no saw-teeth on a bend's outer side, and it melts into
        // the floor past its edge; the edge itself is only a gentle seam of light, the middle a soft pearl thread
        { let Lp = 0; for (let i = 1; i < pts.length; i++) Lp += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
          const Ro = w * 1.5, Ri = w * 0.75, sp = (lo ? 0.62 : 0.42) * Ro, m = Math.max(2, Math.min(lo ? 24 : 48, Math.ceil(Lp / sp))), ao = al * 0.62 * sp / Ro, ai = al * 0.34 * sp / Ri * (lo ? 2 : 1);
          for (let i = 0; i <= m; i++) { const q = i / m; bez(h, lerp(ub, 1, q), TMP); const X = sx(TMP.x), Y = sy(TMP.y), e = Math.min(1, 0.35 + 3.9 * Math.min(q, 1 - q)) * (0.6 + 0.4 * q);
            Q.glow(X, Y, Ro, PC.rose, ao * e); if (!lo || i % 2 === 0) Q.glow(X, Y, Ri, PC.blush, ai * e); } }
        K.gStrip(Q, pts, Math.max(1.5, T * 0.16), PC.pearl, uu => al * 0.3); K.gStrip(Q, pts, Math.max(1, T * 0.05), PC.pearl, uu => al * 0.42);
        for (const sd of [1, -1]) K.gStrip(Q, laneEdge(pts, sd * w), Math.max(2, T * 0.24), PC.blush, uu => al * 0.24 * (0.7 + 0.3 * uu));
        if (!live) for (let i = 0; i < 3 * nQ + 1; i++) { const q = (t * 1.1 + i / 3 + (h.x0 * 0.13)) % 1; bez(h, q, TMP); qStar(Q, sx(TMP.x), sy(TMP.y), T * 0.32, t * 2 + i, PC.pearl, al * Math.sin(PI * q)); }
        if (!live && u > 0.3 && !lo) for (let i = 1; i < 4; i++) { bez(h, i / 4, TMP); lHeart(Q, sx(TMP.x), sy(TMP.y), T * 0.5 * sstep(0.3, 1, u), Math.sin(t * 2 + i) * 0.2, PC.blush, 0.55 * al); } }
      else if (h.kind === 'disc') { const X0 = sx(h.x), Y0 = sy(h.y), R = h.R * T;
        if (!live) { // the tell: its circle's edge, a soft fill rising, a ring closing in from it; the seal (a spear) or a heart drawing itself (the crystal heart's burst)
          Q.glow(X0, Y0, R, h.crystal ? PC.candy : PC.rose, 0.1 + 0.18 * u, 1); Q.ring(X0, Y0, R, h.crystal ? PC.candy : PC.rose, 0.55 + 0.4 * u, Math.max(2, T * 0.09), 1); Q.ring(X0, Y0, R * (1 - 0.85 * u) + 2, PC.blush, 0.35 + 0.4 * u, Math.max(1.5, T * 0.05), 1);
          if (h.spear && FX) FX.seal(Q, X0, Y0, R * 0.92, u, t * 0.6, 0.3 + 0.45 * u, 1);
          else if (K) K.gFloorHeart(Q, X0, Y0, R * 1.25, 1, PC.candy, 0.4 + 0.5 * u, u * 1.1, 0.035, 0.6); }
        else if (!post) { const v = cl((h.t - h.tell) / Math.max(0.05, h.act)); // the landing: a bloom of pink light (no flat disc), a ring flung out, a heart of light filling
          Q.glow(X0, Y0, R * 1.15, PC.rose, 0.55 * (1 - 0.5 * v), 1); Q.glow(X0, Y0, R * 0.55, PC.pearl, 0.5 * (1 - v), 1); Q.ring(X0, Y0, R * (0.85 + 0.35 * v), PC.pearl, 0.8 * (1 - v), Math.max(2, T * 0.12), 1);
          if (K) K.gFillHeart(Q, X0, Y0, R * (1.1 + 0.4 * v), 1, h.crystal ? PC.candy : PC.blush, 0.7 * (1 - v), 0.55, 0.03, 1, 0); }
        else { const v = 1 - out; Q.ring(X0, Y0, R * (1.2 + 0.4 * v), PC.blush, 0.4 * out, Math.max(1.5, T * 0.06), 1); if (K) K.gFloorHeart(Q, X0, Y0, R * (1.5 + 0.5 * v), 1, PC.rose, 0.45 * out, 1.1, 0.03, 0.4); } }
      else if (h.kind === 'ring') { const X0 = sx(h.x), Y0 = sy(h.y);
        if (!live) { Q.ring(X0, Y0, h.r1 * T, PC.candy, 0.18 + 0.25 * u, Math.max(1, T * 0.035), 1); continue; } if (post) continue;
        // the wave: a band of pink light exactly 2 w wide with pearl edges, hearts riding round its crest, stars between them
        const v = cl((h.t - h.tell) / h.act), r = lerp(h.r0, h.r1, v) * T, al = 0.9 * (1 - 0.35 * v);
        Q.ring(X0, Y0, r, PC.rose, al * 0.6, h.w * 2 * T, 1); Q.ring(X0, Y0, r + h.w * T, PC.pearl, al * 0.7, Math.max(1.5, T * 0.05), 1); Q.ring(X0, Y0, Math.max(1, r - h.w * T), PC.blush, al * 0.5, Math.max(1.5, T * 0.04), 1);
        const NH = Math.round((lo ? 7 : 12) + r / T); for (let i = 0; i < NH; i++) { const a = i * TAU / NH + v * 0.6, X = X0 + Math.cos(a) * r, Y = Y0 + Math.sin(a) * r - T * 0.35;
          if (i % 2) qStar(Q, X, Y, T * 0.34, a + t * 3, PC.pearl, al); else { Q.glow(X, Y, T * 0.5, PC.rose, al * 0.3); qHeart(Q, X, Y, T * 0.55, Math.sin(t * 4 + i) * 0.3, al); } } }
      else if (h.kind === 'cage') { const X0 = sx(h.x), Y0 = sy(h.y), R = h.R * T;
        if (!live) { // the circle's edge, bars of light closing in from it, hearts orbiting along it
          Q.glow(X0, Y0, R, PC.violet, 0.08 + 0.16 * u, 1); Q.ring(X0, Y0, R, PC.lav, 0.6 + 0.35 * u, Math.max(2, T * 0.1), 1);
          const NB = lo ? 6 : 10; for (let i = 0; i < NB; i++) { const a = i * TAU / NB + h.t * 0.6, r0 = R, r1 = R * (1 - 0.92 * u); const ax = X0 + Math.cos(a) * r0, ay = Y0 + Math.sin(a) * r0, bx = X0 + Math.cos(a) * r1, by = Y0 + Math.sin(a) * r1; Q.rbeam(ax, ay, bx, by, T * 0.4, PC.lav, 0.14 + 0.16 * u, 0.5, 1); Q.rbeam(ax, ay, bx, by, Math.max(1.5, T * 0.08), PC.pearl, 0.3 + 0.35 * u, 0.4, 1); }   // (v534: a soft halo round each bar, its core gentler)
          const NO = lo ? 4 : 7; for (let i = 0; i < NO; i++) { const a = i * TAU / NO - h.t * 1.3, X = X0 + Math.cos(a) * R, Y = Y0 + Math.sin(a) * R - T * 0.4; Q.glow(X, Y, T * 0.55, PC.rose, 0.3); qHeart(Q, X, Y, T * 0.6, Math.sin(h.t * 3 + i) * 0.3, 0.6 + 0.4 * u); }
          if (FX && !lo) FX.ground(Q, X0, Y0, R * 0.95, u, 0.35, h.x * 7 | 0, 1); }
        else if (!post) { Q.glow(X0, Y0, R * 1.1, PC.pearl, 0.6, 1); Q.ring(X0, Y0, R, PC.white, 0.9, Math.max(3, T * 0.16), 1); }
        else Q.ring(X0, Y0, R * (1 + 0.3 * (1 - out)), PC.lav, 0.5 * out, Math.max(2, T * 0.08), 1); }
      else if (h.kind === 'sector') { const X0 = sx(AR.cx), Y0 = sy(AR.cy), R = AR.R * T;
        for (let i = 0; i < 8; i++) { const safe = !(h.mask & (1 << i)), a = i * PI / 4, cx2 = X0 + Math.cos(a) * R * 0.55, cy2 = Y0 + Math.sin(a) * R * 0.55;
          if (safe) { Q.glow(cx2, cy2, R * 0.42, PC.gold, 0.32 * out, 1); if (K) K.gFloorHeart(Q, cx2, cy2, T * 2.2, 1, PC.amber, 0.75 * out, 1.1, 0.04, 0.8); }
          else if (!live) { if (K) K.gFillHeart(Q, cx2, cy2, T * 2.4 * (0.4 + 0.6 * u), 1, PC.candy, 0.25 + 0.4 * u, 0.4 + 0.5 * u, 0.03, 1, a + PI / 2); for (let j = 0; j < 2; j++) { const q = (t * 0.9 + j * 0.5 + i * 0.13) % 1, rr = R * lerp(0.2, 0.95, q); qStar(Q, X0 + Math.cos(a) * rr, Y0 + Math.sin(a) * rr, T * 0.3, t * 3, PC.pearl, 0.6 * Math.sin(PI * q) * u); } }
          else { const v = cl((h.t - h.tell) / Math.max(0.05, h.act)); Q.glow(cx2, cy2, R * 0.5, PC.rose, 0.5 * out, 1); if (K) K.gFillHeart(Q, cx2, cy2, T * (2.6 + 1.6 * v), 1, PC.blush, 0.7 * out, 0.6, 0.03, 2, a + PI / 2); } } } }
    if (S.vuln) Q.glow(sx(S.m.x), sy(S.m.y), T * 2.5, PC.white, 0.3);
    if (S.vol) S.vol.drawGround(Q, sx, sy, T, lo);   // (v534) each orb's soft shadow: where it hits
    F.flush(c);
  }
  // the 2D under-picture the painter keeps: the Eden petals' slices (the exact area, soft) and nothing else
  function sector2D(c) { const T = Tz(); for (const h of S.haz) { if (h.kind !== 'sector' || h.t < 0) continue; const u = cl(h.t / Math.max(0.01, h.tell)), live = h.t >= h.tell, out = h.t > h.tell + h.act ? 1 - cl((h.t - h.tell - h.act) / h.fade) : 1, R = AR.R * T;
    c.save(); for (let i = 0; i < 8; i++) { const safe = !(h.mask & (1 << i)); pie(c, i, R); if (safe) { c.globalAlpha = 0.45 * out; c.fillStyle = hexA(COL.gold, 0.25); c.fill(); c.strokeStyle = COL.gold; c.lineWidth = 2.5; c.stroke(); } else { c.globalAlpha = (live ? 0.7 : 0.2 + 0.35 * u) * out; c.fillStyle = live ? hexA(COL.blush, 0.5) : hexA(COL.pink, 0.35); c.fill(); c.strokeStyle = hexA(COL.rose, 0.8); c.lineWidth = 1.5; c.stroke(); } } c.restore(); } }
  /* HD: in the gate's new graphics the powers are modelled pieces and the gate's own light (31zd5, GABRIEL_LIGHT); every rule, place, time and blow stays here */
  const HG = () => (typeof GABRIEL_LIGHT !== 'undefined' && GABRIEL_LIGHT && typeof VIRGO_HD !== 'undefined' && VIRGO_HD && VIRGO_HD.ready() && GABRIEL_LIGHT.ready() ? GABRIEL_LIGHT : null), VW = { bez, sx, sy, AR, TUNE }, GV = () => { VW.S = S; VW.DEF = DEF; VW.T = Tz(); VW.t = S.t; VW.lf = lowFx(); return VW; };
  function partBars(c, T) { for (const P of S.parts) { const m = P.m; if (!m || !m.maxhp) continue; const X0 = sx(P.x), Y0 = sy(P.y) - T * 0.9, w = T * 0.9; c.save(); c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(X0 - w / 2, Y0 - T * 1.05, w, 3); c.fillStyle = COL.rose; c.fillRect(X0 - w / 2, Y0 - T * 1.05, w * cl(m.hp / m.maxhp), 3); c.restore(); } }
  function drawGroundLayer(c) { const G9 = HG(); if (G9) { G9.ground(c, GV()); return; } const F = gpu() ? NMv().FGFX : null; if (!F) return drawGround2D(c); sector2D(c); gpuGround(c, F); }

  function gpuSky(c, F) {
    const T = Tz(), K = LU(), FX = FXP(), lo = lowFx(), t = S.t;
    const Q = F.begin(c, null);
    for (const h of S.haz) { if (h.t < 0) continue;
      if (h.kind === 'blade' && h.t >= h.tell && h.t <= h.tell + h.act && h.bx != null) {
        // a spinning candy heart, a ribbon of pink light trailing it, a pearl thread inside the ribbon
        const X0 = sx(h.bx), Y0 = sy(h.by) - T * 0.9, ang = Math.atan2(h.y1 - h.y0, h.x1 - h.x0), tr = h.tr;
        if (K && tr && tr.length >= 6) { const pts = []; for (let i = 0; i < tr.length; i += 2) pts.push([sx(tr[i]), sy(tr[i + 1]) - T * 0.9]); pts.push([X0, Y0]);
          K.gStrip(Q, pts, uu => T * 0.42 * uu, PC.rose, uu => 0.7 * uu); K.gStrip(Q, pts, uu => T * 0.12 * uu, PC.pearl, uu => 0.9 * uu); }
        Q.glow(X0, Y0, T * 1.0, PC.rose, 0.45);
        if (K) K.gHeart(Q, X0, Y0, T * 0.95, h.t * 9, Math.cos(ang) * 0.35, 1, 0.4, 2, 0, 0.8, (h.t * 1.5) % 1); else Q.star(X0, Y0, T * 0.55, 0.9, PC.blush); }
      else if (h.kind === 'disc' && h.spear && h.t < h.tell + 0.45) {
        // a beam of starlight falling from the sky, a star at its head; after it lands, a column of light that fades
        const u = cl(h.t / h.tell), X0 = sx(h.x), Y0 = sy(h.y);
        if (h.t < h.tell) { if (u > 0.45) { const top = Y0 - T * (10 * (1 - u * u) + 0.2), v = sstep(0.45, 0.7, u); Q.rbeam(X0, top - T * 3.2, X0, top, T * 0.42, PC.rose, 0.55 * v, 0, 1); Q.rbeam(X0, top - T * 2.4, X0, top, T * 0.13, PC.pearl, 0.9 * v, 0, 1);
            Q.glow(X0, top, T * 1.0, PC.rose, 0.55 * v); qStar(Q, X0, top, T * 0.9, t * 4, PC.pearl, v); Q.star(X0, top, T * 0.6, v, PC.gold); } }
        else { const v = cl((h.t - h.tell) / 0.45); if (FX) FX.pillar(Q, X0, Y0, T * 1.1 * (1 - 0.4 * v), T * 6.5, 0.8 * (1 - v), 0, 1); else Q.rbeam(X0, Y0 - T * 6, X0, Y0, T * 0.6, PC.blush, 0.7 * (1 - v), 0, 1); } }
      else if (h.kind === 'disc' && h.crystal && h.t > h.tell - TUNE.heart.burst && h.t < h.tell + 0.2) {
        // the converged blades' crystal heart, swelling and spinning faster until it bursts
        const X0 = sx(h.x), Y0 = sy(h.y) - T * 1.0, u = cl((h.t - h.tell + TUNE.heart.burst) / TUNE.heart.burst);
        Q.glow(X0, Y0, T * (1.6 + 1.2 * u), PC.rose, 0.35 + 0.3 * u); if (FX) FX.heart(Q, X0, Y0, T * (0.7 + 0.5 * u), Math.sin(t * (4 + 10 * u)) * 0.25, 0, 0.6 + 0.4 * u, 1, 0);
        for (let i = 0; i < (lo ? 3 : 5); i++) { const a = t * (2 + 3 * u) + i * TAU / 5, rr = T * (1.4 - 0.6 * u); qStar(Q, X0 + Math.cos(a) * rr, Y0 + Math.sin(a) * rr * 0.6, T * 0.35, a, PC.pearl, 0.8); } }
      else if (h.kind === 'cage' && h.t < h.tell + h.act && FX && !lo) FX.dome(Q, sx(h.x), sy(h.y), h.R * T, h.R * T * 1.1, cl(h.t / h.tell), h.t >= h.tell ? 1 : 0, 0.7, 1);
      else if (h.kind === 'sector' && h.t >= h.tell && h.t <= h.tell + h.act + h.fade && FX) {
        // pillars of light rising out of each bursting petal
        const v = cl((h.t - h.tell) / (h.act + h.fade)), X0 = sx(AR.cx), Y0 = sy(AR.cy), R = AR.R * T;
        for (let i = 0; i < 8; i++) { if (!(h.mask & (1 << i))) continue; const a = i * PI / 4; for (const f of lo ? [0.6] : [0.38, 0.72]) FX.pillar(Q, X0 + Math.cos(a) * R * f, Y0 + Math.sin(a) * R * f, T * 1.0 * (1 - 0.3 * v), T * 7, 0.75 * (1 - v), 0, 1); } } }
    // the Bloom of Mercy's crystal hearts: Gabriel's crystal heart in its gold frame, a rose glow, stars orbiting, a thread of light to Gabriel
    for (const P of S.parts) { const X0 = sx(P.x), Y0 = sy(P.y) - T * 0.9 + Math.sin(t * 2.4 + P.a) * T * 0.12, s = T * 0.55, m = S.m;
      Q.glow(X0, Y0, T * 1.3, PC.rose, 0.4); if (FX) FX.heart(Q, X0, Y0, s * 1.5, Math.sin(t * 1.7 + P.a) * 0.2, 0, 0.7 + 0.3 * Math.sin(t * 5), 1, 0); else qHeart(Q, X0, Y0, s * 2, 0, 1);
      for (let i = 0; i < (lo ? 2 : 3); i++) { const a = t * 2.2 + i * TAU / 3 + P.a, rr = T * 0.95; qStar(Q, X0 + Math.cos(a) * rr, Y0 + Math.sin(a) * rr * 0.5, T * 0.3, a, PC.pearl, 0.85); }
      if (FX && FX.thread && !lo) FX.thread(Q, X0, Y0, sx(m.x), sy(m.y) - T * 2.5, T * 0.25, 0.35, t * 1.5, 0.3, PC.candy); }
    if (S.vol) S.vol.draw(Q, sx, sy, T, lo);
    fxDraw(Q, T);
    if (S.mode === 'eden' && FX) { const m = S.m; FX.seal(Q, sx(AR.cx), sy(AR.cy), AR.R * T * 0.35, 1, t * 0.4, 0.5, 1); Q.glow(sx(m.x), sy(m.y) - T * 3, T * 3, PC.gold, 0.35); }
    if (S.mode === 'dead' && S.dead) { const D = S.dead, m = S.m, u = sstep(DEF.diss, DEF.text, D.t), k = 1 - sstep(DEF.win - 1.5, DEF.win, D.t); if (D.t > DEF.diss) { Q.glow(sx(m.x), sy(m.y) - T * 3, T * (2 + 3 * u), PC.pearl, 0.5 * k); if (FX) FX.seal(Q, sx(m.x), sy(m.y) - T * 3, T * (1.2 + u), u, D.t * 0.3, 0.6 * k, 1); } }
    F.flush(c);
    // the crystal hearts' health (2D, small)
    for (const P of S.parts) { const m = P.m; if (!m || !m.maxhp) continue; const X0 = sx(P.x), Y0 = sy(P.y) - T * 0.9, w = T * 0.9; c.save(); c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(X0 - w / 2, Y0 - T * 1.05, w, 3); c.fillStyle = COL.rose; c.fillRect(X0 - w / 2, Y0 - T * 1.05, w * cl(m.hp / m.maxhp), 3); c.restore(); }
  }
  function drawSkyLayer(c) { const G9 = HG(); if (G9) { G9.air(c, GV()); partBars(c, Tz()); return; } const F = gpu() ? NMv().FGFX : null; if (!F) return drawSky2D(c); gpuSky(c, F); }

  /* ================= the HUD: the stacked bars (36), their count, the phase pips, as the other gates' ================= */
  const BARCOL = ['#FF6FB5', '#FFC86B', '#FF9BD2', '#C9A8FF', '#FF2E9A', '#FFE2B0', '#FFB8DA', '#A8D8FF'];
  function drawHud(c, W) {
    if (S.mode === 'over') return; const m = S.m, t = S.t, bar = m.maxhp / TUNE.bars, left = S.mode === 'dead' ? 0 : Math.max(0, m.hp);
    const n = Math.max(0, Math.ceil(left / bar - 1e-9)), cur = n ? (left - (n - 1) * bar) / bar : 0;
    S.barShow = S.barShow == null ? n - 1 + cur : S.barShow + ((n - 1 + cur) - S.barShow) * 0.06; if (Math.abs(S.barShow - (n - 1 + cur)) > 1.2) S.barShow = n - 1 + cur;
    const bw = Math.min(150, W * 0.38), BP = hudBarPos(W, bw), x0 = BP.x, by = BP.y;
    c.save(); c.globalAlpha = 0.92;
    GFX.labelS(c, 'Gabriel, The Sacred Oracle', x0 + bw, by - 11, 8, 900, '#FFFFFF', 'rgba(0,0,0,.7)', 3, 'right');
    for (let i = 0; i < 3; i++) { const px = x0 + bw - 26 - (2 - i) * 8, onP = i < S.phase; c.fillStyle = onP ? (i === 2 ? COL.gold : COL.pink) : 'rgba(255,255,255,.25)'; c.beginPath(); c.moveTo(px, by - 3.5); c.lineTo(px + 3, by); c.lineTo(px, by + 3.5); c.lineTo(px - 3, by); c.closePath(); c.fill(); }
    const bh = 5, yb = by + 7, ci = Math.max(0, n - 1), under = n > 1 ? BARCOL[(ci - 1) % BARCOL.length] : null, colNow = BARCOL[ci % BARCOL.length];
    c.fillStyle = 'rgba(0,0,0,.55)'; GFX.rr(c, x0 - 1, yb - 1, bw + 2, bh + 2, 4); c.fill();
    if (under) { c.fillStyle = hexA(under, 0.6); GFX.rr(c, x0, yb, bw, bh, 3); c.fill(); }
    const showCur = cl(S.barShow - ci); if (showCur > cur) { c.fillStyle = 'rgba(255,255,255,.7)'; GFX.rr(c, x0, yb, Math.max(6, bw * showCur), bh, 3); c.fill(); }
    if (cur > 0) { c.fillStyle = colNow; GFX.rr(c, x0, yb, Math.max(6, bw * cur), bh, 3); c.fill(); c.fillStyle = 'rgba(255,255,255,.3)'; GFX.rr(c, x0, yb, Math.max(6, bw * cur), bh * 0.4, 2); c.fill(); }
    c.fillStyle = 'rgba(0,0,0,.35)'; for (let i = 1; i < 5; i++) c.fillRect(x0 + bw * i / 5, yb + 1, 1, bh - 2);
    if (S.vuln) { c.globalAlpha = 0.5 + 0.3 * Math.sin(t * 7); c.strokeStyle = '#FFFFFF'; c.lineWidth = 1.2; GFX.rr(c, x0 - 1.5, yb - 1.5, bw + 3, bh + 3, 4); c.stroke(); c.globalAlpha = 0.92; }
    GFX.labelS(c, `×${n}`, x0 + bw, by, 9, 900, '#FFFFFF', 'rgba(0,0,0,.7)', 3, 'right');
    const stx = S.mode === 'eden' ? 'EDEN REBORN' : S.parts.length ? `CRYSTAL HEARTS ×${S.parts.length}` : S.vuln ? 'EXPOSED' : '';
    if (stx) GFX.labelS(c, stx, x0 + bw, yb + bh + 9, 6.5, 800, S.mode === 'eden' ? COL.gold : COL.rose, 'rgba(0,0,0,.75)', 2.5, 'right');
    if (S.mode === 'dead' && S.dead.t > DEF.text) { const u = sstep(DEF.text, DEF.text + 0.6, S.dead.t); c.globalAlpha = u; GFX.labelS(c, S.dead.first === false ? 'TRIAL COMPLETE' : 'LEGENDARY ANIMA UNLOCKED', W / 2, S.X.H() * 0.36, 13, 900, COL.gold, 'rgba(0,0,0,.75)', 4, 'center'); }
    c.restore();
  }

  /* ---- for the harness ---- */
  const test = {
    get S() { return S; }, AR, secOf, inSector, realK: () => (S ? realK() : 0),
    skipIntro() { if (S && S.mode === 'intro') { S.introT = TUNE.intro - 0.01; } },
    setK(k) { if (!S) return; S.m.hp = Math.max(1, S.m.maxhp * k); S.lastM = S.m.hp; },
    act(kind) { if (!S || S.mode !== 'fight') return null; abortAct(); S.haz.length = 0; startAct(kind); S.idleT = 99; return S.act; },
    eden() { if (S && S.mode === 'fight') startEden(); return S && S.eden; },
    // (for the bots: is (x, y) inside a blow that lands within `lead` s, or is landing now)
    danger(x, y, lead) { if (!S) return false; lead = lead == null ? 0.5 : lead; const pr = 0.25;
      for (const h of S.haz) { if (h.done || h.t + lead < h.tell || h.t > h.tell + h.act) continue;
        if (h.kind === 'disc' || h.kind === 'cage') { if (Math.hypot(x - h.x, y - h.y) < h.R + pr + 0.3) return true; }
        else if (h.kind === 'sector') { if (inSector(h.mask, x, y)) return true; }
        else if (h.kind === 'ring') { const d = Math.hypot(x - h.x, y - h.y); if (d > h.r0 - h.w - 0.3 && d < h.r1 + h.w + 0.3) return true; }
        else if (h.kind === 'blade') { for (let k = 0; k <= 16; k++) { bez(h, k / 16, TMP); if (Math.hypot(x - TMP.x, y - TMP.y) < h.r + pr + 0.3) return true; } } }
      return false; },
  };
  return { begin, update, stop, active, attach, warm, floor: null, drawGround() {}, drawOver() {}, cam, goal, hideHud, onBossDeath, TUNE, test, preload };
})();
if (typeof window !== 'undefined') window.VIRGO_BOSS = VIRGO_BOSS;
