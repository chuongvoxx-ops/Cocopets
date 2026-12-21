/* ---------- (v576 YG) YOG-SOTHOTH, THE ALL KNOWING: Sadness's guardian at Mirror Lake (Rift 13, the user's brief docs/RIFT13-BRIEF.md) ----------
   When the two hundred of the drowned town are down, rings of light draw inward across the water; the last ripple contracts into a
   golden pupil and Yog-Sothoth rises over the square stone platform (20zzm7's mark Y): a mass of bulging golden eyes in purple skin,
   one great eye at its heart, twelve tendrils (R13_YOG_GL, 20zzm9a: a live 3D model, one GPU pass a frame). The stage is won when it
   falls: then the platform is the way out (20zzm7's exit and the rift's winStage).
   PROGRESSION BY ITS HEALTH (one-way transitions, each with its own trigger, never repeated):
     I    The All-Seeing Assault      100% -> 75%   its four large attacks taught one at a time, then in turn
     II   The Two Hundred Witnesses   75% -> 50%    the gates open: exactly 200 Witnesses in four groups of 50; once all 200 are out
                                     the challenge timer starts (75 s, TUNE.wit.timer). It can still be hurt, but it is held at 50%
                                     until every Witness is dead (each death counted once). At expiry with even one alive the
                                     survivors freeze, are joined to its pupil, and the execution KOs the pet (a fresh pet finds the
                                     survivors thawed and the timer started again).
     III  Fourfold Condemnation       50% -> 25%    four tethers at once (a golden eye, a violet spiral, a cyan crescent, a crimson
                                     triangle), each to its post; 30 s (TUNE.cond.timer) to touch each post briefly and pass its mark
                                     on (the tether is seen to move to the post). Restrained slams and delayed marks meanwhile, a way
                                     between the posts kept open. At expiry each passed mark strikes its post; any mark still on the
                                     pet KOs it. Held at 25% until the condemnation is resolved.
     IV   Nowhere Beyond Its Sight    25% -> 10%    it moves between the four corners (its destination announced first) and attacks
                                     from there: the opening four again, and Corner Revelation, Crossing Ruin, Reflected Annihilation.
     V    End of All Creation         10% -> 0      exactly 30 s to finish it (its name and countdown prominent); it can be hurt
                                     throughout. Its death cancels the cast; otherwise the cast ends the run (the party wiped: flying,
                                     hiding, leaving the platform and invulnerability do not avoid it).
   ITS ATTACKS (each warned on the floor first; the warning and the blow on one combat clock, held by the game's pauses):
     Omniscient Gaze       three beams in a fan follow the pet, then lock (the floor's lines turn solid): step into a gap.
     Twelvefold Ruin       its tendrils paired into six lanes over the platform; one alternate set slams, then the other: stand in
                           the later set's lane, cross into a struck lane as each impact finishes.
     Eye of the Abyss      the outer ring detonates first (be close under it), then the inner area (move out).
     Reflected Future      eye sigils at the pet's recorded places, each detonating after a delay: bait them and move on.
     Corner Revelation     wide crossing gaze bands everywhere but a few small fixed pockets.
     Crossing Ruin         diagonal tendril lanes struck in sequence away from it: cross into each struck lane in turn.
     Reflected Annihilation sigils recorded at the pet's places, then a broad gaze over everything but one pocket: bait the sigils
                           away from the pocket, then stand in it.
   THE CHECKPOINT: once it has risen the run remembers it (st.rift.r13.yk = the run): a failed attempt, a retry or a reload starts the
     Sadness stage at the platform with the two hundred still beaten (20zzm7's makeSad asks R13_YOG.checkpoint); everything of the
     encounter (its health, phases, Witnesses, marks, tethers, timers) is made fresh.
   Without WebGL: the plain 2D picture of the same rig (R13_YOG_GL.draw2D); without the GPU painter its light is left out and the
   floor's warnings are the engine's own 2D ones. lowFx and reduced motion calm its motion and its effects.
   (R13 pass 3, docs/RIFT13-BRIEF-3.md sections 4-6) Every blow lands visibly on exactly the floor it strikes (impactFx: the hitbox
   flashing at the frame its damage is tested, the stone fracturing like glass, the thin water rippling out; drawn in 2D whatever the
   GPU); it draws back before a blow and is thrown forward by it (a sprung lean); its eyes follow the pet in five groups, each on its
   own lag and glances, blinking in staggered turns; rings open on the lake where its tendrils touch it; the Witnesses bite (warned,
   gathered, lunged, landed) instead of hurting by touch; and between its attacks it looses waves of violet eye-orbs (four patterns,
   never the same twice running, each wave checked for a way through before it flies; cleared at every phase's change and the end). */
const R13_YOG = (() => {
  const TAU = Math.PI * 2, PI = Math.PI;
  const cl = (u, a, b) => (u < (a == null ? 0 : a) ? (a == null ? 0 : a) : u > (b == null ? 1 : b) ? (b == null ? 1 : b) : u), lerp = (a, b, u) => a + (b - a) * u;
  const sstep = (a, b, x) => { const u = cl((x - a) / (b - a)); return u * u * (3 - 2 * u); }, eout = u => 1 - Math.pow(1 - cl(u), 3);
  const angW = a => Math.atan2(Math.sin(a), Math.cos(a));
  const lowFx = () => !!(typeof st !== 'undefined' && st && st.lowFx);
  const calm = () => lowFx() || (typeof reduceMotion !== 'undefined' && !!reduceMotion);
  const GL = () => (typeof R13_YOG_GL !== 'undefined' ? R13_YOG_GL : null);
  const hexA = (h, a) => { const n = parseInt(String(h).slice(1, 7), 16) || 0; return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${cl(a)})`; };
  const COL = { gold: '#FFC64A', goldHi: '#FFF0B0', violet: '#A060F0', lilac: '#D0A8FF', amber: '#FFB648', red: '#FF4A5A', ink: '#141632', white: '#FFFFFF', rain: '#C8D8F0' };
  const SIG = [{ id: 'eye', name: 'Golden Eye', col: '#FFD24A' }, { id: 'spiral', name: 'Violet Spiral', col: '#B87CFF' }, { id: 'crescent', name: 'Cyan Crescent', col: '#5AE8FF' }, { id: 'triangle', name: 'Crimson Triangle', col: '#FF4A5A' }];
  const fam = () => (typeof arcFont !== 'undefined' ? arcFont : 'sans-serif');

  /* ================= the tuning ================= */
  const TUNE = {
    hpMon: 120,                    // its health: this many average Sadness monsters (the rift's own measure, whatever its ease)
    dmgK: 1.5,                     // its unit blow, x a rainling's; each attack's own share below
    r: 2.5, intro: 5.8, death: 5.4,
    cut: [null, 0.75, 0.5, 0.25, 0.1],   // where each phase ends (a share of its health)
    idle: [null, 2.2, 4.6, 2.9, 1.4, 3.6], // the breath between attacks, by phase
    gaze: { track: 1.25, lock: 0.75, spread: 0.6, w: 1.5, len: 24, k: 1.45 },
    ruin: { first: 1.55, gap: 1.15, k: 1.5 },
    abyss: { r: 4.0, outer: 1.75, inner: 1.3, k: 1.4 },
    future: { n: 5, every: 0.45, delay: 1.55, r: 1.25, k: 1.15 },
    slam: { tell: 1.45, r: 1.45, k: 1.0 },
    wit: { n: 200, groups: 4, timer: 75, hpK: 0.08, dmgK: 0.35, spawn: 2.6, execT: 2.2 },
    cond: { timer: 30, touch: 0.3, postR: 1.05, every: 3.0 },
    corner: { announce: 1.0, move: 1.3 },
    rev: { tell: 2.3, pocket: 1.15, k: 1.6 },
    cross: { first: 1.4, gap: 0.95, w: 2.4, k: 1.4 },
    anni: { rec: 2.4, every: 0.4, delay: 1.9, fire: 3.3, pocket: 1.55, k: 1.6 },
    final: { dur: 30 },
    // (R13 pass 3) the violet eye-orb waves: one after every `every` attacks; warning; orb radius and blow (x its unit blow; x0.8 in II and III); a post's
    // radius to orbs; the pet's speed the way through is planned for (its own is 4.3 tiles/s); the most alive at once; no wave this long after a phase's change
    orb: { every: 2, tell: 0.95, r: 0.3, k: 0.4, postR: 0.5, petV: 3.0, max: 120, hold: 2.0 },
  };
  const PH_NAMES = [null, 'The All-Seeing Assault', 'The Two Hundred Witnesses', 'Fourfold Condemnation', 'Nowhere Beyond Its Sight', 'End of All Creation'];

  let S = null;
  const sfx = (k, ...a) => { const s = S && S.X && S.X.sfx; if (s && s[k]) try { s[k](...a); } catch (e) { /* (no sound) */ } };
  const say = (t, sub, col, dur) => { try { S.X.banner(t, sub || '', col || COL.gold, dur || 2.4, true); } catch (e) {} };
  try { if (typeof BEL !== 'undefined' && BEL && Array.isArray(BEL.onRelease)) BEL.onRelease.push(() => { if (S) stop(); if (GL()) GL().release(); }); } catch (e) { /* (no hook) */ }

  /* ================= the Witnesses (a monster of their own: small, many, one golden eye) ================= */
  if (typeof MON !== 'undefined' && !MON.yogwitness) MON.yogwitness = { name: 'Witness', from: 999, hp: 80, spd: 1.9, r: 0.42, dmg: 14, xp: 3, coin: 0, color: '#6A2AA0', bio: 'r13sad', tip: 'One of the two hundred eyes of Yog-Sothoth, come to watch. Kill every one before the time runs out.', kit: [] };
  if (typeof DunArt !== 'undefined' && DunArt.MP && !DunArt.MP.yogwitness) { Object.assign(DunArt.EXT, { yogwitness: 2.6 }); Object.assign(DunArt.NF, { yogwitness: 4 });
    DunArt.MP.yogwitness = (c, r, ph, o) => { const G = GL(), md = o && o.mode ? String(o.mode).replace('<', '') : ''; if (G && G.drawWitness(c, r, ph, md)) return; if (G) G.witness2D(c, r, ph, md); }; }

  /* ================= the checkpoint (the run remembers that it rose) ================= */
  function checkpoint(R) { return !!(R && R.run && R.yk === R.run); }
  function setCheckpoint(on) { try { const R = typeof R13 !== 'undefined' && R13.run ? R13.run() : null; if (!R) return; if (on) R.yk = R.run; else delete R.yk; if (typeof saveLocalNow === 'function') saveLocalNow(); else if (typeof saveSoon === 'function') saveSoon(); } catch (e) {} }

  /* ================= the fight ================= */
  /* begin(X, H, self, { x0, y0, x1, y1 }): the platform's rectangle (world tiles). True when it has begun (false: no fight here, the caller's plain exit) */
  function begin(X, H, self, plat) {
    if (S) stop(); if (!X || !X.mons || !X.spawnMon || !plat) return false;
    const g = X.g, me = X.me, A = { x0: plat.x0, y0: plat.y0, x1: plat.x1, y1: plat.y1 }; A.cx = (A.x0 + A.x1) / 2; A.cy = (A.y0 + A.y1) / 2; A.hx = (A.x1 - A.x0) / 2; A.hy = (A.y1 - A.y0) / 2;
    // its measure: an average Sadness monster's health and a rainling's blow, as this rift makes them (a probe, taken straight back out)
    let monHp = 300, monDmg = 25; try { const fk = X.F && X.F.rift && X.F.rift.foeK, hpk = fk ? fk.mon : 1; let tot = 0, n = 0;
      for (const t of ['rainling', 'ferryman', 'veilheron', 'memkeeper']) { const pr = X.spawnMon(t, A.cx, A.cy, { pack: 500 }); if (!pr) continue; const i = X.mons.indexOf(pr); if (i >= 0) X.mons.splice(i, 1); tot += pr.maxhp * hpk * [7, 4, 5, 4][n]; n++; if (t === 'rainling') monDmg = pr.dmg; }
      if (n === 4) monHp = tot / 20; } catch (e) { /* (the defaults) */ }
    const hp = monHp * TUNE.hpMon, home = { x: A.cx, y: A.y0 - 0.6 };
    const m = { type: 'r13yog', boss: 'r13yog', fiend: 'r13yog', yogBoss: true, bk: { id: 'r13yog', name: 'Yog-Sothoth', title: 'The All Knowing', ai: 'r13yog', spd: 0 }, mini: false, lesser: false, bname: 'Yog-Sothoth',
      x: home.x, y: home.y, r: TUNE.r, hp, maxhp: hp, spd: 0, dmg: monDmg * TUNE.dmgK, xp: 600, color: '#4A1C78', glow: COL.gold, aggro: true, act: 'enter', actT: 0, phase: 0, cd: 9, z: 0, t: 0, flash: 0, burn: 0, burnD: 0, venom: 0, venomT: 0,
      chill: 0, freeze: 0, stun: 0, kbx: 0, kby: 0, atkCd: 0, mv: 2, hitSq: 0, ph: 0, wob: 0, face: 1, step: 0, flank: 0, still: true, landed: true, noTouch: true, foeK: 1 };
    S = { X, H, self, mod: self && self.mod, g, me, m, A, room: !!plat.room, home, monHp, monDmg, phase: 1, mode: 'intro', t: 0, bt: 0, ft: 0, introT: 0, deadT: 0, acts: [], pick: 0, idleT: 1.5, cine: true, lastG: null,
      tent: [], fx: [], objs: [], orig: null, wit: null, cond: null, corner: { at: -1, move: null }, fin: null, ko: null, look: [0, 30],
      pose: { glow: 0.5, pupil: 0.4, rise: 0, dead: 0, cast: 0, lean: 0, leanV: 0, leanLag: 0 }, want: null, stat: { hits: {}, inArea: {}, dmgIn: 0, ko: 0, koWhy: [], phaseAt: {}, witKilled: 0, executions: 0, transfers: 0, corners: [], wipe: 0,
        impacts: [], ripples: 0, ripLog: [], orbs: [], orbHits: 0, orbClears: [], witBites: 0, witHits: 0 },
      // (R13 pass 3) the eyes' own minds, the ripples where its tendrils touch Mirror Lake, the violet eye-orbs (pooled) and their waves
      eyes: GL() ? GL().eyesNew(((typeof R13 !== 'undefined' && R13.run ? R13.run().run | 0 : 1) % 97) + 3) : null, rip: [], tipRip: [], orbs: [], orbPool: [], orbLast: null, orbUse: { spiral: 0, fan: 0, ring: 0, cross: 0 }, sinceOrb: 0, orbHold: 0, witAtk: 0, P: null };
    for (let i = 0; i < 12; i++) S.tipRip.push({ t: Math.random() * 0.5, x: 0, y: 0 });
    regWitAI();
    for (let i = 0; i < 12; i++) S.tent.push({ k: 0, q: null, q2: null, mode: null, glow: 0 });
    // the four gates (Phase II, at the middle of each edge) and the four tether posts (Phase III, a diamond inside; the corners left free)
    S.gates = [{ x: A.cx, y: A.y0 + 0.9, a: PI / 2 }, { x: A.x1 - 0.9, y: A.cy, a: PI }, { x: A.cx, y: A.y1 - 0.9, a: -PI / 2 }, { x: A.x0 + 0.9, y: A.cy, a: 0 }];
    S.corners = [{ x: A.x0 - 0.3, y: A.y0 - 0.3, name: 'north-west' }, { x: A.x1 + 0.3, y: A.y0 - 0.3, name: 'north-east' }, { x: A.x1 + 0.3, y: A.y1 + 0.3, name: 'south-east' }, { x: A.x0 - 0.3, y: A.y1 + 0.3, name: 'south-west' }];
    const order = [0, 1, 2, 3]; { let sd = ((typeof R13 !== 'undefined' && R13.run ? (R13.run().run | 0) : 1) * 31 + 7) % 97; for (let i = 3; i > 0; i--) { sd = (sd * 53 + 11) % 97; const j = sd % (i + 1); [order[i], order[j]] = [order[j], order[i]]; } }
    const PP = [[A.cx - A.hx * 0.62, A.cy + 0.4], [A.cx, A.cy - A.hy * 0.55], [A.cx + A.hx * 0.62, A.cy + 0.4], [A.cx, A.cy + A.hy * 0.62]];
    S.posts = PP.map((p, i) => ({ x: p[0], y: p[1], kind: order[i], touch: 0, hit: 0 }));
    X.mons.push(m); g.boss = m; g.bossShow = null; g.shownBoss = true; g.bossIntro = TUNE.intro;
    m.ownBar = (c, W) => { try { drawBar(c, W); } catch (e) { /* (its bar this frame) */ } }; m.goalFn = () => goalText();
    // its health never passes the current phase's mark in one blow: each phase's transition (and II's and III's holds) is always reached in turn
    { let hp0 = m.hp; Object.defineProperty(m, 'hp', { configurable: true, enumerable: true, get: () => hp0, set: v => { const f = S && S.m === m && (S.mode === 'fight' || S.mode === 'intro') && S.phase < 5 ? TUNE.cut[S.phase] * m.maxhp : -Infinity; hp0 = v < f ? f : v; } }); }
    if (H && H.obj) { S.objs.push(H.obj({ x: m.x, y: m.y, dy: -60, kind: 'yogBody', r: 0, label: '', draw: c => safe(c, drawBody) }));
      S.objs.push(H.obj({ x: m.x, y: m.y, dy: 1e5, kind: 'yogAir', r: 0, label: '', draw: c => safe(c, drawAir) }));
      for (const p of S.posts) S.objs.push(Object.assign(H.obj({ x: p.x, y: p.y, dy: 0.05, kind: 'yogPost', r: 0, label: '', draw: c => safe(c, cc => drawPost(cc, p)) }), { fixed: true })); }
    hook(S.mod);
    try { const api = typeof arc !== 'undefined' && arc && arc.game; if (api && typeof api.destroy === 'function') { const d0 = api.destroy, dw = function () { try { stop(); } catch (e) {} return d0.apply(this, arguments); }; api.destroy = dw; S.api = api; S.d0 = d0; S.dw = dw; } } catch (e) { /* (the stage's own stop) */ }
    setCheckpoint(true);
    g.cineT = Math.max(g.cineT || 0, 0.1); sfx('hum'); X.shake(3, 0.8);
    return true;
  }
  const safe = (c, f) => { try { c.save(); f(c); } catch (e) { if (typeof console !== 'undefined') console.warn('Yog-Sothoth: draw', e); } finally { c.restore(); } };
  const frac = () => Math.max(0, S.m.hp / S.m.maxhp);
  const inPlat = (x, y, pad) => { const A = S.A, p = pad || 0; return x > A.x0 - p && x < A.x1 + p && y > A.y0 - p && y < A.y1 + p; };
  const near = () => inPlat(S.me.x, S.me.y, 3.5);   // (the pet at the platform: its attacks need it there)
  /* its blow on the pet (k x its unit blow); returns the health the pet lost */
  function hurt(k, o) { o = o || {}; const me = S.me, m = S.m; if (me.dead || S.mode !== 'fight') return 0; S.stat.inArea[o.tag || '?'] = (S.stat.inArea[o.tag || '?'] || 0) + 1;
    const before = me.hp; let ok = false; try { ok = S.X.hurtPet(m.dmg * k, m, o.ground ? { ground: true } : null); } catch (e) { ok = false; }
    const lost = ok ? Math.max(0, before - me.hp) : 0; if (ok) { S.stat.dmgIn += lost; S.stat.hits[o.tag || '?'] = (S.stat.hits[o.tag || '?'] || 0) + 1; } return lost; }
  /* an instant KO of the pet in play (the execution, a mark left on it): its protections set aside; tried again each frame until it lands */
  function koPet(why) { if (!S) return; S.stat.ko++; S.stat.koWhy.push(why); S.ko = { why, t: 0 }; tryKO(); }
  function tryKO() { const me = S.me, g = S.g, X = S.X; if (!S.ko) return; if (me.dead || g.over || g.won) { S.ko = null; return; } S.ko.t += 1;
    try { me.inv = 0; me.dodge = null; g.shieldT = 0; g.guardHP = 0; if (g.phoenixT > 0) g.phoenixT = 0; if (X.hurtPet(me.hp + (me.maxhp || 1e5) * 10, S.m, { air: true })) { if (me.dead || me.hp <= 0) S.ko = null; } } catch (e) {}
    if (S.ko && S.ko.t > 120) S.ko = null; }

  /* ---- the stage module's hooks, chained for the fight and handed back after ---- */
  function hook(mod) {
    if (!mod) return; const O = S.orig = {};
    const wrap = (k, f) => { O[k] = { had: Object.prototype.hasOwnProperty.call(mod, k), v: mod[k] }; mod[k] = f; };
    const call = (k, ...a) => { const o = O[k]; return o && typeof o.v === 'function' ? o.v.apply(mod, a) : undefined; };
    wrap('update', dt => { const r = call('update', dt); step(dt); return r; });
    wrap('drawGround', c => { call('drawGround', c); if (S) safe(c, drawGround); });
    wrap('cam', () => (S && S.mode !== 'over' && (S.mode === 'intro' || S.mode === 'dead' || near()) ? camOf() : call('cam') || null));
    wrap('goal', () => (S && S.mode !== 'over' ? goalText() : call('goal')));
    wrap('hint', () => (S && S.mode !== 'over' ? hintObj() : call('hint') || null));
    wrap('onBossDeath', mm => (S && mm === S.m ? (onDeath(), true) : !!call('onBossDeath', mm)));
    S.modRef = mod; }
  function unhook() { const mod = S && S.modRef, O = S && S.orig; if (!mod || !O) return; for (const k in O) { if (O[k].had) mod[k] = O[k].v; else delete mod[k]; } S.orig = null; S.modRef = null; }

  /* ---- the camera: its body (the tendrils may run past the edges) under the top HUD, the pet above the buttons ---- */
  const CAM = { top: 150, bot: 220, z: 0.7, zMin: 0.4 };
  function camOf() { const m = S.m, me = S.me, X = S.X, g = S.g, Hh = X.H(), TS = X.Tz() / Math.max(0.05, g.zoom || 1), room = Math.max(120, Hh - CAM.top - CAM.bot), A = S.A;
    const rise = S.pose.rise, topY = Math.min(A.y0 - 1, m.y - (S.mode === 'intro' ? 1.5 + 7.2 * rise : S.mode === 'dead' ? 8.5 - 4 * S.pose.dead : 8.8)), botY = S.mode === 'fight' && !me.dead ? Math.max(me.y + 1.0, Math.min(A.y1, m.y + 4)) : Math.max(A.cy, m.y + 4), span = Math.max(1, botY - topY);
    const z = Math.max(CAM.zMin, Math.min(CAM.z, room / (span * TS)));
    const yTop = topY + (Hh / 2 - CAM.top) / (TS * z), yBot = botY - (Hh / 2 - CAM.bot) / (TS * z), y = Math.max(yBot, Math.min(yTop, (topY + botY) / 2 + 1.5));
    const x = S.mode === 'fight' && !me.dead ? lerp(lerp(m.x, A.cx, 0.5), me.x, 0.5) : lerp(m.x, A.cx, 0.4);
    return { x, y, k: 0.9, zoom: z }; }
  function goalText() { if (!S) return ''; if (S.mode === 'dead') return 'Yog-Sothoth falls'; if (S.mode === 'intro') return 'Yog-Sothoth rises';
    let s = `Yog-Sothoth · ${Math.ceil(frac() * 100)}% · Phase ${S.phase}/5`;
    if (S.wit) s += S.wit.timerOn ? ` · Witnesses ${S.wit.killed}/200 · ${Math.ceil(S.wit.left)}s` : S.wit.done ? '' : ' · the Witnesses gather';
    if (S.cond && !S.cond.done) s += ` · marks left ${S.cond.marks.filter(k => !k.on).length} · ${Math.ceil(S.cond.left)}s`;
    if (S.fin) s += ` · End of All Creation ${Math.ceil(S.fin.left)}s`;
    if (!near() && S.mode === 'fight') s += ' · return to the platform';
    return s; }
  function hintObj() { if (!S || S.mode !== 'fight') return null; if (!near()) return { x: S.A.cx, y: S.A.cy };
    if (S.cond && !S.cond.done) { let best = null, bd = 1e9; for (const mk of S.cond.marks) { if (mk.on) continue; const p = S.posts.find(q => q.kind === mk.kind), d = Math.hypot(p.x - S.me.x, p.y - S.me.y); if (d < bd) { bd = d; best = p; } } return best; }
    return null; }

  /* ================= the step (every frame) ================= */
  function step(dt) {
    if (!S) return; const g = S.g; if (S.lastG === g.t) return; S.lastG = g.t;
    dt = Math.min(0.25, Math.max(0, dt || 0)); S.t += dt; S.bt += dt;
    const m = S.m, held = g.stopT > 0 || (g.cineT > 0 && !S.cine), da = held || S.mode !== 'fight' ? 0 : dt;
    S.da = da; S.ft += da;
    for (const a of S.tent) { a.wantK = 0; a.wantQ = null; a.wantQ2 = null; a.wantMode = null; a.wantGlow = 0; a.snap = false; }
    S.want = { glow: 0.45, pupil: 0.42, cast: S.fin ? 0.4 + 0.6 * (1 - S.fin.left / TUNE.final.dur) : 0, lean: 0, aim: false }; S.frame = (S.frame || 0) + 1;
    if (S.ko) tryKO();
    if (S.mode === 'intro') introTick(dt);
    else if (S.mode === 'dead') deadTick(dt);
    else if (S.mode === 'fight') fightTick(dt, da);
    if (!S || S.mode === 'over') return;
    fxTick(dt);
    poseTick(dt); S.P = poseNow();
    ripTick(dt);
    for (const o of S.objs) if (!o.fixed) { o.x = m.x; o.y = m.y; }
    if (S.cine) g.cineT = Math.max(g.cineT || 0, 0.05);
  }
  function introTick(dt) {
    const m = S.m, X = S.X, t0 = S.introT; S.introT += dt; const t = S.introT, cross = x => t0 < x && t >= x;
    S.pose.rise = sstep(1.4, 4.8, t); S.want.glow = t > 4.2 ? 1.3 : 0.2 + 0.2 * sstep(1, 4, t); S.want.pupil = t > 4.2 ? 0.18 : 0.5;
    if (cross(0.2)) sfx('sparkle');
    if (cross(1.4)) { sfx('whoosh'); X.shake(4, 1.6); }
    if (t > 1.4 && t < 4.6 && Math.random() < dt * (calm() ? 3 : 9)) { const a = Math.random() * TAU, x = m.x + Math.cos(a) * 3, y = m.y + 1 + Math.sin(a) * 1.4; try { X.part({ kind: 'spark', x, y, vx: (Math.random() - 0.5) * 1.5, vy: -2.5 - Math.random() * 3, life: 0.9, max: 0.9, size: 3, color: Math.random() < 0.5 ? COL.goldHi : COL.lilac }); } catch (e) {} }
    if (cross(4.3)) { X.shake(lowFx() ? 5 : 12, 0.8); X.flash(0.22, '#FFE8A0'); sfx('crash'); try { X.ring(m.x, m.y + 1.2, 0.4, 9, 1.0, COL.gold, 0.3); } catch (e) {} }
    if (cross(4.6)) { X.banner('YOG-SOTHOTH', 'The All Knowing', COL.gold, 3.0, true, true); sfx('roar'); }
    if (t >= TUNE.intro) { S.mode = 'fight'; S.cine = false; S.g.cineT = 0; m.act = 'fight'; S.pose.rise = 1; S.idleT = 1.2;
      say(`PHASE I · ${PH_NAMES[1].toUpperCase()}`, 'Every attack shows first where it will land', COL.gold, 2.6); }
  }

  /* ---- the fight ---- */
  function fightTick(dt, da) {
    const m = S.m, me = S.me;
    if (m.dead) return;
    phaseCheck();
    if (S.wit) witTick(dt, da);
    if (S.cond) condTick(dt, da);
    if (S.fin) finTick(dt, da);
    moveTick(da);
    if (S.orbHold > 0) S.orbHold -= da;
    if (me.dead) { if (S.acts.length) abortActs(); if (S.orbs.length) clearOrbs('the pet fell'); S.idleT = Math.max(S.idleT, 1.6); return; }
    orbUpdate();
    for (let i = S.acts.length - 1; i >= 0; i--) { const A = S.acts[i]; A.t += da; if (actTick(A, da)) S.acts.splice(i, 1); }
    if (!S.acts.length && !S.noAI && !S.corner.move && near() && !(S.wit && S.wit.exec)) { S.idleT -= da; if (S.idleT <= 0) nextAttack(); }
  }
  /* the phases: each crossing a one-way transition with its own trigger; II holds it at 50% until the Witnesses are all dead, III at 25% until the marks resolve */
  function phaseCheck() {
    const m = S.m, f = frac(), C = TUNE.cut;
    if (S.phase === 1 && f <= C[1]) { m.hp = Math.min(m.hp, C[1] * m.maxhp); toPhase(2); }
    else if (S.phase === 2 && S.wit && S.wit.done && f <= C[2]) { m.hp = Math.min(m.hp, C[2] * m.maxhp); toPhase(3); }
    else if (S.phase === 3 && S.cond && S.cond.done && f <= C[3]) { m.hp = Math.min(m.hp, C[3] * m.maxhp); toPhase(4); }
    else if (S.phase === 4 && f <= C[4]) { m.hp = Math.min(m.hp, C[4] * m.maxhp); toPhase(5); }
    if (S.phase === 2 && !(S.wit && S.wit.done)) m.hp = Math.max(m.hp, C[2] * m.maxhp + 1e-6);
    if (S.phase === 3 && !(S.cond && S.cond.done)) m.hp = Math.max(m.hp, C[3] * m.maxhp + 1e-6);
  }
  function toPhase(p) {
    const m = S.m, X = S.X; abortActs(); clearOrbs('phase ' + S.phase + ' ended'); S.orbHold = TUNE.orb.hold; S.phase = p; m.phase = p; S.stat.phaseAt[p] = Math.round(S.ft * 10) / 10; S.idleT = 1.8; S.pick = 0;
    X.flash(0.22, p >= 5 ? '#FFF0C0' : '#E0C8FF'); X.shake(lowFx() ? 5 : 10, 0.6); sfx('hum'); try { X.ring(m.x, m.y + 1.2, 0.5, 8, 1, COL.gold, 0.35); } catch (e) {}
    for (let i = 0; i < 3; i++) try { X.drop(i % 2 ? 'mp' : 'hp', S.A.cx + (Math.random() - 0.5) * 4, S.A.cy + 1 + Math.random() * 2); } catch (e) {}
    if (p === 2) { say(`PHASE II · ${PH_NAMES[2].toUpperCase()}`, 'The gates open: kill all 200 before the time runs out', COL.lilac, 3.2); startWit(); }
    else if (p === 3) { say(`PHASE III · ${PH_NAMES[3].toUpperCase()}`, 'Four marks: touch each matching post before the time runs out', COL.gold, 3.4); startCond(); }
    else if (p === 4) { say(`PHASE IV · ${PH_NAMES[4].toUpperCase()}`, 'It moves to the corners: watch where it turns', COL.gold, 3.0); S.corner.at = -1; S.idleT = 1.4; }
    else if (p === 5) { startFinal(); }
  }

  /* ---- what it does next ---- */
  const P1 = ['gaze', 'ruin', 'abyss', 'future'], P4 = ['gaze', 'revelation', 'ruin', 'crossing', 'abyss', 'annihilation', 'future'];
  // (pass 3) an orb wave due: every TUNE.orb.every attacks, never in a transition's hold
  const orbDue = () => !S.noOrbs && S.sinceOrb >= TUNE.orb.every && S.orbHold <= 0 && !S.corner.move && !(S.wit && S.wit.exec) && !(S.cond && S.cond.res);
  function nextAttack() {
    const p = S.phase; let k;
    if (orbDue() && (p !== 4 || (!S.corner.ready && S.corner.at >= 0))) { S.sinceOrb = 0; if (startOrbs()) return; }
    S.sinceOrb++;
    if (p === 1) k = P1[S.pick % 4];
    else if (p === 2) k = ['future', 'gaze'][S.pick % 2];
    else if (p === 3) k = S.cond && !S.cond.done ? ['slam', 'future3'][S.pick % 2] : P1[S.pick % 4];
    else if (p === 4) { if (!S.corner.ready) { S.sinceOrb--; goCorner(); return; } k = P4[S.pick % P4.length]; S.corner.ready = false; }
    else k = ['gaze', 'future'][S.pick % 2];
    S.pick++; start(k);
  }
  /* Phase IV: the next corner announced, then the glide there (the attack follows from it) */
  function goCorner() { const C = S.corners, cur = S.corner.at; let i = (cur < 0 ? Math.floor(Math.random() * 4) : (cur + 1 + Math.floor(Math.random() * 3)) % 4); if (i === cur) i = (i + 1) % 4;
    const P = C[i]; S.corner.move = { to: i, from: { x: S.m.x, y: S.m.y }, t: 0, ann: TUNE.corner.announce, dur: TUNE.corner.move }; S.stat.corners.push(P.name);
    S.X.text(P.x, P.y - 1.5, `It turns to the ${P.name} corner`, COL.goldHi, 15); sfx('whoosh');
    S.X.warn({ own: 'enemy', src: S.m, x: P.x, y: P.y, r: 2.2, life: TUNE.corner.announce + TUNE.corner.move, max: TUNE.corner.announce + TUNE.corner.move, color: COL.gold, drawn: () => true }); }
  function moveTick(da) { const M = S.corner.move, m = S.m; if (!M) return; M.t += da; const u = sstep(M.ann, M.ann + M.dur, M.t), P = S.corners[M.to];
    m.x = lerp(M.from.x, P.x, u); m.y = lerp(M.from.y, P.y, u);
    if (M.t >= M.ann + M.dur) { S.corner.at = M.to; S.corner.move = null; S.corner.ready = true; S.idleT = 0.35; } }
  /* the ground point under the great eye (where gazes come from) */
  function origin() { const m = S.m, A = S.A; return { x: cl(m.x, A.x0 + 0.5, A.x1 - 0.5), y: cl(m.y + 1.3, A.y0 + 0.3, A.y1 - 0.3) }; }
  const toM = (x, y, z) => { const G = GL(), gy = G ? G.GY : 0.72; return [x - S.m.x, (y - S.m.y) / gy, z || 0]; };
  function warn(A, o) { const tok = A; S.X.warn(Object.assign({ own: 'enemy', src: S.m }, o, { drawn: () => !!(tok.dead) || (o.paint ? o.paint() : false) })); }
  const busyT = () => S.acts.reduce((a, A) => a.concat(A.tents || []), []);
  // a free tendril nearest a floor point (its side first)
  function pickTent(x, used) { const left = x < S.m.x, cand = left ? [2, 3, 1, 4, 0, 5] : [8, 9, 7, 10, 6, 11]; for (const i of cand) if (!used.includes(i)) return i; for (let i = 0; i < 12; i++) if (!used.includes(i)) return i; return 0; }
  // distance from a point to a segment (x, y) + (cos a, sin a) * [0, len]
  function segD(px, py, x, y, a, len) { const ux = Math.cos(a), uy = Math.sin(a), t = cl((px - x) * ux + (py - y) * uy, 0, len); return Math.hypot(px - x - ux * t, py - y - uy * t); }
  function start(kind) {
    const me = S.me, m = S.m, X = S.X, A = S.A, O = origin(); let Ac = null;
    if (kind === 'gaze') { const T = TUNE.gaze, a = Math.atan2(me.y - O.y, me.x - O.x); Ac = { kind, t: 0, a, x: O.x, y: O.y, tell: T.track + T.lock, locked: false, dur: T.track + T.lock + 0.6, tents: [] }; sfx('hum'); }
    else if (kind === 'ruin') { const T = TUNE.ruin, n = 6, w = (A.x1 - A.x0) / n, par = Math.random() < 0.5 ? 0 : 1, used = busyT(); Ac = { kind, t: 0, list: [], tents: [] };
      const PAIRS = [[2, 3], [4, 5], [0, 1], [6, 7], [10, 11], [8, 9]];   // (the west lanes the west tendrils', the east the east's)
      for (let L = 0; L < n; L++) { const wave = (L + par) % 2, at = T.first + wave * T.gap, x = A.x0 + w * (L + 0.5), pr = PAIRS[L]; Ac.tents.push(pr[0], pr[1]);
        Ac.list.push({ L, x, w, at, wave, pr, hit: false }); warn(Ac, { shape: 'line', x, y: A.y0 - 0.4, a: PI / 2, len: A.y1 - A.y0 + 0.8, w: w * 0.96, life: at, max: at, color: wave ? '#C890FF' : '#8A4AE0', paint: () => true }); }
      Ac.dur = T.first + T.gap + 0.9; sfx('whoosh'); }
    else if (kind === 'abyss') { const T = TUNE.abyss, c = { x: cl(m.x, A.x0 + 1, A.x1 - 1), y: cl(m.y + 2.2, A.y0 + 1, A.y1 - 1) }; Ac = { kind, t: 0, x: c.x, y: c.y, r: T.r, t1: T.outer, t2: T.outer + T.inner, hit1: false, hit2: false, dur: T.outer + T.inner + 0.7, tents: [] };
      warn(Ac, { x: c.x, y: c.y, r: 30, life: Ac.t1, max: Ac.t1, color: COL.violet, paint: () => true });
      warn(Ac, { x: c.x, y: c.y, r: T.r, life: Ac.t2, max: Ac.t2, color: COL.gold, paint: () => Ac.t < Ac.t1 }); sfx('hum'); }
    else if (kind === 'future' || kind === 'future3') { const T = TUNE.future; Ac = { kind: 'future', t: 0, n: kind === 'future3' ? 3 : T.n, every: T.every, list: [], next: 0.15, dur: 0, tents: [] }; Ac.dur = 0.15 + Ac.n * T.every + T.delay + 0.5; sfx('sparkle'); }
    else if (kind === 'slam') { const T = TUNE.slam; let x = me.x, y = me.y;
      // (kept off the posts whose marks are still on the pet: the way between them stays open)
      if (S.cond && !S.cond.done) for (const p of S.posts) { const mk = S.cond.marks.find(q => q.kind === p.kind); if (mk && !mk.on && Math.hypot(x - p.x, y - p.y) < T.r + TUNE.cond.postR + 0.4) { const a = Math.atan2(y - p.y, x - p.x), d = T.r + TUNE.cond.postR + 0.5; x = p.x + Math.cos(a) * d; y = p.y + Math.sin(a) * d; } }
      const ti = pickTent(x, busyT()); Ac = { kind, t: 0, x, y, r: T.r, at: T.tell, ti, hit: false, dur: T.tell + 0.8, tents: [ti] }; warn(Ac, { x, y, r: T.r, life: T.tell, max: T.tell, color: '#B070FF' }); sfx('whoosh'); }
    else if (kind === 'revelation') { const T = TUNE.rev, pk = pockets(3, T.pocket); Ac = { kind, t: 0, tell: T.tell, pockets: pk, hit: false, dur: T.tell + 0.7, tents: [] };
      warn(Ac, { x: A.cx, y: A.cy, r: 30, life: T.tell, max: T.tell, color: COL.gold, paint: () => true }); sfx('hum'); }
    else if (kind === 'crossing') { const T = TUNE.cross, c = { x: S.m.x, y: S.m.y }, d0 = Math.atan2(A.cy - c.y, A.cx - c.x), ux = Math.cos(d0), uy = Math.sin(d0), la = d0 + PI / 2;
      // lanes across the platform, perpendicular to its look from the corner, struck one after another away from it
      let lo = 1e9, hi = -1e9; for (const [px, py] of [[A.x0, A.y0], [A.x1, A.y0], [A.x1, A.y1], [A.x0, A.y1]]) { const s = (px - c.x) * ux + (py - c.y) * uy; lo = Math.min(lo, s); hi = Math.max(hi, s); }
      const n = Math.ceil((hi - lo) / T.w), used = []; Ac = { kind, t: 0, list: [], tents: [] };
      for (let i = 0; i < n; i++) { const s = lo + T.w * (i + 0.5), px = c.x + ux * s, py = c.y + uy * s, L = 24, x = px - Math.cos(la) * L / 2, y = py - Math.sin(la) * L / 2, at = T.first + i * T.gap, ti = [0, 6, 2, 8, 4, 10, 1, 7, 3, 9, 5, 11][i % 12];
        used.push(ti); Ac.tents.push(ti); Ac.list.push({ x, y, a: la, len: L, w: T.w, at, ti, hit: false, mx: px, my: py }); warn(Ac, { shape: 'line', x, y, a: la, len: L, w: T.w * 0.96, life: at, max: at, color: i % 2 ? '#C890FF' : '#8A4AE0', paint: () => true }); }
      Ac.dur = T.first + n * T.gap + 0.8; sfx('whoosh'); }
    else if (kind === 'annihilation') { const T = TUNE.anni, pk = pockets(1, T.pocket, 3.0); Ac = { kind, t: 0, pockets: pk, list: [], next: 0.1, hit: false, dur: T.rec + T.delay + 0.8, tents: [] };
      warn(Ac, { x: A.cx, y: A.cy, r: 30, life: T.fire, max: T.fire, color: COL.gold, paint: () => true }); sfx('hum'); say('REFLECTED ANNIHILATION', 'Lead its marks away from the pocket, then stand in it', COL.gold, 1.8); }
    if (!Ac) return null; S.acts.push(Ac); return Ac;
  }
  /* safe pockets on the platform: n of them, kept apart and clear of its corner; the first within reach of the pet (dist from it, if given) */
  function pockets(n, r, dist) { const A = S.A, me = S.me, out = [], m = S.m;
    const ok = (x, y) => inPlat(x, y, -r - 0.3) && Math.hypot(x - m.x, y - m.y) > 3.2 && !out.some(p => Math.hypot(p.x - x, p.y - y) < r * 3.2);
    for (let tries = 0; tries < 80 && !out.length; tries++) { const a = Math.random() * TAU, d = dist ? dist * (0.85 + Math.random() * 0.3) : 1.5 + Math.random() * 3, x = me.x + Math.cos(a) * d, y = me.y + Math.sin(a) * d; if (ok(x, y)) out.push({ x, y, r }); }
    for (let tries = 0; tries < 200 && out.length < n; tries++) { const x = lerp(A.x0, A.x1, Math.random()), y = lerp(A.y0, A.y1, Math.random()); if (ok(x, y)) out.push({ x, y, r }); }
    if (!out.length) out.push({ x: A.cx, y: A.cy + 2, r }); return out; }
  // an attack's own clock: true when it is done
  function actTick(Ac, dt) {
    const t = Ac.t, t0 = t - dt, cross = x => t0 < x && t >= x, me = S.me, X = S.X, W = S.want, A = S.A;
    if (Ac.dead) return true;
    if (Ac.kind === 'orbs') return orbsTick(Ac, dt);
    if (Ac.kind === 'gaze') { const T = TUNE.gaze; W.glow = Math.max(W.glow, 0.8 + 0.8 * cl(t / Ac.tell)); W.pupil = Math.min(W.pupil, 0.12); if (t < Ac.tell) W.lean = Math.min(W.lean, -0.85 * sstep(0, Ac.tell, t)); W.aim = true;
      if (t < T.track) { const want = Math.atan2(me.y - Ac.y, me.x - Ac.x); Ac.a += angW(want - Ac.a) * Math.min(1, dt * 5); }
      else if (!Ac.locked) { Ac.locked = true; sfx('crack'); for (let i = -1; i <= 1; i++) warn(Ac, { shape: 'line', x: Ac.x, y: Ac.y, a: Ac.a + i * T.spread, len: T.len, w: T.w, life: T.lock, max: T.lock, color: COL.gold }); X.text(me.x, me.y - 1.4, 'Locked: step into a gap', COL.goldHi, 13); }
      if (cross(Ac.tell)) { S.fx.push({ kind: 'gaze', x: Ac.x, y: Ac.y, a: Ac.a, spread: T.spread, len: T.len, w: T.w, t: 0, life: 0.55 }); X.shake(lowFx() ? 5 : 10, 0.3); sfx('roar'); try { X.flash(0.1, '#FFF0C0'); } catch (e) {}
        impactFx('gaze', { shape: 'beams', x: Ac.x, y: Ac.y, a: Ac.a, spread: T.spread, len: T.len, w: T.w }, 1.0);
        if (!me.dead) for (let i = -1; i <= 1; i++) if (segD(me.x, me.y, Ac.x, Ac.y, Ac.a + i * T.spread, T.len) < T.w / 2 + me.r * 0.4) { hurt(T.k, { tag: 'gaze' }); break; } }
      return t >= Ac.dur; }
    if (Ac.kind === 'ruin') { const T = TUNE.ruin; if (t < T.first) W.lean = Math.min(W.lean, -0.5 * sstep(0, T.first, t));
      for (const L of Ac.list) { const lead = L.at - t; L.pr.forEach((ti, h) => { const a = S.tent[ti], ox = L.x + (h ? 0.28 : -0.28) * L.w;
          if (lead > 0.32) { a.wantMode = 'wind'; a.wantK = sstep(0, 0.6, t / Math.max(0.4, L.at - 0.32)); a.wantGlow = 1; }
          else if (lead > -0.55) { a.wantMode = 'lane'; a.wantQ = toM(ox, A.y0 - 0.2); a.wantQ2 = toM(ox, A.y1 + 0.2); a.wantK = lead > 0 ? 1 - lead / 0.32 * 0.4 : 1; a.wantGlow = 1; a.snap = lead <= 0; }
          else if (lead > -1.1) { a.wantMode = 'lane'; a.wantQ = toM(ox, A.y0 - 0.2); a.wantQ2 = toM(ox, A.y1 + 0.2); a.wantK = 1 + (lead + 0.55) / 0.55; } });
        if (!L.hit && t >= L.at) { L.hit = true; impactLane(L.x, A.y0 - 0.4, PI / 2, A.y1 - A.y0 + 0.8, L.w, 'ruin'); if (!me.dead && Math.abs(me.x - L.x) < L.w / 2 + me.r * 0.3 && me.y > A.y0 - 1 && me.y < A.y1 + 1) hurt(T.k, { tag: 'ruin', ground: true }); } }
      return t >= Ac.dur; }
    if (Ac.kind === 'abyss') { const T = TUNE.abyss; W.glow = Math.max(W.glow, 1.0); W.pupil = Math.min(W.pupil, t < Ac.t1 ? 0.6 : 0.1); if (t < Ac.t1) W.lean = Math.min(W.lean, -0.9 * sstep(0, Ac.t1, t)); else if (t < Ac.t2) W.lean = Math.min(W.lean, -0.6 * sstep(Ac.t1 + 0.3, Ac.t2, t));
      if (cross(Ac.t1)) { S.fx.push({ kind: 'outer', x: Ac.x, y: Ac.y, r: Ac.r, t: 0, life: 0.8 }); X.shake(lowFx() ? 6 : 14, 0.45); sfx('crash'); X.flash(0.15, '#E8D0FF'); impactFx('abyss-outer', { shape: 'outside', x: Ac.x, y: Ac.y, r: Ac.r }, 0.9);
        if (!me.dead && Math.hypot(me.x - Ac.x, me.y - Ac.y) > Ac.r - me.r * 0.4 && inPlat(me.x, me.y, 2)) hurt(T.k, { tag: 'abyss-outer', ground: true });
        warn(Ac, { x: Ac.x, y: Ac.y, r: Ac.r, life: T.inner, max: T.inner, color: COL.red, paint: () => true }); }
      if (cross(Ac.t2)) { S.fx.push({ kind: 'inner', x: Ac.x, y: Ac.y, r: Ac.r, t: 0, life: 0.7 }); X.shake(lowFx() ? 6 : 14, 0.45); sfx('crash'); impactFx('abyss-inner', { shape: 'circle', x: Ac.x, y: Ac.y, r: Ac.r }, 0.9);
        if (!me.dead && Math.hypot(me.x - Ac.x, me.y - Ac.y) < Ac.r + me.r * 0.4) hurt(T.k, { tag: 'abyss-inner', ground: true }); }
      return t >= Ac.dur; }
    if (Ac.kind === 'future') { const T = TUNE.future; W.glow = Math.max(W.glow, 0.9);
      if (Ac.list.length < Ac.n && t >= Ac.next) { Ac.next += Ac.every; const s = { x: me.x, y: me.y, at: t + T.delay, born: t, hit: false }; Ac.list.push(s); warn(Ac, { x: s.x, y: s.y, r: T.r, life: T.delay, max: T.delay, color: COL.gold, paint: () => true }); sfx('sparkle'); }
      for (const s of Ac.list) if (!s.hit && t >= s.at) { s.hit = true; S.fx.push({ kind: 'sigil', x: s.x, y: s.y, r: T.r, t: 0, life: 0.5 }); impactFx('future', { shape: 'circle', x: s.x, y: s.y, r: T.r }, 0.2); X.shake(lowFx() ? 3 : 6, 0.2); sfx('thud'); if (!me.dead && Math.hypot(me.x - s.x, me.y - s.y) < T.r + me.r * 0.4) hurt(T.k, { tag: 'future', ground: true }); }
      return t >= Ac.dur && Ac.list.every(s => s.hit); }
    if (Ac.kind === 'slam') { const a = S.tent[Ac.ti], lead = Ac.at - t; if (lead > 0) W.lean = Math.min(W.lean, -0.35 * sstep(Ac.at, 0, lead));
      if (lead > 0.3) { a.wantMode = 'wind'; a.wantK = sstep(0, 0.6, t / Math.max(0.4, Ac.at - 0.3)); a.wantGlow = 1; }
      else if (lead > -0.5) { a.wantMode = 'strike'; a.wantQ = toM(Ac.x, Ac.y); a.wantK = 1; a.wantGlow = 1; a.snap = lead <= 0; }
      if (!Ac.hit && t >= Ac.at) { Ac.hit = true; impact(Ac.x, Ac.y, Ac.r); if (!me.dead && Math.hypot(me.x - Ac.x, me.y - Ac.y) < Ac.r + me.r * 0.4) hurt(TUNE.slam.k, { tag: 'slam', ground: true }); }
      return t >= Ac.dur; }
    if (Ac.kind === 'revelation') { W.glow = Math.max(W.glow, 0.8 + 0.9 * cl(t / Ac.tell)); W.pupil = Math.min(W.pupil, 0.12); if (t < Ac.tell) W.lean = Math.min(W.lean, -0.8 * sstep(0, Ac.tell, t)); W.aim = true;
      if (cross(Ac.tell)) { Ac.hit = true; S.fx.push({ kind: 'reveal', pockets: Ac.pockets, t: 0, life: 0.7 }); X.shake(lowFx() ? 6 : 12, 0.4); sfx('roar'); try { X.flash(0.12, '#FFF0C0'); } catch (e) {} impactFx('revelation', { shape: 'field', pockets: Ac.pockets }, 1.0);
        if (!me.dead && inPlat(me.x, me.y, 2.5) && !Ac.pockets.some(p => Math.hypot(me.x - p.x, me.y - p.y) < p.r - me.r * 0.3)) hurt(TUNE.rev.k, { tag: 'revelation' }); }
      return t >= Ac.dur; }
    if (Ac.kind === 'crossing') { const T = TUNE.cross; if (t < T.first) W.lean = Math.min(W.lean, -0.5 * sstep(0, T.first, t));
      for (const L of Ac.list) { const a = S.tent[L.ti], lead = L.at - t, mid = { x: L.mx, y: L.my }, e0 = { x: mid.x - Math.cos(L.a) * 7, y: mid.y - Math.sin(L.a) * 7 }, e1 = { x: mid.x + Math.cos(L.a) * 7, y: mid.y + Math.sin(L.a) * 7 };
        if (lead > 0.3 && lead < 1.6) { a.wantMode = 'wind'; a.wantK = sstep(1.6, 0.4, lead); a.wantGlow = 1; }
        else if (lead <= 0.3 && lead > -0.6) { a.wantMode = 'lane'; a.wantQ = toM(e0.x, e0.y); a.wantQ2 = toM(e1.x, e1.y); a.wantK = 1; a.wantGlow = 1; a.snap = lead <= 0; }
        if (!L.hit && t >= L.at) { L.hit = true; impactLane(L.x, L.y, L.a, L.len, L.w, 'crossing'); if (!me.dead && segD(me.x, me.y, L.x, L.y, L.a, L.len) < L.w / 2 + me.r * 0.3) hurt(T.k, { tag: 'crossing', ground: true }); } }
      return t >= Ac.dur; }
    if (Ac.kind === 'annihilation') { const T = TUNE.anni; W.glow = Math.max(W.glow, 0.8 + 0.9 * cl(t / T.fire)); W.pupil = Math.min(W.pupil, 0.14); if (t < T.fire) W.lean = Math.min(W.lean, -0.75 * sstep(T.rec * 0.5, T.fire, t)); W.aim = true;
      if (t < T.rec && t >= Ac.next) { Ac.next += T.every; const s = { x: me.x, y: me.y, at: t + T.delay, hit: false }; Ac.list.push(s); warn(Ac, { x: s.x, y: s.y, r: TUNE.future.r, life: T.delay, max: T.delay, color: COL.gold, paint: () => true }); sfx('sparkle'); }
      if (cross(T.fire)) { Ac.hit = true; S.fx.push({ kind: 'reveal', pockets: Ac.pockets, t: 0, life: 0.7 }); X.shake(lowFx() ? 6 : 12, 0.4); sfx('roar'); try { X.flash(0.12, '#FFF0C0'); } catch (e) {} impactFx('annihilation', { shape: 'field', pockets: Ac.pockets }, 1.0);
        if (!me.dead && inPlat(me.x, me.y, 2.5) && !Ac.pockets.some(p => Math.hypot(me.x - p.x, me.y - p.y) < p.r - me.r * 0.3)) hurt(T.k, { tag: 'annihilation' }); }
      for (const s of Ac.list) if (!s.hit && t >= s.at) { s.hit = true; S.fx.push({ kind: 'sigil', x: s.x, y: s.y, r: TUNE.future.r, t: 0, life: 0.5 }); impactFx('annihilation-sigil', { shape: 'circle', x: s.x, y: s.y, r: TUNE.future.r }, 0.2); X.shake(lowFx() ? 3 : 6, 0.2); sfx('thud'); if (!me.dead && Math.hypot(me.x - s.x, me.y - s.y) < TUNE.future.r + me.r * 0.4) hurt(TUNE.future.k, { tag: 'annihilation-sigil', ground: true }); }
      return t >= Ac.dur && Ac.list.every(s => s.hit); }
    return true;
  }
  function abortActs() { for (const Ac of S.acts) Ac.dead = true; S.acts.length = 0; S.idleT = Math.max(S.idleT, 1.0); }
  function impact(x, y, r, tag) { const X = S.X; X.shake(lowFx() ? 4 : 8, 0.22); sfx('thud'); try { X.ring(x, y, 0.3, r * 1.4, 0.45, COL.violet, 0.2); } catch (e) {} S.fx.push({ kind: 'slam', x, y, r, t: 0, life: 0.55 });
    impactFx(tag || 'slam', { shape: 'circle', x, y, r }, 0.7);
    if (!calm()) for (let i = 0; i < 8; i++) { const a = Math.random() * TAU; try { X.part({ kind: 'spark', x, y, vx: Math.cos(a) * 4, vy: Math.sin(a) * 3 - 2, life: 0.45, max: 0.45, size: 2.5, color: i % 2 ? COL.rain : COL.lilac }); } catch (e) {} } }
  function impactLane(x, y, a, len, w, tag) { const X = S.X; X.shake(lowFx() ? 4 : 9, 0.25); sfx('thud'); S.fx.push({ kind: 'lane', x, y, a, len, w, t: 0, life: 0.6 });
    impactFx(tag || 'lane', { shape: 'lane', x, y, a, len, w }, 0.6);
    if (!calm()) for (let i = 0; i < 10; i++) { const u = Math.random() * len, px = x + Math.cos(a) * u, py = y + Math.sin(a) * u; if (!inPlat(px, py, 0.5)) continue; try { X.part({ kind: 'spark', x: px, y: py, vx: (Math.random() - 0.5) * 3, vy: -2 - Math.random() * 3, life: 0.5, max: 0.5, size: 2.5, color: i % 2 ? COL.rain : COL.lilac }); } catch (e) {} } }

  /* ================= (R13 pass 3) every blow lands where it strikes =================
     impactFx(tag, H, kick): the struck floor itself, the exact shape of the blow's hitbox (H.shape: 'circle' x y r, 'lane' x y a len w,
     'beams' x y a spread len w (three), 'outside' x y r (the platform outside a ring), 'field' pockets (the platform but its safe
     pockets)) flashing white-violet at the moment the damage is dealt, then Sadness's marks of it: the stone's glass fracturing (cracks
     radiating along the shape, lit violet from inside, fading) and the thin water rippling out from it (recovery). Drawn on the floor in
     2D (with or without the GPU painter), so every death has its visible cause; the record (S.stat.impacts) carries the same geometry
     the damage was tested against. kick: how hard the blow throws its body forward (the lean's spring). */
  const IMP = { life: 1.3, flash: 0.34 };
  const IMPN = { circle: 1, lane: 1, beams: 1, outside: 1, field: 1 };
  function zig(out, x, y, a, len, n, jit) { let px = x, py = y; const ux = Math.cos(a), uy = Math.sin(a); for (let i = 1; i <= n; i++) { const u = i / n, j = i < n ? (Math.random() - 0.5) * 2 * jit : 0, qx = x + ux * len * u - uy * j, qy = y + uy * len * u + ux * j; out.push(px, py, qx, qy); px = qx; py = qy; } return out; }
  function cracks(f) { const out = [], lf = lowFx(), A = S.A;
    if (f.shape === 'circle') { const n = lf ? 4 : f.r < 0.9 ? 5 : 8; for (let i = 0; i < n; i++) { const a = (i + Math.random() * 0.6) / n * TAU; zig(out, f.x + Math.cos(a) * f.r * 0.08, f.y + Math.sin(a) * f.r * 0.08, a, f.r * (0.8 + 0.35 * Math.random()), 4, f.r * 0.1); }
      if (!lf && f.r >= 0.9) { const a0 = Math.random() * TAU; for (let k = 0; k < 3; k++) { const b = a0 + k * 2.1; let px = f.x + Math.cos(b) * f.r * 0.62, py = f.y + Math.sin(b) * f.r * 0.62; for (let i = 1; i <= 4; i++) { const c = b + i * 0.28, rr = f.r * (0.6 + 0.06 * Math.random()), qx = f.x + Math.cos(c) * rr, qy = f.y + Math.sin(c) * rr; out.push(px, py, qx, qy); px = qx; py = qy; } } } }
    else if (f.shape === 'lane') { zig(out, f.x, f.y, f.a, f.len, Math.max(4, Math.round(f.len / 0.9)), f.w * 0.16); const nb = lf ? 3 : Math.round(f.len / 1.6); for (let i = 0; i < nb; i++) { const u = (i + 0.5) / nb * f.len, bx = f.x + Math.cos(f.a) * u, by = f.y + Math.sin(f.a) * u; zig(out, bx, by, f.a + (Math.random() < 0.5 ? -1 : 1) * (0.6 + Math.random() * 0.6), f.w * (0.3 + 0.2 * Math.random()), 2, f.w * 0.06); } }
    else if (f.shape === 'beams') { for (let k = -1; k <= 1; k++) { const a = f.a + k * f.spread, L = Math.min(f.len, 18); zig(out, f.x, f.y, a, L, Math.round(L / 1.1), f.w * 0.14); if (!lf) for (let i = 1; i < 6; i++) { const u = i / 6 * L, bx = f.x + Math.cos(a) * u, by = f.y + Math.sin(a) * u; zig(out, bx, by, a + (i % 2 ? 0.8 : -0.8), f.w * 0.4, 2, f.w * 0.05); } } }
    else if (f.shape === 'outside') { const n = lf ? 6 : 12; for (let i = 0; i < n; i++) { const a = (i + Math.random() * 0.5) / n * TAU; zig(out, f.x + Math.cos(a) * f.r, f.y + Math.sin(a) * f.r, a, 1.6 + Math.random() * 2.6, 4, 0.22); } }
    else if (f.shape === 'field') { const n = lf ? 6 : 12; for (let i = 0; i < n; i++) { const x = lerp(A.x0, A.x1, Math.random()), y = lerp(A.y0, A.y1, Math.random()); zig(out, x, y, Math.random() * TAU, 2 + Math.random() * 3, 4, 0.3); } }
    return out; }
  // where the water rings start (a blow's own points)
  function ripPts(f) { if (f.shape === 'circle') return [[f.x, f.y, f.r]]; if (f.shape === 'lane') return [0.2, 0.5, 0.8].map(u => [f.x + Math.cos(f.a) * f.len * u, f.y + Math.sin(f.a) * f.len * u, f.w * 0.5]);
    if (f.shape === 'beams') return [-1, 0, 1].map(k => [f.x + Math.cos(f.a + k * f.spread) * 4, f.y + Math.sin(f.a + k * f.spread) * 4, f.w * 0.5]);
    if (f.shape === 'outside') return [[f.x, f.y, f.r]]; return (f.pockets || []).map(p => [p.x, p.y, p.r]).concat([[S.A.cx, S.A.cy, 2]]); }
  function impactFx(tag, H, kick) { if (!S) return null; const f = Object.assign({ kind: 'imp', tag, t: 0, life: H.life || IMP.life }, H); f.cr = cracks(f); f.rp = ripPts(f);
    // (a crowd's small blows, the Witnesses' bites and the orbs' bursts, never more than a few marks at once: the bosses' own always drawn)
    if (tag === 'witness' || tag === 'orb') { let n = 0; for (const q of S.fx) if (q.kind === 'imp' && q.tag === tag) n++; if (n >= (lowFx() ? 4 : 10)) { const i = S.fx.findIndex(q => q.kind === 'imp' && q.tag === tag); if (i >= 0) S.fx.splice(i, 1); } }
    S.fx.push(f); const g = H.shape === 'circle' ? { x: +H.x.toFixed(2), y: +H.y.toFixed(2), r: H.r } : H.shape === 'lane' ? { x: +H.x.toFixed(2), y: +H.y.toFixed(2), a: +H.a.toFixed(3), len: +H.len.toFixed(2), w: H.w } : H.shape === 'beams' ? { x: +H.x.toFixed(2), y: +H.y.toFixed(2), a: +H.a.toFixed(3), spread: H.spread, w: H.w } : H.shape === 'outside' ? { x: +H.x.toFixed(2), y: +H.y.toFixed(2), r: H.r } : { pockets: (H.pockets || []).length };
    S.stat.impacts.push({ tag, shape: H.shape, at: +S.ft.toFixed(2), frame: S.frame || 0, g }); if (S.stat.impacts.length > 120) S.stat.impacts.splice(0, 20);
    if (kick) kickLean(kick);
    if (!calm() && !lowFx() && tag !== 'witness') for (const [x, y] of f.rp.slice(0, 3)) for (let i = 0; i < 4; i++) { const a = Math.random() * TAU; try { S.X.part({ kind: 'spark', x, y, vx: Math.cos(a) * 2.2, vy: -2.5 - Math.random() * 2.5, life: 0.5, max: 0.5, size: 2, color: i % 2 ? '#DDF4FF' : COL.lilac }); } catch (e) {} }
    return f; }
  function kickLean(k) { const P = S.pose; P.leanV += 7 * k * (calm() ? 0.5 : 1); }
  /* the struck shape as a path (screen), for the flash and its rim */
  function impPath(c, f, T) { const X = S.X, A = S.A;
    if (f.shape === 'circle') { c.moveTo(X.sx(f.x) + f.r * T, X.sy(f.y)); c.arc(X.sx(f.x), X.sy(f.y), f.r * T, 0, TAU); return false; }
    if (f.shape === 'lane' || f.shape === 'beams') { const L = f.shape === 'lane' ? [[f.a, f.len]] : [[f.a - f.spread, f.len], [f.a, f.len], [f.a + f.spread, f.len]];
      for (const [a, len] of L) { const ux = Math.cos(a), uy = Math.sin(a), hw = f.w / 2, p = [[f.x - uy * hw, f.y + ux * hw], [f.x + ux * len - uy * hw, f.y + uy * len + ux * hw], [f.x + ux * len + uy * hw, f.y + uy * len - ux * hw], [f.x + uy * hw, f.y - ux * hw]];
        c.moveTo(X.sx(p[0][0]), X.sy(p[0][1])); for (let i = 1; i < 4; i++) c.lineTo(X.sx(p[i][0]), X.sy(p[i][1])); c.closePath(); } return false; }
    if (f.shape === 'outside' || f.shape === 'field') { c.rect(X.sx(A.x0), X.sy(A.y0), (A.x1 - A.x0) * T, (A.y1 - A.y0) * T);
      const holes = f.shape === 'outside' ? [{ x: f.x, y: f.y, r: f.r }] : (f.pockets || []); for (const p of holes) { c.moveTo(X.sx(p.x) + p.r * T, X.sy(p.y)); c.arc(X.sx(p.x), X.sy(p.y), p.r * T, 0, TAU, true); } return true; }
    return false; }
  function drawImp(c, f, T) { const X = S.X, u = cl(f.t / f.life), fl = 1 - cl(f.t / IMP.flash), A = S.A, lf = lowFx();
    c.save();
    if (fl > 0) { // the blow itself: its exact floor, white-hot violet, with a hard rim
      c.globalCompositeOperation = 'lighter'; c.beginPath(); const eo = impPath(c, f, T); c.fillStyle = hexA('#E4D4FF', 0.62 * fl * fl); eo ? c.fill('evenodd') : c.fill();
      c.globalCompositeOperation = 'source-over'; c.strokeStyle = hexA('#FFFFFF', 0.95 * fl); c.lineWidth = Math.max(2, T * 0.11); c.stroke(); }
    // the stone's glass fracturing (clipped to the platform): a dark seam under a lit one, violet light inside while it is fresh
    if (f.cr && f.cr.length) { c.save(); c.beginPath(); c.rect(X.sx(A.x0), X.sy(A.y0), (A.x1 - A.x0) * T, (A.y1 - A.y0) * T); c.clip(); const al = Math.pow(1 - u, 0.6); c.beginPath(); const C = f.cr; for (let i = 0; i < C.length; i += 4) { c.moveTo(X.sx(C[i]), X.sy(C[i + 1])); c.lineTo(X.sx(C[i + 2]), X.sy(C[i + 3])); }
      c.lineCap = 'round'; c.strokeStyle = hexA('#0A0618', 0.55 * al); c.lineWidth = Math.max(2, T * 0.09); c.stroke(); c.strokeStyle = hexA(u < 0.45 ? '#F2E6FF' : '#CFE6FF', 0.9 * al); c.lineWidth = Math.max(1, T * 0.035); c.stroke();
      if (!lf && u < 0.5) { c.globalCompositeOperation = 'lighter'; c.strokeStyle = hexA(COL.violet, 0.45 * (1 - u * 2)); c.lineWidth = Math.max(2, T * 0.16); c.stroke(); } c.restore(); }
    // the thin water rippling out from it
    if (f.rp && !(lf && f.tag === 'witness')) { c.globalCompositeOperation = 'source-over'; c.lineWidth = Math.max(1, T * 0.045); for (const [x, y, r] of f.rp) for (let k = 0; k < (lf ? 1 : 2); k++) { const v = cl(u * 1.15 - k * 0.22); if (v <= 0 || v >= 1) continue; c.strokeStyle = hexA('#DFF4FF', 0.6 * (1 - v)); c.beginPath(); c.ellipse(X.sx(x), X.sy(y), (r + 2.4 * v) * T, (r + 2.4 * v) * T * 0.92, 0, 0, TAU); c.stroke(); } }
    c.restore(); }

  /* ================= (R13 pass 3) where its tendrils touch Mirror Lake: rings on the water ================= */
  function ripTick(dt) { const G = GL(); if (!G || !S.P || S.pose.rise < 1 || S.mode === 'dead') return; const an = G.anchors(S.P, 0.1); if (!an || !an.tips) return;
    const m = S.m, gy = G.GY, cm = calm();
    for (let i = 0; i < an.tips.length; i++) { const tp = an.tips[i], st = S.tipRip[i]; st.t -= dt; if (tp[2] > 0.5) continue; const x = m.x + tp[0], y = m.y + tp[1] * gy, mvd = Math.hypot(x - st.x, y - st.y);
      if (st.t <= 0 || mvd > 0.7) { addRip(x, y, tp[2] < 0.22 ? 1 : 0.7, i, tp[2]); st.t = (cm ? 0.95 : 0.5) + Math.random() * 0.35; st.x = x; st.y = y; } } }
  function addRip(x, y, s, src, z) { const max = lowFx() ? 10 : 28; let R = null; if (S.rip.length >= max) { R = S.rip.shift(); } R = R || {}; R.x = x; R.y = y; R.s = s; R.t = 0; R.life = calm() ? 1.9 : 1.5; R.src = src; S.rip.push(R);
    S.stat.ripples++; if (src != null && src >= 0) { S.stat.ripLog.push({ tip: src, x: +x.toFixed(2), y: +y.toFixed(2), z: +(z || 0).toFixed(2), t: +S.bt.toFixed(2) }); if (S.stat.ripLog.length > 40) S.stat.ripLog.shift(); } }
  function drawRips(c, T) { if (!S.rip.length) return; const X = S.X; c.save(); c.lineWidth = Math.max(1, T * 0.04);
    for (const R of S.rip) { const u = cl(R.t / R.life); for (let k = 0; k < 2; k++) { const v = cl(u * 1.2 - k * 0.25); if (v <= 0 || v >= 1) continue; const r = T * (0.12 + 1.25 * v) * R.s; c.strokeStyle = hexA(k ? '#BFE8FF' : '#E8F8FF', 0.6 * (1 - v)); c.beginPath(); c.ellipse(X.sx(R.x), X.sy(R.y), r, r * 0.62, 0, 0, TAU); c.stroke(); }
      if (u < 0.3 && R.src >= 0) { c.fillStyle = hexA(COL.gold, 0.7 * (1 - u / 0.3)); c.beginPath(); c.ellipse(X.sx(R.x), X.sy(R.y), T * 0.09, T * 0.06, 0, 0, TAU); c.fill(); } }
    c.restore(); }


  /* ================= (R13 pass 3) the Witnesses' bite: warned, gathered, lunged, landed, recovered =================
     Before, a Witness hurt the pet by touching it (the engine's contact blow, no warning). Now each closes in, stops, and gathers
     (0.5 s: squashed down, its eye blazing, a ring on the floor where it will land), lunges (0.14 s) and bites that ring: the pet is
     hurt only if it is still inside it (a small glass crack and ripple mark the bite, hit or miss); then it recovers (0.6 s) before it
     can bite again. No more than six gather at once (the two hundred cannot all bite together). Their health, damage and number are
     unchanged. */
  const WB = { range: 1.45, wind: 0.5, lunge: 0.14, rec: 0.6, r: 0.75, max: 6 };
  function regWitAI() { try { if (typeof DunAI !== 'undefined' && DunAI.mon && !DunAI.mon.yogwitness) DunAI.mon.yogwitness = (m, A) => { if (S && m.yogWit) witAI(m, A); else if (A && A.steer) A.steer(A.sp); }; } catch (e) { /* (the contact blow, as before) */ } }
  function witAI(m, A) { const me = S.me, X = S.X; m.atkCd = Math.max(m.atkCd || 0, 0.5);   // (the engine's contact blow held off: its bite is its blow)
    const W = m.yw || (m.yw = { st: 'walk', t: Math.random() * 0.4 }); W.t += A.dt;
    if (m.yogFrozen || m.freeze > 0 || S.mode !== 'fight') { if (W.st !== 'walk') { W.st = 'walk'; W.t = 0; } m.mode = ''; return; }
    if (W.st === 'walk') { m.mode = ''; A.steer(A.sp);
      if (A.d < WB.range && W.t > 0.35 && S.witAtk < WB.max && !me.dead) { W.st = 'wind'; W.t = 0; const d = Math.max(0.01, A.d); W.tx = me.x; W.ty = me.y; W.ux = (me.x - m.x) / d; W.uy = (me.y - m.y) / d; S.witAtk++;
        try { X.warn({ own: 'enemy', src: m, x: W.tx, y: W.ty, r: WB.r, life: WB.wind + WB.lunge, max: WB.wind + WB.lunge, color: '#C890FF', drawn: () => W.st !== 'wind' && W.st !== 'lunge' }); } catch (e) {} } }
    else if (W.st === 'wind') { m.mode = 'wind'; m.face = W.ux >= 0 ? 1 : -1;
      if (W.t < WB.wind * 0.8) { const v = 0.6 * A.dt; m.x -= W.ux * v; m.y -= W.uy * v; }   // (drawn back a little: the anticipation)
      if (W.t >= WB.wind) { W.st = 'lunge'; W.t = 0; W.fx = m.x; W.fy = m.y; } }
    else if (W.st === 'lunge') { m.mode = 'wind'; const u = Math.min(1, W.t / WB.lunge), ex = W.tx - W.ux * 0.35, ey = W.ty - W.uy * 0.35, nx = lerp(W.fx, ex, eout(u)), ny = lerp(W.fy, ey, eout(u)); if (inPlat(nx, ny, 0.2)) { m.x = nx; m.y = ny; }
      if (u >= 1) { W.st = 'rec'; W.t = 0; S.stat.witBites++; impactFx('witness', { shape: 'circle', x: W.tx, y: W.ty, r: WB.r, life: 0.8 }, 0);
        if (!me.dead && Math.hypot(me.x - W.tx, me.y - W.ty) < WB.r + me.r * 0.4) { let ok = false; try { ok = X.hurtPet(m.dmg, m, { ground: true }); } catch (e) {} if (ok) S.stat.witHits++; } } }
    else if (W.st === 'rec') { m.mode = ''; if (W.t >= WB.rec) { W.st = 'walk'; W.t = 0; } } }

  /* ================= (R13 pass 3) the violet eye-orbs: waves between its attacks =================
     Every few attacks (TUNE.orb.every) it opens its eyes on the platform and looses a wave of violet eye-like spheres, a different
     pattern each cast and never the same twice running: a rotating spiral (arms, turn, rate), staggered fans (volleys aimed at the pet,
     each half a step off the last), expanding rings with a gap that moves round from ring to ring, or crossing waves (two walls from
     two edges, each with a gap that shifts row to row). Direction, spacing, speed and rhythm are drawn within fair limits. Every shot
     is planned at the cast: its line is drawn on the floor before it flies (the firing direction telegraphed: the first volley's
     lines through the whole 0.95 s warning, each later shot's 0.65 s before it), and the whole wave is checked first: a pet walking
     no faster than 3 tiles a second (its own is 4.3) must have a way through it from where it stands, on the stone, outside the
     corner the boss sits in, with the tether posts stopping orbs (an orb that meets a post shatters on it). A plan without one is drawn
     again gentler (fewer, slower, wider gaps), up to six times; never fired without one. An orb that touches the pet bursts (a
     visible shatter where it struck) and hurts it (TUNE.orb.k of its blow; less in II and III); one that leaves the platform splashes.
     No wave starts during a transition (the intro, a phase's change and the 2 s after it, a corner glide, the Witnesses' execution,
     the condemnation's resolving), and every orb is cleared (dissolved, harmless) when a phase changes, the pet falls, End of All
     Creation completes or it dies. Orbs are pooled; their pictures are drawn once a zoom and laid down per orb. */
  const OPATS = ['spiral', 'fan', 'ring', 'cross'], ONAME = { spiral: 'Rotating Spiral', fan: 'Staggered Fans', ring: 'Rings of Eyes', cross: 'Crossing Waves' };
  function orbK() { return TUNE.orb.k * (S.phase === 2 || S.phase === 3 ? 0.8 : 1); }
  function pickOrb() { const prev = S.orbLast, c = OPATS.filter(p => p !== prev), lo = Math.min(...c.map(p => S.orbUse[p]));
    const pool = c.filter(p => S.orbUse[p] <= lo + 1), w = pool.map(p => (S.orbUse[p] === lo ? 2 : 1)); let r = Math.random() * w.reduce((a, b) => a + b, 0), k = 0; while (k < pool.length - 1 && (r -= w[k]) > 0) k++;
    return pool[k]; }
  /* a wave's plan: every shot (t after the warning, x, y, vx, vy, end) */
  function orbPlan(pat, soft) {
    const A = S.A, me = S.me, O = origin(), ph = S.phase, R = (a, b) => a + (b - a) * Math.random(), sh = [], dens = (ph === 2 || ph === 3 ? 0.72 : ph === 5 ? 1.08 : 1) * (1 - 0.13 * soft), slow = 1 - 0.08 * soft;
    const aim = Math.atan2(cl(me.y, A.y0, A.y1) - O.y, cl(me.x, A.x0, A.x1) - O.x); let info = null;
    const push = (t, x, y, a, sp) => sh.push({ t, x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp });
    if (pat === 'spiral') { const arms = Math.max(2, Math.round(R(2.6, 4.2) * dens)), w = (Math.random() < 0.5 ? -1 : 1) * R(0.5, 0.92) * (1 - 0.15 * soft), dt = R(0.15, 0.21) / Math.min(1, dens), dur = R(2.2, 3.0), sp = R(3.0, 3.8) * slow, a0 = aim + PI / arms + R(-0.4, 0.4);
      for (let t = 0; t <= dur + 1e-6; t += dt) for (let k = 0; k < arms; k++) { const a = a0 + k * TAU / arms + w * t; push(t, O.x + Math.cos(a) * 0.6, O.y + Math.sin(a) * 0.6, a, sp); }
      info = { arms, turn: +w.toFixed(2), every: +dt.toFixed(3), speed: +sp.toFixed(2) }; }
    else if (pat === 'fan') { const vol = Math.max(2, Math.round(R(3, 5) * dens)), n = Math.round(R(4, 6.4)), spread = R(1.05, 1.45) * (1 + 0.1 * soft), step = spread / (n - 1), sp = R(3.5, 4.5) * slow, base = aim + R(-0.22, 0.22), drift = R(-0.16, 0.16); let t = 0;
      for (let v = 0; v < vol; v++) { const c = base + drift * v + (v % 2 ? step / 2 : 0); for (let i = 0; i < n; i++) { const a = c - spread / 2 + i * step; push(t, O.x + Math.cos(a) * 0.6, O.y + Math.sin(a) * 0.6, a, sp); } t += R(0.45, 0.72) / Math.min(1.1, dens); }
      info = { volleys: vol, per: n, spread: +spread.toFixed(2), speed: +sp.toFixed(2) }; }
    else if (pat === 'ring') { const rings = Math.max(2, Math.round(R(3, 4.2) * dens)), m = Math.round(R(18, 24)), gapN = Math.round(R(2, 3.4) + soft), sp = R(2.7, 3.4) * slow, dir = Math.random() < 0.5 ? -1 : 1, hw = gapN * PI / m + 0.02; let g0 = aim + R(-0.5, 0.5), t = 0; const gaps = [];
      for (let r = 0; r < rings; r++) { const off = R(0, TAU / m); gaps.push(+g0.toFixed(2)); for (let i = 0; i < m; i++) { const a = off + i * TAU / m; if (Math.abs(angW(a - g0)) < hw) continue; push(t, O.x + Math.cos(a) * 0.6, O.y + Math.sin(a) * 0.6, a, sp); }
        g0 += dir * R(0.35, 0.68) * (1 - 0.2 * soft); t += R(0.85, 1.2) * (1 + 0.12 * soft); }
      info = { rings, per: m, gap: gapN, gaps, speed: +sp.toFixed(2) }; }
    else { const hs = Math.random() < 0.5 ? -1 : 1, vs = Math.random() < 0.5 ? -1 : 1, rows = Math.max(1, Math.round(R(2, 3.2) * dens)), gw = R(2.4, 3.1) + soft * 0.6, sp = R(2.6, 3.3) * slow, off2 = R(0.3, 0.75), spc = 0.9, walls = [];
      for (const wall of ['h', 'v']) { const lo = wall === 'h' ? A.y0 : A.x0, hi = wall === 'h' ? A.y1 : A.x1; let gc = R(lo + gw / 2 + 0.6, hi - gw / 2 - 0.6), t = wall === 'v' ? off2 : 0; const gs = [];
        for (let r = 0; r < rows; r++) { gs.push(+gc.toFixed(2)); for (let q = lo + 0.45; q < hi; q += spc) { if (Math.abs(q - gc) < gw / 2) continue;
            if (wall === 'h') sh.push({ t, x: hs < 0 ? A.x0 - 0.4 : A.x1 + 0.4, y: q, vx: -hs * sp, vy: 0 }); else sh.push({ t, x: q, y: vs < 0 ? A.y0 - 0.4 : A.y1 + 0.4, vx: 0, vy: -vs * sp }); }
          gc = cl(gc + (Math.random() < 0.5 ? -1 : 1) * R(1.4, 2.8), lo + gw / 2 + 0.4, hi - gw / 2 - 0.4); t += R(1.0, 1.4) * (1 + 0.12 * soft); }
        walls.push({ from: wall === 'h' ? (hs < 0 ? 'west' : 'east') : (vs < 0 ? 'north' : 'south'), gaps: gs }); }
      info = { rows, gapW: +gw.toFixed(2), speed: +sp.toFixed(2), walls }; }
    // each shot's end: off the platform, or where it meets a post
    let end = 0; for (const o of sh) { o.end = o.t + orbLife(o); end = Math.max(end, o.end); }
    return { pat, shots: sh, tell: TUNE.orb.tell, end, O, info, soft }; }
  function orbLife(o) { const A = S.A, m = 0.6; let tx = Infinity, ty = Infinity;
    if (o.vx > 1e-6) tx = (A.x1 + m - o.x) / o.vx; else if (o.vx < -1e-6) tx = (A.x0 - m - o.x) / o.vx; if (o.vy > 1e-6) ty = (A.y1 + m - o.y) / o.vy; else if (o.vy < -1e-6) ty = (A.y0 - m - o.y) / o.vy;
    let life = Math.max(0.05, Math.min(tx, ty, 9)); o.post = -1;
    for (let i = 0; i < S.posts.length; i++) { const p = S.posts[i], dx = o.x - p.x, dy = o.y - p.y, a = o.vx * o.vx + o.vy * o.vy, b = 2 * (dx * o.vx + dy * o.vy), c = dx * dx + dy * dy - TUNE.orb.postR * TUNE.orb.postR, D = b * b - 4 * a * c;
      if (D < 0 || a < 1e-9) continue; const t1 = (-b - Math.sqrt(D)) / (2 * a); if (t1 > 0.02 && t1 < life) { life = t1; o.post = i; } }
    return life; }
  /* is there a way through? a grid on the stone (half tiles), stepped in time: the cells a pet can have reached, never in an orb's
     reach (each orb's place at the step and half a step either side), outside the corner it sits in; true if some cell survives */
  function orbRoute(plan) { const A = S.A, me = S.me, cs = 0.5, vP = TUNE.orb.petV, h = cs / vP, nx = Math.floor((A.x1 - A.x0 - 0.5) / cs) + 1, ny = Math.floor((A.y1 - A.y0 - 0.5) / cs) + 1, N = nx * ny;
    const cx = i => A.x0 + 0.25 + i * cs, cy = j => A.y0 + 0.25 + j * cs; let cur = new Uint8Array(N), nxt = new Uint8Array(N); const bad = new Uint8Array(N), stat0 = new Uint8Array(N);
    if (S.phase === 4 || S.corner.at >= 0) { const m = S.m; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (Math.hypot(cx(i) - m.x, cy(j) - m.y) < 1.8) stat0[j * nx + i] = 1; }
    const si = cl(Math.round((cl(me.x, A.x0, A.x1) - A.x0 - 0.25) / cs), 0, nx - 1), sj = cl(Math.round((cl(me.y, A.y0, A.y1) - A.y0 - 0.25) / cs), 0, ny - 1); cur[sj * nx + si] = 1;
    const rr = TUNE.orb.r + 0.2 + 0.15, T1 = plan.tell + plan.end + h, shots = plan.shots; let steps = 0, minFree = N, free = 1;
    for (let T = h; T <= T1; T += h) { steps++; bad.set(stat0);
      for (const o of shots) { const t0 = plan.tell + o.t; if (T + h / 2 < t0 || T - h / 2 > plan.tell + o.end) continue;
        for (const dd of [-h / 2, 0, h / 2]) { const tt = T + dd - t0; if (tt < 0 || tt > o.end - o.t) continue; const x = o.x + o.vx * tt, y = o.y + o.vy * tt;
          const i0 = Math.max(0, Math.ceil((x - rr - A.x0 - 0.25) / cs)), i1 = Math.min(nx - 1, Math.floor((x + rr - A.x0 - 0.25) / cs)), j0 = Math.max(0, Math.ceil((y - rr - A.y0 - 0.25) / cs)), j1 = Math.min(ny - 1, Math.floor((y + rr - A.y0 - 0.25) / cs));
          for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if ((cx(i) - x) * (cx(i) - x) + (cy(j) - y) * (cy(j) - y) < rr * rr) bad[j * nx + i] = 1; } }
      nxt.fill(0); free = 0;
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i; if (bad[k]) continue; if (cur[k] || (i > 0 && cur[k - 1]) || (i < nx - 1 && cur[k + 1]) || (j > 0 && cur[k - nx]) || (j < ny - 1 && cur[k + nx])) { nxt[k] = 1; free++; } }
      const sw = cur; cur = nxt; nxt = sw; if (T > plan.tell && free < minFree) minFree = free; if (!free) return { ok: false, steps, minFree: 0, at: +T.toFixed(2) }; }
    return { ok: true, steps, minFree }; }
  function startOrbs(pat) {
    pat = pat || pickOrb(); let plan = null, rt = null, tries = 0; const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
    for (; tries < 6; tries++) { plan = orbPlan(pat, Math.min(3, tries * 0.6)); rt = orbRoute(plan); if (rt.ok) break; }
    const ms = typeof performance !== 'undefined' ? +(performance.now() - t0).toFixed(1) : 0;
    const rec = { pat, phase: S.phase, route: !!(rt && rt.ok), tries: tries + (rt && rt.ok ? 1 : 0), minFree: rt ? rt.minFree : 0, shots: plan ? plan.shots.length : 0, info: plan && plan.info, at: +S.ft.toFixed(2), ms, prev: S.orbLast, fired: 0, hits: 0, cleared: 0 };
    S.stat.orbs.push(rec); if (S.stat.orbs.length > 60) S.stat.orbs.shift();
    S.orbLast = pat; S.orbUse[pat]++;
    if (!rt || !rt.ok) { rec.skipped = true; S.idleT = Math.max(S.idleT, 0.6); return null; }   // (never fired without a way through)
    const Ac = { kind: 'orbs', t: 0, plan, rec, i: 0, tents: [], dur: plan.tell + plan.end + 0.2 }; plan.shots.sort((a, b) => a.t - b.t); S.acts.push(Ac);
    sfx('sparkle'); S.X.text(plan.O.x, plan.O.y - 1.6, ONAME[pat], COL.lilac, 14); return Ac; }
  function orbsTick(Ac, dt) { const W = S.want, P = Ac.plan, t = Ac.t; W.glow = Math.max(W.glow, 0.9); W.pupil = Math.min(W.pupil, 0.2); if (t < P.tell) W.lean = Math.min(W.lean, -0.55 * sstep(0, P.tell, t));
    while (Ac.i < P.shots.length && P.tell + P.shots[Ac.i].t <= t) { const o = P.shots[Ac.i++]; spawnOrb(o, t - (P.tell + o.t), Ac); }
    if (Ac.i >= P.shots.length && !S.orbs.some(q => q.w === Ac)) return true;
    return t >= Ac.dur + 1.5; }
  function spawnOrb(o, late, Ac) { const q = S.orbPool.pop() || {}; q.x0 = o.x; q.y0 = o.y; q.vx = o.vx; q.vy = o.vy; q.born = S.ft - late; q.life = o.end - o.t; q.post = o.post; q.w = Ac; q.x = o.x; q.y = o.y; q.k = orbK(); q.ph = Math.random() * TAU; S.orbs.push(q); Ac.rec.fired++;
    if (S.orbs.length > TUNE.orb.max) { const old = S.orbs.shift(); S.orbPool.push(old); } }
  function orbUpdate() { if (!S.orbs.length) return; const me = S.me, X = S.X, r = TUNE.orb.r;
    for (let i = S.orbs.length - 1; i >= 0; i--) { const q = S.orbs[i], age = S.ft - q.born; q.x = q.x0 + q.vx * age; q.y = q.y0 + q.vy * age;
      let gone = false;
      if (!me.dead && S.mode === 'fight' && Math.hypot(me.x - q.x, me.y - q.y) < r + me.r * 0.5 && !me.dodge) { const lost = me.inv > 0 ? 0 : hurt(q.k, { tag: 'orb' });
        if (me.inv <= 0 || lost > 0) { gone = true; S.stat.orbHits++; if (q.w && q.w.rec) q.w.rec.hits++; impactFx('orb', { shape: 'circle', x: q.x, y: q.y, r: 0.45, life: 0.7 }, 0); try { X.ring(q.x, q.y, 0.2, 1.1, 0.3, '#F0E0FF', 0.12); } catch (e) {} } }
      if (!gone && age >= q.life) { gone = true; if (q.post >= 0) { impactFx('orb', { shape: 'circle', x: q.x, y: q.y, r: 0.4, life: 0.6 }, 0); sfx('crack'); } else if (!lowFx()) addRip(q.x, q.y, 0.6, -1, 0); }
      if (gone) { S.orbs.splice(i, 1); q.w = null; S.orbPool.push(q); } } }
  /* every orb dissolved, harmless (a phase's change, the pet's fall, the end) */
  function clearOrbs(why) { if (!S) return; const n = S.orbs.length; for (const q of S.orbs) { if (!lowFx() && S.fx.length < 80) S.fx.push({ kind: 'odis', x: q.x, y: q.y, t: 0, life: 0.45 }); q.w = null; S.orbPool.push(q); } S.orbs.length = 0;
    for (const Ac of S.acts) if (Ac.kind === 'orbs') { Ac.dead = true; if (Ac.rec) Ac.rec.cleared += n; }
    S.stat.orbClears.push({ why, n, at: +S.ft.toFixed(2), phase: S.phase }); if (S.stat.orbClears.length > 30) S.stat.orbClears.shift(); }
  /* the orbs' picture (drawn once a size): a glassy violet sphere, a pale rim, a gold iris with a black slit looking along +x */
  const OPIC = new Map();
  function orbPic(px) { const b = Math.max(6, Math.round(px)), key = b; let p = OPIC.get(key); if (p) return p; if (OPIC.size > 12) OPIC.clear(); if (typeof document === 'undefined') return null;
    const s = Math.ceil(b * 3.2), cv = document.createElement('canvas'); cv.width = cv.height = s; const c = cv.getContext('2d'), o = s / 2, r = b;
    const hg = c.createRadialGradient(o, o, r * 0.6, o, o, r * 1.55); hg.addColorStop(0, 'rgba(190,120,255,.55)'); hg.addColorStop(1, 'rgba(150,80,240,0)'); c.fillStyle = hg; c.beginPath(); c.arc(o, o, r * 1.55, 0, TAU); c.fill();
    const g = c.createRadialGradient(o - r * 0.35, o - r * 0.4, r * 0.1, o, o, r); g.addColorStop(0, '#F4E6FF'); g.addColorStop(0.35, '#B884FF'); g.addColorStop(0.8, '#6A2ED0'); g.addColorStop(1, '#3A1288'); c.fillStyle = g; c.beginPath(); c.arc(o, o, r, 0, TAU); c.fill();
    const ix = o + r * 0.32, ir = r * 0.5, ig = c.createRadialGradient(ix, o, ir * 0.1, ix, o, ir); ig.addColorStop(0, '#FFF6B8'); ig.addColorStop(0.55, '#FFB828'); ig.addColorStop(1, '#A04A08'); c.fillStyle = ig; c.beginPath(); c.ellipse(ix, o, ir * 0.8, ir, 0, 0, TAU); c.fill();
    c.fillStyle = '#12051E'; c.beginPath(); c.ellipse(ix + ir * 0.06, o, ir * 0.16, ir * 0.82, 0, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = Math.max(1.2, r * 0.13); c.beginPath(); c.arc(o, o, r * 0.96, 0, TAU); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.ellipse(o - r * 0.38, o - r * 0.42, r * 0.17, r * 0.11, -0.6, 0, TAU); c.fill();
    p = { cv, s }; OPIC.set(key, p); return p; }
  /* the orbs over everything (a damaging projectile is never thinned) */
  function drawOrbs(c) { if (!S.orbs.length && !S.fx.some(f => f.kind === 'odis')) return; const X = S.X, T = X.Tz(), pic = orbPic(TUNE.orb.r * T * 1.08), hz = 0.38 * T; c.save();
    for (const q of S.orbs) { const x = X.sx(q.x), y = X.sy(q.y) - hz, a = Math.atan2(q.vy, q.vx); c.save(); c.translate(x, y); c.rotate(a); const sc = calm() ? 1 : 1 + 0.05 * Math.sin(S.bt * 9 + q.ph); if (sc !== 1) c.scale(sc, sc);
      if (pic) c.drawImage(pic.cv, -pic.s / 2, -pic.s / 2); else { c.fillStyle = '#B884FF'; c.beginPath(); c.arc(0, 0, TUNE.orb.r * T, 0, TAU); c.fill(); c.strokeStyle = '#FFFFFF'; c.lineWidth = 2; c.stroke(); } c.restore(); }
    for (const f of S.fx) if (f.kind === 'odis') { const u = cl(f.t / f.life); c.globalAlpha = 1 - u; c.strokeStyle = '#E8D8FF'; c.lineWidth = Math.max(1, T * 0.05); c.beginPath(); c.arc(X.sx(f.x), X.sy(f.y) - hz, TUNE.orb.r * T * (1 + u), 0, TAU); c.stroke(); }
    c.restore(); }
  /* on the floor: each orb's shadow and its reach (the ring it hurts within), and the lines of the shots about to fly */
  function drawOrbGround(c) { const X = S.X, T = X.Tz(), r = TUNE.orb.r; c.save();
    if (S.orbs.length) { c.beginPath(); for (const q of S.orbs) { const x = X.sx(q.x), y = X.sy(q.y); c.moveTo(x + r * T, y); c.ellipse(x, y, r * T, r * T * 0.8, 0, 0, TAU); } c.fillStyle = 'rgba(10,4,30,.45)'; c.fill(); c.strokeStyle = 'rgba(214,180,255,.85)'; c.lineWidth = Math.max(1, T * 0.04); c.stroke(); }
    for (const Ac of S.acts) { if (Ac.kind !== 'orbs' || Ac.dead) continue; const P = Ac.plan, t = Ac.t, O = P.O, tl = t < P.tell; let n = 0;
      // the emitter: an eye opening on the stone where the wave comes from (spiral, fans, rings) or a glowing seam along each edge (crossing)
      const pu = calm() ? 1 : 0.75 + 0.25 * Math.sin(S.bt * 10), w0 = sstep(0, 0.4, t);
      if (P.pat !== 'cross') { const x = X.sx(O.x), y = X.sy(O.y); c.strokeStyle = hexA(COL.lilac, 0.9 * pu); c.lineWidth = Math.max(2, T * 0.1); c.beginPath(); c.ellipse(x, y, T * 1.1 * w0, T * 0.6 * w0, 0, 0, TAU); c.stroke(); c.fillStyle = hexA(COL.gold, 0.7 * w0); c.beginPath(); c.ellipse(x, y, T * 0.12, T * 0.5 * w0, 0, 0, TAU); c.fill();
        if (P.pat === 'spiral' && P.info) { const dir = P.info.turn > 0 ? 1 : -1, rr = T * 1.6, a0 = S.bt * dir * 1.2; c.strokeStyle = hexA('#FFFFFF', 0.8 * w0); c.lineWidth = Math.max(1.5, T * 0.07); c.beginPath(); c.arc(x, y, rr, a0, a0 + dir * 2.2, dir < 0); c.stroke(); const ea = a0 + dir * 2.2, ex = x + Math.cos(ea) * rr, ey = y + Math.sin(ea) * rr, ta = ea + dir * PI / 2; c.beginPath(); c.moveTo(ex + Math.cos(ta) * T * 0.35, ey + Math.sin(ta) * T * 0.35); c.lineTo(ex + Math.cos(ta + 2.5) * T * 0.3, ey + Math.sin(ta + 2.5) * T * 0.3); c.lineTo(ex + Math.cos(ta - 2.5) * T * 0.3, ey + Math.sin(ta - 2.5) * T * 0.3); c.closePath(); c.fillStyle = hexA('#FFFFFF', 0.8 * w0); c.fill(); } }
      // each shot's line before it flies: from where it starts, the way it will go
      c.beginPath(); const heads = [];
      for (let i = Ac.i; i < P.shots.length && n < 64; i++) { const o = P.shots[i], lead = P.tell + o.t - t; if (lead > 0.65 && !(tl && o.t < 0.3)) { if (lead > 1.6) break; continue; } n++;
        const sp = Math.hypot(o.vx, o.vy) || 1, ux = o.vx / sp, uy = o.vy / sp, L = 2.4, x0 = X.sx(o.x), y0 = X.sy(o.y), x1 = X.sx(o.x + ux * L), y1 = X.sy(o.y + uy * L); c.moveTo(x0, y0); c.lineTo(x1, y1); heads.push([x1, y1, Math.atan2(uy, ux)]); }
      if (n) { c.strokeStyle = 'rgba(20,6,40,.5)'; c.lineWidth = Math.max(2.5, T * 0.11); c.stroke(); c.strokeStyle = hexA('#E8D0FF', 0.9); c.lineWidth = Math.max(1.2, T * 0.05); c.stroke();
        c.beginPath(); for (const [x, y, a] of heads) { c.moveTo(x + Math.cos(a) * T * 0.28, y + Math.sin(a) * T * 0.28); c.lineTo(x + Math.cos(a + 2.5) * T * 0.22, y + Math.sin(a + 2.5) * T * 0.22); c.lineTo(x + Math.cos(a - 2.5) * T * 0.22, y + Math.sin(a - 2.5) * T * 0.22); c.closePath(); } c.fillStyle = '#F4E8FF'; c.fill(); } }
    c.restore(); }

  /* ---- Phase II: the Two Hundred Witnesses ---- */
  function startWit() { S.wit = { list: [], made: 0, t: 0, nextT: 0.3, timerOn: false, left: TUNE.wit.timer, killed: 0, done: false, exec: null, frozen: false, gates: true }; for (const G of S.gates) try { S.X.ring(G.x, G.y, 0.3, 2.4, 0.8, COL.gold, 0.3); } catch (e) {} sfx('fanfare'); }
  function witTick(dt, da) { const W = S.wit, X = S.X, T = TUNE.wit, A = S.A; if (W.done) return; W.t += da;
    // exactly 200 out of the four gates, 50 each, over a few seconds; the timer starts once all 200 are out
    const want = Math.min(T.n, Math.floor(cl(W.t / T.spawn) * T.n + 1e-9));
    while (W.made < want) { const gi = W.made % T.groups, G = S.gates[gi], k = Math.floor(W.made / T.groups), a = G.a + (Math.random() - 0.5) * 1.6, d = 0.4 + (k % 6) * 0.32, x = G.x + Math.cos(a) * d, y = G.y + Math.sin(a) * d;
      const q = (X.freeSpot ? X.freeSpot(x, y, 0.35) : null) || { x: G.x, y: G.y }; let mon = null; try { mon = X.spawnMon('yogwitness', q.x, q.y, { pack: 500, room: 0, rift: true, aggro: true }); } catch (e) { mon = null; }
      if (!mon) { W.made++; W.killed++; continue; }   // (a gate that cannot place one: it counts as gone, so the count of 200 still closes)
      mon.maxhp = mon.hp = Math.max(1, S.monHp * T.hpK); mon.dmg = S.monDmg * T.dmgK; mon.foeK = 1; mon.aggro = true; mon.optional = true; mon.yogWit = true; mon.xp = 2; mon.cd = 1 + Math.random();
      W.list.push(mon); W.made++; if (!calm() || W.made % 4 === 0) S.fx.push({ kind: 'emerge', x: mon.x, y: mon.y, t: 0, life: 0.5 }); }
    let k = 0, wa = 0; for (const q of W.list) { if (q.dead) k++; else if (q.yw && (q.yw.st === 'wind' || q.yw.st === 'lunge')) wa++; } S.witAtk = wa; W.killed = k + (W.made - W.list.length); S.stat.witKilled = W.killed;
    if (!W.timerOn && W.made >= T.n) { W.timerOn = true; W.left = T.timer; say('THE WITNESSES ARE COME', `Kill all 200 in ${T.timer} seconds`, COL.lilac, 2.2); }
    if (W.killed >= T.n && W.made >= T.n) { W.done = true; W.timerOn = false; W.gates = false; W.exec = null; say('THE WITNESSES ARE GONE', 'The gates close: bring it down past half', COL.goldHi, 2.6); sfx('fanfare'); X.flash(0.2, '#F0E0FF'); S.idleT = Math.min(S.idleT, 1.2); return; }
    if (W.exec) { const E = W.exec; E.t += da; S.want.glow = 2; S.want.pupil = 0.05;
      if (E.t >= T.execT && !E.fired) { E.fired = true; S.stat.executions++; S.fx.push({ kind: 'exec', t: 0, life: 0.7 }); impactFx('exec', { shape: 'circle', x: S.me.x, y: S.me.y, r: 1.3 }, 1.2); X.flash(0.35, '#FFF0C0'); X.shake(lowFx() ? 8 : 16, 0.5); sfx('crash'); say('THE WITNESSES HAVE SEEN', 'Yog-Sothoth executes', COL.red, 2.2); koPet('witnesses'); }
      if (E.t >= T.execT + 1.6) { W.exec = null; W.frozen = false; for (const q of W.list) if (!q.dead) { q.freeze = 0; q.stun = 0; q.yogFrozen = false; } W.left = T.timer; W.timerOn = true; if (!S.me.dead) say('THE SURVIVORS STIR', `Kill the rest in ${T.timer} seconds`, COL.lilac, 2.2); }
      else for (const q of W.list) if (!q.dead) { q.freeze = Math.max(q.freeze || 0, 0.5); q.stun = Math.max(q.stun || 0, 0.5); }
      return; }
    if (W.timerOn) { W.left -= da; if (W.left <= 0) { W.left = 0; W.timerOn = false; W.frozen = true; W.exec = { t: 0, fired: false }; abortActs(); clearOrbs('the Witnesses\' execution'); S.orbHold = TUNE.orb.hold;
        for (const q of W.list) if (!q.dead) { q.freeze = 1; q.stun = 1; q.yogFrozen = true; }
        say('TIME IS UP', `${T.n - W.killed} Witness${T.n - W.killed === 1 ? '' : 'es'} still see you`, COL.red, 2.0); sfx('hum'); } } }

  /* ---- Phase III: Fourfold Condemnation ---- */
  function startCond() { S.cond = { left: TUNE.cond.timer, marks: S.posts.map(p => ({ kind: p.kind, on: false, t: 0, post: p })), done: false, res: null, t: 0 }; sfx('crack'); S.idleT = 2.2; }
  function condTick(dt, da) { const C = S.cond, me = S.me, X = S.X, T = TUNE.cond; if (C.done && !C.res) return; C.t += da;
    if (C.res) { C.res.t += da; if (C.res.t > 1.6) C.res = null; return; }
    for (const mk of C.marks) { if (mk.on) { mk.t += da; continue; } const p = mk.post, d = Math.hypot(me.x - p.x, me.y - p.y);
      if (!me.dead && d < T.postR + me.r) { p.touch += da; if (p.touch >= T.touch) { mk.on = true; mk.t = 0; S.stat.transfers++; X.text(p.x, p.y - 2.4, `${SIG[mk.kind].name}: passed`, SIG[mk.kind].col, 14); sfx('sparkle'); try { X.ring(p.x, p.y, 0.3, 1.8, 0.5, SIG[mk.kind].col, 0.3); } catch (e) {} } }
      else p.touch = Math.max(0, p.touch - da * 2); }
    C.left -= da;
    if (C.left <= 0) { C.left = 0; C.done = true; abortActs(); clearOrbs('the condemnation resolved'); S.orbHold = TUNE.orb.hold; const miss = C.marks.filter(k => !k.on); C.res = { t: 0, miss: miss.map(k => k.kind) };
      for (const mk of C.marks) { S.fx.push({ kind: 'condemn', x: mk.on ? mk.post.x : me.x, y: mk.on ? mk.post.y : me.y, col: SIG[mk.kind].col, on: mk.on, t: 0, life: 0.9 }); impactFx(mk.on ? 'condemn-post' : 'condemn', { shape: 'circle', x: mk.on ? mk.post.x : me.x, y: mk.on ? mk.post.y : me.y, r: mk.on ? 1.2 : 1.4 }, 0.3); if (mk.on) { mk.post.hit = 1; try { X.boom(mk.post.x, mk.post.y, 1.4, SIG[mk.kind].col, '#FFFFFF', { n: 14, shake: 6 }); } catch (e) {} } }
      X.flash(0.3, '#FFF0C0'); sfx('crash');
      if (miss.length) { say('CONDEMNED', `${miss.map(k => SIG[k.kind].name).join(', ')} still on you`, COL.red, 2.4); koPet('condemnation'); }
      else say('FOURFOLD CONDEMNATION ENDURED', 'Every mark struck its post', COL.goldHi, 2.4);
      S.idleT = 2.0; } }

  /* ---- Phase V: End of All Creation ---- */
  function startFinal() { S.fin = { left: TUNE.final.dur, t: 0 }; S.corner.move = null; S.homeMove = { from: { x: S.m.x, y: S.m.y }, t: 0 };
    say('END OF ALL CREATION', `${TUNE.final.dur} seconds: bring it down before the cast completes`, COL.goldHi, 3.0); sfx('roar'); S.idleT = 3.0; }
  function finTick(dt, da) { const F = S.fin, X = S.X, m = S.m; F.t += da; F.left = Math.max(0, TUNE.final.dur - F.t);
    if (S.homeMove) { S.homeMove.t += da; const u = sstep(0, 1.6, S.homeMove.t); m.x = lerp(S.homeMove.from.x, S.home.x, u); m.y = lerp(S.homeMove.from.y, S.home.y, u); if (u >= 1) S.homeMove = null; }
    S.want.glow = 1 + F.t / TUNE.final.dur; S.want.pupil = Math.max(0.05, 0.4 - F.t / TUNE.final.dur * 0.35);
    if (!calm() && Math.random() < da * 6) { const a = Math.random() * TAU, d = 6 + Math.random() * 4; try { X.part({ kind: 'spark', x: m.x + Math.cos(a) * d, y: m.y + 2 + Math.sin(a) * d * 0.6, vx: -Math.cos(a) * 5, vy: -Math.sin(a) * 3, life: 0.8, max: 0.8, size: 2.5, color: COL.goldHi }); } catch (e) {} }
    if (F.left <= 0 && !F.done) { F.done = true; abortActs(); clearOrbs('end of all creation'); S.stat.wipe++; X.flash(1.0, '#FFFFFF'); X.shake(lowFx() ? 10 : 24, 1.2); sfx('crash'); S.fx.push({ kind: 'end', t: 0, life: 2 }); impactFx('end', { shape: 'field', pockets: [], life: 2.2 }, 1.4);
      let ok = false; try { if (X.wipeParty) ok = X.wipeParty('End of All Creation: the cast completed'); } catch (e) { ok = false; } if (!ok) koPet('end of all creation'); } }

  /* ---- its effects' clocks ---- */
  function fxTick(dt) { for (let i = S.fx.length - 1; i >= 0; i--) { const f = S.fx[i]; f.t += dt; if (f.t >= f.life) S.fx.splice(i, 1); }
    for (let i = S.rip.length - 1; i >= 0; i--) { const R = S.rip[i]; R.t += dt; if (R.t >= R.life) S.rip.splice(i, 1); } }

  /* ---- the pose for the model ---- */
  function poseTick(dt) {
    const P = S.pose, W = S.want, e = k => Math.min(1, dt * k), m = S.m, me = S.me;
    if (S.mode !== 'intro' && S.mode !== 'dead') P.rise = 1;
    P.glow += (W.glow - P.glow) * e(4); P.pupil += (W.pupil - P.pupil) * e(5); P.cast += (W.cast - P.cast) * e(2); P.flash = m.flash;
    // (pass 3) its weight: the lean a damped spring (it overshoots and settles: drawn back before a blow, thrown forward by it), the tendrils' ends later still
    { const h = Math.min(dt, 0.05), wl = S.mode === 'fight' ? W.lean * (calm() ? 0.5 : 1) : 0, acc = (wl - P.lean) * 22 - P.leanV * 6.5; P.leanV += acc * h; P.lean = cl(P.lean + P.leanV * h, -1.4, 1.4); P.leanLag += (P.lean - P.leanLag) * e(2.2); }
    // the eyes: on the pet (eased), or out over the water while it rises
    const tg = S.mode === 'fight' && !me.dead ? toM(me.x, me.y) : [0, 30]; S.look[0] += (tg[0] - S.look[0]) * e(S.mode === 'fight' ? 6 : 2); S.look[1] += (tg[1] - S.look[1]) * e(S.mode === 'fight' ? 6 : 2);
    // (pass 3) every group of eyes follows the pet on its own lag and glances, blinking on its own clock (the great eye holds open while it aims)
    if (S.eyes && GL()) GL().eyesTick(S.eyes, dt, S.mode === 'fight' ? tg : [S.look[0], S.look[1]], { busy: W.aim || W.glow > 1.05, shut: S.mode === 'dead' && S.pose.dead > 0.6 });
    for (const a of S.tent) { if (a.wantMode) { a.mode = a.wantMode; if (a.wantQ) { a.q = a.wantQ; a.q2 = a.wantQ2; } } a.k = a.snap ? a.wantK : a.k + (a.wantK - a.k) * e(a.wantK > a.k ? 6 : 3); if (a.k < 0.002 && !a.wantMode) { a.k = 0; a.mode = null; }
      a.glow += (a.wantGlow - a.glow) * e(5); }
  }
  function poseNow() { return { t: S.bt, rise: S.pose.rise, dead: S.pose.dead, glow: S.pose.glow, pupil: S.pose.pupil, cast: S.pose.cast, flash: S.pose.flash, look: [S.look[0], S.look[1]], lean: S.pose.lean, leanLag: S.pose.leanLag, eyes: S.eyes, tent: S.tent.map(a => ({ k: a.k, mode: a.mode, q: a.q, q2: a.q2, glow: a.glow })) }; }
  const poseF = () => S.P || (S.P = poseNow());   // (the frame's one pose: every layer draws the same, the rig worked out once)

  /* ================= the defeat ================= */
  function onDeath() {
    if (!S || S.mode === 'dead' || S.mode === 'over') return; const m = S.m, X = S.X, g = S.g;
    if (S.fin && !S.fin.done) { S.fin.cancelled = true; }
    S.mode = 'dead'; S.deadT = 0; abortActs(); clearOrbs('it fell'); S.ko = null; S.cine = true; g.cineT = Math.max(g.cineT || 0, 0.1); g.slowT = 0; X.flash(0.8, '#FFFFFF'); g.hitStop = Math.max(g.hitStop || 0, 0.12); X.shake(lowFx() ? 8 : 18, 0.8); sfx('crash');
    for (const q of X.mons) if (!q.dead && q !== m && q.yogWit) { try { X.killMon(q); } catch (e) { q.dead = true; } }
    m.hp = 0; }
  function deadTick(dt) {
    const m = S.m, X = S.X, t0 = S.deadT; S.deadT += dt; const t = S.deadT, cross = x => t0 < x && t >= x;
    S.pose.dead = sstep(0.5, 4.8, t); S.want.glow = 1.6 * (1 - S.pose.dead); S.want.pupil = 0.6; S.want.cast = 0;
    if (t < 3 && Math.random() < dt * (calm() ? 2 : 6)) { const x = m.x + (Math.random() - 0.5) * 6, y = m.y + (Math.random() - 0.5) * 2; try { X.boom(x, y, 1.0, COL.violet, COL.goldHi, { n: 8, shake: 4 }); } catch (e) {} }
    if (cross(1.4)) { X.banner('YOG-SOTHOTH FALLS', S.fin && S.fin.cancelled ? 'End of All Creation is undone' : 'The All Knowing closes its eyes', COL.goldHi, 3.2, true, true); sfx('sparkle'); }
    if (cross(3.8)) { X.flash(0.4, '#FFFFFF'); sfx('crash'); try { X.ring(m.x, m.y + 1, 0.5, 9, 1.2, COL.gold, 0.3); } catch (e) {} }
    if (t >= TUNE.death) finish(true);
  }
  function finish(won) { if (!S) return; const s = S; cleanup(); s.mode = 'over';
    if (won) { setCheckpoint(false); if (s.room) { s.self.done = true; S = null; return; }   // (R13 RM: in its own room the way home opens by itself: 20zzmr)
      try { s.self.done = true; s.H.setExit(s.A.cx, s.A.cy, 'The stone platform'); } catch (e) {} say('MIRROR LAKE IS STILL', 'Walk onto the stone platform to leave the drowned town', '#8FE0A6', 3.0); }
    S = null; }
  function cleanup() {
    if (!S) return; const g = S.g, m = S.m;
    try { abortActs(); } catch (e) {}
    try { clearOrbs('the encounter ended'); S.orbPool.length = 0; S.rip.length = 0; } catch (e) {}
    try { if (S.wit) for (const q of S.wit.list) if (!q.dead) { q.dead = true; q.hp = 0; } } catch (e) {}
    try { if (S.cine) { S.cine = false; if (g.cineT > 0) g.cineT = 0; } } catch (e) {}
    try { const R = S.X && S.X.rift, list = R && R.objs; if (list) for (const o of S.objs) { const i = list.indexOf(o); if (i >= 0) list.splice(i, 1); } for (const o of S.objs) o.draw = null; S.objs.length = 0; } catch (e) {}
    try { unhook(); } catch (e) {}
    try { if (m) { m.ownBar = null; m.goalFn = null; } } catch (e) {}
    try { if (S.api && S.api.destroy === S.dw) S.api.destroy = S.d0; } catch (e) {} S.ko = null; S.wit = null; S.cond = null; S.fin = null; }
  function stop() { if (!S) return; const s = S; try { cleanup(); } catch (e) {} try { const g = s.g, m = s.m; if (m && !m.dead) m.dead = true; if (g && g.boss === m) g.boss = null; } catch (e) {} S = null; }
  const active = () => !!(S && S.mode !== 'over');

  /* ================= drawing ================= */
  const PX = () => { const X = S.X, m = S.m; return { X0: X.sx(m.x), Y0: X.sy(m.y), k: X.Tz() }; };
  /* (over the south of the platform its body would hide the floor's warnings and the pet: there it is drawn see-through) */
  const fade = () => 1 - 0.5 * sstep(S.A.cy - 1.5, S.A.y1, S.m.y);
  function drawBody(c) { const G = GL(); if (!G) return; const { X0, Y0, k } = PX(), P = poseF(); c.globalAlpha *= fade();
    if (!G.draw(c, P, X0, Y0, k)) G.draw2D(c, P, X0, Y0, k); }
  function drawPost(c, p) { if (!S) return; const X = S.X, G = GL(), k = X.Tz(), x = X.sx(p.x), y = X.sy(p.y), mk = S.cond && S.cond.marks.find(q => q.kind === p.kind), lit = S.cond && !S.cond.done ? (mk && mk.on ? 1.4 : 0.6 + 0.4 * Math.sin(S.t * 4)) : 0.3;
    const pic = G && G.postPic(p.kind, k); if (pic) { const s = pic.s || 1; c.drawImage(pic.cv, x - pic.X0 * s, y - pic.Y0 * s, pic.cv.width * s, pic.cv.height * s); } else if (G) G.post2D(c, x, y, k, p.kind, lit); }
  /* the light over everything: the boss's own, the gazes, the tethers, the Witnesses joined to its pupil, the final cast */
  function drawAir(c) { const G = GL(), F = G && G.fg(); const { X0, Y0, k } = PX(), P = poseF(), X = S.X, lf = lowFx(), cm = calm(), t = S.bt;
    const an = G ? G.anchors(P, 0.1) : null, eye = an ? [X0 + an.eye[0] * k, Y0 + (an.eye[1] * G.GY - an.eye[2] * G.ZK) * k] : [X0, Y0 - k * 5];
    const px = X.sx(S.me.x), py = X.sy(S.me.y) - k * 0.5;
    if (!F) { // (no GPU painter: the tethers and links as plain lines)
      if (S.cond && !S.cond.done && S.mode === 'fight') S.cond.marks.forEach((mk, i) => { const p = mk.post, mv2 = mk.on ? eout(cl(mk.t / 0.5)) : 0, off = (i - 1.5) * k * 0.3, tx = lerp(px + off * 0.4, X.sx(p.x), mv2), ty = lerp(py, X.sy(p.y) - k * 1.2, mv2); c.strokeStyle = hexA(SIG[mk.kind].col, 0.85); c.lineWidth = Math.max(2, k * 0.12); c.beginPath(); c.moveTo(eye[0] + off, eye[1]); c.quadraticCurveTo((eye[0] + tx) / 2 + off * 2, (eye[1] + ty) / 2, tx, ty); c.stroke(); });
      if (S.wit && S.wit.exec) for (const q of S.wit.list) if (!q.dead) { c.strokeStyle = hexA(COL.gold, 0.6); c.lineWidth = 1.5; c.beginPath(); c.moveTo(X.sx(q.x), X.sy(q.y) - k * 0.5); c.lineTo(eye[0], eye[1]); c.stroke(); }
      // (pass 3) the blows from its eye drawn plainly too: the gaze's beams, the execution, the condemnation
      for (const f of S.fx) { const u = cl(f.t / f.life);
        if (f.kind === 'gaze') for (let i = -1; i <= 1; i++) { const a = f.a + i * f.spread; c.strokeStyle = hexA(COL.goldHi, 0.85 * (1 - u)); c.lineWidth = Math.max(2, k * f.w * 0.5 * (1 - u * 0.5)); c.lineCap = 'round'; c.beginPath(); c.moveTo(X.sx(f.x), X.sy(f.y)); c.lineTo(X.sx(f.x + Math.cos(a) * f.len), X.sy(f.y + Math.sin(a) * f.len)); c.stroke(); }
        else if (f.kind === 'exec' || f.kind === 'condemn') { const x = f.kind === 'exec' ? px : X.sx(f.x), y = f.kind === 'exec' ? py : X.sy(f.y) - k * (f.on ? 1.2 : 0.5); c.strokeStyle = hexA(f.col || COL.gold, 0.9 * (1 - u)); c.lineWidth = Math.max(2, k * 0.35); c.beginPath(); c.moveTo(eye[0], eye[1]); c.lineTo(x, y); c.stroke(); } }
      drawOrbs(c); return; }
    const Q = F.begin(c, null);
    try { G.light(Q, P, X0, Y0, k, 'air');
      for (const f of S.fx) { const u = cl(f.t / f.life);
        if (f.kind === 'gaze') for (let i = -1; i <= 1; i++) { const a = f.a + i * f.spread, x1 = X.sx(f.x + Math.cos(a) * f.len), y1 = X.sy(f.y + Math.sin(a) * f.len), x0 = X.sx(f.x), y0 = X.sy(f.y);
            Q.rbeam(x0, y0, x1, y1, k * f.w * 0.9, COL.gold, 0.75 * (1 - u), 1, 1); Q.rbeam(x0, y0, x1, y1, k * f.w * 0.35, COL.goldHi, 0.8 * (1 - u), 1, 1); if (!cm) Q.ebeam(eye[0], eye[1], x0, y0, k * 0.5, COL.gold, 0.6, 0.6 * (1 - u), 1.3, 2); }
        else if (f.kind === 'reveal') { Q.glow(X.sx(S.A.cx), X.sy(S.A.cy), k * 9, COL.gold, 0.35 * (1 - u)); for (const p of f.pockets) Q.ring(X.sx(p.x), X.sy(p.y), k * p.r, COL.goldHi, 0.8 * (1 - u), k * 0.12); }
        else if (f.kind === 'slam') { Q.glow(X.sx(f.x), X.sy(f.y), k * f.r * (1 + u), COL.violet, 0.5 * (1 - u)); Q.ring(X.sx(f.x), X.sy(f.y), k * f.r * (0.6 + 1.2 * u), COL.lilac, 0.6 * (1 - u), k * 0.18, 1); }
        else if (f.kind === 'lane') { const x0 = X.sx(f.x), y0 = X.sy(f.y), x1 = X.sx(f.x + Math.cos(f.a) * f.len), y1 = X.sy(f.y + Math.sin(f.a) * f.len); Q.rbeam(x0, y0, x1, y1, k * f.w * 0.8, COL.violet, 0.5 * (1 - u), 1, 1); }
        else if (f.kind === 'sigil') { Q.glow(X.sx(f.x), X.sy(f.y), k * f.r * 1.4, COL.gold, 0.6 * (1 - u)); Q.ring(X.sx(f.x), X.sy(f.y), k * f.r * (0.5 + u), COL.goldHi, 0.7 * (1 - u), k * 0.14, 1); }
        else if (f.kind === 'outer') Q.ring(X.sx(f.x), X.sy(f.y), k * (f.r + 6 * eout(u)), COL.lilac, 0.7 * (1 - u), k * 0.8, 1);
        else if (f.kind === 'inner') Q.glow(X.sx(f.x), X.sy(f.y), k * f.r * (1 + 0.4 * u), COL.gold, 0.55 * (1 - u));
        else if (f.kind === 'emerge') Q.glow(X.sx(f.x), X.sy(f.y), k * 1.0, COL.lilac, 0.45 * (1 - u));
        else if (f.kind === 'exec') { Q.ebeam(eye[0], eye[1], px, py, k * 1.0, COL.gold, 1, 0.9 * (1 - u), 2.2, 3); Q.glow(px, py, k * 2.4, COL.goldHi, 0.7 * (1 - u)); }
        else if (f.kind === 'condemn') { const x = X.sx(f.x), y = X.sy(f.y) - k * (f.on ? 1.2 : 0.5); Q.ebeam(eye[0], eye[1], x, y, k * 0.7, f.col, 0.9, 0.85 * (1 - u), 1.7, 3); Q.glow(x, y, k * 2, f.col, 0.6 * (1 - u)); }
        else if (f.kind === 'end') { Q.glow(eye[0], eye[1], k * 30 * eout(u), COL.goldHi, 0.8 * (1 - u * 0.5)); } }
      // the gaze tracking (soft gold bands from the eye along the floor; solid once locked: the floor's lines)
      for (const Ac of S.acts) { if (Ac.kind === 'gaze' && Ac.t < Ac.tell) { const T = TUNE.gaze, u = cl(Ac.t / Ac.tell); for (let i = -1; i <= 1; i++) { const a = Ac.a + i * T.spread, x0 = X.sx(Ac.x), y0 = X.sy(Ac.y), x1 = X.sx(Ac.x + Math.cos(a) * T.len * 0.7), y1 = X.sy(Ac.y + Math.sin(a) * T.len * 0.7);
            Q.rbeam(x0, y0, x1, y1, k * T.w * (Ac.locked ? 0.25 : 0.5), COL.gold, (Ac.locked ? 0.55 : 0.22) * (0.5 + 0.5 * u), 0.9, 0.1); }
          if (!cm) Q.ebeam(eye[0], eye[1], X.sx(Ac.x), X.sy(Ac.y), k * (0.2 + 0.25 * u), COL.gold, 0.4, 0.35 + 0.4 * u, 1.1, 2); }
        if ((Ac.kind === 'future' || Ac.kind === 'annihilation') && !lf) for (const s of Ac.list) if (!s.hit) { const u = cl((Ac.t - (s.at - (Ac.kind === 'future' ? TUNE.future.delay : TUNE.anni.delay))) / (Ac.kind === 'future' ? TUNE.future.delay : TUNE.anni.delay)); Q.glow(X.sx(s.x), X.sy(s.y), k * 1.1, COL.gold, 0.15 + 0.35 * u); } }
      // the tethers: four coloured cords from its great eye to the pet (or to a post once passed), drawn moving while they go over
      if (S.cond && !S.cond.done && S.mode === 'fight') S.cond.marks.forEach((mk, i) => { const p = mk.post, col = SIG[mk.kind].col, mv2 = mk.on ? eout(cl(mk.t / 0.5)) : 0, tx = lerp(px, X.sx(p.x), mv2), ty = lerp(py, X.sy(p.y) - k * 1.2, mv2), off = (i - 1.5) * k * 0.25;
        Q.ebeam(eye[0] + off, eye[1], tx, ty, k * 0.22, col, 0.75, mk.on ? 0.45 : 0.8, 1.3 + i * 0.3, 2.4); if (!lf) Q.glow(tx, ty, k * 0.5, col, 0.5); if (mk.on && mv2 < 1) Q.star(tx, ty, k * 0.5, 1 - mv2, '#FFFFFF'); });
      // the frozen Witnesses joined to its pupil
      if (S.wit && S.wit.exec) { let n = 0; for (const q of S.wit.list) { if (q.dead) continue; if (n++ > (lf ? 16 : 48)) break; Q.ebeam(X.sx(q.x), X.sy(q.y) - k * 0.6, eye[0], eye[1], k * 0.12, COL.gold, 0.7, 0.55, 1 + n * 0.1, 2); }
        Q.glow(eye[0], eye[1], k * (2 + S.wit.exec.t), COL.goldHi, 0.4 + 0.2 * S.wit.exec.t); }
      // the gates while open
      if (S.wit && S.wit.gates) for (const G2 of S.gates) { const x = X.sx(G2.x), y = X.sy(G2.y); Q.glow(x, y, k * 1.8, COL.lilac, 0.35 + 0.15 * Math.sin(t * 3)); if (!cm) Q.evortex(x, y, k * 1.4, COL.violet, 0.5, 0.35, 1.7, 1.2, 0.55); }
      // the posts' sigils glowing while the condemnation runs
      if (S.posts && (S.phase >= 3 || S.cond)) for (const p of S.posts) { const mk = S.cond && S.cond.marks.find(q => q.kind === p.kind), on = S.cond && !S.cond.done, a = on ? (mk && mk.on ? 0.25 : 0.45 + 0.25 * Math.sin(t * 5 + p.kind)) : 0.15; Q.glow(X.sx(p.x), X.sy(p.y) - k * 1.15, k * 0.9, SIG[p.kind].col, a);
        if (on && p.touch > 0 && !(mk && mk.on)) Q.ring(X.sx(p.x), X.sy(p.y), k * TUNE.cond.postR, SIG[p.kind].col, 0.9, k * 0.14); }
    } finally { F.flush(c); } drawOrbs(c); }
  /* the floor: the rings drawing in as it rises, its shadow and reflection, the attacks' own marks, the gates, the posts' rings */
  function drawGround(c) { const X = S.X, G = GL(), T = X.Tz(), t = S.bt, cm = calm(), F = G && G.fg(), A = S.A, ft = `800 ${Math.max(10, Math.round(T * 0.36))}px ${fam()}`;
    const { X0, Y0, k } = PX();
    // the platform's clip (its marks stay on the stone)
    const px0 = X.sx(A.x0), py0 = X.sy(A.y0), px1 = X.sx(A.x1), py1 = X.sy(A.y1);
    // its reflection in the thin water over the stone
    if (G && S.mode !== 'over' && S.pose.rise > 0.05) { c.save(); c.beginPath(); c.rect(px0, py0, px1 - px0, py1 - py0); c.clip(); G.drawReflection(c, X0, Y0, k, 0.2 * S.pose.rise * (1 - S.pose.dead)); c.restore(); }
    if (F && S.mode !== 'over') { const Q = F.begin(c, null); try { G.light(Q, poseF(), X0, Y0, k, 'floor'); } finally { F.flush(c); } }
    // (pass 3) the rings where its tendrils touch the water
    drawRips(c, T);
    // the rise: rings of light drawing inward over the water to a golden pupil
    if (S.mode === 'intro') { const u = S.introT; c.save(); for (let i = 0; i < 4; i++) { const v = cl((u * 0.45 + i * 0.22) % 1.2), r = T * 9 * (1 - v); if (r <= 0) continue; c.strokeStyle = hexA(COL.gold, 0.7 * v * (1 - sstep(3.5, 4.6, u))); c.lineWidth = Math.max(1.5, T * 0.08); c.beginPath(); c.ellipse(X0, Y0 + T * 1.2, r, r * 0.72, 0, 0, TAU); c.stroke(); }
      const pu = sstep(2.2, 4.0, u) * (1 - sstep(4.8, 5.6, u)); if (pu > 0) { c.fillStyle = hexA(COL.gold, 0.8 * pu); c.beginPath(); c.ellipse(X0, Y0 + T * 1.2, T * 0.9 * pu, T * 0.3 * pu, 0, 0, TAU); c.fill(); c.fillStyle = hexA('#140A20', 0.9 * pu); c.beginPath(); c.ellipse(X0, Y0 + T * 1.2, T * 0.12 * pu, T * 0.26 * pu, 0, 0, TAU); c.fill(); } c.restore(); }
    // the posts' rings (their colour and symbol also on the stone, so they read from the camera)
    if (S.posts && S.mode !== 'over') for (const p of S.posts) { const x = X.sx(p.x), y = X.sy(p.y), S2 = SIG[p.kind], mk = S.cond && S.cond.marks.find(q => q.kind === p.kind), on = S.cond && !S.cond.done && !(mk && mk.on);
      c.save(); c.strokeStyle = hexA(S2.col, on ? 0.65 + 0.3 * Math.sin(t * 4) : 0.35); c.lineWidth = Math.max(1.5, T * 0.08); c.setLineDash(on ? [T * 0.22, T * 0.12] : []); c.beginPath(); c.ellipse(x, y, TUNE.cond.postR * T, TUNE.cond.postR * T * 0.72, 0, 0, TAU); c.stroke(); c.setLineDash([]);
      if (on && p.touch > 0) { c.strokeStyle = hexA('#FFFFFF', 0.9); c.lineWidth = Math.max(2, T * 0.12); c.beginPath(); c.arc(x, y - T * 2.6, T * 0.35, -PI / 2, -PI / 2 + TAU * cl(p.touch / TUNE.cond.touch)); c.stroke(); }
      c.restore(); }
    // the gates (Phase II): rippling rings of gold on the stone
    if (S.wit && S.wit.gates) for (const G2 of S.gates) { const x = X.sx(G2.x), y = X.sy(G2.y); c.save(); for (let i = 0; i < 3; i++) { const v = cm ? (i + 0.5) / 3 : ((t * 0.6 + i / 3) % 1); c.strokeStyle = hexA(COL.lilac, 0.7 * (1 - v)); c.lineWidth = Math.max(1, T * 0.06); c.beginPath(); c.ellipse(x, y, T * (0.4 + 1.4 * v), T * (0.3 + 1.0 * v), 0, 0, TAU); c.stroke(); } c.restore(); }
    // Phase IV: where it is going (announced before it moves): a ring of gold and an open eye on that corner, a dotted line from where it is
    if (S.corner.move) { const M2 = S.corner.move, P2 = S.corners[M2.to], x = X.sx(P2.x), y = X.sy(P2.y), u = cl(M2.t / (M2.ann + M2.dur)), pul = cm ? 1 : 0.8 + 0.2 * Math.sin(t * 10);
      c.save(); c.strokeStyle = hexA(COL.gold, 0.9 * pul); c.lineWidth = Math.max(2, T * 0.14); c.beginPath(); c.ellipse(x, y, T * 2.2 * (1.2 - 0.2 * u), T * 1.6 * (1.2 - 0.2 * u), 0, 0, TAU); c.stroke();
      c.fillStyle = hexA(COL.gold, 0.18 * pul); c.fill(); sigil(c, x, y, T * 1.1, u, t); c.setLineDash([T * 0.3, T * 0.25]); c.strokeStyle = hexA(COL.goldHi, 0.6); c.lineWidth = Math.max(1.5, T * 0.07); c.beginPath(); c.moveTo(X.sx(M2.from.x), X.sy(M2.from.y)); c.lineTo(x, y); c.stroke(); c.setLineDash([]);
      c.font = ft; c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.6)'; const lab = P2.name.toUpperCase(); c.strokeText(lab, x, y - T * 1.9); c.fillStyle = COL.goldHi; c.fillText(lab, x, y - T * 1.9); c.restore(); }
    // the attacks' own marks
    for (const Ac of S.acts) {
      if (Ac.kind === 'gaze' && Ac.t < TUNE.gaze.track) { const Tg = TUNE.gaze; for (let i = -1; i <= 1; i++) { c.save(); c.globalAlpha = 0.5; c.translate(X.sx(Ac.x), X.sy(Ac.y)); c.rotate(Ac.a + i * Tg.spread); c.fillStyle = hexA(COL.gold, 0.26); c.fillRect(0, -Tg.w * T / 2, Tg.len * T, Tg.w * T); c.restore(); }
        c.save(); c.font = ft; c.textAlign = 'center'; c.fillStyle = 'rgba(255,240,200,.85)'; c.fillText('THE GAZE FOLLOWS', X.sx(S.me.x), X.sy(S.me.y) + T * 1.1); c.restore(); }
      if (Ac.kind === 'ruin' || Ac.kind === 'crossing') { c.save(); c.beginPath(); c.rect(px0, py0, px1 - px0, py1 - py0); c.clip();
        for (const L of Ac.list) { if (L.hit) continue; const x = L.x, y = Ac.kind === 'ruin' ? A.y0 - 0.4 : L.y, a = Ac.kind === 'ruin' ? PI / 2 : L.a, len = Ac.kind === 'ruin' ? A.y1 - A.y0 + 0.8 : L.len, w = L.w * 0.96, u = cl(Ac.t / L.at), next = Ac.kind === 'ruin' ? L.wave === Math.min(...Ac.list.filter(q => !q.hit).map(q => q.wave)) : L === Ac.list.find(q => !q.hit), col = next ? '#B070FF' : '#7A5AB0';
          c.save(); c.translate(X.sx(x), X.sy(y)); c.rotate(a); c.fillStyle = hexA(col, (next ? 0.16 : 0.08) + (next ? 0.28 : 0.1) * u); c.fillRect(0, -w * T / 2, len * T, w * T); c.fillStyle = hexA('#E8D8FF', next ? 0.22 : 0.08); c.fillRect(0, -w * T / 2, len * T * u, w * T);
          c.strokeStyle = hexA(next ? '#F0E0FF' : '#A890D0', next ? 0.85 : 0.45); c.lineWidth = Math.max(1.5, T * 0.07); c.setLineDash(next ? [] : [T * 0.25, T * 0.18]); c.strokeRect(0, -w * T / 2, len * T, w * T); c.restore(); }
        c.restore(); }
      if (Ac.kind === 'ruin') { c.save(); c.font = ft; c.textAlign = 'center'; c.textBaseline = 'middle'; for (const L of Ac.list) { if (L.hit) continue; const x = X.sx(L.x), y = X.sy(A.y0) + T * 0.6; c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.6)'; c.strokeText(L.wave ? '2' : '1', x, y); c.fillStyle = L.wave ? '#E8D0FF' : '#FFFFFF'; c.fillText(L.wave ? '2' : '1', x, y); } c.restore(); }
      if (Ac.kind === 'crossing') { c.save(); c.font = ft; c.textAlign = 'center'; c.textBaseline = 'middle'; Ac.list.forEach((L, i) => { if (L.hit || !inPlat(L.mx, L.my, 0)) return; const x = X.sx(L.mx), y = X.sy(L.my); c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.6)'; c.strokeText(String(i + 1), x, y); c.fillStyle = '#FFFFFF'; c.fillText(String(i + 1), x, y); }); c.restore(); }
      if (Ac.kind === 'abyss') { const x = X.sx(Ac.x), y = X.sy(Ac.y), R0 = Ac.r * T; c.save(); c.beginPath(); c.rect(px0, py0, px1 - px0, py1 - py0); c.clip();
        if (Ac.t < Ac.t1) { const u = Ac.t / Ac.t1; c.beginPath(); c.rect(px0, py0, px1 - px0, py1 - py0); c.moveTo(x + R0, y); c.arc(x, y, R0, 0, TAU, true); c.fillStyle = hexA(COL.violet, 0.14 + 0.24 * u + (cm ? 0 : 0.05 * Math.sin(t * 14) * u)); c.fill('evenodd');
          c.strokeStyle = hexA('#FFF0FF', 0.85); c.lineWidth = Math.max(2, T * 0.12); c.setLineDash([T * 0.3, T * 0.18]); c.beginPath(); c.arc(x, y, R0, 0, TAU); c.stroke(); c.setLineDash([]); c.font = ft; c.textAlign = 'center'; c.fillStyle = 'rgba(255,240,255,.9)'; c.fillText('COME CLOSE', x, y + R0 * 0.5); }
        else if (Ac.t < Ac.t2) { const u = (Ac.t - Ac.t1) / (Ac.t2 - Ac.t1); c.fillStyle = hexA(COL.gold, 0.16 + 0.3 * u); c.beginPath(); c.arc(x, y, R0, 0, TAU); c.fill(); c.strokeStyle = hexA(COL.gold, 0.9); c.lineWidth = Math.max(2, T * 0.12); c.stroke(); c.fillStyle = hexA(COL.goldHi, 0.4); c.beginPath(); c.arc(x, y, R0 * u, 0, TAU); c.fill(); c.font = ft; c.textAlign = 'center'; c.fillStyle = 'rgba(255,250,230,.95)'; c.fillText('GET OUT', x, y + R0 * 0.5); }
        c.restore(); }
      if (Ac.kind === 'future' || Ac.kind === 'annihilation') { const dl = Ac.kind === 'future' ? TUNE.future.delay : TUNE.anni.delay; for (const s of Ac.list) { if (s.hit) continue; const u = cl(1 - (s.at - Ac.t) / dl); sigil(c, X.sx(s.x), X.sy(s.y), TUNE.future.r * T, u, t); } }
      if (Ac.kind === 'revelation' || Ac.kind === 'annihilation') { const tell = Ac.kind === 'revelation' ? Ac.tell : TUNE.anni.fire; if (Ac.t < tell) { const u = Ac.t / tell; gazeField(c, Ac.pockets, u, px0, py0, px1, py1, T, t, cm, ft); } }
    }
    // (pass 3) every blow's landing on the stone (its exact hitbox flashing, the glass fracturing, the water rippling), the orbs' shadows and the coming shots' lines
    for (const f of S.fx) if (f.kind === 'imp') drawImp(c, f, T);
    drawOrbGround(c);
  }
  // an eye sigil on the stone: an almond with a slit, its ring closing as it nears its blast
  function sigil(c, x, y, r, u, t) { c.save(); c.strokeStyle = hexA(COL.gold, 0.55 + 0.4 * u); c.lineWidth = Math.max(1.5, r * 0.08); c.beginPath(); c.ellipse(x, y, r, r * 0.72, 0, 0, TAU); c.stroke();
    c.fillStyle = hexA(COL.gold, 0.1 + 0.25 * u); c.fill(); c.beginPath(); c.moveTo(x - r * 0.7, y); c.quadraticCurveTo(x, y - r * 0.55, x + r * 0.7, y); c.quadraticCurveTo(x, y + r * 0.55, x - r * 0.7, y); c.closePath(); c.strokeStyle = hexA(COL.goldHi, 0.9); c.lineWidth = Math.max(1.2, r * 0.07); c.stroke();
    c.fillStyle = hexA('#140A20', 0.85); c.beginPath(); c.ellipse(x, y, r * 0.07, r * 0.3, 0, 0, TAU); c.fill(); c.strokeStyle = hexA('#FFFFFF', 0.8 * u); c.lineWidth = Math.max(1.5, r * 0.1); c.beginPath(); c.ellipse(x, y, r * (1.6 - 0.6 * u), r * 0.72 * (1.6 - 0.6 * u), 0, 0, TAU); c.stroke(); c.restore(); }
  // the crossing gaze bands over the platform with the safe pockets cut out (Corner Revelation, Reflected Annihilation)
  function gazeField(c, pockets, u, px0, py0, px1, py1, T, t, cm, ft) { const X = S.X; c.save(); c.beginPath(); c.rect(px0, py0, px1 - px0, py1 - py0); for (const p of pockets) { const x = X.sx(p.x), y = X.sy(p.y); c.moveTo(x + p.r * T, y); c.arc(x, y, p.r * T, 0, TAU, true); } c.clip('evenodd');
    c.fillStyle = hexA(COL.gold, 0.1 + 0.18 * u); c.fillRect(px0, py0, px1 - px0, py1 - py0);
    const step = T * 1.6, sh = cm ? 0 : (t * T * 1.2) % step; c.strokeStyle = hexA(COL.goldHi, 0.18 + 0.3 * u); c.lineWidth = T * 0.5; const W = px1 - px0, H = py1 - py0;
    for (let s = -H; s < W + H; s += step) { c.beginPath(); c.moveTo(px0 + s + sh, py0); c.lineTo(px0 + s + sh - H, py1); c.stroke(); c.beginPath(); c.moveTo(px0 + s - sh, py0); c.lineTo(px0 + s - sh + H, py1); c.stroke(); }
    c.restore(); c.save(); for (const p of pockets) { const x = X.sx(p.x), y = X.sy(p.y); c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = Math.max(2, T * 0.12); c.setLineDash([T * 0.25, T * 0.15]); c.beginPath(); c.arc(x, y, p.r * T, 0, TAU); c.stroke(); c.setLineDash([]); c.font = ft; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.6)'; c.strokeText('SAFE', x, y); c.fillStyle = '#FFFFFF'; c.fillText('SAFE', x, y); } c.restore(); }

  /* ---- the bar (in the HUD's place, 20b: m.ownBar): its health by percentage with the phase marks; the Witnesses, the marks, the final countdown ---- */
  function drawBar(c, W) {
    if (!S || S.mode === 'over' || S.mode === 'intro') return; const m = S.m; if (m.dead && S.mode !== 'dead') return;
    const f = frac(), F2 = fam(), HO = typeof HUD_OBJ !== 'undefined' ? HUD_OBJ : null, hoOn = HO && HO.on && (typeof performance === 'undefined' || performance.now() - HO.t < 500);
    S.barShow = S.barShow == null ? f : S.barShow + (f - S.barShow) * 0.08; if (Math.abs(S.barShow - f) > 0.2) S.barShow = f;
    const bw = Math.min(150, W * 0.38), BP = hudBarPos(W, bw), x0 = BP.x, by = BP.y /* v621 FH: 12b, by the objectives panel */;
    const lab = (s, x, y, size, col, al) => { c.font = `900 ${size}px ${F2}`; c.textAlign = al || 'left'; c.textBaseline = 'middle'; c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.7)'; c.lineJoin = 'round'; c.strokeText(s, x, y); c.fillStyle = col || '#FFFFFF'; c.fillText(s, x, y); };
    const rr = (x, y, w, h, r) => { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); };
    c.save(); c.globalAlpha = 0.95;
    lab('YOG-SOTHOTH', x0, by, 8.5); lab(`${Math.ceil(f * 100)}%`, x0 + bw, by, 9, '#FFFFFF', 'right');
    const bh = 5, yb = by + 7; c.fillStyle = 'rgba(0,0,0,.55)'; rr(x0 - 1, yb - 1, bw + 2, bh + 2, 4); c.fill();
    if (S.barShow > f) { c.fillStyle = 'rgba(255,255,255,.7)'; rr(x0, yb, Math.max(4, bw * S.barShow), bh, 3); c.fill(); }
    if (f > 0) { const g = c.createLinearGradient(x0, 0, x0 + bw, 0); g.addColorStop(0, '#7A3AD0'); g.addColorStop(1, '#FFC64A'); c.fillStyle = g; rr(x0, yb, Math.max(4, bw * f), bh, 3); c.fill(); c.fillStyle = 'rgba(255,255,255,.3)'; rr(x0, yb, Math.max(4, bw * f), bh * 0.4, 2); c.fill(); }
    for (const q of [0.75, 0.5, 0.25, 0.1]) { c.fillStyle = 'rgba(255,255,255,.75)'; c.fillRect(x0 + bw * q - 0.5, yb - 2, 1, bh + 4); }
    if ((S.phase === 2 && !(S.wit && S.wit.done)) || (S.phase === 3 && !(S.cond && S.cond.done))) { c.globalAlpha = 0.55 + 0.3 * Math.sin(S.t * 5); c.strokeStyle = COL.lilac; c.lineWidth = 1.4; rr(x0 - 2, yb - 2, bw + 4, bh + 4, 4); c.stroke(); c.globalAlpha = 0.95; }
    let y = yb + bh + 10;
    lab(`Phase ${S.phase} · ${PH_NAMES[S.phase]}`, x0, y, 7, COL.goldHi); y += 11;
    if (S.cond && !S.cond.done) { let x = x0; for (const mk of S.cond.marks) { const s2 = SIG[mk.kind], s = 14; c.fillStyle = 'rgba(12,6,24,.7)'; rr(x, y - 2, s, s, 3); c.fill(); c.strokeStyle = s2.col; c.lineWidth = 1.3; c.stroke(); glyph(c, mk.kind, x + s / 2, y - 2 + s / 2, s * 0.34, mk.on ? 'rgba(255,255,255,.35)' : s2.col);
        if (mk.on) { c.strokeStyle = '#8FE0A6'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x + 3, y + 5); c.lineTo(x + 6, y + 9); c.lineTo(x + 11, y + 1); c.stroke(); } x += s + 4; } y += 16; }
    c.restore();
    // the prominent counters, top middle: the Witnesses, the condemnation, End of All Creation
    const cx = W / 2, ty = 106, K = hudClear(W / 2 - 120, ty - 12, 240, 64); c.save(); c.translate(K.dx, K.dy);   /* v621 FH: clear of the objectives panel (12b) */
    if (S.wit && !S.wit.done && S.mode === 'fight') { const Wt = S.wit; lab(`WITNESSES ${Wt.killed} / 200`, cx, ty, 15, COL.lilac, 'center'); const sec = Math.ceil(Wt.left); lab(Wt.exec ? 'THEY HAVE SEEN YOU' : Wt.timerOn ? `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}` : 'they gather…', cx, ty + 18, Wt.timerOn && Wt.left < 10 ? 18 : 15, Wt.exec || (Wt.timerOn && Wt.left < 10) ? COL.red : '#FFFFFF', 'center'); }
    if (S.cond && !S.cond.done && S.mode === 'fight') { const C = S.cond; lab('FOURFOLD CONDEMNATION', cx, ty, 14, COL.gold, 'center'); lab(`${Math.ceil(C.left)} s · ${C.marks.filter(k => !k.on).length} mark${C.marks.filter(k => !k.on).length === 1 ? '' : 's'} on you`, cx, ty + 18, C.left < 8 ? 17 : 14, C.left < 8 ? COL.red : '#FFFFFF', 'center'); }
    if (S.fin && S.mode === 'fight') { const L = S.fin.left, pulse = calm() ? 1 : 1 + 0.06 * Math.sin(S.t * (L < 10 ? 12 : 5)); lab('END OF ALL CREATION', cx, ty, 17, COL.goldHi, 'center'); c.save(); c.translate(cx, ty + 30); c.scale(pulse, pulse); lab(L.toFixed(1), 0, 0, 30, L < 10 ? COL.red : '#FFFFFF', 'center'); c.restore(); }
    c.restore();
  }
  // a mark's little picture
  function glyph(c, kind, x, y, r, col) { c.save(); c.strokeStyle = col; c.fillStyle = col; c.lineWidth = 1.4; c.lineCap = 'round'; c.beginPath();
    if (kind === 0) { c.ellipse(x, y, r, r * 0.55, 0, 0, TAU); c.stroke(); c.beginPath(); c.ellipse(x, y, r * 0.16, r * 0.45, 0, 0, TAU); c.fill(); }
    else if (kind === 1) { for (let i = 0; i <= 20; i++) { const a = i / 20 * TAU * 1.5, q = r * (0.15 + 0.85 * i / 20), px = x + Math.cos(a) * q, py = y + Math.sin(a) * q; i ? c.lineTo(px, py) : c.moveTo(px, py); } c.stroke(); }
    else if (kind === 2) { c.arc(x, y, r, 0.7, TAU - 0.7); c.arc(x + r * 0.45, y, r * 0.75, TAU - 1.0, 1.0, true); c.closePath(); c.fill(); }
    else { c.moveTo(x, y - r); c.lineTo(x + r * 0.9, y + r * 0.7); c.lineTo(x - r * 0.9, y + r * 0.7); c.closePath(); c.stroke(); }
    c.restore(); }

  /* ================= the loading screen, tests ================= */
  function preload(P) { const G = GL(); return G ? G.preload(P) : []; }
  const test = {
    get S() { return S; }, TUNE,
    setFrac(f) { if (S) S.m.hp = Math.max(1, f * S.m.maxhp); },
    skipIntro() { if (S && S.mode === 'intro') S.introT = TUNE.intro - 0.01; },
    act(kind) { if (!S || S.mode !== 'fight') return null; abortActs(); const A = start(kind); return A ? A.kind : null; },
    corner(i) { if (!S) return; const C = S.corners[i]; S.corner.move = { to: i, from: { x: S.m.x, y: S.m.y }, t: 0, ann: TUNE.corner.announce, dur: TUNE.corner.move }; S.stat.corners.push(C.name); },
    noAI(on) { if (S) S.noAI = !!on; },
    killWit(n) { if (!S || !S.wit) return 0; let k = 0; for (const q of S.wit.list) if (!q.dead && (n == null || k < n)) { try { S.X.killMon(q); } catch (e) { q.dead = true; } if (!q.dead) q.dead = true; k++; } return k; },
    witLeft(s) { if (S && S.wit) S.wit.left = s; },
    passMark(kind) { if (!S || !S.cond) return; const mk = S.cond.marks.find(q => q.kind === kind); if (mk && !mk.on) { mk.on = true; mk.t = 0; S.stat.transfers++; } },
    condLeft(s) { if (S && S.cond) S.cond.left = s; },
    cond() { if (S && S.phase === 3) { S.cond = null; for (const p of S.posts) { p.touch = 0; p.hit = 0; } startCond(); } },
    finLeft(s) { if (S && S.fin) S.fin.t = TUNE.final.dur - s; },
    pose: () => (S ? poseNow() : null),
    // (pass 3)
    orbs(pat) { if (!S || S.mode !== 'fight') return null; abortActs(); clearOrbs('test'); S.orbHold = 0; const A = startOrbs(pat); return A ? A.plan.pat : null; },
    noOrbs(on) { if (S) S.noOrbs = !!on; },
    pickSeq(n) { if (!S) return []; const l0 = S.orbLast, u0 = Object.assign({}, S.orbUse), out = []; for (let i = 0; i < n; i++) { const p = pickOrb(); out.push(p); S.orbLast = p; S.orbUse[p]++; } S.orbLast = l0; S.orbUse = u0; return out; },
    route(pat, soft) { if (!S) return null; const P = orbPlan(pat, soft || 0); return Object.assign({ shots: P.shots.length, end: +P.end.toFixed(2) }, orbRoute(P)); },
    // (the check itself, on a wave made to have no way through: a solid wall sweeping the whole platform)
    wallRoute() { if (!S) return null; const A = S.A, sh = []; for (let y = A.y0 + 0.1; y < A.y1; y += 0.12) sh.push({ t: 0, x: A.x0 - 0.4, y, vx: 3, vy: 0 }); let end = 0; for (const o of sh) { o.end = o.t + orbLife(o); end = Math.max(end, o.end); } return orbRoute({ shots: sh, tell: TUNE.orb.tell, end }); },
    eyes() { if (!S || !S.eyes) return null; const E = S.eyes; return { t: +E.t.toFixed(3), g: E.g.map(G => ({ look: [+G.look[0].toFixed(2), +G.look[1].toFixed(2)], bl: +G.bl.toFixed(3), n: G.n, lag: G.lag })), big: { look: [+E.big.look[0].toFixed(2), +E.big.look[1].toFixed(2)], bl: +E.big.bl.toFixed(3), n: E.big.n }, starts: E.starts.slice(), target: S.mode === 'fight' ? toM(S.me.x, S.me.y).map(v => +v.toFixed(2)) : null }; },
    tips() { const G = GL(); if (!S || !G || !S.P) return null; const an = G.anchors(S.P, 0.1); return an ? an.tips.map(p => [+(S.m.x + p[0]).toFixed(2), +(S.m.y + p[1] * G.GY).toFixed(2), +p[2].toFixed(2)]) : null; },
  };
  const api = { begin, stop, active, checkpoint, preload, TUNE, SIG, test, get S() { return S; } };
  if (typeof window !== 'undefined') window.R13_YOG = api;
  return api;
})();
