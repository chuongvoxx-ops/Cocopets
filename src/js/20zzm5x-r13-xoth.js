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
   its motion, the camera's roll is quicker and its effects fewer. */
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
      want: null, stat: { hits: {}, dmgIn: 0, fwd: 0, sealed: 0, freed: 0, phaseAt: {} } };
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
    S.want = { eye: S.phase >= 3 ? 1 : 0.85, look: null, rib: exposed() ? 1 : 0, ribK: 3, yaw: null, glow: 0, wing: S.phase >= 4 ? 1 : S.phase >= 3 ? 0.5 : 0.15, thread: null };
    if (S.mode === 'intro') introTick(dt);
    else if (S.mode === 'dead') deadTick(dt);
    else if (S.mode === 'scene') sceneTick(dt);
    else if (S.mode === 'fight') fightTick(dt, da);
    if (!S || S.mode === 'over') return;
    fxTick(dt);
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
    if (me.dead) { if (S.acts.length) abortActs(); S.idleT = Math.max(S.idleT, 1.6); return; }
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
    const m = S.m, X = S.X; abortActs(); S.phase = p; m.phase = p; S.stat.phaseAt[p] = Math.round(S.ft * 10) / 10; S.idleT = 1.4; S.pick = 0; S.lastHp = m.hp;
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
  function nextAttack() { const L = SEQ[S.phase] || SEQ[1], k = L[S.pick % L.length]; S.pick++; begin1(k); S.idleT = TUNE.idle[S.phase - 1] || 1.6; }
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
      if (cross(A.tell)) { pulse(1); S.fx.push({ kind: 'beat', x: A.x, y: A.y, r0: 0, r1: A.rin, t: 0, life: 0.55 }); X.shake(lowFx() ? 3 : 7, 0.25); if (!me.dead && Math.hypot(me.x - A.x, me.y - A.y) < A.rin + me.r * 0.35) hurt(TUNE.beats.k, { tag: 'beat1', ground: true }); }
      if (cross(A.tell + A.gap)) { pulse(1); S.fx.push({ kind: 'beat', x: A.x, y: A.y, r0: A.rin, r1: C.r, t: 0, life: 0.6 }); X.shake(lowFx() ? 3 : 7, 0.25); if (!me.dead && Math.hypot(me.x - A.x, me.y - A.y) > A.rin - me.r * 0.35) hurt(TUNE.beats.k, { tag: 'beat2', ground: true }); }
      return t >= A.dur; }
    if (A.kind === 'thread') { const T = TUNE.thread, end = (a) => ({ x: A.Pv.x + Math.cos(a) * A.L * T.hold, y: A.Pv.y + Math.sin(a) * A.L * T.hold });
      // the two tendrils: the pivot's tip on the rim, the holder's a little past the middle (its loose tail beyond)
      if (!A.eo) { const u = A.sw0 >= 0 ? cl((t - A.sw0) / T.sweep) : 0, ang = t < A.sw0 ? A.a0 : lerp(A.a0, A.a1, eio(u)), on = t < A.sw0 + T.sweep + 0.35;
        const a = S.tent[A.ti], b = S.tent[A.tj], hp = end(ang); a.wantMode = 'reach'; a.wantQ = toM(A.Pv.x, A.Pv.y, 0.7); a.wantOut = outM(Math.atan2(A.Pv.y - C.y, A.Pv.x - C.x)); a.wantK = on ? sstep(0, 0.6, t / A.tell) : 0; a.wantGlow = 1; a.wantHgt = 1.4;
        b.wantMode = 'reach'; b.wantQ = toM(hp.x, hp.y, 0.7); b.wantOut = outM(ang + A.side * PI / 2); b.wantK = on ? sstep(0, 0.6, t / A.tell) : 0; b.wantGlow = 1; b.wantHgt = 1.2; if (t >= A.sw0) { a.snap = b.snap = true; }
        if (on) W.thread = { i: A.ti, j: A.tj, k: t < A.sw0 ? sstep(0.15, A.tell * 0.8, t) : 1, tail: (1 - T.hold) / T.hold };
        if (t >= A.sw0 && u < 1) { sweepHit(A, 'prev', 'hit', ang); A.prev = ang; }
        if (cross(A.sw0)) { sfx('whoosh'); X.shake(4, 0.2); S.fx.push({ kind: 'sweep', Pv: A.Pv, a0: A.a0, a1: A.a1, L: A.L, t: 0, life: T.sweep + 0.3, echo: false }); } }
      if (A.swE >= 0) { const u = cl((t - A.swE) / T.sweep), ang = lerp(A.a0, A.a1, eio(u));
        if (t >= A.swE && u < 1) { sweepHit(A, 'prevE', 'hitE', ang); A.prevE = ang; }
        if (cross(A.swE)) { pulse(0.8); sfx('whoosh'); S.fx.push({ kind: 'sweep', Pv: A.Pv, a0: A.a0, a1: A.a1, L: A.L, t: 0, life: T.sweep + 0.3, echo: true }); } }
      return t >= A.dur; }
    if (A.kind === 'arms') { const T = TUNE.arms; W.yaw = mAng(A.a); W.ribK = 2.5;
      if (t < A.tell - 0.24) W.rib = Math.max(W.rib, 0.16 + 0.04 * Math.sin(t * 30)); else { W.rib = 1; W.ribK = 14; }
      if (cross(A.tell)) { X.shake(lowFx() ? 5 : 11, 0.3); sfx('crash'); S.exposeT = Math.max(S.exposeT, T.open); S.fx.push({ kind: 'slam', a: A.a, spread: A.spread, x: C.x, y: C.y, len: A.len, t: 0, life: 0.7 });
        if (!me.dead && X.inCone(C.x, C.y, A.a, A.len, A.spread) && Math.hypot(me.x - C.x, me.y - C.y) > 1.2) hurt(T.k, { tag: 'arms', ground: true });
        if (!calm()) for (let i = 0; i < 14; i++) { const aa = A.a + (Math.random() - 0.5) * A.spread * 2, r = 2 + Math.random() * (A.len - 2); try { X.part({ kind: 'spark', x: C.x + Math.cos(aa) * r, y: C.y + Math.sin(aa) * r, vx: (Math.random() - 0.5) * 3, vy: -2 - Math.random() * 2, life: 0.6, max: 0.6, size: 2.5, color: i % 2 ? COL.blush : COL.jade }); } catch (e) {} }
        say('THE PEARL IS OPEN', 'Six seconds: strike the pearl', COL.honeyHi, 1.4); }
      return t >= A.dur; }
    if (A.kind === 'longing') { const T = TUNE.longing;
      for (let j = 0; j < 2; j++) if (cross(T.rec[j])) { let x = me.x, y = me.y; const d = Math.hypot(x - C.x, y - C.y), a = Math.atan2(y - C.y, x - C.x), rho = TUNE.parting.rho;
          // (marks kept off the next safe ring, and inside the bed)
          let rr = d; if (S.phase === 2 && rr < rho + 0.8) rr = rho + 1.35; rr = Math.min(rr, C.r - 0.7); rr = Math.max(rr, TUNE.core + 0.6); x = C.x + Math.cos(a) * rr; y = C.y + Math.sin(a) * rr;
          A.marks.push({ x, y, t: t }); note(j ? 1175 : 880, 0.18, 'sine', 0.04); warn(A, { x, y, r: A.r, life: A.strike - t, max: A.strike - t, paint: () => true }); }
      if (cross(A.strike)) { pulse(1); let hit = false; for (const mk of A.marks) { S.fx.push({ kind: 'lance', x: mk.x, y: mk.y, t: 0, life: 0.5 }); try { X.ring(mk.x, mk.y, 0.2, A.r * 1.3, 0.35, COL.honeyHi, 0.2); } catch (e) {} if (!hit && !me.dead && Math.hypot(me.x - mk.x, me.y - mk.y) < A.r + me.r * 0.4) { hit = true; hurt(T.k, { tag: 'lance', ground: true }); } } sfx('crack'); }
      return t >= A.dur; }
    if (A.kind === 'parting') { const T = TUNE.parting;
      if (t < A.tell) W.glow = Math.max(W.glow, 0.6 * t / A.tell);
      if (cross(A.tell)) { pulse(0.8); sfx('whoosh'); }
      if (t >= A.tell) { A.prevS = A.s; A.s = (t - A.tell) * T.v;
        if (!A.hit && !me.dead) { const px = me.x - C.x, py = me.y - C.y, pu = -px * A.ny + py * A.nx, pn = px * A.nx + py * A.ny, th = T.thick / 2 + me.r * 0.5;
          if (Math.abs(pu) < A.rho + me.r * 0.4) { const arcN = A.rho * Math.sqrt(Math.max(0, 1 - Math.pow(Math.min(1, Math.abs(pu) / A.rho), 2))), q = Math.abs(pn);
            if (q > arcN - 0.15 && q >= A.prevS + arcN - th && q <= A.s + arcN + th) { A.hit = true; hurt(T.k, { tag: 'parting', ground: true }); } } } }
      return t >= A.dur; }
    if (A.kind === 'embrace') { const T = TUNE.embrace, u = cl(t / A.tell);
      A.asg.forEach((ti, n) => { const tp = A.tips[n], a = S.tent[ti]; a.wantMode = 'curl'; a.wantQ = toM(tp.x, tp.y, 0.3); a.wantOut = outM(tp.a); a.wantHgt = 2.2; a.wantK = t < A.tell + 0.4 ? sstep(0, 0.7, u) : 0; a.wantGlow = 0.8; });
      // the cage: while it closes, the pet leaves only through the gap
      if (t < A.tell && !me.dead) { const dx = me.x - A.E.x, dy = me.y - A.E.y, d = Math.hypot(dx, dy), off = Math.abs(angW(Math.atan2(dy, dx) - A.gA)), lim = A.r - me.r - 0.05;
        if (d > lim && d < A.r + 0.6 && off > A.gap / 2 && d > 1e-4) { const k = lim / d; me.x = A.E.x + dx * k; me.y = A.E.y + dy * k; } }
      if (cross(A.tell)) { const d = Math.hypot(me.x - A.E.x, me.y - A.E.y); X.shake(lowFx() ? 4 : 8, 0.25);
        if (!me.dead && d < A.r) { S.stat.sealed++; S.fx.push({ kind: 'shell', x: me.x, y: me.y, t: 0, life: 0.7 }); hurt(T.k, { tag: 'embrace' }); sfx('crack'); }
        else { S.stat.freed++; S.fx.push({ kind: 'free', x: A.E.x, y: A.E.y, t: 0, life: 0.6 }); sfx('sparkle'); }
        S.exposeT = Math.max(S.exposeT, T.expose); }
      return t >= A.dur; }
    if (A.kind === 'wave') { const T = TUNE.wave; if (t < A.tell) W.glow = Math.max(W.glow, t / A.tell);
      if (cross(A.tell)) { pulse(1); sfx('crash'); }
      if (t >= A.tell) { A.prevR = A.r; A.r = (t - A.tell) * T.v;
        if (!A.hit && !me.dead) { const d = Math.hypot(me.x - A.x, me.y - A.y), inGap = Math.abs(angW(Math.atan2(me.y - A.y, me.x - A.x) - A.ga)) < A.gap / 2 - me.r * 0.3 / Math.max(1, d);
          if (!inGap && d > 1.0 && A.r + T.thick / 2 >= d - me.r * 0.5 && A.prevR - T.thick / 2 <= d + me.r * 0.5) { A.hit = true; hurt(T.k, { tag: 'wave', ground: true }); } } }
      return t >= A.dur; }
    return true;
  }
  /* a sweep's swept collision: the angles the filament passed over this frame, along its length from the pivot */
  function sweepHit(A, pk, hk, ang) { if (A[hk] || S.me.dead) return; const me = S.me, T = TUNE.thread, d = Math.hypot(me.x - A.Pv.x, me.y - A.Pv.y), pa = Math.atan2(me.y - A.Pv.y, me.x - A.Pv.x), lo = Math.min(A[pk], ang), hi = Math.max(A[pk], ang), tol = (T.w / 2 + me.r * 0.6) / Math.max(1, d), da = angW(pa - (lo + hi) / 2), half = (hi - lo) / 2 + tol;
    if (d > 0.6 && d < A.L + me.r * 0.5 && Math.abs(da) <= half) { A[hk] = true; if (hurt(T.k, { tag: hk === 'hit' ? 'thread' : 'echo', ground: true }) > 0) { const ta = ang + A.side * PI / 2; me.push = { vx: Math.cos(ta) * 5, vy: Math.sin(ta) * 5, t: 0.16 }; } } }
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
  }

  /* ================= the defeat ================= */
  function onDeath() {
    if (!S || S.mode === 'dead' || S.mode === 'scene' || S.mode === 'over') return; const m = S.m, X = S.X, g = S.g;
    // the clear saved first
    setCheckpoint(false); try { if (typeof R13 !== 'undefined' && R13.markDone) R13.markDone('love'); } catch (e) {}
    S.mode = 'dead'; S.deadT = 0; abortActs(); S.cine = true; g.cineT = Math.max(g.cineT || 0, 0.1); g.slowT = 0; X.flash(0.7, '#FFFFFF'); g.hitStop = Math.max(g.hitStop || 0, 0.12); X.shake(lowFx() ? 6 : 14, 0.7); sfx('crash');
    if (S.flip) { S.flip = null; S.me.ride = null; S.me.z = 0; }
    m.hp = 0; for (const P of S.parts) { try { P.m.dead = true; const i = X.mons.indexOf(P.m); if (i >= 0) X.mons.splice(i, 1); } catch (e) {} } S.parts.length = 0; }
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
    const { X0, Y0, k } = PX(), P = poseNow(), Q = F.begin(c, null);
    try { G.light(Q, P, X0, Y0, k, roll(), 'air');
      for (const f of S.fx) { const u = cl(f.t / f.life);
        if (f.kind === 'beat') { const x = X.sx(f.x), y = X.sy(f.y); Q.ring(x, y, T * lerp(f.r0, f.r1, eout(u)), '#FFE0EC', 0.7 * (1 - u), T * 0.5, 1); Q.glow(x, y, T * f.r1, COL.fuch, 0.18 * (1 - u)); }
        else if (f.kind === 'sweep') { const uu = cl(f.t / (f.life - 0.3)), a = lerp(f.a0, f.a1, eio(uu)), x0 = X.sx(f.Pv.x), y0 = X.sy(f.Pv.y), x1 = X.sx(f.Pv.x + Math.cos(a) * f.L), y1 = X.sy(f.Pv.y + Math.sin(a) * f.L) - (f.echo ? T * 0.8 : 0); Q.rbeam(x0, y0 - (f.echo ? T * 0.8 : 0), x1, y1, T * (f.echo ? 0.32 : 0.22), f.echo ? '#FF8AB0' : '#FF4060', 0.85 * (1 - u * 0.6), 0, 1); if (!cm) Q.rbeam(x0, y0, x1, y1, T * 0.08, '#FFFFFF', 0.6 * (1 - u), 0, 1); }
        else if (f.kind === 'lance') { const x = X.sx(f.x), y = X.sy(f.y); Q.glow(x, y, T * 1.4, COL.honey, 0.5 * (1 - u)); Q.ring(x, y, T * (0.4 + 1.2 * u), '#FFF2C8', 0.7 * (1 - u), T * 0.15, 1); }
        else if (f.kind === 'slam') { for (const s of [-1, 1]) { const a = f.a + s * f.spread, x0 = X.sx(f.x + Math.cos(a) * 2), y0 = X.sy(f.y + Math.sin(a) * 2), x1 = X.sx(f.x + Math.cos(a) * f.len), y1 = X.sy(f.y + Math.sin(a) * f.len); Q.rbeam(x0, y0, x1, y1, T * 0.5, '#DFFFD0', 0.5 * (1 - u), 0, 1); } }
        else if (f.kind === 'shell') { const x = X.sx(f.x), y = X.sy(f.y) - T * 0.5; Q.glow(x, y, T * 1.6, COL.honey, 0.6 * (1 - u)); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.3, rr = T * (0.5 + 1.6 * eout(u)); Q.star(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.8, T * 0.3, 0.8 * (1 - u), '#FFE2A0'); } }
        else if (f.kind === 'free') { Q.glow(X.sx(f.x), X.sy(f.y), T * 2, COL.safe, 0.3 * (1 - u)); }
        else if (f.kind === 'spray') { const x = X.sx(f.x), y = X.sy(f.y), hgt = T * 9; Q.rbeam(x, y, x, y - hgt, T * 1.4, '#E0FFFA', 0.5 * Math.sin(PI * u), 0, 1); if (!cm) for (let i = 0; i < 8; i++) { const v = (u * 2 + i / 8) % 1; Q.star(x + Math.sin(i * 2.3 + t * 3) * T * 0.7, y - v * hgt, T * 0.25, 0.7 * Math.sin(PI * v), '#FFFFFF'); } }
        else if (f.kind === 'call') { const A = G.anchors(P); if (A) { const V = G.view(X0, Y0, k, roll()), p = V.toS(A.comp.c); Q.ring(p[0], p[1], T * (0.6 + 2.5 * u), '#FFF2C8', 0.5 * (1 - u), T * 0.08, 1); } }
        else if (f.kind === 'tight') { const A = G.anchors(P); if (A && !me.dead) { const V = G.view(X0, Y0, k, roll()), p = V.toS(A.comp.c), px = X.sx(me.x), py = X.sy(me.y) - T * 0.5; Q.ebeam(px, py, p[0], p[1], T * 0.12, COL.thread, 0.9 * (1 - u * 0.5), 0.6, 1.6, 2.4); } }
        else if (f.kind === 'hearts') { const x = X.sx(f.x), y = X.sy(f.y) - u * T * 1.2; Q.glow(x, y, T * 0.8, COL.fuch, 0.5 * (1 - u)); Q.star(x, y, T * 0.4, 0.8 * (1 - u), '#FFD0E4'); }
        else if (f.kind === 'shards') { const A = G.anchors(P); if (A) { const V = G.view(X0, Y0, k, roll()), p = V.toS(A.comp.c); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, rr = T * 2.2 * eout(u); Q.star(p[0] + Math.cos(a) * rr, p[1] + Math.sin(a) * rr + u * u * T * 2, T * 0.28, 0.9 * (1 - u), COL.honeyHi); } } } }
      for (const A of S.acts) {
        // the lances falling on the recorded steps; the companion walking them overhead
        if (A.kind === 'longing') { for (const mk of A.marks) { const lead = A.strike - A.t; if (lead < 0.5 && lead > 0) { const x = X.sx(mk.x), y = X.sy(mk.y), z = T * 10 * (lead / 0.5); Q.rbeam(x, y - z - T * 2.2, x, y - z, T * 0.16, COL.honey, 0.9, 0, 1); Q.glow(x, y - z, T * 0.5, COL.honeyHi, 0.6); } } }
        // the parting halves sweeping apart; the wave with its gap
        if (A.kind === 'parting' && A.t >= A.tell) { for (const sg of [-1, 1]) { let p0 = null; for (let i = 0; i <= 14; i++) { const th = i / 14 * PI, ux = Math.cos(th), un = Math.sin(th) * sg, x = C.x + (-A.ny) * ux * A.rho + A.nx * (A.s * sg + un * A.rho), y = C.y + A.nx * ux * A.rho + A.ny * (A.s * sg + un * A.rho), p = [X.sx(x), X.sy(y)]; if (p0) Q.rbeam(p0[0], p0[1], p[0], p[1], T * 0.45, '#FFF0F6', 0.75, 0, 1); p0 = p; } } }
        if (A.kind === 'wave' && A.t >= A.tell && A.r < C.r + 1) { const n = 40; let p0 = null; for (let i = 0; i <= n; i++) { const a = A.ga + A.gap / 2 + i / n * (TAU - A.gap), p = [X.sx(C.x + Math.cos(a) * A.r), X.sy(C.y + Math.sin(a) * A.r)]; if (p0) Q.rbeam(p0[0], p0[1], p[0], p[1], T * 0.55, '#FFD0E4', 0.8, 0, 1); p0 = p; } } }
      // the pet behind the pearl: a ring of light at its feet, so it is never lost
      if (S.mode === 'fight' && !me.dead) { const r0 = roll(), behind = Math.cos(r0) * (me.y - C.y) < -0.3 && Math.hypot(me.x - C.x, me.y - C.y) < 4.2; if (behind) Q.ring(X.sx(me.x), X.sy(me.y), T * 0.55, '#FFFFFF', 0.6, T * 0.08, 1); }
    } finally { F.flush(c); }
    drawAir2D(c, true); }
  /* the plain marks over everything (the companion overhead in Longing; without the GPU painter, the light's 2D stand-ins) */
  function drawAir2D(c, gpu) { const X = S.X, T = X.Tz(), C = S.C;
    for (const A of S.acts) { if (A.kind !== 'longing' || !A.marks.length) continue; const G = GL(), An = G ? G.anchors(poseNow()) : null; if (!An) continue;
      const b = fromM(An.comp.c), pts = [b].concat(A.marks), u = cl(A.t / Math.max(0.1, A.strike - 0.3)), seg = u * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(seg)), w = seg - i, x = lerp(pts[i].x, pts[i + 1].x, w), y = lerp(pts[i].y, pts[i + 1].y, w);
      c.save(); c.globalAlpha = 0.45 * Math.sin(PI * cl(u * 1.1)); c.fillStyle = '#FFF2E0'; c.beginPath(); c.ellipse(X.sx(x), X.sy(y) - T * 1.6, T * 0.42, T * 0.34, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(X.sx(x), X.sy(y) - T * 1.95, T * 0.26, T * 0.22, 0, 0, TAU); c.fill(); c.restore(); }
    if (gpu) return;
    for (const f of S.fx) { const u = cl(f.t / f.life); if (f.kind === 'beat') { c.save(); c.strokeStyle = hexA('#FFE0EC', 0.7 * (1 - u)); c.lineWidth = T * 0.4; c.beginPath(); c.arc(X.sx(f.x), X.sy(f.y), T * lerp(f.r0, f.r1, eout(u)), 0, TAU); c.stroke(); c.restore(); } }
    for (const A of S.acts) { if (A.kind === 'wave' && A.t >= A.tell && A.r < C.r + 1) { c.save(); c.strokeStyle = hexA('#FFD0E4', 0.85); c.lineWidth = T * 0.6; c.beginPath(); c.arc(X.sx(C.x), X.sy(C.y), A.r * T, A.ga + A.gap / 2, A.ga - A.gap / 2 + TAU); c.stroke(); c.restore(); }
      if (A.kind === 'parting' && A.t >= A.tell) { c.save(); c.strokeStyle = hexA('#FFF0F6', 0.85); c.lineWidth = T * 0.5; for (const sg of [-1, 1]) { const cx = C.x + A.nx * A.s * sg, cy = C.y + A.ny * A.s * sg, a0 = Math.atan2(A.ny * sg, A.nx * sg); c.beginPath(); c.arc(X.sx(cx), X.sy(cy), A.rho * T, a0 - PI / 2, a0 + PI / 2); c.stroke(); } c.restore(); } } }
  /* the floor: the bed of petals, the boss's shadows, then its attacks' marks on the petals */
  function drawGround(c) { const X = S.X, G = GL(), T = X.Tz(), t = S.bt, cm = calm(), F = G && G.fg(), C = S.C, me = S.me;
    if (G) { const X0 = X.sx(C.x), Y0 = X.sy(C.y); G.drawBed(c, S.flower, 0.5 + 0.5 * Math.sin(t * 1.1) + S.pose.beat * 0.8, X0, Y0, T, roll()); }
    if (F && S.mode !== 'over') { const { X0, Y0, k } = PX(), Q = F.begin(c, null); try { G.light(Q, poseNow(), X0, Y0, k, roll(), 'floor'); } finally { F.flush(c); } }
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
  };
  const api = { begin, stop, active, checkpoint, preload, TUNE, test, get S() { return S; } };
  if (typeof window !== 'undefined') window.R13_XOTH = api;
  return api;
})();
