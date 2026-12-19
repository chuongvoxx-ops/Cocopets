/* ---------- (R13 XO) XOTH, THE HEART OF THE DROWNED STAR: Love's guardian on the Heart Orchid (Rift 13, the user's brief docs/RIFT13-BRIEF.md 6) ----------
   When the two hundred of Evermore are down, paired flowers open along the branches to the Heart Orchid (20zzm5); the first step onto
   its petals wakes the guardian: the companion runs at the pet's side a moment, a drop of resin closes round it, the red thread
   draws tight and the black pearl opens inside the flower (R13_XOTH_GL, 20zzm5y: a live 3D model, one GPU pass a frame). The stage is
   won when it falls; then the heart of the orchid is the way out (the rift's own flow).
   TWO OPPOSED BEDS OF PETALS, 34 m across: the Heart Orchid on the lagoon (the lower flower) and its mirror in the inverted canopy (the
   upper). Only one is the combat surface at a time; the fight crosses between them through a column of spray, the camera rolling
   half a turn on landing (the same disc of the map, its surface turned over: R13's camera roll).
   300 BARS IN ONE POOL for the pearl and the five tentacles (an area blow counted once against it: the largest share a frame); the
   pearl is guarded behind its four rib arches except while they lie open; the tentacles (where they enter the petals: always within
   a melee pet's reach) can be struck at any time.
     I   First Heartbeat      300 -> 225   Two Beats (the inner disc, then the outer ring, both shown in order); Red Thread (two tendrils
                              stretch a filament taut, hold, sweep it the shown way: escape at its loose end); Open Arms (the ribs
                              swing down over a broad wedge, then lie open: the pearl exposed for six seconds)
     II  Across the Canopy    225 -> 150   the thread draws tight: the pet launched onto the upper flower (attacks called off, the roll
                              waited out). Longing (two of the pet's steps recorded as glowing pawprints; the companion walks them
                              overhead; on the next heartbeat two thin lances of resin fall on them); Parting (two luminous halves of
                              a circle sweep apart: inside the ring, or the widening gap, is safe)
     III Hold Me Close        150 -> 60    back down to the lower flower; the flowers draw closer: the upper flower repeats each sweep one
                              beat later (the first marked with a solid edge, the echo with a double one); a lance strike overlaps the
                              first heartbeat, the second leaves time; Embrace (five flowering tendrils curl in to seal the pet in
                              amber, one broad gap toward the core: through it, the pet is beside the exposed pearl)
     IV  Let Go               60 -> 0      the tips of the two orchids meet; the pearl cracks, the ribs open for good; an expanding
                              heartbeat (a gap always open in it) alternates with a delayed sweep from the opposite flower; the
                              companion's answering call is heard again.
   Every attack is warned on the petals first (dark wine and white on the pink, readable without colour); the warning and the blow on
   one combat clock, held by the game's pauses.
   THE COMPANION: a luminous echo of the active pet, sealed in the largest bead (never a target, never a kill, no pet changes hands);
   freed at the end: the two touch noses and it dissolves into fireflies.
   VICTORY: the clear saved first (the door marked done, the checkpoint dropped), then the scene (skippable with a tap): the tendrils
   uncurl, the drop breaks, the noses touch, the fireflies; a cut to the drop by the entrance (the two fairies part and fly away
   together, golden drops open everywhere, the whole canopy answers the two-note call); back at the orchid its heart is the way out.
   THE CHECKPOINT: once it has risen the run remembers it (st.rift.r13.lk = the run): a retry starts on the orchid's edge with the
   two hundred still beaten (20zzm5's makeLove asks R13_XOTH.checkpoint); the encounter itself is made fresh.
   Without WebGL: the plain 2D picture of the same rig and a painted bed (R13_XOTH_GL.draw2D, bed2D). lowFx and reduced motion calm
   its motion, the camera's roll is quicker and its effects fewer.
   (R13 XO3, docs/RIFT13-BRIEF-3.md 4-6) Every blow keeps its warning, then shows the body's anticipation, the motion, the impact laid
   on its own hitbox (luminous pollen and thorn lashes from the petals) and the recovery, right on either flower (the screen's up under
   the roll). Its weight: a spring on the whole body between and through the attacks; the wings' shiver, the vines' tension and the
   crimson thread from the companion's bead to the pet, drawn taut through the crossing. The pollen pearls: recurring waves of
   dodgeable energy balls between its attacks (four patterns, never the same twice running, a dodge route checked before each cast),
   held in the transitions and cleared at a phase's or the encounter's end. Health, phases, attacks, timings and rewards unchanged
   (the waves take turns of their own between the attacks, whose order is kept). */
const R13_XOTH = (() => {
  const TAU = Math.PI * 2, PI = Math.PI;
  const cl = (u, a, b) => (u < (a == null ? 0 : a) ? (a == null ? 0 : a) : u > (b == null ? 1 : b) ? (b == null ? 1 : b) : u), lerp = (a, b, u) => a + (b - a) * u;
  const sstep = (a, b, x) => { const u = cl((x - a) / (b - a)); return u * u * (3 - 2 * u); }, eout = u => 1 - Math.pow(1 - cl(u), 3), eio = u => { u = cl(u); return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };
  const angW = a => Math.atan2(Math.sin(a), Math.cos(a));
  const lowFx = () => !!(typeof st !== 'undefined' && st && st.lowFx);
  const calm = () => lowFx() || (typeof reduceMotion !== 'undefined' && !!reduceMotion);
  const GL = () => (typeof R13_XOTH_GL !== 'undefined' ? R13_XOTH_GL : null);
  const hexA = (h, a) => { const n = parseInt(String(h).slice(1, 7), 16) || 0; return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${cl(a)})`; };
  // (the warnings: dark wine and white read on the pink petals; mint the safe places)
  const COL = { wine: '#5A0626', crim: '#B0103A', thread: '#E0183A', white: '#FFF6F0', blush: '#FFB8D2', fuch: '#FF4FA8', honey: '#FFB84A', honeyHi: '#FFE2A0', jade: '#7FD08A', safe: '#C8FFE8', plum: '#3A0A2A', gold: '#FFD98A' };
  const GYk = 0.72;

  /* ================= the tuning ================= */
  const TUNE = {
    bars: 300, barMon: 0.62,        // its health in bars; a bar is this share of an average Love monster's health
    dmgK: 1.5,                      // its unit blow, x a Thornwing Fae's (the rift's own measure)
    R: 7.5, core: 1.95, pearlR: 1.6, anchorR: 0.9,   // the bed's radius; the pet kept out of the pearl's foot; its hitbox; a tentacle's
    intro: 6.8, introCk: 3.6, fall: 2.6,
    idle: [2.1, 1.9, 1.7, 1.35],
    cut2: 225, cut3: 150, cut4: 60, guard: 0.1,
    beats: { tell: [1.55, 1.45, 1.35, 1.25], gap: 0.85, gap3: 1.15, rin: 3.7, k: 1.2 },
    thread: { tell: [1.5, 1.4, 1.3, 1.2], sweep: 1.0, arc: 1.8, L: 9.8, hold: 0.74, w: 0.6, k: 1.3, echo: 0.9, piv: 6.7 },
    arms: { tell: [1.45, 1.35, 1.25, 1.2], spread: 0.82, len: 7.2, k: 1.35, open: 6 },
    longing: { rec: [0.25, 1.0], strike: 2.0, r: 1.1, k: 1.25 },
    parting: { tell: [1.6, 1.6, 1.45, 1.4], rho: 3.5, v: 5.0, thick: 0.75, k: 1.3 },
    embrace: { tell: 1.95, r: 2.35, gap: 1.3, k: 1.45, expose: 3.5 },
    wave: { tell: 1.25, v: 5.4, thick: 0.8, gap: 0.95, k: 1.25 },
    flip: { pull: 0.5, fly: 0.95, H: 5.5, roll: 1.35, settle: 0.7 },
  };
  const PH_NAMES = [null, 'First Heartbeat', 'Across the Canopy', 'Hold Me Close', 'Let Go'];

  let S = null;   // the fight in progress
  const sfx = (k, ...a) => { const s = S && S.X && S.X.sfx; if (s && s[k]) try { s[k](...a); } catch (e) { /* (no sound) */ } };
  const note = (f, d, ty, v, f1, dl) => { try { const s = S && S.X.sfx; if (s && s.note) s.note(f, d, ty || 'sine', v == null ? 0.05 : v, f1, dl); } catch (e) { /* no sound */ } };
  const say = (t, sub, col, dur) => { try { S.X.banner(t, sub || '', col || COL.fuch, dur || 2.4, true); } catch (e) {} };
  try { if (typeof BEL !== 'undefined' && BEL && Array.isArray(BEL.onRelease)) BEL.onRelease.push(() => { if (S) stop(); if (GL()) GL().release(); }); } catch (e) { /* (no hook) */ }

  /* ================= the checkpoint (the run remembers that it rose) ================= */
  function checkpoint(R) { return !!(R && R.run && R.lk === R.run); }
  function setCheckpoint(on) { try { const R = typeof R13 !== 'undefined' && R13.run ? R13.run() : null; if (!R) return; if (on) R.lk = R.run; else delete R.lk; if (typeof saveLocalNow === 'function') saveLocalNow(); else if (typeof saveSoon === 'function') saveSoon(); } catch (e) {} }

  /* ================= the fight ================= */
  /* begin(X, H, self, { cx, cy, r, ck }): the orchid's centre and radius. True when it has begun (false: no fight here, the caller's plain exit) */
  function begin(X, H, self, arena) {
    if (S) stop(); if (!X || !X.mons || !X.spawnMon) return false;
    const g = X.g, me = X.me, a = arena || {}, C = { x: a.cx != null ? a.cx : me.x, y: a.cy != null ? a.cy : me.y, r: a.r || TUNE.R };
    // its measure: an average Love monster's health and a Thornwing Fae's blow, as this rift makes them (a probe, taken straight back out)
    let monHp = 300, monDmg = 26; try { const fk = X.F && X.F.rift && X.F.rift.foeK, hpk = fk ? fk.mon : 1; let tot = 0, n = 0;
      for (const t of ['thornfae', 'orchidmantis', 'nectardrake', 'heartstag']) { const pr = X.spawnMon(t, C.x, C.y, { pack: 500 }); if (!pr) continue; const i = X.mons.indexOf(pr); if (i >= 0) X.mons.splice(i, 1); tot += pr.maxhp * hpk * [6, 5, 5, 4][n]; n++; if (t === 'thornfae') monDmg = pr.dmg; }
      if (n === 4) monHp = tot / 20; } catch (e) { /* (the defaults) */ }
    const barHP = Math.max(1, monHp * TUNE.barMon), hp = barHP * TUNE.bars;
    const m = { type: 'r13xoth', boss: 'r13xoth', fiend: 'r13xoth', xothBoss: true, bk: { id: 'r13xoth', name: 'Xoth', title: 'The Heart of the Drowned Star', ai: 'r13xoth', spd: 0 }, mini: false, lesser: false, bname: 'Xoth',
      x: C.x, y: C.y, r: TUNE.pearlR, hp, maxhp: hp, spd: 0, dmg: monDmg * TUNE.dmgK, xp: 600, color: '#141018', glow: '#000000', aggro: true, act: 'enter', actT: 0, phase: 0, cd: 9, z: 0, t: 0, flash: 0, burn: 0, burnD: 0, venom: 0, venomT: 0,
      chill: 0, freeze: 0, stun: 0, kbx: 0, kby: 0, atkCd: 0, mv: 2, hitSq: 0, ph: 0, wob: 0, face: 1, step: 0, flank: 0, still: true, landed: true, noTouch: true, foeK: 1 };
    m.guardFn = () => guardK(m);
    S = { X, H, self, mod: self && self.mod, g, me, m, C, room: !!a.room, barHP, monHp, monDmg, phase: 1, mode: 'intro', t: 0, bt: 0, ft: 0, introT: 0, deadT: 0, sceneT: 0, acts: [], pick: 0, idleT: 1.5, ck: !!a.ck,
      tent: [], fx: [], objs: [], parts: [], orig: null, cine: true, lastG: null, flower: 0, flip: null, exposeT: 0, close: 0, hbT: 1.2, callT: 4, lastHp: hp,
      comp: { x: C.x - 3.5, y: C.y + 4, state: ck(a) ? 'bead' : 'run', a: 1, face: 1 }, motes: [],
      pose: { t: 0, rise: 0, dead: 0, flash: 0, eye: 0, look: null, crack: 0, beat: 0, beatU: -1, ribOpen: [0, 0, 0, 0], ribYaw: 0, wing: 0, glow: 0, tent: [], thread: null, beads: 0, comp: 0, shell: 0, flower: 0 },
      want: null, stat: { hits: {}, dmgIn: 0, fwd: 0, sealed: 0, freed: 0, phaseAt: {}, impacts: {} }, orbs: orbsNew(), spring: { p: [0, 0, 0], v: [0, 0, 0] } };
    pfReset(); obReset();
    for (let i = 0; i < 5; i++) S.tent.push({ k: 0, q: null, mode: 'rest', out: null, hgt: 1.6, glow: 0 });
    X.mons.push(m); g.boss = m; g.bossShow = null; g.shownBoss = true; g.bossIntro = S.ck ? TUNE.introCk : TUNE.intro;
    m.ownBar = (c, W) => { try { drawBar(c, W); } catch (e) { /* (its bar this frame) */ } }; m.goalFn = () => goalText();
    // its tentacles' anchors: passive objects the pet strikes (their blows go to the pool)
    for (let i = 0; i < 5; i++) { let q = null; try { q = X.spawnMon('fobj', C.x, C.y, { fobj: true, optional: true, aggro: true, still: true, mv: 1, r: TUNE.anchorR, hp: 1e9, maxhp: 1e9, z: 0, t: 0, invuln: false, xp: 0, xothPart: i, color: '#1E5A5A' }); } catch (e) { q = null; }
      if (q) { q.hp = q.maxhp = 1e9; S.parts.push({ m: q, i, last: 1e9 }); } }
    placeParts(true);
    // its body and its light: objects of the stage drawn in depth order with everything standing (H.obj)
    if (H && H.obj) { S.objs.push(H.obj({ x: C.x, y: C.y, dy: -0.6, kind: 'xothBody', r: 0, label: '', draw: c => safe(c, drawBody) }));
      S.objs.push(H.obj({ x: C.x, y: C.y, dy: 1e5, kind: 'xothAir', r: 0, label: '', draw: c => safe(c, drawAir) })); }
    hook(S.mod);
    try { const api = typeof arc !== 'undefined' && arc && arc.game; if (api && typeof api.destroy === 'function') { const d0 = api.destroy, dw = function () { try { stop(); } catch (e) {} return d0.apply(this, arguments); }; api.destroy = dw; S.api = api; S.d0 = d0; S.dw = dw; } } catch (e) { /* (the stage's own stop) */ }
    setCheckpoint(true);
    g.cineT = Math.max(g.cineT || 0, 0.1); sfx('hum');
    return true;
  }
  const ck = a => !!(a && a.ck);
  const safe = (c, f) => { try { c.save(); f(c); } catch (e) { if (typeof console !== 'undefined') console.warn('Xoth: draw', e); } finally { c.restore(); } };
  const bars = () => Math.max(0, Math.ceil(Math.max(0, S.m.hp) / S.barHP - 1e-9));
  const barsF = () => Math.max(0, S.m.hp / S.barHP);
  const exposed = () => S.exposeT > 0 || S.phase >= 4;
  // the pet's blows on the pearl: guarded behind the ribs (a sliver gets through), none while the fight crosses between the flowers
  function guardK(m) { if (!S || S.m !== m) return 1; if (S.flip || S.mode !== 'fight') return 0; return exposed() ? 1 : TUNE.guard; }
  /* its blow on the pet (k x its unit blow): returns the health the pet lost */
  function hurt(k, o) { o = o || {}; const me = S.me, m = S.m; if (me.dead || S.mode !== 'fight') return 0;
    const d = m.dmg * k, before = me.hp; let ok = false; try { ok = S.X.hurtPet(d, m, o.ground ? { ground: true } : null); } catch (e) { ok = false; }
    const lost = ok ? Math.max(0, before - me.hp) : 0; if (ok) { S.stat.dmgIn += lost; S.stat.hits[o.tag || '?'] = (S.stat.hits[o.tag || '?'] || 0) + 1; } return lost; }

  /* ---- the frame of the model: the world <-> the model (upright on the screen whatever the roll) ---- */
  const roll = () => (S && S.g.roll ? S.g.roll.a || 0 : 0);
  function toM(x, y, z) { const r = roll(), c = Math.cos(r), s = Math.sin(r), dx = x - S.C.x, dy = y - S.C.y; return [c * dx + s * dy, (-s * dx + c * dy) / GYk, z || 0]; }
  function fromM(p) { const r = roll(), c = Math.cos(r), s = Math.sin(r), a = p[0], b = p[1] * GYk; return { x: S.C.x + c * a - s * b, y: S.C.y + s * a + c * b }; }
  const mAng = a => { const r = roll(); return Math.atan2(Math.sin(a - r) / GYk, Math.cos(a - r)); };   // a world direction as a model angle (the body's own, unsquashed)
  const outM = a => { const r = roll(); return [Math.cos(a - r), Math.sin(a - r) / GYk, 0]; };

  /* ---- the stage module's hooks, chained for the fight and handed back after ---- */
  function hook(mod) {
    if (!mod) return; const O = S.orig = {};
    const wrap = (k, f) => { O[k] = { had: Object.prototype.hasOwnProperty.call(mod, k), v: mod[k] }; mod[k] = f; };
    const call = (k, ...a) => { const o = O[k]; return o && typeof o.v === 'function' ? o.v.apply(mod, a) : undefined; };
    wrap('update', dt => { const r = call('update', dt); step(dt); return r; });
    wrap('drawGround', c => { call('drawGround', c); if (S) safe(c, drawGround); });
    wrap('cam', () => (S && S.mode !== 'over' ? camOf() : call('cam') || null));
    wrap('goal', () => (S && S.mode !== 'over' ? goalText() : call('goal')));
    wrap('hint', () => (S && S.mode !== 'over' ? null : call('hint') || null));
    wrap('onBossDeath', mm => (S && mm === S.m ? (onDeath(), true) : !!call('onBossDeath', mm)));
    wrap('tap', (x, y) => { if (S && (S.mode === 'scene' || S.mode === 'dead')) { skipScene(); return true; } return !!call('tap', x, y); });
    // the upper flower: the orchid's disc turned over (a ceiling) while it is the combat surface
    const inBed = (x, y) => Math.hypot(x - S.C.x, y - S.C.y) < S.C.r + 0.6;
    wrap('surfAt', (x, y) => (S && S.flower === 1 && inBed(x, y) ? PI : call('surfAt', x, y) || 0));
    wrap('petSurf', () => { if (S && S.flip && S.flip.surf != null) return S.flip.surf; if (S && S.flower === 1 && inBed(S.me.x, S.me.y)) return PI; const v = call('petSurf'); return v == null ? 0 : v; });
    S.modRef = mod; }
  function unhook() { const mod = S && S.modRef, O = S && S.orig; if (!mod || !O) return; for (const k in O) { if (O[k].had) mod[k] = O[k].v; else delete mod[k]; } S.orig = null; S.modRef = null; }

  /* ---- the camera: the whole bed and the guardian's height, the pet's side favoured; the scene's cut to the entrance ---- */
  const CAM = { top: 150, bot: 220, zMin: 0.5, zMax: 0.82 };
  function camOf() { const me = S.me, X = S.X, g = S.g, C = S.C, Hh = X.H(), TS = X.Tz() / Math.max(0.05, g.zoom || 1), room = Math.max(120, Hh - CAM.top - CAM.bot), span = 2 * C.r * 0.82 + 3.2;
    const z = Math.max(CAM.zMin, Math.min(CAM.zMax, room / (span * TS))), r = roll(), upx = Math.sin(r) * 1.3, upy = -Math.cos(r) * 1.3;   // (the guardian's height: toward the screen's top)
    if (S.mode === 'scene' && S.cut) return { x: S.cut.x, y: S.cut.y, k: 1, zoom: 0.9 };
    if (S.mode !== 'fight' || me.dead || S.flip) return { x: C.x + upx, y: C.y + upy, k: 1, zoom: z };
    return { x: lerp(C.x + upx, me.x, 0.45), y: lerp(C.y + upy, me.y, 0.45), k: 0.92, zoom: z }; }
  function goalText() { if (!S) return ''; if (S.mode === 'dead' || S.mode === 'scene') return 'Xoth falls'; if (S.mode === 'intro') return 'The black pearl opens';
    let s = `Xoth · ${bars()} bars · Phase ${S.phase}/4`; if (S.flip) s += ' · across the canopy'; else if (exposed()) s += S.phase >= 4 ? ' · the pearl is cracked open' : ` · the pearl is open ${Math.ceil(S.exposeT)}s`; else s += ' · strike the tentacles, or wait for the ribs to open';
    return s; }

  /* ================= the step (every frame) ================= */
  function step(dt) {
    if (!S) return; const g = S.g; if (S.lastG === g.t) return; S.lastG = g.t;
    dt = Math.min(0.25, Math.max(0, dt || 0)); S.t += dt; S.bt += dt;
    const held = g.stopT > 0 || (g.cineT > 0 && !S.cine), da = held || S.mode !== 'fight' || S.flip ? 0 : dt;
    S.da = da; S.ft += da;
    for (const a of S.tent) { a.wantK = 0; a.wantQ = null; a.wantMode = 'reach'; a.wantOut = null; a.wantHgt = 1.6; a.wantGlow = 0; a.snap = false; }
    S.want = { eye: S.phase >= 3 ? 1 : 0.85, look: null, rib: exposed() ? 1 : 0, ribK: 3, yaw: null, glow: 0, wing: S.phase >= 4 ? 1 : S.phase >= 3 ? 0.5 : 0.15, thread: null,
      antic: null, recoil: 0, squeeze: 0, ribRaise: 0, tremor: 0.2 + 0.1 * S.phase, tension: 0, pull: 0 };
    if (S.mode === 'intro') introTick(dt);
    else if (S.mode === 'dead') deadTick(dt);
    else if (S.mode === 'scene') sceneTick(dt);
    else if (S.mode === 'fight') fightTick(dt, da);
    if (!S || S.mode === 'over') return;
    fxTick(dt); pfTick(dt); orbTick(S.mode === 'fight' && !S.flip ? da : 0, dt);
    poseTick(dt);
    placeParts(false);
    // the upper flower's roll held (the stage's own easing knows only its map's surfaces); through a crossing, the crossing's
    if (S.flip && S.flip.roll != null) g.roll.a = S.flip.roll; else if (S.flower === 1 && Math.hypot(S.me.x - S.C.x, S.me.y - S.C.y) < S.C.r + 0.6) g.roll.a = PI;
    if (S.cine) g.cineT = Math.max(g.cineT || 0, 0.05);
  }
  /* the anchors' hitboxes follow the tentacles (where each lies over the petals); their blows forwarded to the pool, an area blow once */
  function placeParts(first) { const G = GL(), A = G && S.mode !== 'intro' ? G.anchors(poseNow()) : null;
    let best = 0, direct = Math.max(0, S.lastHp - S.m.hp);
    for (const P of S.parts) { const q = P.m; if (!q || q.dead) continue; const d = Math.max(0, P.last - q.hp); q.hp = q.maxhp; P.last = q.maxhp; if (d > best) best = d;
      let w = null; if (A) w = fromM(A.hit[P.i]); else { const T = G ? G.TENT[P.i] : null, b = T ? T.b : P.i * TAU / 5; w = fromM([Math.cos(b) * 4.7, Math.sin(b) * 4.7 / GYk, 0]); }
      q.x = w.x; q.y = w.y; q.noTouch = true; q.optional = true; if (S.mode !== 'fight' || S.flip) q.flash = 0; }
    if (!first && best > 0 && S.mode === 'fight' && !S.flip) { const fwd = Math.max(0, best - direct); if (fwd > 0 && !S.m.dead) { try { S.X.hitMon(S.m, fwd, { flat: true, noCrit: true, viaProxy: true, src: 'proxy', noText: true }); } catch (e) { S.m.hp -= fwd; } S.stat.fwd += fwd; } }
    if (S) S.lastHp = S.m.hp; }
  function introTick(dt) {
    const X = S.X, g = S.g, C = S.C, me = S.me, t0 = S.introT; S.introT += dt; const t = S.introT, cross = x => t0 < x && t >= x, Ck = S.ck, T0 = Ck ? 0 : 3.2, P = S.pose, cp = S.comp;
    // the companion: runs to the pet's side, a quiet moment together; the resin closes round it; lifted into its bead
    if (!Ck) { if (t < 1.4) { const u = eio(t / 1.4); cp.x = lerp(C.x - 4.2, me.x - 0.95, u); cp.y = lerp(C.y + 3.2, me.y + 0.15, u); cp.face = 1; cp.state = 'run'; }
      else if (t < 2.4) { cp.x = me.x - 0.95; cp.y = me.y + 0.15; cp.state = 'stand'; if (cross(1.5)) { note(880, 0.22, 'sine', 0.05); note(1175, 0.3, 'sine', 0.045, null, 0.28); } }
      else if (t < 3.2) { cp.state = 'seal'; cp.seal = sstep(2.4, 2.9, t); if (cross(2.45)) sfx('splash'); } }
    if (t >= T0 - 0.05 && cp.state !== 'bead') { cp.state = 'lift'; cp.lift = sstep(T0 - 0.05, T0 + 1.0, t); if (cp.lift >= 1) cp.state = 'bead'; }
    // the thread draws tight; the black pearl opens inside the flower
    P.rise = sstep(T0 + 0.2, T0 + 2.4, t); P.beads = sstep(T0 - 0.1, T0 + 0.9, t); S.want.eye = t > T0 + 2.4 ? 1 : 0; S.want.wing = 0.6;
    if (cross(T0 + 0.1)) { sfx('crack'); S.fx.push({ kind: 'tight', t: 0, life: 0.9 }); }
    if (cross(T0 + 0.5)) { sfx('whoosh'); X.shake(lowFx() ? 3 : 7, 1.2); }
    if (t > T0 + 0.4 && t < T0 + 2.4 && Math.random() < dt * (calm() ? 4 : 12)) { const a = Math.random() * TAU, r = 1 + Math.random() * 3; try { X.part({ kind: 'spark', x: C.x + Math.cos(a) * r, y: C.y + Math.sin(a) * r, vx: (Math.random() - 0.5) * 2, vy: -2 - Math.random() * 2, life: 0.8, max: 0.8, size: 2.5, color: Math.random() < 0.5 ? COL.blush : COL.honeyHi }); } catch (e) {} }
    if (cross(T0 + 2.3)) { pulse(1); X.flash(0.2, '#FFE0F0'); sfx('thud'); try { X.ring(C.x, C.y, 0.5, 7, 0.9, COL.fuch, 0.3); } catch (e) {} }
    if (cross(T0 + 2.6)) { X.banner('XOTH', 'The Heart of the Drowned Star', COL.fuch, 3.0, true, true); sfx('roar'); }
    const end = Ck ? TUNE.introCk : TUNE.intro;
    if (t >= end) { S.mode = 'fight'; S.cine = false; g.cineT = 0; S.m.act = 'fight'; P.rise = 1; P.beads = 1; cp.state = 'bead'; S.idleT = 1.2; S.lastHp = S.m.hp;
      say(`PHASE I · ${PH_NAMES[1].toUpperCase()}`, 'Strike the tentacles; the pearl opens only when its ribs lie down', COL.fuch, 2.8); }
  }

  /* ---- the fight ---- */
  function fightTick(dt, da) {
    const m = S.m, me = S.me, X = S.X;
    if (m.dead) return;
    if (S.flip) { flipTick(dt); return; }
    phaseCheck(); if (S.flip) return;
    S.exposeT = Math.max(0, S.exposeT - da);
    heartTick(da);
    if (me.dead) { if (S.acts.length) abortActs(); if (S.orbs.cast || S.orbs.live) orbClear(true); S.idleT = Math.max(S.idleT, 1.6); return; }
    if (!S.orbs.cast) S.orbs.next -= da;
    for (let i = S.acts.length - 1; i >= 0; i--) { const A = S.acts[i]; A.t += da; if (actTick(A, da)) S.acts.splice(i, 1); }
    if (!S.acts.length && !S.noAI) { S.idleT -= da; if (S.idleT <= 0) nextAttack(); }
    // the pet eased out from under the pearl (passed round, not through)
    if (!me.leap && !me.ride) { const dx = me.x - m.x, dy = me.y - m.y, d = Math.hypot(dx, dy); if (d < TUNE.core && d > 1e-4) X.moveEnt(me, dx / d * (TUNE.core - d) * 0.5, dy / d * (TUNE.core - d) * 0.5, 0); }
    S.want.look = toM(me.x, me.y, 0.4);
  }
  /* the ambient heartbeat: two heavy beats (lub-dub) every few seconds; in Let Go the companion's answering call */
  function heartTick(da) { if (da <= 0) return; S.hbT -= da; if (S.hbT <= 0) { S.hbT = S.phase >= 4 ? 2.0 : 2.8; pulse(0.55); setTimeout(() => { if (S && S.mode === 'fight') pulse(0.4); }, 260); }
    if (S.phase >= 4) { S.callT -= da; if (S.callT <= 0) { S.callT = 5.5; note(1175, 0.28, 'sine', 0.045); note(880, 0.34, 'sine', 0.04, null, 0.3); S.fx.push({ kind: 'call', t: 0, life: 1.2 }); } } }
  function pulse(k) { const P = S.pose; P.beat = Math.max(P.beat, k); P.beatU = 0; if (k > 0.5) sfx('thud'); }
  /* the phases: each crossing a one-way transition with its own trigger */
  function phaseCheck() {
    const m = S.m, b = barsF();
    if (S.phase === 1 && b <= TUNE.cut2) { m.hp = Math.max(m.hp, TUNE.cut2 * S.barHP - 1e-6); toPhase(2); }
    else if (S.phase === 2 && b <= TUNE.cut3) { m.hp = Math.max(m.hp, TUNE.cut3 * S.barHP - 1e-6); toPhase(3); }
    else if (S.phase === 3 && b <= TUNE.cut4) { m.hp = Math.max(m.hp, TUNE.cut4 * S.barHP - 1e-6); toPhase(4); }
  }
  function toPhase(p) {
    const m = S.m, X = S.X; abortActs(); orbClear(true); S.orbs.next = OT.first; S.phase = p; m.phase = p; S.stat.phaseAt[p] = Math.round(S.ft * 10) / 10; S.idleT = 1.4; S.pick = 0; S.lastHp = m.hp;
    X.flash(0.25, '#FFD8EC'); X.shake(lowFx() ? 4 : 9, 0.5); pulse(1);
    for (let i = 0; i < 3; i++) try { X.drop(i % 2 ? 'mp' : 'hp', S.me.x + (Math.random() - 0.5) * 2, S.me.y + (Math.random() - 0.5) * 2); } catch (e) {}
    if (p === 2) { say(`PHASE II · ${PH_NAMES[2].toUpperCase()}`, 'The thread draws tight: up to the flower in the opposite canopy', COL.fuch, 3.0); startFlip(1); }
    else if (p === 3) { say(`PHASE III · ${PH_NAMES[3].toUpperCase()}`, 'Back to the Heart Orchid. The flowers draw closer: every sweep comes twice', COL.fuch, 3.2); startFlip(0); }
    else if (p === 4) { S.exposeT = 0; say(`PHASE IV · ${PH_NAMES[4].toUpperCase()}`, 'The orchids touch. The pearl cracks and its ribs open for good', COL.honeyHi, 3.2); X.flash(0.35, '#FFF0D0'); sfx('crack'); S.callT = 2.5; }
  }

  /* ---- across the canopy: the pet launched through a column of spray onto the other flower, the camera rolled on landing ---- */
  function startFlip(to) { const me = S.me, T = TUNE.flip, ca = calm(); S.flip = { t: 0, to, from: S.flower, x: me.x, y: me.y, r0: roll(), r1: to ? PI : 0, roll: null, surf: null, landed: false, pull: T.pull, fly: T.fly, rollT: ca ? 0.7 : T.roll, settle: ca ? 0.35 : T.settle, H: T.H };
    S.cine = true; me.vx = me.vy = 0; me.ride = S.flip; me.dodge = me.dash = me.leap = null; S.fx.push({ kind: 'tight', t: 0, life: 0.8 }); sfx('crack'); }
  function flipTick(dt) { const F = S.flip, me = S.me, X = S.X, g = S.g, C = S.C, t0 = F.t; F.t += dt; const t = F.t, cross = x => t0 < x && t >= x, t1 = F.pull, t2 = t1 + F.fly, t3 = t2 + F.rollT, t4 = t3 + F.settle;
    me.vx = me.vy = 0; me.ride = F; S.want.wing = 1;
    const surf0 = F.from ? PI : 0, surf1 = F.to ? PI : 0;
    if (t < t1) { me.z = 0; me.sq = Math.max(me.sq || 0, 0.4); F.surf = surf0; F.roll = F.r0; }
    else if (t < t2) { const u = (t - t1) / F.fly; me.z = Math.sin(PI * u) * F.H; F.surf = lerp(surf0, surf0 + (F.to ? PI : -PI), eio(u)); F.roll = F.r0;
      if (cross(t1)) { sfx('whoosh'); S.fx.push({ kind: 'spray', x: me.x, y: me.y, t: 0, life: F.fly + 0.4 }); try { X.ring(me.x, me.y, 0.2, 1.8, 0.4, COL.white); } catch (e) {} }
      if (u >= 0.5 && S.flower !== F.to) { S.flower = F.to; S.pose.flower = F.to; } }
    else if (t < t3) { if (!F.landed) { F.landed = true; me.z = 0; me.sq = Math.max(me.sq || 0, 0.7); me.inv = Math.max(me.inv || 0, 1.2); sfx('land'); X.shake(2, 0.15); try { X.ring(me.x, me.y, 0.2, 2.0, 0.45, COL.blush); } catch (e) {} if (S.flower !== F.to) { S.flower = F.to; S.pose.flower = F.to; } }
      F.surf = surf1; const u = eio((t - t2) / F.rollT); F.roll = F.r0 + (F.r1 - F.r0 === 0 ? 0 : (F.to ? PI : -PI)) * u; }
    else { F.surf = surf1; F.roll = F.r1; }
    if (t >= t4) { me.ride = null; me.z = 0; g.roll.a = F.r1; S.flip = null; S.cine = false; g.cineT = 0; S.idleT = 1.0; S.lastHp = S.m.hp; S.close = S.phase >= 3 ? 0.5 : 0; }
  }

  /* ---- what it does next ---- */
  const SEQ = { 1: ['beats', 'thread', 'arms', 'beats', 'thread', 'arms', 'thread', 'beats', 'arms'], 2: ['longing', 'parting', 'thread', 'longing', 'arms', 'parting'], 3: ['thread+echo', 'longing+beats', 'embrace', 'parting', 'thread+echo', 'arms'], 4: ['wave', 'echo'] };
  /* (R13 XO3) the waves interleaved: when one is due it takes the next turn (the attacks' order kept: it does not advance); from
     Phase II one may fly together with the rib slam (its wedge a hazard the route keeps out of); no attack begins while pearls fly */
  function nextAttack() { const O = S.orbs; if (O.cast || O.live > 0) return;
    const L = SEQ[S.phase] || SEQ[1], k = L[S.pick % L.length];
    if (O.next <= 0 && !S.noOrbs) { if (S.phase >= 2 && k === 'arms' && Math.random() < 0.5) { S.pick++; begin1(k); if (!orbCast()) O.next = 1.5; S.idleT = TUNE.idle[S.phase - 1] || 1.6; return; }
      if (orbCast()) { S.idleT = (TUNE.idle[S.phase - 1] || 1.6) * 0.7; return; } }
    S.pick++; begin1(k); S.idleT = TUNE.idle[S.phase - 1] || 1.6; }
  function begin1(k) {
    if (k === 'thread+echo') start('thread', { echo: true });
    else if (k === 'echo') start('thread', { echoOnly: true });
    else if (k === 'longing+beats') { const B = start('beats', { gap: TUNE.beats.gap3 }); start('longing', { strike: B ? B.tell : TUNE.longing.strike }); }
    else start(k, {}); }
  const kP = () => S.phase - 1;
  function warn(A, o) { const tok = A; S.X.warn(Object.assign({ own: 'enemy', src: S.m, color: COL.crim }, o, { drawn: () => !!(tok.dead) || (o.paint ? o.paint() : false) })); }
  // the tentacle whose anchor lies nearest a world direction (not one already busy)
  function tentNear(a, used) { const G = GL(), A = G ? G.anchors(poseNow()) : null; let best = -1, bd = 1e9; for (let i = 0; i < 5; i++) { if (used.includes(i)) continue; const w = A ? fromM(A.hit[i]) : { x: S.C.x + Math.cos(i * 1.257) * 4.7, y: S.C.y + Math.sin(i * 1.257) * 4.7 }, d = Math.abs(angW(Math.atan2(w.y - S.C.y, w.x - S.C.x) - a)); if (d < bd) { bd = d; best = i; } } return best < 0 ? 0 : best; }
  const busyT = () => S.acts.reduce((a, A) => a.concat(A.tents || []), []);
  function start(kind, o) {
    o = o || {}; const k = kP(), me = S.me, C = S.C, X = S.X; let A = null;
    const pa = Math.atan2(me.y - C.y, me.x - C.x), pd = Math.hypot(me.x - C.x, me.y - C.y);
    if (kind === 'beats') { const T = TUNE.beats, tell = o.tell || T.tell[k], gap = o.gap || T.gap; A = { kind, t: 0, tell, gap, rin: T.rin, x: C.x, y: C.y, hit1: false, hit2: false, dur: tell + gap + 0.7, tents: [] };
      warn(A, { x: C.x, y: C.y, r: T.rin, life: tell, max: tell, paint: () => true }); warn(A, { x: C.x, y: C.y, r: C.r, life: tell + gap, max: tell + gap, paint: () => true }); sfx('hum'); }
    else if (kind === 'thread') { const T = TUNE.thread, tell = T.tell[k], side0 = Math.random() < 0.5 ? 1 : -1, php = pa + side0 * PI * 0.55, Pv = { x: C.x + Math.cos(php) * T.piv, y: C.y + Math.sin(php) * T.piv }, cdir = php + PI, ap = Math.atan2(me.y - Pv.y, me.x - Pv.x);
      const side = Math.sign(angW(ap - cdir)) || 1, a0 = cdir + side * 0.26, a1 = a0 + side * T.arc, used = busyT(), ti = tentNear(php, used), tj = tentNear(a0 + side * 0.2, used.concat([ti]));
      const eo = !!o.echoOnly, echo = !!o.echo || eo, sw0 = eo ? -1 : tell, swE = echo ? (eo ? tell + T.echo : tell + T.sweep + T.echo * 0.35) : -1;
      A = { kind, t: 0, tell, Pv, a0, a1, side, L: T.L, ti, tj, prev: a0, prevE: a0, hit: false, hitE: false, sw0, swE, echo, eo, dur: Math.max(sw0, swE) + T.sweep + 0.5, tents: eo ? [] : [ti, tj] };
      warn(A, { shape: 'cone', x: Pv.x, y: Pv.y, a: (a0 + a1) / 2, len: T.L, spread: T.arc / 2, life: eo ? swE : tell, max: eo ? swE : tell, paint: () => true }); sfx('crack'); }
    else if (kind === 'arms') { const T = TUNE.arms, tell = T.tell[k]; A = { kind, t: 0, tell, a: pa, spread: T.spread, len: T.len, x: C.x, y: C.y, hit: false, dur: tell + 0.7, tents: [] };
      warn(A, { shape: 'cone', x: C.x, y: C.y, a: pa, len: T.len, spread: T.spread, life: tell, max: tell, paint: () => true }); sfx('whoosh'); }
    else if (kind === 'longing') { const T = TUNE.longing; A = { kind, t: 0, marks: [], strike: o.strike || T.strike, r: T.r, hit: false, dur: (o.strike || T.strike) + 0.7, tents: [] }; sfx('sparkle'); }
    else if (kind === 'parting') { const T = TUNE.parting, tell = T.tell[k], na = pd > 0.5 ? pa : Math.random() * TAU; A = { kind, t: 0, tell, nx: Math.cos(na), ny: Math.sin(na), rho: T.rho, s: 0, prevS: 0, hit: false, dur: tell + (C.r + 1.5) / T.v + 0.3, tents: [] };
      warn(A, { x: C.x, y: C.y, r: C.r, life: tell, max: tell, paint: () => true }); sfx('hum'); }
    else if (kind === 'embrace') { const T = TUNE.embrace, dE = cl(pd, TUNE.core + 1.5, C.r - 0.9), ea = pd > 0.3 ? pa : Math.random() * TAU, E = { x: C.x + Math.cos(ea) * dE, y: C.y + Math.sin(ea) * dE }, gA = Math.atan2(C.y - E.y, C.x - E.x), tips = [];
      for (let i = 0; i < 5; i++) { const a = gA + T.gap / 2 + (i + 0.5) * (TAU - T.gap) / 5; tips.push({ a, x: E.x + Math.cos(a) * T.r, y: E.y + Math.sin(a) * T.r }); }
      // each tentacle to the tip nearest it (greedy)
      const G = GL(), An = G ? G.anchors(poseNow()) : null, free = [0, 1, 2, 3, 4], asg = []; for (const tp of tips) { let bi = free[0], bd = 1e9; for (const i of free) { const w = An ? fromM(An.hit[i]) : C, d = Math.hypot(w.x - tp.x, w.y - tp.y); if (d < bd) { bd = d; bi = i; } } free.splice(free.indexOf(bi), 1); asg.push(bi); }
      A = { kind, t: 0, tell: T.tell, E, r: T.r, gA, gap: T.gap, tips, asg, hit: false, dur: T.tell + 0.9, tents: asg.slice() };
      warn(A, { x: E.x, y: E.y, r: T.r, life: T.tell, max: T.tell, paint: () => true }); sfx('whoosh'); say('EMBRACE', 'Escape through the gap, toward the pearl', COL.honeyHi, 1.6); }
    else if (kind === 'wave') { const T = TUNE.wave, ga = pa + (Math.random() - 0.5) * 1.6; A = { kind, t: 0, tell: T.tell, ga, gap: T.gap, x: C.x, y: C.y, r: 0, prevR: 0, hit: false, dur: T.tell + (C.r + 1) / T.v + 0.3, tents: [] };
      warn(A, { x: C.x, y: C.y, r: C.r, life: T.tell, max: T.tell, paint: () => true }); sfx('hum'); }
    if (!A) return null; S.acts.push(A); return A;
  }
  // an attack's own clock: true when it is done
  function actTick(A, dt) {
    const t = A.t, t0 = t - dt, cross = x => t0 < x && t >= x, me = S.me, X = S.X, W = S.want, C = S.C;
    if (A.dead) return true;
    if (A.kind === 'beats') { if (t < A.tell) W.glow = Math.max(W.glow, 0.5 * t / A.tell);
      // (anticipation: the pearl drawn in, the pollen sucked toward it, before each beat)
      const pre = Math.max(sstep(A.tell - 0.45, A.tell - 0.02, t) * (t < A.tell ? 1 : 0), sstep(A.tell + A.gap - 0.4, A.tell + A.gap - 0.02, t) * (t < A.tell + A.gap ? 1 : 0)); W.squeeze = Math.max(W.squeeze, pre); if (pre > 0.05) W.antic = { k: pre * 0.5, a: null };
      if (pre > 0.2 && Math.random() < pre * 0.6 * q()) { const a = Math.random() * TAU, r = (t < A.tell ? A.rin : C.r) * (0.6 + Math.random() * 0.4); pf(0, A.x + Math.cos(a) * r, A.y + Math.sin(a) * r, 0.3, -Math.cos(a) * r * 1.4, -Math.sin(a) * r * 1.4, 0.6, 0.55, 0.13); }
      if (cross(A.tell)) { pulse(1); S.fx.push({ kind: 'beat', x: A.x, y: A.y, r0: 0, r1: A.rin, t: 0, life: 0.55 }); X.shake(lowFx() ? 3 : 7, 0.25); impact('beat1', { k: 'disc', x: A.x, y: A.y, r: A.rin }, { n: 22, th: 12 }); W.recoil = 1; if (!me.dead && Math.hypot(me.x - A.x, me.y - A.y) < A.rin + me.r * 0.35) hurt(TUNE.beats.k, { tag: 'beat1', ground: true }); }
      if (cross(A.tell + A.gap)) { pulse(1); S.fx.push({ kind: 'beat', x: A.x, y: A.y, r0: A.rin, r1: C.r, t: 0, life: 0.6 }); X.shake(lowFx() ? 3 : 7, 0.25); impact('beat2', { k: 'ring', x: A.x, y: A.y, r0: A.rin, r1: C.r }, { n: 30, th: 18 }); W.recoil = 1; if (!me.dead && Math.hypot(me.x - A.x, me.y - A.y) > A.rin - me.r * 0.35) hurt(TUNE.beats.k, { tag: 'beat2', ground: true }); }
      return t >= A.dur; }
    if (A.kind === 'thread') { const T = TUNE.thread, end = (a) => ({ x: A.Pv.x + Math.cos(a) * A.L * T.hold, y: A.Pv.y + Math.sin(a) * A.L * T.hold });
      // the two tendrils: the pivot's tip on the rim, the holder's a little past the middle (its loose tail beyond)
      if (!A.eo) { const u = A.sw0 >= 0 ? cl((t - A.sw0) / T.sweep) : 0, ang = t < A.sw0 ? A.a0 : lerp(A.a0, A.a1, eio(u)), on = t < A.sw0 + T.sweep + 0.35;
        const a = S.tent[A.ti], b = S.tent[A.tj], hp = end(ang); a.wantMode = 'reach'; a.wantQ = toM(A.Pv.x, A.Pv.y, 0.7); a.wantOut = outM(Math.atan2(A.Pv.y - C.y, A.Pv.x - C.x)); a.wantK = on ? sstep(0, 0.6, t / A.tell) : 0; a.wantGlow = 1; a.wantHgt = 1.4;
        b.wantMode = 'reach'; b.wantQ = toM(hp.x, hp.y, 0.7); b.wantOut = outM(ang + A.side * PI / 2); b.wantK = on ? sstep(0, 0.6, t / A.tell) : 0; b.wantGlow = 1; b.wantHgt = 1.2; if (t >= A.sw0) { a.snap = b.snap = true; }
        if (on) W.thread = { i: A.ti, j: A.tj, k: t < A.sw0 ? sstep(0.15, A.tell * 0.8, t) : 1, tail: (1 - T.hold) / T.hold };
        // (anticipation: the body leans away from the sweep, the vines drawn taut and trembling; the impact: a thorn lash along the filament)
        if (t < A.sw0) { const pre = sstep(A.sw0 - 0.6, A.sw0, t); W.antic = { k: pre * 0.8, a: A.a0 + A.side * 0.4 }; W.tension = Math.max(W.tension, 0.3 + 0.7 * pre); W.tremor = Math.max(W.tremor, pre * 0.7); }
        if (t >= A.sw0 && u < 1) { sweepHit(A, 'prev', 'hit', ang); lash(A, 'thread', A.prev, ang); A.prev = ang; }
        if (cross(A.sw0)) { sfx('whoosh'); X.shake(4, 0.2); W.recoil = 0.8; S.fx.push({ kind: 'sweep', Pv: A.Pv, a0: A.a0, a1: A.a1, L: A.L, t: 0, life: T.sweep + 0.3, echo: false }); } }
      if (A.swE >= 0) { const u = cl((t - A.swE) / T.sweep), ang = lerp(A.a0, A.a1, eio(u));
        if (t >= A.swE && u < 1) { sweepHit(A, 'prevE', 'hitE', ang); lash(A, 'echo', A.prevE, ang); A.prevE = ang; }
        if (cross(A.swE)) { pulse(0.8); sfx('whoosh'); S.fx.push({ kind: 'sweep', Pv: A.Pv, a0: A.a0, a1: A.a1, L: A.L, t: 0, life: T.sweep + 0.3, echo: true }); } }
      return t >= A.dur; }
    if (A.kind === 'arms') { const T = TUNE.arms; W.yaw = mAng(A.a); W.ribK = 2.5;
      // (anticipation: the ribs raised high and trembling, the body reared back from the wedge; then they slam down along its edges)
      if (t < A.tell - 0.24) { W.rib = Math.max(W.rib, 0.16 + 0.04 * Math.sin(t * 30)); const pre = sstep(A.tell * 0.35, A.tell - 0.24, t); W.ribRaise = Math.max(W.ribRaise, pre); W.antic = { k: pre, a: A.a }; W.tremor = Math.max(W.tremor, pre * 0.6); } else { W.rib = 1; W.ribK = 14; }
      if (cross(A.tell)) { X.shake(lowFx() ? 5 : 11, 0.3); sfx('crash'); W.recoil = 1.3; S.exposeT = Math.max(S.exposeT, T.open); S.fx.push({ kind: 'slam', a: A.a, spread: A.spread, x: C.x, y: C.y, len: A.len, t: 0, life: 0.7 });
        { const sh = { k: 'cone', x: C.x, y: C.y, a: A.a, len: A.len, spread: A.spread, r0: 1.2 }; impact('arms', sh, { n: 26, th: 8 }); const pts = []; for (const sg of [-1, 1]) for (let i = 0; i < 7; i++) { const a = A.a + sg * A.spread * 0.92, r = 2.2 + (A.len - 2.4) * i / 6; pts.push({ x: C.x + Math.cos(a) * r, y: C.y + Math.sin(a) * r }); } trail('arms', sh, pts, { h: 0.75 }); }
        if (!me.dead && X.inCone(C.x, C.y, A.a, A.len, A.spread) && Math.hypot(me.x - C.x, me.y - C.y) > 1.2) hurt(T.k, { tag: 'arms', ground: true });
        if (!calm()) for (let i = 0; i < 14; i++) { const aa = A.a + (Math.random() - 0.5) * A.spread * 2, r = 2 + Math.random() * (A.len - 2); try { X.part({ kind: 'spark', x: C.x + Math.cos(aa) * r, y: C.y + Math.sin(aa) * r, vx: (Math.random() - 0.5) * 3, vy: -2 - Math.random() * 2, life: 0.6, max: 0.6, size: 2.5, color: i % 2 ? COL.blush : COL.jade }); } catch (e) {} }
        say('THE PEARL IS OPEN', 'Six seconds: strike the pearl', COL.honeyHi, 1.4); }
      return t >= A.dur; }
    if (A.kind === 'longing') { const T = TUNE.longing;
      for (let j = 0; j < 2; j++) if (cross(T.rec[j])) { let x = me.x, y = me.y; const d = Math.hypot(x - C.x, y - C.y), a = Math.atan2(y - C.y, x - C.x), rho = TUNE.parting.rho;
          // (marks kept off the next safe ring, and inside the bed)
          let rr = d; if (S.phase === 2 && rr < rho + 0.8) rr = rho + 1.35; rr = Math.min(rr, C.r - 0.7); rr = Math.max(rr, TUNE.core + 0.6); x = C.x + Math.cos(a) * rr; y = C.y + Math.sin(a) * rr;
          A.marks.push({ x, y, t: t }); note(j ? 1175 : 880, 0.18, 'sine', 0.04); warn(A, { x, y, r: A.r, life: A.strike - t, max: A.strike - t, paint: () => true }); }
      if (A.strike - t < 0.5 && A.strike - t > 0) W.antic = { k: 0.4, a: null };
      if (cross(A.strike)) { pulse(1); W.recoil = 0.7; let hit = false; for (const mk of A.marks) { S.fx.push({ kind: 'lance', x: mk.x, y: mk.y, t: 0, life: 0.5 }); impact('lance', { k: 'disc', x: mk.x, y: mk.y, r: A.r }, { n: 14, th: 7, h: 0.7 }); try { X.ring(mk.x, mk.y, 0.2, A.r * 1.3, 0.35, COL.honeyHi, 0.2); } catch (e) {} if (!hit && !me.dead && Math.hypot(me.x - mk.x, me.y - mk.y) < A.r + me.r * 0.4) { hit = true; hurt(T.k, { tag: 'lance', ground: true }); } } sfx('crack'); }
      return t >= A.dur; }
    if (A.kind === 'parting') { const T = TUNE.parting;
      if (t < A.tell) W.glow = Math.max(W.glow, 0.6 * t / A.tell);
      if (cross(A.tell)) { pulse(0.8); sfx('whoosh'); W.recoil = 0.6; }
      if (t < A.tell) W.antic = { k: sstep(A.tell - 0.5, A.tell, t) * 0.6, a: null };
      if (t >= A.tell) { A.prevS = A.s; A.s = (t - A.tell) * T.v;
        if (A.s < C.r + 1) { const sh = { k: 'part', x: C.x, y: C.y, nx: A.nx, ny: A.ny, rho: A.rho, s: A.s, th: T.thick / 2 }, pts = []; for (let i = 0; i < 3; i++) { const p = sampleIn(sh); if (Math.hypot(p.x - C.x, p.y - C.y) < C.r) pts.push(p); } trail('parting', sh, pts, { h: 0.45 }); }
        if (!A.hit && !me.dead) { const px = me.x - C.x, py = me.y - C.y, pu = -px * A.ny + py * A.nx, pn = px * A.nx + py * A.ny, th = T.thick / 2 + me.r * 0.5;
          if (Math.abs(pu) < A.rho + me.r * 0.4) { const arcN = A.rho * Math.sqrt(Math.max(0, 1 - Math.pow(Math.min(1, Math.abs(pu) / A.rho), 2))), q = Math.abs(pn);
            if (q > arcN - 0.15 && q >= A.prevS + arcN - th && q <= A.s + arcN + th) { A.hit = true; hurt(T.k, { tag: 'parting', ground: true }); } } } }
      return t >= A.dur; }
    if (A.kind === 'embrace') { const T = TUNE.embrace, u = cl(t / A.tell);
      A.asg.forEach((ti, n) => { const tp = A.tips[n], a = S.tent[ti]; a.wantMode = 'curl'; a.wantQ = toM(tp.x, tp.y, 0.3); a.wantOut = outM(tp.a); a.wantHgt = 2.2; a.wantK = t < A.tell + 0.4 ? sstep(0, 0.7, u) : 0; a.wantGlow = 0.8; });
      // the cage: while it closes, the pet leaves only through the gap
      if (t < A.tell && !me.dead) { const dx = me.x - A.E.x, dy = me.y - A.E.y, d = Math.hypot(dx, dy), off = Math.abs(angW(Math.atan2(dy, dx) - A.gA)), lim = A.r - me.r - 0.05;
        if (d > lim && d < A.r + 0.6 && off > A.gap / 2 && d > 1e-4) { const k = lim / d; me.x = A.E.x + dx * k; me.y = A.E.y + dy * k; } }
      W.tension = Math.max(W.tension, sstep(0, A.tell, t) * (t < A.tell + 0.3 ? 1 : 0)); if (t < A.tell) W.antic = { k: sstep(A.tell - 0.6, A.tell, t) * 0.7, a: A.gA + PI };
      if (cross(A.tell)) { const d = Math.hypot(me.x - A.E.x, me.y - A.E.y); X.shake(lowFx() ? 4 : 8, 0.25); W.recoil = 1;
        impact('embrace', { k: 'disc', x: A.E.x, y: A.E.y, r: A.r }, { n: 20, th: 0 }); { const sh = { k: 'band', x: A.E.x, y: A.E.y, r0: A.r - 0.3, r1: A.r + 0.3, ga: A.gA, gap: A.gap }, pts = []; for (let i = 0; i < 12; i++) { const a = A.gA + A.gap / 2 + (i + 0.5) / 12 * (TAU - A.gap); pts.push({ x: A.E.x + Math.cos(a) * A.r, y: A.E.y + Math.sin(a) * A.r }); } trail('embrace', sh, pts, { h: 0.85 }); }
        if (!me.dead && d < A.r) { S.stat.sealed++; S.fx.push({ kind: 'shell', x: me.x, y: me.y, t: 0, life: 0.7 }); hurt(T.k, { tag: 'embrace' }); sfx('crack'); }
        else { S.stat.freed++; S.fx.push({ kind: 'free', x: A.E.x, y: A.E.y, t: 0, life: 0.6 }); sfx('sparkle'); }
        S.exposeT = Math.max(S.exposeT, T.expose); }
      return t >= A.dur; }
    if (A.kind === 'wave') { const T = TUNE.wave; if (t < A.tell) W.glow = Math.max(W.glow, t / A.tell);
      if (cross(A.tell)) { pulse(1); sfx('crash'); W.recoil = 1; }
      if (t < A.tell) { W.squeeze = Math.max(W.squeeze, sstep(A.tell - 0.5, A.tell, t)); W.antic = { k: sstep(A.tell - 0.5, A.tell, t) * 0.5, a: null }; }
      if (t >= A.tell) { A.prevR = A.r; A.r = (t - A.tell) * T.v;
        if (A.r > 1.2 && A.r < C.r) { const sh = { k: 'band', x: C.x, y: C.y, r0: A.r - T.thick / 2, r1: A.r + T.thick / 2, ga: A.ga, gap: A.gap }, pts = []; for (let i = 0; i < 4; i++) { const a = A.ga + A.gap / 2 + Math.random() * (TAU - A.gap); pts.push({ x: C.x + Math.cos(a) * A.r, y: C.y + Math.sin(a) * A.r }); } trail('wave', sh, pts, { h: 0.5 }); }
        if (!A.hit && !me.dead) { const d = Math.hypot(me.x - A.x, me.y - A.y), inGap = Math.abs(angW(Math.atan2(me.y - A.y, me.x - A.x) - A.ga)) < A.gap / 2 - me.r * 0.3 / Math.max(1, d);
          if (!inGap && d > 1.0 && A.r + T.thick / 2 >= d - me.r * 0.5 && A.prevR - T.thick / 2 <= d + me.r * 0.5) { A.hit = true; hurt(T.k, { tag: 'wave', ground: true }); } } }
      return t >= A.dur; }
    return true;
  }
  /* a sweep's swept collision: the angles the filament passed over this frame, along its length from the pivot */
  function sweepHit(A, pk, hk, ang) { if (A[hk] || S.me.dead) return; const me = S.me, T = TUNE.thread, d = Math.hypot(me.x - A.Pv.x, me.y - A.Pv.y), pa = Math.atan2(me.y - A.Pv.y, me.x - A.Pv.x), lo = Math.min(A[pk], ang), hi = Math.max(A[pk], ang), tol = (T.w / 2 + me.r * 0.6) / Math.max(1, d), da = angW(pa - (lo + hi) / 2), half = (hi - lo) / 2 + tol;
    if (d > 0.6 && d < A.L + me.r * 0.5 && Math.abs(da) <= half) { A[hk] = true; if (hurt(T.k, { tag: hk === 'hit' ? 'thread' : 'echo', ground: true }) > 0) { const ta = ang + A.side * PI / 2; me.push = { vx: Math.cos(ta) * 5, vy: Math.sin(ta) * 5, t: 0.16 }; } } }
  /* the thorn lash along a sweeping filament: points on the length it passed over this frame (inside the swept sector, the hitbox) */
  function lash(A, tag, a0, a1) { const T = TUNE.thread, sh = { k: 'sector', x: A.Pv.x, y: A.Pv.y, a0: A.a0, a1: A.a1, r0: 0.6, r1: A.L }, pts = [], n = calm() ? 1 : 2;
    for (let i = 0; i < n; i++) { const a = lerp(a0, a1, Math.random()), r = 0.9 + Math.random() * (A.L - 1.0), x = A.Pv.x + Math.cos(a) * r, y = A.Pv.y + Math.sin(a) * r; if (Math.hypot(x - S.C.x, y - S.C.y) < S.C.r + 0.3) pts.push({ x, y }); }
    if (pts.length) trail(tag, sh, pts, { h: 0.55 }); }
  function abortActs() { for (const A of S.acts) A.dead = true; S.acts.length = 0; S.idleT = Math.max(S.idleT, 1.0); }

  /* ---- its effects' clocks ---- */
  function fxTick(dt) { for (let i = S.fx.length - 1; i >= 0; i--) { const f = S.fx[i]; f.t += dt; if (f.t >= f.life) S.fx.splice(i, 1); } }

  /* ---- the pose for the model: eased to what the attacks want ---- */
  const poseNow = () => Object.assign({}, S.pose, { t: S.bt, tent: S.tent.map(a => ({ k: a.k, q: a.q, mode: a.mode, out: a.out, hgt: a.hgt, glow: a.glow })) });
  function poseTick(dt) {
    const P = S.pose, W = S.want, e = k => Math.min(1, dt * k);
    P.t = S.bt; P.eye += (W.eye - P.eye) * e(2); P.glow += (W.glow - P.glow) * e(4); P.wing += (W.wing - P.wing) * e(1.5);
    if (W.look) P.look = P.look ? [lerp(P.look[0], W.look[0], e(3)), lerp(P.look[1], W.look[1], e(3)), lerp(P.look[2], W.look[2], e(3))] : W.look.slice();
    P.beat = Math.max(0, P.beat - dt * 1.8); if (P.beatU >= 0) { P.beatU += dt * 1.6; if (P.beatU > 1.1) P.beatU = -1; }
    if (W.yaw != null) P.ribYaw += angW(W.yaw - P.ribYaw) * e(5);
    for (let k = 0; k < 4; k++) { const want = S.phase >= 4 ? 1 : W.rib; P.ribOpen[k] += (want - P.ribOpen[k]) * e(want > P.ribOpen[k] ? W.ribK : 2.2); }
    P.crack += ((S.phase >= 4 ? 1 : 0) - P.crack) * e(1.2); P.flash = S.m.flash; P.flower = S.flower;
    P.thread = W.thread ? Object.assign({}, W.thread) : null;
    for (const a of S.tent) { if (a.wantQ) { a.q = a.wantQ; a.mode = a.wantMode; a.out = a.wantOut; a.hgt = a.wantHgt; } a.k = a.snap ? a.k + (a.wantK - a.k) * e(14) : a.k + (a.wantK - a.k) * e(a.wantK > a.k ? 5 : 3); if (a.k < 0.002 && !a.wantQ) a.k = 0; a.glow += (a.wantGlow - a.glow) * e(5); }
    P.tent = S.tent;
    weight(dt);
  }
  /* (R13 XO3) its weight between and through its attacks: a spring on the whole body (model units): the weight shifted toward the pet
     and drifting unevenly, pulled back (and drawn in) before a blow, thrown after it and settling; the wings' shiver and the vines'
     tension; the crimson thread from the companion's bead to the pet (slack; drawn taut through the crossing) */
  function weight(dt) { const P = S.pose, W = S.want, SP = S.spring, cm = calm() ? 0.5 : 1, fight = S.mode === 'fight', bt = S.bt, e = k => Math.min(1, dt * k);
    const tg = [0, 0, 0];
    if (fight && W.look) { const L = W.look, d = Math.hypot(L[0], L[1]) || 1, f = Math.min(1, d / 5); tg[0] += L[0] / d * 0.3 * f; tg[1] += L[1] / d * 0.22 * f; }
    tg[0] += (0.2 * Math.sin(bt * 0.53) + 0.09 * Math.sin(bt * 1.37 + 1)) * cm; tg[1] += (0.14 * Math.sin(bt * 0.41 + 1) + 0.06 * Math.sin(bt * 1.13)) * cm; tg[2] += (0.09 * Math.sin(bt * 0.71 + 2)) * cm;
    const an = W.antic; if (an && an.k > 0) { let dx = 0, dy = 0; if (an.a != null) { const o = outM(an.a), l = Math.hypot(o[0], o[1]) || 1; dx = o[0] / l; dy = o[1] / l; } tg[0] -= dx * 0.7 * an.k; tg[1] -= dy * 0.5 * an.k; tg[2] += (an.a != null ? 0.35 : -0.25) * an.k; S.lastAnt = { dx, dy }; }
    if (W.recoil > 0) { const d = S.lastAnt || { dx: 0, dy: 0 }; SP.v[0] += d.dx * 2.6 * W.recoil * cm; SP.v[1] += d.dy * 2.0 * W.recoil * cm; SP.v[2] -= 1.6 * W.recoil * cm; }
    // (an underdamped spring, a few sub-steps: the weight overshoots a little and settles)
    const n = Math.max(1, Math.ceil(dt / 0.02)), h = dt / n, K = 13, D = 4.0;
    for (let s = 0; s < n; s++) for (let i = 0; i < 3; i++) { const a = (tg[i] - SP.p[i]) * K - SP.v[i] * D; SP.v[i] += a * h; SP.p[i] += SP.v[i] * h; }
    P.sway = SP.p.slice(); P.swayV = SP.v.slice(); P.lean = [SP.v[0] * 0.05 + SP.p[0] * 0.15, SP.v[1] * 0.05 + SP.p[1] * 0.12];
    P.squeeze = (P.squeeze || 0) + ((W.squeeze || 0) - (P.squeeze || 0)) * e(W.squeeze > (P.squeeze || 0) ? 9 : 4);
    P.ribRaise = (P.ribRaise || 0) + ((W.ribRaise || 0) - (P.ribRaise || 0)) * e(W.ribRaise > (P.ribRaise || 0) ? 6 : 10);
    const tr = S.flip ? 1 : W.tremor || 0, tn = S.flip ? 1 : W.tension || 0; P.tremor = (P.tremor || 0) + (tr - (P.tremor || 0)) * e(4); P.tension = (P.tension || 0) + (tn - (P.tension || 0)) * e(tn > (P.tension || 0) ? 6 : 2.5);
    // the crimson thread: to the pet's chest wherever it stands or flies (its height along its own surface's up, as the pet is drawn)
    const me = S.me, cp = S.comp, on = (fight || (S.mode === 'intro' && cp.state === 'bead')) && !me.dead && cp.state === 'bead';
    let taut = 0, k = 0; if (on) { k = 1; const F = S.flip; if (F) { const t1 = F.pull, t2 = t1 + F.fly; taut = F.t < t2 ? sstep(0, t1 * 0.8, F.t) : 1 - sstep(t2, t2 + F.rollT * 0.8, F.t); } }
    P.pull = taut;
    const L0 = P.petLink || (P.petLink = { p: [0, 0, 0], k: 0, taut: 0 }); L0.k += (k - L0.k) * e(3); L0.taut += (taut - L0.taut) * e(taut > L0.taut ? 12 : 3);
    if (L0.k > 0.01) { const mod = S.modRef, a = S.flip && S.flip.surf != null ? S.flip.surf : (mod && typeof mod.petSurf === 'function' ? mod.petSurf() || 0 : 0), r = roll(), z = (me.z || 0) + 0.45, b = toM(me.x, me.y, 0);
      L0.p = [b[0] + Math.sin(a - r) * z, b[1], Math.cos(a - r) * z / ZKV]; } }

  /* ================= (R13 XO3) the blows made visible: pollen and thorns at each hitbox (docs/RIFT13-BRIEF-3.md 4) =================
     Every blow keeps its warning, then the body's anticipation (pulled back, the ribs raised, the pearl drawn in), the motion, the
     impact laid on the very shape the damage test used (luminous pollen bursting from it, thorns lashing up from the petals inside
     it; a sweep leaves its trail of thorns where the filament passed), then the recovery (the body thrown after the blow, settling;
     the thorns sinking back, the pollen drifting down). Positions are the world's; "up" is the screen's up under the camera's roll,
     so the same effects stand right on the upper flower (a ceiling). Two fixed pools (particles, thorn spikes), no allocation. */
  const PF_N = 240, PF = { x: new Float32Array(PF_N), y: new Float32Array(PF_N), z: new Float32Array(PF_N), vx: new Float32Array(PF_N), vy: new Float32Array(PF_N), vz: new Float32Array(PF_N), life: new Float32Array(PF_N), max: new Float32Array(PF_N), s: new Float32Array(PF_N), k: new Uint8Array(PF_N), cur: 0 };
  const TH_N = 120, TH = { x: new Float32Array(TH_N), y: new Float32Array(TH_N), h: new Float32Array(TH_N), a: new Float32Array(TH_N), life: new Float32Array(TH_N), max: new Float32Array(TH_N), cur: 0 };
  const ZKV = 0.695;   // (the model view's height on the screen a tile: what the effects' heights use)
  function pfReset() { PF.life.fill(0); TH.life.fill(0); PF.cur = TH.cur = 0; }
  function pf(k, x, y, z, vx, vy, vz, life, s) { const i = PF.cur; PF.cur = (i + 1) % PF_N; PF.k[i] = k; PF.x[i] = x; PF.y[i] = y; PF.z[i] = z; PF.vx[i] = vx; PF.vy[i] = vy; PF.vz[i] = vz; PF.life[i] = PF.max[i] = life; PF.s[i] = s; }
  function thorn(x, y, h, life) { const i = TH.cur; TH.cur = (i + 1) % TH_N; TH.x[i] = x; TH.y[i] = y; TH.h[i] = h; TH.a[i] = (Math.random() - 0.5) * 0.7; TH.life[i] = TH.max[i] = life; }
  function pfTick(dt) { for (let i = 0; i < PF_N; i++) { if (PF.life[i] <= 0) continue; PF.life[i] -= dt; const k = PF.k[i];
      PF.x[i] += PF.vx[i] * dt; PF.y[i] += PF.vy[i] * dt; PF.z[i] += PF.vz[i] * dt;
      if (k === 0) { PF.vz[i] = PF.vz[i] * (1 - dt * 1.6) - 0.35 * dt; PF.vx[i] *= 1 - dt * 1.2; PF.vy[i] *= 1 - dt * 1.2; }   // pollen: thrown up, hanging, drifting down
      else { PF.vz[i] -= 14 * dt; if (PF.z[i] < 0) { PF.z[i] = 0; PF.vz[i] *= -0.3; PF.vx[i] *= 0.5; PF.vy[i] *= 0.5; } } }   // a thorn's splinter: thrown and falling
    for (let i = 0; i < TH_N; i++) if (TH.life[i] > 0) TH.life[i] -= dt; }
  // the hitboxes' shapes (the same geometry the blows test): disc, ring, cone (from r0), sector (a0..a1, r0..r1), band (a ring with a gap), part (the parting halves at s)
  function inShape(sh, x, y) { const dx = x - sh.x, dy = y - sh.y, d = Math.hypot(dx, dy), an = Math.atan2(dy, dx);
    if (sh.k === 'disc') return d <= sh.r + 1e-6;
    if (sh.k === 'ring') return d >= sh.r0 - 1e-6 && d <= sh.r1 + 1e-6;
    if (sh.k === 'cone') return d >= (sh.r0 || 0) - 1e-6 && d <= sh.len + 1e-6 && Math.abs(angW(an - sh.a)) <= sh.spread + 1e-6;
    if (sh.k === 'sector') { const lo = Math.min(sh.a0, sh.a1), hi = Math.max(sh.a0, sh.a1); return d >= sh.r0 - 1e-6 && d <= sh.r1 + 1e-6 && Math.abs(angW(an - (lo + hi) / 2)) <= (hi - lo) / 2 + 1e-6; }
    if (sh.k === 'band') return d >= sh.r0 - 1e-6 && d <= sh.r1 + 1e-6 && Math.abs(angW(an - sh.ga)) >= sh.gap / 2 - 1e-6;
    if (sh.k === 'part') { const pu = -dx * sh.ny + dy * sh.nx, pn = dx * sh.nx + dy * sh.ny; if (Math.abs(pu) > sh.rho + 1e-6) return false; const arcN = sh.rho * Math.sqrt(Math.max(0, 1 - Math.pow(pu / sh.rho, 2))); return Math.abs(Math.abs(pn) - (sh.s + arcN)) <= sh.th + 1e-6; }
    return false; }
  function sampleIn(sh) { const R = Math.random;
    if (sh.k === 'part') { const pu = (R() * 2 - 1) * sh.rho, arcN = sh.rho * Math.sqrt(Math.max(0, 1 - Math.pow(pu / sh.rho, 2))), sg = R() < 0.5 ? -1 : 1, pn = sg * (sh.s + arcN + (R() * 2 - 1) * sh.th * 0.8); return { x: sh.x - sh.ny * pu + sh.nx * pn, y: sh.y + sh.nx * pu + sh.ny * pn }; }
    let r0 = 0, r1 = 1, a = R() * TAU;
    if (sh.k === 'disc') r1 = sh.r; else if (sh.k === 'ring' || sh.k === 'band') { r0 = sh.r0; r1 = sh.r1; if (sh.k === 'band') a = sh.ga + sh.gap / 2 + R() * (TAU - sh.gap); }
    else if (sh.k === 'cone') { r0 = sh.r0 || 0; r1 = sh.len; a = sh.a + (R() * 2 - 1) * sh.spread; }
    else if (sh.k === 'sector') { r0 = sh.r0; r1 = sh.r1; a = lerp(sh.a0, sh.a1, R()); }
    const r = Math.sqrt(lerp(r0 * r0, r1 * r1, R())) * 0.999; return { x: sh.x + Math.cos(a) * r, y: sh.y + Math.sin(a) * r }; }
  const q = () => (calm() ? 0.45 : lowFx() ? 0.6 : 1);
  function impStat(tag, tot, ins) { const I = S.stat.impacts || (S.stat.impacts = {}), o = I[tag] || (I[tag] = { n: 0, inside: 1, at: [] }); o.inside = (o.inside * o.n + ins) / Math.max(1, o.n + tot); o.n += tot; if (o.at.length < 4) o.at.push(+S.ft.toFixed(2)); }
  /* a blow lands on its hitbox: a bloom of light over the shape, pollen thrown up inside it, thorns lashing up from the petals in it */
  function impact(tag, sh, o) { o = o || {}; const k = q(), n = Math.round((o.n == null ? 18 : o.n) * k), m = Math.round((o.th == null ? 9 : o.th) * k); let ins = 0;
    for (let i = 0; i < n; i++) { const p = sampleIn(sh); if (inShape(sh, p.x, p.y)) ins++; pf(0, p.x, p.y, 0.05, (Math.random() - 0.5) * 1.2, (Math.random() - 0.5) * 1.2, 1.6 + Math.random() * 2.4, 0.9 + Math.random() * 0.7, 0.16 + Math.random() * 0.14); }
    for (let i = 0; i < m; i++) { const p = sampleIn(sh); if (inShape(sh, p.x, p.y)) ins++; thorn(p.x, p.y, (o.h || 0.62) * (0.7 + Math.random() * 0.6), 0.8 + Math.random() * 0.25);
      if (i % 2 === 0) pf(1, p.x, p.y, 0.2, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3, 3 + Math.random() * 2.5, 0.7, 0.2); }
    impStat(tag, n + m, ins); const pts = []; for (let i = 0; i < 5; i++) pts.push(sampleIn(sh));
    S.fx.push({ kind: 'imp', sh, pts, t: 0, life: o.life || 0.45, col: o.col || COL.honeyHi }); }
  /* a moving blow's trail (the filament, the halves, the wave's front): thorns and pollen at points on it this frame */
  function trail(tag, sh, pts, o) { o = o || {}; let ins = 0; const k = q();
    for (const p of pts) { if (inShape(sh, p.x, p.y)) ins++; if (Math.random() < 0.6 * k) thorn(p.x, p.y, (o.h || 0.5) * (0.7 + Math.random() * 0.6), 0.7 + Math.random() * 0.2); if (Math.random() < 0.8 * k) pf(0, p.x, p.y, 0.08, (Math.random() - 0.5) * 1.4, (Math.random() - 0.5) * 1.4, 1.2 + Math.random() * 2, 0.7 + Math.random() * 0.5, 0.14 + Math.random() * 0.1); }
    impStat(tag, pts.length, ins); }
  const upV = () => { const r = roll(); return [Math.sin(r), -Math.cos(r)]; };

  /* ================= (R13 XO3) the pollen pearls: recurring waves of dodgeable energy balls between its attacks (BRIEF-3 6) =================
     Four patterns, a different one each cast (never the same twice running), each randomised within fair limits: a rotating spiral
     (two to four arms turning one way or the other: an unswept wedge always stays), staggered fans (volleys aimed at the pet, each
     offset half a step), expanding rings with gaps (the gaps turning ring to ring) and crossing waves (two walls of pearls from two
     points of the rim, a lane open in each, drifting row to row). Directions, spacing, speed and rhythm are drawn fresh each cast.
     The whole cast is planned before it fires: its pearls' paths are known (straight lines, closed form), so the cast is checked on a
     grid of the bed in time steps for a route a pet walking at four fifths of its speed can take from where it stands, past every
     pearl and every hazard already active (the attacks' own blows at their own times), staying on the petals and off the pearl's
     foot; a cast without one is redrawn (or eased: fewer arms, wider gaps), else not cast. Each volley's firing direction is drawn
     on the petals before it fires (rays with arrowheads, the ring with its gaps in mint, the wall with its open lane). The waves
     run on the combat clock: held by the game's pauses, none in a transition (the intro, the crossing between the flowers, the
     fall); the pearls in flight are cleared when a phase or the encounter ends (or the pet falls). One fixed pool of pearls, drawn
     in one batch on the GPU painter (a sprite each without it). A pearl's blow: 0.4 of its unit blow (a Thornwing Fae's x 1.5), at
     most three a cast, one at a time. */
  const OB_N = 200, OB = { x0: new Float32Array(OB_N), y0: new Float32Array(OB_N), a: new Float32Array(OB_N), v: new Float32Array(OB_N), acc: new Float32Array(OB_N), t0: new Float32Array(OB_N), st: new Uint8Array(OB_N), pop: new Float32Array(OB_N), col: new Uint8Array(OB_N), x: new Float32Array(OB_N), y: new Float32Array(OB_N) };
  const OT = { r: 0.24, k: 0.4, cap: 3, cool: 0.6, petV: 3.6, cs: 0.36, dt: 0.14, hitR: 0.5, every: [8.5, 7.5, 7.0, 6.5], first: 4.5 };
  const PATS = ['spiral', 'fan', 'ring', 'cross'], OCOL = { spiral: 0, fan: 1, ring: 2, cross: 3 }, OHEX = ['#FFC24A', '#FF7AB8', '#FFF2D8', '#7FF0C0'];
  function obReset() { OB.st.fill(0); }
  function orbsNew() { return { cast: null, live: 0, n: 0, hits: 0, last: null, hist: [], next: OT.first, ct: 0, cool: 0, fails: 0 }; }
  // a cast's shots: [t0, x0, y0, a, v, acc] each, on the cast's clock; its telegraphs; its end (every pearl off the bed)
  function genCast(pat, ctx, ease) { const R = Math.random, C = S.C, rad = C.r, ph = S.phase, vk = [1, 1.05, 1.1, 1.15][ph - 1] || 1, sh = [], tels = [], e = ease || 0;
    const add = (t0, x0, y0, a, v, acc) => { if (sh.length / 6 < OB_N - 8) sh.push(t0, x0, y0, a, v, acc || 0); };
    const tele = 0.95 + R() * 0.25, o0 = 1.75; let dir = 1, vv = 0;
    if (pat === 'spiral') { let K = 2 + (R() < 0.55 ? 1 : 0) + (ph >= 3 && R() < 0.5 ? 1 : 0) - e; K = Math.max(2, K); dir = R() < 0.5 ? -1 : 1; const w = (0.7 + R() * 0.45) * dir, dtE = 0.2 + R() * 0.06;
      let D = 1.9 + R() * 0.7; const maxSw = TAU - 1.5 - 0.3 * e; if (K * Math.abs(w) * D > maxSw) D = maxSw / (K * Math.abs(w));
      vv = (3.5 + R() * 0.9) * vk; const a0 = R() * TAU, acc = R() * 0.6; const rays = [];
      for (let t = 0; t <= D + 1e-6; t += dtE) for (let i = 0; i < K; i++) { const a = a0 + w * t + i * TAU / K; add(tele + t, C.x + Math.cos(a) * o0, C.y + Math.sin(a) * o0, a, vv, acc); }
      for (let i = 0; i < K; i++) rays.push(a0 + i * TAU / K);
      tels.push({ kind: 'rays', t1: tele, lead: tele, x: C.x, y: C.y, r0: o0, angs: rays, spin: w, sweep: w * D }); }
    else if (pat === 'fan') { const V = 3 + (R() < 0.5 ? 1 : 0) + (ph >= 3 ? 1 : 0) - e, m = Math.max(4, 5 + Math.floor(R() * 3) - e), spr = 0.85 + R() * 0.35, gapT = 0.42 + R() * 0.18, aim = ctx.pa + (R() * 2 - 1) * 0.3;
      vv = (4.1 + R() * 1.0) * vk; const step = spr / (m - 1); dir = R() < 0.5 ? -1 : 1;
      for (let j = 0; j < V; j++) { const off = (j % 2 ? 0.5 : 0) * step * dir + (j % 2 ? 0 : 0), t1 = tele + j * gapT, angs = [], drift = dir * j * 0.06;
        for (let i = 0; i < m - (j % 2 ? 1 : 0); i++) { const a = aim - spr / 2 + i * step + off + drift; angs.push(a); add(t1, C.x + Math.cos(a) * o0, C.y + Math.sin(a) * o0, a, vv, 0.5); }
        tels.push({ kind: 'rays', t1, lead: j ? 0.42 : tele, x: C.x, y: C.y, r0: o0, angs }); } }
    else if (pat === 'ring') { const V = 3 + (R() < 0.5 ? 1 : 0), N = 20 + Math.floor(R() * 6), G = ph >= 2 && R() < 0.5 ? 2 : 1, gw = (0.95 + R() * 0.2 + 0.15 * e), gapT = 0.7 + R() * 0.15;
      dir = R() < 0.5 ? -1 : 1; const dl = (0.32 + R() * 0.26) * dir * (1 - 0.3 * e); let g0 = ctx.pa + (R() * 2 - 1) * 1.2; vv = (3.2 + R() * 0.7) * vk;
      for (let j = 0; j < V; j++) { const t1 = tele + j * gapT, gaps = []; for (let k = 0; k < G; k++) gaps.push(g0 + k * PI);
        for (let i = 0; i < N; i++) { const a = i / N * TAU + j * 0.13; if (gaps.some(g => Math.abs(angW(a - g)) < gw / 2)) continue; add(t1, C.x + Math.cos(a) * o0, C.y + Math.sin(a) * o0, a, vv, 0.3); }
        tels.push({ kind: 'ring', t1, lead: j ? 0.5 : tele, x: C.x, y: C.y, r: o0 + 1.5, gaps, gw, R: rad }); g0 += dl; } }
    else { // cross: two walls from two points of the rim
      const al = R() * TAU, be = al + (R() < 0.5 ? -1 : 1) * (1.75 + R() * 0.55), rows = 3 + (R() < 0.45 ? 1 : 0), sp = 1.05 + R() * 0.2 + 0.15 * e, gapT = 0.5 + R() * 0.2; vv = (2.9 + R() * 0.8) * vk;
      const J = Math.ceil((2 * rad + 1.5) / sp) | 1; dir = R() < 0.5 ? -1 : 1;
      for (const [w, ea] of [[0, al], [1, be]]) { const ex = C.x + Math.cos(ea) * (rad + 0.4), ey = C.y + Math.sin(ea) * (rad + 0.4), da = ea + PI + (R() * 2 - 1) * 0.2, px = -Math.sin(da), py = Math.cos(da); let gj = Math.floor(R() * (J - 4)) + 2;
        for (let j = 0; j < rows; j++) { const t1 = tele + j * gapT + w * gapT * 0.5, gl = [gj, gj + 1]; let x0w = null, x1w = null;
          for (let i = 0; i < J; i++) { if (gl.includes(i)) continue; const o = (i - (J - 1) / 2) * sp, x = ex + px * o, y = ey + py * o;
            // (only pearls whose line crosses the bed)
            const cx = C.x - x, cy = C.y - y, al2 = cx * Math.cos(da) + cy * Math.sin(da), pd = Math.abs(-cx * Math.sin(da) + cy * Math.cos(da)); if (pd > rad + 0.2 || al2 < 0) continue;
            add(t1, x, y, da, vv, 0); if (x0w == null) x0w = [x, y]; x1w = [x, y]; }
          const go = (gj + 0.5 - (J - 1) / 2) * sp; tels.push({ kind: 'wall', t1, lead: j ? 0.48 : tele, x: ex, y: ey, a: da, px, py, half: (J - 1) / 2 * sp, gap: [ex + px * go, ey + py * go], gw: sp * 2, span: 2 * rad + 0.8, first: !j });
          gj = Math.max(1, Math.min(J - 3, gj + (R() < 0.5 ? -1 : 1) * (1 + (R() < 0.3 ? 1 : 0)))); } } }
    const n = sh.length / 6; let end = 0; for (let i = 0; i < n; i++) { const t0 = sh[i * 6], v = sh[i * 6 + 4], acc = sh[i * 6 + 5], x0 = sh[i * 6 + 1] - C.x, y0 = sh[i * 6 + 2] - C.y, a = sh[i * 6 + 3];
      // the time it leaves the bed (radius + 0.9): s along its line where |p| = R'
      const b = x0 * Math.cos(a) + y0 * Math.sin(a), c0 = x0 * x0 + y0 * y0 - Math.pow(rad + 0.9, 2), sOut = -b + Math.sqrt(Math.max(0, b * b - c0)), tOut = acc > 1e-4 ? (-v + Math.sqrt(v * v + 2 * acc * sOut)) / acc : sOut / v; end = Math.max(end, t0 + tOut); }
    return { pat, tele, sh: new Float32Array(sh), n, tels, end, dir, v: +vv.toFixed(2), ease: e }; }
  const shotAt = (W, i, tau, o) => { const s = W.sh, k = i * 6, tt = tau - s[k]; if (tt < 0) return false; const d = s[k + 4] * tt + 0.5 * s[k + 5] * tt * tt; o[0] = s[k + 1] + Math.cos(s[k + 3]) * d; o[1] = s[k + 2] + Math.sin(s[k + 3]) * d; return true; };
  /* the hazards already active (its attacks in progress): would a blow land on (x, y) at the act's own time tA? (its strike's moment, a little either side) */
  function actDanger(A, x, y, tA) { const C = S.C, m = 0.6, near = (t1) => Math.abs(tA - t1) <= 0.18;
    if (A.kind === 'beats') { const d = Math.hypot(x - A.x, y - A.y); return (near(A.tell) && d < A.rin + m) || (near(A.tell + A.gap) && d > A.rin - m); }
    if (A.kind === 'arms') { if (!near(A.tell)) return false; const d = Math.hypot(x - C.x, y - C.y); return d > 0.8 && d < A.len + m && Math.abs(angW(Math.atan2(y - C.y, x - C.x) - A.a)) < A.spread + 0.15 + m / Math.max(1, d); }
    if (A.kind === 'longing') return near(A.strike) && A.marks.some(mk => Math.hypot(x - mk.x, y - mk.y) < A.r + m);
    if (A.kind === 'embrace') return near(A.tell) && Math.hypot(x - A.E.x, y - A.E.y) < A.r + m;
    if (A.kind === 'thread') { const T = TUNE.thread; for (const s0 of [A.eo ? -1 : A.sw0, A.swE]) { if (s0 < 0 || tA < s0 - 0.1 || tA > s0 + T.sweep + 0.1) continue; const u = cl((tA - s0) / T.sweep), ang = lerp(A.a0, A.a1, eio(u)), d = Math.hypot(x - A.Pv.x, y - A.Pv.y); if (d < A.L + m && Math.abs(angW(Math.atan2(y - A.Pv.y, x - A.Pv.x) - ang)) < 0.35 + m / Math.max(1, d)) return true; } return false; }
    if (A.kind === 'wave') { if (tA < A.tell) return false; const r = (tA - A.tell) * TUNE.wave.v, d = Math.hypot(x - C.x, y - C.y); return Math.abs(d - r) < TUNE.wave.thick / 2 + m && Math.abs(angW(Math.atan2(y - C.y, x - C.x) - A.ga)) > A.gap / 2 - 0.1; }
    if (A.kind === 'parting') { if (tA < A.tell) return false; return inShape({ k: 'part', x: C.x, y: C.y, nx: A.nx, ny: A.ny, rho: A.rho, s: (tA - A.tell) * TUNE.parting.v, th: TUNE.parting.thick / 2 + m }, x, y); }
    return false; }
  /* the dodge route: a grid of the bed in time steps; the pet's reach from where it stands, past every pearl and hazard */
  let VG = null;
  function validate(W) { const C = S.C, me = S.me, cs = OT.cs, dt = OT.dt, rad = C.r, N = Math.ceil((2 * rad + 1) / cs), gx0 = C.x - rad - 0.5, gy0 = C.y - rad - 0.5, NN = N * N, steps = Math.min(90, Math.ceil(W.end / dt) + 2);
    if (!VG || VG.NN !== NN || VG.steps < steps) VG = { NN, steps: Math.max(steps, 40), walk: new Uint8Array(NN), dan: new Uint8Array(NN * Math.max(steps, 40)), reach: new Int32Array(NN * Math.max(steps, 40)) };
    const walk = VG.walk, dan = VG.dan, par = VG.reach; dan.fill(0, 0, NN * steps); par.fill(-1, 0, NN * steps);
    const rIn = rad - 0.45, rCore = TUNE.core + 0.05;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = gx0 + (i + 0.5) * cs, y = gy0 + (j + 0.5) * cs, d = Math.hypot(x - C.x, y - C.y); walk[j * N + i] = d <= rIn && d >= rCore ? 1 : 0; }
    // the pearls: each one's path over each step's window, every cell within the clearance marked
    const clr = OT.hitR + 0.25 + 0.15, cr = Math.ceil(clr / cs), P2 = [0, 0];
    for (let s = 0; s < W.n; s++) { const t0 = W.sh[s * 6], ca = Math.cos(W.sh[s * 6 + 3]), sa = Math.sin(W.sh[s * 6 + 3]); for (let n = Math.max(0, Math.floor((t0 - dt) / dt)); n < steps; n++) { let gone = false;
        for (let h = -2; h <= 2; h++) { const tau = n * dt + h * dt * 0.25; if (!shotAt(W, s, tau, P2)) continue; const dx = P2[0] - C.x, dy = P2[1] - C.y; if (dx * dx + dy * dy > (rad + 1.2) * (rad + 1.2)) { if (dx * ca + dy * sa > 0) gone = true; continue; }
          const ci = Math.floor((P2[0] - gx0) / cs), cj = Math.floor((P2[1] - gy0) / cs);
          for (let jj = cj - cr; jj <= cj + cr; jj++) { if (jj < 0 || jj >= N) continue; for (let ii = ci - cr; ii <= ci + cr; ii++) { if (ii < 0 || ii >= N) continue; const x = gx0 + (ii + 0.5) * cs - P2[0], y = gy0 + (jj + 0.5) * cs - P2[1]; if (x * x + y * y <= clr * clr) dan[n * NN + jj * N + ii] = 1; } } }
        if (gone) break; } }
    // the hazards already active, at their own times
    let hz = 0; if (S.acts.length) for (let n = 0; n < steps; n++) for (let c = 0; c < NN; c++) { if (!walk[c] || dan[n * NN + c]) continue; const x = gx0 + (c % N + 0.5) * cs, y = gy0 + (Math.floor(c / N) + 0.5) * cs;
      for (const A of S.acts) if (!A.dead && actDanger(A, x, y, A.t + n * dt)) { dan[n * NN + c] = 2; hz++; break; } }
    // the reach, step by step (eight neighbours: a diagonal step is the pet's four fifths of a stride)
    let si = Math.floor((me.x - gx0) / cs), sj = Math.floor((me.y - gy0) / cs); si = Math.max(0, Math.min(N - 1, si)); sj = Math.max(0, Math.min(N - 1, sj)); let st0 = sj * N + si;
    if (!walk[st0]) { let bd = 1e9; for (let c = 0; c < NN; c++) if (walk[c]) { const d = Math.hypot(c % N - si, Math.floor(c / N) - sj); if (d < bd) { bd = d; st0 = c; } } }
    if (dan[st0]) return null; par[st0] = st0; let lastN = 0, cnt = 1;
    for (let n = 1; n < steps && cnt; n++) { cnt = 0; const o0 = (n - 1) * NN, o1 = n * NN;
      for (let c = 0; c < NN; c++) { if (par[o0 + c] < 0) continue; const ci = c % N, cj = (c - ci) / N;
        for (let dj = -1; dj <= 1; dj++) { const j2 = cj + dj; if (j2 < 0 || j2 >= N) continue; for (let di = -1; di <= 1; di++) { const i2 = ci + di; if (i2 < 0 || i2 >= N) continue; const c2 = j2 * N + i2; if (!walk[c2] || dan[o1 + c2] || par[o1 + c2] >= 0) continue; par[o1 + c2] = c; cnt++; } } }
      if (cnt) lastN = n; }
    if (lastN < steps - 1) return null;
    // the route: back from the reachable cell at the end nearest where the pet stands
    let best = -1, bd = 1e9; const o1 = (steps - 1) * NN; for (let c = 0; c < NN; c++) if (par[o1 + c] >= 0) { const d = Math.hypot(c % N - si, Math.floor(c / N) - sj); if (d < bd) { bd = d; best = c; } }
    const route = new Float32Array(steps * 2); let c = best, inHz = 0;
    for (let n = steps - 1; n >= 0; n--) { route[n * 2] = gx0 + (c % N + 0.5) * cs; route[n * 2 + 1] = gy0 + (Math.floor(c / N) + 0.5) * cs; c = par[n * NN + c]; }
    // (the route's clearance from the pearls, and from the hazards at their times: reported)
    let clear = 9; for (let n = 0; n < steps; n++) { const x = route[n * 2], y = route[n * 2 + 1]; for (let s = 0; s < W.n; s += 1) { if (!shotAt(W, s, n * dt, P2)) continue; const d = Math.hypot(P2[0] - x, P2[1] - y); if (d < clear) clear = d; }
      for (const A of S.acts) if (!A.dead && actDanger(A, x, y, A.t + n * dt)) inHz++; }
    return { route, steps, dt, clear: +clear.toFixed(2), hz, inHz }; }
  /* a cast: the pattern drawn (never the last one), checked, redrawn or eased until it leaves a route */
  function orbCast(force) { const O = S.orbs, me = S.me, C = S.C, pa = Math.atan2(me.y - C.y, me.x - C.x), pd = Math.hypot(me.x - C.x, me.y - C.y);
    // the least-recently-cast patterns are tried first (ties shuffled), so all four keep coming round even when one often has no route
    const recent = p => { const h = O.hist; for (let i = h.length - 1, k = 0; i >= 0; i--, k++) if (h[i] === p) return k; return 99; };
    const avail = PATS.filter(p => p !== O.last).map(p => [p, recent(p) + Math.random() * 0.9]), order = avail.sort((a, b) => b[1] - a[1]).map(a => a[0]), ms0 = typeof performance !== 'undefined' ? performance.now() : 0; let W = null, V = null, tries = 0;
    for (const pat of order) { for (let e = 0; e < 3 && !V; e++) for (let k = 0; k < 2 && !V; k++) { tries++; W = genCast(pat, { pa, pd }, e); V = validate(W); } if (V) break; }
    if (!V) { O.fails++; O.next = 2.0; return null; }
    W.ms = (typeof performance !== 'undefined' ? performance.now() : 0) - ms0; O.msMax = Math.max(O.msMax || 0, W.ms);
    W.route = V.route; W.steps = V.steps; W.rdt = V.dt; W.clear = V.clear; W.tries = tries; W.hz = V.hz; W.inHz = V.inHz; W.t = 0; W.fired = 0; W.hits = 0; W.order = new Uint16Array(W.n);
    { const idx = []; for (let i = 0; i < W.n; i++) idx.push(i); idx.sort((a, b) => W.sh[a * 6] - W.sh[b * 6]); W.order.set(idx); }
    O.cast = W; O.last = W.pat; O.n++; O.hist.push(W.pat); if (O.hist.length > 24) O.hist.shift(); O.ct = 0;
    sfx('hum'); note(660, 0.16, 'sine', 0.035); note(990, 0.2, 'sine', 0.03, null, 0.12);
    S.want.antic = { k: 0.6, a: pa }; S.fx.push({ kind: 'gather', t: 0, life: W.tele, col: OHEX[OCOL[W.pat]] });
    return W; }
  function orbClear(pop) { const O = S && S.orbs; if (!O) return; for (let i = 0; i < OB_N; i++) { if (OB.st[i] === 2 && pop) { OB.st[i] = 3; OB.pop[i] = 0.3; pf(0, OB.x[i], OB.y[i], 0.45, 0, 0, 0.6, 0.6, 0.16); } else if (OB.st[i] !== 3 || !pop) OB.st[i] = 0; } O.cast = null; O.live = 0; }
  /* the waves' clock (combat time: held in the pauses and transitions), the pearls fired and flown, their blows */
  function orbTick(da, dt) { const O = S.orbs; if (!O) return; const me = S.me, C = S.C;
    for (let i = 0; i < OB_N; i++) if (OB.st[i] === 3) { OB.pop[i] -= dt; if (OB.pop[i] <= 0) OB.st[i] = 0; }
    if (da <= 0) return; O.cool = Math.max(0, O.cool - da); const W = O.cast; if (!W) { O.live = 0; return; }
    O.ct += da; W.t = O.ct; const ct = O.ct, P2 = [0, 0];
    if (ct < W.tele) { const u = sstep(0, W.tele, ct); S.want.antic = { k: u * 0.45, a: null }; S.want.glow = Math.max(S.want.glow, u * 0.6); S.want.tremor = Math.max(S.want.tremor, u * 0.5); }
    // fire what is due (the pool's free slots)
    while (W.fired < W.n && W.sh[W.order[W.fired] * 6] <= ct) { const s = W.order[W.fired++]; let j = -1; for (let i = 0; i < OB_N; i++) if (OB.st[i] === 0) { j = i; break; } if (j < 0) continue;
      const k = s * 6; OB.t0[j] = W.sh[k]; OB.x0[j] = W.sh[k + 1]; OB.y0[j] = W.sh[k + 2]; OB.a[j] = W.sh[k + 3]; OB.v[j] = W.sh[k + 4]; OB.acc[j] = W.sh[k + 5]; OB.col[j] = OCOL[W.pat]; OB.st[j] = 2; OB.x[j] = OB.x0[j]; OB.y[j] = OB.y0[j];
      if (W.fired === 1 || W.sh[k] !== W.sh[W.order[W.fired - 2] * 6]) { sfx('sparkle'); S.want.recoil = Math.max(S.want.recoil || 0, 0.35); } }
    let live = 0; const hr = OT.r + me.r * 0.6;
    for (let i = 0; i < OB_N; i++) { if (OB.st[i] !== 2) continue; const tt = ct - OB.t0[i], d = OB.v[i] * tt + 0.5 * OB.acc[i] * tt * tt; OB.x[i] = OB.x0[i] + Math.cos(OB.a[i]) * d; OB.y[i] = OB.y0[i] + Math.sin(OB.a[i]) * d;
      const dx = OB.x[i] - C.x, dy = OB.y[i] - C.y; if (dx * dx + dy * dy > Math.pow(C.r + 0.9, 2) && dx * Math.cos(OB.a[i]) + dy * Math.sin(OB.a[i]) > 0) { OB.st[i] = 3; OB.pop[i] = 0.25; if (Math.random() < 0.3 * q()) pf(0, OB.x[i], OB.y[i], 0.3, 0, 0, 0.8, 0.5, 0.14); continue; }
      live++;
      if (!me.dead && O.cool <= 0 && W.hits < OT.cap && Math.hypot(me.x - OB.x[i], me.y - OB.y[i]) < hr) { if (hurt(OT.k, { tag: 'orb' }) > 0) { W.hits++; O.hits++; O.cool = OT.cool; OB.st[i] = 3; OB.pop[i] = 0.3; for (let k = 0; k < 6 * q(); k++) pf(0, OB.x[i], OB.y[i], 0.45, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3, 1.5 + Math.random() * 2, 0.6, 0.16); } } }
    O.live = live;
    if (W.fired >= W.n && live === 0 && ct > W.tele) { O.cast = null; O.next = (OT.every[S.phase - 1] || 7) * (0.85 + Math.random() * 0.3); S.idleT = Math.max(S.idleT, 0.7); } }
  /* the route the check found (tests: the bot walks it), at the cast's present moment */
  function routeAt() { const O = S && S.orbs, W = O && O.cast; if (!W || !W.route) return null; const f = Math.min(W.steps - 1 - 1e-6, Math.max(0, O.ct / W.rdt)), n = Math.floor(f), w = f - n, n1 = Math.min(W.steps - 1, n + 1);
    return { x: lerp(W.route[n * 2], W.route[n1 * 2], w), y: lerp(W.route[n * 2 + 1], W.route[n1 * 2 + 1], w) }; }

  /* ================= the defeat ================= */
  function onDeath() {
    if (!S || S.mode === 'dead' || S.mode === 'scene' || S.mode === 'over') return; const m = S.m, X = S.X, g = S.g;
    // the clear saved first
    setCheckpoint(false); try { if (typeof R13 !== 'undefined' && R13.markDone) R13.markDone('love'); } catch (e) {}
    S.mode = 'dead'; S.deadT = 0; abortActs(); S.cine = true; g.cineT = Math.max(g.cineT || 0, 0.1); g.slowT = 0; X.flash(0.7, '#FFFFFF'); g.hitStop = Math.max(g.hitStop || 0, 0.12); X.shake(lowFx() ? 6 : 14, 0.7); sfx('crash');
    if (S.flip) { S.flip = null; S.me.ride = null; S.me.z = 0; }
    orbClear(true); m.hp = 0; for (const P of S.parts) { try { P.m.dead = true; const i = X.mons.indexOf(P.m); if (i >= 0) X.mons.splice(i, 1); } catch (e) {} } S.parts.length = 0; }
  function deadTick(dt) {
    const m = S.m, X = S.X, t0 = S.deadT; S.deadT += dt; const t = S.deadT, cross = x => t0 < x && t >= x, P = S.pose;
    // the five tendrils uncurl (lifting free, then easing down), the eye closes, the pearl dims
    S.want.eye = 0; S.want.rib = 1; S.want.wing = 0.2; P.dead = sstep(0.6, TUNE.fall, t);
    for (let i = 0; i < 5; i++) { const a = S.tent[i], G = GL(), T = G ? G.TENT[i] : { b: i * 1.257 }, rr = 6.2; a.wantMode = 'free'; a.wantQ = [Math.cos(T.b) * rr, Math.sin(T.b) * rr / GYk, 2.2 - P.dead * 2.0]; a.wantK = sstep(0.1, 0.9, t) * (1 - P.dead * 0.6); a.wantGlow = 0.6 * (1 - P.dead); }
    if (cross(0.5)) { X.banner('XOTH FALLS', 'Its five tendrils uncurl', COL.honeyHi, 2.6, true, true); sfx('sparkle'); }
    if (t < 2 && Math.random() < dt * (calm() ? 2 : 6)) { const a = Math.random() * TAU, r = Math.random() * 4; try { X.part({ kind: 'spark', x: m.x + Math.cos(a) * r, y: m.y + Math.sin(a) * r, vx: 0, vy: -2.5, life: 1, max: 1, size: 2.5, color: COL.honeyHi }); } catch (e) {} }
    if (t >= TUNE.fall) { S.mode = 'scene'; S.sceneT = 0; const cp = S.comp; cp.state = 'free'; cp.a = 1; }
  }
  /* the scene (skippable): the drop breaks, the two touch noses, fireflies; the entrance's drop; back to the orchid */
  function sceneTick(dt) {
    const X = S.X, me = S.me, t0 = S.sceneT; S.sceneT += dt; const t = S.sceneT, cross = x => t0 < x && t >= x, P = S.pose, cp = S.comp, q = calm() ? 0.7 : 1;
    S.want.eye = 0; S.want.rib = 1; S.want.wing = 0; P.dead = 1;
    for (let i = 0; i < 5; i++) { const a = S.tent[i], G = GL(), T = G ? G.TENT[i] : { b: i * 1.257 }; a.wantMode = 'free'; a.wantQ = [Math.cos(T.b) * 6.2, Math.sin(T.b) * 6.2 / GYk, 0.2]; a.wantK = 0.4; }
    const tB = 1.1 * q, tN = tB + 1.7 * q, tF = tN + 1.3 * q, tC = tF + 2.6 * q, tE = tC + 1.0;
    P.shell = sstep(0, tB * 0.8, t); P.beads = 1 - sstep(tB * 0.7, tB, t);
    if (cross(tB * 0.75)) { sfx('crack'); S.fx.push({ kind: 'shards', t: 0, life: 0.8 }); }
    if (t < tB) cp.state = 'free';
    else if (t < tN) { cp.state = 'nose'; cp.nose = sstep(tB, tB + 0.9 * q, t); if (cross(tB + 0.9 * q)) { note(880, 0.25, 'sine', 0.05); note(1175, 0.32, 'sine', 0.05, null, 0.26); S.fx.push({ kind: 'hearts', x: me.x - 0.45, y: me.y - 1.2, t: 0, life: 1.4 }); } }
    else if (t < tF) { cp.state = 'flies'; cp.a = 1 - sstep(tN, tF, t); if (Math.random() < dt * (calm() ? 10 : 30)) { try { X.part({ kind: 'spark', x: cp.x + (Math.random() - 0.5) * 0.8, y: cp.y - Math.random() * 0.6, vx: (Math.random() - 0.5) * 1.6, vy: -1.5 - Math.random() * 2, life: 1.4, max: 1.4, size: 2.5, color: Math.random() < 0.6 ? COL.honeyHi : '#FFF8C8' }); } catch (e) {} } }
    else if (t < tC) { cp.state = 'gone'; const s0 = entrance(); if (!S.cut && s0) S.cut = { x: s0.x + 1.6, y: s0.y - 1.4, t0: t }; if (S.cut) S.cut.u = (t - S.cut.t0) / (tC - tF);
      if (cross(tF + 0.5)) { note(880, 0.25, 'sine', 0.05); note(1175, 0.3, 'sine', 0.05, null, 0.3); }
      if (cross(tF + 1.2)) { for (let i = 0; i < 10; i++) note(700 + (i % 5) * 120 + (i > 4 ? 300 : 0), 0.22, 'sine', 0.025, null, 0.1 + i * 0.11); } }
    else { S.cut = null; }
    if (cp.state === 'free') { const G = GL(), A = G ? G.anchors(poseNow()) : null, b = A ? fromM(A.comp.c) : { x: S.C.x, y: S.C.y }; const u = sstep(tB * 0.6, tB, t); cp.x = lerp(b.x, me.x - 0.75, u); cp.y = lerp(b.y, me.y + 0.05, u); cp.z = (1 - u) * 2.2; cp.face = 1; }
    if (cp.state === 'nose') { cp.x = me.x - 0.75 + 0.18 * cp.nose; cp.y = me.y + 0.05; cp.z = 0; }
    if (t >= tE) finish(true);
  }
  // the drop by the entrance: the stage's start (its map's 'S')
  function entrance() { try { const M = S.X.M; if (M && M.start) return M.start; const L = typeof R13_LOVE !== 'undefined' && R13_LOVE && R13_LOVE.LOVE; if (L) for (let y = 0; y < L.layout.length; y++) { const x = L.layout[y].indexOf('S'); if (x >= 0) return { x: x + 1.5, y: y + 1.5 }; } } catch (e) {} return null; }
  function skipScene() { if (!S) return; if (S.mode === 'dead') { S.deadT = TUNE.fall; S.mode = 'scene'; S.sceneT = 0; } finish(true); }
  // the fight over (won): every hold and hook handed back; the heart of the orchid is the way out
  function finish(won) { if (!S) return; const s = S; cleanup(); s.mode = 'over';
    if (won) { setCheckpoint(false); if (s.room) { s.self.done = true; S = null; return; }   // (R13 RM: in its own room the way home opens by itself: 20zzmr)
      try { s.self.done = true; s.H.setExit(s.C.x, s.C.y + 0.4, 'The Heart Orchid'); } catch (e) {} try { s.X.banner('THE HEART ORCHID IS STILL', 'Walk into the heart of the flower to leave Evermore', '#8FE0A6', 3.0, true); } catch (e) {} }
    S = null; }
  function cleanup() {
    if (!S) return; const g = S.g, m = S.m, me = S.me;
    try { abortActs(); } catch (e) {}
    try { orbClear(false); obReset(); pfReset(); } catch (e) {}
    try { if (S.cine) { S.cine = false; if (g.cineT > 0) g.cineT = 0; } } catch (e) {}
    try { if (me && me.ride && me.ride === S.flip) { me.ride = null; me.z = 0; } S.flip = null; } catch (e) {}
    try { if (S.flower === 1) { S.flower = 0; } } catch (e) {}
    try { for (const P of S.parts) { P.m.dead = true; const i = S.X.mons.indexOf(P.m); if (i >= 0) S.X.mons.splice(i, 1); } S.parts.length = 0; } catch (e) {}
    try { const R = S.X && S.X.rift, list = R && R.objs; if (list) for (const o of S.objs) { const i = list.indexOf(o); if (i >= 0) list.splice(i, 1); } for (const o of S.objs) o.draw = null; S.objs.length = 0; } catch (e) {}
    try { unhook(); } catch (e) {}
    try { if (m) { m.ownBar = null; m.goalFn = null; m.guardFn = null; } } catch (e) {}
    try { if (S.api && S.api.destroy === S.dw) S.api.destroy = S.d0; } catch (e) {} }
  function stop() { if (!S) return; const s = S; try { cleanup(); } catch (e) {} try { const g = s.g, m = s.m; if (m && !m.dead) m.dead = true; if (g && g.boss === m) g.boss = null; } catch (e) {} S = null; }
  const active = () => !!(S && S.mode !== 'over');

  /* ================= drawing ================= */
  const PX = () => { const X = S.X; return { X0: X.sx(S.C.x), Y0: X.sy(S.C.y), k: X.Tz() }; };
  /* (v578's engine turns each standing thing by its own surface's angle about its foot; the body and the air stand on the bed, whose
     surface is the upper flower's half turn while it fights there: that turn is undone here, the drawing below is the world's own) */
  function unturn(c) { const mod = S.modRef, a = mod && typeof mod.surfAt === 'function' ? mod.surfAt(S.C.x, S.C.y) || 0 : 0; if (Math.abs(a) > 1e-3) { const X0 = S.X.sx(S.C.x), Y0 = S.X.sy(S.C.y); c.translate(X0, Y0); c.rotate(-a); c.translate(-X0, -Y0); } }
  function drawBody(c) { const G = GL(); if (!G) return; unturn(c); const { X0, Y0, k } = PX(), P = poseNow(), r = roll();
    if (!G.draw(c, P, X0, Y0, k, r)) G.draw2D(c, P, X0, Y0, k, r);
    drawCompanion(c, G, X0, Y0, k, r, P); }
  /* the companion: a luminous echo of the active pet (its own picture, tinted with light), at its side, sealing, in its bead, freed */
  let ECV = null;
  function drawCompanion(c, G, X0, Y0, k, r, P) { const cp = S.comp, X = S.X; if (!cp || cp.state === 'gone') return; const T = X.Tz(); let x, y, h, al = cp.a == null ? 1 : cp.a;
    if (cp.state === 'bead' || cp.state === 'lift') { const A = G.anchors(P); if (!A || A.comp.r < 0.05) return; const V = G.view(X0, Y0, k, r), p = V.toS(A.comp.c); let bx = p[0], by = p[1] + A.comp.r * k * 0.55; h = A.comp.r * k * 1.25;
      if (cp.state === 'lift') { const u = cp.lift || 0, w0x = X.sx(cp.x), w0y = X.sy(cp.y); bx = lerp(w0x, bx, eio(u)); by = lerp(w0y, by, eio(u)); h = lerp(T * 0.9, h, u); }
      x = bx; y = by + Math.sin(S.bt * 2.2) * h * 0.03; al *= 0.85; }
    else { x = X.sx(cp.x); y = X.sy(cp.y) - (cp.z || 0) * T * 0.7; h = T * 0.9; }
    try { const draw = typeof drawPetFull === 'function' && typeof arc !== 'undefined' && arc && arc.sprites, w = Math.ceil(h * 2.4), m0 = c.getTransform ? c.getTransform() : null, dev = m0 ? Math.max(0.5, Math.hypot(m0.a, m0.b)) : 1, Wp = Math.min(512, Math.ceil(w * dev));
      if (!ECV) ECV = document.createElement('canvas'); if (ECV.width !== Wp) { ECV.width = Wp; ECV.height = Wp; } const e = ECV.getContext('2d'); e.setTransform(1, 0, 0, 1, 0, 0); e.clearRect(0, 0, Wp, Wp); e.globalCompositeOperation = 'source-over';
      const sc = Wp / w; e.setTransform(sc, 0, 0, sc, 0, 0);
      if (draw) drawPetFull(e, w / 2, w * 0.78, h, { sprites: arc.sprites, t: S.bt, circle: false, shadow: false, glow: false, lights: false, float: false, flip: cp.face < 0, moving: cp.state === 'run', walk: S.bt * 8, breathe: true, face: cp.state === 'nose' ? 'happy' : 'normal' });
      else { e.fillStyle = '#FFFFFF'; e.beginPath(); e.ellipse(w / 2, w * 0.62, h * 0.42, h * 0.36, 0, 0, TAU); e.fill(); e.beginPath(); e.moveTo(w / 2 - h * 0.34, w * 0.5); e.lineTo(w / 2 - h * 0.2, w * 0.3); e.lineTo(w / 2 - h * 0.06, w * 0.46); e.moveTo(w / 2 + h * 0.34, w * 0.5); e.lineTo(w / 2 + h * 0.2, w * 0.3); e.lineTo(w / 2 + h * 0.06, w * 0.46); e.fill(); }
      e.setTransform(1, 0, 0, 1, 0, 0); e.globalCompositeOperation = 'source-atop'; const gr = e.createLinearGradient(0, 0, 0, Wp); gr.addColorStop(0, 'rgba(255,248,236,.62)'); gr.addColorStop(1, 'rgba(255,196,224,.62)'); e.fillStyle = gr; e.fillRect(0, 0, Wp, Wp); e.globalCompositeOperation = 'source-over';
      c.save(); c.translate(x, y); if (r) c.rotate(r); c.globalAlpha *= 0.9 * al; c.drawImage(ECV, 0, 0, Wp, Wp, -w / 2, -w * 0.78, w, w); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.28 * al; c.drawImage(ECV, 0, 0, Wp, Wp, -w / 2, -w * 0.78, w, w); c.restore(); } catch (e) { /* (no picture this frame) */ }
    // the resin closing round it (the intro), its amber
    if (cp.state === 'seal') { const u = cp.seal || 0; c.save(); c.globalAlpha = 0.55 * u; const g2 = c.createRadialGradient(x - h * 0.2, y - h * 0.65, h * 0.05, x, y - h * 0.45, h * 0.75); g2.addColorStop(0, 'rgba(255,236,180,.9)'); g2.addColorStop(0.6, 'rgba(255,170,60,.55)'); g2.addColorStop(1, 'rgba(200,110,20,.35)'); c.fillStyle = g2; c.beginPath(); c.ellipse(x, y - h * 0.45, h * 0.72 * (0.4 + 0.6 * u), h * 0.8 * (0.4 + 0.6 * u), 0, 0, TAU); c.fill(); c.restore(); }
  }
  // the light over everything: the boss's own (GL.light), the arena's (the beats, the sweeps, the lances, the parting halves, the wave, the spray)
  function drawAir(c) { unturn(c); const G = GL(), F = G && G.fg(), X = S.X, T = X.Tz(), t = S.bt, cm = calm(), lf = lowFx(), C = S.C, me = S.me;
    // the upper flower overhead: its outer petals hanging round the view, nearer as the flowers draw closer (the lower flower's, while on the upper)
    if (G && S.mode !== 'over') { const cl2 = S.phase >= 4 ? 1 : S.close; if (S.mode === 'fight' || S.mode === 'dead') { const X0 = X.sx(C.x), Y0 = X.sy(C.y), sc = 2.15 - 0.55 * cl2, a = 0.12 + 0.1 * cl2; c.save(); G.drawBed(c, S.flower ? 0 : 1, 0.5 + 0.5 * Math.sin(t * 1.1), X0 + (X.sx(me.x) - X0) * -0.25, Y0 + (X.sy(me.y) - Y0) * -0.25, T, roll() + PI, { scale: sc, alpha: a, outerOnly: true }); c.restore(); } }
    if (!F) { drawAir2D(c); return; }
    const { X0, Y0, k } = PX(), P = poseNow(), Q = F.begin(c, null), U = upV(), up = (x, y, z) => [x + U[0] * z, y + U[1] * z];   // (up: the screen's up under the roll, so the upper flower's effects stand right)
    try { G.light(Q, P, X0, Y0, k, roll(), 'air');
      for (const f of S.fx) { const u = cl(f.t / f.life);
        if (f.kind === 'beat') { const x = X.sx(f.x), y = X.sy(f.y); Q.ring(x, y, T * lerp(f.r0, f.r1, eout(u)), '#FFE0EC', 0.7 * (1 - u), T * 0.5, 1); Q.glow(x, y, T * f.r1, COL.fuch, 0.18 * (1 - u)); }
        else if (f.kind === 'sweep') { const uu = cl(f.t / (f.life - 0.3)), a = lerp(f.a0, f.a1, eio(uu)), hz = f.echo ? T * 0.8 : 0, p0 = up(X.sx(f.Pv.x), X.sy(f.Pv.y), hz), p1 = up(X.sx(f.Pv.x + Math.cos(a) * f.L), X.sy(f.Pv.y + Math.sin(a) * f.L), hz); Q.rbeam(p0[0], p0[1], p1[0], p1[1], T * (f.echo ? 0.32 : 0.22), f.echo ? '#FF8AB0' : '#FF4060', 0.85 * (1 - u * 0.6), 0, 1); if (!cm) Q.rbeam(X.sx(f.Pv.x), X.sy(f.Pv.y), X.sx(f.Pv.x + Math.cos(a) * f.L), X.sy(f.Pv.y + Math.sin(a) * f.L), T * 0.08, '#FFFFFF', 0.6 * (1 - u), 0, 1); }
        else if (f.kind === 'lance') { const x = X.sx(f.x), y = X.sy(f.y); Q.glow(x, y, T * 1.4, COL.honey, 0.5 * (1 - u)); Q.ring(x, y, T * (0.4 + 1.2 * u), '#FFF2C8', 0.7 * (1 - u), T * 0.15, 1); }
        else if (f.kind === 'imp') { const a = 1 - u; if (f.sh.k === 'disc') Q.glow(X.sx(f.sh.x), X.sy(f.sh.y), T * f.sh.r * 1.05, f.col, 0.38 * a); else if (f.sh.k === 'ring') Q.ring(X.sx(f.sh.x), X.sy(f.sh.y), T * (f.sh.r0 + f.sh.r1) / 2, f.col, 0.4 * a, T * (f.sh.r1 - f.sh.r0), 1);
          for (const p of f.pts) Q.glow(X.sx(p.x), X.sy(p.y), T * 1.1, f.col, 0.3 * a); }
        else if (f.kind === 'gather') { const cc = up(X.sx(C.x), X.sy(C.y), T * 2.6 * ZKV * 1.4), w = Math.sin(PI * u); Q.glow(cc[0], cc[1], T * (2.4 - 1.4 * u), f.col, 0.35 * w); if (!cm) for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + t * 1.5, r = T * (3.2 * (1 - u) + 0.6); Q.star(cc[0] + Math.cos(a) * r, cc[1] + Math.sin(a) * r * 0.8, T * 0.22, 0.8 * w, f.col); } }
        else if (f.kind === 'slam') { for (const s of [-1, 1]) { const a = f.a + s * f.spread, x0 = X.sx(f.x + Math.cos(a) * 2), y0 = X.sy(f.y + Math.sin(a) * 2), x1 = X.sx(f.x + Math.cos(a) * f.len), y1 = X.sy(f.y + Math.sin(a) * f.len); Q.rbeam(x0, y0, x1, y1, T * 0.5, '#DFFFD0', 0.5 * (1 - u), 0, 1); } }
        else if (f.kind === 'shell') { const sp0 = up(X.sx(f.x), X.sy(f.y), T * 0.5), x = sp0[0], y = sp0[1]; Q.glow(x, y, T * 1.6, COL.honey, 0.6 * (1 - u)); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.3, rr = T * (0.5 + 1.6 * eout(u)); Q.star(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.8, T * 0.3, 0.8 * (1 - u), '#FFE2A0'); } }
        else if (f.kind === 'free') { Q.glow(X.sx(f.x), X.sy(f.y), T * 2, COL.safe, 0.3 * (1 - u)); }
        else if (f.kind === 'spray') { const x = X.sx(f.x), y = X.sy(f.y), hgt = T * 9, top = up(x, y, hgt); Q.rbeam(x, y, top[0], top[1], T * 1.4, '#E0FFFA', 0.5 * Math.sin(PI * u), 0, 1); if (!cm) for (let i = 0; i < 8; i++) { const v = (u * 2 + i / 8) % 1, sw = Math.sin(i * 2.3 + t * 3) * T * 0.7, p = up(x - U[1] * sw, y + U[0] * sw, v * hgt); Q.star(p[0], p[1], T * 0.25, 0.7 * Math.sin(PI * v), '#FFFFFF'); } }
        else if (f.kind === 'call') { const A = G.anchors(P); if (A) { const V = G.view(X0, Y0, k, roll()), p = V.toS(A.comp.c); Q.ring(p[0], p[1], T * (0.6 + 2.5 * u), '#FFF2C8', 0.5 * (1 - u), T * 0.08, 1); } }
        else if (f.kind === 'tight') { const A = G.anchors(P); if (A && !me.dead) { const V = G.view(X0, Y0, k, roll()), p = V.toS(A.comp.c), pp = up(X.sx(me.x), X.sy(me.y), T * 0.5); Q.ebeam(pp[0], pp[1], p[0], p[1], T * 0.12, COL.thread, 0.9 * (1 - u * 0.5), 0.6, 1.6, 2.4); } }
        else if (f.kind === 'hearts') { const hp = up(X.sx(f.x), X.sy(f.y), u * T * 1.2), x = hp[0], y = hp[1]; Q.glow(x, y, T * 0.8, COL.fuch, 0.5 * (1 - u)); Q.star(x, y, T * 0.4, 0.8 * (1 - u), '#FFD0E4'); }
        else if (f.kind === 'shards') { const A = G.anchors(P); if (A) { const V = G.view(X0, Y0, k, roll()), p = V.toS(A.comp.c); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, rr = T * 2.2 * eout(u); Q.star(p[0] + Math.cos(a) * rr, p[1] + Math.sin(a) * rr + u * u * T * 2, T * 0.28, 0.9 * (1 - u), COL.honeyHi); } } } }
      for (const A of S.acts) {
        // the lances falling on the recorded steps; the companion walking them overhead
        if (A.kind === 'longing') { for (const mk of A.marks) { const lead = A.strike - A.t; if (lead < 0.5 && lead > 0) { const x = X.sx(mk.x), y = X.sy(mk.y), z = T * 10 * (lead / 0.5), a0 = up(x, y, z + T * 2.2), a1 = up(x, y, z); Q.rbeam(a0[0], a0[1], a1[0], a1[1], T * 0.16, COL.honey, 0.9, 0, 1); Q.glow(a1[0], a1[1], T * 0.5, COL.honeyHi, 0.6); } } }
        // the parting halves sweeping apart; the wave with its gap
        if (A.kind === 'parting' && A.t >= A.tell) { for (const sg of [-1, 1]) { let p0 = null; for (let i = 0; i <= 14; i++) { const th = i / 14 * PI, ux = Math.cos(th), un = Math.sin(th) * sg, x = C.x + (-A.ny) * ux * A.rho + A.nx * (A.s * sg + un * A.rho), y = C.y + A.nx * ux * A.rho + A.ny * (A.s * sg + un * A.rho), p = [X.sx(x), X.sy(y)]; if (p0) Q.rbeam(p0[0], p0[1], p[0], p[1], T * 0.45, '#FFF0F6', 0.75, 0, 1); p0 = p; } } }
        if (A.kind === 'wave' && A.t >= A.tell && A.r < C.r + 1) { const n = 40; let p0 = null; for (let i = 0; i <= n; i++) { const a = A.ga + A.gap / 2 + i / n * (TAU - A.gap), p = [X.sx(C.x + Math.cos(a) * A.r), X.sy(C.y + Math.sin(a) * A.r)]; if (p0) Q.rbeam(p0[0], p0[1], p[0], p[1], T * 0.55, '#FFD0E4', 0.8, 0, 1); p0 = p; } } }
      // (R13 XO3) the pollen in the air (impacts, trails), the pollen pearls' halos (their sprites, with a dark rim for the pink, drawn after)
      { const hz = T * ZKV * 1.4; for (let i = 0; i < PF_N; i++) { const L = PF.life[i]; if (L <= 0 || PF.k[i] !== 0) continue; const a = Math.min(1, L / PF.max[i] * 2), p = up(X.sx(PF.x[i]), X.sy(PF.y[i]), PF.z[i] * hz); Q.star(p[0], p[1], T * PF.s[i], 0.85 * a, i % 3 ? '#FFF2C8' : '#FFD0E8'); if (!lf && i % 4 === 0) Q.glow(p[0], p[1], T * PF.s[i] * 3, COL.honey, 0.18 * a); }
        const lift = T * 0.45 * ZKV * 1.4; for (let i = 0; i < OB_N; i++) { if (OB.st[i] !== 2) continue; const p = up(X.sx(OB.x[i]), X.sy(OB.y[i]), lift), col = OHEX[OB.col[i]]; Q.glow(p[0], p[1], T * 0.95, col, 0.42); if (!lf) Q.star(p[0], p[1], T * 0.5, 0.5, col); } }
      // the pet behind the pearl: a ring of light at its feet, so it is never lost
      if (S.mode === 'fight' && !me.dead) { const r0 = roll(), behind = Math.cos(r0) * (me.y - C.y) < -0.3 && Math.hypot(me.x - C.x, me.y - C.y) < 4.2; if (behind) Q.ring(X.sx(me.x), X.sy(me.y), T * 0.55, '#FFFFFF', 0.6, T * 0.08, 1); }
    } finally { F.flush(c); }
    drawAir2D(c, true); }
  /* the plain marks over everything (the companion overhead in Longing; without the GPU painter, the light's 2D stand-ins) */
  function drawAir2D(c, gpu) { const X = S.X, T = X.Tz(), C = S.C;
    for (const A of S.acts) { if (A.kind !== 'longing' || !A.marks.length) continue; const G = GL(), An = G ? G.anchors(poseNow()) : null; if (!An) continue;
      const b = fromM(An.comp.c), pts = [b].concat(A.marks), u = cl(A.t / Math.max(0.1, A.strike - 0.3)), seg = u * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(seg)), w = seg - i, x = lerp(pts[i].x, pts[i + 1].x, w), y = lerp(pts[i].y, pts[i + 1].y, w);
      const U = upV(); c.save(); c.globalAlpha = 0.45 * Math.sin(PI * cl(u * 1.1)); c.fillStyle = '#FFF2E0'; c.beginPath(); c.ellipse(X.sx(x) + U[0] * T * 1.6, X.sy(y) + U[1] * T * 1.6, T * 0.42, T * 0.34, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(X.sx(x) + U[0] * T * 1.95, X.sy(y) + U[1] * T * 1.95, T * 0.26, T * 0.22, 0, 0, TAU); c.fill(); c.restore(); }
    // (R13 XO3) the thorns' splinters (dark: on the canvas), the pollen pearls (a sprite each, with its dark rim: always drawn)
    c.save(); drawPollen2D(c, !!gpu); drawOrbs2D(c); c.restore();
    if (gpu) return;
    for (const f of S.fx) { if (f.kind !== 'imp') continue; const u = cl(f.t / f.life); c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.4 * (1 - u); c.fillStyle = f.col; shapePath(c, f.sh); c.fill('evenodd'); c.restore(); }
    for (const f of S.fx) { const u = cl(f.t / f.life); if (f.kind === 'beat') { c.save(); c.strokeStyle = hexA('#FFE0EC', 0.7 * (1 - u)); c.lineWidth = T * 0.4; c.beginPath(); c.arc(X.sx(f.x), X.sy(f.y), T * lerp(f.r0, f.r1, eout(u)), 0, TAU); c.stroke(); c.restore(); } }
    for (const A of S.acts) { if (A.kind === 'wave' && A.t >= A.tell && A.r < C.r + 1) { c.save(); c.strokeStyle = hexA('#FFD0E4', 0.85); c.lineWidth = T * 0.6; c.beginPath(); c.arc(X.sx(C.x), X.sy(C.y), A.r * T, A.ga + A.gap / 2, A.ga - A.gap / 2 + TAU); c.stroke(); c.restore(); }
      if (A.kind === 'parting' && A.t >= A.tell) { c.save(); c.strokeStyle = hexA('#FFF0F6', 0.85); c.lineWidth = T * 0.5; for (const sg of [-1, 1]) { const cx = C.x + A.nx * A.s * sg, cy = C.y + A.ny * A.s * sg, a0 = Math.atan2(A.ny * sg, A.nx * sg); c.beginPath(); c.arc(X.sx(cx), X.sy(cy), A.rho * T, a0 - PI / 2, a0 + PI / 2); c.stroke(); } c.restore(); } } }
  /* the floor: the bed of petals, the boss's shadows, then its attacks' marks on the petals */
  function drawGround(c) { const X = S.X, G = GL(), T = X.Tz(), t = S.bt, cm = calm(), F = G && G.fg(), C = S.C, me = S.me;
    if (G) { const X0 = X.sx(C.x), Y0 = X.sy(C.y); G.drawBed(c, S.flower, 0.5 + 0.5 * Math.sin(t * 1.1) + S.pose.beat * 0.8, X0, Y0, T, roll()); }
    if (F && S.mode !== 'over') { const { X0, Y0, k } = PX(), Q = F.begin(c, null); try { G.light(Q, poseNow(), X0, Y0, k, roll(), 'floor'); } finally { F.flush(c); } }
    drawThorns(c); drawOrbFloor(c);
    const sx = X.sx, sy = X.sy, fam = typeof arcFont !== 'undefined' ? arcFont : 'sans-serif';
    const label = (s, x, y, sz) => { c.font = `900 ${Math.max(11, Math.round(T * (sz || 0.5)))}px ${fam}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 3; c.strokeStyle = 'rgba(40,0,16,.8)'; c.strokeText(s, x, y); c.fillStyle = '#FFFFFF'; c.fillText(s, x, y); };
    const hatch = (alpha, ang) => { c.save(); c.clip(); c.strokeStyle = hexA(COL.white, alpha); c.lineWidth = Math.max(1, T * 0.06); const R0 = T * 12, ca = Math.cos(ang || 0.785), sa = Math.sin(ang || 0.785), cx = sx(C.x), cy = sy(C.y); for (let i = -24; i <= 24; i++) { const o = i * T * 0.42; c.beginPath(); c.moveTo(cx + ca * -R0 - sa * o, cy + sa * -R0 + ca * o); c.lineTo(cx + ca * R0 - sa * o, cy + sa * R0 + ca * o); c.stroke(); } c.restore(); };
    for (const A of S.acts) { if (A.dead) continue; const u = cl(A.t / Math.max(0.01, A.tell || 1));
      if (A.kind === 'beats') { const x = sx(A.x), y = sy(A.y), ri = A.rin * T, ro = C.r * T, first = !A.hit1 && A.t < A.tell, second = A.t < A.tell + A.gap;
        if (first) { c.save(); c.beginPath(); c.arc(x, y, ri, 0, TAU); c.fillStyle = hexA(COL.wine, 0.22 + 0.32 * u); c.fill(); hatch(0.14 + 0.1 * u); c.strokeStyle = hexA(COL.white, 0.9); c.lineWidth = Math.max(2, T * 0.12); c.beginPath(); c.arc(x, y, ri, 0, TAU); c.stroke();
          // the pulse travelling through the veins of the inner disc
          c.strokeStyle = hexA('#FFD0E0', 0.7); c.lineWidth = Math.max(1.5, T * 0.08); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + 0.2, r1 = ri * Math.min(1, u * 1.05); c.beginPath(); c.moveTo(x + Math.cos(a) * T * 1.6, y + Math.sin(a) * T * 1.6); c.lineTo(x + Math.cos(a + 0.12) * r1, y + Math.sin(a + 0.12) * r1); c.stroke(); }
          label('1', x + ri * 0.62, y - ri * 0.62); c.restore(); }
        if (second) { const u2 = cl((A.t - (first ? 0 : A.tell)) / (first ? A.tell : A.gap)); c.save(); c.beginPath(); c.arc(x, y, ro, 0, TAU); c.moveTo(x + ri, y); c.arc(x, y, ri, 0, TAU, true); c.fillStyle = hexA(COL.wine, first ? 0.1 + 0.08 * u : 0.24 + 0.32 * u2); c.fill('evenodd'); if (!first) hatch(0.14 + 0.12 * u2, -0.785);
          c.setLineDash(first ? [T * 0.3, T * 0.25] : []); c.strokeStyle = hexA(COL.white, first ? 0.5 : 0.9); c.lineWidth = Math.max(2, T * 0.1); c.beginPath(); c.arc(x, y, ro - T * 0.1, 0, TAU); c.stroke(); c.setLineDash([]); label('2', x + (ri + ro) / 2 * 0.71, y - (ri + ro) / 2 * 0.71, first ? 0.42 : 0.55); c.restore(); } }
      if (A.kind === 'thread') { const T2 = TUNE.thread, x = sx(A.Pv.x), y = sy(A.Pv.y), L = A.L * T, lead = A.eo ? A.swE : A.sw0, uu = cl(A.t / Math.max(0.01, lead)), lo = Math.min(A.a0, A.a1), hi = Math.max(A.a0, A.a1), live = A.eo ? A.t < A.swE + T2.sweep : (A.t < A.sw0 + T2.sweep || (A.echo && A.t < A.swE + T2.sweep));
        if (live) { c.save(); c.beginPath(); c.moveTo(x, y); c.arc(x, y, L, lo, hi); c.closePath(); c.fillStyle = hexA(COL.wine, 0.14 + 0.3 * uu); c.fill(); hatch(0.1 + 0.1 * uu, (A.a0 + A.a1) / 2);
          // the edge it starts from: solid (the first sweep), double (the echo); the loose end's arc: past it is safe
          const ex = x + Math.cos(A.a0) * L, ey = y + Math.sin(A.a0) * L; c.lineCap = 'round';
          if (!A.eo) { c.strokeStyle = hexA(COL.thread, 0.95); c.lineWidth = Math.max(3, T * 0.22); c.beginPath(); c.moveTo(x, y); c.lineTo(ex, ey); c.stroke(); c.strokeStyle = hexA(COL.white, 0.95); c.lineWidth = Math.max(1, T * 0.06); c.stroke(); }
          if (A.echo) { const nx = -Math.sin(A.a0), ny = Math.cos(A.a0), o = T * 0.22; c.strokeStyle = hexA('#FF8AB0', 0.95); c.lineWidth = Math.max(1.5, T * 0.08); for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x + nx * o * s, y + ny * o * s); c.lineTo(ex + nx * o * s, ey + ny * o * s); c.stroke(); } }
          c.setLineDash([T * 0.25, T * 0.2]); c.strokeStyle = hexA(COL.safe, 0.95); c.lineWidth = Math.max(2, T * 0.1); c.beginPath(); c.arc(x, y, L + T * 0.25, lo, hi); c.stroke(); c.setLineDash([]);
          // the way it sweeps: arrows along the arc
          c.fillStyle = hexA(COL.white, 0.85); for (let i = 1; i <= 3; i++) { const a = lerp(A.a0, A.a1, i / 4), rr = L * (0.45 + 0.15 * i), px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr, d = A.side, tx = -Math.sin(a) * d, ty = Math.cos(a) * d, s = T * 0.32; c.beginPath(); c.moveTo(px + tx * s, py + ty * s); c.lineTo(px - tx * s * 0.6 + Math.cos(a) * s * 0.6, py - ty * s * 0.6 + Math.sin(a) * s * 0.6); c.lineTo(px - tx * s * 0.6 - Math.cos(a) * s * 0.6, py - ty * s * 0.6 - Math.sin(a) * s * 0.6); c.closePath(); c.fill(); }
          c.restore(); } }
      if (A.kind === 'arms' && A.t < A.tell + 0.1) { const x = sx(C.x), y = sy(C.y); c.save(); c.beginPath(); c.moveTo(x + Math.cos(A.a - A.spread) * T * 1.3, y + Math.sin(A.a - A.spread) * T * 1.3); c.arc(x, y, A.len * T, A.a - A.spread, A.a + A.spread); c.arc(x, y, T * 1.3, A.a + A.spread, A.a - A.spread, true); c.closePath(); c.fillStyle = hexA(COL.wine, 0.2 + 0.34 * u); c.fill(); hatch(0.12 + 0.12 * u, A.a + PI / 2);
        c.strokeStyle = hexA(COL.white, 0.9); c.lineWidth = Math.max(2, T * 0.1); c.setLineDash([T * 0.3, T * 0.2]); c.stroke(); c.setLineDash([]);
        // the two ribs' landing lines
        c.strokeStyle = hexA('#2E6A3A', 0.85); c.lineWidth = Math.max(3, T * 0.32); c.lineCap = 'round'; for (const s of [-1, 1]) { const a = A.a + s * A.spread * 0.92; c.beginPath(); c.moveTo(x + Math.cos(a) * T * 2.2, y + Math.sin(a) * T * 2.2); c.lineTo(x + Math.cos(a) * T * (2.2 + (A.len - 2.2) * u), y + Math.sin(a) * T * (2.2 + (A.len - 2.2) * u)); c.stroke(); } c.restore(); }
      if (A.kind === 'longing') { for (const mk of A.marks) { const x = sx(mk.x), y = sy(mk.y), lead = cl((A.strike - A.t) / Math.max(0.1, A.strike - mk.t)), r = A.r * T; c.save(); c.fillStyle = hexA(COL.wine, 0.2 + 0.35 * (1 - lead)); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
          c.strokeStyle = hexA(COL.honeyHi, 0.95); c.lineWidth = Math.max(2, T * 0.1); c.beginPath(); c.arc(x, y, r * (0.35 + 0.65 * lead) + T * 0.1, 0, TAU); c.stroke(); c.strokeStyle = hexA(COL.white, 0.9); c.lineWidth = Math.max(1.5, T * 0.06); c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke();
          // the glowing pawprint
          const gl2 = 0.6 + 0.4 * Math.sin(t * 6); c.fillStyle = hexA('#FFF2C8', 0.85 * gl2); c.beginPath(); c.ellipse(x, y + T * 0.06, T * 0.2, T * 0.17, 0, 0, TAU); c.fill(); for (let i = 0; i < 4; i++) { const a = -PI / 2 + (i - 1.5) * 0.5; c.beginPath(); c.arc(x + Math.cos(a) * T * 0.3, y + Math.sin(a) * T * 0.27, T * 0.075, 0, TAU); c.fill(); } c.restore(); } }
      if (A.kind === 'parting' && A.t < A.tell + 2) { const x = sx(C.x), y = sy(C.y), rho = A.rho * T, R0 = C.r * T, ux = -A.ny, uy = A.nx, on = A.t < A.tell; c.save();
        if (on) { // the two caps the halves sweep (beyond the ring, within its width, to the rim), the safe ring inside, the split line
          const au = Math.atan2(uy, ux); c.save(); c.beginPath(); c.arc(x, y, R0, 0, TAU); c.clip();
          for (const sg of [1, -1]) { c.beginPath(); c.moveTo(x + ux * rho, y + uy * rho); c.arc(x, y, rho, au, sg > 0 ? au - PI : au + PI, sg > 0); c.lineTo(x - ux * rho + A.nx * sg * R0 * 1.3, y - uy * rho + A.ny * sg * R0 * 1.3); c.lineTo(x + ux * rho + A.nx * sg * R0 * 1.3, y + uy * rho + A.ny * sg * R0 * 1.3); c.closePath();
            c.fillStyle = hexA(COL.wine, 0.18 + 0.32 * u); c.fill(); hatch(0.1 + 0.12 * u, Math.atan2(A.ny, A.nx)); }
          c.restore();
          c.fillStyle = hexA(COL.safe, 0.14); c.beginPath(); c.arc(x, y, rho, 0, TAU); c.fill(); c.strokeStyle = hexA(COL.white, 0.95); c.lineWidth = Math.max(2, T * 0.12); c.beginPath(); c.arc(x, y, rho, 0, TAU); c.stroke();
          c.setLineDash([T * 0.25, T * 0.2]); c.strokeStyle = hexA(COL.white, 0.8); c.lineWidth = Math.max(1.5, T * 0.07); c.beginPath(); c.moveTo(x + ux * R0, y + uy * R0); c.lineTo(x - ux * R0, y - uy * R0); c.stroke(); c.setLineDash([]);
          c.fillStyle = hexA(COL.white, 0.85); for (const sg of [-1, 1]) for (const o of [-0.5, 0.5]) { const px = x + A.nx * sg * (rho + T * 1.4) + ux * o * rho, py = y + A.ny * sg * (rho + T * 1.4) + uy * o * rho, s = T * 0.34; c.beginPath(); c.moveTo(px + A.nx * sg * s, py + A.ny * sg * s); c.lineTo(px - A.nx * sg * s * 0.5 + ux * s * 0.6, py - A.ny * sg * s * 0.5 + uy * s * 0.6); c.lineTo(px - A.nx * sg * s * 0.5 - ux * s * 0.6, py - A.ny * sg * s * 0.5 - uy * s * 0.6); c.closePath(); c.fill(); } }
        else { c.fillStyle = hexA(COL.safe, 0.1); c.beginPath(); c.moveTo(x + ux * R0 + A.nx * A.s * T, y + uy * R0 + A.ny * A.s * T); c.lineTo(x - ux * R0 + A.nx * A.s * T, y - uy * R0 + A.ny * A.s * T); c.lineTo(x - ux * R0 - A.nx * A.s * T, y - uy * R0 - A.ny * A.s * T); c.lineTo(x + ux * R0 - A.nx * A.s * T, y + uy * R0 - A.ny * A.s * T); c.closePath(); c.fill(); }
        c.restore(); }
      if (A.kind === 'embrace' && A.t < A.tell + 0.2) { const x = sx(A.E.x), y = sy(A.E.y), r = A.r * T; c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = hexA(COL.wine, 0.18 + 0.34 * u); c.fill(); hatch(0.1 + 0.12 * u, 0.6);
        c.strokeStyle = hexA(COL.thread, 0.95); c.lineWidth = Math.max(3, T * 0.18); c.beginPath(); c.arc(x, y, r, A.gA + A.gap / 2, A.gA - A.gap / 2 + TAU); c.stroke();
        c.strokeStyle = hexA(COL.safe, 0.95); c.lineWidth = Math.max(3, T * 0.2); c.setLineDash([T * 0.2, T * 0.14]); c.beginPath(); c.arc(x, y, r, A.gA - A.gap / 2, A.gA + A.gap / 2); c.stroke(); c.setLineDash([]);
        // an arrow out through the gap, toward the pearl
        const gx = x + Math.cos(A.gA) * r, gy = y + Math.sin(A.gA) * r, s = T * 0.5; c.fillStyle = hexA(COL.safe, 0.95); c.beginPath(); c.moveTo(gx + Math.cos(A.gA) * s * 1.2, gy + Math.sin(A.gA) * s * 1.2); c.lineTo(gx - Math.sin(A.gA) * s * 0.6, gy + Math.cos(A.gA) * s * 0.6); c.lineTo(gx + Math.sin(A.gA) * s * 0.6, gy - Math.cos(A.gA) * s * 0.6); c.closePath(); c.fill();
        for (const tp of A.tips) { const px = sx(tp.x), py = sy(tp.y); c.fillStyle = hexA('#1E5A5A', 0.9); c.beginPath(); c.arc(px, py, T * 0.3 * (0.6 + 0.4 * u), 0, TAU); c.fill(); c.strokeStyle = hexA(COL.white, 0.9); c.lineWidth = Math.max(1, T * 0.05); c.stroke(); } c.restore(); }
      if (A.kind === 'wave' && A.t < A.tell + 2) { const x = sx(C.x), y = sy(C.y), R0 = C.r * T; c.save();
        if (A.t < A.tell) { for (let i = 0; i < 4; i++) { const rr = ((i + (cm ? 0.5 : (t * 0.9) % 1)) / 4) * R0; c.strokeStyle = hexA(COL.wine, 0.55 * (0.4 + 0.6 * u)); c.lineWidth = Math.max(2, T * 0.14); c.beginPath(); c.arc(x, y, rr, A.ga + A.gap / 2, A.ga - A.gap / 2 + TAU); c.stroke(); } }
        // the lane through the gap: always open
        c.beginPath(); c.moveTo(x, y); c.arc(x, y, R0, A.ga - A.gap / 2, A.ga + A.gap / 2); c.closePath(); c.fillStyle = hexA(COL.safe, 0.16 + 0.1 * Math.sin(t * 5)); c.fill(); c.strokeStyle = hexA(COL.white, 0.8); c.lineWidth = Math.max(1.5, T * 0.07); c.setLineDash([T * 0.2, T * 0.2]); c.stroke(); c.setLineDash([]);
        for (let i = 1; i <= 3; i++) { const rr = R0 * i / 4, px = x + Math.cos(A.ga) * rr, py = y + Math.sin(A.ga) * rr, s = T * 0.3; c.strokeStyle = hexA(COL.white, 0.85); c.lineWidth = Math.max(1.5, T * 0.08); c.beginPath(); c.moveTo(px - Math.cos(A.ga + 0.6) * s, py - Math.sin(A.ga + 0.6) * s); c.lineTo(px, py); c.lineTo(px - Math.cos(A.ga - 0.6) * s, py - Math.sin(A.ga - 0.6) * s); c.stroke(); }
        c.restore(); } }
  }

  /* ---- (R13 XO3) the thorns lashing up from the petals (dark green, a rose tip, a light edge), standing up the screen whatever the roll ---- */
  function drawThorns(c) { const X = S.X, T = X.Tz(), U = upV(); let any = false; for (let i = 0; i < TH_N; i++) if (TH.life[i] > 0) { any = true; break; } if (!any) return;
    c.save(); c.lineJoin = 'round';
    for (let i = 0; i < TH_N; i++) { const L = TH.life[i]; if (L <= 0) continue; const u = 1 - L / TH.max[i], grow = u < 0.12 ? eout(u / 0.12) : u > 0.62 ? 1 - sstep(0.62, 1, u) : 1, h = TH.h[i] * T * ZKV * grow * 1.6; if (h < 1) continue;
      const x = X.sx(TH.x[i]), y = X.sy(TH.y[i]), ca = Math.cos(TH.a[i]), sa = Math.sin(TH.a[i]), ux = U[0] * ca - U[1] * sa, uy = U[0] * sa + U[1] * ca, px = -uy, py = ux, w = Math.max(1.5, T * 0.13 * (0.6 + 0.4 * grow)), tx = x + ux * h, ty = y + uy * h, bx = x + ux * h * 0.5 + px * w * 0.35, by = y + uy * h * 0.5 + py * w * 0.35;
      c.fillStyle = 'rgba(30,60,26,.95)'; c.beginPath(); c.moveTo(x - px * w, y - py * w); c.quadraticCurveTo(bx - px * w * 0.4, by - py * w * 0.4, tx, ty); c.quadraticCurveTo(bx + px * w * 0.6, by + py * w * 0.6, x + px * w, y + py * w); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(190,240,150,.55)'; c.lineWidth = Math.max(1, T * 0.03); c.beginPath(); c.moveTo(x - px * w * 0.6, y - py * w * 0.6); c.quadraticCurveTo(bx - px * w * 0.3, by - py * w * 0.3, tx, ty); c.stroke();
      c.fillStyle = 'rgba(230,60,100,.9)'; c.beginPath(); c.arc(tx - ux * h * 0.08, ty - uy * h * 0.08, Math.max(1, w * 0.3), 0, TAU); c.fill(); }
    c.restore(); }
  /* ---- the pollen pearls on the petals: each one's shadow (its hitbox's place) and the firing directions to come ---- */
  function drawOrbFloor(c) { const O = S.orbs; if (!O) return; const X = S.X, T = X.Tz(), W = O.cast;
    c.save();
    for (let i = 0; i < OB_N; i++) { if (OB.st[i] !== 2) continue; const x = X.sx(OB.x[i]), y = X.sy(OB.y[i]); c.fillStyle = 'rgba(70,6,40,.32)'; c.beginPath(); c.arc(x, y, T * OT.r * 1.15, 0, TAU); c.fill(); }
    if (W) { const ct = O.ct, arrow = (x, y, a, s, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(x + Math.cos(a) * s, y + Math.sin(a) * s); c.lineTo(x + Math.cos(a + 2.5) * s * 0.75, y + Math.sin(a + 2.5) * s * 0.75); c.lineTo(x + Math.cos(a - 2.5) * s * 0.75, y + Math.sin(a - 2.5) * s * 0.75); c.closePath(); c.fill(); };
      const col = OHEX[OCOL[W.pat]];
      for (const tl of W.tels) { const lead = tl.lead, u = (ct - (tl.t1 - lead)) / lead; if (u < 0 || ct > tl.t1 + 0.12) continue; const al = 0.35 + 0.6 * sstep(0, 1, u), x = X.sx(tl.x), y = X.sy(tl.y);
        if (tl.kind === 'rays') { const len = T * ((tl.spin ? 2.6 : 1.6) + (tl.spin ? 3.2 : 2.2) * eout(cl(u * 1.4))); for (const a of tl.angs) { const x0 = x + Math.cos(a) * T * tl.r0, y0 = y + Math.sin(a) * T * tl.r0, x1 = x0 + Math.cos(a) * len, y1 = y0 + Math.sin(a) * len;
            c.lineCap = 'round'; c.strokeStyle = hexA(COL.wine, 0.55 * al); c.lineWidth = Math.max(3, T * 0.2); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.strokeStyle = hexA(col, al); c.lineWidth = Math.max(1.5, T * 0.08); c.stroke(); arrow(x1, y1, a, T * 0.3, hexA(COL.white, al)); }
          if (tl.spin) { // the way the spiral turns: an arc arrow round the pearl over the angle it will sweep
            const r = T * (tl.r0 + 1.7), a0 = tl.angs[0], a1 = a0 + tl.sweep; c.strokeStyle = hexA(COL.white, 0.7 * al); c.lineWidth = Math.max(2, T * 0.09); c.setLineDash([T * 0.22, T * 0.16]); c.beginPath(); c.arc(x, y, r, Math.min(a0, a1), Math.max(a0, a1)); c.stroke(); c.setLineDash([]); arrow(x + Math.cos(a1) * r, y + Math.sin(a1) * r, a1 + Math.sign(tl.spin) * PI / 2, T * 0.32, hexA(COL.white, al)); } }
        else if (tl.kind === 'ring') { const r = T * tl.r; c.lineWidth = Math.max(3, T * 0.18); c.strokeStyle = hexA(COL.wine, 0.5 * al); c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); c.strokeStyle = hexA(col, al); c.lineWidth = Math.max(1.5, T * 0.08); c.stroke();
          for (const g of tl.gaps) { c.fillStyle = hexA(COL.safe, 0.16 * al); c.beginPath(); c.arc(x, y, T * tl.R, g - tl.gw / 2, g + tl.gw / 2); c.arc(x, y, r, g + tl.gw / 2, g - tl.gw / 2, true); c.closePath(); c.fill();
            c.strokeStyle = hexA(COL.safe, 0.95 * al); c.lineWidth = Math.max(4, T * 0.26); c.beginPath(); c.arc(x, y, r, g - tl.gw / 2, g + tl.gw / 2); c.stroke(); arrow(x + Math.cos(g) * (r + T * 0.9), y + Math.sin(g) * (r + T * 0.9), g, T * 0.3, hexA(COL.safe, al)); }
          for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + 0.2; if (tl.gaps.some(g => Math.abs(angW(a - g)) < tl.gw / 2 + 0.2)) continue; arrow(x + Math.cos(a) * (r + T * 0.5), y + Math.sin(a) * (r + T * 0.5), a, T * 0.22, hexA(COL.white, 0.8 * al)); } }
        else if (tl.kind === 'wall') { const ca = Math.cos(tl.a), sa = Math.sin(tl.a), h = T * tl.half, lx = tl.px * h, ly = tl.py * h, adv = T * 1.2 * eout(cl(u * 1.3));
          c.strokeStyle = hexA(COL.wine, 0.5 * al); c.lineWidth = Math.max(3, T * 0.2); c.beginPath(); c.moveTo(x - lx + ca * adv, y - ly + sa * adv); c.lineTo(x + lx + ca * adv, y + ly + sa * adv); c.stroke(); c.strokeStyle = hexA(col, al); c.lineWidth = Math.max(1.5, T * 0.08); c.stroke();
          for (let i = -3; i <= 3; i++) { const o = i / 3 * h * 0.85, ax = x + tl.px * o + ca * (adv + T * 0.7), ay = y + tl.py * o + sa * (adv + T * 0.7); arrow(ax, ay, tl.a, T * 0.3, hexA(COL.white, 0.85 * al)); }
          const gx = X.sx(tl.gap[0]) + ca * adv, gy = X.sy(tl.gap[1]) + sa * adv, gw = T * tl.gw * 0.5; c.strokeStyle = hexA(COL.safe, 0.95 * al); c.lineWidth = Math.max(4, T * 0.3); c.beginPath(); c.moveTo(gx - tl.px * gw, gy - tl.py * gw); c.lineTo(gx + tl.px * gw, gy + tl.py * gw); c.stroke();
          // its path across the bed (chevrons where the wall will sweep) and its open lane (mint, dashed, the whole way)
          const sp2 = T * tl.span; for (const f2 of [0.3, 0.55, 0.8]) { const cx2 = x + ca * sp2 * f2, cy2 = y + sa * sp2 * f2; for (let i = -2; i <= 2; i++) { const o = i / 2 * h * 0.8; arrow(cx2 + tl.px * o, cy2 + tl.py * o, tl.a, T * 0.26, hexA(col, 0.55 * al)); } }
          c.setLineDash([T * 0.3, T * 0.2]); c.strokeStyle = hexA(COL.safe, 0.8 * al); c.lineWidth = Math.max(2, T * 0.12); c.beginPath(); c.moveTo(gx, gy); c.lineTo(gx + ca * sp2, gy + sa * sp2); c.stroke(); c.setLineDash([]); } } }
    c.restore(); }
  /* ---- the pollen pearls themselves and the pollen in the air (2D: sprites; with the GPU painter they are its batch) ---- */
  let OSPR = null;
  function orbSprite(ci) { if (!OSPR) OSPR = []; if (OSPR[ci]) return OSPR[ci]; const S0 = 64, cv = document.createElement('canvas'); cv.width = cv.height = S0; const c = cv.getContext('2d'), col = OHEX[ci];
    let g = c.createRadialGradient(32, 32, 4, 32, 32, 31); g.addColorStop(0, hexA(col, 0.55)); g.addColorStop(1, hexA(col, 0)); c.fillStyle = g; c.fillRect(0, 0, S0, S0);
    c.fillStyle = 'rgba(70,6,40,.85)'; c.beginPath(); c.arc(32, 32, 15, 0, TAU); c.fill();
    g = c.createRadialGradient(27, 26, 1, 32, 32, 13); g.addColorStop(0, '#FFFFFF'); g.addColorStop(0.35, '#FFF4D8'); g.addColorStop(1, col); c.fillStyle = g; c.beginPath(); c.arc(32, 32, 12.5, 0, TAU); c.fill();
    c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.arc(27, 26, 3.2, 0, TAU); c.fill(); return (OSPR[ci] = cv); }
  function drawOrbs2D(c) { const X = S.X, T = X.Tz(), U = upV(), lift = T * 0.45 * ZKV * 1.4;
    for (let i = 0; i < OB_N; i++) { const st = OB.st[i]; if (st !== 2 && st !== 3) continue; const sp = orbSprite(OB.col[i]), x = X.sx(OB.x[i]) + U[0] * lift, y = X.sy(OB.y[i]) + U[1] * lift, s = T * OT.r * 4.8 * (st === 3 ? 1 + (0.3 - OB.pop[i]) * 3 : 1);
      c.globalAlpha = st === 3 ? Math.max(0, OB.pop[i] / 0.3) : 1; c.drawImage(sp, x - s / 2, y - s / 2, s, s); } c.globalAlpha = 1; }
  function drawPollen2D(c, splintersOnly) { const X = S.X, T = X.Tz(), U = upV(), h = T * ZKV * 1.4;
    for (let i = 0; i < PF_N; i++) { const L = PF.life[i]; if (L <= 0) continue; const k = PF.k[i]; if (splintersOnly && k !== 1) continue; const a = Math.min(1, L / PF.max[i] * 2), x = X.sx(PF.x[i]) + U[0] * PF.z[i] * h, y = X.sy(PF.y[i]) + U[1] * PF.z[i] * h, r = Math.max(1, T * PF.s[i] * 0.5);
      if (k === 1) { c.fillStyle = `rgba(36,70,30,${0.9 * a})`; c.save(); c.translate(x, y); c.rotate(L * 9 + i); c.fillRect(-r * 1.4, -r * 0.35, r * 2.8, r * 0.7); c.restore(); }
      else { c.fillStyle = `rgba(255,236,170,${0.85 * a})`; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); } } }
  function shapePath(c, sh) { const X = S.X, T = X.Tz(), x = X.sx(sh.x), y = X.sy(sh.y); c.beginPath();
    if (sh.k === 'disc') c.arc(x, y, sh.r * T, 0, TAU);
    else if (sh.k === 'ring') { c.arc(x, y, sh.r1 * T, 0, TAU); c.moveTo(x + sh.r0 * T, y); c.arc(x, y, sh.r0 * T, 0, TAU, true); }
    else if (sh.k === 'cone') { c.arc(x, y, sh.len * T, sh.a - sh.spread, sh.a + sh.spread); c.arc(x, y, (sh.r0 || 0) * T, sh.a + sh.spread, sh.a - sh.spread, true); c.closePath(); }
    else if (sh.k === 'sector') { const lo = Math.min(sh.a0, sh.a1), hi = Math.max(sh.a0, sh.a1); c.arc(x, y, sh.r1 * T, lo, hi); c.arc(x, y, sh.r0 * T, hi, lo, true); c.closePath(); }
    else if (sh.k === 'band') { c.arc(x, y, sh.r1 * T, sh.ga + sh.gap / 2, sh.ga - sh.gap / 2 + TAU); c.arc(x, y, sh.r0 * T, sh.ga - sh.gap / 2 + TAU, sh.ga + sh.gap / 2, true); c.closePath(); } }

  /* ---- the bars (in the HUD's place, 20b: m.ownBar): its 300 in one stacked bar, the phase pips, the pearl's state ---- */
  function drawBar(c, W) {
    if (!S || S.mode === 'over' || S.mode === 'intro') return; const m = S.m; if (m.dead && S.mode !== 'dead') return;
    const left = Math.max(0, m.hp), bar = S.barHP, n = Math.max(0, Math.ceil(left / bar - 1e-9)), cur = n ? (left - (n - 1) * bar) / bar : 0, fam = typeof arcFont !== 'undefined' ? arcFont : 'sans-serif';
    S.barShow = S.barShow == null ? n - 1 + cur : S.barShow + ((n - 1 + cur) - S.barShow) * 0.08; if (Math.abs(S.barShow - (n - 1 + cur)) > 1.2) S.barShow = n - 1 + cur;
    const HO = typeof HUD_OBJ !== 'undefined' ? HUD_OBJ : null, hoOn = HO && HO.on && (typeof performance === 'undefined' || performance.now() - HO.t < 500);
    const bw = Math.min(150, W * 0.38), x0 = W - 12 - bw, by = Math.max(10 + Math.min(88, W * 0.24) + 14, hoOn ? HO.y + HO.h + 12 : 0), cols = ['#FF4FA8', '#D23A8A', '#3E8F5A', '#E0183A', '#FFB84A', '#8A3AD0'];
    const lab = (s, x, y, size, col, al) => { c.font = `900 ${size}px ${fam}`; c.textAlign = al || 'left'; c.textBaseline = 'middle'; c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.7)'; c.lineJoin = 'round'; c.strokeText(s, x, y); c.fillStyle = col || '#FFFFFF'; c.fillText(s, x, y); };
    const rr = (x, y, w, h, r) => { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); };
    c.save(); c.globalAlpha = 0.94;
    lab('XOTH', x0, by, 8.5);
    for (let i = 0; i < 4; i++) { const px = x0 + bw - 30 - (3 - i) * 7.5, onP = i < S.phase; c.fillStyle = onP ? (i === 3 ? COL.honeyHi : COL.fuch) : 'rgba(255,255,255,.25)'; c.beginPath(); c.moveTo(px, by - 3.5); c.lineTo(px + 3, by); c.lineTo(px, by + 3.5); c.lineTo(px - 3, by); c.closePath(); c.fill(); }
    const bh = 5, yb = by + 7, ci = Math.max(0, n - 1), under = n > 1 ? cols[(ci - 1) % cols.length] : null, colNow = cols[ci % cols.length];
    c.fillStyle = 'rgba(0,0,0,.55)'; rr(x0 - 1, yb - 1, bw + 2, bh + 2, 4); c.fill();
    if (under) { c.fillStyle = hexA(under, 0.6); rr(x0, yb, bw, bh, 3); c.fill(); }
    const showCur = cl(S.barShow - ci); if (showCur > cur) { c.fillStyle = 'rgba(255,255,255,.7)'; rr(x0, yb, Math.max(6, bw * showCur), bh, 3); c.fill(); }
    if (cur > 0) { c.fillStyle = colNow; rr(x0, yb, Math.max(6, bw * cur), bh, 3); c.fill(); c.fillStyle = 'rgba(255,255,255,.3)'; rr(x0, yb, Math.max(6, bw * cur), bh * 0.4, 2); c.fill(); }
    lab(`×${n}`, x0 + bw, by, 9, '#FFFFFF', 'right');
    let y = yb + bh + 9;
    if (S.mode === 'fight') { if (S.flip) lab('Across the canopy…', x0, y, 7.5, COL.blush);
      else if (S.phase >= 4) lab('The pearl is cracked open', x0, y, 7.5, COL.honeyHi);
      else if (S.exposeT > 0) { lab(`The pearl is open · ${Math.ceil(S.exposeT)}s`, x0, y, 7.5, COL.honeyHi); c.fillStyle = 'rgba(0,0,0,.5)'; rr(x0, y + 5, bw, 3, 2); c.fill(); c.fillStyle = COL.honey; rr(x0, y + 5, bw * cl(S.exposeT / TUNE.arms.open), 3, 2); c.fill(); }
      else lab('The ribs guard the pearl · strike the tentacles', x0, y, 7, '#DFFFE8'); }
    c.restore();
  }

  /* ================= the loading screen, tests ================= */
  function preload(P) { const G = GL(); return G ? G.preload(P) : []; }
  const test = {
    get S() { return S; }, TUNE,
    setBars(n) { if (S) { S.m.hp = Math.max(1, n * S.barHP); S.lastHp = S.m.hp; } },
    skipIntro() { if (S && S.mode === 'intro') S.introT = (S.ck ? TUNE.introCk : TUNE.intro) - 0.01; },
    act(kind, o) { if (!S || S.mode !== 'fight' || S.flip) return null; abortActs(); begin1(kind); return S.acts.map(a => a.kind); },
    noAI(on) { if (S) S.noAI = !!on; },
    expose(s) { if (S) S.exposeT = s; },
    pose: () => (S ? poseNow() : null),
    skip: () => skipScene(),
    // (R13 XO3) a pollen wave now (o.withAct: with that attack begun first, its blows the hazards the route keeps out of); its plan
    orbCast(o) { o = o || {}; if (!S || S.mode !== 'fight' || S.flip) return null; if (S.orbs.cast || S.orbs.live) orbClear(false); if (o.withAct) { abortActs(); begin1(o.withAct); }
      const W = orbCast(true); if (!W) return null; return { pat: W.pat, tele: W.tele, count: W.n, routeLen: W.steps, clear: W.clear, tries: W.tries, hazard: W.hz, routeInHazard: W.inHz, dir: W.dir, v: W.v, ease: W.ease, end: +W.end.toFixed(2), ms: +W.ms.toFixed(1) }; },
    routeAt: () => (S ? routeAt() : null),
    noOrbs(on) { if (S) S.noOrbs = !!on; },
  };
  const api = { begin, stop, active, checkpoint, preload, TUNE, test, get S() { return S; } };
  if (typeof window !== 'undefined') window.R13_XOTH = api;
  return api;
})();
