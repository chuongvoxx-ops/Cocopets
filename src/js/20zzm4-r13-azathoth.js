/* ---------- (v573 AZ) AZATHOTH, THE ETERNAL CHAOS: Fear's guardian at Whiskling Cliff (Rift 13, the user's brief docs/RIFT13-BRIEF.md) ----------
   When the two hundred of the Hanging Maw are down, every lantern pulls toward the sea and Azathoth rises beside the broad promontory
   (Whiskling Cliff, 20zzm's mark G): a gigantic floating mass of flesh over the void at the cliff's north rim, its maw facing the town,
   eight tentacles each ending in a toothed mouth (R13_AZA_GL, 20zzm4a: a live 3D model, one GPU pass a frame). The stage is won when
   it falls: then Whiskling Cliff is the way out (20zzm's exit and the rift's winStage).
   300 HEALTH BARS, FIVE PHASES (one-way state transitions, each with its own explicit trigger, never repeated):
     I   Hunger Without End      300 -> 225   its five attacks introduced one at a time, then in turn, one at a time
     II  The Bound and the Devouring 225 -> 150   at 225 it is shielded (invulnerable) and summons the Devouring Colossus and the
                                 Leech Horror (35 bars each). They regenerate each other while near (a visible link). Two anchors on
                                 the cliff: a monster led into an anchor's ring is bound there for exactly 30 seconds (a visible
                                 countdown). Draw the free one out of range (the link breaks), kill it before the binding expires. On
                                 timeout the bound one breaks free; a pair reunited regenerates again; once one dies the link is gone
                                 for good; the other's death lifts the shield. Then on down to 150.
     III Unshielded Catastrophe  150 -> 45    CHAOS PIERCES SHIELDS (its blows go through the pet's shields); its attacks in pairs
                                 (Hollow Breath + Mawfall, Ravenous Spiral + Chaos Pulse, Life Siphon + Mawfall) and the three-part
                                 catastrophe (a breath, a travelling pulse, staggered mouth impacts: warnings and impacts in that order).
     IV  Feast of the Living Spring  at 45: once an attempt, exactly 100 of the brood climb out of the spring; while any live it
                                 drains the spring (0.5% of its health a second, 1.5 bars, never past 40%: 120 bars); it can be hurt
                                 throughout; the drain stops the moment the hundredth dies. Phase III's patterns resume. Crossing 45
                                 again never brings another wave.
     V   Eternal Chaos           30 -> 0      the patterns overlap faster; the body heaves harder, the air round it bends, its mouths
                                 burn brighter; the danger zones stay readable.
   ITS ATTACKS (every one warned on the floor first through X.warn; the warning and the blow on one combat clock, held by the game's pauses):
     Hollow Breath     the maw turns to the pet and inhales (debris drawn in, a vortex at its lips); a broad cone is locked; a
                       pressure wave blasts through it. Step out to either side.
     Mawfall           tooth-ringed circles lock on the floor; tentacle mouths rear over them and strike them in sequence.
     Ravenous Spiral   tentacles rear back and sweep the floor through announced arcs (gaps between them); the hit follows the
                       moving mouth (swept: whatever the tentacle passed over this frame).
     Chaos Pulse       either a shockwave rolling out from it across the cliff (its leading edge hits: dodge or jump it) or the
                       outer cliff marked to detonate (the ground close under it is the safe place for a moment).
     Life Siphon       a circle marked under the pet; a tentacle mouth hangs over it and drains at a fixed beat for a few seconds:
                       leave the circle (or break its line of sight). It heals by a share of the health the pet actually lost
                       (whatever a shield absorbed heals nothing); the stolen life runs home along the tentacle.
   DEBUFFS: every 30 s of the fight one more (never one already on), each for 90 s, at most three (so the oldest expires as the
     fourth comes): Withering (healing received -40%), Frailty (its blows +25%), Enfeeblement (the pet's blows on it and its
     summons -25%), Heavy Blood (movement -15%), Discord (cooldowns recover 30% slower). Their icons and seconds left under its bars.
   THE CHECKPOINT: once it has risen the run remembers it (st.rift.r13.fk = the run): a failed attempt, a retry or a reload starts the
     Fear stage at Whiskling Cliff with the two hundred still beaten (20zzm's makeFear asks R13_AZA.checkpoint); everything of the
     encounter (its health, phases, debuffs, the pair, the bindings, the spring, its timers) is made fresh.
   Without WebGL: the plain 2D picture of the same rig (R13_AZA_GL.draw2D); without the GPU painter its light is left out and the
   floor's warnings are the engine's own 2D ones. lowFx and reduced motion calm its motion and its effects. */
const R13_AZA = (() => {
  const TAU = Math.PI * 2, PI = Math.PI;
  const cl = (u, a, b) => (u < (a == null ? 0 : a) ? (a == null ? 0 : a) : u > (b == null ? 1 : b) ? (b == null ? 1 : b) : u), lerp = (a, b, u) => a + (b - a) * u;
  const sstep = (a, b, x) => { const u = cl((x - a) / (b - a)); return u * u * (3 - 2 * u); }, eout = u => 1 - Math.pow(1 - cl(u), 3);
  const angW = a => Math.atan2(Math.sin(a), Math.cos(a));
  const lowFx = () => !!(typeof st !== 'undefined' && st && st.lowFx);
  const calm = () => lowFx() || (typeof reduceMotion !== 'undefined' && !!reduceMotion);
  const GL = () => (typeof R13_AZA_GL !== 'undefined' ? R13_AZA_GL : null);
  const hexA = (h, a) => { const n = parseInt(String(h).slice(1, 7), 16) || 0; return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${cl(a)})`; };
  const COL = { red: '#FF3A4A', mag: '#E04A9A', plum: '#8A3AD0', ivory: '#F4EADA', ember: '#FF7A4A', life: '#FFB0C8', spring: '#7FF0D0', bind: '#E8E0CC', gold: '#FFE2A0', violet: '#B07CF0' };

  /* ================= the tuning ================= */
  const TUNE = {
    bars: 300, barMon: 0.62,       // its health in bars; a bar is this share of an average Fear monster's health (the rift's own measure, whatever its ease)
    addBars: 35, addBarMon: 0.3,   // the bound pair: 35 bars each, of this share
    dmgK: 1.6,                     // its unit blow, x a latchling's (the rift's own measure); each attack's own share below
    r: 2.3, home: 6.6, push: 2.1,  // its hit radius; how far north of the cliff's centre it hangs; the pet eased out from under it
    intro: 5.4, death: 5.2,
    idle: [2.3, 4.6, 1.9, 2.0, 1.35],   // the breath between attacks, by phase (II: while shielded the pair do the work)
    cut2: 225, cut3: 150, cut4: 45, cut5: 30,
    debEvery: 30, debDur: 90, debMax: 3,
    breath: { tell: [1.75, 1.6, 1.4, 1.4, 1.2], len: 16, spread: 0.5, k: 1.55, push: 6 },
    maw: { n: [3, 3, 4, 4, 5], r: 1.45, first: 1.25, gap: [0.42, 0.4, 0.34, 0.34, 0.3], k: 1.3 },
    spiral: { arcs: [1, 1, 2, 2, 2], L: 10, w: 1.15, tell: [1.35, 1.3, 1.1, 1.1, 0.95], sweep: 0.95, arc: 1.2, k: 1.35 },
    pulse: { tell: [1.65, 1.6, 1.35, 1.35, 1.15], v: 8.5, thick: 0.85, safe: 4.4, k: 1.25 },
    siphon: { r: 2.35, tell: 0.95, dur: 4.2, tick: 0.5, k: 0.26, heal: 0.6 },
    pair: { regen: 0.055, link: 7.5, anchorR: 1.4, hold: 30, spd: [1.55, 2.3], biteR: 1.35, biteTell: 0.75, k: [1.35, 0.9], cd: [2.4, 1.6] },
    spring: { n: 100, heal: 0.005, cap: 0.4, hpK: 0.32, dmgK: 0.55, burst: 10, every: 0.32 },
  };
  const PH_NAMES = [null, 'Hunger Without End', 'The Bound and the Devouring', 'Unshielded Catastrophe', 'Feast of the Living Spring', 'Eternal Chaos'];
  const DEB = [
    { id: 'wither', name: 'Withering', sub: 'healing received is reduced', col: '#9AD07A', k: 0.4 },
    { id: 'frail', name: 'Frailty', sub: 'its blows hurt more', col: '#FF6A7A', k: 0.25 },
    { id: 'enfeeble', name: 'Enfeeblement', sub: 'your blows land softer', col: '#C8A0FF', k: 0.25 },
    { id: 'heavy', name: 'Heavy Blood', sub: 'you move more slowly', col: '#C83A4A', k: 0.85 },
    { id: 'discord', name: 'Discord', sub: 'skills recover more slowly', col: '#7FC8FF', k: 0.3 },
  ];
  const DEB_BY = {}; for (const d of DEB) DEB_BY[d.id] = d;

  let S = null;   // the fight in progress
  const sfx = (k, ...a) => { const s = S && S.X && S.X.sfx; if (s && s[k]) try { s[k](...a); } catch (e) { /* (no sound) */ } };
  const say = (t, sub, col, dur) => { try { S.X.banner(t, sub || '', col || COL.mag, dur || 2.4, true); } catch (e) {} };
  try { if (typeof BEL !== 'undefined' && BEL && Array.isArray(BEL.onRelease)) BEL.onRelease.push(() => { if (S) stop(); if (GL()) GL().release(); }); } catch (e) { /* (no hook) */ }

  /* ================= the checkpoint (the run remembers that it rose) ================= */
  function checkpoint(R) { return !!(R && R.run && R.fk === R.run); }
  function setCheckpoint(on) { try { const R = typeof R13 !== 'undefined' && R13.run ? R13.run() : null; if (!R) return; if (on) R.fk = R.run; else delete R.fk; if (typeof saveLocalNow === 'function') saveLocalNow(); else if (typeof saveSoon === 'function') saveSoon(); } catch (e) {} }

  /* ================= the fight ================= */
  /* begin(X, H, self, { cx, cy, r }): the cliff's centre and radius. True when it has begun (false: no fight here, the caller's plain exit) */
  function begin(X, H, self, arena) {
    if (S) stop(); if (!X || !X.mons || !X.spawnMon) return false;
    const g = X.g, me = X.me, a = arena || {}, C = { x: a.cx != null ? a.cx : me.x, y: a.cy != null ? a.cy : me.y - 6, r: a.r || 7.6 };
    // its measure: an average Fear monster's health and a latchling's blow, as this rift makes them (a probe, taken straight back out)
    let monHp = 300, monDmg = 30; try { const fk = X.F && X.F.rift && X.F.rift.foeK, hpk = fk ? fk.mon : 1; let tot = 0, n = 0;
      for (const t of ['latchling', 'galehound', 'bellwidow', 'hollowchoir']) { const pr = X.spawnMon(t, C.x, C.y, { pack: 500 }); if (!pr) continue; const i = X.mons.indexOf(pr); if (i >= 0) X.mons.splice(i, 1); tot += pr.maxhp * hpk * [7, 5, 4, 4][n]; n++; if (t === 'latchling') monDmg = pr.dmg; }
      if (n === 4) monHp = tot / 20; } catch (e) { /* (the defaults) */ }
    const barHP = Math.max(1, monHp * TUNE.barMon), hp = barHP * TUNE.bars, bx = C.x, by = C.y - TUNE.home;
    const m = { type: 'r13aza', boss: 'r13aza', fiend: 'r13aza', azaBoss: true, bk: { id: 'r13aza', name: 'Azathoth', title: 'The Eternal Chaos', ai: 'r13aza', spd: 0 }, mini: false, lesser: false, bname: 'Azathoth',
      x: bx, y: by, r: TUNE.r, hp, maxhp: hp, spd: 0, dmg: monDmg * TUNE.dmgK, xp: 600, color: '#5A0E26', glow: COL.mag, aggro: true, act: 'enter', actT: 0, phase: 0, cd: 9, z: 0, t: 0, flash: 0, burn: 0, burnD: 0, venom: 0, venomT: 0,
      chill: 0, freeze: 0, stun: 0, kbx: 0, kby: 0, atkCd: 0, mv: 2, hitSq: 0, ph: 0, wob: 0, face: 1, step: 0, flank: 0, still: true, landed: true, noTouch: true, foeK: 1 };
    m.guardFn = () => guardK(m);
    S = { X, H, self, mod: self && self.mod, g, me, m, C, room: !!a.room, barHP, monHp, monDmg, phase: 1, mode: 'intro', t: 0, bt: 0, ft: 0, introT: 0, deadT: 0, acts: [], pick: 0, seq: 0, idleT: 1.5,
      tent: [], deb: [], debT: 0, debN: 0, lastHp: me.hp, lastCur: -1, pair: null, anchors: [], spring: null, springDone: false, fx: [], objs: [], orig: null, cine: true, shieldHit: 0, lastG: null,
      pose: { open: 1, inhale: 0, blast: 0, glow: 0, shield: 0, yaw: 0, rise: 0, dead: 0, intens: 1 }, want: null, seen: {}, stat: { hits: {}, dmgIn: 0, healed: 0, springHeal: 0, binds: 0, breaks: 0, phaseAt: {} } };
    for (let i = 0; i < 8; i++) S.tent.push({ k: 0, q: null, mode: 'strike', open: null, glow: 0, bite: 0, gulp: -1, wind: 0 });
    // the anchors (Phase II) and the spring (Phase IV) on the cliff
    S.anchors = [{ x: C.x - C.r * 0.68, y: C.y + 1.6, t: 0, bound: null, cool: 0 }, { x: C.x + C.r * 0.6, y: C.y + 3.4, t: 0, bound: null, cool: 0 }];
    S.springP = { x: C.x - 0.6, y: C.y + 2.4 };
    X.mons.push(m); g.boss = m; g.bossShow = null; g.shownBoss = true; g.bossIntro = TUNE.intro;
    m.ownBar = (c, W) => { try { drawBar(c, W); } catch (e) { /* (its bar this frame) */ } }; m.goalFn = () => goalText();
    // its body and its light: objects of the stage drawn in depth order with everything standing (H.obj)
    if (H && H.obj) { S.objs.push(H.obj({ x: m.x, y: m.y, dy: 2.5, kind: 'azaBody', r: 0, label: '', draw: c => safe(c, drawBody) }));
      S.objs.push(H.obj({ x: m.x, y: m.y, dy: 1e5, kind: 'azaAir', r: 0, label: '', draw: c => safe(c, drawAir) })); }
    hook(S.mod);
    try { const api = typeof arc !== 'undefined' && arc && arc.game; if (api && typeof api.destroy === 'function') { const d0 = api.destroy, dw = function () { try { stop(); } catch (e) {} return d0.apply(this, arguments); }; api.destroy = dw; S.api = api; S.d0 = d0; S.dw = dw; } } catch (e) { /* (the stage's own stop) */ }
    setCheckpoint(true);
    g.cineT = Math.max(g.cineT || 0, 0.1); sfx('hum'); X.shake(3, 0.8);
    return true;
  }
  const safe = (c, f) => { try { c.save(); f(c); } catch (e) { if (typeof console !== 'undefined') console.warn('Azathoth: draw', e); } finally { c.restore(); } };
  const bars = () => Math.max(0, Math.ceil(Math.max(0, S.m.hp) / S.barHP - 1e-9));
  const barsF = () => Math.max(0, S.m.hp / S.barHP);
  const deb = id => S && S.deb.some(d => d.id === id);
  // the pet's blows on it: none through the shield; Enfeeblement softens them
  function guardK(m) { if (!S || S.m !== m) return 1; if (S.shieldOn) { S.shieldHit = 1; return 0; } return deb('enfeeble') ? 1 - DEB_BY.enfeeble.k : 1; }
  /* its blow on the pet (k x its unit blow): Frailty adds to it; from Phase III it pierces the pet's shields; returns the health the pet lost */
  function hurt(k, o) { o = o || {}; const me = S.me, m = S.m, g = S.g; if (me.dead || S.mode !== 'fight') return 0;
    const d = m.dmg * k * (deb('frail') ? 1 + DEB_BY.frail.k : 1), before = me.hp, pierce = S.phase >= 3 || o.pierce; let keep = null;
    if (pierce) { keep = [g.guardHP, g.shieldT]; g.guardHP = 0; g.shieldT = 0; }
    let ok = false; try { ok = S.X.hurtPet(d, m, o.ground ? { ground: true } : null); } finally { if (keep) { if (g.guardHP === 0) g.guardHP = keep[0]; if (g.shieldT === 0) g.shieldT = keep[1]; } }
    const lost = ok ? Math.max(0, before - me.hp) : 0; if (ok) { S.stat.dmgIn += lost; S.stat.hits[o.tag || '?'] = (S.stat.hits[o.tag || '?'] || 0) + 1; if (pierce && keep && (keep[0] > 0 || keep[1] > 0) && !S.seen.pierce) { S.seen.pierce = true; S.X.text(me.x, me.y - 1.6, 'Chaos pierces your shield!', COL.mag, 13); } }
    S.lastHp = me.hp; return lost; }

  /* ---- the stage module's hooks, chained for the fight and handed back after ---- */
  function hook(mod) {
    if (!mod) return; const O = S.orig = {};
    const wrap = (k, f) => { O[k] = { had: Object.prototype.hasOwnProperty.call(mod, k), v: mod[k] }; mod[k] = f; };
    const call = (k, ...a) => { const o = O[k]; return o && typeof o.v === 'function' ? o.v.apply(mod, a) : undefined; };
    wrap('update', dt => { const r = call('update', dt); step(dt); return r; });
    wrap('drawGround', c => { call('drawGround', c); if (S) safe(c, drawGround); });
    wrap('cam', () => (S && S.mode !== 'over' ? camOf() : call('cam') || null));
    wrap('goal', () => (S && S.mode !== 'over' ? goalText() : call('goal')));
    wrap('hint', () => (S && S.mode !== 'over' ? hintObj() : call('hint') || null));
    wrap('onBossDeath', mm => (S && mm === S.m ? (onDeath(), true) : !!call('onBossDeath', mm)));
    S.modRef = mod; }
  function unhook() { const mod = S && S.modRef, O = S && S.orig; if (!mod || !O) return; for (const k in O) { if (O[k].had) mod[k] = O[k].v; else delete mod[k]; } S.orig = null; S.modRef = null; }

  /* ---- the camera: its whole body (raised tentacles and all) under the top HUD, the pet above the buttons ---- */
  const CAM = { top: 150, bot: 220, z: 0.72, zMin: 0.42, zIn: 1.0 };
  function camOf() { const m = S.m, me = S.me, X = S.X, g = S.g, Hh = X.H(), TS = X.Tz() / Math.max(0.05, g.zoom || 1), room = Math.max(120, Hh - CAM.top - CAM.bot);
    const rise = S.pose.rise, topY = m.y - (S.mode === 'intro' ? 1.5 + 7.6 * rise : S.mode === 'dead' ? 8.5 - 4 * S.pose.dead : 9.3), botY = S.mode === 'fight' && !me.dead ? Math.max(me.y + 1.0, m.y + 3.5) : m.y + 5.5, span = Math.max(1, botY - topY);
    const z = Math.max(CAM.zMin, Math.min(CAM.z, room / (span * TS))) * CAM.zIn;
    const yTop = topY + (Hh / 2 - CAM.top) / (TS * z), yBot = botY - (Hh / 2 - CAM.bot) / (TS * z), y = Math.max(yBot, Math.min(yTop, (topY + botY) / 2 + 1.5));
    const x = S.mode === 'fight' && !me.dead ? lerp(m.x, me.x, 0.55) : m.x;
    return { x, y, k: 0.9, zoom: z }; }
  function goalText() { if (!S) return ''; if (S.mode === 'dead') return 'Azathoth falls'; if (S.mode === 'intro') return 'Azathoth rises';
    let s = `Azathoth · ${bars()} bars · Phase ${S.phase}/5`;
    if (S.shieldOn && S.pair) { const alive = S.pair.list.filter(p => !p.m.dead); s += ` · shielded: ${alive.map(p => p.name).join(' and ')} live`; }
    if (S.spring && S.spring.alive > 0) s += ` · the spring: ${S.spring.alive} of 100 feeding`;
    return s; }
  function hintObj() { if (!S || S.mode !== 'fight' || !S.pair || !S.shieldOn) return null; const free = S.anchors.find(a => !a.bound && a.cool <= 0); return free && !S.pair.list.some(p => p.bound) ? free : null; }

  /* ================= the step (every frame) ================= */
  function step(dt) {
    if (!S) return; const g = S.g; if (S.lastG === g.t) return; S.lastG = g.t;
    dt = Math.min(0.25, Math.max(0, dt || 0)); S.t += dt; S.bt += dt * (S.phase >= 5 ? 1.25 : 1);
    const m = S.m, me = S.me, X = S.X, held = g.stopT > 0 || (g.cineT > 0 && !S.cine), da = held || S.mode !== 'fight' ? 0 : dt;
    S.da = da; S.ft += da;
    for (const a of S.tent) { a.wantK = 0; a.wantQ = null; a.wantMode = 'strike'; a.wantOpen = null; a.wantGlow = 0; a.wantBite = 0; a.wantWind = 0; a.snap = false; }
    S.want = { open: 1, inhale: 0, blast: 0, glow: 0, yaw: 0, intens: S.phase >= 5 ? 2 : S.phase >= 3 ? 1.3 : 1 };
    if (S.mode === 'intro') introTick(dt);
    else if (S.mode === 'dead') deadTick(dt);
    else if (S.mode === 'fight') fightTick(dt, da);
    if (!S || S.mode === 'over') return;
    fxTick(dt);
    poseTick(dt);
    for (const o of S.objs) { o.x = m.x; o.y = m.y; }
    if (S.cine) g.cineT = Math.max(g.cineT || 0, 0.05);
  }
  function introTick(dt) {
    const m = S.m, X = S.X, g = S.g, t0 = S.introT; S.introT += dt; const t = S.introT, cross = x => t0 < x && t >= x;
    S.pose.rise = sstep(0.6, 4.2, t); S.want.open = t < 3.6 ? 0.8 : 1.25; S.want.inhale = t > 3.6 && t < 4.6 ? 1 : 0;
    if (cross(0.6)) { sfx('whoosh'); X.shake(4, 1.4); }
    if (t > 0.6 && t < 4 && Math.random() < dt * (calm() ? 3 : 9)) { const a = Math.random() * PI - PI, x = m.x + Math.cos(a) * 4, y = m.y - 0.5 + Math.sin(a) * 1; try { X.part({ kind: 'spark', x, y, vx: (Math.random() - 0.5) * 2, vy: -3 - Math.random() * 3, life: 0.8, max: 0.8, size: 3, color: '#BFE8F0' }); } catch (e) {} }
    if (cross(4.0)) { X.shake(lowFx() ? 6 : 14, 0.8); X.flash(0.25, '#FFB0C8'); sfx('crash'); try { X.ring(m.x, m.y + 1, 0.4, 9, 0.9, COL.mag, 0.3); } catch (e) {} }
    if (cross(4.3)) { X.banner('AZATHOTH', 'The Eternal Chaos', COL.mag, 3.0, true, true); sfx('roar'); }
    if (t >= TUNE.intro) { S.mode = 'fight'; S.cine = false; g.cineT = 0; m.act = 'fight'; S.pose.rise = 1; S.idleT = 1.0; S.lastHp = S.me.hp;
      say(`PHASE I · ${PH_NAMES[1].toUpperCase()}`, 'Watch the maw and the mouths: each attack shows where it lands', COL.mag, 2.6); }
  }

  /* ---- the fight ---- */
  function fightTick(dt, da) {
    const m = S.m, me = S.me, g = S.g, X = S.X;
    if (m.dead) return;
    phaseCheck();
    debuffTick(dt, da);
    if (S.pair) pairTick(da);
    if (S.spring) springTick(dt, da);
    S.shieldHit = Math.max(0, S.shieldHit - dt * 3);
    if (me.dead) { if (S.acts.length) abortActs(); S.idleT = Math.max(S.idleT, 1.6); return; }   // (the pet down: its attacks called off; the next pet in finds it waiting)
    // its attacks, each on its own clock (the combat clock: held while the game holds)
    for (let i = S.acts.length - 1; i >= 0; i--) { const A = S.acts[i]; A.t += da; if (actTick(A, da)) S.acts.splice(i, 1); }
    if (!S.acts.length && !S.noAI) { S.idleT -= da; if (S.idleT <= 0) nextAttack(); }
    // the pet eased out from under its body (it is passed round, not through)
    if (!me.leap) { const dx = me.x - m.x, dy = me.y - m.y, d = Math.hypot(dx, dy); if (d < TUNE.push && d > 1e-4) X.moveEnt(me, dx / d * (TUNE.push - d) * 0.5, dy / d * (TUNE.push - d) * 0.5, 0); }
  }
  /* the phases: each crossing a one-way transition with its own trigger */
  function phaseCheck() {
    const m = S.m, b = barsF();
    if (S.phase === 1 && b <= TUNE.cut2) { m.hp = Math.min(m.hp, TUNE.cut2 * S.barHP); toPhase(2); }
    else if (S.phase === 2 && !S.shieldOn && S.pair && S.pair.done && b <= TUNE.cut3) toPhase(3);
    else if (S.phase === 3 && b <= TUNE.cut4) toPhase(4);
    else if (S.phase === 4 && b <= TUNE.cut5) toPhase(5);
    if (S.phase === 2 && S.shieldOn) m.hp = Math.max(m.hp, TUNE.cut2 * S.barHP - 1e-6);   // (nothing gets through the shield)
  }
  function toPhase(p) {
    const m = S.m, X = S.X; abortActs(); S.phase = p; m.phase = p; S.stat.phaseAt[p] = Math.round(S.ft * 10) / 10; S.idleT = 1.6; S.pick = 0; S.seq = 0;
    X.flash(0.25, p >= 5 ? '#FF6A9A' : '#E8B0FF'); X.shake(lowFx() ? 6 : 12, 0.6); sfx('hum'); try { X.ring(m.x, m.y + 1, 0.5, 8, 1, COL.mag, 0.35); } catch (e) {}
    for (let i = 0; i < 3; i++) try { X.drop(i % 2 ? 'mp' : 'hp', m.x + (Math.random() - 0.5) * 4, m.y + 3 + Math.random() * 2); } catch (e) {}
    const ro = ['', 'I', 'II', 'III', 'IV', 'V'][p];
    if (p === 2) { say(`PHASE II · ${PH_NAMES[2].toUpperCase()}`, 'It hides behind a shield: bind one at an anchor, draw the other away and kill it', COL.violet, 3.2); startPair(); }
    else if (p === 3) say(`PHASE III · CHAOS PIERCES SHIELDS`, 'Its attacks come together now, and go through your shields', COL.mag, 3.0);
    else if (p === 4) { if (!S.springDone) { S.springDone = true; say(`PHASE IV · ${PH_NAMES[4].toUpperCase()}`, 'A hundred climb out of the spring: while they live, it drinks', COL.spring, 3.2); startSpring(); } }
    else if (p === 5) say(`PHASE V · ${PH_NAMES[5].toUpperCase()}`, 'The last thirty bars', '#FF6A9A', 3.0);
    else say(`PHASE ${ro}`, PH_NAMES[p], COL.mag, 2.2);
  }

  /* ---- what it does next ---- */
  const P1_ORDER = ['breath', 'maw', 'spiral', 'pulse', 'siphon'];
  const COMBOS = ['breath+maw', 'spiral+pulse', 'siphon+maw', 'cata'];
  function nextAttack() {
    const p = S.phase; let k;
    if (p === 1) k = S.pick < 5 ? P1_ORDER[S.pick] : P1_ORDER[(S.pick * 3 + Math.floor(S.ft)) % 5];
    else if (p === 2) k = S.shieldOn ? ['maw', 'siphon', 'spiral'][S.pick % 3] : P1_ORDER[S.pick % 5];
    else if (p === 4 && S.spring && S.spring.alive > 0) k = ['maw', 'pulse'][S.pick % 2];
    else k = S.pick % 3 === 2 && p < 5 ? P1_ORDER[(S.pick + 1) % 5] : COMBOS[S.seq++ % 4];
    S.pick++;
    for (const kk of k.split('+')) start(kk, k.indexOf('+') >= 0 ? k : null);
  }
  const kP = () => S.phase - 1;
  /* the ground point under its maw (where breath and pulses come from) */
  function origin() { const m = S.m, G = GL(), A = G ? G.anchors(poseNow()) : null; return A ? { x: m.x + A.maw[0], y: m.y + A.maw[1] * G.GY } : { x: m.x, y: m.y + 0.8 }; }
  function poseNow() { return Object.assign({ t: S.bt, tent: S.tent.map(a => ({ k: a.k, q: a.q, mode: a.mode, open: a.open, glow: a.glow, bite: a.bite, gulp: a.gulp, wind: a.wind })) }, S.pose); }
  const toM = (x, y, z) => [x - S.m.x, (y - S.m.y) / (GL() ? GL().GY : 0.72), z || 0];
  // a warning on the floor (the engine's, X.warn); its painting suppressed once the attack is called off
  function warn(A, o) { const tok = A; S.X.warn(Object.assign({ own: 'enemy', src: S.m }, o, { drawn: () => !!(tok.dead) || (o.paint ? o.paint() : false) })); }
  /* a tentacle for a target on the floor: the nearest free one on that side */
  function pickTent(x, used, prefer) { const left = x < S.m.x, cand = prefer || (left ? [4, 2, 0, 6] : [5, 3, 1, 7]); for (const i of cand) if (!used.includes(i)) return i; for (let i = 0; i < 8; i++) if (!used.includes(i)) return i; return 0; }
  function start(kind, combo) {
    const k = kP(), me = S.me, m = S.m, X = S.X, O = origin(), busy = S.acts.reduce((a, A) => a.concat(A.tents || []), []); let A = null;
    const aim = (x, y) => Math.atan2(y - O.y, x - O.x);
    if (kind === 'breath') { const a = aim(me.x, me.y), T = TUNE.breath; A = { kind, t: 0, tell: T.tell[k], a, x: O.x, y: O.y, len: T.len, spread: T.spread, dur: T.tell[k] + 0.9, tents: [] };
      warn(A, { shape: 'cone', x: O.x, y: O.y, a, len: T.len, spread: T.spread, life: A.tell, max: A.tell, color: COL.red }); sfx('hum'); }
    else if (kind === 'maw') { const T = TUNE.maw, n = T.n[k], pts = [], used = busy.slice(); A = { kind, t: 0, list: [], dur: 0, tents: [] };
      // the circles: on the pet, then round it (never stacked; in a combination laid so a way out stays open: see placeMaw)
      const P = placeMaw(n, combo); for (let i = 0; i < P.length; i++) { const p = P[i], at = T.first + (combo === 'breath+maw' ? 0.55 : 0) + i * T.gap[k], ti = pickTent(p.x, used); used.push(ti); A.tents.push(ti);
        A.list.push({ x: p.x, y: p.y, r: T.r, at, ti, hit: false }); warn(A, { x: p.x, y: p.y, r: T.r, life: at, max: at, color: COL.red }); }
      A.dur = A.list.length ? A.list[A.list.length - 1].at + 0.9 : 0.5; sfx('whoosh'); }
    else if (kind === 'spiral') { const T = TUNE.spiral, n = T.arcs[k], tell = T.tell[k], pa = aim(me.x, me.y); A = { kind, t: 0, tell, list: [], dur: tell + T.sweep + 0.7, tents: [] };
      // the arcs: the first through the pet; a second on the far side, a gap between them; each swept one way by one tentacle
      for (let i = 0; i < n; i++) { const mid = i === 0 ? pa + (Math.random() < 0.5 ? -0.25 : 0.25) : pa + (Math.random() < 0.5 ? 1 : -1) * (T.arc + 0.7 + Math.random() * 0.25), dir = i % 2 ? -1 : 1, a0 = mid - dir * T.arc / 2, a1 = mid + dir * T.arc / 2;
        const ti = pickTent(O.x + Math.cos(mid) * 4, busy.concat(A.tents), Math.cos(mid) < 0 ? [4, 2] : [5, 3]); A.tents.push(ti);
        A.list.push({ a0, a1, mid, ti, prev: a0, hit: false, ox: O.x, oy: O.y });
        warn(A, { shape: 'cone', x: O.x, y: O.y, a: mid, len: T.L, spread: T.arc / 2 + 0.08, life: tell, max: tell, color: '#FF7A4A' }); }
      sfx('whoosh'); }
    else if (kind === 'pulse') { const T = TUNE.pulse, outer = combo !== 'spiral+pulse' && (S.phase >= 3 ? S.pick % 2 === 0 : S.pick % 2 === 1) && combo !== 'cata', tell = T.tell[k] + (combo === 'spiral+pulse' ? 0.5 : 0);
      A = { kind, t: 0, tell, outer, x: O.x, y: O.y, r: 0, prevR: 0, hit: false, dur: outer ? tell + 0.6 : tell + 30 / T.v + 0.3, tents: [] };
      if (outer) warn(A, { x: O.x, y: O.y, r: 30, life: tell, max: tell, color: COL.red, paint: () => true });   // (an outer area: its ring painted by drawGround: the near ground safe)
      else warn(A, { x: O.x, y: O.y, r: 1.4, life: tell, max: tell, color: '#FF7A4A', paint: () => true });
      sfx('hum'); }
    else if (kind === 'siphon') { const T = TUNE.siphon, x = me.x, y = me.y, ti = pickTent(x, busy, x < m.x ? [2, 0, 4] : [3, 1, 5]); A = { kind, t: 0, tell: T.tell, x, y, r: T.r, ti, tk: 0, dur: T.tell + T.dur + 0.6, tents: [ti], drawn: 0, motes: [] };
      warn(A, { x, y, r: T.r, life: T.tell + T.dur, max: T.tell + T.dur, color: COL.plum, paint: () => true }); sfx('sparkle'); }
    else if (kind === 'cata') { // the three-part catastrophe: a breath, then a travelling pulse, then staggered mouth impacts (warnings in that order, impacts in that order)
      const T = TUNE.breath, a = aim(me.x, me.y), tb = T.tell[k]; A = { kind: 'breath', t: 0, tell: tb, a, x: O.x, y: O.y, len: T.len, spread: T.spread * 0.92, dur: tb + 0.9, tents: [] };
      warn(A, { shape: 'cone', x: O.x, y: O.y, a, len: T.len, spread: A.spread, life: tb, max: tb, color: COL.red }); S.acts.push(A);
      S.acts.push({ kind: 'delay', t: 0, at: 0.7, dur: 0.75, then: () => { const B = { kind: 'pulse', t: 0, tell: tb + 0.25 - 0.7 + 0.35, outer: false, x: O.x, y: O.y, r: 0, prevR: 0, hit: false, tents: [] }; B.dur = B.tell + 30 / TUNE.pulse.v + 0.3; warn(B, { x: O.x, y: O.y, r: 1.4, life: B.tell, max: B.tell, color: '#FF7A4A', paint: () => true }); S.acts.push(B); } });
      S.acts.push({ kind: 'delay', t: 0, at: 1.35, dur: 1.4, then: () => { const M = TUNE.maw, B = { kind: 'maw', t: 0, list: [], tents: [] }, used = []; const P = placeMaw(4, 'cata'); for (let i = 0; i < P.length; i++) { const p = P[i], at = tb + 1.35 - 1.35 + 1.05 + i * 0.38, ti = pickTent(p.x, used); used.push(ti); B.tents.push(ti); B.list.push({ x: p.x, y: p.y, r: M.r, at, ti, hit: false }); warn(B, { x: p.x, y: p.y, r: M.r, life: at, max: at, color: COL.red }); } B.dur = B.list[B.list.length - 1].at + 0.9; S.acts.push(B); } });
      say('THE CATASTROPHE', 'A breath, a wave, then the mouths: in that order', '#FF6A9A', 1.6); return null; }
    if (!A) return null; S.acts.push(A); return A;
  }
  /* Mawfall's circles: the first on the pet; the rest round it, kept apart. In a combination one way out is kept open: beside the
     breath's cone (the pet's escape across it stays clear on one side), round the siphon's circle (its far side stays clear) */
  function placeMaw(n, combo) { const me = S.me, C = S.C, out = [], br = S.acts.find(A => A.kind === 'breath' && !A.dead), si = S.acts.find(A => A.kind === 'siphon' && !A.dead);
    const ok = (x, y) => Math.hypot(x - C.x, y - C.y) < C.r - 0.5 && !out.some(p => Math.hypot(p.x - x, p.y - y) < TUNE.maw.r * 1.9);
    let side = Math.random() < 0.5 ? 1 : -1;
    if (combo === 'breath+maw' && br) { // along the cone's axis before and behind the pet, and one on one flank: the other flank is the way out
      const ux = Math.cos(br.a), uy = Math.sin(br.a), vx = -uy, vy = ux, d = Math.hypot(me.x - br.x, me.y - br.y);
      const C2 = [[d - 2.6, 0], [d + 2.6, 0], [d, side * 2.7], [d + 2.4, side * 2.9], [d - 2.4, side * 2.9]];
      for (const [a, b] of C2) { if (out.length >= n) break; const x = br.x + ux * a + vx * b, y = br.y + uy * a + vy * b; if (ok(x, y)) out.push({ x, y }); } S.lastSide = -side; return out; }
    if (combo === 'siphon+maw' && si) { const a0 = Math.random() * TAU; for (let i = 0; i < 6 && out.length < n; i++) { const a = a0 + (i - 1) * 0.75, x = si.x + Math.cos(a) * (si.r + 1.7), y = si.y + Math.sin(a) * (si.r + 1.7); if (ok(x, y)) out.push({ x, y }); } return out; }
    out.push({ x: me.x + (me.vx || 0) * 0.18, y: me.y + (me.vy || 0) * 0.18 });
    for (let tries = 0; tries < 60 && out.length < n; tries++) { const a = Math.random() * TAU, r = 2.6 + Math.random() * 2.6, x = me.x + Math.cos(a) * r, y = me.y + Math.sin(a) * r; if (ok(x, y)) out.push({ x, y }); }
    return out; }
  // an attack's own clock: true when it is done
  function actTick(A, dt) {
    const t = A.t, t0 = t - dt, cross = x => t0 < x && t >= x, me = S.me, m = S.m, X = S.X, W = S.want;
    if (A.dead) return true;
    if (A.kind === 'delay') { if (cross(A.at) && A.then) A.then(); return t >= A.dur; }
    if (A.kind === 'breath') { const u = cl(t / A.tell);
      W.yaw = cl(angW(A.a - PI / 2) * 0.35, -0.35, 0.35); if (t < A.tell) { W.inhale = Math.max(W.inhale, sstep(0, 0.4, u)); W.open = Math.max(W.open, 1 + 0.3 * u); if (!calm() && Math.random() < dt * 30) inhaleDebris(A); }
      if (cross(A.tell)) { S.fx.push({ kind: 'breath', x: A.x, y: A.y, a: A.a, len: A.len, spread: A.spread, t: 0, life: 0.6 }); X.shake(lowFx() ? 6 : 12, 0.35); sfx('roar'); try { X.flash(0.12, '#FFB0C0'); } catch (e) {}
        if (!me.dead && X.inCone(A.x, A.y, A.a, A.len, A.spread)) { if (hurt(TUNE.breath.k, { tag: 'breath' }) > 0) { const pa = Math.atan2(me.y - A.y, me.x - A.x); me.push = { vx: Math.cos(pa) * TUNE.breath.push, vy: Math.sin(pa) * TUNE.breath.push, t: 0.2 }; } } }
      if (t >= A.tell && t < A.tell + 0.5) W.blast = Math.max(W.blast, 1 - (t - A.tell) / 0.5);
      return t >= A.dur; }
    if (A.kind === 'maw') { for (const c of A.list) { const a = S.tent[c.ti], lead = c.at - t;
        if (lead > 0) { a.wantMode = 'strike'; a.wantQ = toM(c.x, c.y, lead > 0.2 ? 3.4 : 3.4 * (lead / 0.2)); a.wantK = Math.max(a.wantK, sstep(-0.1, 0.65, t / Math.max(0.3, c.at - 0.2))); a.wantOpen = 1.2; a.wantGlow = 1; if (lead < 0.2) a.snap = true; }
        else if (lead > -0.45) { a.wantMode = 'strike'; a.wantQ = toM(c.x, c.y, 0); a.wantK = 1; a.wantBite = 1; a.snap = true; }
        if (!c.hit && t >= c.at) { c.hit = true; impact(c.x, c.y, c.r); if (!me.dead && Math.hypot(me.x - c.x, me.y - c.y) < c.r + me.r * 0.5) hurt(TUNE.maw.k, { tag: 'maw', ground: true }); } }
      return t >= A.dur; }
    if (A.kind === 'spiral') { const T = TUNE.spiral;
      for (const s of A.list) { const a = S.tent[s.ti], u = cl((t - A.tell) / T.sweep), ang = lerp(s.a0, s.a1, eout(u)), R = T.L * 0.78;
        if (t < A.tell) { a.wantMode = 'wind'; a.wantQ = toM(s.ox + Math.cos(s.a0) * R, s.oy + Math.sin(s.a0) * R, 0); a.wantK = sstep(0, 0.6, t / A.tell); a.wantWind = 1; a.wantGlow = 0.8; }
        else if (u < 1) { a.wantMode = 'sweep'; a.wantQ = toM(s.ox + Math.cos(ang) * R, s.oy + Math.sin(ang) * R, 0); a.wantK = 1; a.snap = true; a.wantOpen = 1.3; a.wantGlow = 1;
          // swept collision: the angles the tentacle passed over this frame, along its whole reach on the floor
          if (!s.hit && !me.dead) { const d = Math.hypot(me.x - s.ox, me.y - s.oy), pa = Math.atan2(me.y - s.oy, me.x - s.ox), lo = Math.min(s.prev, ang), hi = Math.max(s.prev, ang), tol = (T.w / 2 + me.r * 0.6) / Math.max(1, d), da = angW(pa - (lo + hi) / 2), half = (hi - lo) / 2 + tol;
            if (d > 1.2 && d < T.L + me.r && Math.abs(da) <= half) { s.hit = true; if (hurt(T.k, { tag: 'spiral', ground: true }) > 0) { const n = Math.sign(s.a1 - s.a0), ta = ang + n * PI / 2; me.push = { vx: Math.cos(ta) * 6, vy: Math.sin(ta) * 6, t: 0.18 }; } } }
          if (!calm() && Math.random() < 0.7) { const rr = 2 + Math.random() * (R - 1), x = s.ox + Math.cos(ang) * rr, y = s.oy + Math.sin(ang) * rr; try { X.part({ kind: 'spark', x, y, vx: (Math.random() - 0.5) * 3, vy: -2 - Math.random() * 2, life: 0.4, max: 0.4, size: 2, color: '#C8A0B0' }); } catch (e) {} }
          s.prev = ang; }
        else if (t < A.tell + T.sweep + 0.35) { a.wantMode = 'sweep'; a.wantQ = toM(s.ox + Math.cos(s.a1) * R, s.oy + Math.sin(s.a1) * R, 0); a.wantK = 1 - (t - A.tell - T.sweep) / 0.35; } }
      if (cross(A.tell)) { sfx('whoosh'); X.shake(5, 0.3); S.fx.push({ kind: 'sweep', list: A.list.map(s => ({ ox: s.ox, oy: s.oy, a0: s.a0, a1: s.a1 })), t: 0, life: T.sweep + 0.4, L: T.L }); }
      return t >= A.dur; }
    if (A.kind === 'pulse') { const T = TUNE.pulse;
      if (t < A.tell) { W.intens = Math.max(W.intens, 1.6); W.open = Math.min(W.open, 0.85); W.glow = Math.max(W.glow, t / A.tell); }
      if (A.outer) { if (cross(A.tell)) { S.fx.push({ kind: 'outer', x: A.x, y: A.y, safe: T.safe, t: 0, life: 0.8 }); X.shake(lowFx() ? 8 : 16, 0.5); sfx('crash'); X.flash(0.2, '#FF8AA0');
          if (!me.dead && Math.hypot(me.x - A.x, me.y - A.y) > T.safe - me.r * 0.4) hurt(T.k * 1.1, { tag: 'outer', ground: true });
          for (let i = 0; i < (calm() ? 6 : 16); i++) { const a = Math.random() * TAU, r = T.safe + 0.5 + Math.random() * 6, x = A.x + Math.cos(a) * r, y = A.y + Math.sin(a) * r; if (Math.hypot(x - S.C.x, y - S.C.y) < S.C.r) try { X.boom(x, y, 0.7, COL.red, '#FFB0C0', { n: 4, shake: 0 }); } catch (e) {} } }
        return t >= A.dur; }
      if (t >= A.tell) { const prev = A.r; A.r = (t - A.tell) * T.v;
        if (cross(A.tell)) { sfx('crash'); X.shake(lowFx() ? 5 : 10, 0.3); W.blast = 1; }
        if (!A.hit && !me.dead) { const d = Math.hypot(me.x - A.x, me.y - A.y), lead = d - me.r * 0.6, tail = d + me.r * 0.6;
          if (A.r >= lead - T.thick / 2 && prev <= tail + T.thick / 2 && d > 1.0) { A.hit = true; hurt(T.k, { tag: 'pulse', ground: true }); } }
        A.prevR = prev; }
      return t >= A.dur; }
    if (A.kind === 'siphon') { const T = TUNE.siphon, a = S.tent[A.ti], on = t >= A.tell && t < A.tell + T.dur;
      a.wantMode = 'hover'; a.wantQ = toM(A.x, A.y - 0.3, 0); a.wantK = t < A.tell + T.dur + 0.3 ? sstep(0, 0.7, t / A.tell) : 0; a.wantOpen = on ? 0.95 + 0.35 * Math.abs(Math.sin(t * 6)) : 1.25; a.wantGlow = 1;
      if (on) { A.tk -= dt; const inside = !me.dead && Math.hypot(me.x - A.x, me.y - A.y) < A.r + me.r * 0.3, seen = inside && (!X.los || X.los(A.x, A.y - 0.3, me.x, me.y));
        A.inside = seen;
        if (A.tk <= 0) { A.tk = T.tick; if (seen) { const lost = hurt(T.k, { tag: 'siphon' }); if (lost > 0) { const h = Math.min(m.maxhp - m.hp, lost * T.heal); if (h > 0) { m.hp += h; S.stat.healed += h; } a.gulpQ = (a.gulpQ || 0) + 1; A.motes.push({ t: 0 }); X.text(m.x, m.y - 6, '+' + Math.round(lost * T.heal), COL.life, 12); } } } }
      for (const mo of A.motes) mo.t += dt; A.motes = A.motes.filter(mo => mo.t < 0.6);
      return t >= A.dur; }
    return true;
  }
  function abortActs() { for (const A of S.acts) A.dead = true; S.acts.length = 0; S.idleT = Math.max(S.idleT, 1.0); }
  function inhaleDebris(A) { const X = S.X, d = 2 + Math.random() * 7, aa = A.a + (Math.random() - 0.5) * A.spread * 2, x = A.x + Math.cos(aa) * d, y = A.y + Math.sin(aa) * d, vx = (A.x - x) * 1.6, vy = (A.y - y) * 1.6;
    try { X.part({ kind: 'spark', x, y, vx, vy: vy - 1, life: 0.55, max: 0.55, size: 2 + Math.random() * 2, color: Math.random() < 0.5 ? '#C8B8A8' : '#8A6A5A' }); } catch (e) {} }
  function impact(x, y, r) { const X = S.X; X.shake(lowFx() ? 4 : 8, 0.22); sfx('thud'); try { X.ring(x, y, 0.3, r * 1.4, 0.45, COL.red, 0.2); } catch (e) {} S.fx.push({ kind: 'bite', x, y, r, t: 0, life: 0.55 });
    if (!calm()) for (let i = 0; i < 8; i++) { const a = Math.random() * TAU; try { X.part({ kind: 'spark', x, y, vx: Math.cos(a) * 4, vy: Math.sin(a) * 3 - 2, life: 0.45, max: 0.45, size: 2.5, color: i % 2 ? '#F4EADA' : '#8A2A40' }); } catch (e) {} } }

  /* ---- the debuffs ---- */
  function debuffTick(dt, da) {
    const me = S.me, g = S.g, X = S.X; S.debT += da;
    for (const d of S.deb) d.left -= da;
    S.deb = S.deb.filter(d => d.left > 0);
    if (S.debT >= TUNE.debEvery * (S.debN + 1)) { S.debN++; const have = S.deb.map(d => d.id), pool = DEB.filter(d => !have.includes(d.id)), pick = pool[(S.debN * 3 + S.phase) % pool.length];
      if (pick) { while (S.deb.length >= TUNE.debMax) S.deb.shift(); S.deb.push({ id: pick.id, left: TUNE.debDur, max: TUNE.debDur }); say(pick.name.toUpperCase(), `Azathoth's curse: ${pick.sub} (90 s)`, pick.col, 1.8); sfx('hum'); } }
    // Heavy Blood: the pet's own movement (the engine's keyed modifier)
    g.mvMods = g.mvMods || {}; if (deb('heavy')) g.mvMods.r13heavy = DEB_BY.heavy.k; else delete g.mvMods.r13heavy;
    // Discord: cooldowns tick back a little
    if (deb('discord') && da > 0) for (const k of ['cdS', 'cdS2', 'cdS3', 'cdU']) if (g[k] > 0) g[k] += da * DEB_BY.discord.k;
    // Withering: healing received (any rise in the pet's health this frame) cut
    const cur = X.partyCur ? X.partyCur() : 0; if (cur !== S.lastCur || me.dead) { S.lastCur = cur; S.lastHp = me.hp; }
    else { if (deb('wither') && me.hp > S.lastHp + 0.01) me.hp = S.lastHp + (me.hp - S.lastHp) * (1 - DEB_BY.wither.k); S.lastHp = me.hp; }
  }

  /* ---- Phase II: the Bound and the Devouring ---- */
  function startPair() {
    const X = S.X, C = S.C, addHP = S.monHp * TUNE.addBarMon * TUNE.addBars, mk = (kind, name, x, y, r, spd, k) => {
      const m = { type: 'r13pair', boss: 'r13pair', fiend: 'r13pair', lesser: true, brute: true, azaPair: kind, bname: name, x, y, r, hp: addHP, maxhp: addHP, spd, dmg: S.monDmg * k, xp: 120, color: '#5A0E26', glow: COL.mag, aggro: true, act: 'fight', phase: 1, cd: 1.5, z: 0, t: 0, flash: 0,
        burn: 0, burnD: 0, venom: 0, venomT: 0, chill: 0, freeze: 0, stun: 0, kbx: 0, kby: 0, atkCd: 0, mv: 0, hitSq: 0, ph: 0, wob: 0, face: 1, step: 0, flank: 0, still: true, landed: true, noTouch: true, foeK: 1 };
      m.guardFn = () => (deb('enfeeble') ? 1 - DEB_BY.enfeeble.k : 1); X.mons.push(m); return m; };
    const a = mk('colossus', 'The Devouring Colossus', C.x - 2.8, C.y - 1.6, 1.25, TUNE.pair.spd[0], TUNE.pair.k[0]), b = mk('leech', 'The Leech Horror', C.x + 2.8, C.y - 1.6, 0.85, TUNE.pair.spd[1], TUNE.pair.k[1]);
    S.pair = { list: [{ m: a, kind: 'colossus', name: 'Colossus', bound: null, hd: PI / 2, trail: [], bite: null, cd: 2, rise: 0 }, { m: b, kind: 'leech', name: 'Leech', bound: null, hd: PI / 2, trail: [], bite: null, cd: 1.5, rise: 0 }], linked: true, broken: false, done: false, t: 0 };
    for (const p of S.pair.list) { p.trail = []; for (let i = 0; i < 8; i++) p.trail.push({ x: p.m.x, y: p.m.y - i * 0.35 }); if (S.H && S.H.obj) S.objs.push(Object.assign(S.H.obj({ x: p.m.x, y: p.m.y, dy: 0.05, kind: 'azaAdd', r: 0, label: '', draw: c => safe(c, cc => drawAddObj(cc, p)) }), { pairRef: p })); }
    S.shieldOn = true; S.pose.shield = 0;
    for (const p of S.pair.list) { try { S.X.boom(p.m.x, p.m.y, 1.6, COL.mag, '#FFB0C8', { n: 18, shake: 8 }); } catch (e) {} }
  }
  function pairTick(da) {
    const P = S.pair, me = S.me, X = S.X; if (!P) return; P.t += da;
    const L = P.list, alive = L.filter(p => !p.m.dead);
    // the objects follow their monsters (and the fallen are let go)
    for (const o of S.objs) if (o.pairRef) { o.x = o.pairRef.m.x; o.y = o.pairRef.m.y; }
    if (!P.done && alive.length === 0) { P.done = true; S.shieldOn = false; for (const a of S.anchors) a.bound = null; for (const p of L) p.bound = null; say('THE SHIELD FALLS', 'Azathoth can be hurt again: bring it down to half', COL.gold, 2.6); X.flash(0.3, '#E8C0FF'); sfx('crash'); try { X.ring(S.m.x, S.m.y, 1, 7, 0.9, COL.violet, 0.4); } catch (e) {} S.idleT = 1.2; return; }
    if (alive.length < 2 && !P.broken) { P.broken = true; P.linked = false; const dead = L.find(p => p.m.dead);
      say('THE LINK BREAKS FOR GOOD', `The ${dead ? dead.name : 'pair'} is dead: kill the other to lift the shield`, COL.gold, 2.6); sfx('crack'); }
    // the link: while both live and are near each other, they regenerate one another
    if (!P.broken) { const d = Math.hypot(L[0].m.x - L[1].m.x, L[0].m.y - L[1].m.y), was = P.linked; P.linked = d < TUNE.pair.link;
      if (was && !P.linked) { X.text((L[0].m.x + L[1].m.x) / 2, (L[0].m.y + L[1].m.y) / 2 - 1.2, 'The link breaks!', COL.gold, 15); sfx('crack'); S.stat.breaks++; }
      else if (!was && P.linked) { X.text((L[0].m.x + L[1].m.x) / 2, (L[0].m.y + L[1].m.y) / 2 - 1.2, 'Reunited: they heal each other', COL.mag, 13); }
      if (P.linked && da > 0) for (const p of L) { const m = p.m; m.hp = Math.min(m.maxhp, m.hp + m.maxhp * TUNE.pair.regen * da); } }
    // the anchors: a monster led into a free anchor's ring is bound there for exactly 30 seconds
    for (const a of S.anchors) { a.cool = Math.max(0, a.cool - da);
      if (a.bound) { const p = a.bound; a.t -= da; if (p.m.dead) { a.bound = null; p.bound = null; continue; } p.m.x = lerp(p.m.x, a.x, Math.min(1, da * 6)); p.m.y = lerp(p.m.y, a.y + 0.2, Math.min(1, da * 6));
        if (a.t <= 0) { a.bound = null; p.bound = null; a.cool = 4; X.text(a.x, a.y - 1.4, `The ${p.name} breaks free!`, COL.red, 15); sfx('crack'); X.shake(6, 0.3); try { X.ring(a.x, a.y, 0.4, 2.6, 0.5, COL.bind, 0.2); } catch (e) {} } continue; }
      if (a.cool > 0) continue;
      for (const p of alive) { if (p.bound) continue; if (Math.hypot(p.m.x - a.x, p.m.y - a.y) < TUNE.pair.anchorR) { a.bound = p; p.bound = a; a.t = TUNE.pair.hold; p.bite = null; S.stat.binds++;
          X.text(a.x, a.y - 1.6, `The ${p.name} is bound: 30 seconds`, COL.bind, 15); sfx('fanfare'); try { X.ring(a.x, a.y, 0.3, 2.2, 0.5, COL.bind, 0.2); } catch (e) {} break; } } }
    // their own moves: after the pet (the bound one pulls at its chains), a telegraphed bite when close
    for (let i = 0; i < L.length; i++) { const p = L[i], m = p.m; if (m.dead) continue; p.rise = Math.min(1, p.rise + da * 1.5);
      const dx = me.x - m.x, dy = me.y - m.y, d = Math.hypot(dx, dy) || 1, sp = (m.chill > 0 ? 0.7 : 1) * m.spd;
      if (!p.bound && !p.bite && !me.dead && d > 1.0) { const nx = m.x + dx / d * sp * da, ny = m.y + dy / d * sp * da; if (Math.hypot(nx - S.C.x, ny - S.C.y) < S.C.r + 3 || Math.hypot(nx - S.C.x, ny - S.C.y) < Math.hypot(m.x - S.C.x, m.y - S.C.y)) { X.moveEnt ? X.moveEnt(m, nx - m.x, ny - m.y) : (m.x = nx, m.y = ny); } p.moving = true; } else p.moving = false;
      if (Math.abs(dx) + Math.abs(dy) > 0.01) p.hd = Math.atan2(dy, dx);
      // its trail (the Leech's body follows its head)
      const tr = p.trail, h = tr[0]; if (Math.hypot(m.x - h.x, m.y - h.y) > 0.3) { tr.unshift({ x: m.x, y: m.y }); if (tr.length > 10) tr.pop(); }
      p.cd -= da;
      if (p.bite) { p.bite.t += da; if (!p.bite.hit && p.bite.t >= TUNE.pair.biteTell) { p.bite.hit = true; sfx('thud'); X.shake(5, 0.2); if (!me.dead && Math.hypot(me.x - p.bite.x, me.y - p.bite.y) < TUNE.pair.biteR + me.r * 0.5) hurt(p.kind === 'colossus' ? TUNE.pair.k[0] : TUNE.pair.k[1], { tag: 'pair', ground: true }); }
        if (p.bite.t > TUNE.pair.biteTell + 0.35) { p.bite = null; p.cd = TUNE.pair.cd[i]; } }
      else if (p.cd <= 0 && !me.dead && d < (p.bound ? 2.4 : 2.2)) { const bx = m.x + dx / d * 1.0, by = m.y + dy / d * 1.0; p.bite = { t: 0, x: bx, y: by, hit: false }; warn(p.bite, { x: bx, y: by, r: TUNE.pair.biteR, life: TUNE.pair.biteTell, max: TUNE.pair.biteTell, color: COL.red }); } }
    // while shielded it hangs back: the shield shimmers
  }

  /* ---- Phase IV: the Feast of the Living Spring ---- */
  const SPRING_MIX = ['latchling', 'latchling', 'latchling', 'latchling', 'galehound', 'galehound', 'hollowchoir', 'bellwidow'];
  function startSpring() { S.spring = { list: [], made: 0, t: 0, nextT: 0.6, alive: 0, dry: false, heal: 0 }; try { S.X.ring(S.springP.x, S.springP.y, 0.3, 3, 0.8, COL.spring, 0.3); } catch (e) {} }
  function springTick(dt, da) {
    const Sp = S.spring, X = S.X, m = S.m, T = TUNE.spring, C = S.C; Sp.t += da;
    // exactly a hundred climb out of the spring, in bursts round the cliff
    while (Sp.made < T.n && Sp.t >= Sp.nextT) { Sp.nextT += T.every; for (let j = 0; j < T.burst && Sp.made < T.n; j++) { let mon = null; for (let tries = 0; tries < 10 && !mon; tries++) {
          const a = Math.random() * TAU, r = 1.5 + Math.random() * (C.r - 2.2), x = C.x + Math.cos(a) * r, y = C.y + Math.sin(a) * r * 0.9 + 0.5; if (Math.hypot(x - S.me.x, y - S.me.y) < 2.2) continue;
          const q = X.freeSpot ? X.freeSpot(x, y, 0.4) : { x, y }; if (!q) continue; mon = X.spawnMon(SPRING_MIX[(Sp.made + j * 3) % SPRING_MIX.length], q.x, q.y, { pack: 500, room: 0, rift: true, aggro: true }); }
        if (!mon) { const q = { x: S.springP.x + (Math.random() - 0.5) * 2, y: S.springP.y + (Math.random() - 0.5) * 1.5 }; mon = X.spawnMon('latchling', q.x, q.y, { pack: 500, room: 0, rift: true, aggro: true }); }
        if (mon) { mon.maxhp = mon.hp = S.monHp * T.hpK * (0.8 + 0.4 * Math.random()); mon.dmg *= T.dmgK; mon.foeK = 1; mon.aggro = true; mon.r13spring = true; mon.guardFn = () => (deb('enfeeble') ? 1 - DEB_BY.enfeeble.k : 1); Sp.list.push(mon); Sp.made++;
          if (!calm() || j % 3 === 0) S.fx.push({ kind: 'emerge', x: mon.x, y: mon.y, t: 0, life: 0.6 }); } } }
    Sp.alive = Sp.list.filter(q => !q.dead).length + (T.n - Sp.made);
    // the drain: while any live it drinks (0.5% of its health a second), never past 40%; it stops the moment the hundredth dies
    if (Sp.made >= T.n && Sp.alive === 0 && !Sp.dry) { Sp.dry = true; say('THE SPRING RUNS DRY', 'The drain stops. Bring it down', COL.gold, 2.4); sfx('fanfare'); X.flash(0.2, '#BFFFF0'); S.idleT = Math.min(S.idleT, 1.2); }
    if (!Sp.dry && da > 0) { const cap = m.maxhp * T.cap; if (m.hp < cap) { const h = Math.min(cap - m.hp, m.maxhp * T.heal * da); m.hp += h; Sp.heal += h; S.stat.springHeal += h; } }
  }

  /* ---- its effects' clocks ---- */
  function fxTick(dt) { for (let i = S.fx.length - 1; i >= 0; i--) { const f = S.fx[i]; f.t += dt; if (f.t >= f.life) S.fx.splice(i, 1); } }

  /* ---- the pose for the model: its tentacles eased to what the attacks want, the maw and body to theirs ---- */
  function poseTick(dt) {
    const P = S.pose, W = S.want, e = k => Math.min(1, dt * k);
    if (S.mode !== 'intro' && S.mode !== 'dead') P.rise = 1;
    P.open += (W.open - P.open) * e(5); P.inhale += (W.inhale - P.inhale) * e(W.inhale > P.inhale ? 4 : 6); P.blast = Math.max(W.blast, P.blast - dt * 2.5); P.glow += (W.glow - P.glow) * e(4); P.yaw += (W.yaw - P.yaw) * e(2.5);
    P.intens += (W.intens - P.intens) * e(1.5); P.shield += ((S.shieldOn ? 1 : 0) - P.shield) * e(2.5); P.shieldHit = S.shieldHit; P.flash = S.m.flash;
    for (const a of S.tent) { if (a.wantQ) { a.q = a.wantQ; a.mode = a.wantMode; } a.k = a.snap ? a.wantK : a.k + (a.wantK - a.k) * e(a.wantK > a.k ? 5 : 3); if (a.k < 0.002 && !a.wantQ) a.k = 0;
      a.open = a.wantOpen; a.glow += (a.wantGlow - a.glow) * e(5); a.bite = Math.max(a.wantBite, a.bite - dt * 3); a.wind = a.wantWind;
      // a gulp of stolen life running home: one at a time, 0.8 s each
      if (a.gulp >= 0) { a.gulp += dt / 0.8; if (a.gulp >= 1) { a.gulp = -1; if (S.m && !S.m.dead) S.fx.push({ kind: 'home', t: 0, life: 0.5 }); } }
      if (a.gulp < 0 && a.gulpQ > 0) { a.gulpQ--; a.gulp = 0; } }
  }

  /* ================= the defeat ================= */
  function onDeath() {
    if (!S || S.mode === 'dead' || S.mode === 'over') return; const m = S.m, X = S.X, g = S.g;
    S.mode = 'dead'; S.deadT = 0; abortActs(); S.cine = true; g.cineT = Math.max(g.cineT || 0, 0.1); g.slowT = 0; X.flash(0.8, '#FFFFFF'); g.hitStop = Math.max(g.hitStop || 0, 0.12); X.shake(lowFx() ? 8 : 18, 0.8); sfx('crash');
    // every summon goes with it (they give no credit of their own)
    for (const q of X.mons) if (!q.dead && q !== m && (q.r13spring || q.azaPair)) { try { X.killMon(q); } catch (e) { q.dead = true; } }
    S.shieldOn = false; m.hp = 0; }
  function deadTick(dt) {
    const m = S.m, X = S.X, t0 = S.deadT; S.deadT += dt; const t = S.deadT, cross = x => t0 < x && t >= x;
    S.pose.dead = sstep(0.4, 4.6, t); S.want.open = 1.4 - S.pose.dead; S.want.intens = 2.2 * (1 - S.pose.dead); S.want.inhale = t < 1.2 ? 1 : 0;
    if (t < 3 && Math.random() < dt * (calm() ? 2 : 6)) { const x = m.x + (Math.random() - 0.5) * 6, y = m.y - 1 + (Math.random() - 0.5) * 2; try { X.boom(x, y, 1.0, COL.mag, '#FFB0C8', { n: 8, shake: 4 }); } catch (e) {} }
    if (cross(1.4)) { X.banner('AZATHOTH FALLS', 'The Eternal Chaos sinks back into the sea', COL.gold, 3.2, true, true); sfx('sparkle'); }
    if (cross(3.6)) { X.flash(0.4, '#FFFFFF'); sfx('crash'); try { X.ring(m.x, m.y, 0.5, 9, 1.2, COL.life, 0.3); } catch (e) {} }
    if (t >= TUNE.death) finish(true);
  }
  // the fight over (won): every hold and hook handed back; the cliff is the way out (the stage's exit, the rift's own flow)
  function finish(won) { if (!S) return; const s = S; cleanup(); s.mode = 'over';
    if (won) { setCheckpoint(false); if (s.room) { s.self.done = true; S = null; return; }   // (R13 RM: in its own room the way home opens by itself: 20zzmr)
      try { s.self.done = true; s.H.setExit(s.C.x, s.C.y + 1, 'Whiskling Cliff'); } catch (e) {} say('WHISKLING CLIFF IS CLEAR', 'Walk onto the cliff to leave the Hanging Maw', '#8FE0A6', 3.0); }
    S = null; }
  function cleanup() {
    if (!S) return; const g = S.g, m = S.m;
    try { abortActs(); } catch (e) {}
    try { if (g.mvMods) delete g.mvMods.r13heavy; } catch (e) {}
    try { if (S.cine) { S.cine = false; if (g.cineT > 0) g.cineT = 0; } } catch (e) {}
    try { const R = S.X && S.X.rift, list = R && R.objs; if (list) for (const o of S.objs) { const i = list.indexOf(o); if (i >= 0) list.splice(i, 1); } for (const o of S.objs) o.draw = null; S.objs.length = 0; } catch (e) {}
    try { unhook(); } catch (e) {}
    try { if (m) { m.ownBar = null; m.goalFn = null; m.guardFn = null; } } catch (e) {}
    try { if (S.api && S.api.destroy === S.dw) S.api.destroy = S.d0; } catch (e) {} }
  function stop() { if (!S) return; const s = S; try { cleanup(); } catch (e) {} try { const g = s.g, m = s.m; if (m && !m.dead) m.dead = true; if (g && g.boss === m) g.boss = null; } catch (e) {} S = null; }
  const active = () => !!(S && S.mode !== 'over');

  /* ================= drawing ================= */
  const PX = () => { const X = S.X, m = S.m; return { X0: X.sx(m.x), Y0: X.sy(m.y), k: X.Tz() }; };
  function drawBody(c) { const G = GL(); if (!G) return; const { X0, Y0, k } = PX(), P = poseNow();
    if (!G.draw(c, P, X0, Y0, k)) G.draw2D(c, P, X0, Y0, k); }
  function drawAddObj(c, p) { const G = GL(), m = p.m; if (!G || (m.dead && !(p.deadT < 1))) return; const X = S.X, k = X.Tz(), X0 = X.sx(m.x), Y0 = X.sy(m.y), t = S.bt;
    if (m.dead) p.deadT = (p.deadT || 0) + 1 / 60; const al = m.dead ? 1 - (p.deadT || 0) : Math.min(1, p.rise * 1.5);
    const trail = p.trail.map(q => [q.x - m.x, (q.y - m.y) / G.GY, 0]); const A = { hd: Math.atan2(Math.sin(p.hd) / G.GY, Math.cos(p.hd)), flash: m.flash, glow: S.pair && S.pair.linked ? 0.5 + 0.3 * Math.sin(t * 5) : 0.1, bite: p.bite ? cl(p.bite.t / TUNE.pair.biteTell) : 0, moving: p.moving, trail, alpha: al, lift: (1 - p.rise) * -1.5 };
    c.save(); c.globalAlpha *= 0.35 * al; c.fillStyle = '#12040C'; c.beginPath(); c.ellipse(X0, Y0 + k * 0.1, m.r * k * 1.1, m.r * k * 0.45, 0, 0, TAU); c.fill(); c.restore();
    if (!G.drawAdd(c, p.kind, A, X0, Y0, k, t)) G.drawAdd2D(c, p.kind, A, X0, Y0, k, t); }
  // the light over everything: the boss's own (GL.light), the arena's (the breath's wave, the sweeps, the pulse, the siphon's draw, the spring's flow)
  function drawAir(c) { const G = GL(), F = G && G.fg(); if (!F) return; const { X0, Y0, k } = PX(), P = poseNow(), X = S.X, lf = lowFx(), cm = calm(), t = S.bt;
    const Q = F.begin(c, null);
    try { G.light(Q, P, X0, Y0, k, 'air');
      for (const f of S.fx) { const u = cl(f.t / f.life);
        if (f.kind === 'breath') { const rw = f.len * eout(u), n = cm ? 5 : 9; for (let i = 0; i < n; i++) { const a = f.a - f.spread + (i / (n - 1)) * f.spread * 2, a2 = f.a - f.spread + ((i + 1) / (n - 1)) * f.spread * 2; if (i === n - 1) break; const p0 = [X.sx(f.x + Math.cos(a) * rw), X.sy(f.y + Math.sin(a) * rw)], p1 = [X.sx(f.x + Math.cos(a2) * rw), X.sy(f.y + Math.sin(a2) * rw)]; Q.rbeam(p0[0], p0[1], p1[0], p1[1], k * 0.5, '#FFD0D8', 0.7 * (1 - u), 1, 1); }
          if (!cm) for (let i = 0; i < 6; i++) { const a = f.a + (i / 5 - 0.5) * f.spread * 1.6, r0 = rw * 0.3, x0 = X.sx(f.x + Math.cos(a) * r0), y0 = X.sy(f.y + Math.sin(a) * r0), x1 = X.sx(f.x + Math.cos(a) * rw), y1 = X.sy(f.y + Math.sin(a) * rw); Q.rbeam(x0, y0, x1, y1, k * 0.18, '#FFB0C0', 0.35 * (1 - u), 0, 1); } }
        else if (f.kind === 'sweep') { for (const s of f.list) { const uu = cl(f.t / (f.life - 0.4)), a = lerp(s.a0, s.a1, eout(uu)), n = 6; let p0 = null; for (let i = 0; i <= n; i++) { const aa = lerp(s.a0, a, i / n), rr = f.L * 0.78, p = [X.sx(s.ox + Math.cos(aa) * rr), X.sy(s.oy + Math.sin(aa) * rr)]; if (p0) Q.rbeam(p0[0], p0[1], p[0], p[1], k * 0.35, '#FF8A6A', 0.4 * (1 - u), i / n * 0.8, (i + 1) / n * 0.8); p0 = p; } } }
        else if (f.kind === 'bite') { Q.glow(X.sx(f.x), X.sy(f.y), k * f.r * (1 + u), COL.red, 0.5 * (1 - u)); Q.ring(X.sx(f.x), X.sy(f.y), k * f.r * (0.6 + 1.2 * u), '#FFD0C0', 0.6 * (1 - u), k * 0.18, 1); }
        else if (f.kind === 'outer') { Q.ring(X.sx(f.x), X.sy(f.y), k * (f.safe + 8 * eout(u)), '#FF6A7A', 0.7 * (1 - u), k * 0.8, 1); }
        else if (f.kind === 'emerge') { Q.glow(X.sx(f.x), X.sy(f.y), k * 1.2 * (1 - u * 0.4), COL.spring, 0.5 * (1 - u)); } }
      // the travelling pulse's leading edge
      for (const A of S.acts) { if (A.kind === 'pulse' && !A.outer && A.t >= A.tell && A.r < 32) { const rr = A.r * k; Q.ring(X.sx(A.x), X.sy(A.y), rr, '#FF8AA0', 0.85, k * TUNE.pulse.thick * 0.8, 1); if (!cm) Q.ring(X.sx(A.x), X.sy(A.y), rr * 0.94, '#FFE0E8', 0.4, k * 0.25, 1); }
        if (A.kind === 'siphon' && A.t >= A.tell && A.inside && !S.me.dead) { const an = G.anchors() || G.anchors(P); if (an) { const tip = an.tips[A.ti], tx = X0 + tip[0] * k, ty = Y0 + (tip[1] * G.GY - tip[2] * G.ZK) * k, px = X.sx(S.me.x), py = X.sy(S.me.y) - k * 0.6;
            Q.ebeam(px, py, tx, ty, k * 0.32, COL.life, 0.7, 0.55, 1.7, 2.5); if (!lf) for (let i = 0; i < 4; i++) { const u = (t * 1.6 + i / 4) % 1; Q.star(lerp(px, tx, u), lerp(py, ty, u), k * 0.28, 0.8 * Math.sin(PI * u), '#FFE8F0'); } } } }
      // the spring's flow to the maw while it drains
      if (S.spring && !S.spring.dry) { const an = G.anchors() || G.anchors(P), sx0 = X.sx(S.springP.x), sy0 = X.sy(S.springP.y); if (an) { const mx = X0 + an.maw[0] * k, my = Y0 + (an.maw[1] * G.GY - an.maw[2] * G.ZK) * k; Q.ebeam(sx0, sy0, mx, my, k * 0.6, COL.spring, 0.6, 0.45, 2.3, 3);
          if (!lf) for (let i = 0; i < 6; i++) { const u = (t * 0.8 + i / 6) % 1, w = Math.sin(u * PI * 3 + i) * k * 0.6; Q.star(lerp(sx0, mx, u) + w, lerp(sy0, my, u), k * 0.32, 0.8 * Math.sin(PI * u), '#DFFFF4'); } } }
    } finally { F.flush(c); } }
  /* the floor: the boss's shadows, the anchors and their chains, the link, the spring, the tooth rings of Mawfall, the pulse's rings, the siphon's circle */
  function drawGround(c) { const X = S.X, G = GL(), T = X.Tz(), t = S.bt, cm = calm(), F = G && G.fg();
    if (F && S.mode !== 'over') { const { X0, Y0, k } = PX(), Q = F.begin(c, null); try { G.light(Q, poseNow(), X0, Y0, k, 'floor'); } finally { F.flush(c); } }
    // the spring: a pool of pale light in the stone (dormant until Phase IV)
    { const sx0 = X.sx(S.springP.x), sy0 = X.sy(S.springP.y), on = S.spring && !S.spring.dry ? 1 : 0.25, r = T * 1.6; c.save(); const g2 = c.createRadialGradient(sx0, sy0, 0, sx0, sy0, r); g2.addColorStop(0, hexA('#DFFFF4', 0.55 * on)); g2.addColorStop(0.6, hexA(COL.spring, 0.35 * on)); g2.addColorStop(1, hexA('#0A3A30', 0)); c.fillStyle = g2; c.beginPath(); c.arc(sx0, sy0, r, 0, TAU); c.fill();
      c.strokeStyle = hexA('#BFE8E0', 0.5); c.lineWidth = Math.max(1, T * 0.06); c.beginPath(); c.arc(sx0, sy0, r * 0.9, 0, TAU); c.stroke(); c.restore(); }
    // the anchors (Phase II): a bone post bound in salt-white rope; its ring lit while it is free; chains to what it holds, its countdown
    if (S.pair && !S.pair.done) for (const a of S.anchors) { const ax = X.sx(a.x), ay = X.sy(a.y), free = !a.bound && a.cool <= 0, pul = cm ? 0.7 : 0.55 + 0.45 * Math.sin(t * 4);
      c.save(); c.strokeStyle = hexA(free ? COL.gold : a.bound ? COL.bind : '#806A60', free ? 0.5 + 0.4 * pul : 0.6); c.lineWidth = Math.max(1.5, T * 0.09); c.setLineDash(free ? [T * 0.25, T * 0.15] : []); c.beginPath(); c.arc(ax, ay, TUNE.pair.anchorR * T, 0, TAU); c.stroke(); c.setLineDash([]);
      c.fillStyle = '#E8DCC0'; c.beginPath(); c.moveTo(ax - T * 0.22, ay); c.lineTo(ax - T * 0.14, ay - T * 1.5); c.lineTo(ax, ay - T * 1.75); c.lineTo(ax + T * 0.14, ay - T * 1.5); c.lineTo(ax + T * 0.22, ay); c.closePath(); c.fill(); c.strokeStyle = '#5A4A3A'; c.lineWidth = 1; c.stroke();
      c.strokeStyle = COL.bind; c.lineWidth = Math.max(1, T * 0.07); for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(ax - T * 0.2, ay - T * (0.4 + i * 0.35)); c.lineTo(ax + T * 0.2, ay - T * (0.55 + i * 0.35)); c.stroke(); }
      if (a.bound) { const m = a.bound.m, mx = X.sx(m.x), my = X.sy(m.y) - T * 0.5; c.strokeStyle = hexA(COL.bind, 0.9); c.lineWidth = Math.max(1.5, T * 0.08); for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(ax, ay - T * 1.2); c.quadraticCurveTo((ax + mx) / 2 + i * T * 0.4, (ay + my) / 2 + T * 0.5, mx + i * T * 0.3, my); c.stroke(); }
        const sec = Math.max(0, Math.ceil(a.t)), u = a.t / TUNE.pair.hold; c.strokeStyle = hexA(sec <= 5 ? COL.red : COL.gold, 0.95); c.lineWidth = Math.max(2, T * 0.12); c.beginPath(); c.arc(ax, ay - T * 2.4, T * 0.45, -PI / 2, -PI / 2 + TAU * u); c.stroke();
        c.font = `800 ${Math.max(11, Math.round(T * 0.42))}px ${typeof arcFont !== 'undefined' ? arcFont : 'sans-serif'}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.7)'; c.strokeText(String(sec), ax, ay - T * 2.4); c.fillStyle = sec <= 5 ? '#FF8A8A' : '#FFFFFF'; c.fillText(String(sec), ax, ay - T * 2.4); }
      c.restore(); }
    // the link between the pair: a cord of living light while they sustain each other
    if (S.pair && !S.pair.broken) { const [p, q] = S.pair.list, x0 = X.sx(p.m.x), y0 = X.sy(p.m.y) - T * 0.8, x1 = X.sx(q.m.x), y1 = X.sy(q.m.y) - T * 0.6;
      c.save(); if (S.pair.linked) { c.strokeStyle = hexA(COL.mag, 0.75); c.lineWidth = Math.max(2, T * 0.14); c.setLineDash([]); c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 - T * 1.2 + (cm ? 0 : Math.sin(t * 3) * T * 0.3), x1, y1); c.stroke(); c.strokeStyle = hexA('#FFD0E8', 0.6); c.lineWidth = Math.max(1, T * 0.05); c.stroke();
        if (F) { const Q = F.begin(c, null); try { for (let i = 0; i < (cm ? 2 : 5); i++) { const u = (t * 0.7 + i / 5) % 1, x = (1 - u) * (1 - u) * x0 + 2 * u * (1 - u) * (x0 + x1) / 2 + u * u * x1, y = (1 - u) * (1 - u) * y0 + 2 * u * (1 - u) * ((y0 + y1) / 2 - T * 1.2) + u * u * y1; Q.glow(x, y, T * 0.5, COL.mag, 0.6); } } finally { F.flush(c); } } }
      else { c.strokeStyle = hexA(COL.mag, 0.25); c.lineWidth = Math.max(1, T * 0.05); c.setLineDash([T * 0.2, T * 0.3]); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.setLineDash([]); }
      // the range they must be kept apart past: a faint ring round each while linked
      if (S.pair.linked) { c.strokeStyle = hexA(COL.mag, 0.18); c.lineWidth = 1; for (const r of S.pair.list) { if (r.m.dead) continue; c.beginPath(); c.ellipse(X.sx(r.m.x), X.sy(r.m.y), TUNE.pair.link * T, TUNE.pair.link * T, 0, 0, TAU); c.stroke(); } }
      c.restore(); }
    // its attacks' own floor marks (over the engine's warnings): Mawfall's ring of teeth, the pulse's rings, the siphon's circle
    for (const A of S.acts) {
      if (A.kind === 'maw') for (const cc of A.list) { if (cc.hit) continue; const x = X.sx(cc.x), y = X.sy(cc.y), r = cc.r * T, u = cl(A.t / cc.at), n = 12; c.save(); c.fillStyle = hexA(COL.ivory, 0.55 + 0.35 * u);
        for (let i = 0; i < n; i++) { const a = i / n * TAU + (cm ? 0 : t * 0.4), bx = x + Math.cos(a) * r, by = y + Math.sin(a) * r, tx = x + Math.cos(a) * r * (0.72 - 0.12 * u), ty = y + Math.sin(a) * r * (0.72 - 0.12 * u), w = r * 0.13;
          c.beginPath(); c.moveTo(bx - Math.sin(a) * w, by + Math.cos(a) * w); c.lineTo(tx, ty); c.lineTo(bx + Math.sin(a) * w, by - Math.cos(a) * w); c.closePath(); c.fill(); } c.restore(); }
      if (A.kind === 'pulse' && A.t < A.tell) { const x = X.sx(A.x), y = X.sy(A.y), u = A.t / A.tell; c.save();
        if (A.outer) { // the outer cliff marked: everything past the safe ring; the near ground under it calm
          const R0 = TUNE.pulse.safe * T; c.beginPath(); c.rect(x - T * 30, y - T * 30, T * 60, T * 60); c.moveTo(x + R0, y); c.arc(x, y, R0, 0, TAU, true); c.fillStyle = hexA(COL.red, 0.16 + 0.24 * u + (cm ? 0 : 0.06 * Math.sin(t * 14) * u)); c.fill('evenodd');
          for (let i = 0; i < 3; i++) { const rr = R0 + T * (1.2 + i * 2.4 + (cm ? 0 : (t * 2.4) % 2.4)); c.strokeStyle = hexA('#FF6A7A', 0.5 * (0.4 + 0.6 * u)); c.lineWidth = Math.max(2, T * 0.14); c.beginPath(); c.arc(x, y, rr, 0, TAU); c.stroke(); }
          c.fillStyle = hexA('#2A0A30', 0.25); c.beginPath(); c.arc(x, y, R0, 0, TAU); c.fill();
          c.strokeStyle = hexA('#FFE0F0', 0.85); c.lineWidth = Math.max(2, T * 0.12); c.setLineDash([T * 0.3, T * 0.18]); c.beginPath(); c.arc(x, y, R0, 0, TAU); c.stroke(); c.setLineDash([]);
          c.font = `800 ${Math.max(10, Math.round(T * 0.34))}px ${typeof arcFont !== 'undefined' ? arcFont : 'sans-serif'}`; c.textAlign = 'center'; c.fillStyle = 'rgba(255,240,248,.9)'; c.fillText('SAFE', x, y + R0 * 0.55); }
        else { for (let i = 0; i < 4; i++) { const rr = ((i + (cm ? 0.5 : (t * 0.9) % 1)) / 4) * 12 * T; c.strokeStyle = hexA('#FF8A6A', 0.45 * (1 - rr / (12 * T)) * (0.5 + 0.5 * u)); c.lineWidth = Math.max(1.5, T * 0.1); c.beginPath(); c.arc(x, y, rr, 0, TAU); c.stroke(); } }
        c.restore(); }
      if (A.kind === 'pulse' && !A.outer && A.t >= A.tell && A.r < 32 && !F) { c.save(); c.strokeStyle = hexA('#FF8AA0', 0.9); c.lineWidth = Math.max(3, T * TUNE.pulse.thick); c.beginPath(); c.arc(X.sx(A.x), X.sy(A.y), A.r * T, 0, TAU); c.stroke(); c.restore(); }
      if (A.kind === 'siphon' && A.t < A.tell + TUNE.siphon.dur) { const x = X.sx(A.x), y = X.sy(A.y), r = A.r * T, on = A.t >= A.tell; c.save(); c.fillStyle = hexA(COL.plum, on ? 0.2 : 0.1 + 0.1 * (A.t / A.tell)); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
        c.strokeStyle = hexA(COL.life, 0.85); c.lineWidth = Math.max(2, T * 0.1); c.setLineDash([T * 0.22, T * 0.14]); c.lineDashOffset = cm ? 0 : -t * T; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); c.setLineDash([]);
        if (on) { const u = (A.t - A.tell) / TUNE.siphon.dur; c.strokeStyle = hexA(COL.life, 0.9); c.lineWidth = Math.max(2, T * 0.14); c.beginPath(); c.arc(x, y, r * 0.35, -PI / 2, -PI / 2 + TAU * (1 - u)); c.stroke(); } c.restore(); } }
  }

  /* ---- the bars (in the HUD's place, 20b: m.ownBar): its 300 in one stacked bar, the phase pips, the pair's, the spring, the debuffs ---- */
  function drawBar(c, W) {
    if (!S || S.mode === 'over' || S.mode === 'intro') return; const m = S.m; if (m.dead && S.mode !== 'dead') return;
    const left = Math.max(0, m.hp), bar = S.barHP, n = Math.max(0, Math.ceil(left / bar - 1e-9)), cur = n ? (left - (n - 1) * bar) / bar : 0, fam = typeof arcFont !== 'undefined' ? arcFont : 'sans-serif';
    S.barShow = S.barShow == null ? n - 1 + cur : S.barShow + ((n - 1 + cur) - S.barShow) * 0.08; if (Math.abs(S.barShow - (n - 1 + cur)) > 1.2) S.barShow = n - 1 + cur;
    // (under the objectives panel when it is up, 20b's HUD_OBJ, laid out just before this in the same frame)
    const HO = typeof HUD_OBJ !== 'undefined' ? HUD_OBJ : null, hoOn = HO && HO.on && (typeof performance === 'undefined' || performance.now() - HO.t < 500);
    const bw = Math.min(150, W * 0.38), x0 = W - 12 - bw, by = Math.max(10 + Math.min(88, W * 0.24) + 14, hoOn ? HO.y + HO.h + 12 : 0), cols = ['#E04A9A', '#B03A70', '#8A3AD0', '#C83A4A', '#FF6A9A', '#6A2A8A'];
    const lab = (s, x, y, size, col, al) => { c.font = `900 ${size}px ${fam}`; c.textAlign = al || 'left'; c.textBaseline = 'middle'; c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.7)'; c.lineJoin = 'round'; c.strokeText(s, x, y); c.fillStyle = col || '#FFFFFF'; c.fillText(s, x, y); };
    c.save(); c.globalAlpha = 0.94;
    lab('AZATHOTH', x0, by, 8.5);
    for (let i = 0; i < 5; i++) { const px = x0 + bw - 30 - (4 - i) * 7.5, onP = i < S.phase; c.fillStyle = onP ? (i === 4 ? '#FF6A9A' : COL.mag) : 'rgba(255,255,255,.25)'; c.beginPath(); c.moveTo(px, by - 3.5); c.lineTo(px + 3, by); c.lineTo(px, by + 3.5); c.lineTo(px - 3, by); c.closePath(); c.fill(); }
    const bh = 5, yb = by + 7, ci = Math.max(0, n - 1), under = n > 1 ? cols[(ci - 1) % cols.length] : null, colNow = cols[ci % cols.length];
    c.fillStyle = 'rgba(0,0,0,.55)'; c.beginPath(); c.roundRect ? c.roundRect(x0 - 1, yb - 1, bw + 2, bh + 2, 4) : c.rect(x0 - 1, yb - 1, bw + 2, bh + 2); c.fill();
    const rr = (x, y, w, h, r) => { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); };
    if (under) { c.fillStyle = hexA(under, 0.6); rr(x0, yb, bw, bh, 3); c.fill(); }
    const showCur = cl(S.barShow - ci); if (showCur > cur) { c.fillStyle = 'rgba(255,255,255,.7)'; rr(x0, yb, Math.max(6, bw * showCur), bh, 3); c.fill(); }
    if (cur > 0) { c.fillStyle = colNow; rr(x0, yb, Math.max(6, bw * cur), bh, 3); c.fill(); c.fillStyle = 'rgba(255,255,255,.3)'; rr(x0, yb, Math.max(6, bw * cur), bh * 0.4, 2); c.fill(); }
    if (S.shieldOn) { c.globalAlpha = 0.55 + 0.3 * Math.sin(S.t * 5); c.strokeStyle = '#C8A0FF'; c.lineWidth = 1.4; rr(x0 - 2, yb - 2, bw + 4, bh + 4, 4); c.stroke(); c.globalAlpha = 0.94; }
    lab(`×${n}`, x0 + bw, by, 9, '#FFFFFF', 'right');
    let y = yb + bh + 9;
    // the bound pair: their bars, the link, a binding's countdown
    if (S.pair && !S.pair.done) { for (const p of S.pair.list) { const pm = p.m, pn = Math.max(0, Math.ceil(Math.max(0, pm.hp) / (pm.maxhp / TUNE.addBars) - 1e-9)), pf = pm.dead ? 0 : cl(pm.hp / pm.maxhp);
        lab(`${p.name}${pm.dead ? ' · slain' : p.bound ? ` · bound ${Math.ceil(p.bound.t)}s` : ''}`, x0, y, 7.5, pm.dead ? 'rgba(255,255,255,.5)' : p.bound ? COL.bind : '#FFD0E8'); lab(pm.dead ? '' : `×${pn}`, x0 + bw, y, 7.5, '#FFFFFF', 'right');
        c.fillStyle = 'rgba(0,0,0,.55)'; rr(x0, y + 5, bw, 3.5, 2); c.fill(); if (pf > 0) { c.fillStyle = '#C83A6A'; rr(x0, y + 5, Math.max(3, bw * pf), 3.5, 2); c.fill(); } y += 15; }
      lab(S.pair.broken ? 'The link is broken for good' : S.pair.linked ? 'Linked: they heal each other' : 'The link is broken', x0, y, 7, S.pair.linked ? COL.mag : COL.gold); y += 11; }
    if (S.spring && S.spring.alive > 0) { lab(`The spring: ${S.spring.alive} feeding`, x0, y, 7.5, COL.spring); y += 11; }
    // the debuffs: an icon each, its seconds left
    if (S.deb.length) { let x = x0; for (const d of S.deb) { const D = DEB_BY[d.id], s = 15; c.fillStyle = 'rgba(12,6,16,.7)'; rr(x, y - 2, s, s, 3); c.fill(); c.strokeStyle = D.col; c.lineWidth = 1.3; c.stroke();
        glyph(c, d.id, x + s / 2, y - 2 + s / 2, s * 0.32, D.col); c.fillStyle = 'rgba(0,0,0,.45)'; rr(x, y - 2 + s - 3, s * cl(d.left / d.max), 3, 1); c.fill(); c.fillStyle = D.col; rr(x, y - 2 + s - 3, s * cl(d.left / d.max), 2, 1); c.fill();
        lab(`${Math.ceil(d.left)}`, x + s + 2, y + s / 2 - 2, 7, '#FFFFFF'); x += s + 22; } }
    c.restore();
  }
  // a debuff's little picture
  function glyph(c, id, x, y, r, col) { c.save(); c.strokeStyle = col; c.fillStyle = col; c.lineWidth = 1.4; c.lineCap = 'round'; c.beginPath();
    if (id === 'wither') { c.moveTo(x, y + r); c.lineTo(x, y - r * 0.3); c.moveTo(x, y); c.quadraticCurveTo(x - r, y - r * 0.2, x - r * 0.8, y + r * 0.6); c.moveTo(x, y - r * 0.3); c.quadraticCurveTo(x + r, y - r, x + r * 0.6, y + r * 0.2); c.stroke(); }
    else if (id === 'frail') { c.moveTo(x - r * 0.8, y - r); c.lineTo(x + r * 0.1, y - r * 0.1); c.lineTo(x - r * 0.3, y + r * 0.2); c.lineTo(x + r * 0.8, y + r); c.stroke(); }
    else if (id === 'enfeeble') { c.moveTo(x - r, y - r * 0.3); c.lineTo(x + r * 0.4, y - r * 0.3); c.lineTo(x + r * 0.4, y - r * 0.8); c.lineTo(x + r, y); c.lineTo(x + r * 0.4, y + r * 0.8); c.lineTo(x + r * 0.4, y + r * 0.3); c.lineTo(x - r, y + r * 0.3); c.stroke(); c.beginPath(); c.moveTo(x - r, y + r); c.lineTo(x + r, y - r); c.stroke(); }
    else if (id === 'heavy') { c.moveTo(x, y - r); c.bezierCurveTo(x + r, y, x + r * 0.8, y + r, x, y + r); c.bezierCurveTo(x - r * 0.8, y + r, x - r, y, x, y - r); c.fill(); }
    else { c.arc(x, y, r * 0.85, -PI * 0.3, PI * 1.3); c.stroke(); c.beginPath(); c.moveTo(x + r * 0.5, y - r); c.lineTo(x + r * 0.55, y - r * 0.4); c.lineTo(x + r * 0.05, y - r * 0.55); c.stroke(); }
    c.restore(); }

  /* ================= the loading screen, tests ================= */
  function preload(P) { const G = GL(); return G ? G.preload(P) : []; }
  const test = {
    get S() { return S; }, TUNE, DEB,
    setBars(n) { if (S) S.m.hp = Math.max(1, n * S.barHP); },
    skipIntro() { if (S && S.mode === 'intro') { S.introT = TUNE.intro - 0.01; } },
    combo(k) { if (!S || S.mode !== 'fight') return; abortActs(); if (k === 'cata') { start('cata'); return; } for (const kk of k.split('+')) start(kk, k.indexOf('+') >= 0 ? k : null); },
    act(kind, combo) { if (!S || S.mode !== 'fight') return null; abortActs(); const A = start(kind, combo || null); if (kind === 'cata') return 'cata'; return A ? A.kind : null; },
    noAI(on) { if (S) S.noAI = !!on; },
    killPair(which) { if (!S || !S.pair) return; for (const p of S.pair.list) if (which == null || p.kind === which) { p.m.hp = 0; try { S.X.killMon(p.m); } catch (e) { p.m.dead = true; } } },
    killSpring(n) { if (!S || !S.spring) return 0; let k = 0; for (const q of S.spring.list) if (!q.dead && (n == null || k < n)) { try { S.X.killMon(q); } catch (e) { q.dead = true; } k++; } return k; },
    debuff(id) { if (!S) return; const D = DEB_BY[id]; if (D && !deb(id)) { while (S.deb.length >= TUNE.debMax) S.deb.shift(); S.deb.push({ id, left: TUNE.debDur, max: TUNE.debDur }); } },
    pose: () => (S ? poseNow() : null),
  };
  const api = { begin, stop, active, checkpoint, preload, TUNE, DEB, test, get S() { return S; } };
  if (typeof window !== 'undefined') window.R13_AZA = api;
  return api;
})();
