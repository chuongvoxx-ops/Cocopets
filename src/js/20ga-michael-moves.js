/* ---------- (v613 MI) Michael, The Crown of Heaven, in a fight: Divine Authority, four Thunder powers, Heavenly Judgment (20gb) ----------
   Summoned, Michael (the Leo Anima, 02e key 'leo': Zodiac Anima No. 05, Thunder, Heavy DPS / Bruiser / Team Empowerment) fights through the
   Anima cycle (20g calls tick / fin / update and the draw hooks below). Its body is the GPU model MICH_GL (02fb), driven ONLY through the pose
   object S (a.miS, filled every frame, every field: see the pose contract in the v612 / v613 notes) and MICH_GL's draw / anchor / warm / usable /
   release; without it the cel stand-in of the same design (02f2 MODELS.leo) is drawn from the same pose. Thunder is GOLD (the game's 'spark').
   The summon rules: 30.0 s of active time from combat-ready (the entrance is not counted), no cooldown on any power (only a power's own
   animation and its effect's duration), autonomous, the ultimate once as its time ends (any power in progress is cut cleanly, the storms
   converge at once), and it leaves only when the ultimate's last frame (its own dissolve) is done.
   Locomotion: a real quadruped on the floor: it accelerates and brakes (never a teleport), turns at a lion's rate (the heading lags, the
   serpent and the mane follow it), walks / trots / sprints by its speed, leaps and lands with a compression impulse; walls hold it (the game's
   own mover). Between powers it keeps to the pet's side or behind it (never over the pet), and the serpent watches the field on its own.
   Divine Authority 0..6, one crown node each: +1 for a power's meaningful resolution (a slash that hit, a serpent strike or chain that hit,
   a wave that hit, a charge that struck, a storm's first strike, its detonation), at most 2 a cast, never from a tick or a particle. At 6,
   Coronation Mode (held until the ultimate consumes it): +20% Thunder damage, +2 chain targets, 25% larger shockwaves, +6% to the allied
   empowerment, serpent attacks +30%. Heavenly Judgment consumes the stacks (+4% each, capped +24%); at zero it works the same, unamplified.
     Thunder Claw       it lowers, lightning runs down the forelegs, it lunges at the target and slashes (2 / 3 / 5, alternating forelegs, the
                        shoulders, spine, mane, wings and serpent all moving), each slash a curved blade of lightning that travels on through
                        the enemies; the final one releases chain lightning (base) / the serpent lashes round (L4) / the serpent strikes in
                        sync and a crossed explosion erupts (L7). Coronation: +2 chains, a larger shockwave.
     Heavenly Roar      claws planted, the mane opens into its circular crown, the Crown of Leo expands, the horns charge, wings half out, the
                        serpent rises; lion and serpent roar: 2 / 3 / 5 expanding spherical shockwaves (Thunder damage, a brief stagger:
                        bosses resist through the game's own rules) and the pet's offensive empowerment (6-8 s: +12 / 18 / 24%, refreshed by a
                        recast, never stacked; it persists after Michael leaves); L7 the serpent's roar sets off one more detonation.
     Seraphic Charge    a charging stance (mane back, wings swept, horns lit, serpent coiled), then real movement: it accelerates along a line
                        through the enemies (damage to everything it runs through, once a charge), hops and lands horn-first in a branching
                        fracture, decelerates, pivots (the serpent lashing sideways in an electrical sweep) for the next: 1 / 2 / 3 charges,
                        L7 then a wing-assisted aerial leap and a catastrophic slam. Coronation: strikes fall along its path.
     Crown of Storms    head raised, the crown lifts and splits, the horns, heart and serpent stream lightning into it; its projection flies
                        over the crowd and becomes a storm mechanism: a field (4 / 6 / 8 s, larger at each form) whose rings drop branching
                        strikes on enemies inside it, ever faster, with chain arcs between them (L4, L7), disrupting the eligible, then all
                        its lightning converges into a final detonation. One field (two at L7): a recast over the limit converges the oldest.
                        Enemies inside a field take +15% from Michael's other powers (the mind favours powers that exploit it).
   The mind (no rotation): close enemies -> Thunder Claw; a crowd round it, or the pet without the empowerment -> Heavenly Roar; distant ones ->
   Seraphic Charge; a cluster not yet under a storm -> Crown of Storms; Coronation weighs the strongest openings up; the last picks weigh less.
   Effects: MICH_FX (20gc) on the FGFX painter (kinds 1340..1353); without it the powers act in full with plain 2D pictures. lowFx thins the
   cosmetics only; reduced motion: no shake, no flash. Pooled FX, no allocation per frame in the effect paths. */
const MICH_MOVES = (() => {
  const { sin, cos, hypot, max, min, abs, exp, pow, atan2, sqrt, floor, round } = Math, TAU = Math.PI * 2, PI = Math.PI;
  const cl = u => (u < 0 ? 0 : u > 1 ? 1 : u), lerp = (a, b, u) => a + (b - a) * u, fin0 = v => (v === v && v !== Infinity && v !== -Infinity ? v : 0);
  const sstep = (a, b, x) => { const u = cl((x - a) / (b - a)); return u * u * (3 - 2 * u); }, eout = u => 1 - pow(1 - cl(u), 3);
  const bump = (t, a, b, c, d) => sstep(a, b, t) * (1 - sstep(c, d, t)), ex = (r, dt) => 1 - exp(-r * dt);
  const angD = (a, b) => { let d = (a - b) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };
  const FSY = 0.55, BIG = 0.56 /* (v614: within Jörmungandr's footprint, about 40% of a phone's width at rest; was 1.12) */, PITCH = 0.38, CP = cos(PITCH), SP = sin(PITCH);
  /* the numbers: damage x P (the pet's attack x ANIMA_POWER[form]) x formK x fight; [a, b, c] by form */
  const CFG = {
    life: 30, enter: 4.6, formK: [1.25, 1.18, 1.0], fight: 1.35, k: 1, field: 0.15,
    move: { walk: 1.7, trot: 3.6, cruise: 1.5, acc: 4.2, dec: 6.5, turn: 3.6,   /* (v624 WK: a heavy beast's start, stop and turn; was cruise 2.6, acc 9, dec 13, turn 5.5) */ keep: 2.3, R0: 2.6, R1: 3.6 },
    da: { max: 6, perCast: 2, thunder: 0.2, chain: 2, wave: 1.25, ally: 0.06, serp: 1.3, ult: 0.04, ultCap: 0.24 },
    claw: { n: [2, 3, 5], crouch: 0.42, lungeMax: 0.62, gap: 0.3, R: 1.9, arc: 1.25, dmg: 1.7, fin: 1.4, rec: 0.45,
      blade: { R: 1.35, spd: 7.5, life: 0.42, dmg: 0.75 }, chain: [2, 3, 4], chainD: 1.0, chainR: 3.4, serp: { t: 0.2, dmg: 2.4, R: 1.4 }, cross: { t: 0.42, R: 2.6, dmg: 3.6 }, cor: { R: 2.2, dmg: 1.2 } },
    roar: { plant: 0.72, n: [2, 3, 5], gap: 0.3, R: [4.6, 5.2, 5.8], spd: 8.5, dmg: 1.05, stun: 0.45, rec: 0.55, pet: 7.5,
      buff: { dur: 7, k: [0.12, 0.18, 0.24] }, det: { t: 0.35, R: 3.2, dmg: 2.6 } },
    charge: { n: [1, 2, 3], wind: 0.55, pivot: 0.42, vmax: 12.5, acc: 34, dec: 38, len: 7.5, over: 1.5, hitR: 0.85, dmg: 1.2, rec: 0.5,
      imp: { R: 1.9, dmg: 1.6 }, hop: 0.34, hopZ: 0.55, sweep: { R: 2.5, dmg: 0.9 }, leap: { up: 0.62, hang: 0.24, down: 0.3, z: 2.6, R: 3.3, dmg: 3.2 }, strikes: { gap: 1.2, R: 0.9, dmg: 0.5 } },
    storm: { dur: [4, 6, 8], R: [2.7, 3.3, 3.9], cast: 1.25, fly: 0.6, form: 0.45, tick: [0.5, 0.42, 0.33], dmg: 0.52, intens: 0.5, chain: [0, 2, 3], chainT: 0.9, chainD: 0.35, stun: 0.25,
      conv: 0.55, fin: [2.2, 2.8, 4.4], finR: 0.7, max: [1, 1, 2], rings: [1, 2, 3] },
  };
  const COL = { gold: '#FFD447', pale: '#FFF0B0', white: '#FFFFFF', amber: '#FFB23A', deep: '#B7860B', pearl: '#F4F1EA' };
  const lowFx = () => !!(typeof st !== 'undefined' && st && st.lowFx), rmo = () => typeof reduceMotion !== 'undefined' && !!reduceMotion;
  const GLM = () => (typeof MICH_GL !== 'undefined' ? MICH_GL : null);
  const glUsable = () => { const G = GLM(); try { return !!(G && G.usable && G.usable()); } catch (e) { return false; } };

  /* ================= the pose (the contract's object S) ================= */
  function newPose() { return { t: 0, dt: 0, form: 0, face: 1, yaw: 0.2, turnRate: 0, speed: 0, gait: 0, z: 0, vz: 0, land: 0, crouch: 0, lean: 0, pitch: 0, bodyRoll: 0,
    headAim: null, jaw: 0, roar: 0, paw: { slashL: 0, slashR: 0, plant: 0 }, mane: 'rest', maneK: 0, horn: 0, hornUnfold: 0, wings: [0.6, 0.57, 0.52, 0.56], wingBeat: 0.3, wingSweep: 0, wingKick: 0,
    turbine: 0, crownLift: 0, crownExpand: 0, crownSplit: 0, crownSpin: 1, crownNodes: 0, heart: 0.3, heartOpen: 0, serpentAim: null, serpentRise: 0.3, serpentStrike: 0,
    serpentJaw: 0, serpentCoil: 0.2, charge: 0, assemble: 1, dissolve: 0, alpha: 1, lowFx: false, rm: false, flash: 0,
    /* optional fields (safe defaults; the model may ignore them): tile px a tile (to place z); ph the gait's phase; crownAway 0..1 the crown's projection away over a storm */
    tile: 40, ph: 0, crownAway: 0, _ha: { x: 0, y: 0 }, _sa: { x: 0, y: 0 } }; }
  /* a pose for menus, cards and portraits (no fight): idle breathing, wings half open, the serpent raised */
  const IDLE = newPose();
  function idlePose(k, t, size) { const S = IDLE; S.t = t; S.dt = 0; S.form = max(0, min(2, (k | 0) - 1)); S.face = 1; S.yaw = 0.35; S.speed = 0; S.gait = 0; S.z = 0; S.vz = 0; S.land = 0;
    S.crouch = 0.05 + 0.03 * sin(t * 1.3); S.lean = 0; S.pitch = 0.04 * sin(t * 0.9); S.bodyRoll = 0; S.headAim = null; S.jaw = 0.12 + 0.06 * sin(t * 1.1); S.roar = 0; S.paw.slashL = 0; S.paw.slashR = 0; S.paw.plant = 0;
    S.mane = 'rest'; S.maneK = 0; S.horn = 0.35; S.hornUnfold = 0; for (let i = 0; i < 4; i++) S.wings[i] = 0.6 - i * 0.02 + 0.04 * sin(t * 1.4 + i); S.wingBeat = 0.3; S.wingSweep = 0; S.turbine = 0.4;
    S.crownLift = 0; S.crownExpand = 0.2; S.crownSplit = 0; S.crownSpin = 1; S.crownNodes = 0; S.heart = 0.55; S.heartOpen = 0; S.serpentAim = null; S.serpentRise = 0.75; S.serpentStrike = 0;
    S.serpentJaw = 0.2; S.serpentCoil = 0.3; S.charge = 0.25; S.assemble = 1; S.dissolve = 0; S.alpha = 1; S.lowFx = lowFx(); S.rm = rmo(); S.flash = 0; S.tile = size ? size / 2.5 : 40; S.ph = t * 2; S.crownAway = 0; return S; }

  /* ================= the stand-in rig (model units: f forward, s side, h up; 1 unit = size / 110 px; the feet on h = 0) =================
     The cel stand-in (02f2 MODELS.leo) is drawn from these joints and the effects attach to the same anchors, so without the GPU model the
     lightning still leaves the right claw, horn or jaw. A point list re-used every call (nothing allocated). */
  const RIG = { hb: 0, chest: [0, 0, 0], hips: [0, 0, 0], head: [0, 0, 0], mouth: [0, 0, 0], jawP: [0, 0, 0], hornB: [[0, 0, 0], [0, 0, 0]], hornT: [[0, 0, 0], [0, 0, 0]], hornM: [[0, 0, 0], [0, 0, 0]],
    crown: [0, 0, 0], heart: [0, 0, 0], maneTop: [0, 0, 0], claw: [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]], hip4: [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]], knee: [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]],
    wingR: [], serp: [], serpN: 18, hyaw: 0, hpitch: 0, psi: 0, z: 0 };
  for (let i = 0; i < 8; i++) RIG.wingR.push([0, 0, 0]); for (let i = 0; i < 18; i++) RIG.serp.push([0, 0, 0]);
  const set3 = (o, f, s, h) => { o[0] = f; o[1] = s; o[2] = h; return o; };
  /* the joints for a pose (size px, so S.z in tiles and the aims in px become model units) */
  function rig(S, size) {
    const R = RIG, u = max(1e-3, size / 110), tpu = (S.tile || 40) / u, t = S.t || 0, cr = S.crouch || 0, z = (S.z || 0) * tpu, lean = S.lean || 0, pit = S.pitch || 0, roll = S.bodyRoll || 0;
    R.psi = (S.face < 0 ? -1 : 1) * (PI / 2 - 0.62 * max(-1, min(1, S.yaw || 0))); R.z = z;
    const br = sin(t * 2.3) * 0.6, sp = S.speed || 0, ph = S.phR != null ? S.phR : S.ph || 0, bob = sp > 0.2 ? abs(sin(ph)) * min(2.2, sp * 0.45) : 0;
    const wb = S.wingBeat || 0, bp0 = (t * (1.7 + 1.2 * wb) + 0.9) % TAU, hv = (bp0 < 2.6 ? 0.5 - 0.5 * cos(bp0 / 2.6 * PI) : 0.5 + 0.5 * cos((bp0 - 2.6) / (TAU - 2.6) * PI)) * wb * (z > 1 ? 3.5 : 1.2);   // (v623: each downstroke lifts the body a little; in flight it rises and sinks with the beat)
    const hb = R.hb = 25 - cr * 8 + br * 0.4 + bob + z + hv;
    set3(R.chest, 10 + lean * 7, roll * 2, hb + 4 + pit * 8); set3(R.hips, -15 - lean * 2, -roll * 2, hb + 1.5 - pit * 7 + (S.paw.plant || 0) * 0);
    // the head on its neck: forward of the chest, nodding with the pitch, turned toward the aim (in its own yaw and nod)
    let hy = 0, hn = 0; if (S.headAim) { const ax = S.headAim.x / u, ay = S.headAim.y / u; hn = max(-0.45, min(0.5, atan2(-ay - 40, abs(ax) + 25) * 0.6)); hy = max(-0.3, min(0.3, (S.headAim.x * (S.face < 0 ? -1 : 1) < 0 ? 0.25 : 0))); }
    R.hyaw = hy + sin(t * 0.7) * 0.06; R.hpitch = hn + pit * 0.6 - (S.roar || 0) * 0.25 + sin(t * 1.1) * 0.03;
    set3(R.head, R.chest[0] + 15 + lean * 5, R.chest[1], hb + 19 - cr * 3 + pit * 10 + R.hpitch * 6);
    const jaw = S.jaw || 0; set3(R.mouth, R.head[0] + 10, R.head[1], R.head[2] - 4 - jaw * 2); set3(R.jawP, R.head[0] + 7, R.head[1], R.head[2] - 7 - jaw * 4);
    const hk = 1 + 0.15 * (S.form || 0), hu = S.hornUnfold || 0;
    // (bull horns: out to the side from the skull, then sweeping forward and up; unfolded they reach higher and wider, two conductors)
    for (let q = 0; q < 2; q++) { const sd = q ? 1 : -1; set3(R.hornB[q], R.head[0] - 2, sd * 5, R.head[2] + 5); set3(R.hornM[q], R.head[0] - 4 - 2 * hu, sd * (15 + 4 * hu) * hk, R.head[2] + 7 + 2 * hu); set3(R.hornT[q], R.head[0] + 6 + 3 * hu, sd * (17 + 7 * hu) * hk, R.head[2] + 17 * hk + 10 * hu); }
    set3(R.crown, R.head[0] - 3, R.head[1], R.head[2] + 22 + (S.crownLift || 0) * tpu + sin(t * 1.6) * 0.8);
    set3(R.heart, R.chest[0] + 9, R.chest[1], R.chest[2] - 2); set3(R.maneTop, R.head[0] - 7, R.head[1], R.head[2] + 13);
    // legs: front at the chest, hind at the hips; the feet by the gait (the model keeps its own cycle; this is the stand-in's)
    const mv = cl(sp / 3), amp = sp > 3.6 ? 0.85 : 0.6, lift = sp > 3.6 ? 9 : 6;
    const off = sp > 3.6 ? [0, 0.45, PI, PI + 0.45] : [0, PI, PI, 0];
    for (let i = 0; i < 4; i++) { const front = i < 2, sd = i % 2 ? 1 : -1, hip = R.hip4[i]; set3(hip, front ? R.chest[0] + 2 : R.hips[0] - 1, sd * 7.5, hb - (front ? 6 : 5));
      const pl = S.paw.plant || 0, sl = front ? (sd < 0 ? S.paw.slashL : S.paw.slashR) || 0 : 0, sw = sin(ph + off[i]) * amp * mv * (1 - pl), lf = max(0, cos(ph + off[i])) * lift * mv * (1 - pl);
      const reach = sl > 0 ? sin(PI * cl(sl)) : 0, fx = hip[0] + sin(sw) * (hb * 0.85) + reach * 12 + (front ? 2 : -1) + pl * (front ? 3 : -2), fz = lf + reach * 14 + z * (front ? 0.85 : 0.75) - min(z * 0.5, 8);
      set3(R.claw[i], fx, sd * (7.5 + pl * 1.5), max(z > 0.5 ? fz : 0, fz));
      { const ak = cl((z - 2) / 10); if (ak > 0) { const C = R.claw[i]; C[0] = lerp(C[0], hip[0] + (front ? 7 + 2 * sin(t * 2.2 + i) : -8 - 1.5 * sin(t * 1.8 + i)), ak); C[2] = lerp(C[2], hip[2] - (front ? 12 : 11), ak); } }   /* (v623: airborne the paws tuck under the body (forelegs reaching, hind legs trailing) instead of reaching for the floor) */ set3(R.knee[i], lerp(hip[0], R.claw[i][0], 0.5) + (front ? 2.5 : -3) * (1 + cr), sd * 7.5, lerp(hip[2], R.claw[i][2], 0.5) + cr * 2); }
    // the eight wings' roots (turbines) on the shoulders and back, pair 0 the largest upper pair
    for (let p = 0; p < 4; p++) for (let q = 0; q < 2; q++) set3(R.wingR[p * 2 + q], 4 - p * 4, (q ? 1 : -1) * (9 - p * 0.6), hb + 15 - p * 3.5);
    // the serpent: from the rear torso, up over the back (risen) to its head, slithering; its head aims, lunges and coils
    const rise = S.serpentRise == null ? 0.3 : S.serpentRise, coil = S.serpentCoil || 0, stk = S.serpentStrike || 0, n = R.serpN, b0 = R.serp[0];
    set3(b0, R.hips[0] - 9, 0, R.hips[2] + 2);
    let tf = R.hips[0] - 16 + 10 * rise - 8 * coil, ts = 0, th = hb + 10 + 32 * rise - 10 * coil;
    if (S.serpentAim) { const sgn = (R.psi >= 0 ? 1 : -1), ax = S.serpentAim.x / u * sgn, ay = S.serpentAim.y / u, af = ax, ah = -ay;   // (the aim, px from the feet, into model f / h)
      const dx = af - tf, dh = ah - th, dd = hypot(dx, dh) || 1, reach = min(dd, 22 + 18 * stk) * stk; tf += dx / dd * reach; th += dh / dd * reach; tf += (af - tf) * 0.08; }
    // (an S: back and down from the rump, a long loop behind, then up and forward over the back to the head; the slither travels along it)
    const c1f = R.hips[0] - 34 - 4 * coil, c1h = R.hips[2] - 12 + 4 * coil, c2f = tf - 26 + 12 * coil, c2h = th + 6 - 6 * coil;
    for (let i = 0; i < n; i++) { const v = i / (n - 1), w = 1 - v, f = w * w * w * b0[0] + 3 * w * w * v * c1f + 3 * w * v * v * c2f + v * v * v * tf, hh = w * w * w * b0[2] + 3 * w * w * v * c1h + 3 * w * v * v * c2h + v * v * v * th;
      const wv = sin(v * 7.5 - t * 3.2) * (2.6 + 4 * v) * (1 - 0.6 * stk) + coil * sin(v * 12 + t) * 4, P = R.serp[i]; set3(P, f + coil * cos(v * 9) * 3 + sin(v * 6 - t * 2.4) * 2 * (1 - stk), wv, hh + sin(v * 5 - t * 2.1) * 1.8 * (1 - stk)); }
    return R; }
  /* a rig point to screen px from the ground point (X, Y): the cel camera (02f2), so the stand-in and its anchors agree */
  function proj(R, p, u, out) { const sy0 = sin(R.psi), cy0 = cos(R.psi), wx = p[0] * sy0 + p[1] * cy0, wy = -p[0] * cy0 + p[1] * sy0; out.x = wx * u; out.y = -(p[2] * CP + wy * SP) * u; out.z = wy * CP - p[2] * SP; return out; }
  const ANAME = { mouth: 'mouth', heart: 'heart', crown: 'crown', maneTop: 'maneTop' };
  function rigAnchor(S, name, size, out) { const R = rig(S, size), u = size / 110; let p = null;
    if (ANAME[name]) p = R[ANAME[name]]; else if (name === 'serpentMouth') p = R.serp[R.serpN - 1]; else if (name === 'hornL') p = R.hornM[0]; else if (name === 'hornR') p = R.hornM[1];
    else if (name === 'hornTipL') p = R.hornT[0]; else if (name === 'hornTipR') p = R.hornT[1]; else if (name === 'clawFL') p = R.claw[0]; else if (name === 'clawFR') p = R.claw[1]; else if (name === 'clawBL') p = R.claw[2]; else if (name === 'clawBR') p = R.claw[3];
    else if (name.length === 6 && name.slice(0, 4) === 'wing') { const pi = +name[4], q = name[5] === 'R' ? 1 : 0; p = R.wingR[pi * 2 + q]; }
    if (!p) p = R.chest; return proj(R, p, u, out); }

  /* ================= the body drawn (AnimaArt.draw calls this for 'leo'): the GPU model when it can, else the cel stand-in ================= */
  const DRAWO = { inst: null };
  function drawBody(c, k, x, y, size, t, o) {
    o = o || {}; const a = o.inst && o.inst.miS ? o.inst : null, S = a ? a.miS : idlePose(k, t, size);
    if (a) { a.miSz = a.miSz > 0 ? a.miSz + (size - a.miSz) * 0.08 : size; size = a.miSz; }   // (the awakened size grows in, never pops)
    if (!a) { S.alpha = o.alpha == null ? 1 : o.alpha; S.face = o.flip ? -1 : 1; } else S.alpha = (o.alpha == null ? 1 : o.alpha);
    if (o.tile) S.tile = o.tile;
    const G = GLM(); if (G && glUsable()) { try { if (G.hd && !a) { if (G.drawAnima(c, k, x, y, size, t, o)) return true; } /* v721 HD: a menu's picture has a pose of its own; until he is made, the light stand-in below */ else if (G.draw(c, x, y, size, S)) return true; } catch (e) { warnOnce('MICH_GL.draw', e); } }
    if (typeof Anima3D !== 'undefined' && Anima3D.has('leo')) { DRAWO.inst = a; DRAWO.miS = S; DRAWO.alpha = S.alpha; DRAWO.fk = S.face; DRAWO.flip = S.face < 0; DRAWO.yaw = (S.face < 0 ? -1 : 1) * (PI / 2 - 0.62 * max(-1, min(1, S.yaw || 0)));
      DRAWO.tile = S.tile; DRAWO.blink = o.blink || 0; Anima3D.draw(c, 'leo', k, x, y, size, t, DRAWO); DRAWO.inst = null; DRAWO.miS = null; return true; }
    return false; }
  const WARN = new Set(); function warnOnce(w, e) { const kk = w + ':' + (e && e.message); if (WARN.has(kk) || WARN.size > 40) return; WARN.add(kk); try { console.warn('Michael ' + w + ': ' + (e && e.message)); } catch (e2) {} }

  function create(H) {
    const X = H.X, me = H.me, g = H.g, T = H.T, S = H.S;
    const NMv = () => (typeof self !== 'undefined' && self.NIDHOGG_MOVES) || null;
    const gpu = () => { try { const F = NMv(); return !!(F && F.FGFX && F.FGFX.usable()); } catch (e) { return false; } };
    const fgOpen = (c, pet) => { const F = NMv().FGFX; F.flush(c); return F.begin(c, pet || null); };
    const fgClose = c => { const F = NMv().FGFX; F.flush(c); F.begin(c, null); };
    const wn = (w, e) => warnOnce(w, e);
    const sf = X.sfx || {}, sfx = n => { try { if (sf[n]) sf[n](); } catch (e) {} };
    const note = (f, d, ty, v, f1, dl) => { try { if (sf.note) sf.note(f, d, ty, v, f1, dl); } catch (e) {} }, hiss = (d, v, f, dl) => { try { if (sf.hiss) sf.hiss(d, v, f, dl); } catch (e) {} };
    /* the voice: deep mechanical lion roars, a metallic serpent cry, electrical crackle, layered thunderclaps, wing deployment, turbine
       resonance, heavy claw impacts, brass and choir (05-sfx's notes and noise) */
    const SND = {
      roar(k) { k = k || 1; note(98, 0.9, 'sawtooth', 0.12 * k, 52); note(65, 1.1, 'sawtooth', 0.1 * k, 41, 0.04); note(147, 0.6, 'square', 0.03 * k, 82, 0.02); hiss(0.75, 0.2 * k, 520); hiss(0.4, 0.08 * k, 2600, 0.05); },
      cry() { note(740, 0.35, 'square', 0.035, 1180); note(1480, 0.25, 'triangle', 0.025, 990, 0.08); hiss(0.3, 0.06, 3400); },
      crackle(v) { hiss(0.08, 0.06 * (v || 1), 4200); hiss(0.05, 0.04 * (v || 1), 6000, 0.05); },
      clap(k) { k = k || 1; try { if (sf.thunder) sf.thunder(min(1, k)); else sfx('crash'); } catch (e) {} if (k > 0.9) note(41, 0.9, 'sine', 0.3 * k, 30); },
      wings() { sfx('whoosh'); note(220, 0.35, 'triangle', 0.05, 330); note(165, 0.4, 'sawtooth', 0.025, 247, 0.06); },
      turbine(u) { note(80 + 90 * (u || 0.5), 0.45, 'sawtooth', 0.03, 110 + 120 * (u || 0.5)); },
      claw() { sfx('thud'); note(150, 0.22, 'square', 0.07, 55); hiss(0.14, 0.1, 1800); },
      slash() { hiss(0.17, 0.13, 2600); note(1900, 0.14, 'sawtooth', 0.025, 520); },
      chargeUp(d) { note(70, d, 'sawtooth', 0.06, 260); hiss(d, 0.07, 900); note(140, d, 'square', 0.02, 420, 0.05); },
      rush() { hiss(0.5, 0.14, 1400); note(196, 0.45, 'sawtooth', 0.04, 98); },
      impact(k) { k = k || 1; sfx('crash'); note(55, 0.6, 'sine', 0.3 * k, 33); hiss(0.4, 0.16 * k, 700); },
      storm() { note(49, 1.2, 'sine', 0.14, 46); note(73.4, 1.0, 'sine', 0.05, 70, 0.1); },
      brass(f, d) { note(f, d, 'sawtooth', 0.05, f * 1.01); note(f * 1.5, d, 'sawtooth', 0.03, f * 1.5, 0.03); },
      choir(f, d) { note(f, d, 'sine', 0.06, f); note(f * 1.26, d, 'sine', 0.045, f * 1.26, 0.05); note(f * 1.5, d, 'triangle', 0.03, f * 1.5, 0.1); },
      chime() { try { if (sf.chime) sf.chime(1568, 0.4); } catch (e) {} },
    };
    const shk = (m, t) => { if (!rmo()) X.shake(m, t); };
    let RS = ((Math.random() * 2147483645) | 0) + 1; const rnd = () => (RS = RS * 16807 % 2147483647) / 2147483647;
    const kOf = a => max(1, min(3, a.k | 0)), LQ = () => (lowFx() ? 0.5 : 1);
    const pwr = a => H.P(a) * CFG.formK[kOf(a) - 1] * CFG.fight;
    const LST = []; let lstT = -1, lstN = -1; const list = () => { if (lstT !== g.t || lstN !== S.list.length) { lstT = g.t; lstN = S.list.length; LST.length = 0; for (const a of S.list) if (a.id === 'leo') LST.push(a); } return LST; };   // (once a frame, no new array)
    const sx = x => X.sx(x), sy = y => X.sy(y);
    const sizeT = a => { const aw = a.st === 'awaken' || a.miUlt; return ANIMA_SIZE[aw ? 3 : kOf(a)] * (aw ? 1.18 : 1) * BIG; };
    const LV = [], liv = () => { LV.length = 0; for (const m of X.mons) if (!m.dead && !m.under && !m.falling && !(m.fobj && m.forward)) LV.push(m); return LV; };
    const pullable = m => !m.boss && !m.still && !m.fobj && !m.under && !m.dead && !m.falling;
    const FX = MICH_FX.create({ X, g, T, sx, sy, lowFx, rmo, gpu, anchorW: (a, n, o) => anW(a, n, o) });
    let released = true;

    /* ---- Thunder blows, Divine Authority, the allied empowerment ---- */
    let OWN = 0; const BUFF = { t: -1, k: 0, dur: 0, n: 0, x: 0 };
    function thunder(a, m, d, o) { if (!m || m.dead || !(d > 0)) return 0; o = o || {}; const ab = a && a.mi; let k = CFG.k;
      if (ab && ab.cor) k *= 1 + CFG.da.thunder; if (inField(m)) k *= 1 + CFG.field;
      OWN++; let r = 0; try { r = H.hit(m, d * k, { el: 'spark', mi: 1, noCrit: o.noCrit || !!(a && a.miUlt) /* (the ultimate's hundreds of blows never stack crit hit-stops: its timeline is real time) */, big: o.big, kb: m.boss ? 0 : o.kb, stun: o.stun, noText: o.noText, dot: o.tick, noAggro: o.tick, flat: o.flat }) || 0; } finally { OWN--; }
      if (ab) ab.dealt += r; return r; }
    function gain(a, A, n) { const ab = a && a.mi; if (!ab || ab.da >= CFG.da.max || !(n > 0)) return; if (A) { const room = CFG.da.perCast - (A.pg || 0); n = min(n, room); if (n <= 0) return; A.pg = (A.pg || 0) + n; }
      ab.da = min(CFG.da.max, ab.da + n); ab.daT = 1; ab.gains = (ab.gains || 0) + n; SND.chime();
      if (ab.da >= CFG.da.max && !ab.cor) { ab.cor = true; ab.corT = 0; X.text(a.x, a.y - sizeT(a) * 0.95, 'Coronation', COL.pale, 15, { life: 1.4, max: 1.4 }); FX.ring(a.x, a.y, 3.2, { life: 0.8, sty: 2, k: 1.2 }); FX.flare(a.x, a.y, 2.2, 0.5, 2.2, 1); SND.roar(0.6); SND.brass(220, 0.8); } }
    function consume(a) { const ab = a && a.mi; if (!ab) return 0; const n = ab.da; ab.da = 0; ab.cor = false; return n; }
    function setBuff(a, k, dur) { BUFF.t = g.t + dur; BUFF.k = k; BUFF.dur = dur; BUFF.n++; BUFF.x = 1; X.text(me.x, me.y - 1.5, 'Empowered', COL.pale, 13, { life: 1.1, max: 1.1 }); FX.ring(me.x, me.y, 1.4, { life: 0.5, sty: 0, k: 0.9 }); }
    const buffOn = () => BUFF.t > g.t;
    function crowd(x, y, reach, rr) { const tg = H.near(x, y, reach); if (!tg.length) return null; let best = null, bn = -1;
      for (const m of tg) { let n = 0; for (const q of tg) if (hypot(q.x - m.x, q.y - m.y) < rr) n += q.boss ? 2.5 : 1; if (n > bn) { bn = n; best = m; } }
      let cx = 0, cy = 0, c = 0, boss = false; for (const q of tg) if (hypot(q.x - best.x, q.y - best.y) < rr) { cx += q.x; cy += q.y; c++; if (q.boss) boss = true; }
      return { x: cx / c, y: cy / c, n: c, m: best, boss, all: tg.length }; }

    /* ---- the storms (Crown of Storms fields; pooled, at most CFG.storm.max) ---- */
    const STORMS = [], SPOOL = []; let SID = 1;
    function inField(m) { for (const s of STORMS) if (!s.done && s.t > CFG.storm.form && hypot(m.x - s.x, m.y - s.y) < s.R + m.r) return true; return false; }

    /* ---- the ultimate (20gb) ---- */
    let UL = null;
    const H2 = Object.assign({}, H, { FX, CFG, COL, SND, thunder, gain, consume, setBuff, pwr, kOf, sizeT, liv, crowd, gpu, fgOpen, fgClose, sfx, note, hiss, shk, rmo, lowFx, LQ, rnd,
      stOf: a => stOf(a), anW: (a, n, o) => anW(a, n, o), drive: (a, dt, x, y, v, o) => drive(a, dt, x, y, v, o), faceTo: (a, x, y, dt, r) => faceTo(a, x, y, dt, r), storms: () => STORMS, stormEnd: s => stormFin(s),
      BUFF, W2S: (x, y, z) => FX.W2S(x, y, z), pullable });
    try { if (typeof MICH_ULT !== 'undefined') { UL = MICH_ULT.create(H2); if (UL && UL.warm) setTimeout(() => { try { UL.warm(); } catch (e) {} }, 400); } } catch (e) { UL = null; wn('ult create', e); }
    const ulOn = () => { try { return !!(UL && UL.active()); } catch (e) { return false; } };

    /* ================= state ================= */
    const TGT = { x: 0, y: 0 };
    const DEF = { crouch: 0, lean: 0, pitch: 0, roll: 0, jaw: 0.06, roar: 0, slashL: 0, slashR: 0, plant: 0, mane: 'rest', maneK: 0, horn: 0.15, hornU: 0, w0: 0.6, w1: 0.57, w2: 0.52, w3: 0.56, beat: 0.3, sweep: 0, kick: 0,
      turbine: 0.25, cLift: 0, cExp: 0, cSplit: 0, cSpin: 1, heart: 0.35, hOpen: 0, sRise: 0.38, sStrike: 0, sJaw: 0.1, sCoil: 0.2, charge: 0.1, flash: 0, away: 0 };
    function stOf(a) {
      if (!a.mi) { const ab = a.mi = { act: null, last: null, last2: null, casts: {}, ready: false, en: -1, beats: {}, clock: 0, fightT: 0, gap: 0.4, body: { x: a.x, y: a.y, r: 0.45, mv: 0 },
          vx: 0, vy: 0, sp: 0, hd: a.side < 0 ? 0 : PI, face: a.side < 0 ? 1 : -1, yaw: 0.2, trS: 0, hd0: null, z: 0, vz: 0, land: 0, ph: rnd() * 6, wph: rnd() * 6,
          T: Object.assign({}, DEF), C: Object.assign({}, DEF), hAim: { x: 0, y: 0, z: 0, on: 0 }, sAim: { x: 0, y: 0, z: 0, on: 0 }, lookT: 1, look: { x: 0, y: 0 }, sLookT: 0.5, sLook: { x: 0, y: 0, z: 0 },
          da: 0, cor: false, corT: 0, daT: 0, dealt: 0, gains: 0, assemble: 1, dissolve: 0, pl: null, kick: 0, roarK: 0, sparkT: 0, fin5: 0, step: 0 };
        a.miS = newPose(); ab.C.mane = 'rest'; }
      return a.mi; }
    /* ---- the world points the effects attach to (the model's anchors, else the stand-in rig's) ---- */
    const AO = { x: 0, y: 0, z: 0 };
    function anW(a, name, out) { const ab = a && a.mi; if (!ab || !a.miS) return false; const Tz = T(), size = (a.miSz > 0 ? a.miSz : Tz * sizeT(a)), Sx = a.miS; let ok = false; const G = GLM();
      if (G && glUsable() && G.anchor) { try { ok = !!G.anchor(name, size, Sx, AO); } catch (e) { ok = false; } }
      if (!ok) rigAnchor(Sx, name, size, AO);
      out.x = a.x + AO.x / Tz; out.y = a.y; out.z = max(0, -AO.y / Tz + 0.02 + (a.dropZ || 0)); return true; }   // (v614: the body is drawn 0.02 tile (+ any drop) above its ground point: the anchors sit on it exactly)
    const AW = { x: 0, y: 0, z: 0 }, AW2 = { x: 0, y: 0, z: 0 };

    /* ================= locomotion: a quadruped on the floor ================= */
    /* toward a world point: accelerate (acc) and brake in time (dec), turn at a lion's rate; walls hold it (the game's mover). Returns the distance */
    function drive(a, dt, tx, ty, vmax, o) { const ab = a.mi; if (!(dt > 0)) return 0; o = o || 0; const dx = tx - a.x, dy = ty - a.y, d = hypot(dx, dy), acc = o.acc || CFG.move.acc, dec = o.dec || CFG.move.dec, stop = o.stop || 0.05;
      const want = d > stop ? min(vmax, sqrt(2 * dec * max(0, d - stop))) : 0, wx = d > 1e-4 ? dx / d * want : 0, wy = d > 1e-4 ? dy / d * want : 0;
      let ddx = wx - ab.vx, ddy = wy - ab.vy; const dl = hypot(ddx, ddy), lim = (want >= ab.sp ? acc : dec) * dt; if (dl > lim) { ddx *= lim / dl; ddy *= lim / dl; }
      ab.vx += ddx; ab.vy += ddy; step(a, dt); return d; }
    function brake(a, dt, dec) { const ab = a.mi, sp = hypot(ab.vx, ab.vy); if (sp > 1e-4) { const k = max(0, sp - (dec || CFG.move.dec) * dt) / sp; ab.vx *= k; ab.vy *= k; } step(a, dt); }
    function step(a, dt) { const ab = a.mi, B = ab.body; B.x = a.x; B.y = a.y; const mx = ab.vx * dt, my = ab.vy * dt; let hit = false;
      if (abs(mx) + abs(my) > 1e-6) { try { hit = X.moveEnt ? X.moveEnt(B, mx, my, 0) : (B.x += mx, B.y += my, false); } catch (e) { B.x += mx; B.y += my; } }
      if (hit) { const rvx = (B.x - a.x) / dt, rvy = (B.y - a.y) / dt; ab.vx = lerp(ab.vx, rvx, 0.8); ab.vy = lerp(ab.vy, rvy, 0.8); }
      a.x = B.x; a.y = B.y; ab.sp = hypot(ab.vx, ab.vy); return hit; }
    /* the heading turns toward the velocity (or a look point when standing), never faster than a lion can turn */
    function heading(a, dt) { const ab = a.mi; let want = ab.hd; if (ab.sp > 0.45) want = atan2(ab.vy, ab.vx); else if (ab.faceAt) want = atan2(ab.faceAt.y - a.y, ab.faceAt.x - a.x);
      const rate = ab.turnK || CFG.move.turn, d = angD(want, ab.hd), mxd = rate * dt; ab.hd += max(-mxd, min(mxd, d)); ab.trS += ((dt > 0 ? max(-6, min(6, max(-mxd, min(mxd, d)) / dt)) : 0) - ab.trS) * ex(8, dt);
      const c = cos(ab.hd); if (c > 0.2) ab.face = 1; else if (c < -0.2) ab.face = -1; ab.yaw += (max(-1, min(1, sin(ab.hd) * 0.9)) * 0.85 + 0.2 - ab.yaw) * ex(5, dt); ab.faceAt = null; ab.turnK = 0; }
    function faceTo(a, x, y, dt, rate) { const ab = a.mi, F = ab.fa || (ab.fa = { x: 0, y: 0 }); F.x = x; F.y = y; ab.faceAt = F; if (rate) ab.turnK = rate; void dt; }
    /* a spot by the pet: its own side, behind or beside (never in front, where its body would cover the pet), clear of it, in the view */
    function clampSpot(a, tx, ty, whole) { const K = CFG.move.keep;
      try { const W = X.W ? X.W() : 0, Hh = X.H ? X.H() : 0, s0 = sx(me.x), kx = sx(me.x + 1) - s0, y0 = sy(me.y), ky = sy(me.y + 1) - y0;
        if (W > 0 && Hh > 0 && kx > 1 && ky > 1) { let xl = me.x + (W * 0.16 - s0) / kx, xr = me.x + (W * 0.84 - s0) / kx, yt = me.y + (Hh * 0.2 + sizeT(a) * 0.6 * kx - y0) / ky; const yb = me.y + (Hh * 0.78 - y0) / ky;
          // (v614) the real body's extents (MICH_GL.bounds: wings, horns, the serpent's rise): the whole of it kept in the view
          const G = GLM(), bb = whole && G && glUsable() && a.miS && a.miS._mi && G.bounds ? (() => { try { return G.bounds(a.miSz > 0 ? a.miSz : kx * sizeT(a), a.miS); } catch (e) { return null; } })() : null;
          if (bb && isFinite(bb.x0) && isFinite(bb.y0)) { const xl2 = me.x + (W * 0.02 - bb.x0 - s0) / kx, xr2 = me.x + (W * 0.98 - bb.x1 - s0) / kx; if (xl2 < xr2) { xl = xl2; xr = xr2; } yt = me.y + (Hh * 0.08 - bb.y0 - y0) / ky; }   // (between powers only: a charge or a leap goes where it must)
          if (xl < xr) tx = max(xl, min(xr, tx)); if (yt < yb) ty = max(yt, min(yb, ty)); } } catch (e) {}
      const ox = (tx - me.x) / 1.1, dy = ty - me.y, oy = dy / 0.8 * (dy > 0 ? 1.6 : 1), d = hypot(ox, oy); if (d < K) { if (d > 0.05) { const k = K / d; tx = me.x + (tx - me.x) * k; ty = me.y + dy * k; } else { tx = me.x + (a.side || -1) * K; } }
      TGT.x = tx; TGT.y = ty; return TGT; }
    function guard(a, dt) {
      const ab = a.mi, dp = hypot(me.x - a.x, me.y - a.y); ab.gcT = (ab.gcT || 0) - dt; if (ab.gcT <= 0) { ab.gcT = 0.5; ab.gc = crowd(me.x, me.y, 9, 2.8); } const c = ab.gc;
      if (dp > 15) { const p = X.walkPoint(me.x + (a.side || -1) * 2.6, me.y - 1.4, { r: 0.45, mv: 0, x: me.x, y: me.y }); a.x = p.x; a.y = p.y; ab.vx = ab.vy = 0; FX.sparks(a.x, a.y, 0.5, 10, 4, 3); FX.strike(a.x, a.y, { life: 0.3 }); return; }
      let P = ab.pl; if (!P || P.t >= P.dur) { P = ab.pl = ab.pl || {}; P.t = 0; P.dur = 4.5 + rnd() * 3.5;   /* (v624 WK: fewer, longer repositioning walks; was 2.6..5.2 s) */ let sd = c ? (me.x >= c.x ? 1 : -1) : (a.side || -1); try { const W = X.W ? X.W() : 0, xs = sx(me.x); if (W > 0) { if (xs < W * 0.34) sd = 1; else if (xs > W * 0.66) sd = -1; } } catch (e) {}
        P.sd = sd; P.th = -PI / 2 + sd * (0.55 + rnd() * 0.75); P.R = lerp(CFG.move.R0, CFG.move.R1, rnd()); }
      if (dt > 0 && ab.pmx != null) { ab.pvx = lerp(ab.pvx || 0, (me.x - ab.pmx) / dt, ex(4, dt)); ab.pvy = lerp(ab.pvy || 0, (me.y - ab.pmy) / dt, ex(4, dt)); } ab.pmx = me.x; ab.pmy = me.y; const psp = min(12, hypot(ab.pvx || 0, ab.pvy || 0));
      P.t += dt; const lead = cl((psp - 0.8) / 2) * 0.6, tx0 = me.x + cos(P.th) * P.R * 1.1 + (ab.pvx || 0) * lead, ty0 = me.y + sin(P.th) * P.R * 0.75 + (ab.pvy || 0) * lead;
      clampSpot(a, tx0, ty0, true); const vmax = max(CFG.move.cruise, psp * 1.15 + 0.6 * max(0, dp - 4)) * (dp > 7 ? 1.8 : 1);
      /* (v624 WK) a small correction is not worth a step: it stays planted until its spot is a real walk away (no little darting hops) */
      { const dd = hypot(TGT.x - a.x, TGT.y - a.y); if (ab.sp < 0.15 && dd < 1.1 && psp < 0.8) { TGT.x = a.x; TGT.y = a.y; } }
      const d = drive(a, dt, TGT.x, TGT.y, vmax, { stop: 0.35 });
      // standing: it faces the nearest enemy (or the way the pet looks); the head and the serpent find their own targets
      if (d < 0.5 && ab.sp < 0.6) { const f = ab.lk; if (f && !f.dead) faceTo(a, f.x, f.y, dt, 2.2); }   // (the nearest enemy, as the head's look found it)
      // an enemy telegraph over it: it braces, the larger mane blades interlocking into their defensive formation (look only: summons take no damage)
      ab.dfT = (ab.dfT || 0) - dt; if (ab.dfT <= 0) { ab.dfT = 0.25; ab.df = 0; for (const z of X.zones) if (z.own === 'enemy' && z.r && hypot(z.x - a.x, z.y - a.y) < z.r + 0.6) { ab.df = 1; break; } }
      if (ab.df) { ab.T.mane = 'defend'; ab.T.maneK = 1; ab.T.crouch = 0.3; ab.T.w0 = ab.T.w1 = 0.42; ab.T.sweep = -0.3; }
      // the pet walked into it: it steps aside (never stays over the pet)
      { const ox = (a.x - me.x) / 1.1, dy = a.y - me.y, oy = dy / 0.8 * (dy > 0 ? 1.6 : 1), dd = hypot(ox, oy); if (dd < CFG.move.keep * 0.85 && dt > 0) { const k = (CFG.move.keep * 0.85 - dd) * min(1, dt * 8), nx = dd > 0.05 ? ox / dd : (P.sd || 1), ny = dd > 0.05 ? oy / dd : -0.5; ab.vx += nx * k * 2.6; ab.vy += ny * k * 1.8; } }   /* (v624 WK: a step aside, not a shove; was x6 / x4) */
    }

    /* ================= the mind: no cooldowns; it reads distance, grouping, the field, its authority and the pet ================= */
    const durOf = (kind, k) => kind === 'claw' ? CFG.claw.crouch + 0.4 + CFG.claw.n[k - 1] * CFG.claw.gap + (k >= 3 ? 0.6 : 0.3) + CFG.claw.rec : kind === 'roar' ? CFG.roar.plant + CFG.roar.n[k - 1] * CFG.roar.gap + 0.6 + CFG.roar.rec
      : kind === 'charge' ? CFG.charge.wind + CFG.charge.n[k - 1] * 1.0 + (k >= 3 ? 1.3 : 0) + CFG.charge.rec : CFG.storm.cast + 0.2;
    function choose(a) {
      const ab = a.mi, k = kOf(a), life = a.life, foes = H.near(a.x, a.y, 11), opts = []; if (!foes.length) return null;
      const fit = kd => life > durOf(kd, k) * 0.5, near = foes[0], dn = hypot(near.x - a.x, near.y - a.y), around = H.near(a.x, a.y, 3.6).length, aroundPet = H.near(me.x, me.y, 4.5).length;
      const c = crowd(a.x, a.y, 10, 2.8), boss = foes.find(m => m.boss), cor = ab.cor, maxS = CFG.storm.max[k - 1];
      const covered = c ? STORMS.some(s => !s.done && hypot(s.x - c.x, s.y - c.y) < s.R * 0.8 && s.t < s.dur - 1.2) : false, nS = STORMS.filter(s => !s.done).length;
      let inF = 0; for (const m of foes) if (inField(m)) inF++;
      if (fit('claw')) opts.push({ kind: 'claw', s: (dn < 3.4 ? 0.85 : dn < 5.5 ? 0.35 : 0.05) + (boss && hypot(boss.x - a.x, boss.y - a.y) < 4 ? 0.3 : 0) + (inField(near) ? 0.2 : 0) + (cor ? 0.12 : 0) });
      if (fit('roar')) opts.push({ kind: 'roar', s: 0.12 + 0.13 * min(6, around) + (around >= 3 ? 0.25 : 0) + (around >= 4 ? 0.2 : 0) + (!buffOn() && aroundPet >= 1 ? 0.3 : 0) - (buffOn() && BUFF.t - g.t > 3.5 ? 0.25 : 0) + (inF >= 2 && around >= 2 ? 0.15 : 0) + (cor ? 0.1 : 0) });
      if (fit('charge')) opts.push({ kind: 'charge', s: (dn > 4.5 ? 0.8 : dn > 3 ? 0.35 : 0.08) + (foes.length >= 3 ? 0.08 : 0) + (inF ? 0.15 : 0) + (cor ? 0.2 : 0) - (c && c.n >= 4 && !covered && nS < maxS ? 0.3 : 0) });   // (a tight pack far off is the storm's)
      if (c && c.n >= 3 && fit('storm')) opts.push({ kind: 'storm', s: (covered ? 0.05 : 0.45 + 0.07 * min(6, c.n) - (around >= 4 ? 0.25 : 0)) + (cor && !covered ? 0.2 : 0) - (nS >= maxS ? 0.35 : 0) - (boss && c.n < 4 ? 0.1 : 0) });
      else if (boss && !covered && nS < maxS && fit('storm')) opts.push({ kind: 'storm', s: 0.32 });
      for (const q of opts) { if (q.kind === ab.last) q.s *= 0.6; else if (q.kind === ab.last2) q.s *= 0.85; if (!ab.casts[q.kind]) q.s += 0.1; q.s += rnd() * 0.15; }
      if (!opts.length) return null; opts.sort((p, q) => q.s - p.s); ab.opts = opts; return opts[0]; }

    /* ================= the powers ================= */
    let AID = 1; const DB = []; for (let i = 0; i < 14; i++) DB.push({ on: 0, a: null, x: 0, y: 0, vx: 0, vy: 0, t: 0, life: 0, R: 0, dmg: 0, id: 0, A: null });   // (the claw blades' damage, pooled)
    function start(a, kind, tg) {
      const ab = a.mi, k = kOf(a); ab.act = { kind, t: 0, k, pg: 0, id: AID++, hitAny: 0 }; const A = ab.act; ab.last2 = ab.last; ab.last = kind; ab.casts[kind] = (ab.casts[kind] || 0) + 1; ab.pl = null;
      const foes = H.near(a.x, a.y, 11), c = crowd(a.x, a.y, 10, 2.8);
      if (kind === 'claw') { const C = CFG.claw, m = tg || foes.find(q => q.boss && hypot(q.x - a.x, q.y - a.y) < 5) || foes[0]; A.m = m; A.n = C.n[k - 1]; A.tx = m ? m.x : a.x + ab.face * 2; A.ty = m ? m.y : a.y; A.ph = 0; A.lt = 0; A.sl = -1; A.fin = -1; A.serp = 0; A.cross = 0; A.hitS = 0; SND.crackle(1.5); }
      else if (kind === 'roar') { A.n = CFG.roar.n[k - 1]; A.W = []; A.wv = -1; A.det = 0; A.buff = 0; A.hitN = 0; SND.turbine(0.6); }
      else if (kind === 'charge') { A.n = CFG.charge.n[k - 1]; A.i = -1; A.ph = 'wind'; A.pt = 0; A.leap = 0; A.cid = 0; A.sweep = 0; SND.chargeUp(CFG.charge.wind + 0.2); nextCharge(a, A, foes); }
      else if (kind === 'storm') { const C = CFG.storm; A.cx = tg ? tg.x : c ? c.x : a.x + ab.face * 3; A.cy = tg ? tg.y : c ? c.y : a.y; A.spawned = 0; A.end = C.cast; SND.storm(); SND.turbine(0.9);
        const lim = C.max[k - 1], act = STORMS.filter(s => !s.done); if (act.length >= lim) { let old = act[0]; for (const s of act) if (s.t / s.dur > old.t / old.dur) old = s; if (old.t < old.dur - C.conv) old.t = old.dur - C.conv; } }
    }
    function endAct(a) { const ab = a.mi; if (!ab || !ab.act) return; ab.act = null; ab.gap = 0.18 + rnd() * 0.22; ab.z = max(0, ab.z); }
    function interrupt(a) { const ab = a && a.mi; if (!ab || !ab.act) return; const A = ab.act; ab.act = null; ab.gap = 0.2; if (A.kind === 'storm' && !A.spawned && A.t > CFG.storm.cast * 0.4) spawnStorm(a, A); }
    function act(a, dt) { const ab = a.mi, A = ab.act, t0 = A.t; A.t += dt; const t = A.t, cross = x => t0 < x && t >= x;
      if (A.kind === 'claw') clawStep(a, A, t0, t, dt, cross); else if (A.kind === 'roar') roarStep(a, A, t0, t, dt, cross); else if (A.kind === 'charge') chargeStep(a, A, t0, t, dt, cross); else if (A.kind === 'storm') stormCast(a, A, t0, t, dt, cross);
      if (ab.act === A && A.end != null && t >= A.end) endAct(a); }

    /* ---- Thunder Claw ---- */
    function clawStep(a, A, t0, t, dt, cross) {
      const ab = a.mi, C = CFG.claw, P0 = pwr(a), k = A.k, T2 = ab.T, cor = ab.cor;
      if (A.m && !A.m.dead) { A.tx = A.m.x; A.ty = A.m.y; }
      const dx = A.tx - a.x, dy = A.ty - a.y, dd = hypot(dx, dy) || 1, ux = dx / dd, uy = dy / dd, rr = (A.m ? A.m.r : 0.4) + 1.05;
      T2.mane = 'charge'; T2.maneK = 0.6; T2.horn = 0.55; T2.heart = 0.7; T2.charge = 0.45; T2.turbine = 0.55; ab.hAim.on = 1; ab.hAim.x = A.tx; ab.hAim.y = A.ty; ab.hAim.z = 0.6; ab.sAim.on = 1; ab.sAim.x = A.tx; ab.sAim.y = A.ty; ab.sAim.z = 0.8;
      if (A.ph === 0) { brake(a, dt, 20); faceTo(a, A.tx, A.ty, dt, 7); T2.crouch = 0.7 * sstep(0, C.crouch * 0.6, t); T2.lean = -0.12; T2.w0 = T2.w1 = 0.6 + 0.16 * sstep(0, C.crouch, t); T2.w2 = T2.w3 = 0.6; T2.beat = 0.15; T2.sCoil = 0.6; T2.charge = 0.8;
        if (cross(0.05)) SND.crackle(1); if (t >= C.crouch) { A.ph = 1; A.lt = 0; A.sx = a.x; A.sy = a.y; } return; }
      if (A.ph === 1) { A.lt += dt; const gx = A.tx - ux * rr, gy = A.ty - uy * rr, d = drive(a, dt, gx, gy, 9.5, { acc: 40, dec: 30, stop: 0.08 }); T2.crouch = 0.35; T2.lean = 0.35; T2.sweep = -0.5; T2.w0 = T2.w1 = 0.42; T2.w2 = T2.w3 = 0.38; T2.kick = 0.6; T2.beat = 0; T2.slashL = 0.15; T2.slashR = 0.1; T2.charge = 0.7;
        if (d < 0.25 || A.lt > C.lungeMax) { A.ph = 2; A.t0 = t; SND.claw(); } return; }
      // the slashes: alternating forelegs; each one winds up, strikes (its damage window) and recovers, the body following it
      const ts = t - A.t0, i = floor(ts / C.gap), u = (ts - i * C.gap) / C.gap;
      faceTo(a, A.tx, A.ty, dt, 9); drive(a, dt, A.tx - ux * rr, A.ty - uy * rr, 1.6, { acc: 12, stop: 0.1 });
      if (i < A.n) { const L = i % 2 === 0, ph = sstep(0, 0.32, u) * (1 - sstep(0.62, 1, u)), str = sstep(0.28, 0.48, u);
        if (L) T2.slashL = 0.25 + 0.75 * str * (1 - sstep(0.7, 1, u)); else T2.slashR = 0.25 + 0.75 * str * (1 - sstep(0.7, 1, u));
        T2.crouch = 0.25 + 0.15 * ph; T2.lean = 0.25 + 0.35 * str - 0.25 * (1 - str) * ph; T2.roll = (L ? -1 : 1) * 0.18 * ph; T2.pitch = -0.08 * ph + 0.1 * str; const wu = ph * (1 - str); T2.beat = 0.1; T2.w0 = T2.w1 = 0.58 + 0.2 * wu - 0.1 * str; T2.w2 = T2.w3 = 0.55 + 0.12 * wu; T2.sweep = 0.2 * wu - 0.3 * str; T2.kick = str * (1 - sstep(0.62, 0.95, u)); T2.maneK = 0.7 + 0.3 * str; T2.jaw = 0.2 + 0.4 * str;
        if (A.sl !== i && u >= 0.45) { A.sl = i; slash(a, A, i, L, P0, ux, uy, i === A.n - 1); } }
      else { const tf = ts - A.n * C.gap; T2.crouch = 0.3; T2.lean = 0.1; T2.slashL = T2.slashR = 0;
        // the finisher: L4 the serpent lashes round Michael's side, L7 it strikes in sync, then the crossed explosion
        if (k >= 2) { const st = bump(tf, 0, C.serp.t, C.serp.t + 0.12, C.serp.t + 0.4); T2.sStrike = st; T2.sJaw = 0.3 + 0.7 * st; T2.sRise = 0.7; T2.sCoil = 0.1;
          if (!A.serp && tf >= C.serp.t) { A.serp = 1; serpentHit(a, A, P0, cor); } }
        if (k >= 3 && !A.cross && tf >= C.cross.t) { A.cross = 1; crossBlast(a, A, P0, cor); }
        if (A.end == null) A.end = t - tf + (k >= 3 ? C.cross.t + 0.25 : k >= 2 ? C.serp.t + 0.25 : 0.1) + C.rec; }
    }
    function slash(a, A, i, L, P0, ux, uy, last) { const ab = a.mi, C = CFG.claw, k = A.k, an = atan2(uy, ux), cor = ab.cor; let n = 0;
      anW(a, L ? 'clawFL' : 'clawFR', AW); const ox = a.x + ux * 0.8, oy = a.y + uy * 0.8;
      for (const m of liv()) { const ddx = m.x - a.x, ddy = m.y - a.y, d = hypot(ddx, ddy); if (d > C.R + m.r + 0.4) continue; const da = abs(angD(atan2(ddy, ddx), an)); if (da > C.arc && d > m.r + 0.5) continue;
        thunder(a, m, P0 * C.dmg * (last ? C.fin : 1), { kb: last ? 2.5 : 1, big: last }); n++; FX.sparks(m.x, m.y, 0.6, 5, 4, 2.6); }
      // the blade of lightning that travels on (its own damage, once a monster), and its picture with the same motion
      const b = DB.find(q => !q.on) || DB[0]; b.on = 1; b.a = a; b.A = A; b.x = ox; b.y = oy; b.vx = ux * C.blade.spd; b.vy = uy * C.blade.spd; b.t = 0; b.life = C.blade.life; b.R = C.blade.R; b.dmg = P0 * C.blade.dmg; b.id = AID++;
      FX.blade(ox, oy, 0.7, an, { R: 1.4 + 0.1 * k, span: 2.3, th: 0.17 + (last ? 0.06 : 0), dir: L ? -1 : 1, vx: b.vx, vy: b.vy, life: C.blade.life + 0.06, k: last ? 1.3 : 1 });
      FX.bolt(AW.x, AW.y, AW.z, ox + ux * 0.6, oy + uy * 0.6, 0.5, { life: 0.16, w: 0.04, br: 2, sty: 3 }); FX.sparks(AW.x, AW.y, AW.z, 6, 3.5, 2.5);
      if (!gpu()) X.slash(ox, oy - 0.4, an, 1.8, COL.gold);
      SND.slash(); if (n) { A.hitAny = 1; shk(last ? 5 : 2.5, 0.12); g.hitStop = max(g.hitStop || 0, last ? 0.045 : 0.02); }
      if (n && !A.hitS) { A.hitS = 1; gain(a, A, 1); }
      if (last) { const m = A.m && !A.m.dead ? A.m : null, ix = m ? m.x : ox + ux, iy = m ? m.y : oy + uy; FX.ring(ix, iy, cor ? 2.4 : 1.6, { life: 0.5, sty: 0, k: 1 }); FX.fract(ix, iy, cor ? 2.2 : 1.6, { life: 1.1 }); FX.flare(ix, iy, 0.5, 0.25, 1.2, 1);
        if (k === 1) chainFrom(a, A, m, ix, iy, C.chain[0] + (cor ? CFG.da.chain : 0), P0 * C.chainD);
        if (cor) { for (const q of liv()) if (hypot(q.x - ix, q.y - iy) < C.cor.R * CFG.da.wave + q.r) thunder(a, q, P0 * C.cor.dmg, { kb: 2 }); FX.ring(ix, iy, C.cor.R * CFG.da.wave, { life: 0.6, sty: 2, k: 1.2 }); } } }
    /* chain lightning: from a struck monster to the nearest unstruck ones in reach (a real target each hop); the bolts follow them */
    const CH = new Set();
    function chainFrom(a, A, m0, x0, y0, n, dmg) { CH.clear(); let from = m0, fx = x0, fy = y0, hitN = 0; if (m0) CH.add(m0);
      for (let j = 0; j < n; j++) { let best = null, bd = CFG.claw.chainR; for (const q of liv()) { if (CH.has(q)) continue; const d = hypot(q.x - fx, q.y - fy); if (d < bd) { bd = d; best = q; } } if (!best) break;
        CH.add(best); const dl = j * 0.06, f2 = from, b2 = best; X.after(dl, () => { if (b2.dead) return; if (f2 && !f2.dead) FX.chain(f2, b2, { life: 0.3, w: 0.045, br: 3, sty: 1 }); else FX.bolt(fx, fy, 0.5, b2.x, b2.y, b2.r || 0.5, { life: 0.3, w: 0.045, br: 3, sty: 1 }); thunder(a, b2, dmg * pow(0.88, j), { kb: 0.5, stun: 0.15 }); FX.sparks(b2.x, b2.y, 0.6, 4, 3, 2.5); SND.crackle(0.8); });
        from = best; fx = best.x; fy = best.y; hitN++; }
      if (hitN && A) { A.hitAny = 1; if (!A.chainG) { A.chainG = 1; gain(a, A, 1); } } return hitN; }
    function serpentHit(a, A, P0, cor) { const C = CFG.claw, m = A.m && !A.m.dead ? A.m : H.near(a.x, a.y, 4)[0]; anW(a, 'serpentMouth', AW); const k = A.k, d0 = P0 * C.serp.dmg * (cor ? CFG.da.serp : 1);
      if (!m) { FX.sparks(AW.x, AW.y, AW.z, 8, 4, 2); return; }
      let n = 0; for (const q of liv()) if (hypot(q.x - m.x, q.y - m.y) < C.serp.R + q.r) { thunder(a, q, d0 * (q === m ? 1 : 0.6), { kb: 2, big: q === m }); n++; }
      FX.chain({ a, an: 'serpentMouth' }, m, { life: 0.32, w: 0.07, br: 5 }); FX.flare(m.x, m.y, 0.6, 0.3, 1.4, 1.1); FX.sparks(m.x, m.y, 0.6, 10, 5, 3); SND.cry(); SND.crackle(1.2); shk(4, 0.15);
      if (n) { A.hitAny = 1; if (!A.chainG) { A.chainG = 1; gain(a, A, 1); } }
      chainFrom(a, A, m, m.x, m.y, C.chain[k - 1] + (cor ? CFG.da.chain : 0), P0 * C.chainD * (cor ? CFG.da.serp : 1)); }
    function crossBlast(a, A, P0, cor) { const C = CFG.claw, m = A.m && !A.m.dead ? A.m : null, x = m ? m.x : a.x + a.mi.face * 1.6, y = m ? m.y : a.y, R = C.cross.R * (cor ? CFG.da.wave : 1); let n = 0;
      for (const q of liv()) { const d = hypot(q.x - x, q.y - y); if (d < R + q.r) { thunder(a, q, P0 * C.cross.dmg * (1 - 0.35 * cl(d / R)), { kb: 4, big: true }); n++; } }
      FX.blade(x, y, 0.6, PI / 4, { R: R * 0.8, span: 3.4, th: 0.26, dir: 1, life: 0.5, k: 1.4 }); FX.blade(x, y, 0.6, -PI / 4 + PI, { R: R * 0.8, span: 3.4, th: 0.26, dir: -1, life: 0.5, k: 1.4 });
      FX.ring(x, y, R, { life: 0.7, sty: 2, k: 1.3 }); FX.fract(x, y, R * 1.1, { life: 1.4, k: 1.2 }); FX.flare(x, y, 0.6, 0.35, 2.4, 1.3); FX.sparks(x, y, 0.5, 18, 6, 4); for (let j = 0; j < 4; j++) FX.bolt(x, y, 0.4, x + cos(j * PI / 2 + PI / 4) * R, y + sin(j * PI / 2 + PI / 4) * R * 0.8, 0.1, { life: 0.35, w: 0.06, br: 4, ground: true });
      SND.impact(1); SND.clap(0.8); shk(10, 0.35); FX.flash(0.12, '#FFF1C2'); g.hitStop = max(g.hitStop || 0, 0.06); if (n) A.hitAny = 1; }
    function bladeStep(dt) { for (const b of DB) { if (!b.on) continue; b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt; if (b.t >= b.life || !S.list.includes(b.a)) { b.on = 0; b.a = null; b.A = null; continue; }
        for (const m of liv()) { if (m.miB === b.id) continue; if (hypot(m.x - b.x, m.y - b.y) < b.R + m.r) { m.miB = b.id; thunder(b.a, m, b.dmg, { kb: 1 }); FX.sparks(m.x, m.y, 0.6, 3, 3, 2); if (b.A && !b.A.hitS) { b.A.hitS = 1; gain(b.a, b.A, 1); } } } } }

    /* ---- Heavenly Roar ---- */
    function roarStep(a, A, t0, t, dt, cross) {
      const ab = a.mi, C = CFG.roar, P0 = pwr(a), k = A.k, T2 = ab.T, cor = ab.cor, tr = C.plant, pl = sstep(0, 0.35, t);
      brake(a, dt, 22); const f = H.near(a.x, a.y, 9)[0]; if (f) faceTo(a, f.x, f.y, dt, 3);
      const rel = A.end != null ? sstep(A.end - C.rec, A.end, t) : 0, hold = (1 - rel);
      T2.plant = pl * hold; T2.crouch = (0.45 * sstep(0, tr * 0.7, t) - 0.25 * sstep(tr - 0.1, tr + 0.1, t)) * hold + 0.2 * hold; T2.mane = 'roar'; T2.maneK = sstep(0.05, tr * 0.8, t) * hold;
      T2.cExp = sstep(0.1, tr, t) * hold; T2.cSpin = 1 + 2 * sstep(0.1, tr, t) * hold; T2.horn = (0.4 + 0.6 * sstep(0.1, tr, t)) * hold; T2.heart = 0.5 + 0.5 * hold; T2.w0 = T2.w1 = 0.6 + 0.3 * hold; T2.w2 = 0.55 + 0.25 * hold; T2.w3 = 0.56 + 0.24 * hold;
      T2.sRise = 0.4 + 0.6 * sstep(0.1, tr, t) * hold; T2.turbine = 0.5 + 0.5 * hold; T2.charge = 0.3 + 0.6 * sstep(0.2, tr, t) * hold;
      const rk = sstep(tr - 0.12, tr, t) * (1 - sstep(tr + A.n * C.gap + 0.2, tr + A.n * C.gap + 0.6, t)); T2.jaw = 0.1 + 0.9 * rk; T2.roar = rk; T2.sJaw = rk; T2.pitch = -0.15 * rk; T2.beat = 0.5 * rk; ab.hAim.on = 0;
      if (cross(tr - 0.12)) { SND.roar(1); SND.cry(); }
      for (let i = 0; i < A.n; i++) if (cross(tr + i * C.gap)) { const R = C.R[k - 1] * (cor ? CFG.da.wave : 1); A.W.push({ t: 0, R, id: AID++, hit: 0 }); FX.ring(a.x, a.y, R, { life: R / C.spd + 0.12, sty: i ? 0 : 2, k: 1.05 - i * 0.1 });   // (the first wave a dimensional sphere and its floor ring; the rest floor rings: controlled, never a golden screen) FX.flare(a.x, a.y, 1.6, 0.25, 1.6, 0.8);
        SND.clap(i ? 0.6 : 1); shk(i ? 4 : 8, 0.25); if (!i) { FX.flash(0.14, '#FFF1C2'); X.light && X.light(a.x, a.y, 6, 0.4); }
        for (let j = 0; j < 4 * LQ(); j++) { const an = rnd() * TAU, rr = R * (0.5 + 0.5 * rnd()); FX.bolt(a.x + cos(an) * 0.6, a.y + sin(an) * 0.5, 0.3, a.x + cos(an) * rr, a.y + sin(an) * rr * 0.8, 0.05, { life: 0.3, w: 0.04, br: 3, ground: true }); } }
      // the waves: each front hits a monster once as it passes; a brief stagger (bosses resist: the game's own rule)
      for (const W of A.W) { W.t += dt; const r = min(W.R, W.t * C.spd); if (r >= W.R && W.t > W.R / C.spd + 0.05) continue;
        for (const m of liv()) { if (m.miW === W.id) continue; const d = hypot(m.x - a.x, m.y - a.y); if (d < r + m.r && d > r - 1.2 - m.r) { m.miW = W.id; thunder(a, m, P0 * C.dmg, { kb: 1.5, stun: C.stun }); W.hit++; A.hitN++; FX.sparks(m.x, m.y, 0.6, 3, 3, 2); } } }
      if (!A.buff && t >= tr) { A.buff = 1; if (hypot(me.x - a.x, me.y - a.y) < C.pet && !me.dead) setBuff(a, C.buff.k[k - 1] + (cor ? CFG.da.ally : 0), C.buff.dur); }
      if (!A.g1) { let any = 0; for (const W of A.W) if (W.hit) any = 1; if (any) { A.g1 = 1; A.hitAny = 1; gain(a, A, 1); } }
      if (!A.g2 && A.hitN >= 3) { A.g2 = 1; gain(a, A, 1); }
      const tl = tr + (A.n - 1) * C.gap + C.R[k - 1] / C.spd;
      if (k >= 3) { const td = tl + C.det.t; T2.sRise = max(T2.sRise, bump(t, td - 0.5, td - 0.25, td + 0.2, td + 0.5)); T2.sJaw = max(T2.sJaw, bump(t, td - 0.35, td - 0.1, td + 0.15, td + 0.4)); if (cross(td - 0.3)) SND.cry();
        if (cross(td)) { anW(a, 'serpentMouth', AW); const R = C.det.R * (cor ? CFG.da.wave : 1); let n = 0; for (const m of liv()) { const d = hypot(m.x - a.x, m.y - a.y); if (d < R + m.r) { thunder(a, m, P0 * C.det.dmg * (cor ? CFG.da.serp : 1), { kb: 3, big: true, stun: C.stun }); n++; } }
          FX.ring(a.x, a.y, R, { life: 0.6, sty: 2, k: 1.4 }); FX.fract(a.x, a.y, R, { life: 1.2 }); FX.flare(AW.x, AW.y, AW.z, 0.3, 1.6, 1.2); FX.pillar(a.x, a.y, 0.45, { life: 0.5, top: 8 }); SND.clap(1); shk(9, 0.3); if (n) A.hitAny = 1; } }
      if (A.end == null && t >= (k >= 3 ? tl + C.det.t + 0.2 : tl)) A.end = t + C.rec;
    }

    /* ---- Seraphic Charge ---- */
    function nextCharge(a, A, foes) { const ab = a.mi; A.i++; A.cid = AID++; foes = foes || H.near(a.x, a.y, 11);
      let tg = null; if (foes.length) { let bs = -1e9; for (const m of foes) { const d = hypot(m.x - a.x, m.y - a.y); if (d < 1.2) continue; let s = -abs(d - 5) * 0.5 + (m.miC2 === A.id ? -3 : 0) + (inField(m) ? 1 : 0) + (m.boss ? 0.8 : 0); if (A.i > 0 && A.dx != null) { const an = atan2(m.y - a.y, m.x - a.x), da = abs(angD(an, atan2(A.dy, A.dx))); s += da > 0.6 ? 1.2 : -1; } if (s > bs) { bs = s; tg = m; } } }
      let an = tg ? atan2(tg.y - a.y, tg.x - a.x) : (A.i ? atan2(A.dy, A.dx) + PI * 0.7 : (ab.face > 0 ? 0 : PI)), L = tg ? min(CFG.charge.len, hypot(tg.x - a.x, tg.y - a.y) + CFG.charge.over) : 4;
      try { if (X.rayLen) L = min(L, max(0.8, X.rayLen(a.x, a.y, an, L + 0.6) - 0.6)); } catch (e) {}
      let ex2 = a.x + cos(an) * L, ey2 = a.y + sin(an) * L; clampSpot(a, ex2, ey2); if (hypot(TGT.x - a.x, TGT.y - a.y) > 1) { ex2 = TGT.x; ey2 = TGT.y; an = atan2(ey2 - a.y, ex2 - a.x); }
      A.tg = tg; A.sx = a.x; A.sy = a.y; A.ex = ex2; A.ey = ey2; A.dx = cos(an); A.dy = sin(an); A.L = hypot(ex2 - a.x, ey2 - a.y); A.ph = 'wind'; A.pt = 0; A.hitC = 0; A.strk = 0; if (tg) tg.miC2 = A.id; }
    function chargeStep(a, A, t0, t, dt, cross) {
      const ab = a.mi, C = CFG.charge, P0 = pwr(a), k = A.k, T2 = ab.T, cor = ab.cor; A.pt += dt; const pt = A.pt;
      T2.mane = 'charge'; T2.maneK = 1; T2.horn = 1; T2.heart = 0.85; T2.charge = 0.8; T2.turbine = 0.8; ab.hAim.on = 0;
      if (A.ph === 'wind') { const W = A.i ? C.pivot : C.wind; brake(a, dt, 26); faceTo(a, A.ex, A.ey, dt, A.i ? 9 : 6); T2.crouch = 0.75 * sstep(0, W * 0.6, pt); T2.lean = -0.1; T2.w0 = T2.w1 = T2.w2 = T2.w3 = 0.62 + 0.12 * sstep(0, W * 0.6, pt); T2.beat = 0.4; T2.sweep = 0.1; T2.sCoil = 0.9; T2.sRise = 0.2;
        // the pivot: the serpent lashes sideways, an electrical sweep round Michael (L4 / L7, between charges)
        if (A.i > 0) { const sw = bump(pt, 0.02, 0.14, 0.24, 0.4); T2.sStrike = sw; T2.sJaw = sw; T2.sCoil = 0.3; ab.sAim.on = 1; const sa = atan2(A.dy, A.dx) + PI * 0.75 * (A.i % 2 ? 1 : -1); ab.sAim.x = a.x + cos(sa) * 2.4; ab.sAim.y = a.y + sin(sa) * 2; ab.sAim.z = 0.6;
          if (A.sweep !== A.i && pt >= 0.14) { A.sweep = A.i; let n = 0; const R = C.sweep.R; for (const m of liv()) if (hypot(m.x - a.x, m.y - a.y) < R + m.r) { thunder(a, m, P0 * C.sweep.dmg * (cor ? CFG.da.serp : 1), { kb: 2 }); n++; }
            FX.blade(a.x, a.y, 0.8, sa, { R: R * 0.85, span: 3.6, th: 0.2, dir: A.i % 2 ? 1 : -1, life: 0.38 }); FX.ring(a.x, a.y, R, { life: 0.4, sty: 0, k: 0.8 }); SND.cry(); SND.slash(); if (n) A.hitAny = 1; } }
        if (pt >= W) { A.ph = 'run'; A.pt = 0; A.v = ab.sp; SND.rush(); FX.ring(a.x, a.y, 1.2, { life: 0.35, sty: 0, k: 0.8 }); FX.sparks(a.x, a.y, 0.2, 10, 4, 2); } return; }
      if (A.ph === 'run') { // real movement along the line: accelerating, then (near the end) a hop and the horn-first landing
        const rem = (A.ex - a.x) * A.dx + (A.ey - a.y) * A.dy, hopD = max(0.9, ab.sp * C.hop);
        const want = rem > hopD ? C.vmax : max(2, ab.sp); let v = ab.sp + (want > ab.sp ? C.acc : -C.dec * 0.25) * dt; v = min(C.vmax, max(0, v)); ab.vx = A.dx * v; ab.vy = A.dy * v; const blocked = step(a, dt);
        T2.crouch = 0.3; T2.lean = 0.55 * cl(v / C.vmax); T2.pitch = -0.12; T2.w0 = T2.w1 = T2.w2 = T2.w3 = 0.2; T2.sweep = -1; T2.beat = 0; T2.sCoil = 0.4; T2.sRise = 0.15; T2.charge = 1; T2.jaw = 0.35;
        if (rem < hopD) { const hu = cl(1 - rem / hopD); ab.z = C.hopZ * sin(PI * min(1, hu)); ab.vz = C.hopZ * PI * cos(PI * hu); T2.lean = 0.25; T2.pitch = 0.12 - 0.3 * hu; T2.slashL = T2.slashR = 0.35 * hu; }
        for (const m of liv()) { if (m.miC === A.cid) continue; if (hypot(m.x - a.x, m.y - a.y) < C.hitR + m.r) { m.miC = A.cid; thunder(a, m, P0 * C.dmg, { kb: 3.5, big: true }); A.hitC++; FX.sparks(m.x, m.y, 0.6, 8, 5, 3); FX.flare(m.x, m.y, 0.6, 0.2, 0.9, 0.9); SND.claw(); shk(3, 0.1); } }
        // Coronation: strikes descend along its path
        if (cor) { const done = hypot(a.x - A.sx, a.y - A.sy); if (done > (A.strk + 1) * C.strikes.gap) { A.strk++; const x = a.x - A.dx * 0.6, y = a.y - A.dy * 0.6; FX.strike(x, y, { life: 0.35, R: 0.8 }); for (const m of liv()) if (hypot(m.x - x, m.y - y) < C.strikes.R + m.r) thunder(a, m, P0 * C.strikes.dmg, { kb: 0.5 }); SND.crackle(1.3); } }
        if (rem <= 0.05 || blocked || pt > 1.6) impact(a, A, P0, cor); return; }
      if (A.ph === 'land') { brake(a, dt, C.dec); T2.crouch = 0.7 * (1 - sstep(0, 0.4, pt)) + 0.15; T2.lean = 0.1; T2.plant = 0.6 * (1 - sstep(0.1, 0.4, pt)); T2.sweep = -0.2; T2.w0 = T2.w1 = 0.72 - 0.12 * sstep(0.1, 0.5, pt); T2.w2 = T2.w3 = 0.6; T2.kick = 0.7 * (1 - sstep(0.05, 0.3, pt));
        if (pt >= 0.28) { if (A.i < A.n - 1) { nextCharge(a, A); } else if (k >= 3 && !A.leap) { A.ph = 'leap'; A.pt = 0; A.leap = 1; const c = crowd(a.x, a.y, 9, 3); A.lx = c ? c.x : a.x + A.dx * 2.5; A.ly = c ? c.y : a.y + A.dy * 2.5; clampSpot(a, A.lx, A.ly); A.lx = TGT.x; A.ly = TGT.y; { const dx = A.lx - me.x, dy = A.ly - me.y; if (abs(dx) < 2.9 && dy > -1.8) A.lx = me.x + (dx >= 0 ? 1 : -1) * 2.9; }   /* (v614: the slam lands beside the pet, never on it: its body would cover the pet) */ A.lsx = a.x; A.lsy = a.y; SND.wings(); SND.turbine(1); } else { A.ph = 'rec'; A.pt = 0; } } return; }
      if (A.ph === 'leap') { const L = C.leap, up = L.up, hang = L.hang, dn = L.down, tot = up + hang + dn;
        const zt = pt < up ? L.z * eout(pt / up) : pt < up + hang ? L.z + 0.1 * sin((pt - up) / hang * PI) : L.z * (1 - pow(cl((pt - up - hang) / dn), 2)), hx = cl((pt - up * 0.3) / (tot - up * 0.3));
        const nx = lerp(A.lsx, A.lx, sstep(0, 1, hx)), ny = lerp(A.lsy, A.ly, sstep(0, 1, hx)); if (dt > 0) { ab.vx = (nx - a.x) / dt; ab.vy = (ny - a.y) / dt; } step(a, dt); ab.vz = dt > 0 ? (zt - ab.z) / dt : 0; ab.z = zt; faceTo(a, A.lx, A.ly, dt, 6);
        const fly = bump(pt, 0, 0.15, up + hang, up + hang + dn * 0.6); T2.w0 = T2.w1 = T2.w2 = T2.w3 = 0.3 + 0.7 * fly; T2.beat = pt < up ? 1 : 0.6; T2.sweep = pt > up + hang ? -0.8 : 0.3; T2.crouch = pt < 0.12 ? 0.8 : 0.05; T2.lean = pt > up + hang ? 0.4 : -0.15; T2.pitch = pt > up + hang ? -0.35 : 0.2; T2.sRise = 0.8; T2.slashL = T2.slashR = pt > up + hang ? 0.6 : 0;
        if (cross(up * 0.5)) SND.wings(); if (cross(up + hang)) SND.chargeUp(dn + 0.1);
        if (pt >= tot) { ab.z = 0; ab.vz = 0; ab.land = 1; const R = L.R * (cor ? CFG.da.wave : 1); let n = 0; for (const m of liv()) { const d = hypot(m.x - a.x, m.y - a.y); if (d < R + m.r) { thunder(a, m, P0 * L.dmg * (1 - 0.3 * cl(d / R)), { kb: 5, big: true, stun: 0.4 }); n++; } }
          FX.ring(a.x, a.y, R, { life: 0.8, sty: 2, k: 1.5 }); FX.ring(a.x, a.y, R * 1.4, { life: 1.0, sty: 0, k: 0.8 }); FX.fract(a.x, a.y, R * 1.3, { life: 1.8, k: 1.3 }); FX.pillar(a.x, a.y, 0.6, { life: 0.55, top: 10 }); FX.flare(a.x, a.y, 0.5, 0.4, 3, 1.4); FX.sparks(a.x, a.y, 0.3, 24, 7, 5); FX.frags(a.x, a.y, 0.2, 10, 1.2, 1);
          for (let j = 0; j < 8 * LQ(); j++) { const an = j / 8 * TAU + rnd() * 0.3; FX.bolt(a.x, a.y, 0.2, a.x + cos(an) * R, a.y + sin(an) * R * 0.8, 0, { life: 0.4, w: 0.06, br: 4, ground: true }); }
          SND.impact(1.2); SND.clap(1); shk(14, 0.5); FX.flash(0.18, '#FFF1C2'); g.hitStop = max(g.hitStop || 0, 0.07); if (n) { A.hitAny = 1; if (!A.leapG) { A.leapG = 1; gain(a, A, 1); } } A.ph = 'rec'; A.pt = 0; } return; }
      if (A.ph === 'rec') { brake(a, dt, 20); T2.crouch = 0.25 * (1 - sstep(0, C.rec, pt)); T2.lean = 0; T2.sweep = 0; if (pt >= C.rec && A.end == null) A.end = t; }
    }
    function impact(a, A, P0, cor) { const ab = a.mi, C = CFG.charge, R = C.imp.R * (cor ? CFG.da.wave : 1); ab.z = 0; ab.vz = 0; ab.land = 1; let n = 0;
      const x = a.x + A.dx * 0.6, y = a.y + A.dy * 0.6; for (const m of liv()) { const d = hypot(m.x - x, m.y - y); if (d < R + m.r) { thunder(a, m, P0 * C.imp.dmg, { kb: 4, big: true }); n++; } }
      anW(a, ab.face > 0 ? 'hornTipR' : 'hornTipL', AW); FX.flare(AW.x, AW.y, AW.z, 0.3, 1.3, 1.2); FX.ring(x, y, R, { life: 0.55, sty: 2, k: 1.2 }); FX.fract(x, y, R * 1.3, { life: 1.4, k: 1.1 }); FX.sparks(x, y, 0.3, 14, 6, 4); FX.frags(x, y, 0.2, 5, 0.8, 0.8);
      for (let j = 0; j < 5 * LQ(); j++) { const an = atan2(A.dy, A.dx) + (rnd() - 0.5) * 2.4; FX.bolt(x, y, 0.15, x + cos(an) * R * 1.3, y + sin(an) * R, 0, { life: 0.35, w: 0.05, br: 3, ground: true }); }
      SND.impact(0.9); SND.clap(0.7); shk(8, 0.3); g.hitStop = max(g.hitStop || 0, 0.05);
      if ((A.hitC || n) && !A.g1) { A.g1 = 1; A.hitAny = 1; gain(a, A, 1); } if (n && A.hitC && !A.g2 && A.i === A.n - 1) { A.g2 = 1; gain(a, A, 1); }
      A.ph = 'land'; A.pt = 0; }

    /* ---- Crown of Storms ---- */
    function stormCast(a, A, t0, t, dt, cross) { const ab = a.mi, C = CFG.storm, T2 = ab.T; brake(a, dt, 18); faceTo(a, A.cx, A.cy, dt, 4);
      const up = sstep(0, 0.4, t) * (1 - sstep(C.cast - 0.25, C.cast, t)); T2.pitch = 0.3 * up; T2.crouch = 0.15; T2.cLift = 1.2 * up; T2.cSplit = sstep(0.2, 0.6, t) * (1 - sstep(C.cast - 0.1, C.cast + 0.2, t)); T2.cExp = up; T2.cSpin = 1 + 3 * up;
      T2.w0 = T2.w1 = T2.w2 = T2.w3 = 0.6 + 0.3 * up; T2.beat = 0.3 + 0.4 * up; T2.turbine = 0.4 + 0.6 * up; T2.horn = 0.4 + 0.6 * up; T2.heart = 0.5 + 0.5 * up; T2.sRise = 0.5 + 0.5 * up; T2.sJaw = 0.8 * up; T2.charge = 0.3 + 0.6 * up; T2.mane = 'crown'; T2.maneK = 0.5 * up;
      T2.away = sstep(0.4, 1.0, t) * (1 - sstep(C.cast - 0.1, C.cast + 0.3, t)); ab.hAim.on = 1; ab.hAim.x = A.cx; ab.hAim.y = A.cy; ab.hAim.z = 4; ab.sAim.on = 1; ab.sAim.x = A.cx; ab.sAim.y = A.cy; ab.sAim.z = 4;
      if (cross(0.42)) { SND.wings(); SND.crackle(1.5); }
      if (t > 0.4 && t < 1.0) { A.st2 = (A.st2 || 0) - dt; if (A.st2 <= 0) { A.st2 = 0.07; const u = sstep(0.4, 1.0, t); anW(a, 'crown', AW); const fx2 = lerp(AW.x, A.cx, u), fy2 = lerp(AW.y, A.cy, u), fz2 = lerp(AW.z, 3.6, u);
          const src = ['hornTipL', 'hornTipR', 'heart', 'serpentMouth'][floor(rnd() * 4)]; anW(a, src, AW2); FX.bolt(AW2.x, AW2.y, AW2.z, fx2, fy2, fz2, { life: 0.14, w: 0.035, br: 2, sty: 1 }); } }
      if (!A.spawned && t >= 1.0) spawnStorm(a, A); }
    function spawnStorm(a, A) { if (A.spawned) return; A.spawned = 1; const C = CFG.storm, k = A.k; const s = SPOOL.pop() || {}; s.a = a; s.x = A.cx; s.y = A.cy; s.k = k; s.R = C.R[k - 1]; s.dur = C.dur[k - 1]; s.t = 0; s.tick = 0.2; s.chainT = C.chainT; s.done = 0; s.id = SID++; s.seed = rnd() * 40; s.pg = 0; s.first = 0; s.n = 0; s.hits = 0; s.hum = 0;
      STORMS.push(s); FX.ring(s.x, s.y, s.R, { life: 0.6, sty: 0, k: 1 }); FX.flare(s.x, s.y, 3.6, 0.3, 1.6, 1); SND.clap(0.7); SND.storm(); }
    function stormStep(s, dt) { const C = CFG.storm, a = s.a; s.t += dt; if (!a || !S.list.includes(a) || !a.mi) { stormFin(s, true); return; }
      const P0 = pwr(a), u = cl((s.t - C.form) / max(0.1, s.dur - C.form - C.conv)), cor = a.mi.cor;
      s.hum -= dt; if (s.hum <= 0) { s.hum = 1.1; SND.storm(); }
      if (s.t > C.form && s.t < s.dur - C.conv) { s.tick -= dt; if (s.tick <= 0) { s.tick = C.tick[s.k - 1] * (1 - 0.35 * u); let tg = null, bs = -1; for (const m of liv()) { const d = hypot(m.x - s.x, m.y - s.y); if (d > s.R + m.r) continue; const sc = rnd() + (m.miS2 === s.id ? -0.6 : 0) + (m.boss ? 0.3 : 0); if (sc > bs) { bs = sc; tg = m; } }
          const ring = floor(rnd() * C.rings[s.k - 1]), ra = rnd() * TAU, rr = s.R * (0.55 + 0.15 * ring), sx0 = s.x + cos(ra) * rr * 0.6, sy0 = s.y + sin(ra) * rr * 0.4;
          if (tg) { tg.miS2 = s.id; thunder(a, tg, P0 * C.dmg * (1 + C.intens * u), { stun: C.stun, kb: 0.3 }); s.hits++; FX.bolt(sx0, sy0, 3.6, tg.x, tg.y, 0.05, { life: 0.32, w: 0.07, br: 6, grow: 0.05 }); FX.flare(tg.x, tg.y, 0.2, 0.25, 1, 1); FX.sparks(tg.x, tg.y, 0.2, 5, 4, 3); FX.fract(tg.x, tg.y, 0.9, { life: 0.6, k: 0.7 });
            if (!s.first) { s.first = 1; gainS(a, s, 1); } }
          else { const an = rnd() * TAU, d = s.R * sqrt(rnd()), x = s.x + cos(an) * d, y = s.y + sin(an) * d * 0.8; FX.bolt(sx0, sy0, 3.6, x, y, 0, { life: 0.3, w: 0.06, br: 5, grow: 0.05 }); FX.flare(x, y, 0.1, 0.2, 0.7, 0.8); }
          SND.crackle(1); if (s.n++ % 3 === 0) SND.clap(0.35); }
        // chain arcs between nearby enemies inside it (L4, L7; +2 in Coronation)
        const nch = CFG.storm.chain[s.k - 1] + (cor ? CFG.da.chain : 0); if (nch > 0) { s.chainT -= dt; if (s.chainT <= 0) { s.chainT = C.chainT * (1 - 0.3 * u); const inS = []; for (const m of liv()) if (hypot(m.x - s.x, m.y - s.y) < s.R + m.r) inS.push(m);
            if (inS.length >= 2) { let from = inS[floor(rnd() * inS.length)]; CH.clear(); CH.add(from); for (let j = 0; j < nch; j++) { let best = null, bd = 3; for (const q of inS) { if (CH.has(q)) continue; const d = hypot(q.x - from.x, q.y - from.y); if (d < bd) { bd = d; best = q; } } if (!best) break; CH.add(best); FX.chain(from, best, { life: 0.26, w: 0.035, br: 2, sty: 1 }); thunder(a, best, P0 * C.chainD, { kb: 0.2 }); from = best; } } } } }
      if (s.t >= s.dur && !s.done) stormFin(s, false); }
    function gainS(a, s, n) { if (s.pg >= CFG.da.perCast) return; s.pg += n; gain(a, null, n); }
    function stormFin(s, quiet) { if (s.done) return; s.done = 1; const a = s.a, C = CFG.storm;
      if (!quiet && a && a.mi) { const P0 = pwr(a), R = s.R + C.finR, cor = a.mi.cor; let n = 0; for (const m of liv()) { const d = hypot(m.x - s.x, m.y - s.y); if (d < R + m.r) { thunder(a, m, P0 * C.fin[s.k - 1] * (1 - 0.3 * cl(d / R)), { kb: 3, big: true, stun: C.stun * 1.5 }); n++; } }
        FX.pillar(s.x, s.y, 0.55 + 0.1 * s.k, { life: 0.6, top: 10 }); FX.ring(s.x, s.y, R * (cor ? CFG.da.wave : 1), { life: 0.7, sty: 2, k: 1.4 }); FX.fract(s.x, s.y, R * 1.2, { life: 1.6, k: 1.2 }); FX.flare(s.x, s.y, 0.6, 0.4, 2.4, 1.3); FX.sparks(s.x, s.y, 0.4, 20, 6, 4);
        for (let j = 0; j < 6 * LQ(); j++) { const an = j / 6 * TAU + rnd() * 0.4; FX.bolt(s.x + cos(an) * s.R, s.y + sin(an) * s.R * 0.8, 3.2, s.x, s.y, 0.2, { life: 0.4, w: 0.06, br: 4 }); }
        SND.impact(1.1); SND.clap(1); shk(10, 0.4); FX.flash(0.12, '#FFF1C2'); if (n) gainS(a, s, 1); }
      const i = STORMS.indexOf(s); if (i >= 0) STORMS.splice(i, 1); s.a = null; SPOOL.push(s); }

    /* ================= the pose: every field, every frame (targets T set by the state this frame, eased into C, written to S) ================= */
    const MODES = { rest: 1, run: 1, roar: 1, charge: 1, defend: 1, crown: 1 };
    function poseOf(a, dt) {
      const ab = a.mi, P = a.miS, T2 = ab.T, C2 = ab.C, k = kOf(a), Tz = T(); if (!P) return;
      ab.clock += dt; ab.ph += dt * (1.4 + ab.sp * 1.25) * (ab.sp > 0.12 ? 1 : 0.2);   /* (v624 WK: was 2.2 + 2.1 sp; a slower, heavier stride) */ ab.wph += dt * (1.1 + 0.8 * (C2.beat || 0));
      // movement's own share: the mane folds back when running, the wings tuck and sweep, the body leans into acceleration
      const sp = ab.sp, run = cl((sp - 1.5) / 3), accl = dt > 0 ? (sp - (ab.sp0 || 0)) / dt : 0; ab.sp0 = sp; ab.accS = lerp(ab.accS || 0, max(-20, min(20, accl)), ex(6, dt));
      if (!ab.act && !ulOn() && run > 0.05 && T2.mane === 'rest') { T2.mane = 'run'; T2.maneK = run; }
      if (!ab.act && !ulOn()) { T2.lean += 0.012 * ab.accS + 0.12 * run; T2.sweep += -0.55 * run; T2.w0 -= 0.16 * run; T2.w1 -= 0.16 * run; T2.w2 -= 0.12 * run; T2.w3 -= 0.12 * run; T2.beat += 0.25 * run; T2.sCoil += 0.15 * run; }
      // Divine Authority: low, medium, maximum (Coronation)
      const da = ab.da, med = da >= 2 ? 1 : 0, hi = da >= 4 ? 1 : 0, cor = ab.cor ? 1 : 0;
      T2.horn = max(T2.horn, 0.15 + 0.1 * da); T2.turbine = max(T2.turbine, 0.25 + 0.12 * da); T2.sRise = max(T2.sRise, 0.38 + 0.12 * med + 0.15 * hi); T2.charge = max(T2.charge, 0.06 + 0.03 * da + 0.1 * cor);   /* (v614: a faint crawl, never a constant electric veil over the armour) */ T2.heart = max(T2.heart, 0.35 + 0.08 * da);
      if (cor && T2.mane === 'rest') { T2.mane = 'crown'; T2.maneK = 0.55; } if (cor) { T2.cExp = max(T2.cExp, 0.5); T2.cSpin = max(T2.cSpin, 1.6); }
      // the last five seconds of its time: the reactor brightens, the crown spins faster, the horns charge, the mane half opens, the serpent stirs, the turbines race
      const fin5 = a.st === 'fight' && ab.ready && a.life < 5 ? 1 - max(0, a.life) / 5 : 0; ab.fin5 = fin5;
      if (fin5 > 0) { T2.heart = max(T2.heart, 0.5 + 0.5 * fin5); T2.cSpin = max(T2.cSpin, 1 + 2.5 * fin5); T2.horn = max(T2.horn, 0.4 + 0.6 * fin5); T2.turbine = max(T2.turbine, 0.4 + 0.6 * fin5); T2.sRise = max(T2.sRise, 0.5 + 0.4 * fin5); T2.charge = max(T2.charge, 0.35 * fin5);
        if (T2.mane === 'rest' || T2.mane === 'run') { T2.mane = 'crown'; T2.maneK = 0.45 * fin5; } }
      // idle life: breathing (crouch), head turns, the wings' small independent adjustments, the serpent rising to look about
      const t = ab.clock; T2.crouch += 0.03 * sin(t * 2.3); T2.pitch += 0.03 * sin(t * 0.83 + 1); T2.w0 += 0.04 * sin(t * 1.31); T2.w1 += 0.04 * sin(t * 1.07 + 1); T2.w2 += 0.05 * sin(t * 1.53 + 2); T2.w3 += 0.05 * sin(t * 1.9 + 3);
      // (v623) the wings alive in the fight: slow majestic beats, a deeper stroke every few seconds (the wings lift a little higher into it)
      if (!ulOn()) { const bp = pow(max(0, sin(t * 0.55 + 0.4)), 6); T2.beat += 0.35 * bp; T2.w0 += 0.08 * bp; T2.w1 += 0.06 * bp; } T2.sCoil += 0.1 * sin(t * 0.6);
      // ease (each its own rate: heavy parts slow, light parts quick)
      const E = (key, r) => { C2[key] += (T2[key] - C2[key]) * ex(r, dt); };
      E('crouch', 9); E('lean', 7); E('pitch', 6); E('roll', 7); E('jaw', 14); E('roar', 10); E('slashL', 22); E('slashR', 22); E('plant', 10); E('horn', 5); E('hornU', 3); E('w0', 5); E('w1', 5.5); E('w2', 6); E('w3', 7); E('beat', 6); E('sweep', 5); E('kick', 24);
      E('turbine', 3); E('cLift', 4); E('cExp', 4); E('cSplit', 5); E('cSpin', 2.5); E('heart', 4); E('hOpen', 3); E('sRise', 4); E('sStrike', 18); E('sJaw', 12); E('sCoil', 5); E('charge', 5); E('flash', 10); E('away', 5);
      // the mane: when its mode changes, it folds back to rest first, then opens into the new one (never a snap between two forms)
      const mm = MODES[T2.mane] ? T2.mane : 'rest'; if (mm !== C2.mane) { C2.maneK = max(0, C2.maneK - dt * 4); if (C2.maneK <= 0.02) C2.mane = mm; } else C2.maneK += (cl(T2.maneK) - C2.maneK) * ex(6, dt);
      // the authority pulse and the coronation's glow; the land impulse decays (the model also decays it)
      if (ab.daT > 0) ab.daT = max(0, ab.daT - dt * 1.5); if (ab.land > 0) ab.land = max(0, ab.land - dt * 3); if (cor) ab.corT += dt;
      // ground contacts: a claw striking the floor at a run throws a little golden electricity
      const stp = floor(ab.ph / PI); if (stp !== ab.step) { ab.step = stp; if (sp > 2.5 && ab.z < 0.05) { anW(a, stp % 2 ? 'clawFL' : 'clawBR', AW); if (rnd() < 0.6) FX.sparks(AW.x, AW.y, 0.05, 3, 2.5, 1.6); } }
      // the head's and the serpent's looks: an aim set by a power wins; otherwise the head watches the nearest enemy (or glances about), the serpent tracks
      // whatever comes from behind or beside (independently of the head), or rises to observe
      ab.lookT -= dt; if (ab.lookT <= 0) { ab.lookT = 0.4; const f = H.near(a.x, a.y, 8)[0]; ab.lk = f || null; let sb = null, sbv = -1; for (const m of H.near(a.x, a.y, 7)) { const rel = (m.x - a.x) * cos(ab.hd) + (m.y - a.y) * sin(ab.hd); const v = (rel < 0.3 ? 1.5 : 0.4) - hypot(m.x - a.x, m.y - a.y) * 0.1; if (v > sbv) { sbv = v; sb = m; } } ab.sb = sb; }
      if (!ab.hAim.on) { if (ab.lk && !ab.lk.dead) { ab.hAim.x = ab.lk.x; ab.hAim.y = ab.lk.y; ab.hAim.z = 0.6; ab.hW = 1; } else { ab.hW = 0; } }
      if (!ab.sAim.on) { if (ab.sb && !ab.sb.dead) { ab.sLook.x = lerp(ab.sLook.x, ab.sb.x, ex(3, dt)); ab.sLook.y = lerp(ab.sLook.y, ab.sb.y, ex(3, dt)); ab.sLook.z = 0.6; ab.sW = 1; } else { ab.sLookT -= dt; if (ab.sLookT <= 0) { ab.sLookT = 1.6 + rnd() * 2; const an = rnd() * TAU; ab.sLook.x = a.x + cos(an) * 3; ab.sLook.y = a.y + sin(an) * 2; ab.sLook.z = 1 + rnd() * 2; } ab.sW = 0.7; } }
      else { ab.sLook.x = lerp(ab.sLook.x, ab.sAim.x, ex(10, dt)); ab.sLook.y = lerp(ab.sLook.y, ab.sAim.y, ex(10, dt)); ab.sLook.z = lerp(ab.sLook.z, ab.sAim.z, ex(10, dt)); ab.sW = 1; }
      // write the contract's object
      P.t = g.t; P.dt = dt; P.form = k - 1; P.face = ab.face; P.yaw = ab.yaw; P.turnRate = fin0(ab.trS); P.speed = sp; P.gait = sp < 0.12 ? 0 : sp < 2.4 ? 1 : sp < 4.4 ? 1 + (sp - 2.4) / 2 : min(3, 2 + (sp - 4.4) / 2.5);   /* (v624 WK: a striding walk up to 2.4 tiles a second, blended into the trot) */ P.z = max(0, ab.z); P.vz = fin0(ab.vz); P.land = ab.land;
      P.crouch = cl(C2.crouch); P.lean = max(-0.5, min(0.7, C2.lean)); P.pitch = max(-0.5, min(0.5, C2.pitch)); P.bodyRoll = max(-0.4, min(0.4, C2.roll + ab.trS * 0.035));
      const ha = P._ha; if (ab.hAim.on || ab.hW) { ha.x = sx(ab.hAim.x) - sx(a.x); ha.y = sy(ab.hAim.y) - ab.hAim.z * Tz - sy(a.y); P.headAim = ha; } else P.headAim = null;
      P.jaw = cl(C2.jaw); P.roar = cl(C2.roar); P.paw.slashL = cl(C2.slashL); P.paw.slashR = cl(C2.slashR); P.paw.plant = cl(C2.plant);
      P.mane = C2.mane; P.maneK = cl(C2.maneK); P.horn = cl(C2.horn); P.hornUnfold = cl(C2.hornU);
      P.wings[0] = cl(C2.w0); P.wings[1] = cl(C2.w1); P.wings[2] = cl(C2.w2); P.wings[3] = cl(C2.w3); P.wingBeat = cl(C2.beat); P.wingSweep = max(-1, min(1, C2.sweep)); P.wingKick = cl(C2.kick); P.turbine = cl(C2.turbine);
      P.crownLift = max(0, C2.cLift); P.crownExpand = cl(C2.cExp); P.crownSplit = cl(C2.cSplit); P.crownSpin = max(0, C2.cSpin); P.crownNodes = da; P.heart = cl(C2.heart + 0.25 * ab.daT); P.heartOpen = cl(C2.hOpen);
      const sa = P._sa; sa.x = sx(ab.sLook.x) - sx(a.x); sa.y = sy(ab.sLook.y) - ab.sLook.z * Tz - sy(a.y); P.serpentAim = sa;
      P.serpentRise = cl(C2.sRise); P.serpentStrike = cl(C2.sStrike); P.serpentJaw = cl(C2.sJaw); P.serpentCoil = cl(C2.sCoil); P.charge = cl(C2.charge + 0.3 * ab.daT);
      P.assemble = cl(ab.assemble); P.dissolve = cl(ab.dissolve); P.alpha = a.alpha == null ? 1 : a.alpha; P.lowFx = lowFx(); P.rm = rmo(); P.flash = cl(C2.flash); P.tile = Tz; P.ph = null; P.phR = ab.ph;   /* (v624 WK: the GPU model's gait clock follows the travel (feet planted); it was given this radian phase as if in cycles, about 6 steps a second) */ P.crownAway = cl(C2.away);
      // next frame's targets start from rest
      for (const kk in DEF) T2[kk] = DEF[kk]; ab.hAim.on = 0; ab.sAim.on = 0;
    }

    /* ================= the fighter's loop (20g's tick in 'fight'); its time counts only from combat-ready ================= */
    function tick(a, dt) {
      const ab = stOf(a); a.feet = true;
      if (!ab.ready) { a.life += dt; if (ab.en >= 0 && ab.en < CFG.enter) { brake(a, dt, 20); heading(a, dt); return; } ab.ready = true; a.life = CFG.life - 1e-6; ab.fightT = 0; ab.assemble = 1; }
      else ab.fightT += dt;
      if (me.dead) { interrupt(a); brake(a, dt); heading(a, dt); return; }
      if (ab.act) { act(a, dt); heading(a, dt); return; }
      ab.gap -= dt; const ch = ab.gap <= 0 && a.life > 0.35 ? choose(a) : null;
      if (ch) { start(a, ch.kind); act(a, dt); heading(a, dt); return; }
      guard(a, dt); heading(a, dt);
    }
    /* ---- the end of its time: Heavenly Judgment (20gb), once ---- */
    function fin(a) { begin(a); }
    function begin(a) { const ab = stOf(a); if (a.miUlt) return; a.miUlt = true; interrupt(a); a.hold = true;
      for (const s of STORMS) if (!s.done && s.t < s.dur - CFG.storm.conv) s.t = s.dur - CFG.storm.conv;   // (the fields converge now: their last blow lands as it is seen)
      let ok = false; if (UL) { try { ok = !!UL.start(a); } catch (e) { ok = false; wn('ult start', e); } }
      if (!ok) { const P0 = pwr(a); for (const m of liv()) if (hypot(m.x - a.x, m.y - a.y) < 9 + m.r) thunder(a, m, P0 * 8, { big: true, noCrit: true }); FX.pillar(a.x, a.y, 0.8, { life: 0.8 }); ab.dissolve = 1; a.hold = false; a.st = 'leave'; a.lv = 0; } }
    /* ---- the loop (every frame, from 20g's update) ---- */
    function update(dt, dtReal) { if (STG && STG.tail) H2.stage.step(STG.t + dtReal, dtReal); /* v721 HD */
      const L = list();
      for (const a of L) { const ab = stOf(a); a.feet = true;
        if (a.st === 'enter' && a.en >= 0) { if (ab.en < 0) { ab.en = 0; entranceStart(a); } ab.en += dtReal; a.dropZ = 0; a.scale = 1; a.alpha = 1; entranceBeats(a); }
        else if (ab.en >= 0 && !ab.ready) { ab.en += dtReal; entranceBeats(a); }
        else if (ab.en >= 0 && ab.en < CFG.enter + 1) ab.en += dtReal;   // (after combat-ready the entrance's floor seal finishes fading)
        if (a.st === 'awaken' && !a.miUlt) begin(a);
        if (a.st === 'awaken' || a.miUlt) a.hold = true;
        if (a.st !== 'fight' && ab.act) interrupt(a);
        if ((a.st === 'enter' || (ab.en >= 0 && !ab.ready)) && a.st !== 'fight') { brake(a, dtReal, 20); heading(a, dtReal); } }
      if (UL) { try { UL.update(dt, dtReal); } catch (e) { wn('ult update', e); try { UL.stop(); } catch (e2) {} UL = null; for (const a of L) { a.judg = false; a.hold = false; a.jA = 1; } } }   // (a failing ultimate ends cleanly: Michael leaves, never stuck)
      for (const a of L) { const ab = a.mi; if ((a.st === 'leave' || a.st === 'awaken') && !ulOn()) { brake(a, dtReal, 20); heading(a, dtReal); if (a.st === 'leave') ab.dissolve = max(ab.dissolve, cl((a.lv || 0) / 0.6)); }
        poseOf(a, dtReal); released = false; }
      for (let i = STORMS.length - 1; i >= 0; i--) stormStep(STORMS[i], dt);
      bladeStep(dt); FX.update(dtReal);
      if (!L.length && !ulOn()) { if (!released) { released = true; cleanup(); } }   // (Michael gone: its effects, storms and GPU buffers go with it)
      if (me.dead) for (const a of L) interrupt(a);
    }
    function cleanup() { for (const s of STORMS.slice()) stormFin(s, true); STORMS.length = 0; for (const b of DB) { b.on = 0; b.a = null; b.A = null; } FX.clear(); freeGL(); }
    function freeGL() { const G = GLM(); if (G && G.release) try { G.release(); } catch (e) {} }
    function stop() { for (const a of S.list) if (a.id === 'leo') { interrupt(a); a.hold = false; a.judg = false; a.jA = 1; } if (UL) try { UL.stop(); } catch (e) {} stageOff(); cleanup(); released = true; try { if (typeof MICHAEL_HD !== 'undefined' && MICHAEL_HD) MICHAEL_HD.release(WHO); } catch (e) {} /* v721 HD */ }
    /* the allied empowerment (20g's outK: every allied blow, the pet's included; Michael's own blows are not counted twice) */
    const outK = () => (BUFF.t > g.t && !OWN ? 1 + BUFF.k : 1);

    /* ================= the entrance (§20): the Leo constellation beneath, storm clouds gathering, golden strikes on the summoning point, the
       Thunder Heart emerging, armour, torso, legs, claws, head, horns, mane, the serpent and its eyes, the wings pair by pair, the crown;
       electricity through it all, the roar and the serpent's cry, a circular shockwave; combat-ready, and the 30 s begin ================= */
    function descent(a) { const ab = stOf(a); ab.en = 0; ab.ready = false; ab.beats = {}; a.feet = true; a.dropZ = 0; a.scale = 1; a.life = CFG.life; ab.assemble = 0; ab.ex0 = a.x; ab.ey0 = a.y; ab.vx = ab.vy = 0; ab.body.x = a.x; ab.body.y = a.y;
      entranceStart(a); X.light && X.light(a.x, a.y, 4, 1); SND.storm();
      setTimeout(() => { try { const G = GLM(); if (G && G.warm && glUsable()) G.warm(WHO); } catch (e) {} }, 300); }   // (v614: each summon re-warms the model: the last dismissal released its GPU buffers)
    function entranceStart(a) { const ab = a.mi; if (ab.seal) return; ab.seal = 1; ab.enT0 = g.t; }
    function entranceBeats(a) { const ab = a.mi, e = ab.en, B = ab.beats, once = (n, at, f) => { if (!B[n] && e >= at) { B[n] = 1; f(); } }, T2 = ab.T;
      ab.assemble = cl((e - 1.3) / 2.6);
      // the pose through it: assembled, it stands, the wings unfold pair by pair, then the charge runs through it and it roars
      T2.crouch = 0.6 * (1 - sstep(1.4, 3.6, e)) + 0.35 * bump(e, 3.9, 4.05, 4.15, 4.4); T2.w0 = 0.9 * sstep(3.38, 3.6, e); T2.w1 = 0.85 * sstep(3.46, 3.68, e); T2.w2 = 0.8 * sstep(3.54, 3.76, e); T2.w3 = 0.75 * sstep(3.62, 3.84, e);
      T2.beat = 0.6 * bump(e, 3.6, 3.8, 4.2, 4.6); T2.heart = 0.5 + 0.5 * bump(e, 1.2, 1.6, 4.2, 4.6); T2.charge = 0.2 + 0.8 * bump(e, 3.85, 4.0, 4.3, 4.6); T2.sRise = 0.9 * sstep(2.95, 3.3, e); T2.sJaw = bump(e, 4.25, 4.35, 4.5, 4.6);
      const rk = bump(e, 4.0, 4.1, 4.35, 4.6); T2.jaw = 0.1 + 0.9 * rk; T2.roar = rk; T2.mane = 'roar'; T2.maneK = sstep(3.0, 3.4, e) * (0.6 + 0.4 * rk) * (1 - sstep(4.4, 4.6, e)); T2.cExp = bump(e, 3.7, 3.9, 4.3, 4.6); T2.horn = 0.2 + 0.8 * bump(e, 3.0, 3.3, 4.3, 4.6); T2.turbine = sstep(3.4, 3.9, e);
      T2.pitch = -0.15 * rk + 0.1 * bump(e, 3.0, 3.3, 3.7, 3.9); T2.plant = 0.5 * bump(e, 3.9, 4.0, 4.4, 4.6);
      once('stars', 0.05, () => { SND.choir(196, 1.6); });
      for (let i = 0; i < 4; i++) once('st' + i, 0.5 + i * 0.25, () => { const an = rnd() * TAU, d = i === 3 ? 0 : 0.6 + rnd() * 1.4; FX.strike(a.x + cos(an) * d, a.y + sin(an) * d * 0.8, { life: 0.4, R: 1.2, k: 1.2, br: 7 }); FX.fract(a.x + cos(an) * d, a.y + sin(an) * d * 0.8, 1.4, { life: 1.0 }); SND.clap(0.55 + 0.15 * i); shk(3, 0.15); if (i === 3) FX.flash(0.1, '#FFF1C2'); });
      once('heart', 1.3, () => { SND.chime(); FX.flare(a.x, a.y, 1.2, 0.5, 1.1, 1); });
      once('legs', 1.95, () => { SND.claw(); });
      once('head', 2.35, () => { SND.turbine(0.4); });
      once('serp', 3.0, () => { SND.cry(); });
      once('wings', 3.38, () => { SND.wings(); });
      once('crown', 3.7, () => { SND.chime(); SND.choir(262, 1.0); });
      once('charge', 3.88, () => { SND.crackle(2); for (let j = 0; j < 6 * LQ(); j++) { const nm = ['clawFL', 'clawFR', 'hornTipL', 'hornTipR', 'wing0L', 'wing0R', 'serpentMouth'][j % 7]; anW(a, nm, AW); anW(a, 'heart', AW2); FX.bolt(AW2.x, AW2.y, AW2.z, AW.x, AW.y, AW.z, { life: 0.4, w: 0.03, br: 2, sty: 3 }); } });
      once('roar', 4.0, () => { SND.roar(1.2); SND.clap(0.9); });
      once('cry', 4.25, () => SND.cry());
      once('shock', 4.3, () => { FX.ring(a.x, a.y, 5.5, { life: 0.9, sty: 2, k: 1.3 }); FX.ring(a.x, a.y, 3.2, { life: 0.6, sty: 0, k: 1 }); FX.fract(a.x, a.y, 3, { life: 1.4 }); shk(7, 0.4); if (!rmo()) { g.zoomP = 0.97; g.zoomT = 0.6; } FX.flash(0.12, '#FFF1C2'); }); }
    function entrance(a) { stOf(a); }

    /* ================= drawing ================= */
    const Tq = () => T();
    const enDim = () => { let dim = 0; for (const a of list()) if (a.mi && a.mi.en >= 0 && a.mi.en < CFG.enter + 1) dim = max(dim, 0.4 * sstep(0, 1.0, a.mi.en) * (1 - sstep(CFG.enter - 0.5, CFG.enter + 0.4, max(0, a.mi.en)))); return dim; };
    /* the floor layer: the Leo constellation (entrance), the storm fields, the empowerment under the pet, the authority ring, the last five seconds */
    /* ---------- v721 HD: with the new body the same records are drawn by MICH_HDFX (31m4), and Heavenly Judgment by its stage (31m6): what is SEEN. They get the moment and the place and never give a
       rule anything; without them the pictures below stand ---------- */
    const WHO = H.who || 'party', HFX = () => { try { return typeof MICH_HDFX !== 'undefined' && MICH_HDFX && MICH_HDFX.on() ? MICH_HDFX : null; } catch (e) { return null; } }, NONE = [], AHD = { x: 0, y: 0, z: 0 };
    const EH = { list: NONE, storms: NONE, pools: null, buff: BUFF, me, CFG, T: 40, t: 0, sx, sy, sizeT: a => sizeT(a), rm: false, anchor: (a, n) => (anW(a, n, AHD) ? AHD : null) };
    function hdDraw(c, air) { const F = HFX(); if (!F) return false; const L = list(); if (!L.length && !FX.count() && !STORMS.length && !buffOn() && !STG) return true; if (STG) return true; EH.list = L; EH.storms = STORMS; EH.pools = FX.pools(); EH.T = T(); EH.t = g.t; EH.rm = rmo(); try { F[air ? 'air' : 'ground'](c, EH); } catch (e) { wn('HD effects', e); } return true; }
    let STG = null; const HJ = () => { try { return HFX() && typeof MICH_JUDGE !== 'undefined' && MICH_JUDGE && MICH_JUDGE.can() ? MICH_JUDGE : null; } catch (e) { return null; } }, staged = a => !!(STG && STG.a === a && MICH_JUDGE.shown(STG.X));
    function stageOff() { if (STG) { try { MICH_JUDGE.free(STG.X); } catch (e) {} STG = null; } }
    const stageBad = (n, e) => { wn('Heavenly Judgment ' + n, e); stageOff(); };
    H2.stage = { on(J) { stageOff(); const G = HJ(); if (!G) return false; try { STG = { a: J.a, t: 0, X: G.begin({ x: J.cx, y: J.cy, a: J.a, boss: J.boss, seed: J.seed, dir: J.dir || 1, calm: rmo(), sfx, snd: SND, shake: shk, light: (x, y, r, k) => { if (X.light) X.light(x, y, r, k); }, near: () => liv().filter(m => hypot(m.x - J.cx, m.y - J.cy) < 10 + m.r) }) }; return true; } catch (e) { stageBad('begin', e); return false; } },
      step(t, dt, J) { if (!STG) return; if (!HJ()) { stageOff(); return; } STG.t = t; try { MICH_JUDGE.step(STG.X, t, dt, J); } catch (e) { stageBad('step', e); return; } if (t >= STG.X.end) stageOff(); }, hit(n, x, y) { if (STG) try { MICH_JUDGE.hit(STG.X, n, x, y); } catch (e) {} }, off: done => { if (done && STG) STG.tail = true; else stageOff(); }, get live() { return !!STG; } };
    function stageDraw(c, air) { if (STG) try { MICH_JUDGE[air ? 'air' : 'ground']({ c, sx, sy, T: T(), W: X.W ? X.W() : 390, H: X.H ? X.H() : 844, me }, STG.X); } catch (e) { stageBad('draw', e); } return !!STG; }
    /* what of it lies on the floor now, for 20g layers(): add(x, y, how far to each side, how far up the screen), in tiles */
    function floor2(add) { if (!HFX() || STG) return; const D = FX.pools(); for (let i = 0; i < D.FC; i++) { const j = i * D.FF, F = D.FD; if (F[j + 2] < F[j + 3] * 0.9) add(F[j], F[j + 1], F[j + 4], F[j + 4] * 0.62 + 0.4); } for (let i = 0; i < D.PC; i++) { const j = i * D.PF; add(D.PD[j], D.PD[j + 1], 1.8, 6); } for (let i = 0; i < D.LC; i++) { const j = i * D.LF; add(D.LD[j], D.LD[j + 1], D.LD[j + 6] * 1.2, D.LD[j + 6] + 0.8); } for (const s of STORMS) add(s.x, s.y, s.R * 1.2, 5.6); }
    let laid = false; function drawUnder(c) { if (!HFX()) return; drawGround(c); laid = true; }
    function drawGround(c) { if (laid) { laid = false; return; } if (hdDraw(c, false)) { stageDraw(c, false); return; }   /* v721 HD */
      const L = list(); if (!L.length && !FX.count() && !STORMS.length && !ulOn() && !buffOn()) return;
      if (!gpu()) { FX.draw2D(c, 0); ground2D(c, L); if (UL) try { UL.drawGround(c, null); } catch (e) { wn('ult ground 2D', e); } return; }
      const Tz = Tq(), Q = fgOpen(c), P = FX.P;
      for (const a of L) { const ab = a.mi, al = a.alpha == null ? 1 : a.alpha; if (!ab) continue; const X0 = sx(a.x), Y0 = sy(a.y);
        if (ab.en >= 0 && ab.en < CFG.enter + 0.6) leoSeal(Q, a.x, a.y, 3.6, sstep(0, 1.2, ab.en), (1 - sstep(CFG.enter - 0.2, CFG.enter + 0.6, ab.en)), ab.en);
        // (the entrance's storm gathering over the summoning point: a bank of cloud on the floor's upper field, under the entities)
        { const dim = ab.en >= 0 && ab.en < CFG.enter + 1 ? 0.4 * sstep(0, 1.0, ab.en) * (1 - sstep(CFG.enter - 0.5, CFG.enter + 0.4, ab.en)) : 0; if (dim > 0.005) FX.P.clouds(Q, X0, Y0 - Tz * 6, Tz * 14, Tz * 6, dim * 1.6, 0.4 + 0.9 * bump((g.t * 1.7) % 1, 0, 0.05, 0.1, 0.25), g.t * 0.2, 5); }
        if (ab.da > 0 && al > 0.1) { const k2 = 0.25 + 0.08 * ab.da + (ab.cor ? 0.25 : 0); Q.glow(X0, Y0, Tz * sizeT(a) * 0.5, COL.gold, 0.06 * k2 * al, FSY); }
        if (ab.fin5 > 0.02) { P.field(Q, X0, Y0, Tz * (2.2 + 1.6 * ab.fin5), 0.35 * ab.fin5, 7, ab.fin5); } }
      for (const s of STORMS) stormGround(Q, s, Tz);
      if (buffOn()) { const u = cl((BUFF.t - g.t) / max(0.1, BUFF.dur)); Q.ring(sx(me.x), sy(me.y), Tz * 0.85, COL.gold, 0.55 * min(1, u * 4), Tz * 0.06, FSY); Q.glow(sx(me.x), sy(me.y), Tz * 0.9, COL.gold, 0.12, FSY); }
      FX.drawGround(Q);
      if (UL) try { UL.drawGround(c, Q); } catch (e) { wn('ult drawGround', e); }
      fgClose(c);
    }
    /* the Leo constellation drawn across the floor (its nine stars and their lines, written in light, round the summoning point) */
    function leoSeal(Q, x, y, R, draw, k, t) { const CS = typeof CONSTELLATION !== 'undefined' && CONSTELLATION.leo; if (!CS || !(k > 0.01)) return; const Tz = Tq(), X0 = sx(x), Y0 = sy(y), Rp = R * Tz, P = FX.P;
      P.field(Q, X0, Y0, Rp * 1.05, 0.55 * k * sstep(0, 0.6, t), 3, sstep(0.5, 3, t));
      const n = CS.e.length; for (let i = 0; i < n; i++) { const u = cl(draw * n - i); if (u <= 0) continue; const e = CS.e[i], p0 = CS.p[e[0]], p1 = CS.p[e[1]], ax = X0 + (p0[0] - 0.5) * Rp * 1.8, ay = Y0 + (p0[1] - 0.45) * Rp * 1.8 * FSY, bx = X0 + (p1[0] - 0.5) * Rp * 1.8, by = Y0 + (p1[1] - 0.45) * Rp * 1.8 * FSY;
        Q.rbeam(ax, ay, lerp(ax, bx, u), lerp(ay, by, u), Tz * 0.05, COL.gold, 0.8 * k, 1, 1); Q.rbeam(ax, ay, lerp(ax, bx, u), lerp(ay, by, u), Tz * 0.015, '#FFFFFF', 0.9 * k, 1, 1); }
      for (let i = 0; i < CS.p.length; i++) { const on = cl(draw * CS.p.length - i); if (on <= 0) continue; const p = CS.p[i], px = X0 + (p[0] - 0.5) * Rp * 1.8, py = Y0 + (p[1] - 0.45) * Rp * 1.8 * FSY, s = Tz * (0.22 + 0.05 * sin(t * 6 + i)); Q.glow(px, py, s * 1.6, COL.gold, 0.6 * on * k); Q.star(px, py, s * 1.8, 0.85 * on * k, '#FFF6D8'); } }
    function stormGround(Q, s, Tz) { const C = CFG.storm, X0 = sx(s.x), Y0 = sy(s.y), grow = sstep(0, C.form, s.t), conv = sstep(s.dur - C.conv, s.dur, s.t), u = cl(s.t / s.dur), R = s.R * Tz * (0.4 + 0.6 * grow) * (1 - 0.35 * conv);
      FX.P.field(Q, X0, Y0, R, (0.6 + 0.4 * grow) * (1 - 0.5 * conv), s.seed, u); Q.glow(X0, Y0, R * 1.05, COL.gold, 0.14 * grow, FSY); }
    function ground2D(c, L) { const Tz = Tq(); c.save(); c.globalCompositeOperation = 'lighter';
      for (const s of STORMS) { const X0 = sx(s.x), Y0 = sy(s.y), R = s.R * Tz * sstep(0, CFG.storm.form, s.t); c.globalAlpha = 0.6; c.strokeStyle = COL.gold; c.lineWidth = max(1, Tz * 0.08); c.beginPath(); c.ellipse(X0, Y0, R, R * FSY, 0, 0, TAU); c.stroke(); c.globalAlpha = 0.18; c.fillStyle = COL.gold; c.fill(); }
      for (const a of L) { const ab = a.mi; if (ab && ab.en >= 0 && ab.en < CFG.enter + 0.6) { const k = 1 - sstep(CFG.enter - 0.2, CFG.enter + 0.6, ab.en), R = 3.6 * Tz; c.globalAlpha = 0.5 * k; c.strokeStyle = COL.gold; c.lineWidth = 2; c.beginPath(); c.ellipse(sx(a.x), sy(a.y), R, R * FSY, 0, 0, TAU); c.stroke(); AnimaArt.sigil(c, 'leo', sx(a.x), sy(a.y), Tz * 1.6, COL.gold, k, 2.4); } }
      if (buffOn()) { c.globalAlpha = 0.5; c.strokeStyle = COL.gold; c.lineWidth = 2; c.beginPath(); c.ellipse(sx(me.x), sy(me.y), Tz * 0.85, Tz * 0.85 * FSY, 0, 0, TAU); c.stroke(); }
      c.restore(); }
    /* the air layer: the powers' streams, the storms' crowns, clouds and pillars, the pools; the ultimate's own */
    function drawFx(c) { if (HFX()) { hdDraw(c, true); stageDraw(c, true); return; }   /* v721 HD */
      const L = list(); if (UL && UL.tint) try { UL.tint(c); } catch (e) { wn('ult tint', e); }
      if (!gpu()) { FX.draw2D(c, 1); air2D(c); if (UL) try { UL.drawFx(c, null); } catch (e) { wn('ult drawFx 2D', e); } return; }
      if (!L.length && !FX.count() && !STORMS.length && !ulOn() && !buffOn()) return;
      const Tz = Tq(); PET[0] = sx(me.x); PET[1] = sy(me.y) - 0.45 * Tz; PET[2] = Tz * 0.9; const Q = fgOpen(c, me.dead ? null : PET), P = FX.P;   // (the pet's face kept clear of the light: readability)
      for (const s of STORMS) stormAir(Q, s, Tz);
      for (const a of L) actAir(Q, a, Tz);
      if (buffOn()) { const u = cl((BUFF.t - g.t) / max(0.1, BUFF.dur)), X0 = sx(me.x), Y0 = sy(me.y) - Tz * 1.35; for (let i = 0; i < 6; i++) { const an = i / 6 * TAU + g.t * 1.5, x = X0 + cos(an) * Tz * 0.32, y = Y0 + sin(an) * Tz * 0.1; Q.glow(x, y, Tz * 0.09, COL.gold, 0.8 * min(1, u * 3)); } Q.ring(X0, Y0, Tz * 0.34, COL.gold, 0.5 * min(1, u * 3), Tz * 0.04, 0.3); }
      FX.drawAir(Q);
      if (UL) try { UL.drawFx(c, Q); } catch (e) { wn('ult drawFx', e); }
      fgClose(c);
    }
    const PET = [0, 0, 0], CRAWL = [['crown', 'hornTipL'], ['heart', 'clawFL'], ['wing0L', 'heart'], ['crown', 'hornTipR'], ['heart', 'clawFR'], ['wing0R', 'heart'], ['heart', 'mouth'], ['heart', 'clawBL'], ['wing1L', 'crown']];
    function stormAir(Q, s, Tz) { const C = CFG.storm, X0 = sx(s.x), Y0 = sy(s.y), grow = sstep(0, C.form + 0.3, s.t), conv = sstep(s.dur - C.conv, s.dur, s.t), u = cl(s.t / s.dur), H0 = 3.6 * Tz, cy = Y0 - H0, R = s.R * Tz, P = FX.P, lo = lowFx();
      // animated electrical clouds over the field (a local bank, not the whole sky), the crown mechanism turning in them
      P.clouds(Q, X0, cy - Tz * 0.4, R * 1.5, R * 0.55, 0.55 * grow * (1 - conv), 0.35 + 0.65 * bump(s.t % 0.7, 0, 0.05, 0.12, 0.3), s.t * 0.5, s.seed);
      const nR = C.rings[s.k - 1]; for (let i = 0; i < nR; i++) { const rr = R * (0.5 + 0.22 * i) * (0.6 + 0.4 * grow) * (1 - 0.5 * conv); P.cring(Q, X0, cy + i * Tz * 0.12, rr, 0.32, s.t * (1.2 + 0.4 * i) * (i % 2 ? -1 : 1), 0.4 + 0.6 * u, 6 + i * 2, grow, 0.5 - 0.1 * i); }
      Q.glow(X0, cy, R * 0.5, COL.gold, 0.4 * grow); Q.star(X0, cy, R * 0.45 * (1 + conv), 0.6 * grow, '#FFF6D8');
      // the field's rim of light rising, the rotating lightning formations (L7), the convergence's streams
      if (!lo) for (let i = 0; i < 3 + s.k; i++) { const an = i / (3 + s.k) * TAU + s.t * 0.9, x = X0 + cos(an) * R, y = Y0 + sin(an) * R * FSY; Q.rbeam(x, y, lerp(x, X0, 0.15), y - H0 * 0.7, Tz * 0.06, COL.gold, 0.35 * grow * (1 - conv), 0.2, 1); }
      if (s.k >= 3 && !lo) for (let i = 0; i < 4; i++) { const an = s.t * 2.2 + i * PI / 2, an2 = an + 0.9, x0 = X0 + cos(an) * R * 0.85, y0 = Y0 + sin(an) * R * 0.85 * FSY - Tz * 0.3, x1 = X0 + cos(an2) * R * 0.85, y1 = Y0 + sin(an2) * R * 0.85 * FSY - Tz * 0.3; P.bolt(Q, x0, y0, x1, y1, Tz * 0.04, 0.6 * grow * (1 - conv), floor(s.t * 14) * 7 + i * 31, 2, 1); }
      if (conv > 0.01) for (let i = 0; i < 8; i++) { const an = i / 8 * TAU, x0 = X0 + cos(an) * R * (1 - conv), y0 = Y0 + sin(an) * R * FSY * (1 - conv); P.bolt(Q, x0, y0, X0, Y0 - Tz * 0.3, Tz * 0.05, 0.8 * conv, floor(s.t * 20) * 13 + i * 17, 2, 1); } }
    /* the powers in the air: lightning down the forelegs (Thunder Claw), arcs between the horns (Roar, Charge), the charge's trail and wing streams, the storm cast's streams; Coronation's aura */
    function actAir(Q, a, Tz) { const ab = a.mi; if (!ab) return; const A = ab.act, P = FX.P, al = (a.alpha == null ? 1 : a.alpha) * (1 - ab.dissolve), lo = lowFx(); if (al < 0.02) return;
      const seedT = floor(g.t * 16) * 13;
      // (v614) Coronation / the last five seconds: thin arcs crawling over the armour between its parts (two at a time, re-picked ~7 Hz), never a veil
      if ((ab.cor || ab.fin5 > 0.3) && !lo) { const kc = ab.cor ? 1 : ab.fin5, sd = floor(g.t * 7); for (let q = 0; q < 2; q++) { const pr = CRAWL[(sd * 3 + q * 5 + (a.mi.ph | 0)) % CRAWL.length]; anW(a, pr[0], AW); anW(a, pr[1], AW2);
          const p0 = FX.W2S(AW.x, AW.y, AW.z), x0 = p0[0], y0 = p0[1], p1 = FX.W2S(AW2.x, AW2.y, AW2.z); P.bolt(Q, x0, y0, p1[0], p1[1], Tz * 0.016, 0.55 * kc * al, seedT + q * 11, 1, 3); } }
      if (ab.da >= 2 && !lo && (ab.clock * 3 % 1) < 0.35) { anW(a, 'hornTipL', AW); anW(a, 'hornTipR', AW2); const p0 = FX.W2S(AW.x, AW.y, AW.z), x0 = p0[0], y0 = p0[1], p1 = FX.W2S(AW2.x, AW2.y, AW2.z); P.bolt(Q, x0, y0, p1[0], p1[1], Tz * 0.025, 0.55 * al, seedT, 1, 3); }
      if (!A) return;
      if (A.kind === 'claw' && A.ph <= 1) { const k2 = A.ph === 0 ? sstep(0.05, CFG.claw.crouch, A.t) : 1; for (let q = 0; q < 2; q++) { anW(a, 'heart', AW); anW(a, q ? 'clawFR' : 'clawFL', AW2); const p0 = FX.W2S(AW.x, AW.y, AW.z), x0 = p0[0], y0 = p0[1], p1 = FX.W2S(AW2.x, AW2.y, AW2.z); P.bolt(Q, x0, y0, p1[0], p1[1], Tz * 0.03, 0.7 * k2 * al, seedT + q * 7, 2, 3); Q.glow(p1[0], p1[1], Tz * 0.35, COL.gold, 0.5 * k2 * al); } }
      if (A.kind === 'roar' && A.t < CFG.roar.plant + 0.2) { const k2 = sstep(0.1, CFG.roar.plant, A.t); anW(a, 'heart', AW); const p0 = FX.W2S(AW.x, AW.y, AW.z), x0 = p0[0], y0 = p0[1]; for (let q = 0; q < 2; q++) { anW(a, q ? 'hornTipR' : 'hornTipL', AW2); const p1 = FX.W2S(AW2.x, AW2.y, AW2.z); P.bolt(Q, x0, y0, p1[0], p1[1], Tz * 0.03, 0.75 * k2 * al, seedT + q * 5, 2, 3); Q.glow(p1[0], p1[1], Tz * 0.4, COL.gold, 0.6 * k2 * al); }
        anW(a, 'mouth', AW); const pm = FX.W2S(AW.x, AW.y, AW.z); Q.glow(pm[0], pm[1], Tz * (0.2 + 0.4 * k2), COL.gold, 0.7 * k2 * al); }
      if (A.kind === 'charge') { const run = A.ph === 'run' || A.ph === 'leap', wind = A.ph === 'wind' ? sstep(0, 0.4, A.pt) : 0;
        if (wind > 0.01 || run) { for (let q = 0; q < 2; q++) { anW(a, q ? 'hornTipR' : 'hornTipL', AW); const p1 = FX.W2S(AW.x, AW.y, AW.z); Q.glow(p1[0], p1[1], Tz * (0.35 + 0.25 * wind), COL.gold, 0.75 * al); Q.star(p1[0], p1[1], Tz * 0.6, 0.6 * al, '#FFF6D8'); } }
        if (run) { const sz = Tz * sizeT(a), X0 = sx(a.x), Y0 = sy(a.y) - ab.z * Tz - sz * 0.3; P.aura(Q, X0, Y0, sz * 0.55, sz * 0.3, 0.3 * al, 5, 1);
          // the golden trail and the afterimages behind it, the wings' curved electrical streams
          const bx = X0 - A.dx * Tz * 2.6, by = Y0 - A.dy * Tz * 2.6 * FSY; P.bolt(Q, bx, by + sz * 0.15, X0, Y0 + sz * 0.15, Tz * 0.06, 0.8 * al, seedT, 3, 0); P.bolt(Q, bx, by - sz * 0.1, X0, Y0 - sz * 0.1, Tz * 0.035, 0.6 * al, seedT + 9, 2, 1);
          if (!lo) for (let q = 0; q < 3; q++) { const o = (q + 1) * 0.55; P.spec(Q, X0 - A.dx * Tz * o * 1.4, Y0 - A.dy * Tz * o * FSY, sz * 0.45, 0, 0, sz * 0.3, 0.25 * al * (1 - q * 0.28), q * 3, 0.2); }
          for (let q = 0; q < 2; q++) { anW(a, q ? 'wing0R' : 'wing0L', AW); const pw = FX.W2S(AW.x, AW.y, AW.z), wx = pw[0], wy = pw[1], mx = wx - A.dx * Tz * 1.1, my = wy - A.dy * Tz * 1.1 * FSY - Tz * 0.45, ex2 = wx - A.dx * Tz * 2.4, ey2 = wy - A.dy * Tz * 2.4 * FSY - Tz * 0.2;   // (each upper wing's curved electrical stream: two links of a feathered beam and a fine arc)
            Q.rbeam(wx, wy, mx, my, Tz * 0.07, COL.gold, 0.6 * al, 1, 0.6); Q.rbeam(mx, my, ex2, ey2, Tz * 0.05, COL.gold, 0.6 * al, 0.6, 0); P.bolt(Q, wx, wy, ex2, ey2, Tz * 0.02, 0.45 * al, seedT + q * 3, 1, 3); } } }
      if (A.kind === 'storm' && A.t > 0.35 && A.t < CFG.storm.cast) { anW(a, 'crown', AW); const u = sstep(0.4, 1.0, A.t), fx2 = lerp(AW.x, A.cx, u), fy2 = lerp(AW.y, A.cy, u), fz2 = lerp(AW.z, 3.6, u), pc = FX.W2S(fx2, fy2, fz2), R = Tz * (0.5 + 1.2 * u);
        for (let i = 0; i < 2; i++) P.cring(Q, pc[0], pc[1] + i * Tz * 0.1, R * (1 - 0.25 * i), 0.35, A.t * (3 + i) * (i ? -1 : 1), 0.8, 6, 0.9 * al, 0.5); Q.glow(pc[0], pc[1], R * 0.8, COL.gold, 0.5 * al); } }
        function air2D(c) { const Tz = Tq(); c.save(); c.globalCompositeOperation = 'lighter';
      for (const s of STORMS) { const X0 = sx(s.x), Y0 = sy(s.y) - 3.6 * Tz, R = s.R * Tz * 0.7; c.globalAlpha = 0.7; c.strokeStyle = COL.gold; c.lineWidth = max(1.5, Tz * 0.1); c.beginPath(); c.ellipse(X0, Y0, R, R * 0.3, 0, 0, TAU); c.stroke(); c.globalAlpha = 0.35; blitSized(c, glowSprite(COL.gold), X0 - R * 0.5, Y0 - R * 0.5, R, R); }
      c.restore(); }
    /* over the body: the newest crown node's flare, the reactor's pulse (light only, small: the model reads on its own) */
    function drawBodyFx(c, a) { if (HFX()) return; /* v721 HD */ const ab = a.mi; if (!ab || !gpu() || !(ab.daT > 0.05)) return; const Q = fgOpen(c), Tz = Tq(); anW(a, 'crown', AW); const [x, y] = FX.W2S(AW.x, AW.y, AW.z), al = a.alpha == null ? 1 : a.alpha;
      Q.glow(x, y, Tz * 0.8, COL.pale, 0.7 * ab.daT * al); Q.ring(x, y, Tz * (0.4 + 0.9 * (1 - ab.daT)), COL.gold, ab.daT * al, Tz * 0.05, 0.4); fgClose(c); }
    /* screen space: the entrance's gathering storm; the ultimate's own */
    function drawCine(c, W, Hh) {
      const dim = HFX() ? 0 : enDim(); if (dim > 0.005) { c.save(); const gr = c.createLinearGradient(0, 0, 0, Hh * 0.5); gr.addColorStop(0, `rgba(14,10,4,${dim * (gpu() ? 0.6 : 1.4)})`); gr.addColorStop(1, 'rgba(14,10,4,0)'); c.fillStyle = gr; c.fillRect(0, 0, W, Hh * 0.5); c.restore(); }
      if (UL && !STG) try { UL.drawCine(c, W, Hh); } catch (e) { wn('ult drawCine', e); }
    }
    /* the summon button: the time left (a golden arc) and the six crown nodes of Divine Authority (blazing in Coronation) */
    function drawBtn(c, b) {
      const a = list().find(q => q.st === 'fight' || q.st === 'awaken'); if (!a || !a.mi) return; const ab = a.mi, R = b.r + 6, life = ab.ready ? cl(a.life / CFG.life) : 1;
      c.save(); c.lineCap = 'round'; c.lineWidth = 4; c.strokeStyle = 'rgba(30,20,4,.75)'; c.beginPath(); c.arc(b.x, b.y, R, 0, TAU); c.stroke();
      c.strokeStyle = ab.fin5 > 0 ? '#FFF0B0' : '#FFD447'; c.beginPath(); c.arc(b.x, b.y, R, -PI / 2, -PI / 2 + TAU * life); c.stroke();
      for (let i = 0; i < 6; i++) { const an = -PI / 2 + (i - 2.5) * 0.24, x = b.x + cos(an) * (R + 8), y = b.y + sin(an) * (R + 8), on = i < ab.da; c.fillStyle = on ? (ab.cor ? '#FFFFFF' : '#FFD447') : 'rgba(255,255,255,.22)'; c.beginPath();
        for (let j = 0; j < 8; j++) { const r2 = j % 2 ? 1.4 : 3.2, a2 = j / 8 * TAU - PI / 2; c.lineTo(x + cos(a2) * r2, y + sin(a2) * r2); } c.closePath(); c.fill(); if (on && ab.cor) { c.globalAlpha = 0.5; c.fillStyle = '#FFD447'; c.beginPath(); c.arc(x, y, 5, 0, TAU); c.fill(); c.globalAlpha = 1; } }
      c.restore(); }
    /* the camera (20b camPick): a charge or a storm cast leans the view a little toward the action; never with a boss awake */
    const CAMP = { x: 0, y: 0, k: 0 }; let camK = 0;
    function camPow() { const a = list().find(q => q.mi && q.mi.act), A = a && a.mi.act, boss = g.boss && !g.boss.dead && g.boss.act !== 'sleep';
      const want = A && !boss && (A.kind === 'charge' || A.kind === 'storm') ? 0.25 : 0; camK += (want - camK) * 0.06; if (camK < 0.01) return null;
      if (A && want) { const cx = A.kind === 'storm' ? A.cx : a.x, cy = A.kind === 'storm' ? A.cy : a.y; CAMP.x += (cx - CAMP.x) * (CAMP.k ? 0.08 : 1); CAMP.y += (cy - 0.6 - CAMP.y) * (CAMP.k ? 0.08 : 1); }
      CAMP.k = camK; return CAMP; }
    // (a power on demand, aimed as the mind would aim it: for showcases and tests)
    function cast(a, kind, tg) { const ab = stOf(a); ab.ready = true; ab.assemble = 1; if (ab.act) interrupt(a); if (!H.near(a.x, a.y, 11).length && !tg) return false; start(a, kind, tg); return true; }
    return { floor: floor2, drawUnder, staged: a => staged(a), covers: () => { if (!STG) return 0; try { return MICH_JUDGE.covers(STG.X); } catch (e) { return 0; } }, skyLit: () => { if (!STG) return 0; try { return MICH_JUDGE.lit(STG.X); } catch (e) { return 0; } }, hd: () => !!HFX(), /* v721 HD */ tick, fin, cast, choose, update, stop, outK, empower: (k, dur) => setBuff(null, k, dur), descent, entrance, interrupt, drawGround, drawFx, drawBodyFx, drawCine, drawBtn, gain, consume, thunder, CFG, FX, SND, BUFF, buffOn, inField,
      camFocus: () => { try { if (STG) return MICH_JUDGE.focus(STG.X, me); if (UL && UL.active()) return UL.cam ? UL.cam() : null; return camPow(); } catch (e) { return null; } },
      glBody: () => glUsable(), get ul() { return UL; }, get storms() { return STORMS; }, get blades() { return DB.filter(b => b.on).length; }, anW, seed: v => { RS = (abs(v | 0) % 2147483646) + 1; } };
  }
  return { create, CFG, BIG, COL, newPose, idlePose, rig, rigAnchor, proj, drawBody };
})();
if (typeof self !== 'undefined') self.MICH_MOVES = MICH_MOVES;
