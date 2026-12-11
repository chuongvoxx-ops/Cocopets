/* ---------- (v484 XO) ORRYG, THE UNBORN INFINITY ----------
   The Cathedral of Uncreation's last guardian, in the Birth Chamber: a forty-four-tile platform (a solid thirty-four-tile disc and
   four broad outer alcoves on the diagonals), four symbolic gates at the disc's cardinal edges, two routing pedestals south of the
   centre and the central Cocopet anchor (the stage builds them: CATH_ORRYG.make, registered with CATH.defArena). Orryg is far larger
   than the screen: a black egg forty-eight tiles high inside six ivory ribs hangs beyond the NORTH edge (ORRYG_GL, 20zzl3a); into the
   playable area he lowers two rib tips and the heart organ on its cord. Those three share ONE health pool, take full damage
   throughout, and are always in reach; the windows he gives amplify damage (x2), they never open it.
   I   THE CATHEDRAL OPENS (100-70%): each taught alone first, then paired with one lingering shadow and a safe pedestal:
       ANATOMY OF A DOOR  one limb threads a marked gate and comes out of its partner; the preview shows the entry symbol, the exit
                          symbol and the sweep it makes (CATH_PASSAGE: a pedestal may still re-route it until it commits).
       THE CEILING REMEMBERS  two broad lanes under falling rib shadows; the impact "1" is followed by one echo "2" on the same lanes.
       RETURN TO THE WOUND  he plants his cracked rib before the north gate and charges a star beam toward another gate: turn a
                          pedestal so the beam leaves by the north gate into the gold wound: twelve seconds of double damage. A miss
                          is a clearly marked line strike; the next cycle offers it again.
   II  A UNIVERSE UNDER THE SKIN (70-35%): the petals open on four tiny worlds. One overloads at a time: its output's symbol
       brightens and the pet stands in the pylon of the world that consumes it, projected beside the anchor (CATH_FEED). A drain
       staggers him and lights one of three birth scars (decoration: they lock nothing); a failed drain is a marked heavy ring.
       During a drain UNFINISHED CREATION raises three numbered sectors as translucent columns that erupt in that order (the floor
       stays; the centre, its pylons and three ways out stay clear). Once, two world leeches tether the pet support while two mites
       close in: the drain waits until the leeches are down. One resource problem and one movement pattern at a time.
   III THE WORLD THAT HAS ALREADY ENDED (35-0%): the cathedral folds inward (CATH_SKY 'inside'); his ribs a broken crown, his organs
       three watchful discs. (v487 ZO: the ritual is gone; the Passage rule once more, nothing new to learn) RETURN TO THE HEART: his
       heart charges a star beam toward a gate; turn a pedestal until the beam leaves by the north gate, back into the heart's lit crack.
       Returned: fifteen seconds of double damage. Missed: a heavy pulse that spares the anchor, and another try next cycle. From the
       second one on, one lingering shadow lies beside it, never on both pedestals. No adds in this phase. Between them THE LAST GEOMETRY: a short
       forecast shows a committed gate sweep "1" and a delayed shadow "2" that falls where the pet stands when the sweep lands; the
       links are fixed for the whole sequence.
   (v486 ZO) BETWEEN his mechanics he no longer waits: a burst of DIRECT ATTACKS on the pet (one after each mechanic while phase 1
   teaches, then two), his body drifting along the north edge after the pet meanwhile (back to the axis before any gate act):
       RIB-TIP SLAMS  a rib arm rises over the pet and follows it (the tip's shadow gathering, a gold glow under it), then commits and
                          slams down where it was; the tip stays planted there a moment (a target in reach); the arms alternate.
       SPIRE STABS    one of the twelve spires leaves the sky as a long needle and stabs a quick sequence of small marks that chase
                          the pet (each mark follows it until a half second before its stab): keep moving.
       HEART LASH     he LOWERS the heart into the arena toward the pet, rears its cord back and whips it along a glowing mint line
                          that follows the pet until it commits; two or three lashes.
       ORGAN MOTES    the three organs flare and shed mint motes; each falls onto a glowing spot near the pet, then hunts it, slower
                          than a pet runs and turning wide: outrun them or sidestep as they close; they fade after a few seconds.
       Every one is told by a glow on its spot or line and a wind-up in his model (both layers) and the plain 2D; none starts during
       a mechanic, so nothing unannounced lands on a channel, the drain or a gate act (v487 ZO: the heart's beam is a gate act); the adds stay <= 4.
   At zero everything pending stops: the heart splits and gives up the Passage Sigil, the ribs lose their light and settle into a
   silent open flower, and the sealing follows (the rift's own). Without WebGL: paint2D below and the kits' plain drawings. */
const CATH_ORRYG = { arena: null, make: null, RIG: null };
RiftFiend.define({ id: 'orryg', hpK: 3.0, dmgK: 3.29,   /* v486 ZO: the user's x3 health / x1.4 blows (v484 XD's 1.0 / 2.35, measured ~4:15 practised); his heaviest blows' own factors are trimmed below so none passes ~90% of the pet's health */ name: 'Orryg', title: 'The Unborn Infinity', color: '#171222', glow: '#9CF0DE', accent: '#F2E1A6', biome: 'funeral', r: 2.0, els: ['light', 'dark'], phases: 3, cuts: [1, 0.7, 0.35] }, (() => {
  const { TAU } = RiftFiend, PI = Math.PI;
  const decay = (v, dt, k) => Math.max(0, (v || 0) - dt * k), toward = (v, w, dt, k) => (v || 0) + (w - (v || 0)) * Math.min(1, dt * k), lerp = (a, b, u) => a + (b - a) * u, cl = (x, a, b) => x < (a == null ? 0 : a) ? (a == null ? 0 : a) : x > (b == null ? 1 : b) ? (b == null ? 1 : b) : x, sm = u => { u = cl(u); return u * u * (3 - 2 * u); };
  const sf = (FX, k, ...a) => { const s = FX.H && FX.H.sfx; if (s && s[k]) try { s[k](...a); } catch (e) {} };
  const CA = () => (typeof CATH !== 'undefined' ? CATH : null), PK = () => (typeof CATH_PASSAGE !== 'undefined' ? CATH_PASSAGE : null), FK = () => (typeof CATH_FEED !== 'undefined' ? CATH_FEED : null);   /* v487 ZO: the ritual's kit is no longer read */
  const sky = (k, v) => { try { if (typeof CATH_SKY !== 'undefined' && CATH_SKY && CATH_SKY.set) CATH_SKY.set(k, v); } catch (e) {} };
  const lowFx = () => { try { const C = CA(); return !!(C && C.lowFx ? C.lowFx() : (typeof st !== 'undefined' && st && st.lowFx)); } catch (e) { return false; } };
  const still = () => { try { return lowFx() || (typeof reduceMotion !== 'undefined' && !!reduceMotion); } catch (e) { return false; } };
  /* the palette (the rift's): bone porcelain, near-black plum, tarnished gold, cold mint, restrained coral */
  const BONE = '#E5DFC9', BONE_HI = '#FBF7EA', BONE_D = '#A9A28C', PLUM = '#171222', PLUM_HI = '#4A3C66', GOLD = '#B89A60', GOLD_HI = '#F2E1A6', MINT = '#9CF0DE', MINT_HI = '#DFFFF6', CORAL = '#E58A87', CORAL_HI = '#F7BDB6', VOID = '#07050C';
  const rgba = (h, a) => { const n = parseInt(String(h).slice(1, 7), 16) || 0; return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${cl(a)})`; };
  /* where he is (tiles; the boss's point is the floor under the heart): the egg's axis beyond the north edge, the two rib tips, the
     wound's spot before the north gate, the heart's height */
  /* v489 ZO: SZ, his size (the user: 30% smaller): his whole model, where his heart and rib tips come down, his reach and his targets scale
     with it; the arena, the gates, the pedestals, the wound's spot before the north gate and the beams' routes do not */
  const SZ = 0.7;
  const MY = -12.5, EGG = { y: -14.5, z: 36 }, TIPS = [[-7.2 * SZ, 1.0], [7.2 * SZ, 1.0]], WSPOT = [0, 4.7], HEARTZ = 2.3 * SZ, WOUND_ARM = 0, DISC = 17, RAD = 22;
  const ARENA = (CA() && CA().ARENAS && CA().ARENAS.orryg) || { R: RAD, disc: DISC, carve(set, C) { for (let y = -24; y <= 24; y++) for (let x = -24; x <= 24; x++) { const tx = Math.floor(C.x) + x, ty = Math.floor(C.y) + y, dx = tx + 0.5 - C.x, dy = ty + 0.5 - C.y, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx); let ok = d < DISC; if (!ok && d < RAD) for (let k = 0; k < 4; k++) { let da = a - (PI / 4 + k * PI / 2); while (da > PI) da -= TAU; while (da < -PI) da += TAU; if (Math.abs(da) < 0.42) ok = true; } set(tx, ty, ok ? T_FLOOR : T_SOLID); } }, start(C) { return { x: C.x + 0.5, y: C.y + DISC - 3.2 }; } };
  const GG = () => (typeof ORRYG_GL !== 'undefined' ? ORRYG_GL : null), ggGPU = () => { const o = GG(); return !!(o && o.gpu()); };
  /* the two views of his body (ORRYG_GL and the plain 2D alike): trueK 1 = its true place and size (the reveal's and the flower's
     wide shots); 0 = the sky's backdrop for the play camera: SKYK of the fight's scale, the egg's middle SKYA tiles above the boss's point
     on the screen, so the egg, its cavity, the ribs, rings and spires are all in view over the north edge (in phase 3 a little larger) */
  const SKYK = 0.33, SKYA = 7.4;
  function layOf(P, X, Y, T) { const u = P.trueK || 0, si = sm(P.inside || 0), kb = lerp(SKYK * (1 + 0.22 * si), 1, u) * SZ /* v489 ZO */, Tb = T * kb, yE = lerp(Y - (SKYA + 4.0 * si + 2.2 * (P.rise || 0) /* v490 ZO */) * SZ * T, Y + (EGG.y - EGG.z) * SZ * T, u); return { X, Y: yE - (EGG.y - EGG.z) * Tb, T: Tb, yE }; }
  // the camera's wide shots (the reveal, the flower): 0..1, shared by camFocus and the body's view
  function viewU(FX, m) { const M = FX.mem; if (m.dead) { if (M.deadT == null || M.deadT > 6) return 0; return sm((M.deadT - 0.3) / 1.2) * (1 - sm((M.deadT - 4.6) / 1.4)); } const e = M.entT; return e < 7.4 ? sm((e - 0.2) / 1.2) * (1 - sm((e - 5.4) / 1.9)) : 0; }
  const RXC = new WeakMap();
  function rxOf(FX) { if (!FX || !FX.g || !(FX.S && FX.S.started) || !CA()) return null; if (RXC.has(FX)) return RXC.get(FX); let X = null; try { const C = CA().ctx({ g: FX.g }); X = C && C.X && C.X.rift ? C.X : null; } catch (e) { X = null; } if (X) RXC.set(FX, X); return X; }
  const modOf = FX => { const RX = rxOf(FX); return RX && RX.rift && RX.rift.self ? RX.rift.self.mod : null; };
  const say = (FX, key, s, sub, col) => { const M = FX.mem, first = !M.seen[key]; M.seen[key] = true; FX.H.banner(s, sub, col || MINT_HI, first ? 2.8 : 1.3, true); };
  const mote = (FX, x, y, col) => FX.H.part({ kind: 'spark', x, y, vx: FX.rnd(-1, 1), vy: FX.rnd(-2.4, -0.8), g: 1.2, life: 0.9, max: 0.9, size: 2, color: col });
  const pick = a => a[Math.floor(Math.random() * a.length)];

  /* ================= the stage: the gates, the pedestals, the anchor (and, in phase 2, the pylons) ================= */
  function make(X, self, H) { const C = X.M.FC || { x: 28, y: 28, R: RAD }, me = X.me, K = PK();
    const P = K ? K.make({ C, R: DISC, pedestals: [{ id: 'pL', x: C.x - 6.5, y: C.y + 6, dir: -1 }, { id: 'pR', x: C.x + 6.5, y: C.y + 6, dir: 1 }], laneW: 5 }) : null; if (P) { P.objs(H, X); P.armed = false;
      // v489 ZO: the north gate lies under his body in play: no stone door hanging inside him; it is drawn as a portal set into the floor (a
      // star-dark opening in two gold rings with turning sigil marks, its symbol in the opening, its partner's small on the rim, lit as the kit
      // lights it). Its place, links, lanes and beams are the kit's, unchanged (CATH_PASSAGE's API untouched: only this stage object's picture).
      // v490 ZO: he moves round the rim: whichever gate he sits behind is the portal; the others keep the kit's arches
      for (const g of P.gates || []) if (g.obj && g.obj.draw) { const d0 = g.obj.draw; g.obj.draw = function (c, Xs, Ys, T) { if (gateBehind(mod.fight) === g.id) return northPortal(c, P, g, X.sx(g.x), X.sy(g.y), X.Tz(), mod.t); return d0.call(this, c, Xs, Ys, T); }; } }
    const V = { sx: X.sx, sy: X.sy, T: 1, t: 0 }, mod = { C, P, F: null, R: null, H, X, V, fight: null, anchorOn: true, t: 0 };
    // the central anchor: a low ivory dais and its sign
    mod.anchor = H.obj({ x: C.x, y: C.y, kind: 'cathanchor', r: 0.1, h: 1.4, label: '', draw(c, Xs, Ys, T) { if (mod.anchorOn) anchorArt(c, Xs, Ys, T, mod.t); } });
    mod.update = dt => { mod.t += dt; V.T = X.Tz(); V.t = mod.t; if (P) P.update(dt, me); if (mod.F) mod.F.update(dt, me); };
    mod.drawGround = c => { V.T = X.Tz(); V.t = mod.t; if (P) P.draw(c, X, V, 'g'); const F = mod.F;
      if (F) { if (!layKit(c, 'orrygF', 'g', X, F, V)) F.drawGround(c, V); }
      if (mod.fight) groundMarks(c, mod.fight, X, V); };
    mod.drawOver = c => { V.T = X.Tz(); if (P) { P.draw(c, X, V, 'o'); P.labels(c, V); } const F = mod.F; if (F) { if (!layKit(c, 'orrygF', 'o', X, F, V)) F.drawOver(c, V); F.labels(c, V); }
      if (mod.fight) overMarks(c, mod.fight, X, V); };
    mod.goal = () => (mod.fight && mod.fight.m && mod.fight.m.dead ? 'The Passage Sigil is free' : 'Orryg, the Unborn Infinity');
    return mod; }
  const layKit = (c, key, which, X, F, V) => { const K = PK(); return !!(K && K.lay(c, key, which, X, { F, V }, which === 'o' ? (Q, s) => s.F.layOver(Q, s.V) : (Q, s) => s.F.layGround(Q, s.V))); };
  function anchorArt(c, X, Y, T, t) { c.save(); c.translate(X, Y); c.lineJoin = 'round'; c.strokeStyle = '#2A2233'; c.lineWidth = Math.max(1.5, T * 0.05);
    c.fillStyle = BONE_D; c.beginPath(); c.ellipse(0, 0, T * 1.05, T * 0.5, 0, 0, TAU); c.fill(); c.stroke(); c.fillStyle = BONE; c.beginPath(); c.ellipse(0, -T * 0.16, T * 0.92, T * 0.42, 0, 0, TAU); c.fill(); c.stroke();
    c.strokeStyle = GOLD; c.lineWidth = Math.max(1.5, T * 0.07); c.beginPath(); c.ellipse(0, -T * 0.16, T * 0.66, T * 0.3, 0, 0, TAU); c.stroke();
    const C = CA(); let ok = false; c.save(); c.translate(0, -T * 0.16); c.scale(1, 0.48); try { ok = !!(C && C.icon && C.icon(c, 'anchor', 0, 0, T * 0.5, GOLD_HI)); } catch (e) { ok = false; } if (!ok) { c.fillStyle = GOLD_HI; c.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, r = i % 2 ? T * 0.14 : T * 0.42; i ? c.lineTo(Math.cos(a) * r, Math.sin(a) * r) : c.moveTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill(); } c.restore();
    c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.3 + (still() ? 0 : 0.12 * Math.sin(t * 2)); if (typeof glowSprite === 'function') blitSized(c, glowSprite(MINT), -T * 1.3, -T * 1.1, T * 2.6, T * 1.8); c.restore(); }
  /* v489 ZO: the north gate's picture in his stage: a portal set into the floor (plain 2D, feathered light; drawn as a stage object) */
  function northPortal(c, P, g, Xs, Ys, T, t) { const K = PK(); if (!K) return; const calm = still(), lit = cl(g.lit || 0), mk = g.mark, hot = mk === 'out' ? (g.col || GOLD_HI) : mk === 'in' ? GOLD_HI : MINT, R = T * 1.15, rot = calm ? 0 : t * 0.35, pu = calm ? 0.8 : 0.8 + 0.2 * Math.sin(t * 2.2);
    c.save(); c.lineCap = 'round';
    if (typeof glowSprite === 'function') { c.globalCompositeOperation = 'lighter'; c.globalAlpha = (0.24 + 0.36 * lit + (mk ? 0.22 : 0)) * pu; blitSized(c, glowSprite(hot), Xs - R * 1.9, Ys - R * 1.9, R * 3.8, R * 3.8); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; }
    const g2 = c.createRadialGradient(Xs, Ys, 0, Xs, Ys, R); g2.addColorStop(0, rgba('#2E1A4E', 0.96)); g2.addColorStop(0.72, rgba(VOID, 0.94)); g2.addColorStop(1, rgba(VOID, 0)); c.fillStyle = g2; c.beginPath(); c.arc(Xs, Ys, R, 0, TAU); c.fill();
    for (let i = 0; i < 9; i++) { const a = i * 2.39996 + rot * 0.6, r = R * (0.18 + 0.5 * ((i * 0.618) % 1)); c.fillStyle = rgba(i % 3 ? BONE_HI : MINT_HI, 0.55 + 0.35 * lit); const sz = Math.max(1, T * (i % 3 ? 0.05 : 0.08)); c.fillRect(Xs + Math.cos(a) * r - sz / 2, Ys + Math.sin(a) * r - sz / 2, sz, sz); }
    c.strokeStyle = rgba(lit > 0.3 ? GOLD_HI : GOLD, 0.85 + 0.15 * lit); c.lineWidth = Math.max(1.5, T * 0.09); c.beginPath(); c.arc(Xs, Ys, R, 0, TAU); c.stroke(); c.lineWidth = Math.max(1, T * 0.05); c.beginPath(); c.arc(Xs, Ys, R * 0.74, 0, TAU); c.stroke();
    c.strokeStyle = rgba(hot, 0.5 + 0.45 * lit); c.lineWidth = Math.max(1.2, T * 0.07); for (let i = 0; i < 12; i++) { const a = rot + i * TAU / 12, r0 = R * 0.79, r1 = R * (i % 3 ? 0.88 : 0.95); c.beginPath(); c.moveTo(Xs + Math.cos(a) * r0, Ys + Math.sin(a) * r0); c.lineTo(Xs + Math.cos(a) * r1, Ys + Math.sin(a) * r1); c.stroke(); }
    try { K.symbol(c, g.sym, Xs, Ys, T * 0.55, mk === 'out' && g.col ? CORAL_HI : GOLD_HI, 0.75 + 0.25 * lit); const q = P.gate(P.partner(g.id)), px = Xs + R * 0.98, py = Ys - R * 0.2; c.beginPath(); c.arc(px, py, T * 0.42, 0, TAU); c.fillStyle = rgba(PLUM, 0.92); c.fill(); c.lineWidth = Math.max(1, T * 0.05); c.strokeStyle = rgba(GOLD, 0.9); c.stroke(); K.symbol(c, q.sym, px, py, T * 0.25, GOLD_HI, 0.95); } catch (e) { /* (the symbols are the kit's) */ }
    c.restore(); }
  CATH_ORRYG.arena = ARENA; CATH_ORRYG.make = make;
  try { if (CA() && CA().defArena) CA().defArena('orryg', { make }); } catch (e) { /* (the rift's skeleton is not there: the fight still runs on a plain arena) */ }

  /* ================= the definition ================= */
  const DEF = {
    arenaR: ARENA.R, carve: ARENA.carve, firstAct: 'arrive', artY: 0.86,
    artPoses: [{ name: 'phase 1: folded round the egg, the shell split, the rib tips and heart lowered', mem: {} },
      { name: 'before the entrance: the ribs still part of the chamber, the egg shut', mem: { fold: 0, split: 0, lower: 0 } },
      { name: 'the entrance: the ribs folding in, the upper shell splitting', mem: { fold: 0.7, split: 0.55, lower: 0 } },
      { name: 'anatomy of a door: a limb threads the west gate and comes out of the east', mem: { demoThread: 1 } },
      { name: 'the ceiling remembers: both rib arms raised', mem: { armLift: [1, 1], sway: 1 } },
      { name: 'return to the wound: the cracked rib planted, the star beam charged, the wound lit', mem: { charge: 1, wound: 1, plant: 1 } },
      { name: 'phase 2: the petals open, four worlds, one overloading, two scars lit', mem: { bloom: 1, worlds: 1, over: 1, overK: 1, scars: 2 } },
      { name: 'staggered: a drain has gone through him', mem: { bloom: 1, worlds: 1, stun: 1, scars: 3 } },
      { name: 'phase 3: inside him; the ribs a broken crown, the organs watchful discs', mem: { inside: 1, bloom: 1 } },
      { name: 'zero: the heart splitting', mem: { dead: 1, dim: 0.5, heartSplit: 0.7, flower: 0.25, bloom: 0.3 } },
      { name: 'fallen: the ribs a silent open flower', mem: { dead: 1, dim: 1, heartSplit: 1, flower: 1, bloom: 0 } }],
    phaseNames: ['The Cathedral Opens', 'A Universe Under the Skin', 'The World That Has Already Ended'],
    start(C) { return ARENA.start(C); },
    props() { return []; },
    drawProp(c, FX, p, X, Y, T, t) { if (p.kind === 'remains' && FX.m) { const o = GG(), Xm = FX.sx(FX.m.x), Ym = FX.sy(FX.m.y); if (o && o.draw(c, FX, FX.m, Xm, Ym, T, t)) return; c.save(); paint2DNear(c, FX, FX.m, Xm, Ym, T, t); c.restore(); } },
    paintGround(c, A2) { try { if (typeof CATH_PIECES !== 'undefined' && CATH_PIECES.arenaFloor && CATH_PIECES.arenaFloor(c, 'orryg', A2)) return; } catch (e) { /* (the plain floor below) */ } paintFloor(c, A2); },
    sky(c, W, H, t, cam, T) { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0B0812'); g.addColorStop(0.6, PLUM); g.addColorStop(1, '#221A30'); c.fillStyle = g; c.fillRect(0, 0, W, H); },
    RIG: { EGG, TIPS, WSPOT, HEARTZ, WOUND_ARM, MY, SZ /* v489 ZO */, poseOf: (FX, M) => poseOf(FX, M), demoMem: (FX, m) => demoMem(FX, m), layOf: (P, X, Y, T) => layOf(P, X, Y, T), inStrike: (s, x, y, pad) => inStrike(s, x, y, pad) /* v486 ZO: (tests: the bench's reading of his marks) */, gateBehind: FX => gateBehind(FX) /* v490 ZO */ },
    get MODEL() { return GG(); }, preload(P) { const o = GG(); return o ? o.preload(P) : []; },
    camFocus(FX, m) { const M = FX.mem, C = FX.C; if (!M.P) return null;
      if (m.dead) { if (M.deadT == null || M.deadT > 6) return null; const u = viewU(FX, m); return { x: m.x, y: lerp(m.y - 6, m.y - 23.5 * SZ, u), k: lerp(0.5, 1, u), zoom: lerp(0.34, 0.12 / SZ, u) };   /* v489 ZO: framed for his size */ }   // (the flower: the whole of him once more)
      const e = M.entT; if (e < 7.4) { const u = viewU(FX, m); return { x: m.x, y: lerp(m.y - 6, m.y - 43.5 * SZ, u), k: lerp(0.5, 1, u), zoom: lerp(0.34, 0.104 / SZ, u) }; }   // (the reveal: the whole of him, then down to the edge)
      if (M.inK > 0.02 && M.inK < 0.98) return { x: m.x, y: m.y - 14 * SZ, k: 0.5, zoom: 0.3 };
      /* v490 ZO: the camera follows his station: a gate act frames the court between him and the centre; a barrage frames him and the court */ const fw = fwd(M);
      if (M.A && M.A.kind === 'barrage') { const side = Math.abs(m.x - C.x) > 4; return { x: lerp(C.x, m.x, side ? 0.65 : 0.5), y: lerp(C.y, m.y, 0.5) - 3, k: side ? 0.55 : 0.45, zoom: side ? 0.28 : 0.32 }; }
      if (M.A && Math.abs(fw[0]) > 0.5 && (M.A.kind === 'heart' || M.A.kind === 'over' || M.A.kind === 'wound' || M.A.kind === 'geometry' || M.A.kind === 'door')) return { x: C.x - fw[0] * 6, y: C.y - 2, k: 0.55, zoom: 0.27 };   /* v490 ZO: at a side gate a gate act frames him, both pedestals and the pet */
      if (M.A && M.A.kind === 'heart') return { x: C.x - fw[0] * 7.5, y: C.y - fw[1] * 7.5, k: 0.5, zoom: 0.34 };   /* v487 ZO: the heart, the north gate and both pedestals in one view */
      if (M.A && (M.A.kind === 'over' || M.A.kind === 'wound' || M.A.kind === 'geometry')) return { x: C.x - fw[0] * 5, y: C.y - fw[1] * 5, k: 0.5, zoom: Math.abs(fw[0]) > 0.5 ? 0.3 : 0.34 };
      if (Math.abs(m.x - C.x) > 4) { const sg = Math.sign(m.x - C.x); return { x: m.x - sg * 2.5, y: m.y - 5.5, k: 0.62, zoom: 0.28 }; }   /* v490 ZO: at a side gate: lean well toward him and pull back a little, so his heart, both tips and most of his body are in view with the pet */
      return { x: lerp(C.x, m.x, 0.9), y: m.y - 6.5, k: 0.38, zoom: 0.34 }; },
    /* ---- the fight ---- */
    init(FX) { const M = FX.mem, m = FX.m, C = FX.C; m.act = 'enter'; m.noTouch = true; m.touchK = 0; m.x = C.x; m.y = C.y + MY; /* v490 ZO */ M.st = { id: 'N', th: STA.N, d: 0 }; M.shots = []; M.spool = []; M.barT = 0;
      Object.assign(M, { bt: 0, entT: 0, picks: 0, nextAct: null, seen: {}, A: null, Q: [], fold: 0, split: 0, lower: 0, mirror: 0, bobV: 0, bloom: 0, bloomW: 0, worlds: 0, over: -1, overK: 0, scars: 0, scarNew: 0, inK: 0, inW: 0, armLift: [0, 0], armLiftW: [0, 0], armHit: [0, 0], plant: 0, plantW: 0, wound: 0, vuln: 0, vulnK: 1, charge: 0, chargeW: 0, sway: 0, swayW: 0, stunK: 0, recoil: 0, thread: null, reIdx: -1, reK: 0, reT: 6, dim: 0, flower: 0, heartSplit: 0, sigil: 0, adds: [], socks: null, leeched: false, taught: {}, log: [],
        /* v486 ZO: the direct attacks' state: the burst left, the last kind, the drift along the edge, the motes, the arms' overrides, the stab needle, the lash, the heart lowered */ burst: 0, lastD: '', driftW: 0, motes: [], tipOv: [null, null], armGlow: [0, 0], stab: null, lash: null, heartOff: [0, 0, 0], heartW: [0, 0, 0], moteK: 0, windK: 0,
        stat: { doors: 0, doorHit: 0, ceilings: 0, ceilHit: 0, wounds: 0, woundOk: 0, overs: 0, drains: 0, fails: 0, sectors: 0, sectorHit: 0, leeches: 0, hearts: 0, heartOk: 0 /* v487 ZO (was the ritual's) */, geos: 0, geoHit: 0, shifts: 0, barrages: 0, shards: 0, shardHit: 0, /* v490 ZO */ slams: 0, slamHit: 0, stabs: 0, stabHit: 0, lashes: 0, lashHit: 0, motes: 0, moteHit: 0 } });
      M.P = { ok: 1 }; const mod = modOf(FX); if (mod) mod.fight = FX; sky('ribs', 0); sky('inside', 0); },
    phase(FX, p, lv) { const M = FX.mem, m = FX.m; resetAll(FX, m); M.recoil = 1; M.kick = 1.4; M.shiftTo = otherGate(M);   /* v490 ZO: each new form, a new side */   /* v489 ZO: a big bloom */ FX.H.flash(0.2, MINT_HI);
      if (lv === 2) { M.bloomW = 1; M.picks = 0; M.nextAct = 'over'; FX.H.banner('A UNIVERSE UNDER THE SKIN', 'The petals open on four tiny worlds. When one overloads, stand in the pylon of the world that consumes what it makes', MINT_HI, 3.2, true); startFeed(FX); }
      if (lv >= 3) { M.bloomW = 1; M.inW = 1; M.picks = 0; M.nextAct = 'heart'; endFeed(FX); sky('inside', 1); FX.H.banner('THE WORLD THAT HAS ALREADY ENDED', 'The cathedral folds inward: you stand inside him. Turn his own star back into his heart', MINT_HI, 3.4, true); /* v487 ZO: no ritual */ } },
    ai(FX, m, dt) { const M = FX.mem, lv = FX.S.lv; m.actT += dt; m.noTouch = true;
      switch (m.act) {
        case 'arrive': if (M.entT > 7.2) { m.act = 'idle'; m.actT = 0; } break;
        case 'idle': if (lv >= 3 && M.inK < 0.92 && M.inW > 0) break;   // (the fold finishes before anything is asked of the player)
          if (m.actT > (M.burst > 0 && !M.nextAct ? 0.6 /* v486 ZO: a direct attack follows sooner */ : lv >= 3 ? 1.1 : lv >= 2 ? 1.2 : 1.4) / FX.S.fast) choose(FX, m); break;
        case 'act': { const A = M.A; if (!A) { endAct(FX, m); break; } A.t += dt; if (A.tick(FX, m, A, dt)) endAct(FX, m); break; }
        default: endAct(FX, m);
      }
      FX.parts(partsList(FX, m)); },
    stunned(FX, m, dt) { const M = FX.mem; m.noTouch = true; M.shT = (M.shT || 0) - dt;
      if (M.shT <= 0 && !lowFx()) { M.shT = 0.22; const a = Math.random() * TAU; FX.H.part({ kind: 'spark', x: m.x + Math.cos(a) * 1.4, y: m.y - 2 + Math.sin(a), vx: Math.cos(a) * 0.6, vy: -1.2, g: -0.4, life: 1.0, max: 1.0, size: 2, color: Math.random() < 0.5 ? MINT_HI : GOLD_HI }); }
      /* v486 ZO: no strikeTick here: update() already runs it every frame (stunned, it ran twice: a pending strike's warning was halved) */ FX.parts(partsList(FX, m)); },
    update(FX, dt) { const M = FX.mem, m = FX.m, me = FX.me; if (!m || !M.P) return; M.bt += dt; M.entT += dt; const mod = modOf(FX); if (mod && !mod.fight) mod.fight = FX;
      if (m.dead) { deadTick(FX, m, dt, mod); easePose(FX, m, dt); M.trueK = viewU(FX, m); return; }
      M.trueK = viewU(FX, m);
      // the entrance: the ribs leave the chamber's walls and fold round the egg; the shell splits; for a moment the whole of him
      // moves as the pet moves; then the rib tips and the heart come down into reach
      { const e = M.entT; M.fold = sm((e - 0.3) / 2.7) * (1 - 0.3 * (M.travel || 0)) /* v490 ZO: his ribs spread as he moves */; M.split = Math.max(M.split, sm((e - 2.6) / 1.6)); M.lower = sm((e - 5.2) / 1.8); M.mirror = sm((e - 3.6) / 0.5) * (1 - sm((e - 5.6) / 0.6)); sky('ribs', M.fold);
        if (e < 3.2 && !lowFx() && Math.random() < dt * 8) mote(FX, m.x + FX.rnd(-14, 14), m.y - 6 + FX.rnd(-3, 3), BONE_HI);
        if (!M.landed && e > 6.9) { M.landed = true; for (let i = 0; i < 2; i++) { const p = tipPos(FX, i); FX.H.ring(p.x, p.y, 0.3, 2.6, 0.45, BONE_HI, 0.4); for (let k = 0; k < 6; k++) mote(FX, p.x, p.y, GOLD_HI); } FX.H.shake(8, 0.3); sf(FX, 'thud'); } }
      // the pet's idle, mirrored by the whole silhouette for a moment (a picture only: the controls stay the player's)
      { const bob = Math.sin((me.bob != null ? me.bob : M.bt * 5.2)) * (still() ? 0.3 : 1); M.bobV = toward(M.bobV, bob * M.mirror, dt, 10); }
      M.recoil = decay(M.recoil, dt, 2.4); M.kick = decay(M.kick, dt, 0.9); if (m.stunT > 0 && !(M.stunK > 0.05)) M.kick = Math.max(M.kick || 0, 0.9);   /* v489 ZO: his bloom settles; a stagger throws it wide */ M.armHit[0] = decay(M.armHit[0], dt, 3); M.armHit[1] = decay(M.armHit[1], dt, 3);
      const stun = m.stunT > 0; M.stunK = toward(M.stunK, stun ? 1 : 0, dt, 3);
      // the windows: the wound (12 s), a drain (8 s), the star returned into his heart (15 s): damage x2 (x1.5 a drain); never a lock
      if (M.vuln > 0) { M.vuln -= dt; if (M.vuln <= 0) { M.vuln = 0; M.vulnK = 1; FX.H.text(m.x, m.y - 5, 'The window closes', MINT_HI, 13); } }
      M.wound = toward(M.wound, M.vuln > 0 && M.vulnKind === 'wound' ? 1 : M.A && M.A.kind === 'wound' ? 0.45 : 0, dt, 4);
      M.crack = toward(M.crack || 0, M.vuln > 0 && M.vulnKind === 'star' ? 1 : M.A && M.A.kind === 'heart' ? 0.6 + 0.4 * (M.charge || 0) : 0, dt, 4);   /* v487 ZO: the heart's crack, lit while it is the target and while its window is open */
      // the pet is eased out from under the heart and the planted tips (walked round, not through)
      directTick(FX, m, dt);   /* v486 ZO: the drift, the motes, the arms' and the heart's poses */
      shotsTick(FX, m, dt); if (M.entT > 7.4) M.barT = (M.barT || 0) + dt; M.travel = M.A && M.A.kind === 'shift' ? M.travel || 0 : decay(M.travel, dt, 2); if (!(M.A && M.A.kind === 'barrage')) M.barWarn = 0;   /* v490 ZO */
      if (!me.dead && M.lower > 0.9) { for (const [x, y, r0] of [[m.x + M.heartOff[0], m.y + M.heartOff[1], 1.25 * SZ], ...[0, 1].map(i => { const p = tipPos(FX, i); return [p.x, p.y, M.armLift[i] > 0.3 ? 0 : 0.9 * SZ /* v486 ZO: a raised tip does not shove */]; })]) { const dx = me.x - x, dy = me.y - y, d = Math.hypot(dx, dy); if (d < r0 && d > 1e-4) FX.push(dx / d * (r0 - d), dy / d * (r0 - d)); } }
      // idle: now and then a limb folds away into nothing and rethreads itself
      M.reT -= dt; if (M.reT <= 0 && M.reIdx < 0 && !M.thread) { M.reIdx = Math.floor(Math.random() * 12); M.reU = 0; } if (M.reIdx >= 0) { M.reU += dt / 3.2; M.reK = Math.sin(PI * cl(M.reU)); if (M.reU >= 1) { M.reIdx = -1; M.reK = 0; M.reT = still() ? 14 : 5 + Math.random() * 4; } }
      strikeTick(FX, dt); addsTick(FX, dt);
      // phase 3: his watchful discs dim while a beat's or a strike's tells are up (the floor's marks read first)
      { const busy = FX.S.lv >= 3 && (M.Q.some(s => !s.fired) || (M.A && (M.A.kind === 'geometry' || M.A.kind === 'heart' /* v487 ZO */))); M.discDim = toward(M.discDim || 0, busy ? 1 : 0, dt, 2.5); }
      // his breathing is the architecture's
      sky('breath', 0.5 + 0.5 * Math.sin(M.bt * 1.38));
      easePose(FX, m, dt); },
    dmgK(FX, m) { const M = FX.mem; M.recoil = Math.max(M.recoil || 0, 0.4); return M.vuln > 0 ? M.vulnK : 1; },
    get keep() { return null; },
    // his body is drawn under the play (after the floor, before every tell and creature): the GPU model's sky layer, else the plain 2D
    overlay(c, FX, t, T) { const m = FX.m, M = FX.mem; if (!m || !M || !M.P) return; const X = FX.sx(m.x), Y = FX.sy(m.y), stamp = FX.g ? FX.g.t : 1; let ok = false;
      { const o = GG(); try { ok = !!(o && o.overlay && o.overlay(c, FX, t, T)); } catch (e) { ok = false; } }
      if (!ok) { c.save(); paint2DBody(c, FX, m, X, Y, T, t); c.restore(); } M.bodyAt = stamp; },
    draw(c, FX, m, X, Y, T, t) { Y += (m.z || 0) * T * 4; c.globalAlpha = 1; { const o = GG(); if (o && (FX.S && FX.S.started ? !(m.dead && !FX.mem.rem) : true) && o.draw(c, FX, m, X, Y, T, t)) return; }
      const M = FX.mem, started = FX.S && FX.S.started; if (!started || !M || M.bodyAt !== (FX.g ? FX.g.t : 1)) paint2DBody(c, FX, m, X, Y, T, t); paint2DNear(c, FX, m, X, Y, T, t); },
    drawFx(c, FX, T, t) { /* (his marks are laid by the stage: groundMarks / overMarks, through the rift's own passes) */ },
  };
  CATH_ORRYG.RIG = DEF.RIG;

  /* ================= the pose the model reads (numbers only; everything on the fight's clock) ================= */
  /* v490 ZO: his STATION: the gate he sits behind (N, E or W: never S, his body hangs up the screen over the court), its angle round the
     centre, and his drift d along that edge. fwd = toward the centre, tng = along the edge (N: east) */
  const STA = { N: -PI / 2, E: 0, W: -PI }, OPP = { N: 'S', E: 'W', W: 'E', S: 'N' };
  const fwdOf = th => [-Math.cos(th), -Math.sin(th)], tngOf = th => [-Math.sin(th), Math.cos(th)], fwd = M => fwdOf(M && M.st ? M.st.th : STA.N);
  function place(FX) { const M = FX.mem, m = FX.m, C = FX.C, S = M.st, t = tngOf(S.th); m.x = C.x + Math.cos(S.th) * -MY + t[0] * S.d; m.y = C.y + Math.sin(S.th) * -MY + t[1] * S.d; }
  // the gate behind him now (null while he is between two): the beam's exit, drawn as the floor portal
  function gateBehind(FX) { const M = FX && FX.mem; if (!M || !M.st) return 'N'; let best = null, bd = 0.85; for (const id in STA) { const d = Math.abs(M.st.th - STA[id]); if (d < bd) { bd = d; best = id; } } return best; }
  function restTip(FX, i) { const M = FX.mem, m = FX.m, f = fwd(M); return { x: m.x + TIPS[i][0] + f[0] * TIPS[i][1], y: m.y + f[1] * TIPS[i][1] }; }
  function wspot(FX) { const m = FX.m, f = fwd(FX.mem); return { x: m.x + f[0] * WSPOT[1], y: m.y + f[1] * WSPOT[1] }; }
  const tipPos = (FX, i) => { const M = FX.mem, pl = i === WOUND_ARM ? sm(M.plant || 0) : 0, r0 = restTip(FX, i), w = wspot(FX), x = lerp(r0.x, w.x, pl), y = lerp(r0.y, w.y, pl), o = M.tipOv && M.tipOv[i];   /* v490 ZO: about his station */   /* v486 ZO: a slam carries the tip to where it strikes */
    if (o && o.k > 0) { const k = sm(o.k); return { x: lerp(x, o.x, k), y: lerp(y, o.y, k) }; } return { x, y }; };
  function demoMem(FX, m) { const M = FX.mem || (FX.mem = {}); if (!M.P) { Object.assign(M, Object.assign({ trueK: 1, bt: 2.4, entT: 99, fold: 1, split: 1, lower: 1, bloom: 0, worlds: 0, over: -1, overK: 0, scars: 0, scarNew: 0, inside: 0, armLift: [0, 0], armHit: [0, 0], plant: 0, wound: 0, charge: 0, sway: 0, stun: 0, recoil: 0, dim: 0, flower: 0, heartSplit: 0, bobV: 0, reIdx: -1, reK: 0 }, M));
      if (M.inside != null) M.inK = M.inside; if (M.stun) M.stunK = M.stun;
      if (M.demoThread) M.thread = { limb: 5, pin: [-16.2, 12.5, 2.2], k: 1, out: { p: [16.2, 12.5, 1.2], a: PI + 0.25, len: 15, k: 1 } };
      M.P = { demo: 1 }; } return M; }
  function poseOf(FX, M) { const m = FX.m || { x: 0, y: 0 }, me = FX.me || { x: 0, y: 8 }, bt = M.bt || 0, lx = me.x - m.x, ly = me.y - (m.y - 9), ll = Math.hypot(lx, ly) || 1;
    const fq = fwd(M), tips = [0, 1].map(i => { const pl = i === WOUND_ARM ? sm(M.plant || 0) : 0, o = M.tipOv && M.tipOv[i], x = lerp(TIPS[i][0] + fq[0] * TIPS[i][1], fq[0] * WSPOT[1], pl), y = lerp(fq[1] * TIPS[i][1], fq[1] * WSPOT[1], pl);   /* v490 ZO: about his station */ if (o && o.k > 0) { const k = sm(o.k); return [lerp(x, o.x - m.x, k), lerp(y, o.y - m.y, k)]; } return [x, y]; });   /* v486 ZO: a slam's tip */
    const ho = M.heartOff || [0, 0, 0], st = M.stab, la = M.lash;
    return { t: bt, breath: still() ? 0.5 : 0.5 + 0.5 * Math.sin(bt * 1.38), beat: still() ? 0.3 : Math.pow(0.5 + 0.5 * Math.sin(bt * 3.4), 6),
      fold: M.fold == null ? 1 : M.fold, split: M.split == null ? 1 : M.split, bloom: M.bloom || 0, inside: M.inK || 0, lower: M.lower == null ? 1 : M.lower, bob: M.bobV || 0,
      armLift: M.armLift || [0, 0], armHit: M.armHit || [0, 0], tips, wound: M.wound || 0, scarBits: (1 << Math.min(3, M.scars || 0)) - 1, scarNew: M.scarNew || 0, over: M.over == null ? -1 : M.over, overK: M.overK || 0, worlds: M.worlds || 0,
      thread: M.thread || null, charge: M.charge || 0, recoil: M.recoil || 0, stun: M.stunK || 0, sway: M.sway || 0, reIdx: M.reIdx == null ? -1 : M.reIdx, reK: M.reK || 0,
      dim: M.dim || 0, flower: M.flower || 0, heartSplit: Math.max(M.heartSplit || 0, 0.12 * (M.crack || 0)) /* v487 ZO: the crack opens a little while it is the target */, crack: M.crack || 0, sigil: M.sigil || 0, trueK: M.trueK || 0, discDim: M.discDim || 0, look: [cl(lx / ll, -1, 1), cl(ly / ll, -1, 1)],
      /* v486 ZO: the direct attacks' pose (tiles relative to the boss's point): the heart lowered (dx, dy, dz), the stab needle (its spire, its point, its height,
         its presence), the lash (its root, its angle, its length, the wind-up 0..1, the whip out 0..1), the arms' wind-up glow, the organs' flare, the body's wind-up glow */
      heart: ho, stab: st && st.k > 0.005 ? { limb: st.limb, p: [st.x - m.x, st.y - m.y, st.z], k: st.k, glow: st.glow || 0 } : null,
      lash: la && (la.wind > 0.005 || la.whip > 0.005) ? { o: [la.ox - m.x, la.oy - m.y], a: la.a, len: la.len, wind: la.wind, whip: la.whip } : null, armGlow: M.armGlow || [0, 0], moteK: M.moteK || 0, windK: M.windK || 0,
      /* v489 ZO: his life: calm (reduced motion / fewer effects: small, no flutter) and the kick (a phase change, a strike, a stagger: a bigger bloom) */ calm: still() ? 1 : 0, kick: M.kick || 0, rise: M.travel || 0 /* v490 ZO: he rises a little as he moves */ }; }
  function easePose(FX, m, dt) { const M = FX.mem;
    M.bloom = toward(M.bloom, M.bloomW || 0, dt, 0.9); M.worlds = toward(M.worlds, M.bloom > 0.5 && !(M.inW > 0) ? 1 : 0, dt, 1.5); M.inK = toward(M.inK, M.inW || 0, dt, 0.55); if (Math.abs(M.inK - (M.inW || 0)) < 0.01) M.inK = M.inW || 0;
    for (let i = 0; i < 2; i++) M.armLift[i] = toward(M.armLift[i], M.armLiftW[i] || 0, dt, M.armLiftW[i] ? 2.4 : 14);
    M.plant = toward(M.plant, M.plantW || 0, dt, 2.2); M.charge = toward(M.charge, M.chargeW || 0, dt, M.chargeW ? 1.4 : 4); M.sway = toward(M.sway, M.swayW || 0, dt, 2); M.overK = toward(M.overK, M.over >= 0 ? 1 : 0, dt, 3); M.scarNew = decay(M.scarNew, dt, 0.5); }
  function partsList(FX, m) { const M = FX.mem; if (!(M.lower > 0.85) || m.dead) return []; const a = tipPos(FX, 0), b = tipPos(FX, 1), ho = M.heartOff || [0, 0, 0]; return [{ key: 'tipL', dx: a.x - m.x, dy: a.y - m.y, r: 1.25 * SZ }, { key: 'tipR', dx: b.x - m.x, dy: b.y - m.y, r: 1.25 * SZ }, { key: 'heart', dx: ho[0], dy: ho[1] - HEARTZ - ho[2] + 0.5 /* v486 ZO: lowered with the lash */, r: 1.6 * SZ /* v489 ZO */ }]; }

  /* ================= his own strikes: every one announced, drawn as a glow, numbered where it is one of a sequence ================= */
  /* a strike: { kind 'lane' | 'cone' | 'sector' | 'ring' | 'disc', its numbers, T (the warning: >= 2 s), n (its order badge), echo
     (the dashed second outline), dmg, vis ('shadow': a falling rib's shadow; 'column': a rising column; 'sweep'), dyn() (its shape
     until it commits at T - lock), fn(hit) } */
  function strike(FX, o) { const s = Object.assign({ t: 0, T: 2.4, n: null, echo: false, dmg: 0, vis: '', lock: 0, fired: false, seed: Math.random() * 40, col: CORAL }, o); if (s.T < 2) s.T = 2; FX.mem.Q.push(s); return s; }
  function inStrike(s, x, y, pad) { const dx = x - s.x, dy = y - s.y, d = Math.hypot(dx, dy); pad = pad || 0;
    if (s.kind === 'lane') { const ca = Math.cos(s.a), sa = Math.sin(s.a), u = dx * ca + dy * sa, v = -dx * sa + dy * ca; return u > -pad && u < s.len + pad && Math.abs(v) < s.w / 2 + pad; }
    if (s.kind === 'cone') { let da = Math.atan2(dy, dx) - s.a; while (da > PI) da -= TAU; while (da < -PI) da += TAU; return d < s.len + pad && (Math.abs(da) < s.spread || d < pad + 0.3); }
    if (s.kind === 'sector') { let da = Math.atan2(dy, dx) - s.a; while (da > PI) da -= TAU; while (da < -PI) da += TAU; return d > s.r0 - pad && d < s.r1 + pad && Math.abs(da) < s.spread; }
    if (s.kind === 'ring') return d > s.r0 - pad && d < s.r1 + pad;
    return d < s.r + pad; }
  function strikeTick(FX, dt) { const M = FX.mem, me = FX.me, m = FX.m, Q = M.Q;
    for (let i = Q.length - 1; i >= 0; i--) { const s = Q[i]; s.t += dt;
      if (!s.fired && s.dyn && s.t < s.T - s.lock) Object.assign(s, s.dyn(s));
      if (!s.fired && s.t >= s.T) { s.fired = true; const mod = modOf(FX), safe = !!(mod && mod.F && mod.F.safe && mod.F.safe(me.x, me.y, 0.1));
        const hit = !m.dead && !me.dead && !me.dodge && !safe && inStrike(s, me.x, me.y, me.r * 0.35); if (hit && s.dmg > 0) FX.hurt(s.dmg, s.vis === 'column' ? undefined : { ground: true } /* v490 ZO: his floor strikes are ground-only (a jumping pet clears them; JB's rule); the columns, motes and shards are not */); M.kick = Math.max(M.kick || 0, s.direct ? 0.35 : 0.7);   /* v489 ZO: every strike blooms him */ if (s.fn) { try { s.fn(hit, s); } catch (e) {} } }
      if (s.t > s.T + 0.55) Q.splice(i, 1); } }
  const cancelStrikes = FX => { const M = FX.mem; M.Q.length = 0; if (M.motes) M.motes.length = 0; /* v486 ZO: the motes go with them */ if (M.shots) { for (const q of M.shots) M.spool.push(q); M.shots.length = 0; } /* v490 ZO: and the shards */ };
  function endAct(FX, m) { const M = FX.mem, mod = modOf(FX); m.act = 'idle'; m.actT = 0; M.A = null; M.armLiftW = [0, 0]; M.chargeW = 0; M.swayW = 0; M.plantW = 0; M.thread = null; if (mod && mod.P) { mod.P.locked = false; mod.P.armed = false; mod.P.hide(); }
    /* v486 ZO: a direct attack's limbs go home (eased in directTick) */ M.heartW = [0, 0, 0]; for (const o of M.tipOv || []) if (o) o.back = true; if (M.stab) M.stab.back = true; if (M.lash) M.lash.back = true; M.armGlow = [0, 0]; }
  function resetAll(FX, m) { const M = FX.mem; cancelStrikes(FX); M.barA = null; M.barWarn = 0; FX.S.tele.length = 0; endAct(FX, m); m.stunT = 0; const mod = modOf(FX); if (mod && mod.F) mod.F.cancel(); M.over = -1; M.burst = 0; /* v486 ZO */ }
  const CYC1 = ['door', 'wound', 'ceiling'], CYC2 = ['over', 'door', 'over', 'ceiling'], CYC3 = ['heart', 'geometry', 'geometry'];   /* v487 ZO: 'heart' replaces the ritual */
  const DIRECT = ['slam', 'stab', 'lash', 'motes'];   /* v486 ZO: the direct attacks (a burst of them after each mechanic) */
  function choose(FX, m) { const M = FX.mem, lv = FX.S.lv, mod = modOf(FX); m.actT = 0;
    // v486 ZO: between his mechanics a burst of direct attacks; a mechanic (or a forced act) waits until he is back on the axis and no mote is left
    // v490 ZO: a move to another gate comes first (a phase change, or now and then between mechanics); then a barrage when it is due
    if (M.shiftTo) { m.act = 'act'; M.A = ACTS.shift(FX, m, {}); M.log.push({ a: 'shift', t: +FX.g.t.toFixed(1), lv }); return; }
    if (M.barT >= BAR_EVERY && (lv > 1 || M.taught.all) && !M.motes.length && !M.shots.length) { m.act = 'act'; M.A = ACTS.barrage(FX, m, {}); M.log.push({ a: 'barrage', t: +FX.g.t.toFixed(1), lv }); return; }
    if (!M.nextAct && M.burst > 0) { M.burst--; const d = pickDirect(FX); M.lastD = d; M.log.push({ a: d, t: +FX.g.t.toFixed(1), lv }); if (M.log.length > 40) M.log.shift(); m.act = 'act'; M.A = ACTS[d](FX, m, { first: !M.taught[d] }); M.taught[d] = true; if (!M.A) endAct(FX, m); return; }
    if (!DIRECT.includes(M.nextAct) && (Math.abs(M.st.d) > 0.15 || M.motes.length || M.shots.length)) { M.driftW = 0; return; } if (!DIRECT.includes(M.nextAct)) { M.st.d = 0; place(FX); }   /* v490 ZO: back at his gate, no mote or shard left */   /* (the last hair of the drift: a gate act's anchors are on the axis) */
    let a = M.nextAct; M.nextAct = null;
    if (!a) { if (lv === 1 && !M.taught.all) { a = !M.taught.door ? 'door' : !M.taught.ceiling ? 'ceiling' : 'wound'; } else { const cyc = lv >= 3 ? CYC3 : lv >= 2 ? CYC2 : CYC1; a = cyc[M.picks++ % cyc.length]; } }
    if (DIRECT.includes(a)) { m.act = 'act'; M.A = ACTS[a](FX, m, { first: !M.taught[a] }); M.taught[a] = true; if (!M.A) endAct(FX, m); return; }   /* (a forced direct attack: tests) */
    M.burst = lv >= 3 ? 3 : lv >= 2 || M.taught.all ? 2 : 1;
    if (M.taught.all && Math.random() < 0.35) M.shiftTo = otherGate(M);   /* v490 ZO: now and then he changes side after a mechanic */   /* v486 ZO: the burst that follows this mechanic (one while phase 1 still teaches); v487 ZO: three in phase 3 (its ritual and adds are gone) */
    if (!mod || !mod.P) a = 'ceiling';   // (no stage round him: only what needs no gate)
    if (a === 'over' && !(mod && mod.F)) a = 'ceiling';
    if (a === 'over' && lv === 2 && !M.leeched && M.stat.overs >= 1) { M.leeched = true; spawnLeeches(FX); }
    const first = !M.taught[a]; M.taught[a] = true; if (M.taught.door && M.taught.ceiling && M.taught.wound) M.taught.all = true;
    M.log.push({ a, t: +FX.g.t.toFixed(1), lv }); if (M.log.length > 40) M.log.shift();
    m.act = 'act'; M.A = ACTS[a](FX, m, { first, paired: lv === 1 && M.taught.all && !first }); if (!M.A) endAct(FX, m); }

  const ACTS = {
    /* ---- Anatomy of a Door: a limb through a marked gate and out of its partner, sweeping ---- */
    door(FX, m, o) { const M = FX.mem, mod = modOf(FX), P = mod.P, C = FX.C, f = FX.S.fast, me = FX.me; M.stat.doors++;
      // the entry: a gate away from the pet, so the way to either pedestal is not through its sill
      const far = P.gates.filter(q => q.id !== OPP[M.st.id] /* v490 ZO: never the gate across from him */).sort((a, b) => Math.hypot(b.x - me.x, b.y - me.y) - Math.hypot(a.x - me.x, a.y - me.y)), entry = pick(far.slice(0, 2)).id   /* (never the south gate: his limb would lie across the whole platform to reach it) */, side = Math.random() < 0.5 ? -1 : 1, T = (o.first ? 4.2 : 3.4) / f;
      const area = () => { const X = P.gate(P.partner(entry)); return { kind: 'cone', x: X.x, y: X.y, a: X.a + side * 0.34, len: 16, spread: 0.6 }; };
      const A = { kind: 'door', t: 0, entry, T, end: T + 1.2 }, limb = { N: 2, E: 0, S: 3, W: 5 }[entry], E = P.gate(entry);
      P.armed = true; P.locked = false; const pvArea = () => { const q = area(); return { shape: 'cone', x: q.x, y: q.y, a: q.a, len: q.len, spread: q.spread }; }; P.show('door', { kind: 'sweep', src: () => ({ x: C.x - fwd(M)[0] * 21, y: C.y - fwd(M)[1] * 21 }), entry, k: 0, n: 1, area: pvArea(), col: GOLD_HI });
      const S = strike(FX, Object.assign(area(), { T, n: 1, dmg: m.dmg * 1.2 /* v486 ZO: 1.5 (x1.4 blows: under ~90%) */, vis: 'sweep', quiet: true, lock: 0.9, dyn: area, fn: hit => { if (hit) M.stat.doorHit++; FX.H.shake(7, 0.25); sf(FX, 'crash'); const X = P.gate(P.partner(entry)); FX.H.ring(X.x, X.y, 0.6, 9, 0.5, CORAL_HI, 0.35); } }));
      M.thread = { limb, pin: [E.x - m.x, E.y - m.y, 2.2], k: 0, out: { p: [0, 0, 1.2], a: 0, len: 15.5, k: 0 } };
      say(FX, 'door', 'ANATOMY OF A DOOR', 'A limb goes in at the lit gate and comes out of its partner: read both symbols, stand clear of the sweep (a pedestal still turns the links)', GOLD_HI); sf(FX, 'hum');
      if (o.paired) shadowLane(FX, m, { T: T + 0.9, avoid: 'ped' });
      A.tick = (FX2, m2, A2) => { const u = cl(A2.t / T), pv = P.pv.door; if (pv) { pv.k = u; if (A2.t < T - 0.9) pv.area = pvArea(); } if (A2.t > T - 0.9) P.locked = true;
        const X = P.gate(P.partner(entry)), th = M.thread; th.k = sm(A2.t / (T * 0.55)); th.out.p = [X.x - m.x, X.y - m.y, 1.2];
        if (A2.t < T) { th.out.k = 0.14 * sm((A2.t - T * 0.5) / (T * 0.3)); th.out.a = S.a - S.spread * side; } else { const w = sm((A2.t - T) / 0.42); th.out.k = Math.min(1, 0.14 + w * 3); th.out.a = S.a + S.spread * side * (2 * w - 1); if (A2.t > T + 0.7) { th.out.k = 1 - sm((A2.t - T - 0.7) / 0.5); th.k = th.out.k; } P.hide('door'); }
        return A2.t >= A2.end; };
      return A; },
    /* ---- The Ceiling Remembers: two broad lanes under falling rib shadows; the impact, then one numbered echo ---- */
    ceiling(FX, m, o) { const M = FX.mem, f = FX.S.fast, C = FX.C; M.stat.ceilings++;
      const a = pick([0, PI / 2, PI / 4, -PI / 4]), off = 5.0 + Math.random() * 1.2, T = (o.first ? 3.4 : 2.8) / f, gap = 2.0, A = { kind: 'ceiling', t: 0, T, end: T + gap + 0.8 };
      for (const sg of [-1, 1]) laneAt(FX, m, a, sg * off, T, gap, 1);
      M.armLiftW = [1, 1]; M.swayW = 1;
      say(FX, 'ceiling', 'THE CEILING REMEMBERS', 'Two lanes darken under falling ribs. They strike at "1" and once more at "2": step out once and stay out until both have landed', GOLD_HI); sf(FX, 'hum');
      A.tick = (FX2, m2, A2) => { if (A2.t > T - 0.12 && A2.t < T + 0.5) M.armLiftW = [0, 0]; else if (A2.t > T + 0.7 && A2.t < T + gap - 0.12) M.armLiftW = [0.6, 0.6]; else if (A2.t >= T + gap - 0.12) M.armLiftW = [0, 0]; if (A2.t > T + gap) M.swayW = 0; return A2.t >= A2.end; };
      return A; },
    /* ---- Return to the Wound: the star beam through the gates into the cracked rib ---- */
    wound(FX, m, o) { const M = FX.mem, mod = modOf(FX), P = mod.P, C = FX.C, f = FX.S.fast, me = FX.me; M.stat.wounds++;
      const W = Object.assign({ key: 'wound', r: 1.5 }, wspot(FX)) /* v490 ZO: before the gate behind him */, targets = [W, { key: 'anchor', x: C.x, y: C.y, r: 1.1 }], src = { x: m.x, y: m.y - 0.4 };
      // an entry the present links do NOT already send to the north gate (there is always something to read and to turn)
      const ex = M.st.id, cand = ['N', 'E', 'S', 'W'].filter(id => id !== ex && P.partner(id) !== ex), entry = pick(cand.length ? cand : [OPP[ex]]);   /* v490 ZO: the exit is the gate behind him */
      const reach = Math.max(...P.peds.map(p => Math.hypot(p.x - me.x, p.y - me.y))), T = Math.max(o.first ? 9.5 : 8, reach / 4.4 + 4.6) / f;
      const A = { kind: 'wound', t: 0, entry, T, end: T + 1.4, fired: false };
      P.armed = true; P.locked = false; P.show('wound', { kind: 'beam', src, entry, targets, want: 'wound', k: 0, col: GOLD_HI, w: 3 });
      M.plantW = 1; M.chargeW = 1;
      say(FX, 'wound', 'RETURN TO THE WOUND', 'He plants his cracked rib before the gate behind him and charges a star beam. Turn a pedestal until the beam leaves by that gate, into the gold wound', GOLD_HI); sf(FX, 'hum');
      if (o.paired) shadowLane(FX, m, { T: Math.min(T - 2.2, 4.2), avoid: 'ped' });
      A.tick = (FX2, m2, A2) => { const pv = P.pv.wound; if (pv) pv.k = cl(A2.t / T); if (A2.t > T - 0.6) P.locked = true;
        if (!A2.fired && A2.t >= T) { A2.fired = true; const rt = P.route(src, entry, targets, { want: 'wound' }); P.hide('wound'); M.chargeW = 0; sf(FX, 'crash');
          P.fire(rt, { dur: 0.55, col: GOLD_HI, col2: rt.hit ? MINT_HI : CORAL_HI, h: 3.2, h2: 1.6, w: 0.6, onImpact: () => { if (m.dead) return;
            if (rt.hit) { M.stat.woundOk++; M.vuln = 12; M.vulnK = 2; M.vulnKind = 'wound'; m.stunT = Math.max(m.stunT, 2.2); M.recoil = 1; M.armHit[WOUND_ARM] = 1; FX.H.flash(0.25, GOLD_HI); FX.H.shake(10, 0.35); FX.H.banner('THE WOUND OPENS', 'Twelve seconds: every blow counts double', GOLD_HI, 2.4, true, true); for (let k = 0; k < 14; k++) mote(FX, W.x, W.y, GOLD_HI); }
            else { const X = P.gate(rt.exit); strike(FX, { kind: 'lane', x: X.x, y: X.y, a: rt.a, len: rt.len + 1.5, w: 3.2, T: 2.0, dmg: m.dmg * 1.2 /* v486 ZO: 1.5 */, vis: 'line', fn: () => { FX.H.shake(6, 0.2); sf(FX, 'thud'); } }); FX.H.text(X.x, X.y - 3, 'The beam missed the wound', CORAL_HI, 14); A2.end = T + 2.9; } } }); }
        if (A2.t > T + 1.0) M.plantW = M.vuln > 0 ? 1 : 0; return A2.t >= A2.end; };
      return A; },
    /* ---- phase 2: one world overloads (CATH_FEED); during the drain, Unfinished Creation ---- */
    over(FX, m, o) { const M = FX.mem, mod = modOf(FX), F = mod.F, f = FX.S.fast, me = FX.me, C = FX.C; M.stat.overs++;
      const ws = ['cinder', 'tide', 'prism', 'seed'], w = pick(ws.filter(q => q !== M.lastW)); M.lastW = w; const lead = (o.first ? 10 : 8.5) / f, ov = F.start(w, { echo: false, lead }); if (!ov) return null;
      M.over = ws.indexOf(w); const A = { kind: 'over', t: 0, w, ov, uc: !o.first, ucAt: 1.6, done: false };
      say(FX, 'over', 'A WORLD OVERLOADS', 'Its output is lit: stand in the pylon of the world that CONSUMES it, beside the anchor. A wrong pylon only tells you why', MINT_HI); sf(FX, 'hum');
      A.tick = (FX2, m2, A2) => { if (A2.uc && A2.t >= A2.ucAt) { A2.uc = false; unfinished(FX, m); }
        if (F.ov !== ov || ov.st === 'drained' || ov.st === 'failed') { M.over = -1; return A2.t > 1 && !M.Q.some(s => s.vis === 'column' && !s.fired); } return false; };
      return A; },
    /* ---- v487 ZO, phase 3: RETURN TO THE HEART: the Passage rule once more (as the wound): his heart charges a star beam toward a gate; a
       pedestal turned until the beam leaves by the north gate sends it back into the heart's lit crack (the heart hangs south of that gate) ---- */
    heart(FX, m, o) { const M = FX.mem, mod = modOf(FX), P = mod.P, C = FX.C, f = FX.S.fast, me = FX.me; M.stat.hearts++;
      const hx = () => m.x + M.heartOff[0], hy = () => m.y + M.heartOff[1], targets = () => [{ key: 'heart', x: hx(), y: hy(), r: 1.6 }, { key: 'anchor', x: C.x, y: C.y, r: 1.1 }], src = () => ({ x: hx(), y: hy() - 0.4 });
      const ex = M.st.id, cand = ['N', 'E', 'S', 'W'].filter(id => id !== ex && P.partner(id) !== ex), entry = pick(cand.length ? cand : [OPP[ex]]);   // (v490 ZO: the exit is the gate behind him; never already solved: there is always one pedestal step to make)
      const reach = Math.max(...P.peds.map(p => Math.hypot(p.x - me.x, p.y - me.y))), T = Math.max(o.first ? 9.5 : 8, reach / 4.4 + 4.6) / f;
      const A = { kind: 'heart', t: 0, entry, T, end: T + 1.4, fired: false };
      P.armed = true; P.locked = false; P.show('heart', { kind: 'beam', src, entry, targets, want: 'heart', k: 0, col: GOLD_HI, w: 3 }); M.chargeW = 1;
      say(FX, 'heart', 'RETURN TO THE HEART', 'His heart charges a star beam at a gate. As with the wound: turn a pedestal until the beam leaves by the gate behind him, back into his heart', GOLD_HI); sf(FX, 'hum');
      if (!o.first) shadowLane(FX, m, { T: Math.min(T - 2.2, 4.2), avoid: 'ped' });   // (from the second on: one lingering shadow, never on both pedestals)
      A.tick = (FX2, m2, A2) => { const pv = P.pv.heart; if (pv) pv.k = cl(A2.t / T); if (A2.t > T - 0.6) P.locked = true;
        if (!A2.fired && A2.t >= T) { A2.fired = true; const rt = P.route(src(), entry, targets(), { want: 'heart' }); P.hide('heart'); M.chargeW = 0; sf(FX, 'crash');
          P.fire(rt, { dur: 0.55, col: GOLD_HI, col2: rt.hit ? MINT_HI : CORAL_HI, h: 3.2, h2: 2.2, w: 0.6, onImpact: () => { if (m.dead) return;
            if (rt.hit) { M.stat.heartOk++; M.vuln = 15; M.vulnK = 2; M.vulnKind = 'star'; m.stunT = Math.max(m.stunT, 3); M.recoil = 1; FX.H.flash(0.3, MINT_HI); FX.H.shake(12, 0.4); FX.H.banner('THE STAR STRIKES HIS HEART', 'Fifteen seconds: every blow counts double', GOLD_HI, 2.6, true, true); sf(FX, 'crash'); for (let k = 0; k < 16; k++) mote(FX, hx(), hy() - 2, GOLD_HI); }
            else { strike(FX, { kind: 'ring', x: C.x, y: C.y, r0: 3.2, r1: RAD + 0.6, T: 2.6, dmg: m.dmg * 1.22 /* (the ritual's failure pulse, as it was) */, vis: 'ring', fn: () => { FX.H.shake(10, 0.35); sf(FX, 'crash'); FX.H.ring(C.x, C.y, 3, RAD, 0.6, CORAL_HI, 0.4); } }); FX.H.banner('THE STAR BREAKS LOOSE', 'A heavy pulse: stand on the anchor. He will charge again', CORAL_HI, 2.4, true); A2.end = T + 3.2; } } }); }
        return A2.t >= A2.end; };
      return A; },
    /* ---- The Last Geometry: a forecast of one committed gate sweep "1" and one delayed shadow "2"; the links fixed throughout ---- */
    geometry(FX, m, o) { const M = FX.mem, mod = modOf(FX), P = mod.P, f = FX.S.fast, me = FX.me, C = FX.C; M.stat.geos++;
      const far = P.gates.filter(q => q.id !== OPP[M.st.id] /* v490 ZO: never the gate across from him */).sort((a, b) => Math.hypot(b.x - me.x, b.y - me.y) - Math.hypot(a.x - me.x, a.y - me.y)), entry = pick(far.slice(0, 2)).id   /* (never the south gate: his limb would lie across the whole platform to reach it) */, X = P.gate(P.partner(entry)), side = Math.random() < 0.5 ? -1 : 1;
      const T1 = (o.first ? 4.6 : 3.8) / f, gap = 2.2, cone = { kind: 'cone', x: X.x, y: X.y, a: X.a + side * 0.3, len: 19, spread: 0.72 }, A = { kind: 'geometry', t: 0, T1, end: T1 + gap + 1.0, dropped: false }, E = P.gate(entry);
      P.locked = true; P.armed = false; P.show('geo', { kind: 'sweep', src: () => ({ x: C.x - fwd(M)[0] * 21, y: C.y - fwd(M)[1] * 21 }), entry, k: 0, n: 1, area: { shape: 'cone', x: cone.x, y: cone.y, a: cone.a, len: cone.len, spread: cone.spread }, col: GOLD_HI });
      const S1 = strike(FX, Object.assign({}, cone, { T: T1, n: 1, dmg: m.dmg * 1.22 /* v486 ZO: 1.6 */, vis: 'sweep', quiet: true, fn: hit => { if (hit) M.stat.geoHit++; FX.H.shake(8, 0.25); sf(FX, 'crash'); } }));
      // "2": the shadow follows the pet through the forecast and commits where it stands as the sweep lands; it falls gap seconds later
      const S2 = strike(FX, { kind: 'disc', x: me.x, y: me.y, r: 4.2, T: T1 + gap, n: 2, dmg: m.dmg * 1.15 /* v486 ZO: 1.5 */, vis: 'shadow', lock: gap, dyn: () => ({ x: me.x, y: me.y }), fn: hit => { if (hit) M.stat.geoHit++; FX.H.shake(8, 0.3); sf(FX, 'thud'); FX.H.ring(S2.x, S2.y, 0.5, 5, 0.45, BONE_HI, 0.4); } });
      M.thread = { limb: { N: 2, E: 0, S: 3, W: 5 }[entry], pin: [E.x - m.x, E.y - m.y, 2.2], k: 0, out: { p: [X.x - m.x, X.y - m.y, 1.2], a: cone.a - cone.spread * side, len: 18.5, k: 0 } }; M.armLiftW = [1, 0];
      say(FX, 'geo', 'THE LAST GEOMETRY', '"1" the gate sweep, "2" a shadow that falls where you stand when the sweep lands. Put the shadow where you will not need to walk; the links are fixed', GOLD_HI); sf(FX, 'hum');
      A.tick = (FX2, m2, A2) => { const pv = P.pv.geo; if (pv) pv.k = cl(A2.t / T1); const th = M.thread; th.k = sm(A2.t / (T1 * 0.55));
        if (A2.t < T1) th.out.k = 0.14 * sm((A2.t - T1 * 0.5) / (T1 * 0.3)); else { const w = sm((A2.t - T1) / 0.42); th.out.k = Math.min(1, 0.14 + w * 3); th.out.a = cone.a + cone.spread * side * (2 * w - 1); if (A2.t > T1 + 0.7) { th.out.k = 1 - sm((A2.t - T1 - 0.7) / 0.5); th.k = th.out.k; } P.hide('geo'); }
        if (A2.t > T1 + gap - 0.12) M.armLiftW = [0, 0]; return A2.t >= A2.end; };
      void S1; return A; },
  };
  /* a broad lane across the platform under a falling rib's shadow: the impact "1" and its echo "2" (numbered from the start) */
  function laneAt(FX, m, a, off, T, gap, k) { const M = FX.mem, C = FX.C, ca = Math.cos(a), sa = Math.sin(a), L = 46, x = C.x - sa * off - ca * L / 2, y = C.y + ca * off - sa * L / 2, w = 5.6;
    strike(FX, { kind: 'lane', x, y, a, len: L, w, T, n: 1, dmg: m.dmg * 1.2 /* v486 ZO: 1.45 */, vis: 'shadow', fn: hit => { if (hit) M.stat.ceilHit++; FX.H.shake(9, 0.3); sf(FX, 'thud'); if (!lowFx()) for (let i = 0; i < 6; i++) mote(FX, C.x - sa * off + ca * FX.rnd(-14, 14), C.y + ca * off + sa * FX.rnd(-14, 14), BONE_HI); } });
    strike(FX, { kind: 'lane', x, y, a, len: L, w, T: T + gap, n: 2, echo: true, dmg: m.dmg * 1.05 /* v486 ZO: 1.25 */, vis: 'shadow', fn: hit => { if (hit) M.stat.ceilHit++; FX.H.shake(6, 0.25); sf(FX, 'thud'); } }); void k; }
  // one lingering shadow beside a gate action: it never lies on both pedestals (one control stays safe and reachable)
  function shadowLane(FX, m, o) { const mod = modOf(FX), P = mod && mod.P, C = FX.C, opts = [[PI / 2, 5.4], [PI / 2, -5.4], [0, -6], [0, 9.5]];
    const ok = opts.filter(([a, off]) => { if (!P) return true; const ca = Math.cos(a), sa = Math.sin(a), on = P.peds.filter(p => Math.abs(-(p.x - C.x) * sa + (p.y - C.y) * ca - off) < 2.8 + 1.4).length; return on < P.peds.length; }), q = pick(ok.length ? ok : opts);
    laneAt(FX, m, q[0], q[1], Math.max(2.4, o.T), 2.0, 1); }
  /* Unfinished Creation: three of the six outer sectors rise as translucent columns and erupt in their numbered order; the centre
     (the anchor and its pylons) and the three sectors between them stay clear */
  function unfinished(FX, m) { const M = FX.mem, C = FX.C, f = FX.S.fast, par = Math.random() < 0.5 ? 0 : 1, ord = [0, 1, 2].sort(() => Math.random() - 0.5), T0 = 3.0 / f, gap = 1.15;
    M.stat.sectors++; ord.forEach((k, i) => strike(FX, { kind: 'sector', x: C.x, y: C.y, a: -PI / 2 + (par + 2 * k) * PI / 3 + PI / 6, spread: PI / 6 - 0.02, r0: 6.6, r1: DISC + 0.4, T: T0 + i * gap, n: i + 1, dmg: m.dmg * 1.15 /* v486 ZO: 1.4 */, vis: 'column', fn: hit => { if (hit) M.stat.sectorHit++; FX.H.shake(6, 0.22); sf(FX, 'thud'); } }));
    say(FX, 'uc', 'UNFINISHED CREATION', 'Three sectors rise as columns and erupt in the order shown. The centre and the sectors between them stay whole', GOLD_HI); }

  /* ================= v486 ZO: the direct attacks on the pet (between his mechanics only; each told by a glow on its spot or line and a
     wind-up in his model; the marks follow the pet until they commit, then stay) ================= */
  const sayOnce = (FX, key, s, sub, col) => { const M = FX.mem; if (M.seen[key]) return; M.seen[key] = true; FX.H.banner(s, sub, col || MINT_HI, 2.6, true); };
  function pickDirect(FX) { const M = FX.mem, c = DIRECT.filter(d => d !== M.lastD); return pick(c); }
  // a point on the platform (the disc, or an alcove's lobe), pulled in toward the centre when it lies beyond
  function onFloor(FX, x, y, pad) { const C = FX.C, dx = x - C.x, dy = y - C.y, d = Math.hypot(dx, dy) || 1, a = Math.atan2(dy, dx); let lim = DISC - (pad || 0.6);
    for (let k = 0; k < 4; k++) { let da = a - (PI / 4 + k * PI / 2); while (da > PI) da -= TAU; while (da < -PI) da += TAU; if (Math.abs(da) < 0.36) lim = RAD - (pad || 0.6) - 0.4; }
    return d <= lim ? { x, y } : { x: C.x + dx / d * lim, y: C.y + dy / d * lim }; }
  // where a rib arm can reach: within `R` of its tip's resting place
  function reachTo(FX, i, x, y, R) { const r0 = restTip(FX, i), rx = r0.x, ry = r0.y /* v490 ZO */, dx = x - rx, dy = y - ry, d = Math.hypot(dx, dy); const p = d <= R ? { x, y } : { x: rx + dx / d * R, y: ry + dy / d * R }; return onFloor(FX, p.x, p.y, 1.0); }
  Object.assign(ACTS, {
    /* ---- RIB-TIP SLAMS: an arm rises over the pet, follows it, commits, slams; the arms alternate ---- */
    slam(FX, m, o) { const M = FX.mem, f = FX.S.fast, me = FX.me, lv = FX.S.lv, n = lv >= 2 ? 3 : 2, gap = 1.05 / f, T = 2.0, lock = 0.6, A = { kind: 'slam', direct: true, t: 0, S: [] }, first = me.x < m.x ? 0 : 1; M.stat.slams++;
      for (let j = 0; j < n; j++) { const i = (first + j) % 2, p0 = reachTo(FX, i, me.x, me.y, 22 * SZ);
        const s = strike(FX, { kind: 'disc', x: p0.x, y: p0.y, r: 2.3, t: -j * gap, T, lock, dmg: m.dmg * 0.6, vis: 'slam', direct: true, arm: i, dyn: () => reachTo(FX, i, me.x, me.y, 22 * SZ), fn: hit => { s.fa = A.t; if (hit) M.stat.slamHit++; M.armHit[i] = 1; FX.H.shake(7, 0.22); sf(FX, 'stomp'); sf(FX, 'thud'); FX.H.ring(s.x, s.y, 0.4, 3.8, 0.45, BONE_HI, 0.45); if (!lowFx()) for (let k = 0; k < 7; k++) mote(FX, s.x + FX.rnd(-1, 1), s.y + FX.rnd(-1, 1), GOLD_HI); } });
        A.S.push(s); }
      A.end = (n - 1) * gap + T + 1.3;
      sayOnce(FX, 'slam', 'RIB-TIP SLAM', 'A rib arm rises and follows you. When its ring stops closing, step out of its shadow', GOLD_HI); sf(FX, 'whoosh');
      A.tick = (FX2, m2, A2, dt) => { for (let i = 0; i < 2; i++) { const mine = A2.S.filter(s => s.arm === i && s.t >= 0), s = mine.find(q => !q.fired) || mine[mine.length - 1]; if (!s) continue;
          let ov = M.tipOv[i]; if (!ov || (ov.back && ov.k < 0.02)) ov = M.tipOv[i] = { x: s.x, y: s.y, k: 0 }; ov.back = false;
          if (!s.fired) { ov.x = toward(ov.x, s.x, dt, 8); ov.y = toward(ov.y, s.y, dt, 8); ov.k = Math.min(1, ov.k + dt * 1.7); M.armLiftW[i] = 1; M.armGlow[i] = sm(s.t / s.T); }
          else { ov.x = s.x; ov.y = s.y; ov.k = 1; M.armLiftW[i] = 0; M.armGlow[i] = decay(M.armGlow[i], dt, 4); if (A2.t - (s.fa || A2.t) > 0.95) ov.back = true; } }
        return A2.t >= A2.end; };
      return A; },
    /* ---- SPIRE STABS: a spire leaves the sky as a needle and stabs a quick run of small marks that chase the pet ---- */
    stab(FX, m, o) { const M = FX.mem, f = FX.S.fast, me = FX.me, lv = FX.S.lv, n = 3 + lv, gap = 0.5 / f, T = 2.0, lock = 0.5, A = { kind: 'stab', direct: true, t: 0, S: [], end: (n - 1) * gap + T + 0.8 }; M.stat.stabs++;
      for (let j = 0; j < n; j++) { const s = strike(FX, { kind: 'disc', x: me.x, y: me.y, r: 1.35, t: -j * gap, T, lock, dmg: m.dmg * 0.42, vis: 'stab', direct: true, dyn: () => onFloor(FX, me.x, me.y, 0.8), fn: hit => { s.fa = A.t; A.lastFa = A.t; if (hit) M.stat.stabHit++; FX.H.shake(3, 0.12); sf(FX, 'note', 1180 - 60 * j, 0.12, 'triangle', 0.16, 520); FX.H.ring(s.x, s.y, 0.2, 2.0, 0.3, GOLD_HI, 0.5); } }); A.S.push(s); }
      M.stab = { limb: pick([1, 2, 3, 4]), x: me.x, y: me.y, z: 10, k: 0, glow: 0 };
      sayOnce(FX, 'stab', 'SPIRE STABS', 'A spire comes down as a needle: its marks chase you. Keep moving', GOLD_HI); sf(FX, 'whoosh');
      A.tick = (FX2, m2, A2, dt) => { const st = M.stab; if (!st) return A2.t >= A2.end; const cur = A2.S.find(s => s.t >= 0 && !s.fired);
        if (cur) { st.back = false; st.k = Math.min(1, st.k + dt * 2.5); st.x = toward(st.x, cur.x, dt, 12); st.y = toward(st.y, cur.y, dt, 12); const jab = A2.lastFa != null && A2.t - A2.lastFa < 0.16; st.z = jab ? -0.2 : toward(st.z, lerp(6.5, 2.2, sm(cur.t / cur.T)), dt, 9); st.glow = sm(cur.t / cur.T); }
        else { st.z = A2.lastFa != null && A2.t - A2.lastFa < 0.16 ? -0.2 : toward(st.z, 8, dt, 3); st.glow = decay(st.glow, dt, 4); if (A2.S.every(s => s.fired) && A2.t - (A2.lastFa || 0) > 0.3) st.back = true; }
        return A2.t >= A2.end; };
      return A; },
    /* ---- HEART LASH: he lowers the heart toward the pet, rears the cord and whips it along a line that follows the pet until it commits ---- */
    lash(FX, m, o) { const M = FX.mem, f = FX.S.fast, me = FX.me, lv = FX.S.lv, n = lv >= 2 ? 3 : 2, gap = 1.25 / f, T = 2.0, lock = 0.5, w = 2.4, A = { kind: 'lash', direct: true, t: 0, S: [], end: 0.6 + (n - 1) * gap + T + 0.9 }; M.stat.lashes++;
      { const f = fwd(M), t = tngOf(M.st.th), lat = cl(((me.x - m.x) * t[0] + (me.y - m.y) * t[1]) * 0.35, -3.5, 3.5); M.heartW = [(f[0] * 5.5 + t[0] * lat) * SZ, (f[1] * 5.5 + t[1] * lat) * SZ, -0.6 * SZ]; }   /* v490 ZO: toward the court from his station */   // (he LOWERS: the heart comes down into the arena toward the pet)
      const aim = () => { const hx = m.x + M.heartOff[0], hy = m.y + M.heartOff[1], dx = me.x - hx, dy = me.y - hy, d = Math.hypot(dx, dy) || 1; return { x: hx, y: hy, a: Math.atan2(dy, dx), len: cl(d + 4.5, 9 * SZ, 27 * SZ) }; };   /* v489 ZO: his reach with his size */
      for (let j = 0; j < n; j++) { const s = strike(FX, Object.assign(aim(), { kind: 'lane', w, t: -0.6 - j * gap, T, lock, dmg: m.dmg * 0.62, vis: 'lash', direct: true, dyn: aim, fn: hit => { s.fa = A.t; if (hit) M.stat.lashHit++; const L = M.lash; if (L) { L.whipT = 0; L.a = s.a; L.len = s.len; L.ox = s.x; L.oy = s.y; } FX.H.shake(5, 0.18); sf(FX, 'crack'); sf(FX, 'whoosh'); const ex = s.x + Math.cos(s.a) * s.len, ey = s.y + Math.sin(s.a) * s.len; FX.H.ring(ex, ey, 0.3, 2.4, 0.35, MINT_HI, 0.45); } })); A.S.push(s); }
      M.lash = { ox: m.x, oy: m.y, a: PI / 2, len: 10, wind: 0, whip: 0 };
      sayOnce(FX, 'lash', 'THE HEART LASHES', 'He lowers his heart and whips its cord along the mint line. Step off the line before it stops following', MINT_HI); sf(FX, 'hum');
      A.tick = (FX2, m2, A2, dt) => { const L = M.lash; if (!L) return A2.t >= A2.end; const cur = A2.S.find(s => s.t >= 0 && !s.fired); L.back = false;
        if (cur) { if (!(L.whip > 0.05)) { L.ox = cur.x; L.oy = cur.y; L.a = cur.a; L.len = cur.len; } L.wind = toward(L.wind, sm(cur.t / cur.T), dt, 10); } else L.wind = decay(L.wind, dt, 4);
        return A2.t >= A2.end; };
      return A; },
    /* ---- ORGAN MOTES: the organs flare and shed motes that fall onto glowing spots near the pet, then hunt it (slower than a pet, wide turns) ---- */
    motes(FX, m, o) { const M = FX.mem, lv = FX.S.lv, n = lv === 1 ? 3 : lv === 2 ? 5 : 6, A = { kind: 'motes', direct: true, t: 0, n, made: 0, nextT: 0.8 }; M.stat.motes++;
      sayOnce(FX, 'motes', 'ORGAN MOTES', 'Motes fall onto the glowing spots, then hunt you. Outrun them, or sidestep as they close', MINT_HI); sf(FX, 'chime', 660, 0.5);
      A.tick = (FX2, m2, A2, dt) => { const me2 = FX.me;
        if (A2.made < A2.n && A2.t >= A2.nextT) { A2.nextT += 0.36; const a = Math.random() * TAU, d = 2.6 + Math.random() * 2.2, p = onFloor(FX, me2.x + Math.cos(a) * d, me2.y + Math.sin(a) * d, 1.0);
          M.motes.push({ x: p.x, y: p.y, z: 13, vx: 0, vy: 0, ph: 'fall', t: 0, fall: 1.15, life: 4.6, sp: 2.45 + 0.25 * (lv - 1), dmg: m.dmg * 0.34, seed: Math.random() * 40, org: A2.made % 3 }); A2.made++; sf(FX, 'bubble'); }
        // (phases 2 and 3, with more of the burst to come: the motes keep hunting under the next direct attack; otherwise the act lasts until they are gone)
        return A2.made >= A2.n && (lv >= 2 && M.burst > 0 ? A2.t > A2.nextT + 0.6 : !M.motes.length); };
      return A; },
  });
  /* ================= v490 ZO: he ROAMS and fires BARRAGES ================= */
  const BAR_EVERY = 40, BAR_WARN = 1.2, BAR_FIRE = 5.0, BAR_VOL = 0.42;
  function otherGate(M) { return pick(['N', 'E', 'W'].filter(q => q !== (M.st ? M.st.id : 'N'))); }
  Object.assign(ACTS, {
    /* ---- the MOVE: his arms rise, his body rises a little and slides round the north rim to the next gate (never across the court),
       his ribs spread, then he settles with a ring; the heart stays lowered and in reach all the way ---- */
    shift(FX, m, o) { const M = FX.mem, to = M.shiftTo; M.shiftTo = null; const th0 = M.st.th, th1 = STA[to], d0 = M.st.d, dur = (1.4 + Math.abs(th1 - th0) / PI * 2.2) / FX.S.fast, A = { kind: 'shift', direct: true, t: 0, dur, end: 0.35 + dur + 0.9, to }; M.stat.shifts++;
      M.armLiftW = [1, 1]; M.kick = Math.max(M.kick || 0, 1); FX.H.shake(5, 0.3); sf(FX, 'whoosh'); sf(FX, 'hum');
      sayOnce(FX, 'shift', 'HE MOVES ROUND THE RIM', 'Chase his heart. His beam now leaves by the gate he sits behind', MINT_HI);
      A.tick = (FX2, m2, A2) => { const u = sm(cl((A2.t - 0.35) / A2.dur)); M.st.th = lerp(th0, th1, u); M.st.d = lerp(d0, 0, u); M.travel = Math.sin(PI * u);
        if (!A2.landed && A2.t >= 0.35 + A2.dur) { A2.landed = true; M.st.id = A2.to; M.st.th = th1; M.st.d = 0; M.travel = 0; M.armLiftW = [0, 0]; M.kick = Math.max(M.kick || 0, 1.2); FX.H.shake(9, 0.35); sf(FX, 'thud'); FX.H.ring(m.x, m.y, 0.5, 6, 0.5, MINT_HI, 0.45); for (let i = 0; i < 2; i++) { const p = restTip(FX, i); FX.H.ring(p.x, p.y, 0.3, 2.6, 0.45, BONE_HI, 0.4); } }
        return A2.t >= A2.end; };
      return A; },
    /* ---- the BARRAGE: a short glow warning at the heart (the fan's rays lit on the floor, the gap dark), then five seconds of fans of
       star-shards from the heart, the fan sweeping slowly, a two-slot gap always open in it (and its sides clear) ---- */
    barrage(FX, m, o) { const M = FX.mem, lv = FX.S.lv, n = 9 + 2 * lv, A = { kind: 'barrage', direct: true, t: 0, n, vt: 0, ph: Math.random() * TAU, sw: Math.random() < 0.5 ? -1 : 1, gap: Math.floor(n / 2) - 1 + Math.floor(Math.random() * 3) - 1, end: BAR_WARN + BAR_FIRE + 0.5 }; M.stat.barrages++; M.barT = 0; M.chargeW = 1;
      sayOnce(FX, 'barrage', 'STAR-SHARD BARRAGE', 'Fans of star-shards for five seconds. Each fan has a gap, and its sides are clear: move with the gap', GOLD_HI); sf(FX, 'hum');
      A.tick = (FX2, m2, A2, dt) => { const tf = A2.t - BAR_WARN; M.barA = A2;
        if (tf < 0) { M.barWarn = cl(A2.t / BAR_WARN); return false; } M.barWarn = 0;
        if (tf < BAR_FIRE) { M.chargeW = 0.7; A2.vt -= dt; if (A2.vt <= 0) { A2.vt += BAR_VOL / FX.S.fast; volley(FX, m, A2, tf); } } else { M.chargeW = 0; M.barA = null; }
        return A2.t >= A2.end; };
      return A; },
  });
  // the fan's directions at fire-time tf (the gap's two slots left out); its centre faces the court and sweeps slowly
  function fanDirs(FX, A, tf) { const f = fwd(FX.mem), c0 = Math.atan2(f[1], f[0]) + A.sw * 0.45 * Math.sin(tf * 0.6 + A.ph), dl = 0.2, out = []; for (let j = 0; j < A.n; j++) { if (j === A.gap || j === A.gap + 1) continue; out.push(c0 + (j - (A.n - 1) / 2) * dl); } return out; }
  function volley(FX, m, A, tf) { const M = FX.mem, ho = M.heartOff || [0, 0, 0], hx = m.x + ho[0], hy = m.y + ho[1], sp = 4.2 + 0.2 * (FX.S.lv - 1), dmg = m.dmg * 0.14;
    for (const a of fanDirs(FX, A, tf)) { const q = M.spool.pop() || {}; q.x = hx + Math.cos(a) * 0.9; q.y = hy + Math.sin(a) * 0.9; q.vx = Math.cos(a) * sp; q.vy = Math.sin(a) * sp; q.t = 0; q.dmg = dmg; q.hit = 0; q.seed = Math.random() * 40; M.shots.push(q); M.stat.shards++; }
    M.kick = Math.max(M.kick || 0, 0.25); sf(FX, 'note', 880 + 120 * Math.sin(tf * 3), 0.08, 'triangle', 0.07, 1320); }
  // every frame: the shards fly straight out; one that touches the pet strikes once (they are not ground-only); they leave the platform
  function shotsTick(FX, m, dt) { const M = FX.mem, me = FX.me, C = FX.C, L = M.shots; if (!L) return; const rr = 0.38 + (me.r || 0.4) * 0.6;
    for (let i = L.length - 1; i >= 0; i--) { const q = L[i]; q.t += dt; if (q.hit) { if (q.t - q.hit > 0.25) { L.splice(i, 1); M.spool.push(q); } continue; } q.x += q.vx * dt; q.y += q.vy * dt;
      if (!m.dead && !me.dead && !me.dodge && Math.hypot(me.x - q.x, me.y - q.y) < rr) { FX.hurt(q.dmg); M.stat.shardHit++; q.hit = q.t; q.vx *= 0.1; q.vy *= 0.1; continue; }
      if (q.t > 7 || Math.hypot(q.x - C.x, q.y - C.y) > RAD + 1.5) { L.splice(i, 1); M.spool.push(q); } } }
  // every frame: the drift along the north edge, the heart lowered or raised, the arms / needle / cord going home, the motes
  function directTick(FX, m, dt) { const M = FX.mem, me = FX.me, C = FX.C; if (!M.motes) return;
    // (only while a direct attack runs does his body follow the pet, at most five tiles off the axis; otherwise it eases back; never during a mechanic)
    // v490 ZO: during his direct attacks he drifts along his edge after the pet (+-6 tiles; back to his gate otherwise; never during a mechanic or his move)
    if ((!M.A || M.A.direct) && !(M.A && M.A.kind === 'shift')) { const follow = !!(M.A && M.A.direct) && !m.dead, t = tngOf(M.st.th), dw = follow ? cl(((me.x - C.x) * t[0] + (me.y - C.y) * t[1]) * 0.75, -6, 6) : 0, sp = (follow ? 1.6 : 3.0) * dt; M.st.d += cl((dw - M.st.d) * 3 * dt, -sp, sp); }
    place(FX);
    for (let k = 0; k < 3; k++) M.heartOff[k] = toward(M.heartOff[k], M.heartW[k], dt, 2.0);
    for (let i = 0; i < 2; i++) { const o = M.tipOv[i]; if (o && o.back) { o.k = Math.max(0, o.k - dt * 1.4); if (o.k <= 0) M.tipOv[i] = null; } if (!(M.A && M.A.kind === 'slam')) M.armGlow[i] = decay(M.armGlow[i], dt, 4); }
    const st = M.stab; if (st && st.back) { st.k = Math.max(0, st.k - dt * 2); st.z = toward(st.z, 9, dt, 3); st.glow = decay(st.glow, dt, 4); if (st.k <= 0) M.stab = null; }
    const la = M.lash; if (la) { if (la.whipT != null) { la.whipT += dt; la.whip = la.whipT < 0.16 ? la.whipT / 0.16 : Math.max(0, 1 - sm((la.whipT - 0.16) / 0.5)); if (la.whipT > 0.7) la.whipT = null; } if (la.back) { la.wind = decay(la.wind, dt, 3); if (la.wind <= 0 && !(la.whip > 0.01)) M.lash = null; } }
    M.moteK = toward(M.moteK, M.A && M.A.kind === 'motes' && M.A.made < M.A.n ? 1 : 0, dt, 3);
    M.windK = Math.max(M.armGlow[0], M.armGlow[1], st ? st.glow * st.k : 0, la ? la.wind : 0, M.moteK);
    // the motes: falling onto their glowing spots, then hunting (turning at most 2 rad/s), fading after their life; a touch is a blow
    for (let i = M.motes.length - 1; i >= 0; i--) { const q = M.motes[i]; q.t += dt;
      if (q.ph === 'fall') { const k = cl(q.t / q.fall); q.z = 13 * (1 - k * k); if (k >= 1) { q.ph = 'hunt'; q.t = 0; q.z = 0.5; const dx = me.x - q.x, dy = me.y - q.y, d = Math.hypot(dx, dy) || 1; q.vx = dx / d * q.sp * 0.4; q.vy = dy / d * q.sp * 0.4; FX.H.ring(q.x, q.y, 0.2, 1.4, 0.3, MINT_HI, 0.4); } continue; }
      if (q.ph === 'pop') { if (q.t > 0.35) M.motes.splice(i, 1); continue; }
      const dx = me.x - q.x, dy = me.y - q.y, d = Math.hypot(dx, dy) || 1; let a = Math.atan2(q.vy, q.vx), da = Math.atan2(dy, dx) - a; while (da > PI) da -= TAU; while (da < -PI) da += TAU; a += cl(da, -2.0 * dt, 2.0 * dt);
      const v = Math.min(q.sp, Math.hypot(q.vx, q.vy) + q.sp * 2 * dt); q.vx = Math.cos(a) * v; q.vy = Math.sin(a) * v; const p = onFloor(FX, q.x + q.vx * dt, q.y + q.vy * dt, 0.4); q.x = p.x; q.y = p.y; q.z = 0.5 + (still() ? 0 : 0.15 * Math.sin(q.t * 6 + q.seed));
      if (q.t > 0.35 && !m.dead && !me.dead && !me.dodge && d < 0.55 + (me.r || 0.4) * 0.6) { FX.hurt(q.dmg); M.stat.moteHit++; q.ph = 'pop'; q.t = 0; FX.H.ring(q.x, q.y, 0.2, 1.8, 0.3, MINT_HI, 0.5); sf(FX, 'pop'); continue; }
      if (q.t > q.life) { q.ph = 'pop'; q.t = 0; } } }

  /* ---- phase 2's pylons (CATH_FEED), projected beside the anchor ---- */
  function startFeed(FX) { const mod = modOf(FX), K = FK(), M = FX.mem, m = FX.m, C = FX.C; if (!mod || !K || mod.F) return;
    try { const RX = rxOf(FX), CC = CA(); if (CC && CC.socket && RX && !M.socks) M.socks = [-1, 1].map(sg => CC.socket(RX, { x: C.x + sg * 1.6, y: C.y + 0.4, r: 0.9, label: 'The pet support' }));
      mod.F = K.make({ C, r: 4.2, small: true, channel: 2.2, lead: 8.5, src: w => { const k = ['cinder', 'tide', 'prism', 'seed'].indexOf(w), a = M.bt * 0.45 + k * PI / 2 + 0.6; return { x: m.x + Math.cos(a) * 4.4, y: m.y + EGG.y + Math.sin(a) * 4.4, z: EGG.z + 4.5 }; },
        blocked: () => !!(M.socks && CC && CC.suppressed && M.socks.some(s => CC.suppressed(s))),
        onDrain: () => { if (m.dead) return; M.stat.drains++; M.scars = Math.min(3, M.scars + 1); M.scarNew = 1; m.stunT = Math.max(m.stunT, 4); M.vuln = 8; M.vulnK = 1.5; M.vulnKind = 'drain'; M.recoil = 1; FX.H.flash(0.2, MINT_HI); FX.H.banner('DRAINED', 'He staggers: a birth scar lights', MINT_HI, 1.8, true); sf(FX, 'chime', 520, 0.6); },
        onFail: () => { if (m.dead) return; M.stat.fails++; strike(FX, { kind: 'ring', x: C.x, y: C.y, r0: 6.4, r1: RAD + 0.6, T: 2.6, dmg: m.dmg * 1.22 /* v484 XD: 1.8 -> 1.6, heavy but survivable; v486 ZO: 1.6 -> 1.22 (x1.4 blows) */, vis: 'ring', fn: () => { FX.H.shake(10, 0.35); sf(FX, 'crash'); FX.H.ring(C.x, C.y, 6, RAD, 0.6, CORAL_HI, 0.4); } }); FX.H.banner('THE WORLD BREAKS LOOSE', 'A heavy ring: stand inside, by the anchor', CORAL_HI, 2.2, true); } });
      mod.Fobjs = mod.F.objs(mod.H) || []; } catch (e) { mod.F = null; if (typeof console !== 'undefined') console.warn('Orryg: feed', e); } }
  function endFeed(FX) { const mod = modOf(FX), M = FX.mem; if (mod && mod.F) { try { mod.F.cancel(); mod.F.hidden = true; if (mod.F.release) mod.F.release(); } catch (e) {} mod.F = null; if (mod.X && mod.X.rift && mod.X.rift.objs) { const L = mod.X.rift.objs; for (let i = L.length - 1; i >= 0; i--) if (L[i].kind === 'feedpylon' || (mod.Fobjs && mod.Fobjs.indexOf(L[i]) >= 0)) L.splice(i, 1); } mod.Fobjs = null; }
    if (M.socks) { const CC = CA(), RX = rxOf(FX); for (const s of M.socks) { s.immune = true; try { if (CC && CC.unsocket && RX) CC.unsocket(RX, s); } catch (e) {} } M.socks = null; } M.over = -1; }
  function spawnLeeches(FX) { const M = FX.mem, C = FX.C; M.stat.leeches++;
    for (const sg of [-1, 1]) { M.adds.push(FX.minion('worldleech', C.x + sg * 8, C.y - 3, { orrygAdd: true })); M.adds.push(FX.minion('paradoxmite', C.x + sg * 11, C.y + 7, { orrygAdd: true })); }
    FX.H.banner('THE SUPPORT IS TETHERED', 'Two world leeches pause the drain: strike them free. Two mites close in', CORAL_HI, 2.6, true); }
  function addsTick(FX, dt) { const M = FX.mem; if (M.adds.length) M.adds = M.adds.filter(q => q && !q.dead); }

  /* ================= zero: everything pending stops; the heart splits; the ribs settle into a silent open flower ================= */
  function deadTick(FX, m, dt, mod) { const M = FX.mem;
    if (M.deadT == null) { M.deadT = 0; cancelStrikes(FX); FX.S.tele.length = 0; FX.S.hz.length = 0; M.A = null; M.thread = null; M.armLiftW = [0, 0]; M.chargeW = 0; M.swayW = 0; M.plantW = 0; M.vuln = 0; M.over = -1; M.inW = 0; M.bloomW = 0; sky('inside', 0);   /* (the petals close into a dark bud: the open flower is the ribs') */
      if (mod) { if (mod.P) { mod.P.hide(); mod.P.locked = true; mod.P.armed = false; mod.P.beams.length = 0; } if (mod.F) { try { mod.F.cancel(); } catch (e) {} } }
      try { const CC = CA(), RX = rxOf(FX); if (CC && RX) { const Cx = CC.ctx(RX); for (const p of Cx.tells) p.cancel(); Cx.waves.length = 0; } } catch (e) {}
      for (const q of M.adds) if (q && !q.dead) { try { FX.H.hitMon(q, 1e9, { flat: true }); } catch (e) {} } M.adds = [];
      FX.S.props.push(M.rem = { kind: 'remains', x: m.x, y: m.y + 0.2 }); M.recoil = 1; }
    /* v486 ZO: the direct attacks' limbs go home with everything else; he settles back on the axis */ M.burst = 0; if (M.st) { M.st.d = toward(M.st.d, 0, dt, 1.5); place(FX); } M.stab = null; M.lash = null; M.armGlow = [0, 0]; M.moteK = 0; M.windK = 0; if (M.heartOff) for (let k = 0; k < 3; k++) M.heartOff[k] = toward(M.heartOff[k], 0, dt, 2); if (M.tipOv) for (let i = 0; i < 2; i++) { const o = M.tipOv[i]; if (o) { o.k = Math.max(0, o.k - dt * 1.4); if (o.k <= 0) M.tipOv[i] = null; } }
    M.deadT += dt; const T = M.deadT; M.split = toward(M.split, 0, dt, 2.2);   /* (the bud closes) */ M.dim = sm((T - 0.15) / 1.7); M.heartSplit = sm((T - 0.35) / 1.0); M.flower = sm((T - 0.6) / 2.6); M.sigil = sm((T - 1.1) / 1.0); sky('breath', 0.5 * (1 - M.dim));
    if (!M.sigilSaid && T > 1.1) { M.sigilSaid = true; FX.H.text(m.x, m.y - 5.5, 'the Passage Sigil', GOLD_HI, 15); sf(FX, 'chime', 392, 1.2); } }

  /* ================= his marks on the floor and in the air: the rift's own passes (XE's queues) when they run, else a pass of our own,
     else the plain 2D ================= */
  function groundMarks(c, FX, X, V) { const M = FX.mem; if (!M || !M.P) return; const K = PK(), took = K ? K.lay(c, 'orryg', 'g', X, { FX, V }, (Q, s) => layGround(Q, s.FX, s.V)) : false; if (!took) ground2D(c, FX, V); }
  function overMarks(c, FX, X, V) { const M = FX.mem; if (!M || !M.P) return; const K = PK(), took = K ? K.lay(c, 'orryg', 'o', X, { FX, V }, (Q, s) => layOver(Q, s.FX, s.V)) : false; if (!took) over2D(c, FX, V); labels(c, FX, V); }
  const KQ = { SHADOW: 1065, COLUMN: 1066, SECTOR: 1067, WOUND: 1068 };
  const uOf = s => (s.fired ? 1 + cl((s.t - s.T) / 0.55) : cl(s.t / s.T) * 0.999);
  function layGround(Q, FX, V) { const M = FX.mem, m = FX.m, T = V.T, sx = V.sx, sy = V.sy, mod = modOf(FX), P = mod && mod.P, calm = still() ? 1 : 0; let n = 0;
    // under him: the heart's and the tips' soft shadows, the heart's light on the floor
    if (M.lower > 0.3) { Q.quad(932, sx(m.x), sy(m.y) + T * 0.1, T * 2.2, 0, 0, T * 1.5, VOID, 1, 0.7 * M.lower, 3.1, 0); n++; for (let i = 0; i < 2; i++) { const p = tipPos(FX, i), lf = M.armLift[i]; Q.quad(932, sx(p.x), sy(p.y), T * (1.7 + lf), 0, 0, T * (1.2 + lf * 0.6), VOID, 1, 0.75 * M.lower * (1 - 0.5 * lf), 1.7 + i, 0); n++; }
      const hk = (0.16 + 0.2 * (M.charge || 0) + 0.3 * M.stunK) * (1 - M.dim); if (hk > 0.01) { Q.glow(sx(m.x), sy(m.y), T * 4.2, MINT, hk); n++; } }
    // the wound's place before the north gate: a gold mark while it is planted
    if (M.plant > 0.05 && !m.dead) { const p = tipPos(FX, WOUND_ARM); Q.quad(KQ.WOUND, sx(p.x), sy(p.y), T * 2.3, 0, 0, T * 1.75, GOLD_HI, 0.95 * M.plant, M.wound, M.vuln > 0 && M.vulnKind === 'wound' ? cl(M.vuln / 12) : 1, calm); n++; }
    // v487 ZO: the heart's crack lit: its gold fracture mark on the floor under it (the beam's target)
    if (M.crack > 0.05 && !m.dead) { const ho = M.heartOff || [0, 0, 0]; Q.quad(KQ.WOUND, sx(m.x + ho[0]), sy(m.y + ho[1]) + T * 0.3, T * 2.5, 0, 0, T * 1.9, GOLD_HI, 0.95 * M.crack, M.crack, M.vuln > 0 && M.vulnKind === 'star' ? cl(M.vuln / 15) : 1, calm); n++; }
    // v490 ZO: a barrage's warning: the fan's rays lit on the floor from his heart (the gap dark)
    if (M.barA && M.barWarn > 0 && !m.dead) { const ho = M.heartOff || [0, 0, 0], hx = m.x + ho[0], hy = m.y + ho[1], w = M.barWarn; for (const a of fanDirs(FX, M.barA, 0)) { const ca = Math.cos(a), sa = Math.sin(a); Q.rbeam(sx(hx + ca), sy(hy + sa), sx(hx + ca * 11), sy(hy + sa * 11), T * 0.8, GOLD_HI, 0.25 + 0.55 * w, 1, 0.1); n++; } Q.glow(sx(hx), sy(hy), T * (2 + 2 * w), GOLD_HI, 0.25 + 0.35 * w); n++; }
    for (const s of M.Q) { const u = uOf(s), al = s.fired ? 1 : 0.95, md = s.echo ? 1 : 0; if (s.t < 0) continue; if (s.direct) { n += layDirect(Q, s, V, calm); continue; }   /* v486 ZO */
      if (s.kind === 'lane') { const ca = Math.cos(s.a), sa = Math.sin(s.a), hl = s.len / 2 * T, hw = s.w / 2 * T;
        if (s.vis === 'shadow') { Q.quad(KQ.SHADOW, sx(s.x + ca * s.len / 2), sy(s.y + sa * s.len / 2), -sa * hw / 0.9, ca * hw / 0.9, ca * hl / 0.96, sa * hl / 0.96, CORAL, al, u, s.len / s.w, md + 10 * calm + 100 * Math.floor(s.seed)); n++; }
        else if (P) n += P.laneQ(Q, V, s, CORAL, al, u, md); }
      else if (s.kind === 'cone') { if (!s.quiet || s.fired) { if (P) n += P.sectorQ(Q, V, s.x, s.y, s.len, s.a, s.spread, CORAL, al, u, md); } }
      else if (s.kind === 'sector' || s.kind === 'ring') { const R1 = s.r1 * T / 0.96; Q.quad(KQ.SECTOR, sx(s.x), sy(s.y), R1, 0, 0, R1, CORAL, al, u + 10 * (s.vis === 'column' ? 1 : 0) + 100 * calm, s.kind === 'ring' ? 0 : s.a, (s.kind === 'ring' ? 3.2 : s.spread) + 10 * Math.round(s.r0 / s.r1 * 99)); n++; }
      else { const R1 = s.r * T / 0.9; Q.quad(KQ.SHADOW, sx(s.x), sy(s.y), R1, 0, 0, R1, CORAL, al, u, 1, 2 + 10 * calm + 100 * Math.floor(s.seed)); n++; } }
    return n; }
  function layOver(Q, FX, V) { const M = FX.mem, m = FX.m, T = V.T, sx = V.sx, sy = V.sy, calm = still(); let n = 0;
    // Unfinished Creation's columns: translucent while they rise, bright as they erupt (the floor under them stays)
    for (const s of M.Q) if (s.vis === 'column') { const u = uOf(s), am = s.a, rm = (s.r0 + s.r1) / 2, cx = s.x + Math.cos(am) * rm, cy = s.y + Math.sin(am) * rm, wv = rm * Math.sin(s.spread) * 1.5, h = (s.fired ? 9 : 2.5 + 4.5 * u) * T; Q.quad(KQ.COLUMN, sx(cx), sy(cy) - h / 2 + T * 1.2, wv * T, 0, 0, h / 2 + T * 1.2, s.fired ? MINT_HI : MINT, s.fired ? 0.85 * (1 - cl((s.t - s.T) / 0.55)) : 0.42, u, s.seed, calm ? 1 : 0); n++; }
      else if (s.vis === 'shadow' && s.fired && s.t - s.T < 0.4) { const k = 1 - (s.t - s.T) / 0.4; if (s.kind === 'lane') { const ca = Math.cos(s.a), sa = Math.sin(s.a); Q.rbeam(sx(s.x + ca * 3), sy(s.y + sa * 3), sx(s.x + ca * (s.len - 3)), sy(s.y + sa * (s.len - 3)), T * s.w * 0.7, BONE_HI, 0.5 * k, 1, 0.3); n++; } else { Q.glow(sx(s.x), sy(s.y), T * s.r * 1.3, BONE_HI, 0.6 * k); n++; } }
    n += layMotes(Q, FX, V, calm);   /* v486 ZO: the motes, falling and hunting */
    n += layShots(Q, FX, V);   /* v490 ZO: the barrage's star-shards */
    // the star beam gathering at his heart
    if (M.charge > 0.03 && !m.dead) { const X = sx(m.x), Y = sy(m.y) - HEARTZ * T, pu = calm ? 0.7 : 0.6 + 0.4 * Math.sin(M.bt * 9); Q.glow(X, Y, T * (2 + 2.4 * M.charge), GOLD_HI, 0.5 * M.charge * pu); Q.star(X, Y, T * (0.8 + 1.4 * M.charge), 0.9 * M.charge, GOLD_HI); n += 2; }
    // a window open: a gold ring breathing round the heart (damage doubled)
    if (M.vuln > 0 && !m.dead) { const X = sx(m.x), Y = sy(m.y) - HEARTZ * T, k = cl(M.vuln / 1.2), pu = calm ? 0.6 : 0.5 + 0.5 * Math.sin(M.bt * 6); Q.ring(X, Y, T * (2.5 + 0.2 * pu), GOLD_HI, (0.55 + 0.35 * pu) * k, Math.max(2, T * 0.14)); Q.quad(787, X, Y + T * 3.3, T * 0.75, 0, 0, T * 0.47, GOLD_HI, 0.9 * k, cl(M.vuln / (M.vulnKind === 'star' ? 15 : M.vulnKind === 'drain' ? 8 : 12)), 0, 0); n += 2; }
    // staggered: the heart's stars
    if (M.stunK > 0.05 && !m.dead) { const X = sx(m.x), Y = sy(m.y) - (HEARTZ + 2.6) * T; for (let i = 0; i < 4; i++) { const a = (calm ? 0 : M.bt * 2.4) + i * TAU / 4; Q.star(X + Math.cos(a) * T * 1.6, Y + Math.sin(a) * T * 0.4, T * 0.42, 0.9 * M.stunK, i % 2 ? GOLD_HI : MINT_HI); n++; } }
    // the Passage Sigil rising out of the split heart
    if (M.sigil > 0.01) { const X = sx(m.x), Y = sy(m.y) - (HEARTZ + 1.2 + 2.6 * M.sigil) * T; Q.glow(X, Y, T * 3.2, GOLD_HI, 0.55 * M.sigil); Q.ring(X, Y, T * 1.15, GOLD_HI, 0.85 * M.sigil, T * 0.09); Q.star(X, Y, T * 1.9, 0.5 * M.sigil, BONE_HI); n += 3; }
    return n; }
  /* v486 ZO: a direct attack's mark: SLAM / STAB a gathering shadow with a gold (stab: ivory-gold, small) edge, a glow under it and a ring that
     closes in while the mark still follows the pet and stops, ivory, when it commits; LASH a mint line of light from the lowered heart through
     the pet, its core brightening, ivory once committed; the strike a pale flash (all feathered; no filled red disc) */
  function layDirect(Q, s, V, calm) { const T = V.T, k = s.fired ? 1 : cl(s.t / s.T), lk = !s.fired && s.t >= s.T - (s.lock || 0), pu = calm ? 0.85 : 0.75 + 0.25 * Math.sin(s.t * (7 + 9 * k)), X = V.sx(s.x), Y = V.sy(s.y), f = s.fired ? 1 - cl((s.t - s.T) / 0.55) : 1; let n = 0;
    if (s.kind === 'disc') { const R = s.r * T / 0.9, col = s.vis === 'slam' ? GOLD_HI : BONE_HI;
      Q.quad(KQ.SHADOW, X, Y, R, 0, 0, R, col, s.fired ? 1 : 0.9, uOf(s), 1, 2 + 10 * calm + 100 * Math.floor(s.seed)); n++;
      if (!s.fired) { Q.glow(X, Y, T * s.r * (1.0 + 0.45 * k), GOLD_HI, (0.12 + 0.34 * k) * pu); Q.ring(X, Y, s.r * T * (lk ? 1 : 1 + 0.85 * (1 - k)), lk ? BONE_HI : GOLD_HI, 0.3 + 0.5 * k, Math.max(1.5, T * (s.vis === 'slam' ? 0.11 : 0.08))); n += 2; if (s.vis === 'stab') { Q.star(X, Y, T * (0.5 + 0.7 * k), 0.4 + 0.5 * k, GOLD_HI); n++; } }
      else { Q.glow(X, Y, T * s.r * 1.9, BONE_HI, 0.55 * f); n++; } }
    else { const ca = Math.cos(s.a), sa = Math.sin(s.a), x1 = V.sx(s.x + ca * s.len), y1 = V.sy(s.y + sa * s.len);
      const hl = s.len / 2 * T, hw = s.w / 2 * T; Q.quad(KQ.SHADOW, V.sx(s.x + ca * s.len / 2), V.sy(s.y + sa * s.len / 2), -sa * hw / 0.9, ca * hw / 0.9, ca * hl / 0.96, sa * hl / 0.96, MINT_HI, s.fired ? 1 : 0.9, uOf(s), s.len / s.w, 10 * calm + 100 * Math.floor(s.seed)); n++;   // (the cord's shadow gathering along its true width)
      if (!s.fired) { Q.rbeam(X, Y, x1, y1, T * 0.3, lk ? BONE_HI : MINT_HI, 0.3 + 0.55 * k, 0.55, 1); n++; }
      else { Q.rbeam(X, Y, x1, y1, T * s.w * 0.75, MINT_HI, 0.75 * f, 1, 0.55); n++; } }
    return n; }
  // v490 ZO: a star-shard: a small shadow on the floor under it (it reads on the pale floors), a gold streak behind, an ivory star core; a flash when it strikes
  function layShots(Q, FX, V) { const M = FX.mem, T = V.T, L = M.shots; if (!L || !L.length) return 0; let n = 0;   /* v490 ZO (pass 2): 2-3x larger, a bright core, a short trail, a soft halo */
    for (const q of L) { const X = V.sx(q.x), Y = V.sy(q.y), z = T * 1.0;
      if (q.hit) { const k = 1 - cl((q.t - q.hit) / 0.25); Q.glow(X, Y - z, T * 2.6, GOLD_HI, 0.8 * k); n++; continue; }
      const Rs = T * 0.75 / 0.9; Q.quad(KQ.SHADOW, X, Y, Rs, 0, 0, Rs, GOLD_HI, 0.85, 0.75, 1, 2 + 100 * Math.floor(q.seed));
      Q.glow(X, Y - z, T * 1.9, GOLD_HI, 0.42); Q.rbeam(X - q.vx * 0.3 * T, Y - z - q.vy * 0.3 * T, X, Y - z, T * 0.75, GOLD_HI, 0.85, 0, 1); Q.star(X, Y - z, T * 2.0, 1, BONE_HI); Q.glow(X, Y - z, T * 0.75, BONE_HI, 0.95); n += 5; }
    return n; }
  function layMotes(Q, FX, V, calm) { const M = FX.mem, T = V.T; let n = 0; if (!M.motes) return 0;
    for (const q of M.motes) { const X = V.sx(q.x), Y = V.sy(q.y), zz = q.z * T, a = q.ph === 'pop' ? 1 - cl(q.t / 0.35) : 1;
      // (a small shadow under it, so the mint reads on the pale floors as on the dark: its landing spot's shadow gathering while it falls)
      { const k = q.ph === 'fall' ? cl(q.t / q.fall) : 1, Rs = T * (q.ph === 'fall' ? 1.25 : 0.75) / 0.9; Q.quad(KQ.SHADOW, X, Y, Rs, 0, 0, Rs, MINT_HI, 0.9 * a, q.ph === 'fall' ? k * 0.999 : 0.75, 1, 2 + 10 * (calm ? 1 : 0) + 100 * Math.floor(q.seed)); n++; }
      if (q.ph === 'fall') { const k = cl(q.t / q.fall); Q.glow(X, Y, T * (0.9 + 0.9 * k), MINT, 0.18 + 0.42 * k); Q.ring(X, Y, T * (1.5 - 0.7 * k), MINT_HI, 0.3 + 0.5 * k, Math.max(1.5, T * 0.08)); Q.rbeam(X, Y - zz - T * 2.6, X, Y - zz, T * 0.32, MINT_HI, 0.55, 0, 1); n += 3; }
      else if (q.ph === 'hunt') { Q.glow(X, Y + T * 0.1, T * 0.9, MINT, 0.22); Q.star(X, Y - zz - T * 0.5, T * 1.25, 0.9 * a, MINT_HI); Q.ring(X, Y - zz - T * 0.5, T * 0.5, MINT_HI, 0.75 * a, Math.max(1.5, T * 0.08)); n += 3; for (let j = 1; j <= 3; j++) { Q.glow(X - q.vx * 0.09 * j * T, Y - zz - T * 0.5 - q.vy * 0.09 * j * T, T * (0.55 - 0.1 * j), MINT_HI, 0.3 - 0.07 * j); n++; } }
      Q.eorb(X, Y - zz - T * 0.5, T * (q.ph === 'pop' ? 0.55 + 0.9 * (1 - a) : 0.5), MINT_HI, 0.75, 0.95 * a, q.seed, calm ? 0 : 1); Q.glow(X, Y - zz - T * 0.5, T * 1.5, MINT, 0.32 * a); n += 2; }
    return n; }
  /* the words and badges the painter does not write: order badges on every numbered strike; the sigil's own shape (the rift's Passage icon) */
  function labels(c, FX, V) { const M = FX.mem, m = FX.m, T = V.T, K = PK(), CC = CA();
    for (const s of M.Q) { if (s.n == null || s.fired || s.t < 0 /* v486 ZO */) continue; let x = s.x, y = s.y; if (s.kind === 'lane') { const d = Math.min(s.len / 2, 23) + (s.echo ? 2.2 : -2.2); x = s.x + Math.cos(s.a) * d; y = s.y + Math.sin(s.a) * d; } else if (s.kind === 'cone') { x = s.x + Math.cos(s.a) * Math.min(6, s.len / 2); y = s.y + Math.sin(s.a) * Math.min(6, s.len / 2); } else if (s.kind === 'sector') { const r = (s.r0 + s.r1) / 2; x = s.x + Math.cos(s.a) * r; y = s.y + Math.sin(s.a) * r; }
      if (s.kind === 'cone' && s.quiet) continue;   // (the passage kit badges its own sweep)
      const col = s.echo ? BONE_HI : CORAL_HI; if (typeof CATH !== 'undefined' && CATH.orderGlow) CATH.orderGlow(c, V.sx(x), V.sy(y), T * 1.0, s.n, col); /* v492 JB: no digit on the floor: the next strike glows brighter */ else if (K) K.badge(c, V.sx(x), V.sy(y), T * 0.56, s.n, col); else if (CC && CC.badge) CC.badge(c, V.sx(x), V.sy(y), T * 0.56, s.n, col); }
    if (M.sigil > 0.05) { const X = V.sx(m.x), Y = V.sy(m.y) - (HEARTZ + 1.2 + 2.6 * M.sigil) * T; c.save(); c.globalAlpha = cl(M.sigil); let ok = false; try { ok = !!(CC && CC.icon && CC.icon(c, 'passage', X, Y, T * 1.5, GOLD_HI)); } catch (e) { ok = false; } if (!ok) { c.strokeStyle = GOLD_HI; c.lineWidth = Math.max(2, T * 0.12); c.lineCap = 'round'; c.beginPath(); c.arc(X, Y - T * 0.45, T * 0.3, 0, TAU); c.moveTo(X, Y - T * 0.15); c.lineTo(X, Y + T * 0.7); c.moveTo(X, Y + T * 0.4); c.lineTo(X + T * 0.28, Y + T * 0.4); c.moveTo(X, Y + T * 0.66); c.lineTo(X + T * 0.2, Y + T * 0.66); c.stroke(); } c.restore(); }
    if (M.vuln > 0 && !m.dead && M.lower > 0.9) { const X = V.sx(m.x), Y = V.sy(m.y) - (HEARTZ + 3.6) * T; c.save(); c.font = `900 ${Math.round(Math.max(10, T * 0.42))}px ${typeof arcFont !== 'undefined' ? arcFont : 'sans-serif'}`; c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.6)'; c.fillStyle = GOLD_HI; const s = M.vulnK >= 2 ? 'x2' : 'x1.5'; c.strokeText(s, X, Y); c.fillText(s, X, Y); c.restore(); } }
  /* ---- the plain 2D (no WebGL, or the painter lost): the same marks as washes and outlines ---- */
  function shape2D(c, s, V, fillA, lineA, dash) { const T = V.T, X = V.sx(s.x), Y = V.sy(s.y); c.beginPath();
    if (s.kind === 'lane') { const ca = Math.cos(s.a), sa = Math.sin(s.a), hw = s.w / 2; for (const [u, v] of [[0, -hw], [s.len, -hw], [s.len, hw], [0, hw]]) { const x = V.sx(s.x + ca * u - sa * v), y = V.sy(s.y + sa * u + ca * v); u === 0 && v < 0 ? c.moveTo(x, y) : c.lineTo(x, y); } c.closePath(); }
    else if (s.kind === 'cone') { c.moveTo(X, Y); c.arc(X, Y, s.len * T, s.a - s.spread, s.a + s.spread); c.closePath(); }
    else if (s.kind === 'sector') { c.arc(X, Y, s.r1 * T, s.a - s.spread, s.a + s.spread); c.arc(X, Y, s.r0 * T, s.a + s.spread, s.a - s.spread, true); c.closePath(); }
    else if (s.kind === 'ring') { c.arc(X, Y, s.r1 * T, 0, TAU); c.moveTo(X + s.r0 * T, Y); c.arc(X, Y, s.r0 * T, 0, TAU, true); }
    else c.arc(X, Y, s.r * T, 0, TAU);
    c.fillStyle = rgba(s.fired ? BONE_HI : CORAL, fillA); c.fill('evenodd'); c.lineWidth = Math.max(2, T * 0.08); c.strokeStyle = rgba(s.fired ? BONE_HI : CORAL_HI, lineA); if (dash) c.setLineDash([T * 0.45, T * 0.3]); c.stroke(); c.setLineDash([]); }
  function ground2D(c, FX, V) { const M = FX.mem, m = FX.m, T = V.T; c.save();
    if (M.barA && M.barWarn > 0 && !m.dead) { const ho = M.heartOff || [0, 0, 0], hx = m.x + ho[0], hy = m.y + ho[1]; c.lineCap = 'round'; c.strokeStyle = rgba(GOLD_HI, 0.25 + 0.5 * M.barWarn); c.lineWidth = Math.max(3, T * 0.6); for (const a of fanDirs(FX, M.barA, 0)) { c.beginPath(); c.moveTo(V.sx(hx + Math.cos(a)), V.sy(hy + Math.sin(a))); c.lineTo(V.sx(hx + Math.cos(a) * 8), V.sy(hy + Math.sin(a) * 8)); c.stroke(); } }   /* v490 ZO */
    if (M.crack > 0.05 && !m.dead) { const ho = M.heartOff || [0, 0, 0], X = V.sx(m.x + ho[0]), Y = V.sy(m.y + ho[1]) + T * 0.3; c.strokeStyle = rgba(GOLD_HI, 0.5 * M.crack); c.lineWidth = Math.max(2, T * 0.1); c.beginPath(); c.ellipse(X, Y, T * 2.1, T * 1.5, 0, 0, TAU); c.stroke(); }   /* v487 ZO */
    if (M.plant > 0.05 && !m.dead) { const p = tipPos(FX, WOUND_ARM), X = V.sx(p.x), Y = V.sy(p.y); c.strokeStyle = rgba(GOLD_HI, 0.5 + 0.4 * M.wound); c.lineWidth = Math.max(2, T * 0.1); c.beginPath(); c.ellipse(X, Y, T * 1.9, T * 1.4, 0, 0, TAU); c.stroke(); }
    for (const s of M.Q) { if (s.kind === 'cone' && s.quiet && !s.fired) continue; if (s.t < 0) continue; if (s.direct) { direct2D(c, s, V); continue; }   /* v486 ZO */ const u = cl(s.t / s.T), f = s.fired ? 1 - cl((s.t - s.T) / 0.55) : 1; shape2D(c, s, V, (s.fired ? 0.4 : 0.07 + 0.16 * u) * f, (0.5 + 0.4 * u) * f, s.echo); }
    c.restore(); }
  function over2D(c, FX, V) { const M = FX.mem, m = FX.m, T = V.T; c.save(); c.globalCompositeOperation = 'lighter'; const gs = typeof glowSprite === 'function';
    const X = V.sx(m.x), Y = V.sy(m.y) - HEARTZ * T; if (gs && M.charge > 0.03 && !m.dead) { c.globalAlpha = 0.6 * M.charge; blitSized(c, glowSprite(GOLD_HI), X - T * 3, Y - T * 3, T * 6, T * 6); }
    if (M.vuln > 0 && !m.dead) { c.globalAlpha = 0.8; c.strokeStyle = GOLD_HI; c.lineWidth = Math.max(2, T * 0.12); c.beginPath(); c.arc(X, Y, T * 2.5, -PI / 2, -PI / 2 + TAU * cl(M.vuln / (M.vulnKind === 'star' ? 15 : M.vulnKind === 'drain' ? 8 : 12))); c.stroke(); }
    if (gs && M.sigil > 0.01) { c.globalAlpha = 0.6 * M.sigil; const Ys = V.sy(m.y) - (HEARTZ + 1.2 + 2.6 * M.sigil) * T; blitSized(c, glowSprite(GOLD_HI), X - T * 3, Ys - T * 3, T * 6, T * 6); }
    // v490 ZO: the shards (a dark dot under each, a gold streak, a bright core)
    if (M.shots && M.shots.length) for (const q of M.shots) { const Xq = V.sx(q.x), Yq = V.sy(q.y), z = T; if (q.hit) continue; c.globalCompositeOperation = 'source-over'; c.globalAlpha = 0.45; c.fillStyle = '#120C1C'; c.beginPath(); c.arc(Xq, Yq, T * 0.6, 0, TAU); c.fill(); c.globalCompositeOperation = 'lighter'; if (gs) { c.globalAlpha = 0.28; blitSized(c, glowSprite(GOLD_HI), Xq - T * 1.5, Yq - z - T * 1.5, T * 3, T * 3); } c.globalAlpha = 0.9; c.strokeStyle = GOLD_HI; c.lineCap = 'round'; c.lineWidth = Math.max(3, T * 0.55); c.beginPath(); c.moveTo(Xq - q.vx * 0.3 * T, Yq - z - q.vy * 0.3 * T); c.lineTo(Xq, Yq - z); c.stroke(); c.fillStyle = BONE_HI; c.beginPath(); c.arc(Xq, Yq - z, Math.max(2, T * 0.36), 0, TAU); c.fill(); if (gs) { c.globalAlpha = 0.7; blitSized(c, glowSprite(BONE_HI), Xq - T * 0.8, Yq - z - T * 0.8, T * 1.6, T * 1.6); } }   /* v490 ZO (pass 2): larger, a bright core, a halo */
    // v486 ZO: the motes (a falling streak onto a glowing spot, then a hunting mint mote with its trail)
    if (gs && M.motes) for (const q of M.motes) { const Xq = V.sx(q.x), Yq = V.sy(q.y), zz = q.z * T, a = q.ph === 'pop' ? 1 - cl(q.t / 0.35) : 1;
      if (q.ph === 'fall') { const k = cl(q.t / q.fall); c.globalAlpha = 0.25 + 0.45 * k; blitSized(c, glowSprite(MINT), Xq - T * 1.6, Yq - T * 1.1, T * 3.2, T * 2.2); c.globalAlpha = 0.5; c.strokeStyle = MINT_HI; c.lineWidth = Math.max(1.5, T * 0.12); c.beginPath(); c.moveTo(Xq, Yq - zz - T * 2.4); c.lineTo(Xq, Yq - zz); c.stroke(); }
      { c.save(); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 0.45 * a; c.fillStyle = '#120C1C'; c.beginPath(); c.arc(Xq, Yq, T * 0.6, 0, TAU); c.fill(); c.globalAlpha = 0.8 * a; c.strokeStyle = MINT_HI; c.lineWidth = Math.max(1.5, T * 0.08); c.beginPath(); c.arc(Xq, Yq - zz - T * 0.5, T * 0.42, 0, TAU); c.stroke(); c.restore(); }   // (dark under it, a crisp rim: it reads on pale floors)
      c.globalAlpha = 0.85 * a; const r = T * (q.ph === 'pop' ? 0.9 + 1.4 * (1 - a) : 0.9); blitSized(c, glowSprite(MINT_HI), Xq - r, Yq - zz - T * 0.5 - r, r * 2, r * 2); c.globalAlpha = 0.4 * a; blitSized(c, glowSprite(MINT), Xq - T * 1.6, Yq - zz - T * 2.1, T * 3.2, T * 3.2);
      if (q.ph === 'hunt') for (let j = 1; j <= 3; j++) { c.globalAlpha = 0.3 - 0.07 * j; const rj = T * (0.7 - 0.12 * j); blitSized(c, glowSprite(MINT_HI), Xq - q.vx * 0.09 * j * T - rj, Yq - zz - T * 0.5 - q.vy * 0.09 * j * T - rj, rj * 2, rj * 2); } }
    c.restore(); }
  // v486 ZO: a direct attack's mark in plain 2D: a feathered shadow-and-glow disc with its closing ring (ivory once committed), or a mint line of light
  function direct2D(c, s, V) { const T = V.T, X = V.sx(s.x), Y = V.sy(s.y), k = s.fired ? 1 : cl(s.t / s.T), lk = !s.fired && s.t >= s.T - (s.lock || 0), f = s.fired ? 1 - cl((s.t - s.T) / 0.55) : 1; c.save();
    if (s.kind === 'disc') { const R = s.r * T, g = c.createRadialGradient(X, Y, 0, X, Y, R * 1.2); g.addColorStop(0, rgba(s.fired ? BONE_HI : '#120C1C', s.fired ? 0.5 * f : 0.15 + 0.35 * k)); g.addColorStop(0.72, rgba(s.fired ? BONE_HI : '#120C1C', s.fired ? 0.3 * f : 0.1 + 0.25 * k)); g.addColorStop(0.86, rgba(GOLD_HI, (0.2 + 0.4 * k) * f)); g.addColorStop(1, rgba(GOLD_HI, 0)); c.fillStyle = g; c.beginPath(); c.arc(X, Y, R * 1.2, 0, TAU); c.fill();
      if (!s.fired) { c.strokeStyle = rgba(lk ? BONE_HI : GOLD_HI, 0.4 + 0.5 * k); c.lineWidth = Math.max(1.5, T * 0.09); c.beginPath(); c.arc(X, Y, R * (lk ? 1 : 1 + 0.85 * (1 - k)), 0, TAU); c.stroke(); } }
    else { const ca = Math.cos(s.a), sa = Math.sin(s.a), x1 = V.sx(s.x + ca * s.len), y1 = V.sy(s.y + sa * s.len); c.lineCap = 'round'; c.globalCompositeOperation = 'lighter';
      c.strokeStyle = rgba(MINT, (s.fired ? 0.3 * f : 0.05 + 0.1 * k)); c.lineWidth = s.w * T * 0.8; c.beginPath(); c.moveTo(X, Y); c.lineTo(x1, y1); c.stroke();
      c.strokeStyle = rgba(lk || s.fired ? BONE_HI : MINT_HI, (s.fired ? 0.6 * f : 0.22 + 0.4 * k)); c.lineWidth = Math.max(2, T * 0.16); c.beginPath(); c.moveTo(X, Y); c.lineTo(x1, y1); c.stroke(); }
    c.restore(); }

  /* ================= the plain 2D painting of him (no WebGL): the same forms, flat ================= */
  function paintFloor(c, A2) { const R = A2.R; c.save(); const g = c.createRadialGradient(0, 0, 2, 0, 0, R + 1); g.addColorStop(0, '#231B33'); g.addColorStop(0.75, '#15101F'); g.addColorStop(1, 'rgba(11,8,18,0)'); c.fillStyle = g;
    c.beginPath(); c.arc(0, 0, DISC, 0, TAU); c.fill(); for (let k = 0; k < 4; k++) { const a = PI / 4 + k * PI / 2; c.beginPath(); c.arc(0, 0, RAD, a - 0.42, a + 0.42); c.arc(0, 0, DISC - 0.5, a + 0.42, a - 0.42, true); c.closePath(); c.fill(); }
    c.strokeStyle = rgba(GOLD, 0.55); c.lineWidth = 0.14; for (const r of [DISC - 0.2, 11, 6.2]) { c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); } c.restore(); }
  /* the two views' shared numbers for the plain painter: the body's layer (sky scale) and where its shoulders / bowl land on the screen */
  function bodyView(FX, m, X, Y, T) { const started = FX.S && FX.S.started, M = started ? FX.mem : demoMem(FX, m), P = poseOf(FX, M), L = layOf(P, X, Y, T); return { M, P, L, Tb: L.T, ex: L.X, ey: L.yE }; }
  function ribPts2D(B, az, P, s0, s1, v0, v1, n) { const Tb = B.Tb, ca = Math.cos(az), sa = Math.sin(az), fr = Math.abs(Math.sin(az)) > 0.5 && Math.sin(az) > 0 ? 1.1 : 1.55, sp = (1 - P.fold) * 0.5 + P.inside * 0.4 + P.flower * fr + (1 - P.flower) * (1 - P.dim) * (P.calm ? 0.25 : 1) * (0.06 + 0.08 * Math.sin(P.t * 0.62 + az * 2.3)) + 0.1 * (P.kick || 0) * (P.calm ? 0.25 : 1) /* v489 ZO: the ribs sway open and shut out of step */, out = [];
    const at = (s, v) => { const th = lerp(-1.47, 1.36, s), w = 8 * (s < 0.55 ? Math.pow(Math.sin(PI / 2 * s / 0.55), 0.8) : lerp(1, 0.42, Math.pow((s - 0.55) / 0.45, 1.5))), rin = 2.5 + 13 * Math.cos(th), r0 = lerp(rin + w, rin, v), z0 = 2 + 29 * Math.sin(th) + 27, r = r0 * Math.cos(sp) + z0 * Math.sin(sp) + (1 - P.fold) * 9 + P.flower * 4, z = -r0 * Math.sin(sp) + z0 * Math.cos(sp) - 27 - P.flower * 7; return [B.ex + ca * r * Tb, B.ey + (sa * r - z) * Tb]; };
    if (n == null) return at(s0, v0); for (let i = 0; i <= n; i++) out.push(at(lerp(s0, s1, i / n), v0)); for (let i = n; i >= 0; i--) out.push(at(lerp(s0, s1, i / n), v1)); return out; }
  function poly(c, pts) { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); }
  function paint2DBody(c, FX, m, X, Y, T, t) { const B = bodyView(FX, m, X, Y, T), P = B.P, Tb = B.Tb, ex = B.ex, ey = B.ey, lit = 1 - P.dim, bodyA = 1 - sm((P.inside - 0.25) / 0.6), HZ = 24 * Tb * (1 - 0.3 * P.flower), RXp = 10.5 * Tb * (1 - 0.12 * P.flower) * (1 + (0.025 * Math.sin(P.t * 0.55) + 0.04 * (P.kick || 0)) * (P.calm ? 0.25 : 1) * (1 - P.flower)) /* v489 ZO: the shell breathes */, ins = sm(P.inside);   /* (the flower: a smaller closed bud) */
    c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
    // the sky behind him: a feathered violet-pink bank
    if (typeof glowSprite === 'function') { c.globalCompositeOperation = 'lighter'; for (const [dx, dy, r, col, al] of [[0, 4, 46, '#5A2E6A', 0.45], [-17, 18, 24, '#C98AB4', 0.2], [18, 16, 26, '#C98AB4', 0.18], [0, 26, 30, '#7C3E74', 0.25]]) { c.globalAlpha = al * (1 - 0.6 * P.trueK) * (0.55 + 0.45 * lit); blitSized(c, glowSprite(col), ex + dx * Tb - r * Tb, ey + dy * Tb - r * Tb, 2 * r * Tb, 2 * r * Tb); } c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; }
    const rib = (az, front) => { const pts = ribPts2D(B, az, P, 0, 1, 0, 1, 18), a0 = ribPts2D(B, az, P, 0.5, 0, 0, 0), a1 = ribPts2D(B, az, P, 0.5, 0, 1, 1), g = c.createLinearGradient(a0[0], a0[1], a1[0], a1[1]), b0 = lerpC(front ? BONE_HI : BONE, '#5A5466', P.dim), b1 = lerpC(front ? BONE_D : '#7E7768', '#3E3A4A', P.dim);
      g.addColorStop(0, b1); g.addColorStop(0.35, b0); g.addColorStop(1, lerpC(b1, '#E8C8C8', 0.25)); poly(c, pts); c.fillStyle = g; c.fill(); c.strokeStyle = rgba(GOLD, 0.75 * lit + 0.25); c.lineWidth = Math.max(1, Tb * 0.22); c.stroke();
      // the inner face: a band of pointed doorways holding cities (warm), seas (mint) and lit doors; two flat disc eyes
      if (Tb > 1.6) for (let i = 0; i < 14; i++) { const s = 0.12 + i * 0.055, p = ribPts2D(B, az, P, s, 0, 0.62, 0.62), w = Tb * 1.3, h = Tb * 2.4, k = (i * 7 + Math.round(az * 3)) % 5; c.fillStyle = '#1E1426'; c.beginPath(); c.moveTo(p[0] - w / 2, p[1] + h / 2); c.lineTo(p[0] - w / 2, p[1] - h * 0.1); c.quadraticCurveTo(p[0], p[1] - h * 0.75, p[0] + w / 2, p[1] - h * 0.1); c.lineTo(p[0] + w / 2, p[1] + h / 2); c.closePath(); c.fill();
          c.fillStyle = k < 2 ? rgba(CORAL_HI, 0.85 * lit + 0.1) : k < 4 ? rgba(MINT, 0.7 * lit + 0.1) : rgba(GOLD_HI, 0.9 * lit); c.fillRect(p[0] - w * 0.3, p[1] + h * (k < 2 ? 0.05 : 0.25), w * 0.6, h * (k < 2 ? 0.4 : 0.2)); if (k >= 2 && k < 4) c.fillRect(p[0] - w * 0.05, p[1] - h * 0.3, w * 0.1, h * 0.6); }
      for (const s of [0.4, 0.67]) { const p = ribPts2D(B, az, P, s, 0, 0.36, 0.36), r = Tb * 1.3; c.fillStyle = rgba(lerpC(MINT_HI, '#6C7A78', P.dim), 1); c.beginPath(); c.ellipse(p[0], p[1], r * 1.2, r * 0.7, 0, 0, TAU); c.fill(); c.strokeStyle = GOLD; c.lineWidth = Math.max(1, Tb * 0.18); c.stroke(); } };
    for (const az of [232, 308].map(d => d * PI / 180)) rib(az, false);
    if (bodyA > 0.02) { c.globalAlpha = bodyA; c.beginPath(); c.moveTo(ex, ey - HZ); c.bezierCurveTo(ex + RXp * 1.25, ey - HZ * 0.55, ex + RXp * 1.15, ey + HZ * 0.5, ex, ey + HZ); c.bezierCurveTo(ex - RXp * 1.15, ey + HZ * 0.5, ex - RXp * 1.25, ey - HZ * 0.55, ex, ey - HZ); c.closePath();
      const g = c.createRadialGradient(ex - RXp * 0.45, ey - HZ * 0.25, Tb, ex, ey, HZ * 1.05); g.addColorStop(0, '#3A2C52'); g.addColorStop(0.45, '#15101F'); g.addColorStop(1, '#050309'); c.fillStyle = g; c.fill(); c.strokeStyle = PLUM_HI; c.lineWidth = Math.max(1, Tb * 0.16); c.stroke();
      c.strokeStyle = rgba('#6A5A8A', 0.45); c.lineWidth = Math.max(1, Tb * 0.12); for (const f of [-0.62, -0.3, 0.3, 0.62]) { c.beginPath(); c.moveTo(ex, ey - HZ); c.quadraticCurveTo(ex + RXp * f * 1.6, ey - HZ * 0.1, ex + RXp * f * 0.7, ey + HZ * 0.82); c.stroke(); }
      if (P.split > 0.03) { const w = RXp * (0.3 + 0.25 * P.bloom) * P.split; c.beginPath(); c.moveTo(ex, ey - HZ * 0.86); c.quadraticCurveTo(ex + w, ey - HZ * 0.1, ex, ey + HZ * 0.38); c.quadraticCurveTo(ex - w, ey - HZ * 0.1, ex, ey - HZ * 0.86); c.closePath(); const g2 = c.createRadialGradient(ex, ey - HZ * 0.15, 1, ex, ey - HZ * 0.15, HZ * 0.6); g2.addColorStop(0, rgba('#B48AE0', 0.9 * lit + 0.1)); g2.addColorStop(0.6, '#3A1E5A'); g2.addColorStop(1, '#160A28'); c.fillStyle = g2; c.fill(); c.strokeStyle = rgba(GOLD, 0.7); c.lineWidth = Math.max(1, Tb * 0.14); c.stroke();
        c.fillStyle = rgba(BONE_HI, 0.9 * lit); for (let i = 0; i < 22; i++) { const s = Math.max(1, Tb * (i % 4 ? 0.12 : 0.24)); c.fillRect(ex + ((i * 37) % 17 / 17 - 0.5) * w * 0.9, ey - HZ * (0.7 - ((i * 53) % 19) / 19 * 0.95), s, s); } c.fillStyle = rgba(GOLD_HI, 0.9 * lit); c.beginPath(); c.ellipse(ex, ey - HZ * 0.05, w * 0.5, w * 0.16, 0, 0, TAU); c.fill(); }
      c.globalAlpha = 1; }
    // the limbs: twelve black spires under the egg, gold collars, lit lancets
    if (bodyA > 0.02) for (let i = 0; i < 12; i++) { const a = i * PI / 6 + PI / 12, L = (15 + 4 * Math.max(0, Math.sin(a)) + (i % 2 ? 0 : 2.4)) * (1 - 0.8 * P.inside) * lerp(0.62, 1, P.trueK) * (P.stab && P.stab.limb === i ? 1 - 0.9 * P.stab.k : 1) /* v486 ZO: the spire that came down as the needle */, x0 = ex + Math.cos(a) * 3.2 * Tb, y0 = ey + HZ - Tb * 0.8 + Math.sin(a) * 2.4 * Tb * 0.4, x1 = x0 + Math.cos(a) * L * 0.3 * Tb + Math.sin(t * 0.6 + i * 1.7) * Tb * (P.calm ? 0.2 : 0.8) /* v489 ZO: the spires sway */, y1 = y0 + L * Tb, w = Tb * (i % 2 ? 0.9 : 1.25);
      c.beginPath(); c.moveTo(x0 - w, y0); c.lineTo(x1, y1); c.lineTo(x0 + w, y0); c.closePath(); const g = c.createLinearGradient(x0 - w, y0, x0 + w, y0); g.addColorStop(0, '#2A2238'); g.addColorStop(0.5, '#0B0812'); g.addColorStop(1, '#1A1426'); c.fillStyle = g; c.fill();
      for (const f of [0.12, 0.3, 0.48]) { const xx = lerp(x0, x1, f), yy = lerp(y0, y1, f), ww = w * (1 - f); c.strokeStyle = rgba(GOLD, 0.85); c.lineWidth = Math.max(1, Tb * 0.16); c.beginPath(); c.moveTo(xx - ww, yy); c.lineTo(xx + ww, yy); c.stroke(); c.fillStyle = rgba(GOLD_HI, 0.7 * lit); c.fillRect(xx - ww * 0.15, yy + Tb * 0.4, ww * 0.3, Tb * 1.1); } }
    for (const az of [180, 0, 128, 52].map(d => d * PI / 180)) rib(az, true);
    // the three rings and their jellyfish organs (phase 3: enormous watchful discs)
    [[-16.5, 9.5, -9], [17, 11, -18], [15, 7.5, 15]].forEach((p, i) => { const sk = [[-10.5, -9, 17], [0, -13, 25], [10.5, -9, 17]][i], k = ins, x = B.L.X + lerp(p[0], sk[0], k) * Tb, y = B.L.Y + (lerp(EGG.y + p[1], sk[1], k) - lerp(EGG.z + p[2], sk[2], k)) * Tb, r = 6.6 * Tb * (1 + 0.2 * k);
      if (k < 0.6) { const jr = Tb * 2.6 * (1 - k) * (1 + 0.22 * (P.moteK || 0) + 0.08 * Math.sin(t * 1.6 + i * 2) * (P.calm ? 0.25 : 1)) /* v486 ZO: the organs flare as they shed motes */; c.strokeStyle = rgba(MINT, 0.5 * lit + 0.1); c.lineWidth = Math.max(1, Tb * 0.12); for (let q = 0; q < 7; q++) { const xx = x + (q - 3) * jr * 0.28; c.beginPath(); c.moveTo(xx, y); c.quadraticCurveTo(xx + Math.sin(t * 0.8 + q) * Tb, y + jr * 1.4, xx + (q - 3) * Tb * 0.3, y + jr * 2.6); c.stroke(); }
        const g = c.createRadialGradient(x, y - jr * 0.2, jr * 0.1, x, y, jr); g.addColorStop(0, rgba(MINT_HI, 0.95 * lit + 0.05)); g.addColorStop(0.55, rgba('#2F8A7E', 0.85)); g.addColorStop(1, rgba(MINT_HI, 0.9 * lit + 0.1)); c.fillStyle = g; c.beginPath(); c.ellipse(x, y, jr, jr * 0.75, 0, PI, TAU); c.ellipse(x, y, jr, jr * 0.32, 0, 0, PI); c.fill(); }
      c.strokeStyle = GOLD; c.lineWidth = Math.max(1.5, Tb * 0.34); c.beginPath(); c.ellipse(x, y, r, r * lerp(0.42, 1, k), 0.2 * (i - 1) * (1 - k), 0, TAU); c.stroke(); c.strokeStyle = rgba(GOLD_HI, 0.6); c.lineWidth = Math.max(1, Tb * 0.1); c.beginPath(); c.ellipse(x, y, r * 0.92, r * 0.92 * lerp(0.42, 1, k), 0.2 * (i - 1) * (1 - k), 0, TAU); c.stroke();
      if (k > 0.5) { const dr = r * 0.85 * sm((k - 0.5) / 0.5); c.fillStyle = rgba(lerpC(MINT_HI, '#7C8C8A', P.dim), 1 - 0.5 * (P.discDim || 0)); c.beginPath(); c.arc(x, y, dr, 0, TAU); c.fill(); c.fillStyle = '#2E6F66'; c.beginPath(); c.ellipse(x + P.look[0] * dr * 0.3, y + P.look[1] * dr * 0.22, dr * 0.36, dr * 0.22, 0, 0, TAU); c.fill(); } });
    c.restore(); }
  function paint2DNear(c, FX, m, X, Y, T, t) { const B = bodyView(FX, m, X, Y, T), P = B.P, Tb = B.Tb, ex = B.ex, ey = B.ey, lit = 1 - P.dim, HZ = 24 * Tb, S = T * SZ;   /* v489 ZO: S, his parts' size (T stays the floor's scale for where they are) */
    if (!(P.lower > 0.05)) return; c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
    // the two lowered rib arms: tapering ivory blades from the front ribs' shoulders down to their tips on the floor (gold collars; the wound's crack)
    for (let i = 0; i < 2; i++) { const sg = i ? 1 : -1, sh = ribPts2D(B, (i ? 52 : 128) * PI / 180, P, 0.42, 0, 0.25, 0.25), tx = X + P.tips[i][0] * T, ty = Y + (P.tips[i][1] - 6 * SZ * P.armLift[i]) * T - (1 - P.lower) * 9 * T, sx0 = lerp(sh[0], tx, 0), sy0 = sh[1], elx = (sx0 + tx) / 2 + sg * 3 * S, ely = (sy0 + ty) / 2 - 3 * S;
      const N = 14, L = [], R = []; for (let k = 0; k <= N; k++) { const u = k / N, x = (1 - u) * (1 - u) * sx0 + 2 * u * (1 - u) * elx + u * u * tx, y = (1 - u) * (1 - u) * sy0 + 2 * u * (1 - u) * ely + u * u * ty, dx = 2 * (1 - u) * (elx - sx0) + 2 * u * (tx - elx), dy = 2 * (1 - u) * (ely - sy0) + 2 * u * (ty - ely), dl = Math.hypot(dx, dy) || 1, w = S * lerp(1.15, 0.08, Math.pow(u, 0.8)); L.push([x - dy / dl * w, y + dx / dl * w]); R.push([x + dy / dl * w, y - dx / dl * w]); }
      poly(c, L.concat(R.reverse())); const g = c.createLinearGradient(sx0, sy0, tx, ty); g.addColorStop(0, lerpC(BONE_D, '#4A4656', P.dim)); g.addColorStop(0.5, lerpC(BONE_HI, '#5A5466', P.dim)); g.addColorStop(1, lerpC(BONE, '#5A5466', P.dim)); c.fillStyle = g; c.fill(); c.strokeStyle = '#2A2233'; c.lineWidth = Math.max(1.5, T * 0.06); c.stroke();
      R.reverse(); c.strokeStyle = rgba(GOLD, 0.9); c.lineWidth = Math.max(1.5, T * 0.12); for (const k of [2, 7, 11]) { c.beginPath(); c.moveTo(L[k][0], L[k][1]); c.lineTo(R[k][0], R[k][1]); c.stroke(); }
      if (i === WOUND_ARM) { c.strokeStyle = rgba(GOLD_HI, 0.6 + 0.4 * P.wound); c.lineWidth = Math.max(1.5, T * 0.2); const a = L[8], b = R[9], d = L[10]; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo((b[0] + a[0]) / 2 + T * 0.3, (b[1] + a[1]) / 2); c.lineTo(d[0], d[1]); c.stroke(); } }
    // v486 ZO: a rib tip winding up to slam glows gold; the spire needle (from under the bowl down onto its mark: raised while it aims, plunged as it stabs)
    if (typeof glowSprite === 'function') for (let i = 0; i < 2; i++) { const g = (P.armGlow || [0, 0])[i]; if (!(g > 0.02)) continue; const tx = X + P.tips[i][0] * T, ty = Y + (P.tips[i][1] - 6 * SZ * P.armLift[i]) * T; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.65 * g; blitSized(c, glowSprite(GOLD_HI), tx - S * 2, ty - S * 2, S * 4, S * 4); c.restore(); }
    if (P.stab) { const S = P.stab, a = S.limb * PI / 6 + PI / 12, x0 = ex + Math.cos(a) * 3.2 * Tb, y0 = ey + HZ - Tb, x1 = X + S.p[0] * T, y1 = Y + (S.p[1] - S.p[2]) * T, dx = x1 - x0, dy = y1 - y0, dl = Math.hypot(dx, dy) || 1, nx = -dy / dl, ny = dx / dl, w = T * SZ * 0.55 * S.k;
      c.save(); c.globalAlpha = cl(S.k * 1.4); c.beginPath(); c.moveTo(x0 + nx * w, y0 + ny * w); c.lineTo(x1, y1); c.lineTo(x0 - nx * w, y0 - ny * w); c.closePath(); const g = c.createLinearGradient(x0 + nx * w, y0 + ny * w, x0 - nx * w, y0 - ny * w); g.addColorStop(0, '#2A2238'); g.addColorStop(0.5, '#0B0812'); g.addColorStop(1, '#1A1426'); c.fillStyle = g; c.fill();
      c.strokeStyle = rgba(GOLD, 0.85); c.lineWidth = Math.max(1, T * 0.08); for (const f of [0.35, 0.6, 0.8]) { const xx = lerp(x0, x1, f), yy = lerp(y0, y1, f), ww = w * (1 - f); c.beginPath(); c.moveTo(xx - nx * ww, yy - ny * ww); c.lineTo(xx + nx * ww, yy + ny * ww); c.stroke(); }
      if (typeof glowSprite === 'function' && S.glow > 0.02) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.6 * S.glow; blitSized(c, glowSprite(GOLD_HI), x1 - T * 1.2, y1 - T * 1.2, T * 2.4, T * 2.4); } c.restore(); }
    // the heart on its cord, in its gold cage (it splits at zero); v486 ZO: lowered into the arena to lash (P.heart), rearing back as it winds
    { const ho = P.heart || [0, 0, 0], wd = P.lash ? P.lash.wind : 0; X += ho[0] * T; Y += (ho[1] - ho[2] - 1.2 * wd) * T; }
    const hy = Y - HEARTZ * T - (1 - P.lower) * 9 * T; c.strokeStyle = '#0E0B16'; c.lineWidth = Math.max(2, S * 0.45); c.beginPath(); c.moveTo(ex, ey + HZ * 0.95); c.quadraticCurveTo(X, hy - 5 * S, X, hy - 1.5 * S); c.stroke();
    const hs = P.heartSplit * S; for (const sg of [-1, 1]) { const cx = X + sg * (0.02 * S + hs), g = c.createRadialGradient(cx, hy - S * 0.4, S * 0.1, cx, hy, S * 1.6); g.addColorStop(0, rgba(lerpC(MINT_HI, '#9AA8A6', P.dim), 1)); g.addColorStop(0.6, rgba(lerpC('#3E9C8E', '#5A6664', P.dim), 1)); g.addColorStop(1, rgba(lerpC(MINT_HI, '#7C8C8A', P.dim), 1)); c.fillStyle = g; c.beginPath(); c.ellipse(cx, hy, S * 0.8, S * 1.6, 0, sg < 0 ? PI / 2 : -PI / 2, sg < 0 ? PI * 1.5 : PI / 2); c.fill(); c.strokeStyle = rgba(GOLD, 0.9); c.lineWidth = Math.max(1, S * 0.06); c.stroke(); }
    c.strokeStyle = GOLD; c.lineWidth = Math.max(1.5, S * 0.16); c.beginPath(); c.ellipse(X, hy, S * 2.2, S * 0.9, 0, 0, TAU); c.stroke(); for (const sg of [-1, 1]) { c.beginPath(); c.moveTo(X + sg * S * 2.2, hy); c.quadraticCurveTo(X + sg * S * 1.8, hy - S * 2.6, X, hy - S * 2.9); c.stroke(); }
    c.globalCompositeOperation = 'lighter'; if (typeof glowSprite === 'function') { c.globalAlpha = 0.3 * lit + 0.4 * (P.lash ? P.lash.wind : 0); blitSized(c, glowSprite(MINT), X - S * 2.6, hy - S * 2.6, S * 5.2, S * 5.2); if (P.crack > 0.02) { c.globalAlpha = 0.55 * P.crack; blitSized(c, glowSprite(GOLD_HI), X - S * 2, hy - S * 2, S * 4, S * 4); } /* v487 ZO: the crack lit */ }
    // v486 ZO: the lash: the cord rears back over the heart while it winds, then whips out along its line and falls back
    if (P.lash) { const L = P.lash, ca = Math.cos(L.a), sa = Math.sin(L.a), w = L.whip, wd = L.wind; c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.strokeStyle = '#0E0B16'; c.lineCap = 'round';
      if (w > 0.01) { const Ln = L.len * w, x1 = X + ca * Ln * T, y1 = hy + sa * Ln * T + S * 1.6, mx = X + ca * Ln * 0.5 * T - sa * S * 1.2 * (1 - w), my = hy + sa * Ln * 0.5 * T + ca * S * 1.2 * (1 - w); c.lineWidth = Math.max(2, S * 0.34); c.beginPath(); c.moveTo(X, hy + S * 1.2); c.quadraticCurveTo(mx, my, x1, y1); c.stroke(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = rgba(MINT_HI, 0.55 * w); c.lineWidth = Math.max(1, S * 0.1); c.stroke(); }
      else if (wd > 0.02) { const bx = X - ca * S * 2.2 * wd, by = hy - S * (1.6 + 2.4 * wd); c.lineWidth = Math.max(2, S * 0.3); c.beginPath(); c.moveTo(X, hy + S * 1.2); c.quadraticCurveTo(X + ca * S * 1.4, hy + S * 0.6, bx, by); c.stroke(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = rgba(MINT_HI, 0.5 * wd); c.lineWidth = Math.max(1, S * 0.1); c.stroke(); } }
    c.restore(); }
  function lerpC(a, b, u) { const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16), f = (s) => Math.round(lerp((A >> s) & 255, (B >> s) & 255, cl(u))); return '#' + ((1 << 24) | (f(16) << 16) | (f(8) << 8) | f(0)).toString(16).slice(1); }
  return DEF;
})());
