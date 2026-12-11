/* ---------- (v484 XU) ULTHESS, THE WIDOW OF WORLDS ----------
   The Cathedral of Uncreation's second boss, on the observatory disc: thirty-eight metres of polished black, four fixed world pylons
   (Cinder north, Tide east, Prism south, Seed west: the circuit's order) round a safe central working area.
   Ulthess is a cosmic arachnid: a small black wedge of a HEAD with one flat luminous eye and four thin gold mandibles, eight elongated
   ivory LEGS that bend at mismatched angles, and a hollow ABDOMEN eighteen metres across that is nothing but a rigid cage of broad
   porcelain ribs round dark empty space, four great openings in it, a miniature Cinder, Tide, Prism and Seed world floating in each.
   Her cage hangs BEYOND the rim, raised (it never covers the floor); she keeps to the northern arc of the rim and lowers her head and
   her two front joints into reach: those three are the targets, one health pool. Six leg tips stand in small star-filled apertures on
   the rim; the last pair vanish into apertures beside her and come out of others far round the rim.
   THE FEEDING CYCLE (the counter, CATH_FEED 20zzl2b): one abdominal world overloads and its OUTPUT symbol brightens; stand in the ring
   of the pylon whose world CONSUMES that output (Cinder gives Heat: Tide takes it). A whole channel drains it: the world dims and
   she STAGGERS for eight seconds, head on the floor (x1.6). A wrong ring names the mismatch and leaves time to cross to the right one.
   Left to run out, the overload is released as that world's heavy pattern: avoidable, nothing healed, nothing undone.
   BETWEEN OVERLOADS: THREADS BETWEEN WORLDS (two far leg tips step out of rim apertures and a gold thread joins them: the lane it
   outlines is cut two seconds later; the tips never move once they are down); THE ORBITAL STEP (the four outer sectors numbered in the
   order they will be struck, only two armed at a time, a leg coming down out of a rim aperture into each: step behind the last one
   struck); BORROWED SEASON (the active world lends its pattern: Cinder a cone, Tide a widening ring with one open gate, Prism a
   straight beam, Seed two growing root circles: each shown alone before it is ever paired with an overload).
   AT HALF HEALTH the rib cage opens and the four worlds stand clear. Every overload after it ECHOES: "1" drains on the first channel,
   "2" lands two seconds later at the SAME ring: hold it. A thread is laid beside the ring meanwhile: the ring itself is never crossed.
   IT DIES by folding: the worlds rise back to their orbits, the cage goes out, the eight legs lay themselves down into a circular
   bridge, and where the abdomen hung a black opening shows a quiet procession carrying a luminous image of the pet toward the
   sanctuary. The pet beside you is alive.
   v486 ZU, HARDER AND HUNTING: health x3, blows x1.4 (each blow's own factor keeps it under ~90% of the pet's health); she scuttles
   round the rim and, between the mechanics, STEPS ONTO THE DISC to strike the pet with her body: THE SPEAR (two quick stabs of a
   raised front leg, "1" then "2"), MANDIBLE SNAP (close to her head), THE POUNCE (from the rim to where the pet stands; her head stays
   down a moment after, x1.3), A WORLD FLUNG (a small copy of one of her worlds thrown at the pet; two in the second phase). Each is lit
   on its spot / wedge before it strikes and wound up in her body; none starts while an overload is live, each spares the right ring.
   Drawn by ULTHESS_GL (20zzl2a) on this file's skeleton (RIG.pose); the plain 2D below without WebGL. */
const CATH_ULTHESS = (() => {
  const R = 19;
  const arena = { R, carve(set, C) {}, start(C) { return { x: C.x + 0.5, y: C.y + 10.5 }; } };
  /* the stage's piece for the rift (XC's bossMake): the fight needs nothing from it (the pylons are the fiend's own props) */
  function make(X, self, H) { const FC = X && X.M && X.M.FC, C = FC ? { x: FC.x, y: FC.y, R } : { x: 28, y: 28, R };
    const mod = { C, R, kind: 'ulthess', pylons: CATH_FEED.ORDER.map((w, i) => ({ w, x: C.x + Math.cos(-Math.PI / 2 + i * Math.PI / 2) * 6.4, y: C.y + Math.sin(-Math.PI / 2 + i * Math.PI / 2) * 6.4 })), bridge: null, drawGround() {}, drawOver() {}, update() {} };
    make.last = mod; return mod; }
  return { arena, make };
})();
RiftFiend.define({ id: 'ulthess', hpK: 1.68, dmgK: 3.71,   /* v486 ZU: the user's "3x the hp, 1.4x the damage": 0.56 x 3, 2.65 x 1.4 (every blow's own factor keeps it under ~90% of the pet's health: DMK below). v484 XD: 0.56 / 2.65 measured (a practised clear ~2:00); before 2.4 / 3.1 */ name: 'Ulthess', title: 'The Widow of Worlds', color: '#E5DFC9', glow: '#9CF0DE', accent: '#F0D9A0', biome: 'orrery', r: 2.2, els: ['light', 'dark'], phases: 2, cuts: [1, 0.5] }, (() => {
  const { TAU } = RiftFiend, PI = Math.PI;
  const decay = (v, dt, k) => Math.max(0, (v || 0) - dt * k), toward = (v, w, dt, k) => (v || 0) + (w - (v || 0)) * Math.min(1, dt * k), lerp = (a, b, u) => a + (b - a) * u;
  const smooth = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
  const angTo = (a, b) => { let d = b - a; while (d > PI) d -= TAU; while (d < -PI) d += TAU; return d; };
  const add3 = (a, b, k) => [a[0] + b[0] * (k == null ? 1 : k), a[1] + b[1] * (k == null ? 1 : k), a[2] + b[2] * (k == null ? 1 : k)], sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul3 = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len3 = a => Math.hypot(a[0], a[1], a[2]), norm3 = a => { const l = len3(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, lerp3 = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
  const sfx = (FX, k, ...a) => { try { const f = FX.H && FX.H.sfx && FX.H.sfx[k]; if (f) f(...a); } catch (e) { /* (no such sound) */ } };
  const RM = () => { try { return typeof reduceMotion !== 'undefined' && !!reduceMotion; } catch (e) { return false; } };   // (reduced motion: no idle sway, no bobbing, no camera pull)
  const rgba = (h, a) => { const n = parseInt(h.slice(1, 7), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${Math.max(0, Math.min(1, a))})`; };
  const PAL = { BONE: '#E5DFC9', BONE_HI: '#F6F1E0', BONE_D: '#A9A088', PLUM: '#171222', GOLD: '#B89A60', GOLD_HI: '#F0D9A0', TELL: '#F2C25E', MINT: '#9CF0DE', CORAL: '#E58A87', INK: '#0C0914' };   // (TELL: her own strikes' gold, strong enough to read on the ivory floor)
  const WCOL = { cinder: '#F0907F', tide: '#9CF0DE', prism: '#FFF6E0', seed: '#CFE8A0' }, WNAME = { cinder: 'CINDER', tide: 'TIDE', prism: 'PRISM', seed: 'SEED' };
  const R = CATH_ULTHESS.arena.R, NORTH = -PI / 2, ARC = 1.72, SAFE_R = 9.2;
  /* v486 ZU: HER BODY ON THE DISC. Between the mechanics she strikes at the pet herself: she scuttles round the rim (faster) and
     steps in onto the disc (adv: how far her body frame has come in from the rim, tiles), every blow told by a glow on the spot or
     line it will strike and by her wind-up (a leg raised and drawn back, the mandibles spread, a world swelling in its opening, the
     body coiled low), dodgeable by a step or the roll. None starts while an overload is live (the pet may be channelling) and every
     one spares the right ring. DMK: each blow's share of her m.dmg (the define's dmgK x1.4 made m.dmg 0.77 of the bench pet's health:
     the mechanics' old 1.45..1.5 would be 112-115%, so they are held to 1.15 (88%), the direct blows 0.42..0.58 (32-45%)). */
  const ADV_MAX = 7.2, DMK = { mech: 1.15, foot: 0.45, jab: 0.42, snap: 0.5, pounce: 0.58, shot: 0.52 }, ADVK = [0.85, 0.42, 0], DCOL = '#F6BC62';
  /* ---- her body (tiles; the body frame: u toward the disc's centre, v to her left, h up; its origin the rim point she stands at) ---- */
  // the cage: an ellipsoid (half-axes a along the body, b across, c up) seen only as the frames round its openings: each a closed rib
  // on the ellipsoid at (x along the axis -1..1, psi round it: 0 the dorsal line, + toward her left), rx / rp its half sizes
  // (v484 XU takeover: 0.8 of the spec's eighteen metres, nearer and lower, as Irix's 3/4: from the gameplay camera the cage's front
  // openings and their worlds now stand inside the phone's view while the pet fights at her head; the whole of her in an overload's pull-back)
  // (polish: broader across and nearly level, its rear no higher than its front: from the camera in front of her it reads as a long
  // low body lying behind the head, not an upright egg)
  const CAGE = { a: 7.3, b: 6.3, c: 3.9, at: [-9.3, 0, 5.0], pitch: 0.04,
    loops: [ { x: 0.42, p: 0.8, rx: 0.37, rp: 0.62, w: 0.66, win: 0 }, { x: -0.42, p: 0.8, rx: 0.37, rp: 0.62, w: 0.66, win: 2 },      // the four great openings (two a side), dorsal
      { x: 0.4, p: 2.12, rx: 0.33, rp: 0.5, w: 0.52 }, { x: -0.4, p: 2.12, rx: 0.33, rp: 0.5, w: 0.52 },                                  // the flank's lower openings
      { x: 0.0, p: 2.86, rx: 0.5, rp: 0.2, w: 0.42 } ],                                                                                 // the belly's slit
    world: [[3.15, 2.7, 1.15], [3.15, -2.7, 1.15], [-3.0, 2.7, 1.15], [-3.0, -2.7, 1.15]], worldR: 1.7,
    crown: [[0.5, 2.0, 8.2], [0.5, -2.0, 8.2], [0.1, 5.4, 6.9], [0.1, -5.4, 6.9]] };   // (half health on: the worlds come forward out of the open cage to hang in an arc over her head, in the body frame)   // cinder (front left), tide (front right), prism (rear left), seed (rear right)
  const cagePt = (x, p, k) => { const s = Math.sqrt(Math.max(0, 1 - x * x)) * (k || 1); return [CAGE.a * x * (k || 1), CAGE.b * s * Math.sin(p), CAGE.c * s * Math.cos(p)]; };
  const loopPt = (L, s, sd) => { const e = 2.5, cs = Math.cos(s), sn = Math.sin(s), cx = Math.sign(cs) * Math.pow(Math.abs(cs), 2 / e), sx = Math.sign(sn) * Math.pow(Math.abs(sn), 2 / e); return [L.x + L.rx * cx, sd * (L.p + L.rp * sx)]; };
  // the legs: hips along the thorax, three segments each (their lengths differ: the knees stand at mismatched heights)
  const HIPU = [1.15, 0.35, -0.5, -1.3], LEN = [[3.1, 3.3, 2.6], [5.7, 5.9, 5.4], [8.3, 8.7, 6.0], [5.6, 5.4, 3.6]], LENK = [[1, 0.93], [1.07, 0.98], [0.96, 1.06], [1, 0.9]], LEAN = [0.2, 0.36, 0.5, 0.3], TWIST = [[0.5, 0.36], [0.82, 1.02], [1.12, 0.9], [0.7, 0.92]];   // (TWIST: how far each knee leans out from over its leg, her left's then her right's: no two alike)
  const DEL = [0.3, 0.62, 0.98], RAD = [R - 3.0, R - 0.95, R - 0.75];
  const rimPt = (C, a, r) => [C.x + Math.cos(a) * r, C.y + Math.sin(a) * r, 0];
  const GG = () => (typeof ULTHESS_GL !== 'undefined' ? ULTHESS_GL : null), ggGPU = () => { const o = GG(); try { return !!(o && o.gpu()); } catch (e) { return false; } };
  const A0 = CATH_ULTHESS.arena;
  let PEND = null;   // (the feed made with the arena's props, taken by the fight's init)
  const feedOf = C => CATH_FEED.make({ C: { x: C.x + 0.5, y: C.y + 0.5 }, r: 6.4, lead: 7.5, channel: 2.2, echoGap: 2.0, echoHold: 1.1 });

  // (what the functions below the fight's table share: declared before it, as nothing after a return is initialised)
  const homeOf = (M, k, sd) => rimPt(M.C, M.th - sd * DEL[k] * (k === 0 ? 1 + 0.06 * (M.adv || 0) : 1), RAD[k] - Math.max(0, M.adv || 0) * ADVK[k]);   // (v486 ZU: the front tips come in with her as she steps onto the disc, the second pair part way, the last pair stays on the rim)
  const farLeg = (M, i) => M.legs.find(Lg => Lg.k === 3 && Lg.sd === (i % 2 ? -1 : 1));
  const cancelTells = M => { M.tells.length = 0; };
  const CYC1 = ['thread', 'season', 'overload', 'step', 'season', 'overload'], CYC2 = ['thread', 'overload', 'step', 'season', 'overload'];
  const DIRECT = { jab: 1, snap: 1, pounce: 1, shot: 1 };   // (v486 ZU: her direct strikes, by name)
  const rest = (FX, m, M, w) => { m.act = 'idle'; m.actT = 0; M.wait = w * 0.8 / (FX.S.fast || 1); M.tg.brace = 0; };   // (v486 ZU: her rests x0.8)
  const SSN_SAY = { cinder: ['BORROWED SEASON · CINDER', 'A CONE of heat from her eye: step out to its side'], tide: ['BORROWED SEASON · TIDE', 'A ring WIDENS from her: pass through its open gate'], prism: ['BORROWED SEASON · PRISM', 'A straight BEAM: step off its line'], seed: ['BORROWED SEASON · SEED', 'Two root circles GROW: leave them before they close'] };
  return {
    arenaR: A0.R, carve: A0.carve, start: A0.start, firstAct: 'idle', artY: 0.86, ambient: 'sparkles',
    artPoses: [
      { name: 'at the north rim: head lowered, the cage closed', mem: { th: NORTH, low: 0.55 } },
      { name: 'an overload: Cinder flares (its output over it)', mem: { th: NORTH, low: 0.4, wk: [1, 0, 0, 0], brace: 1 } },
      { name: 'the Orbital Step: a far leg raised over its sector', mem: { th: NORTH + 0.5, low: 0.2, farDemo: 1 } },
      { name: 'staggered: head on the floor, Tide dimmed', mem: { th: NORTH - 0.4, low: 1, stag: 1, wd: [0, 1, 0, 0] } },
      { name: 'the cage open (half health)', mem: { th: NORTH, low: 0.5, open: 1 } },
      { name: 'at the east end of her arc', mem: { th: NORTH + 1.6, low: 0.6 } },
      { name: 'dead: the legs a circular bridge, the black opening', mem: { th: NORTH, low: 1, endDemo: 1 } },
      { name: 'v486: the Spear (on the disc, a leg raised, "1" lit)', mem: { th: NORTH, adv: 3.2, dirDemo: 'jab' } },
      { name: 'v486: Mandible Snap (the wedge lit, mandibles spread)', mem: { th: NORTH, adv: 2.5, dirDemo: 'snap' } },
      { name: 'v486: the Pounce (coiled on the rim, the landing lit)', mem: { th: NORTH, dirDemo: 'pounce' } },
      { name: 'v486: A World Flung (Tide in flight, Seed swelling)', mem: { th: NORTH, dirDemo: 'shot' } }],
    phaseNames: ['The Feeding Cycle', 'The Cage Opens'],
    props(C) { PEND = feedOf(C); return PEND.props(); },
    drawProp(c, FX, p, X, Y, T, t) { const F = (FX.mem && FX.mem.F) || PEND; if (F && p.kind === 'feedpylon') F.drawPylon(c, p, X, Y, T, t || 0); },
    paintGround(c, A2) { let done = false; try { done = typeof CATH_PIECES !== 'undefined' && CATH_PIECES && typeof CATH_PIECES.arenaFloor === 'function' && CATH_PIECES.arenaFloor(c, 'ulthess', A2) === true; } catch (e) { done = false; }   // (XE's floor: the land's material, its inlay, the constellation, the coping)
      if (!done) paintDisc(c, A2); paintMarks(c, A2); },
    sky(c, W, H, t, cam, T) { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0B0816'); g.addColorStop(0.6, '#171222'); g.addColorStop(1, '#0B0816'); c.fillStyle = g; c.fillRect(0, 0, W, H); },
    overlay(c, FX, t, T) { { const o = GG(); if (o && o.overlay(c, FX, t, T)) return; } drawOverlay(c, FX, t, T, false); },
    RIG: { R, CAGE, cagePt, loopPt, LEN, PAL, WCOL, pose: (m, M) => pose(m, M), overLabels: (c, FX, t, T) => groundLabels(c, FX, t, T), airLabels: (c, FX, T, t) => airLabels(c, FX, T, t), tellShape, vOf, procession, bridgePts, foldPt, demo, legIK, DMK, DCOL, shotAt },
    get MODEL() { return GG(); }, preload(P) { const o = GG(); return o ? o.preload(P) : []; },
    /* ---- the fight ---- */
    init(FX) { const M = FX.mem, m = FX.m, C = { x: FX.C.x + 0.5, y: FX.C.y + 0.5 }; m.noTouch = true;
      const F = PEND && Math.abs(PEND.C.x - C.x) < 0.01 ? PEND : feedOf(FX.C); PEND = null;
      Object.assign(M, { C, R, F, bt: 0, th: NORTH, wantTh: NORTH, low: 0.2, open: 0, brace: 0, stag: 0, recoil: 0, look: 0, drop: 1, dead: 0,
        tg: { low: 0.55, open: 0, brace: 0 }, wk: [0, 0, 0, 0], wd: [0, 0, 0, 0], season: -1, seasonK: 0,
        legs: [], tells: [], strikes: [], thread: null, step: null, ssn: null, ovr: null, picks: 0, nextAct: null, wait: 1.6, seen: {}, taught: {}, taughtN: 0, ovN: 0, ssN: 0, stunKind: null, wasStun: false, end: null,
        adv: 0, lunge: 0, jaw: 0, hop: 0, dir: null, shots: [], dirLeft: 0, dirN: 0, lastDir: null, lookMax: 0.6,   // (v486 ZU: her body on the disc)
        stat: { threads: 0, threadHit: 0, steps: 0, sectors: 0, sectorHit: 0, seasons: [], seasonHit: 0, overloads: [], drains: 0, fails: 0, wrongs: 0, echoes: 0, heavy: 0, staggers: 0, footHit: 0, order: [],
          jabs: 0, jabHit: 0, snaps: 0, snapHit: 0, pounces: 0, pounceHit: 0, shots: 0, shotHit: 0, direct: 0, directHit: 0, dirInOv: 0 } });
      M.tg.adv = 0;
      // the feed's calls: a pulse, a drain (the stagger), a failure (the heavy world attack)
      F.o.src = w => { const J = M.J, i = CATH_FEED.ORDER.indexOf(w), q = J && J.worlds[i]; return q ? { x: q.p[0], y: q.p[1], z: q.p[2] } : null; };
      F.o.onPulse = (F2, ov, n) => { M.recoil = 0.6; sfx(FX, 'chime', 520 + n * 160, 0.5); if (n === 1 && ov.echo) { M.stat.echoes++; FX.H.banner('ECHO', 'It pulses again in two seconds: HOLD the same ring for "2"', PAL.MINT, 1.6, true); echoThread(FX, M, ov); } };
      F.o.onDrain = (F2, ov) => drained(FX, M, ov);
      F.o.onFail = (F2, ov) => overloadFailed(FX, M, ov);
      F.o.onWrong = (F2, ov, i) => { M.stat.wrongs++; sfx(FX, 'thud'); };
      for (const sd of [1, -1]) for (let k = 0; k < 4; k++) M.legs.push({ sd, k, tip: null, from: null, to: null, u: 1, ap: 1, far: null, ext: 1 });
      const h = headFloor(M); m.x = h[0]; m.y = h[1]; m.act = 'enter'; settleLegs(M); M.J = pose(m, M);
      try { const md = CATH_ULTHESS.make.last; if (md) { md.F = F; md.M = M; } } catch (e) { /* (no stage piece) */ } },
    phase(FX, p) { const M = FX.mem, m = FX.m; endAll(FX, m, M, true); m.stunT = 0; M.recoil = 1;
      if (p >= 2) { M.tg.open = 1; sfx(FX, 'crash'); FX.H.after(0.9, () => FX.H.banner('THE CAGE OPENS', 'Every overload now ECHOES: hold the right ring for "1" and "2" · a thread is laid beside it', PAL.MINT, 3.2, true)); } },
    ai(FX, m, dt) { const M = FX.mem; m.actT += dt; m.noTouch = true; stepAct(FX, m, M, dt); FX.parts(bodyParts(m, M)); },
    stunned(FX, m, dt) { const M = FX.mem; m.noTouch = true; M.tg.low = 1; M.tg.brace = 0; M.stag = toward(M.stag, 1, dt, 5); FX.parts(bodyParts(m, M));
      if (Math.random() < dt * 5) { const J = M.J; if (J) FX.H.part({ kind: 'spark', x: J.head.eye[0] + FX.rnd(-0.6, 0.6), y: J.head.eye[1] - J.head.eye[2] - 0.2, vx: FX.rnd(-1.2, 1.2), vy: -1.3, drag: 0.6, life: 0.6, max: 0.6, size: 2.4, color: Math.random() < 0.5 ? PAL.MINT : PAL.GOLD_HI }); } },
    update(FX, dt) { const M = FX.mem, m = FX.m; if (!m || !M.stat) return; M.bt += dt; const stun = m.stunT > 0 && !m.dead, me = FX.me;
      if (M.end) { stepEnd(FX, m, M, dt); ease(M, dt); M.J = pose(m, M); return; }
      if (!stun && M.wasStun) { M.wasStun = false; M.stunKind = null; M.recoil = 0.5; M.tg.low = 0.55; FX.H.text(m.x, m.y - 2.4, 'She gathers her legs', PAL.MINT, 13); sfx(FX, 'whoosh'); } else if (stun) M.wasStun = true;
      if (!stun) M.stag = toward(M.stag, 0, dt, 2.5);
      if (m.act === 'enter') { const e = FX.S.enterT || 0; M.drop = 1 - smooth(e / 2.6); M.tg.low = e > 2 ? 0.55 : 0.1; }
      else M.drop = toward(M.drop, 0, dt, 4);
      if (!M.taughtFirst && m.act === 'idle') { M.taughtFirst = true; FX.H.banner('ULTHESS', 'Strike her HEAD and FRONT JOINTS · when a world OVERLOADS, stand in the ring of the world that TAKES its output', PAL.MINT, 3.6, true); }
      M.F.update(dt, FX.S.roarT > 0 ? null : me);
      const ov = M.F.ov; for (let i = 0; i < 4; i++) { const on = ov && ov.w === CATH_FEED.ORDER[i]; M.wk[i] = toward(M.wk[i], on && (ov.st === 'charge' || ov.st === 'echo') ? 1 : M.season === i ? 0.55 * M.seasonK : M.shots.some(q => q.wi === i && q.t < 0) ? 0.8 : 0, dt, 4); M.wd[i] = on && ov.st === 'drained' ? Math.max(M.wd[i], ov.dim) : decay(M.wd[i], dt, stun ? 0 : 0.12); }
      M.seasonK = toward(M.seasonK, M.ssn ? 1 : 0, dt, 3);
      tellsStep(FX, M, dt); legsStep(FX, M, m, dt);
      const lm = M.lookMax || 0.6, lookT = M.lookAt != null ? clamp(M.lookAt, -lm, lm) : clamp(angTo(M.th + PI, Math.atan2(me.y - m.y, me.x - m.x)), -lm, lm); M.look = toward(M.look, stun ? 0 : lookT, dt, M.lookAt != null ? 6 : 2.5);
      M.recoil = decay(M.recoil, dt, 2.2); if ((m.hitSq || 0) > 0.5) M.recoil = Math.max(M.recoil, 0.3);
      M.strikes = M.strikes.filter(k => (k.t += dt) < (k.life || 0.7)); shotsStep(FX, M, dt);   // (v486 ZU: the shock rings age here, every act's; the flung worlds fly)
      ease(M, dt); { const h = headFloor(M); m.x = h[0]; m.y = h[1]; } M.J = pose(m, M); },
    dmgK(FX, m) { const M = FX.mem; if (!M || !M.stat) return 1; M.recoil = Math.max(M.recoil || 0, 0.3); if (M.end) return 0; return m.stunT > 0 && M.stunKind === 'drain' ? 1.6 : M.dir && M.dir.k === 'pounce' && M.dir.st === 'land' ? 1.3 : 1; },   // (v486 ZU: x1.3 while her head is down after a pounce: an opening for a pet that dodged it)
    camFocus(FX, m) { const M = FX.mem, me = FX.me; if (!M || !M.stat) return null; if (M.end) { const b = M.end.bc; return { x: lerp(m.x, b[0], 0.5), y: lerp(m.y, b[1], 0.5) - 1, k: 0.7, zoom: 0.44 }; } if (m.dead) return null;
      if (m.act === 'enter') return { x: m.x, y: m.y - 7, k: 0.7, zoom: 0.4 };
      // (her cage hangs far up the screen: the view leans toward it, the pet kept in frame; as a world begins to overload the view
      // pulls back to it for a moment, so which world it is can be seen from anywhere on the disc)
      const O = M.ovr, J = M.J; let fx = m.x, fy = m.y - 7.5, k = 0.5, cap = 6.5, zoom = 0.39;   // (v484 XU takeover: a little wider, leaning further up: her cage's front openings in view)
      if (O && O.t < 2.6 && J && FX.S.phase < 2 && !RM()) { const w = J.worlds[CATH_FEED.ORDER.indexOf(O.w)]; fx = w.p[0]; fy = w.p[1] - w.p[2] + 6; k = 0.72; cap = 19; zoom = 0.3; }
      let ox = (fx - me.x) * k, oy = (fy - me.y) * k; const od = Math.hypot(ox, oy); if (od > cap) { ox *= cap / od; oy *= cap / od; } return { x: me.x + ox, y: me.y + oy, k: 1, zoom }; },
    ending(FX, m) { const M = FX.mem; endAll(FX, null, M, true); FX.noParts(); M.F.cancel();
      const J = M.J || pose(m, M), Fr = frameOf({ C: M.C, th: M.th, adv: 0 }), bc = [Fr.B[0] - Fr.f[0] * 6.0, Fr.B[1] - Fr.f[1] * 6.0, 0];   // (v486 ZU: the bridge beyond the rim even if she fell on the disc)
      M.end = { t: 0, bc, br: 6.6, f: J.f, l: J.l, from: null, pet: petPicture(FX) }; M.tg.low = 1; M.tg.brace = 0; M.recoil = 1; sfx(FX, 'hum');
      try { const md = CATH_ULTHESS.make.last; if (md) md.bridge = { x: bc[0], y: bc[1], r: 6.6 }; } catch (e) { /* (no stage piece) */ }
      try { if (typeof CATH_SKY !== 'undefined' && CATH_SKY.set) CATH_SKY.set('orbit', 1); } catch (e) { /* (no sky) */ }
      return { title: 'THE WIDOW FOLDS', sub: 'Her legs lie down into a bridge · the worlds return to their orbits · your Cocopet stands beside you, alive', col: PAL.MINT, delay: 9.2, bannerAt: 5.6, fanfareAt: 7.6, quiet: true, slow: 0.6 }; },
    get keep() { return ggGPU() ? null : { every: 2, pad: 3 }; },
    draw(c, FX, m, X, Y, T, t) { const Y1 = Y + (m.z || 0) * T * 4; { const o = GG(); if (o && o.draw(c, FX, m, X, Y1, T, t)) return; } drawUlthess(c, FX, m, X, Y1, T, t); },
    drawObj() {},
    drawFx(c, FX, T, t) { { const o = GG(); if (o && o.drawFx(c, FX, T, t)) return; } const M = FX.mem, m = FX.m; if (m && m.dead && M && M.end) drawUlthess(c, FX, m, FX.sx(m.x), FX.sy(m.y), T, t); drawAir(c, FX, T, t); },
  };

  /* ======================= where everything is ======================= */
  function frameOf(M) { const th = M.th, cu = Math.cos(th), su = Math.sin(th), C = M.C, rr = R - (M.adv || 0), B = [C.x + cu * rr, C.y + su * rr, 0], f = [-cu, -su, 0], l = [su, -cu, 0];   // (v486 ZU: rr: her frame comes in off the rim as she steps onto the disc)
    return { B, f, l, W: (u, v, h) => [B[0] + f[0] * u + l[0] * v, B[1] + f[1] * u + l[1] * v, h] }; }
  function headFloor(M) { const Fm = frameOf(M); return Fm.W(4.4, 0, 0); }
  // a leg's three bones from hip to tip: the last bone stands over its tip (leaning back toward the hip), the first two bend upward
  function legIK(hip, tip, L, lean, tw, out) { const d = sub3(tip, hip), hz = norm3([d[0], d[1], 0]), up = [0, 0, 1];
    let k2 = add3(tip, norm3(add3(mul3(up, Math.cos(lean)), mul3(hz, -Math.sin(lean)))), L[2]);
    const e = sub3(k2, hip), D = len3(e) || 1e-3, dd = Math.min(L[0] + L[1] - 0.02, Math.max(Math.abs(L[0] - L[1]) + 0.02, D)), ed = mul3(e, 1 / D);
    if (D > dd) k2 = add3(hip, ed, dd);
    const ca = clamp((L[0] * L[0] + dd * dd - L[1] * L[1]) / (2 * L[0] * dd), -1, 1), al = Math.acos(ca);
    let side = cross3(ed, up); if (len3(side) < 1e-4) side = [1, 0, 0]; side = norm3(side); let pu = norm3(cross3(side, ed)); if (pu[2] < 0) pu = mul3(pu, -1);
    if (out && dot3(side, out) < 0) side = mul3(side, -1);   // (toward her own side: away from the cage)
    const bend = norm3(add3(mul3(pu, Math.cos(tw)), mul3(side, Math.sin(tw))));
    const k1 = add3(add3(hip, ed, Math.cos(al) * L[0]), bend, Math.sin(al) * L[0]);
    return { k1, k2 }; }
  function pose(m, M) { const Fm = frameOf(M), W = Fm.W, f = Fm.f, l = Fm.l, bt = M.bt || 0, low = clamp(M.low == null ? 0.5 : M.low, 0, 1), stag = M.stag || 0, rc = M.recoil || 0, dead = M.dead || 0, drop = (M.drop || 0) * 16 + (M.hop || 0);   // (v486 ZU: hop: the pounce's leap lifts the whole of her)
    const still = RM() ? 0 : 1, br = Math.sin(bt * 0.9) * 0.16 * (1 - stag) * (1 - dead) * still, sag = stag * 1.1 + (M.brace || 0) * 0.5, up = [0, 0, 1];
    const TC = W(0.1, 0, 4.4 - sag * 0.9 - low * 0.5 + br * 0.4 + drop), open = clamp(M.open || 0, 0, 1.6);
    // the cage
    const pt = CAGE.pitch + rc * 0.03 - stag * 0.06, A = norm3(add3(mul3(f, Math.cos(pt)), up, -Math.sin(pt))), Uv = norm3(add3(mul3(up, Math.cos(pt)), f, Math.sin(pt))), Lv = l;
    const ac = add3(W(CAGE.at[0], 0, CAGE.at[2] - sag * 0.8 + br + drop), A, -rc * 0.25);
    const worlds = CAGE.world.map((q, i) => { const ris = (M.rise && M.rise[i]) || 0, bob = Math.sin(bt * 0.8 + i * 1.7) * 0.14 * still, fwd = smooth((Math.min(1, open) - 0.25 - (i > 1 ? 0.12 : 0)) / 0.6), cq = CAGE.crown[i];
      const home = add3(add3(add3(ac, A, q[0]), Lv, q[1]), Uv, q[2] + bob), hang = W(cq[0], cq[1], cq[2] - sag * 0.5 + bob * 1.4 + drop), mid = add3(lerp3(home, hang, 0.5), up, 3.2), p = fwd <= 0 ? home : fwd >= 1 ? hang : lerp3(lerp3(home, mid, fwd), lerp3(mid, hang, fwd), fwd), win = add3(add3(add3(ac, A, q[0]), Lv, q[1] * 1.25), Uv, q[2] + 2.6);
      return { w: CATH_FEED.ORDER[i], i, p: [p[0] + ris * (i % 2 ? 2.2 : -2.2), p[1] - ris * 3, p[2] + ris * 15], r: CAGE.worldR * (1 - 0.14 * fwd) * (1 - 0.45 * smooth(ris)) * (1 + 0.1 * (M.wk ? M.wk[i] : 0) * Math.sin(bt * 9) * still), k: M.wk ? M.wk[i] : 0, dim: M.wd ? M.wd[i] : 0, al: 1 - smooth((ris - 0.55) / 0.45), fwd, win }; });
    // the head: a wedge on a short neck, lowered into reach; it turns a little to follow the pet
    const hz0 = lerp(3.1, 1.0, low) - stag * 0.25 + br * 0.3 + drop, yaw = (M.look || 0) * (1 - stag), cy = Math.cos(yaw), sy = Math.sin(yaw), fy = [f[0] * cy + l[0] * sy, f[1] * cy + l[1] * sy, 0], ly = [l[0] * cy - f[0] * sy, l[1] * cy - f[1] * sy, 0];
    const lun = M.lunge || 0, hp = 0.16 + low * 0.14 + stag * 0.1 - rc * 0.12 + 0.16 * lun, hx = norm3(add3(mul3(fy, Math.cos(hp)), up, -Math.sin(hp))), hzv = norm3(add3(mul3(up, Math.cos(hp)), fy, Math.sin(hp)));
    const HS = 1.3, hb = add3(W(2.5, 0, Math.max(0.55, hz0 - 0.35 * lun)), fy, lun * 1.25), tipH = add3(hb, hx, 2.5 * HS), eye = add3(add3(hb, hx, 1.05 * HS), hzv, 0.42 * HS);   // (v486 ZU: lun: the head drawn back (< 0) for a snap, then darting forward and down)
    const n0 = W(1.5, 0, TC[2] - 0.3), neck = [n0, lerp3(n0, hb, 0.36), lerp3(n0, hb, 0.7), hb].map((p, i) => i === 1 || i === 2 ? add3(p, up, 0.35 * Math.sin(i * 1.4) * (1 - low * 0.5)) : p);
    // the legs
    const legs = (M.legs || []).map(Lg => { const k = Lg.k, sd = Lg.sd, si = sd > 0 ? 0 : 1, hip = W(HIPU[k], sd * 1.3, TC[2] - 0.15 + 0.1 * k), tw = TWIST[k][si], LL = [LEN[k][0] * LENK[k][si], LEN[k][1] * LENK[k][si], LEN[k][2]];
      let tip = Lg.tip || W(4, sd * 5, 0), far = null, apNear = null;
      if (k === 3) { apNear = add3(W(-2.6 - (M.brace || 0) * 0.4, sd * (10.4 - si * 0.9), 2.4 + si * 0.7 + br * 0.5 + drop), up, Math.sin(bt * 0.7 + sd) * 0.25 * still); tip = apNear;
        if (Lg.far) { const z0 = 6.2, e = clamp(Lg.ext, 0, 1), top = [Lg.far.x, Lg.far.y, z0]; far = { top, tip: [Lg.far.x, Lg.far.y, lerp(z0 - 0.6, 0, e)], ext: e, lift: Lg.far.lift || 0 }; } }
      else tip = [tip[0], tip[1], (tip[2] || 0) + drop];
      const ik = legIK(hip, tip, LL, LEAN[k] + (k === 0 ? stag * 0.25 : 0), tw * (1 - 0.35 * stag), mul3(l, sd));
      return { sd, k, hip, k1: ik.k1, k2: ik.k2, tip, far, apNear, ap: Lg.ap, planted: Lg.u >= 1 }; });
    const J = { B: Fm.B, f, l, W, th: M.th, TC, ab: { c: ac, A, Lv, Uv, open }, worlds, head: { hb, hx, hy: ly, hz: hzv, tip: tipH, eye, low, s: HS, jaw: M.jaw || 0 }, neck, legs, headF: W(4.4, 0, 0), low, stag, dead };
    J.glow = dirGlow(M, J); J.shots = (M.shots || []).map(q => shotAt(q, J)).filter(Boolean); return J; }
  /* v486 ZU: the wind-up's light on her own body (the model's halos, the 2D's glow): the raised spear tip, the spread mandibles, the
     coiled body's front tips, the world swelling in its opening; k rises as the blow comes due */
  function dirGlow(M, J) { const D = M.dir, out = []; if (!D || M.end) return out; const s = D.cur, u = s ? clamp((s.t - s.arm) / s.T, 0, 1) : clamp(D.t / 0.6, 0, 1), k = 0.35 + 0.65 * u;
    if (D.k === 'jab') { const Lg = J.legs.find(q => q.k === 0 && q.sd === D.sd); if (Lg) out.push({ p: Lg.tip, r: 1.4 + 0.8 * u, col: DCOL, k, aim: s && !s.done ? [s.tx, s.ty, 0] : null }); }
    else if (D.k === 'snap') { out.push({ p: J.head.eye, r: 1.6 + 0.9 * u, col: DCOL, k }); out.push({ p: add3(J.head.hb, J.head.hx, 2.2 * J.head.s), r: 1.2 + 0.6 * u, col: PAL.GOLD_HI, k: k * 0.8 }); }
    else if (D.k === 'pounce') { if (D.st !== 'land') for (const Lg of J.legs) if (Lg.k === 0) out.push({ p: Lg.tip, r: 1.0 + 0.5 * u, col: DCOL, k: k * 0.85 }); out.push({ p: J.head.eye, r: 1.4 + 0.8 * u, col: DCOL, k }); }
    else if (D.k === 'shot') for (const q of (M.shots || [])) { const w = J.worlds[q.wi]; if (w && q.t < 0) { const g = clamp(1 + q.t / q.wind, 0, 1); out.push({ p: w.p, r: w.r * (1.5 + 0.8 * g), col: WCOL[w.w], k: 0.4 + 0.6 * g }); } }
    return out; }
  // a flung world's place: it swells out of its opening during the wind-up (u < 0), then flies a high arc to the spot it was aimed at
  function shotAt(q, J) { const u = q.t / q.fly, w = J && J.worlds[q.wi]; if (u < 0) { if (!w) return null; const g = clamp(1 + q.t / Math.max(0.2, q.wind), 0, 1), p = add3(add3(w.p, J.f, w.r * 1.05 * smooth(g)), [0, 0, 1], -0.3 * g); return { w: q.w, p, r: q.r * (0.3 + 0.7 * smooth(g)), fly: false, u: 0, k: g }; }
    const uu = clamp(u, 0, 1), a = q.from || (w ? w.p : [q.x, q.y, 6]), p = lerp3(a, [q.x, q.y, 0.5], uu); p[2] += Math.sin(PI * uu) * q.arc; return { w: q.w, p, r: q.r, fly: true, u: uu, k: 1, x: q.x, y: q.y }; }
  /* a whole state for a still (the art poses, the studio): mem's few values over the defaults, her legs settled */
  function demo(mem, C) { const M = Object.assign({ C: C || { x: 0, y: 14.8 }, R, bt: 1.3, th: NORTH, low: 0.5, open: 0, brace: 0, stag: 0, recoil: 0, look: 0, drop: 0, dead: 0, wk: [0, 0, 0, 0], wd: [0, 0, 0, 0], season: -1, legs: [], tells: [], strikes: [], stat: {}, tg: {}, adv: 0, lunge: 0, jaw: 0, hop: 0, shots: [], dir: null }, mem || {}); M.wantTh = M.th; M.F = M.F || feedOf({ x: M.C.x - 0.5, y: M.C.y - 0.5 });
    for (const sd of [1, -1]) for (let k = 0; k < 4; k++) M.legs.push({ sd, k, tip: null, from: null, to: null, u: 1, ap: 1, far: null, ext: 1 }); settleLegs(M);
    if (M.farDemo) { const Lg = farLeg(M, 0), a = M.th + 0.95; Lg.far = { x: M.C.x + Math.cos(a) * (R - 3.2), y: M.C.y + Math.sin(a) * (R - 3.2) }; Lg.ext = 0.3; }
    const m = { x: 0, y: 0, r: 2.2, flash: 0, stunT: M.stag ? 5 : 0, dead: !!M.endDemo, dmg: 10 }, h = headFloor(M); m.x = h[0]; m.y = h[1];
    if (M.endDemo) { const Fm = frameOf(M), bc = [Fm.B[0] - Fm.f[0] * 6.0, Fm.B[1] - Fm.f[1] * 6.0, 0]; M.end = { t: 9, bc, br: 6.6, f: Fm.f, l: Fm.l, fade: 1, fold: 1, hole: 1, walk: 3, pet: null }; M.dead = 1; M.stag = 1; M.open = 1.6; M.rise = [1, 1, 1, 1]; }
    if (M.stag) M.stunKind = 'drain';
    // (stills of the tells and the feed: the studio's and the previews')
    M.F.o.src = w => { const J = M.J, i = CATH_FEED.ORDER.indexOf(w), q = J && J.worlds[i]; return q ? { x: q.p[0], y: q.p[1], z: q.p[2] } : null; };
    if (M.ovDemo) { const F = M.F, ov = F.start(M.ovDemo, { echo: !!M.echoDemo }), i = CATH_FEED.ORDER.indexOf(M.ovDemo); ov.k = 1; ov.t = 3; M.wk[i] = 1; if (M.chDemo) { ov.ch = M.chDemo; ov.held = true; const p = F.pylons[ov.need]; p.ch = ov.ch; p.here = true; } for (const p of F.pylons) p.lit = 1; }
    const C2 = M.C, T0 = (o) => M.tells.push(Object.assign({ t: 1.5, T: 2.2, arm: 0, done: false, after: 0 }, o));
    if (M.tellDemo === 'step') for (let n = 0; n < 4; n++) T0({ kind: 'sector', x: C2.x, y: C2.y, r0: SAFE_R, r1: R - 0.2, a: NORTH + (n + 1) * PI / 2, sp: PI / 4 - 0.02, n: n + 1, T: 2.5, arm: n * 1.4, t: 2.1, col: PAL.GOLD_HI });
    if (M.tellDemo === 'thread') { const c = chord(M, C2.x + 3, C2.y + 2, 0.5), sT = Object.assign({ kind: 'lane', w: 1.5, col: PAL.GOLD_HI, thread: true, T: 2 }, c); T0(sT); M.thread = { s: sT, st: 'warn', t: 1, down: 2, tellS: M.tells[M.tells.length - 1] }; const l0 = farLeg(M, 0), l1 = farLeg(M, 1); l0.far = { x: c.x0, y: c.y0 }; l1.far = { x: c.x1, y: c.y1 }; l0.ext = l1.ext = 1; }
    if (M.tellDemo === 'cinder') { M.season = 0; M.seasonK = 1; T0({ kind: 'sector', x: m.x, y: m.y - 1, r0: 0, r1: 12.5, a: PI / 2 - 0.25, sp: 0.48, col: WCOL.cinder, cone: true }); }
    if (M.tellDemo === 'tide') { M.season = 1; M.seasonK = 1; T0({ kind: 'wave', x: m.x, y: m.y - 1, ra: 1.2, rb: 15, bw: 2.4, r0: 5, r1: 7.4, ga: PI / 2 + 0.5, gw: 0.42, T: 2.2, t: 2.9, run: 2.6, live: true, col: WCOL.tide }); }
    if (M.tellDemo === 'prism') { M.season = 2; M.seasonK = 1; T0({ kind: 'lane', x0: m.x, y0: m.y - 1, x1: m.x + 8, y1: m.y + 33, w: 2.3, col: WCOL.prism, beam: true }); }
    if (M.tellDemo === 'seed') { M.season = 3; M.seasonK = 1; T0({ kind: 'disc', x: m.x + 1, y: m.y + 7, r: 3, col: WCOL.seed, roots: true, seed: 1.3 }); T0({ kind: 'disc', x: m.x - 2.6, y: m.y + 9.4, r: 3, col: WCOL.seed, roots: true, seed: 4.4, t: 1.1 }); }
    // (v486 ZU: stills of the direct strikes, mid wind-up, their tells lit: dirDemo 'jab' | 'snap' | 'pounce' | 'shot')
    if (M.dirDemo) { const Fm = frameOf(M), D = M.dir = { k: M.dirDemo, t: 1, st: 'wind', n: 1, post: 0 }, at = (s, k) => { s.t = s.T * k; return s; }, P0 = o => { const s = Object.assign({ arm: 0, done: false, after: 0 }, o); M.tells.push(s); return s; };
      if (D.k === 'jab') { D.sd = 1; const Lg = D.Lg = M.legs.find(q => q.k === 0 && q.sd === 1), tg = Fm.W(6.4, 3.4, 0);
        Lg.hold = true; Lg.tip = Fm.W(HIPU[0] + 1.3, 4.1, 5.8); M.brace = 0.75; M.low = 0.35;
        D.cur = P0(at({ kind: 'sector', x: tg[0], y: tg[1], r0: 0, r1: 1.45, a: 0, sp: PI, T: 1.05, n: 1, direct: 'jab', col: DCOL, tx: tg[0], ty: tg[1] }, 0.75)); }
      if (D.k === 'snap') { M.lunge = -0.7; M.jaw = 1; M.brace = 1; M.low = 0.85; const h = Fm.W(4.4, 0, 0), q = Fm.W(8.5, 1.6, 0), a = Math.atan2(q[1] - h[1], q[0] - h[0]); M.look = clamp(angTo(M.th + PI, a), -1, 1);
        D.cur = P0(at({ kind: 'sector', x: h[0] - Math.cos(a) * 0.9, y: h[1] - Math.sin(a) * 0.9, r0: 0, r1: 5.6, a, sp: 0.6, T: 0.95, cone: true, direct: 'snap', col: DCOL }, 0.7)); }
      if (D.k === 'pounce') { M.adv = -0.7; M.low = 0; M.brace = 1; M.jaw = 0.6; settleLegs(M); const h = frameOf(Object.assign({}, M, { adv: 3.6 })).W(4.4, 0, 0); D.st = 'coil';
        D.cur = P0(at({ kind: 'sector', x: h[0], y: h[1], r0: 0, r1: 2.7, a: 0, sp: PI, T: 1.2, direct: 'pounce', col: DCOL }, 0.6)); }
      if (D.k === 'shot') { const w = 'tide', tg = Fm.W(10.5, -3, 0); M.low = 0.25; M.brace = 0.6; const s = P0(at({ kind: 'sector', x: tg[0], y: tg[1], r0: 0, r1: 2.3, a: 0, sp: PI, T: 1.55, direct: 'shot', col: WCOL[w] }, 0.75)); D.cur = s;
        M.shots.push({ w, wi: 1, t: 0.42, wind: 0.6, fly: 0.95, x: tg[0], y: tg[1], r: 1.1, arc: 3.6, s }); M.shots.push({ w: 'seed', wi: 3, t: -0.2, wind: 0.45, fly: 0.95, x: tg[0] - 4, y: tg[1] + 1, r: 1.1, arc: 3.6, s }); }
      const h2 = headFloor(M); m.x = h2[0]; m.y = h2[1]; }
    M.J = pose(m, M); return { M, m }; }
  function vOf(FX, T, t) { return { sx: FX.sx, sy: FX.sy, T, t }; }
  function ease(M, dt) { const T = M.tg; M.low = toward(M.low, T.low, dt, T.lowK || 3.2); M.open = toward(M.open, T.open, dt, 1.4); M.brace = toward(M.brace, T.brace, dt, 4);
    M.adv = toward(M.adv, T.adv || 0, dt, T.advK || 1.8); M.lunge = toward(M.lunge, T.lunge || 0, dt, T.lungeK || 5); M.jaw = toward(M.jaw, T.jaw || 0, dt, T.jawK || 6);   // (v486 ZU)
    if (!(M.dir && M.dir.k === 'pounce')) M.hop = decay(M.hop, dt, 6); }
  /* ---- the legs: six tips stand on the rim and step, slowly, as she moves; the far pair come and go through apertures ---- */
  function settleLegs(M) { for (const Lg of M.legs) { if (Lg.k < 3) { Lg.tip = homeOf(M, Lg.k, Lg.sd); Lg.u = 1; Lg.ap = 1; } else { const a = M.th - Lg.sd * 2.25; Lg.far = { x: M.C.x + Math.cos(a) * (R - 0.9), y: M.C.y + Math.sin(a) * (R - 0.9) }; Lg.ext = 1; Lg.farJob = null; } } }
  // (v486 ZU: she scuttles: quicker steps, three in the air at once; quicker still (and four) while she lunges or pounces (M.quick);
  // a leg held by a direct attack (Lg.hold: the spear) is posed by that attack; the front tips step onto the disc with her)
  function legsStep(FX, M, m, dt) { const me = FX.me, quick = M.quick ? 1 : 0; let moving = 0; for (const Lg of M.legs) if (Lg.k < 3 && Lg.u < 1 && !Lg.hold) moving++;
    for (const Lg of M.legs) { if (Lg.k === 3) { farStep(FX, M, Lg, dt); continue; } if (Lg.hold) continue;
      if (Lg.u < 1) { const dur = (Lg.k === 0 ? 0.85 : 0.55) * (Lg.quickS ? 0.45 : 1); Lg.u = Math.min(1, Lg.u + dt / dur); const u = smooth(Lg.u), p = lerp3(Lg.from, Lg.to, u); p[2] = (Lg.from[2] || 0) * (1 - u) + Math.sin(Math.PI * Lg.u) * (Lg.k === 0 ? 2.6 : 2.0) * (Lg.quickS ? 0.7 : 1); Lg.tip = p; Lg.ap = Lg.u < 0.5 ? Math.max(0, 1 - Lg.u * 4) : smooth((Lg.u - 0.6) / 0.4);
        if (Lg.u >= 1) { Lg.tip = Lg.to.slice(); Lg.ap = 1; Lg.quickS = false; sfx(FX, 'thud'); if (Lg.k === 0 && !M.end && !me.dead && !(me.dodge || me.leap) && Math.hypot(me.x - Lg.to[0], me.y - Lg.to[1]) < 1.15 && !M.F.safe(me.x, me.y, 0)) { M.stat.footHit++; FX.hurt(m.dmg * DMK.foot); FX.H.text(me.x, me.y - 1.5, 'Stepped on!', PAL.CORAL, 12); } }
        continue; }
      const home = homeOf(M, Lg.k, Lg.sd), d = Math.hypot(home[0] - Lg.tip[0], home[1] - Lg.tip[1]);
      if (d > (Lg.k === 0 ? 1.3 : 1.7) && moving < (quick ? 4 : 3) && !M.end) { Lg.from = Lg.tip.slice(); const a = M.th + clamp(angTo(M.th, M.wantTh), -0.22, 0.22) - Lg.sd * DEL[Lg.k] * (Lg.k === 0 ? 1 + 0.06 * Math.max(0, M.tg.adv || 0) : 1); Lg.to = rimPt(M.C, a, RAD[Lg.k] - Math.max(0, M.tg.adv || 0) * ADVK[Lg.k]); Lg.u = 0; Lg.quickS = !!quick; moving++; } } }
  // a far leg's job: draw back up into its rim aperture, come out of another at (x, y), hold raised, stab (ext 1)
  function farGo(Lg, x, y, o) { Lg.farJob = Object.assign({ x, y, st: Lg.far ? 'up' : 'out', t: 0, hold: 0.3 }, o || {}); }
  function farStep(FX, M, Lg, dt) { const J = Lg.farJob; if (!J) { Lg.ext = toward(Lg.ext, 1, dt, 3); return; } J.t += dt;
    if (J.st === 'up') { Lg.ext = Math.max(0, Lg.ext - dt * 3.2); if (Lg.ext <= 0) { J.st = 'out'; J.t = 0; } return; }
    if (J.st === 'out') { Lg.far = { x: J.x, y: J.y }; Lg.ext = 0; J.st = 'show'; J.t = 0; return; }
    if (J.st === 'show') { const tgt = J.raise == null ? 1 : J.raise; Lg.ext = toward(Lg.ext, tgt, dt, tgt >= 1 ? 2.6 : 3.5); if (Math.abs(Lg.ext - tgt) < 0.03) { Lg.ext = tgt; if (tgt >= 1) { Lg.farJob = null; if (J.onDown) J.onDown(); } else { J.st = 'held'; if (J.onDown) J.onDown(); } } return; }
    if (J.st === 'stab') { Lg.ext = Math.min(1, Lg.ext + dt * 9); if (Lg.ext >= 1) Lg.farJob = null; } }
  function farHome(M) { for (const Lg of M.legs) if (Lg.k === 3 && !Lg.farJob) { const a = M.th - Lg.sd * 2.25, x = M.C.x + Math.cos(a) * (R - 0.9), y = M.C.y + Math.sin(a) * (R - 0.9); if (!Lg.far || Math.hypot(Lg.far.x - x, Lg.far.y - y) > 2.5) farGo(Lg, x, y); } }

  /* ======================= the tells (hers alone: glow only, never the engine's) ======================= */
  // s: { kind: 'lane' | 'sector' | 'disc' | 'wave', ... , t, T (its warning), arm (when it starts to count: a forecast before), n (an order badge), col, hit(FX, M, s), fn(s, struck) }
  function tellShape(s, x, y, pad) { pad = pad || 0;
    if (s.kind === 'lane') { const dx = s.x1 - s.x0, dy = s.y1 - s.y0, L = Math.hypot(dx, dy) || 1, al = ((x - s.x0) * dx + (y - s.y0) * dy) / L, of = Math.abs(-(x - s.x0) * dy + (y - s.y0) * dx) / L; return al > -pad && al < L + pad && of < s.w / 2 + pad; }
    if (s.kind === 'sector') { const d = Math.hypot(x - s.x, y - s.y); if (d < s.r0 - pad || d > s.r1 + pad) return false; if (s.sp >= PI - 0.01) return true; return Math.abs(angTo(s.a, Math.atan2(y - s.y, x - s.x))) < s.sp + pad / Math.max(0.8, d); }
    if (s.kind === 'disc') return Math.hypot(x - s.x, y - s.y) < s.r + pad;
    if (s.kind === 'wave') { const d = Math.hypot(x - s.x, y - s.y); if (d < s.r0 - pad || d > s.r1 + pad) return false; return Math.abs(angTo(s.ga, Math.atan2(y - s.y, x - s.x))) > s.gw - pad / Math.max(0.8, d); }
    return false; }
  function tell(M, s) { s.t = 0; s.done = false; s.after = 0; s.arm = s.arm || 0; M.tells.push(s); return s; }
  function strike(FX, M, s) { const me = FX.me, m = FX.m; let hit = false;
    if (!me.dead && !(me.dodge || me.leap) && tellShape(s, me.x, me.y, me.r * 0.5) && !(s.spare && s.spare(me.x, me.y))) { hit = true; FX.hurt(m.dmg * (s.dmg || 1)); if (s.say) FX.H.text(me.x, me.y - 1.6, s.say, PAL.CORAL, 13); if (s.push) { const a = s.push(me); me.push = { vx: Math.cos(a) * 8, vy: Math.sin(a) * 8, t: 0.2 }; } }
    if (s.fn) s.fn(s, hit); return hit; }
  function tellsStep(FX, M, dt) { for (let i = M.tells.length - 1; i >= 0; i--) { const s = M.tells[i]; s.t += dt;
      if (s.kind === 'wave') { waveStep(FX, M, s, dt); if (s.gone) M.tells.splice(i, 1); continue; }
      if (!s.done && s.t >= s.arm + s.T) { s.done = true; strike(FX, M, s); }
      if (s.done) { s.after += dt; if (s.after > (s.linger || 0.45)) M.tells.splice(i, 1); } } }
  // Tide's widening ring: a band that travels outward once its warning has run; it strikes as it passes, except through its open gate
  function waveStep(FX, M, s, dt) { const me = FX.me, m = FX.m; if (s.t < s.T) { s.r0 = s.ra; s.r1 = s.ra + s.bw; return; } const u = (s.t - s.T) / s.run; s.r0 = lerp(s.ra, s.rb, u); s.r1 = s.r0 + s.bw; s.live = true;
    if (!s.struck && !me.dead && !(me.dodge || me.leap) && tellShape(s, me.x, me.y, 0) && !M.F.safe(me.x, me.y, 0)) { s.struck = true; FX.hurt(m.dmg * (s.dmg || 1)); FX.H.text(me.x, me.y - 1.6, 'The tide takes you!', PAL.CORAL, 13); const a = Math.atan2(me.y - s.y, me.x - s.x); me.push = { vx: Math.cos(a) * 7, vy: Math.sin(a) * 7, t: 0.2 }; if (s.fn) s.fn(s, true); }
    if (u >= 1) { s.gone = true; if (!s.struck && s.fn) s.fn(s, false); } }
  function say(FX, key, s, sub, col) { const M = FX.mem, first = !M.seen[key]; M.seen[key] = true; FX.H.banner(s, sub, col, first ? 2.8 : 1.1, true); }
  function endAll(FX, m, M, quiet) { cancelTells(M); endDirect(M); M.thread = null; M.step = null; M.ssn = null; M.ovr = null; M.season = -1; M.tg.brace = 0; for (const Lg of M.legs) if (Lg.k === 3) Lg.farJob = null;
    if (M.F.live()) M.F.cancel(); if (m) { m.act = 'idle'; m.actT = 0; M.wait = 0.9; } }

  /* ======================= the acts ======================= */
  function choose(FX, m) { const M = FX.mem, p2 = FX.S.phase >= 2;
    // (v486 ZU: between two of her mechanics, one to three direct strikes at the pet; never while an overload is live)
    if (!M.nextAct && M.dirLeft > 0 && !M.F.live()) { M.dirLeft--; if (startDirect(FX, m, M)) return; }
    let k = M.nextAct; M.nextAct = null; if (!k) { const cyc = p2 ? CYC2 : CYC1; k = cyc[M.picks % cyc.length]; M.picks++; M.dirLeft = p2 ? (M.picks % 2 ? 3 : 2) : (M.picks % 2 ? 2 : 1); }
    if (DIRECT[k]) { if (startDirect(FX, m, M, k)) return; rest(FX, m, M, 0.4); return; }   // (a test may ask for one by name)
    M.stat.order.push(k);
    if (k === 'thread') startThread(FX, m, M); else if (k === 'step') startStep(FX, m, M); else if (k === 'season') startSeason(FX, m, M, CATH_FEED.ORDER[M.ssN++ % 4], false); else startOverload(FX, m, M); }
  function stepAct(FX, m, M, dt) { const me = FX.me, T = M.tg;
    switch (m.act) {
      case 'idle': { T.low = 0.55; T.brace = 0; T.adv = 0; T.lunge = 0; T.jaw = 0; M.quick = false; M.lookAt = null; M.lookMax = 0.6; // she walks the northern arc toward the pet's side of the disc, her legs stepping (v486 ZU: she scuttles: 0.17 -> 0.27 rad/s; back off the disc to the rim)
        const d = angTo(NORTH, Math.atan2(me.y - M.C.y, me.x - M.C.x)); M.wantTh = NORTH + clamp(d, -ARC, ARC); const dth = angTo(M.th, M.wantTh), stp = 0.27 * (FX.S.fast || 1) * dt;
        if (Math.abs(dth) > 0.24) M.walk = true; else if (Math.abs(dth) < 0.03) M.walk = false; if (M.walk) M.th += Math.abs(dth) < stp ? dth : Math.sign(dth) * stp; farHome(M);
        if (m.actT > M.wait) { m.actT = 0; choose(FX, m); } break; }
      case 'thread': threadStep(FX, m, M, dt); break;
      case 'step': orbitStep(FX, m, M, dt); break;
      case 'season': seasonStep(FX, m, M, dt); break;
      case 'overload': overloadStep(FX, m, M, dt); break;
      case 'direct': directStep(FX, m, M, dt); break;   // (v486 ZU)
      default: m.act = 'idle'; m.actT = 0; } }

  /* ---- THREADS BETWEEN WORLDS: two far tips step out of rim apertures; the gold thread between them cuts its lane two seconds on ---- */
  // a chord of the rim through (px, py) along angle a, kept clear of the pylon that must stay safe
  function chord(M, px, py, a) { const C = M.C, rr = R - 0.9, dx = Math.cos(a), dy = Math.sin(a), ox = px - C.x, oy = py - C.y, b = ox * dx + oy * dy, cc = ox * ox + oy * oy - rr * rr, h = Math.sqrt(Math.max(0, b * b - cc)); return { x0: px + dx * (-b - h), y0: py + dy * (-b - h), x1: px + dx * (-b + h), y1: py + dy * (-b + h) }; }
  function clearOfNeed(M, s) { const i = M.F.need(); if (i < 0) return true; const p = M.F.pylons[i]; return !tellShape(s, p.x, p.y, M.F.ringR + 0.5); }
  function layThread(FX, M, px, py, a0, o) { let s = null; for (let k = 0; k < 14; k++) { const a = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.22, c = chord(M, px, py, a); s = Object.assign({ kind: 'lane', w: 1.5 }, c); if (Math.hypot(c.x1 - c.x0, c.y1 - c.y0) > 9 && clearOfNeed(M, s)) break; }
    const Th = Object.assign({ s, st: 'place', t: 0, down: 0, tellS: null }, o || {}); M.thread = Th; M.stat.threads++;
    farGo(farLeg(M, 0), s.x0, s.y0, { onDown: () => { Th.down++; } }); farGo(farLeg(M, 1), s.x1, s.y1, { onDown: () => { Th.down++; } }); sfx(FX, 'whoosh'); return Th; }
  function threadTick(FX, M, dt) { const Th = M.thread; if (!Th) return true; Th.t += dt;
    if (Th.st === 'place') { if (Th.down >= 2 || Th.t > 2.2) { Th.st = 'warn'; Th.t = 0; sfx(FX, 'chime', 660, 0.4);
        Th.tellS = tell(M, Object.assign({}, Th.s, { T: Math.max(2.0, 2.0 / (FX.S.fast || 1)), dmg: DMK.mech /* v486 ZU: 1.5 -> 1.15 (the cap) */, col: PAL.TELL, thread: true, say: 'Cut by the thread!', spare: (x, y) => M.F.safe(x, y, 0), fn: (s, hit) => { if (hit) M.stat.threadHit++; sfx(FX, 'crack'); FX.H.shake(5, 0.15); Th.st = 'done'; Th.t = 0; } })); } return false; }
    if (Th.st === 'warn') return false;
    if (Th.t > 0.5) { M.thread = null; return true; } return false; }
  function startThread(FX, m, M) { const me = FX.me, a = Math.atan2(me.y - M.C.y, me.x - M.C.x) + PI / 2 + FX.rnd(-0.5, 0.5); layThread(FX, M, me.x, me.y, a); m.act = 'thread'; m.actT = 0;
    say(FX, 'thread', 'THREADS BETWEEN WORLDS', 'Two leg tips step out of the rim: the gold thread between them CUTS its lane in two seconds', PAL.GOLD_HI); }
  function threadStep(FX, m, M, dt) { M.tg.low = 0.35; M.tg.brace = 0.6; if (threadTick(FX, M, dt)) rest(FX, m, M, FX.S.phase >= 2 ? 0.7 : 1.1); }
  // the Echo's thread (half health on): laid BESIDE the ring the pet must hold, never across it
  function echoThread(FX, M, ov) { const p = M.F.pylons[ov.need]; if (!p || M.thread) return; const C = M.C, out = Math.atan2(p.y - C.y, p.x - C.x), off = M.F.ringR + 1.5, sd = Math.random() < 0.5 ? 1 : -1;
    const px = p.x - Math.cos(out) * off * 0.2 + Math.cos(out + PI / 2) * off * sd, py = p.y - Math.sin(out) * off * 0.2 + Math.sin(out + PI / 2) * off * sd; layThread(FX, M, px, py, out + FX.rnd(-0.25, 0.25), { echo: true }); }

  /* ---- THE ORBITAL STEP: the four outer sectors numbered in the order they will be struck; only two armed at a time ---- */
  function startStep(FX, m, M) { const me = FX.me, C = M.C, F = FX.S.fast || 1, p2 = FX.S.phase >= 2; let s0 = Math.round(angTo(0, Math.atan2(me.y - C.y, me.x - C.x) - NORTH) / (PI / 2)); s0 = ((s0 % 4) + 4) % 4; const dir = Math.random() < 0.5 ? 1 : -1, lead = 2.8 / F, gap = (p2 ? 1.25 : 1.4) / F, armT = 2.5 / F;
    const St = { t: 0, list: [], endT: 0 }; M.step = St; M.stat.steps++;
    for (let n = 0; n < 4; n++) { const q = (((s0 + dir * n) % 4) + 4) % 4, a = NORTH + q * PI / 2, at = lead + n * gap, lg = farLeg(M, n);
      const s = tell(M, { kind: 'sector', x: C.x, y: C.y, r0: SAFE_R, r1: R - 0.2, a, sp: PI / 4 - 0.02, n: n + 1, T: armT, arm: at - armT, dmg: DMK.mech /* v486 ZU: 1.45 -> 1.15 (the cap) */, col: PAL.TELL, say: 'Under her step!', linger: 0.55, q, leg: lg,
        fn: (s2, hit) => { M.stat.sectors++; if (hit) M.stat.sectorHit++; s2.safeT = 0; FX.H.shake(7, 0.2); sfx(FX, 'crash'); const fx = C.x + Math.cos(a) * (R - 3.2), fy = C.y + Math.sin(a) * (R - 3.2); FX.H.ring(fx, fy, 0.4, 5, 0.5, PAL.GOLD_HI, 0.3); M.strikes.push({ x: fx, y: fy, t: 0, a }); if (lg.farJob) lg.farJob.st = 'stab'; } });
      St.list.push({ s, at, n, q, a, leg: lg, sent: false }); }
    m.act = 'step'; m.actT = 0; sfx(FX, 'hum');
    say(FX, 'step', 'THE ORBITAL STEP', 'The outer sectors are numbered in the order her legs come down: step BEHIND the last one struck', PAL.GOLD_HI); }
  function orbitStep(FX, m, M, dt) { const St = M.step, C = M.C; if (!St) { rest(FX, m, M, 0.8); return; } St.t += dt; M.tg.low = 0.25; M.tg.brace = 1;
    // a far leg comes out of the rim aperture over its sector a moment before that sector is armed, and holds raised until its strike
    for (const q of St.list) if (!q.sent && St.t >= q.s.arm - 0.5 && !q.leg.farJob) { q.sent = true; farGo(q.leg, C.x + Math.cos(q.a) * (R - 3.2), C.y + Math.sin(q.a) * (R - 3.2), { raise: 0.3 }); }
    if (St.list.every(q => q.s.done)) { St.endT += dt; if (St.endT > 0.7) { M.step = null; rest(FX, m, M, 0.9); } } }

  /* ---- BORROWED SEASON: the active world lends its pattern (each shown alone before it is ever paired with an overload) ---- */
  function seasonTells(FX, M, w, heavy, o) { const me = FX.me, m = FX.m, J = M.J, hx = J ? J.head.eye[0] : m.x, hy = J ? J.head.eye[1] : m.y, F = FX.S.fast || 1, col = WCOL[w], out = [], dm = DMK.mech /* v486 ZU: 1.5 -> 1.15 (the cap) */ /* v484 XD: the released overload 2.1 -> 1.5 (its pattern is the heavy part: more beams / roots / rings, not a bigger blow): survivable at full health */, T0 = (heavy ? 2.4 : 2.2) / F, a = Math.atan2(me.y - hy, me.x - hx);
    const done = (s, hit) => { if (hit) M.stat.seasonHit++; }, ok = s => !o || !o.keepClear || clearOfNeed(M, s);
    if (w === 'cinder') { let s = null; for (let k = 0; k < 10; k++) { s = { kind: 'sector', x: hx, y: hy, r0: 0, r1: heavy ? 15 : 12.5, a: a + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.3, sp: heavy ? 0.8 : 0.48, T: T0, dmg: dm, col, cone: true, say: 'Scorched!', linger: 0.6, fn: (s2, hit) => { done(s2, hit); sfx(FX, 'crash'); FX.H.shake(8, 0.25); } }; if (ok(s)) break; } out.push(tell(M, s)); }
    else if (w === 'tide') { const mk = (dl, ga) => tell(M, { kind: 'wave', x: hx, y: hy, ra: 1.2, rb: heavy ? 17 : 15, bw: 2.4, r0: 1.2, r1: 3.6, ga, gw: 0.42, T: T0 + dl, run: 2.6 / F, dmg: dm, col, fn: done });
      const ga = a + (Math.random() < 0.5 ? 0.55 : -0.55); out.push(mk(0, ga)); if (heavy) out.push(mk(1.5, ga + (Math.random() < 0.5 ? 1 : -1) * 0.9)); }
    else if (w === 'prism') { const beam = aa => { const dx = Math.cos(aa), dy = Math.sin(aa); return { kind: 'lane', x0: hx, y0: hy, x1: hx + dx * 34, y1: hy + dy * 34, w: 2.3, T: T0, dmg: dm, col, beam: true, say: 'Through the beam!', linger: 0.6, fn: (s2, hit) => { done(s2, hit); sfx(FX, 'crack'); FX.H.shake(6, 0.2); } }; };
      let s = null; for (let k = 0; k < 10; k++) { s = beam(a + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.16); if (ok(s)) break; } out.push(tell(M, s)); if (heavy) { const s2 = beam(a + 0.5 * (Math.random() < 0.5 ? 1 : -1)); if (ok(s2)) out.push(tell(M, s2)); } }
    else { const n = heavy ? 4 : 2, b = Math.random() * TAU; for (let k = 0; k < n; k++) { const off = k === 0 ? 0 : 3.4, aa = b + k * TAU / Math.max(1, n - 1); let x = me.x + Math.cos(aa) * off, y = me.y + Math.sin(aa) * off; const s = { kind: 'disc', x, y, r: heavy ? 3.4 : 3.0, T: T0 + k * 0.35, dmg: dm, col, roots: true, seed: k * 3.1 + M.bt, say: 'Roots take hold!', linger: 0.7, fn: (s2, hit) => { done(s2, hit); sfx(FX, 'thud'); } }; if (ok(s)) out.push(tell(M, s)); } }
    return out; }
  function startSeason(FX, m, M, w, heavy) { const i = CATH_FEED.ORDER.indexOf(w); M.season = i; M.ssn = { w, t: 0, list: seasonTells(FX, M, w, heavy, null), heavy }; M.stat.seasons.push(w); if (!M.taught[w]) { M.taught[w] = true; M.taughtN++; }
    m.act = 'season'; m.actT = 0; sfx(FX, 'hum'); if (heavy) { M.stat.heavy++; FX.H.banner(WNAME[w] + ' BREAKS LOOSE', 'The overload is released: get clear of its pattern', PAL.CORAL, 1.8, true); } else say(FX, 'ssn' + w, SSN_SAY[w][0], SSN_SAY[w][1], WCOL[w]); }
  function seasonStep(FX, m, M, dt) { const S2 = M.ssn; if (!S2) { rest(FX, m, M, 0.8); return; } S2.t += dt; M.tg.low = 0.3; M.tg.brace = 0.8;
    if (S2.list.every(s => s.done || s.gone) && S2.list.every(s => !M.tells.includes(s))) { M.ssn = null; M.season = -1; rest(FX, m, M, FX.S.phase >= 2 ? 0.7 : 1.0); } }

  /* ---- THE FEEDING CYCLE: one world overloads; the right pylon drains it (the stagger), or it breaks loose ---- */
  function startOverload(FX, m, M) { const w = CATH_FEED.ORDER[M.ovN++ % 4], p2 = FX.S.phase >= 2, F = M.F, ov = F.start(w, { echo: p2, lead: 7.5 }); if (!ov) { rest(FX, m, M, 0.5); return; }
    M.ovr = { w, t: 0, side: false, ov }; M.stat.overloads.push({ w, out: ov.out, need: ov.need, echo: p2, res: null }); m.act = 'overload'; m.actT = 0; sfx(FX, 'hum'); FX.H.shake(4, 0.3);
    const R1 = F.resOf(ov.out).name.toUpperCase(), first = !M.seen.ovr; M.seen.ovr = true;
    FX.H.banner(`${WNAME[w]} OVERLOADS`, first ? `It pours out ${R1}: stand in the ring of the world that TAKES ${R1} (read the pylons' plates)` : `It pours out ${R1}: which world takes ${R1}?`, WCOL[w], first ? 3.2 : 1.6, true); }
  function overloadStep(FX, m, M, dt) { const O = M.ovr, F = M.F; if (!O) { rest(FX, m, M, 0.8); return; } O.t += dt; M.tg.low = 0.45; M.tg.brace = 1; if (M.thread) threadTick(FX, M, dt);
    // once every season has been shown alone, one may run beside the charge: aimed clear of the ring that must stay safe
    if (!O.side && M.taughtN >= 4 && F.ov === O.ov && O.ov.st === 'charge' && O.t > 1.2 && !O.ov.held) { O.side = true; const w2 = CATH_FEED.ORDER[(CATH_FEED.ORDER.indexOf(O.w) + 2) % 4]; M.season = CATH_FEED.ORDER.indexOf(w2); M.ssn = { w: w2, t: 0, list: seasonTells(FX, M, w2, false, { keepClear: true }), side: true }; M.stat.seasons.push(w2 + '+'); }
    if (M.ssn && M.ssn.side && M.ssn.list.every(s => !M.tells.includes(s))) { M.ssn = null; M.season = -1; }
    if (!F.ov || F.ov !== O.ov) { if (!O.heavyT) { M.ovr = null; if (m.act === 'overload') rest(FX, m, M, 0.8); } } }
  function drained(FX, M, ov) { const m = FX.m, rec = M.stat.overloads[M.stat.overloads.length - 1]; if (rec) rec.res = 'drained'; M.stat.drains++; M.stat.staggers++;
    cancelTells(M); endDirect(M); M.thread = null; M.step = null; M.ssn = null; M.season = -1; M.ovr = null; for (const Lg of M.legs) if (Lg.k === 3) Lg.farJob = null;
    m.stunT = 8; M.stunKind = 'drain'; M.stunMax = 8; m.act = 'idle'; m.actT = 0; M.wait = 0.9; M.recoil = 1; M.tg.low = 1; M.tg.brace = 0;
    FX.H.shake(10, 0.4); sfx(FX, 'crash'); sfx(FX, 'chime', 880, 0.6); const first = !M.seen.drain; M.seen.drain = true;
    FX.H.banner('DRAINED', first ? `${WNAME[ov.w]} dims and she STAGGERS for eight seconds: strike her head (×1.6)` : 'She staggers: strike now! ×1.6', PAL.MINT, first ? 2.6 : 1.2, true); }
  function overloadFailed(FX, M, ov) { const m = FX.m, rec = M.stat.overloads[M.stat.overloads.length - 1]; if (rec) rec.res = 'failed'; M.stat.fails++; if (m.dead || M.end) return;
    cancelTells(M); endDirect(M); M.thread = null; for (const Lg of M.legs) if (Lg.k === 3) Lg.farJob = null; M.ovr = null; startSeason(FX, m, M, ov.w, true); }

  /* ======================= v486 ZU: HER BODY ON THE DISC: the direct strikes (between the mechanics, never during an overload) =======================
     THE SPEAR: she steps in onto the disc and raises a front leg, drawn back high, its tip lit: two quick stabs where a short lit lane
     points ("1", then "2" re-aimed at where the pet has gone). MANDIBLE SNAP (close to her head): the head drawn back, the four gold
     mandibles spread wide and lit, a lit wedge before her: the head darts forward and the mandibles close. THE POUNCE: she scuttles
     along the rim to the pet's side, coils low with her front tips lit in their apertures; a lit circle marks where she will land; she
     leaps in and her head comes down there, and stays down a moment (an opening). A WORLD FLUNG: a small copy of one of her four
     worlds swells out of its opening (lit) and is thrown in a high arc at the spot lit beneath the pet (two in the second phase). */
  function inFrame(M, th, x, y) { const C = M.C, cu = Math.cos(th), su = Math.sin(th), bx = C.x + cu * R, by = C.y + su * R, dx = x - bx, dy = y - by; return { u: -(dx * cu + dy * su), v: dx * su - dy * cu }; }
  // how far she may come in at bearing th: never so far that her head stands over a pylon
  function advCap(M, th) { const C = M.C, cu = Math.cos(th), su = Math.sin(th); let a = ADV_MAX; for (; a > 0; a -= 0.3) { const r = R - a - 4.4, hx = C.x + cu * r, hy = C.y + su * r; if (M.F.pylons.every(p => Math.hypot(p.x - hx, p.y - hy) > 3.8)) break; } return Math.max(0, a); }
  function frameAt(M, adv) { return frameOf({ C: M.C, th: M.th, adv }); }
  // the spear's reach: the hip (adv + 1.15, sd 1.3) comes in until the pet is within 6.6 tiles of it (never past the cap)
  function jabPlan(M, me, th) { const q = inFrame(M, th, me.x, me.y); if (q.u < 4) return null; const sd = q.v >= 0 ? 1 : -1, lat = Math.abs(q.v - sd * 1.3); if (lat > 6.4) return null;
    const adv = clamp(q.u - 1.15 - Math.sqrt(6.6 * 6.6 - lat * lat), 0, advCap(M, th)), dx = q.u - adv - 1.15; if (Math.hypot(dx, lat) > 7.6 || dx < 1.5) return null; return { sd, adv }; }
  function spareRing(M) { return (x, y) => M.F.safe(x, y, 0); }
  function startDirect(FX, m, M, want) { const me = FX.me; if (M.F.live() || M.end || me.dead) return false;
    const h = headFloor(M), dh = Math.hypot(me.x - h[0], me.y - h[1]); let k = want;
    if (!k) { const c = ['pounce', 'shot']; if (dh < 5.8) c.push('snap', 'snap'); if (jabPlan(M, me, M.th)) c.push('jab', 'jab'); if (dh > 6.5) c.push('pounce'); if (FX.S.phase >= 2) c.push('pounce', 'shot');
      const c2 = c.filter(q => q !== M.lastDir), L = c2.length ? c2 : c; k = L[Math.floor(Math.random() * L.length)]; }
    if (k === 'jab' && !jabPlan(M, me, M.th)) k = dh < 5.8 ? 'snap' : 'pounce';
    M.lastDir = k; M.dirN++; M.stat.direct++; M.stat.order.push(k); m.act = 'direct'; m.actT = 0; M.walk = false;
    const D = M.dir = { k, t: 0, st: 'wind', cur: null, n: 0, post: 0 };
    if (k === 'jab') startJab(FX, m, M, D); else if (k === 'snap') startSnap(FX, m, M, D); else if (k === 'pounce') startPounce(FX, m, M, D); else startShot(FX, m, M, D);
    return true; }
  function endDirect(M) { M.dir = null; M.quick = false; M.lookAt = null; M.lookMax = 0.6; const T = M.tg; T.adv = 0; T.lunge = 0; T.jaw = 0; T.advK = T.lowK = T.lungeK = T.jawK = null; if (M.shots) M.shots.length = 0;
    for (const Lg of M.legs) if (Lg.hold) { Lg.hold = false; Lg.from = Lg.tip.slice(); Lg.to = homeOf(M, Lg.k, Lg.sd); Lg.u = 0; Lg.quickS = false; } }
  function finishDirect(FX, m, M, w) { endDirect(M); rest(FX, m, M, w); }
  function directStep(FX, m, M, dt) { const D = M.dir; if (!D) { rest(FX, m, M, 0.5); return; } D.t += dt; if (M.F.live()) M.stat.dirInOv++;
    if (D.k === 'jab') jabStep(FX, m, M, D, dt); else if (D.k === 'snap') snapStep(FX, m, M, D, dt); else if (D.k === 'pounce') pounceStep(FX, m, M, D, dt); else shotStep(FX, m, M, D, dt);
    if (M.dir === D && D.t > 9) finishDirect(FX, m, M, 0.5); }
  function hitOf(M, key) { return (s, hit) => { if (hit) { M.stat[key]++; M.stat.directHit++; } }; }
  // ---- THE SPEAR ----
  function startJab(FX, m, M, D) { const P = jabPlan(M, FX.me, M.th); M.stat.jabs++; D.sd = P.sd; M.tg.adv = P.adv; M.tg.advK = 3.2; M.quick = true;
    const Lg = D.Lg = M.legs.find(q => q.k === 0 && q.sd === P.sd); Lg.hold = true; Lg.u = 1; jabTell(FX, M, D, 1, FX.S.phase >= 2 ? 1.0 : 1.05); sfx(FX, 'whoosh');
    say(FX, 'jab', 'THE SPEAR', 'She steps onto the disc and raises a leg: two quick stabs where the light points, "1" then "2"', DCOL); }
  function jabTell(FX, M, D, n, T) { const me = FX.me, hp = frameAt(M, M.tg.adv).W(HIPU[0], D.sd * 1.3, 0); let dx = me.x - hp[0], dy = me.y - hp[1], d = Math.hypot(dx, dy) || 1; const ux = dx / d, uy = dy / d; d = clamp(d, 2.4, 7.6);
    let tx = hp[0] + ux * d, ty = hp[1] + uy * d; { const e = Math.hypot(tx - M.C.x, ty - M.C.y); if (e > R - 1) { tx = M.C.x + (tx - M.C.x) / e * (R - 1); ty = M.C.y + (ty - M.C.y) / e * (R - 1); } }
    const s = tell(M, { kind: 'sector', x: tx, y: ty, r0: 0, r1: 1.45, a: 0, sp: PI, T, n, direct: 'jab', dmg: DMK.jab, col: DCOL, say: 'Speared!', linger: 0.45, spare: spareRing(M), tx, ty,
      fn: (s2, hit) => { hitOf(M, 'jabHit')(s2, hit); sfx(FX, 'crack'); FX.H.shake(5, 0.15); M.strikes.push({ x: tx, y: ty, t: 0, life: 0.55, r: 0.6 }); D.n = n; D.post = 0; } });
    D.cur = s; D.from = D.Lg.tip.slice(); D.fromT = D.t; D.raise = frameAt(M, M.tg.adv).W(HIPU[0] + 1.3, D.sd * 4.1, 5.8); D.tgt = [tx, ty, 0]; return s; }   // (the spear raised high out to her side, clear of her head, then driven down)
  function jabStep(FX, m, M, D, dt) { const s = D.cur, Lg = D.Lg; M.tg.low = 0.35; M.tg.brace = 0.75; if (!s || !Lg) { finishDirect(FX, m, M, 0.5); return; }
    if (!s.done) { const u = (s.t - s.arm) / s.T, up = lerp3(D.from, D.raise, smooth(clamp((D.t - D.fromT) / 0.3, 0, 1))), q = RM() ? 0 : Math.sin(M.bt * 31) * 0.07 * clamp(u, 0, 1), th = (s.t - s.arm - (s.T - 0.15)) / 0.15;   // (the thrust: its last 0.15 s)
      Lg.tip = th > 0 ? lerp3(up, D.tgt, smooth(th)) : [up[0] + q, up[1] - q, up[2]]; return; }
    Lg.tip = D.tgt.slice(); D.post += dt;
    if (D.n === 1 && D.post > 0.12) { jabTell(FX, M, D, 2, FX.S.phase >= 2 ? 0.8 : 0.85); sfx(FX, 'whoosh'); }
    else if (D.n === 2 && D.post > 0.5) finishDirect(FX, m, M, 0.55); }
  // ---- MANDIBLE SNAP ----
  function startSnap(FX, m, M, D) { M.stat.snaps++; M.tg.adv = clamp(M.adv + Math.max(0, inFrame(M, M.th, FX.me.x, FX.me.y).u - 4.4 - 3.0 - M.adv), 0, advCap(M, M.th)); M.tg.advK = 3; snapTell(FX, M, D, FX.S.phase >= 2 ? 0.9 : 0.95);
    sfx(FX, 'hum'); say(FX, 'snap', 'MANDIBLE SNAP', 'Near her head the four mandibles spread: get out of the lit wedge before they close', DCOL); }
  function snapTell(FX, M, D, T) { const me = FX.me, h = frameAt(M, M.tg.adv).W(4.4, 0, 0), a = Math.atan2(me.y - h[1], me.x - h[0]), ax = h[0] - Math.cos(a) * 0.9, ay = h[1] - Math.sin(a) * 0.9;
    M.lookMax = 1.0; M.lookAt = clamp(angTo(M.th + PI, a), -1, 1); M.tg.lunge = -0.7; M.tg.lungeK = 4; M.tg.jaw = 1; M.tg.jawK = 5; D.st = 'wind'; D.bit = false;
    D.cur = tell(M, { kind: 'sector', x: ax, y: ay, r0: 0, r1: 5.6, a, sp: 0.6, T, cone: true, direct: 'snap', dmg: DMK.snap, col: DCOL, say: 'Snapped!', linger: 0.5, spare: spareRing(M),
      fn: (s2, hit) => { hitOf(M, 'snapHit')(s2, hit); sfx(FX, 'crack'); FX.H.shake(7, 0.2); D.st = 'bite'; D.post = 0; } }); }
  function snapStep(FX, m, M, D, dt) { const s = D.cur; M.tg.low = 0.85; M.tg.brace = 1; if (!s) { finishDirect(FX, m, M, 0.5); return; }
    if (!s.done) { if (s.t - s.arm > s.T - 0.14 && !D.bit) { D.bit = true; M.tg.lunge = 1.6; M.tg.lungeK = 20; M.tg.jaw = -1; M.tg.jawK = 30; } return; }
    D.post += dt; if (D.post > 0.35) { M.tg.lunge = 0; M.tg.lungeK = 4; M.tg.jaw = 0; M.tg.jawK = 6; }
    if (D.post > 0.45 && FX.S.phase >= 2 && !D.again) { const me = FX.me, h = headFloor(M); if (Math.hypot(me.x - h[0], me.y - h[1]) < 6.2) { D.again = true; snapTell(FX, M, D, 0.85); return; } }
    if (D.post > 0.8) finishDirect(FX, m, M, 0.55); }
  // ---- THE POUNCE ----
  function startPounce(FX, m, M, D) { const me = FX.me; M.stat.pounces++; D.th = NORTH + clamp(angTo(NORTH, Math.atan2(me.y - M.C.y, me.x - M.C.x)), -ARC, ARC); D.st = 'gather'; M.quick = true;
    M.tg.adv = 0; M.tg.advK = 3; M.tg.low = 0.1; M.tg.brace = 1; M.tg.jaw = 0.6; sfx(FX, 'whoosh');
    say(FX, 'pounce', 'THE POUNCE', 'She coils on the rim, then leaps in: leave the lit circle, then strike her head while it is down', DCOL); }
  function pounceStep(FX, m, M, D, dt) { const me = FX.me;
    if (D.st === 'gather') { M.wantTh = D.th; const d = angTo(M.th, D.th), stp = 0.95 * dt; M.th += Math.abs(d) < stp ? d : Math.sign(d) * stp;   // (she scuttles along the rim to the pet's side)
      if ((Math.abs(d) < 0.04 && M.adv < 0.6) || D.t > 1.9) { const q = inFrame(M, M.th, me.x, me.y), La = clamp(q.u - 4.4, 0, advCap(M, M.th)), h = frameAt(M, La).W(4.4, 0, 0); D.La = La; D.st = 'coil';
        M.tg.adv = -0.7; M.tg.advK = 2.5; M.tg.low = 0; M.tg.brace = 1;
        D.cur = tell(M, { kind: 'sector', x: h[0], y: h[1], r0: 0, r1: 2.7, a: 0, sp: PI, T: FX.S.phase >= 2 ? 1.1 : 1.2, direct: 'pounce', dmg: DMK.pounce, col: DCOL, say: 'Pounced on!', linger: 0.6, spare: spareRing(M),
          fn: (s2, hit) => { hitOf(M, 'pounceHit')(s2, hit); sfx(FX, 'crash'); FX.H.shake(11, 0.35); M.strikes.push({ x: h[0], y: h[1], t: 0, life: 0.9, r: 1.6 }); D.st = 'land'; D.post = 0; M.hop = 0; M.adv = D.La; M.tg.adv = D.La; M.tg.low = 1; M.tg.lowK = 9; } }); }
      return; }
    const s = D.cur; if (!s) { finishDirect(FX, m, M, 0.5); return; }
    if (D.st === 'coil') { if (s.t - s.arm > s.T - 0.34) { D.st = 'leap'; D.l0 = M.adv; D.lt = 0; sfx(FX, 'whoosh');
        for (const Lg of M.legs) if (Lg.k < 2 && !Lg.hold) { Lg.from = Lg.tip.slice(); Lg.to = rimPt(M.C, M.th - Lg.sd * DEL[Lg.k] * (Lg.k === 0 ? 1 + 0.06 * D.La : 1), RAD[Lg.k] - D.La * ADVK[Lg.k]); Lg.u = 0; Lg.quickS = true; } }
      return; }
    if (D.st === 'leap') { D.lt += dt; const u = clamp(D.lt / 0.34, 0, 1); M.adv = lerp(D.l0, D.La, smooth(u)); M.tg.adv = M.adv; M.hop = Math.sin(PI * u) * 2.8; M.tg.low = 1; M.tg.lowK = 6; M.tg.jaw = 1; return; }
    if (D.st === 'land') { D.post += dt; M.tg.jaw = 0; if (D.post > 1.3) finishDirect(FX, m, M, 0.45); } }
  // ---- A WORLD FLUNG ----
  function startShot(FX, m, M, D) { M.stat.shots++; D.wi = Math.floor(Math.random() * 4); D.w = CATH_FEED.ORDER[D.wi]; D.st = 'wind'; D.many = FX.S.phase >= 2 ? 2 : 1; D.thrown = 0; M.tg.low = 0.25; M.tg.brace = 0.6;
    throwWorld(FX, M, D, D.wi, 0.6); say(FX, 'shot', 'A WORLD FLUNG', 'A small world swells out of her cage and is thrown: leave the spot it lights', WCOL[D.w]); }
  function throwWorld(FX, M, D, wi, wind) { const me = FX.me, C = M.C, w = CATH_FEED.ORDER[wi]; let tx = me.x, ty = me.y; const d = Math.hypot(tx - C.x, ty - C.y); if (d > R - 1.2) { tx = C.x + (tx - C.x) / d * (R - 1.2); ty = C.y + (ty - C.y) / d * (R - 1.2); }
    const fly = 0.95, col = WCOL[w], s = tell(M, { kind: 'sector', x: tx, y: ty, r0: 0, r1: 2.3, a: 0, sp: PI, T: wind + fly, direct: 'shot', dmg: DMK.shot, col, say: 'Struck by a world!', linger: 0.55, spare: spareRing(M),
      fn: (s2, hit) => { hitOf(M, 'shotHit')(s2, hit); sfx(FX, 'crash'); FX.H.shake(7, 0.22); M.strikes.push({ x: tx, y: ty, t: 0, life: 0.8, r: 1.3, col }); } });
    M.shots.push({ w, wi, t: -wind, wind, fly, x: tx, y: ty, r: 1.25, arc: 3.6, s }); D.cur = s; D.thrown++; D.wi = wi; sfx(FX, 'hum'); return s; }
  function shotStep(FX, m, M, D, dt) { M.tg.low = 0.25; M.tg.brace = 0.6;
    if (D.thrown < D.many && D.t > 0.75) throwWorld(FX, M, D, (D.wi + 1 + Math.floor(Math.random() * 3)) % 4, 0.45);
    if (D.thrown >= D.many && D.cur && D.cur.done) { D.post += dt; if (D.post > 0.35) finishDirect(FX, m, M, 0.55); } }
  function shotsStep(FX, M, dt) { const sh = M.shots; if (!sh || !sh.length) return; const J = M.J;
    for (let i = sh.length - 1; i >= 0; i--) { const q = sh[i]; q.t += dt; if (q.t >= 0 && !q.from && J && J.worlds[q.wi]) { const w = J.worlds[q.wi]; q.from = add3(add3(w.p, J.f, w.r * 1.05), [0, 0, 1], -0.3); }
      if (q.s.done || !M.tells.includes(q.s) || q.t > q.fly + 0.2) { sh.splice(i, 1); continue; }
      if (q.t > 0 && J && Math.random() < dt * 24) { const p = shotAt(q, J); if (p) FX.H.part({ kind: 'spark', x: p.p[0] + FX.rnd(-0.3, 0.3), y: p.p[1] - p.p[2] + FX.rnd(-0.3, 0.3), vx: FX.rnd(-0.6, 0.6), vy: FX.rnd(-0.4, 0.8), drag: 0.8, life: 0.45, max: 0.45, size: 2.2, color: WCOL[q.w] }); } } }

  /* ---- what can be struck: the head and the two front joints (one pool), wherever they are drawn ---- */
  function bodyParts(m, M) { const J = M.J; if (!J) return []; const h = (k, p, r) => ({ key: k, dx: p[0] - m.x, dy: p[1] - p[2] - m.y, r }), g = (k, p, r) => ({ key: k, dx: p[0] - m.x, dy: p[1] - m.y, r });
    const out = [h('hd', lerp3(J.head.hb, J.head.tip, 0.5), 1.35), g('hf', [J.headF[0], J.headF[1], 0], 1.3)];
    for (const Lg of J.legs) if (Lg.k === 0) { const s = Lg.sd > 0 ? 'l' : 'r'; out.push(h('j' + s, Lg.k2, 1.0), g('t' + s, [Lg.tip[0], Lg.tip[1], 0], 0.95)); }
    return out; }

  /* ---- her death: the worlds rise to their orbits, the cage goes out, the legs lie down into a circular bridge, the black opening ---- */
  function stepEnd(FX, m, M, dt) { const E = M.end; E.t += dt; M.tg.low = 1; M.tg.brace = 0; M.stag = toward(M.stag, 1, dt, 4);
    M.dead = toward(M.dead, 1, dt, 0.7); M.tg.open = E.t > 0.8 ? 1.6 : M.tg.open; for (const Lg of M.legs) if (Lg.k === 3) { Lg.farJob = null; Lg.ext = Math.max(0, Lg.ext - dt * 1.2); if (Lg.ext <= 0) Lg.far = null; }
    if (!M.rise) M.rise = [0, 0, 0, 0]; for (let i = 0; i < 4; i++) M.rise[i] = clamp((E.t - 1.5 - i * 0.28) / 3.2, 0, 1);
    E.fade = smooth((E.t - 2.4) / 2.2); E.fold = smooth((E.t - 2.8) / 2.6); E.hole = smooth((E.t - 4.2) / 1.6); E.walk = Math.max(0, E.t - 5.2);
    if (E.t > 1.5 && !E.s1) { E.s1 = true; sfx(FX, 'chime', 392, 0.7); FX.H.text(m.x, m.y - 5, 'The worlds return to their orbits', PAL.MINT, 14); }
    if (E.t > 5.4 && !E.s2) { E.s2 = true; sfx(FX, 'thud'); sfx(FX, 'chime', 523, 0.7); FX.H.shake(5, 0.3); } }
  // the bridge: each leg's four joints laid along its eighth of a ring (radius br round bc), flat on the deck
  // (v484 XU takeover: each leg takes the eighth on its OWN side of the ring, front legs nearest the disc, hip end first, so no two legs
  // cross while they fold; the joints swing round the ring's centre (foldPt) instead of cutting straight through each other)
  function bridgePts(E, i) { const sd = i < 4 ? 1 : -1, k = i % 4, f = E.f || [0, 1, 0], l = E.l || [-1, 0, 0], a0 = Math.atan2(f[1], f[0]), al = Math.atan2(l[1], l[0]), s = angTo(a0, al) >= 0 ? sd : -sd;
    const P = u => { const a = a0 + s * (k + 0.06 + u * 0.92) * PI / 4; return [E.bc[0] + Math.cos(a) * E.br, E.bc[1] + Math.sin(a) * E.br, 0.28 + 0.1 * Math.sin(u * PI)]; }; return [P(0), P(0.36), P(0.72), P(1)]; }
  function foldPt(E, p, q, u) { if (u <= 0) return p; if (u >= 1) return q; const c = E.bc, a0 = Math.atan2(p[1] - c[1], p[0] - c[0]), a1 = Math.atan2(q[1] - c[1], q[0] - c[0]), a = a0 + angTo(a0, a1) * u, r = lerp(Math.hypot(p[0] - c[0], p[1] - c[1]), Math.hypot(q[0] - c[0], q[1] - c[1]), u);
    return [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r, lerp(p[2], q[2], u) + Math.sin(PI * u) * 1.2]; }
  /* the pet's own picture, kept small, for the procession's luminous image (drawn once; the pet itself is never touched) */
  function petPicture(FX) { try { if (typeof drawPetFull !== 'function' || typeof arc === 'undefined' || !arc.sprites) return null;   // (the pet on the field: the arcade's current sprites and form)
      const S = 96, cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d'); drawPetFull(g, S / 2, S * 0.86, S * 0.62, { t: 0, rig: false, circle: false, shadow: false, glow: false, lights: false, float: false });
      // (a luminous image: its own shape in pale mint light)
      g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(214,255,244,.72)'; g.fillRect(0, 0, S, S); return cv; } catch (e) { return null; } }
  /* the procession seen through the opening: small quiet shapes of the Cathedral's own pilgrims (no faces, no limbs) walking a slow line,
     a bier among them carrying the luminous image of the pet; everything fades toward the opening's edge (no hard crop) */
  function procession(c, E, X, Y, Rp, t) { if (!(E.hole > 0.05)) return; const a0 = E.hole * clamp(E.walk / 1.2, 0, 1); if (a0 < 0.02) return; c.save();
    const n = 7, span = Rp * 1.55, sp = Rp * 0.06, ph = (E.walk * sp) % (span / n * 1), base = Y + Rp * 0.3;
    for (let i = 0; i < n; i++) { const x = -span / 2 + (i + 0.5) * span / n + ph * 0.35, ed = 1 - Math.pow(Math.abs(x) / (Rp * 0.82), 3), al = a0 * clamp(ed, 0, 1); if (al < 0.02) continue; const s = Rp * 0.19, bob = Math.sin(t * 1.6 + i * 1.3) * s * 0.08, px = X + x, py = base + bob - Math.abs(x) * 0.12;
      if (i === 3) { // the bier: a pale slab on two bearers' level, the image above it
        c.globalAlpha = al * 0.9; c.fillStyle = '#CFC8B0'; c.beginPath(); c.ellipse(px, py - s * 0.9, s * 1.5, s * 0.22, 0, 0, TAU); c.fill();
        c.globalCompositeOperation = 'lighter'; c.globalAlpha = al * 0.55; if (typeof glowSprite === 'function') blitSized(c, glowSprite('#9CF0DE'), px - s * 2.4, py - s * 3.6, s * 4.8, s * 4.8);
        c.globalCompositeOperation = 'source-over'; c.globalAlpha = al; if (E.pet) c.drawImage(E.pet, px - s * 1.5, py - s * 3.55, s * 3, s * 3); else { c.fillStyle = '#D6FFF4'; c.beginPath(); c.ellipse(px, py - s * 1.9, s * 0.8, s * 0.9, 0, 0, TAU); c.fill(); }
        continue; }
      c.globalAlpha = al * 0.95; c.fillStyle = i % 2 ? '#B9B0CC' : '#D3CBE0'; c.beginPath(); c.moveTo(px, py - s * 2.0); c.bezierCurveTo(px + s * 0.75, py - s * 1.5, px + s * 0.6, py - s * 0.1, px, py); c.bezierCurveTo(px - s * 0.6, py - s * 0.1, px - s * 0.75, py - s * 1.5, px, py - s * 2.0); c.fill();
      c.globalAlpha = al * 0.5; c.fillStyle = '#171222'; c.beginPath(); c.ellipse(px, py - s * 1.2, s * 0.2, s * 0.26, 0, 0, TAU); c.fill(); c.globalAlpha = al * 0.9; c.fillStyle = '#F0D9A0'; c.beginPath(); c.arc(px, py - s * 1.2, s * 0.09, 0, TAU); c.fill(); }
    c.restore(); }

  /* ======================= the plain drawing (no WebGL) ======================= */
  function paintDisc(c, A2) { const Rr = A2.R, rnd = A2.rnd || Math.random; let g = c.createRadialGradient(0, 0, Rr * 0.1, 0, 0, Rr + 1.2); g.addColorStop(0, '#1E1830'); g.addColorStop(0.75, '#141021'); g.addColorStop(0.97, '#0C0914'); g.addColorStop(1, 'rgba(12,9,20,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, Rr + 1.2, 0, TAU); c.fill();
    for (let i = 0; i < 260; i++) { const a = rnd() * TAU, d = Math.sqrt(rnd()) * (Rr - 0.6), s = 0.02 + rnd() * rnd() * 0.07; c.fillStyle = `rgba(${200 + rnd() * 55},${220 + rnd() * 35},255,${0.15 + rnd() * 0.45})`; c.beginPath(); c.arc(Math.cos(a) * d, Math.sin(a) * d, s, 0, TAU); c.fill(); }
    for (const [r, w, col, al] of [[Rr - 0.35, 0.5, PAL.BONE, 0.85], [Rr - 0.35, 0.12, PAL.GOLD, 1], [3, 0.06, PAL.GOLD, 0.5]]) { c.beginPath(); c.arc(0, 0, r, 0, TAU); c.strokeStyle = rgba(col, al); c.lineWidth = w; c.stroke(); } }
  // her own fixed marks on the floor: the safe working area's ring, the four outer sectors' seams (the Orbital Step's)
  function paintMarks(c, A2) { const Rr = A2.R; c.save(); c.lineCap = 'round';
    c.beginPath(); c.arc(0, 0, SAFE_R, 0, TAU); c.strokeStyle = 'rgba(12,9,20,.5)'; c.lineWidth = 0.26; c.stroke(); c.strokeStyle = rgba(PAL.GOLD, 0.8); c.lineWidth = 0.11; c.stroke(); c.strokeStyle = rgba(PAL.GOLD_HI, 0.55); c.lineWidth = 0.035; c.stroke();
    for (let k = 0; k < 4; k++) { const a = NORTH + PI / 4 + k * PI / 2, x0 = Math.cos(a) * (SAFE_R + 0.2), y0 = Math.sin(a) * (SAFE_R + 0.2), x1 = Math.cos(a) * (Rr - 0.9), y1 = Math.sin(a) * (Rr - 0.9); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.strokeStyle = 'rgba(12,9,20,.4)'; c.lineWidth = 0.18; c.stroke(); c.strokeStyle = rgba(PAL.GOLD, 0.55); c.lineWidth = 0.06; c.stroke();
      c.fillStyle = rgba(PAL.GOLD_HI, 0.8); c.beginPath(); c.arc(x0, y0, 0.14, 0, TAU); c.fill(); }
    c.restore(); }
  // a tell, in plain light (gold / mint / the lending world's colour): a faint true area, its true edge, the fill rising as it comes due
  function tellPath(c, FX, s, T) { const X = FX.sx, Y = FX.sy; c.beginPath();
    if (s.kind === 'lane') { const dx = s.x1 - s.x0, dy = s.y1 - s.y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L * s.w / 2, ny = dx / L * s.w / 2; c.moveTo(X(s.x0 + nx), Y(s.y0 + ny)); c.lineTo(X(s.x1 + nx), Y(s.y1 + ny)); c.lineTo(X(s.x1 - nx), Y(s.y1 - ny)); c.lineTo(X(s.x0 - nx), Y(s.y0 - ny)); c.closePath(); }
    else if (s.kind === 'sector') { if (s.r0 > 0.01) { c.arc(X(s.x), Y(s.y), s.r1 * T, s.a - s.sp, s.a + s.sp); c.arc(X(s.x), Y(s.y), s.r0 * T, s.a + s.sp, s.a - s.sp, true); } else { c.moveTo(X(s.x), Y(s.y)); c.arc(X(s.x), Y(s.y), s.r1 * T, s.a - s.sp, s.a + s.sp); } c.closePath(); }
    else if (s.kind === 'disc') c.arc(X(s.x), Y(s.y), s.r * T, 0, TAU);
    else if (s.kind === 'wave') { c.arc(X(s.x), Y(s.y), s.r1 * T, s.ga + s.gw, s.ga - s.gw + TAU); c.arc(X(s.x), Y(s.y), s.r0 * T, s.ga - s.gw + TAU, s.ga + s.gw, true); c.closePath(); } }
  function drawOverlay(c, FX, t, T, gpu) { const M = FX.mem, m = FX.m; if (!M || !M.stat || !m) return; const V = vOf(FX, T, t);
    if (!gpu) { M.F.drawGround(c, V);
      for (const Lg of (M.J ? M.J.legs : [])) { const q = Lg.far ? Lg.far.top : Lg.k < 3 ? Lg.tip : null; if (!q || !(Lg.ap > 0.05)) continue; c.save(); c.globalAlpha = Lg.ap; c.beginPath(); c.arc(FX.sx(q[0]), FX.sy(q[1]), 0.85 * T, 0, TAU); c.fillStyle = '#07050D'; c.fill(); c.lineWidth = Math.max(1, T * 0.07); c.strokeStyle = PAL.GOLD; c.stroke(); c.restore(); }
      for (const Lg of M.legs) if (Lg.k === 0 && Lg.u < 1 && Lg.to && !Lg.hold) { const u = clamp(Lg.u, 0, 1); c.save(); c.beginPath(); c.arc(FX.sx(Lg.to[0]), FX.sy(Lg.to[1]), T * (1.15 - 0.5 * u), 0, TAU); c.lineWidth = Math.max(1.5, T * 0.07); c.strokeStyle = rgba(PAL.GOLD_HI, 0.4 + 0.5 * u); c.stroke(); c.fillStyle = rgba(PAL.GOLD_HI, 0.08 + 0.1 * u); c.fill(); c.restore(); }   // (v486 ZU: a front tip's step: where it will come down)
      for (const s of M.tells) { const u = s.kind === 'wave' ? clamp(s.t / s.T, 0, 1) : clamp((s.t - s.arm) / s.T, 0, 1), armed = s.kind === 'wave' || s.t >= s.arm; c.save();
        if (s.done) { tellPath(c, FX, s, T); c.fillStyle = rgba('#FFFFFF', 0.5 * (1 - s.after / (s.linger || 0.45))); c.fill(); c.restore(); continue; }
        if (s.kind === 'wave' && s.live) { tellPath(c, FX, s, T); c.fillStyle = rgba(s.col, 0.4); c.fill(); c.lineWidth = Math.max(2, T * 0.08); c.strokeStyle = rgba('#FFFFFF', 0.8); c.stroke(); c.restore(); continue; }
        if (s.kind === 'wave') { c.beginPath(); c.arc(FX.sx(s.x), FX.sy(s.y), s.rb * T, s.ga + s.gw, s.ga - s.gw + TAU); c.lineWidth = Math.max(1, T * 0.05); c.strokeStyle = rgba(s.col, 0.35); c.setLineDash([T * 0.4, T * 0.3]); c.stroke(); c.setLineDash([]);
          c.beginPath(); c.moveTo(FX.sx(s.x), FX.sy(s.y)); c.arc(FX.sx(s.x), FX.sy(s.y), s.rb * T, s.ga - s.gw, s.ga + s.gw); c.closePath(); c.fillStyle = rgba(PAL.MINT, 0.1); c.fill(); }
        if (s.direct) { tellPath(c, FX, s, T); c.fillStyle = `rgba(23,18,34,${(0.1 + 0.12 * u).toFixed(3)})`; c.fill(); }   // (v486 ZU: a plum veil under her direct strikes' light: they read on the ivory floor)
        tellPath(c, FX, s, T); c.fillStyle = rgba(s.col, armed ? (s.direct ? 0.12 + 0.24 * u : 0.06 + 0.16 * u) : 0.035); c.fill(); c.lineWidth = Math.max(1.5, T * (armed ? 0.07 : 0.04)); c.strokeStyle = rgba(s.col, armed ? 0.55 + 0.4 * u : 0.3); if (!armed) c.setLineDash([T * 0.35, T * 0.3]); c.stroke(); c.setLineDash([]);
        if (s.thread) { c.beginPath(); c.moveTo(FX.sx(s.x0), FX.sy(s.y0)); c.lineTo(FX.sx(s.x1), FX.sy(s.y1)); c.lineWidth = Math.max(1.5, T * 0.06); c.strokeStyle = PAL.GOLD_HI; c.stroke(); }
        c.restore(); }
      if (M.end && M.end.hole > 0.02) { const E = M.end; c.save(); c.globalAlpha = E.hole; c.beginPath(); c.arc(FX.sx(E.bc[0]), FX.sy(E.bc[1]), (E.br - 1.1) * T, 0, TAU); c.fillStyle = '#05040A'; c.fill(); c.lineWidth = Math.max(2, T * 0.1); c.strokeStyle = PAL.MINT; c.stroke(); c.restore(); procession(c, E, FX.sx(E.bc[0]), FX.sy(E.bc[1]), (E.br - 1.1) * T, t); } }
    groundLabels(c, FX, t, T); }
  // the order badges on the floor (they mark sequence; nothing ticks)
  function groundLabels(c, FX, t, T) { const M = FX.mem; if (!M || !M.stat) return; for (const s of M.tells) { if (s.n == null || s.done) continue; const ln = s.kind === 'lane', rm = ln || s.sp >= PI - 0.01 ? 0 : (s.r0 + s.r1) / 2, x = ln ? (s.tx != null ? s.tx : (s.x0 + s.x1) / 2) : s.x + Math.cos(s.a) * rm, y = ln ? (s.ty != null ? s.ty : (s.y0 + s.y1) / 2) : s.y + Math.sin(s.a) * rm, armed = s.t >= s.arm;   /* (v486 ZU: a lane's badge at its point: the spear's "1" / "2") */ if (typeof CATH !== 'undefined' && CATH.orderGlow) CATH.orderGlow(c, FX.sx(x), FX.sy(y), Math.max(16, T * (armed ? 1.24 : 0.96)), s.n, armed ? PAL.CORAL_HI || '#FFFFFF' : PAL.GOLD_HI); /* v492 JB: the strikes' order by glow, no digits */ else CATH_FEED.badge(c, FX.sx(x), FX.sy(y), Math.max(8, T * (armed ? 0.62 : 0.48)), s.n, armed ? '#FFFFFF' : PAL.GOLD_HI, false); } }
  function staggerRing(c, FX, T) { const M = FX.mem, m = FX.m; if (!(m && m.stunT > 0 && M.stunKind === 'drain' && !m.dead)) return; const k = m.stunT / (M.stunMax || 8), X = FX.sx(m.x), Y = FX.sy(m.y) - T * 3.2; c.save(); c.lineCap = 'round'; c.lineWidth = Math.max(3, T * 0.14); c.strokeStyle = 'rgba(12,9,20,.6)'; c.beginPath(); c.arc(X, Y, T * 0.7, 0, TAU); c.stroke(); c.strokeStyle = PAL.MINT; c.beginPath(); c.arc(X, Y, T * 0.7, -PI / 2, -PI / 2 + TAU * k); c.stroke(); c.restore(); }
  function airLabels(c, FX, T, t) { const M = FX.mem; if (M && M.stat && M.F) M.F.labels(c, vOf(FX, T, t)); }   // (the GPU path: its light is on the painter, the words here)
  function drawAir(c, FX, T, t) { const M = FX.mem; if (!M || !M.stat) return; M.F.drawOver(c, vOf(FX, T, t)); staggerRing(c, FX, T); }
  // Ulthess in plain 2D on the same skeleton: the cage's frames as ivory hoops, the worlds, the legs as tapering ivory, the black head
  function drawUlthess(c, FX, m, X, Y, T, t) { const M = FX.mem || {}, J = M.J || pose(m, M), E = M.end, P = p => [X + (p[0] - m.x) * T, Y + (p[1] - m.y - p[2]) * T];
    const dead = J.dead || 0, fade = E ? 1 - (E.fade || 0) : 1, fold = E ? E.fold || 0 : 0; c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
    const ivory = dead > 0.5 ? '#B9B4A6' : PAL.BONE, tube = (a, b, w0, w1, col) => { const pa = P(a), pb = P(b); c.strokeStyle = col; c.lineWidth = Math.max(1, (w0 + w1) / 2 * T); c.beginPath(); c.moveTo(pa[0], pa[1]); c.lineTo(pb[0], pb[1]); c.stroke(); };
    // the cage (it goes out as she dies) and its worlds
    if (fade > 0.02) { c.save(); c.globalAlpha *= fade; const ab = J.ab, hinge = add3(ab.c, ab.Uv, -CAGE.c), half = [];
      for (const sd of [1, -1]) { const ang = -sd * ab.open * 0.42, ca = Math.cos(ang), sa = Math.sin(ang);
        for (const L of CAGE.loops) { const pts = []; for (let i = 0; i <= 26; i++) { const q = loopPt(L, i / 26 * TAU, sd), e = cagePt(q[0], q[1]), y2 = e[1] * ca - (e[2] + CAGE.c) * sa, z2 = e[1] * sa + (e[2] + CAGE.c) * ca; pts.push(add3(add3(add3(hinge, ab.A, e[0]), ab.Lv, y2), ab.Uv, z2)); } half.push({ pts, w: L.w, d: pts[0][1] + pts[13][1] }); } }
      half.sort((p, q) => p.d - q.d); const wl = J.worlds.slice().sort((p, q) => p.p[1] - q.p[1]); let wi = 0;
      for (const h of half) { while (wi < wl.length && wl[wi].p[1] * 2 < h.d) { const w = wl[wi++], q = P(w.p); c.save(); c.globalAlpha *= w.al; CATH_FEED.world2D(c, w.w, q[0], q[1], w.r * T, t, w.dim > 0.4); if (w.k > 0.1) { c.globalCompositeOperation = 'lighter'; c.globalAlpha *= 0.5 * w.k; if (typeof glowSprite === 'function') blitSized(c, glowSprite(WCOL[w.w]), q[0] - w.r * T * 2, q[1] - w.r * T * 2, w.r * T * 4, w.r * T * 4); } c.restore(); }
        c.beginPath(); h.pts.forEach((p, i) => { const q = P(p); i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); }); c.closePath(); c.strokeStyle = '#8F876F'; c.lineWidth = Math.max(2, h.w * 2 * T + 2); c.stroke(); c.strokeStyle = ivory; c.lineWidth = Math.max(1.5, h.w * 2 * T); c.stroke(); c.strokeStyle = rgba(PAL.GOLD, 0.8); c.lineWidth = Math.max(1, T * 0.06); c.stroke(); }
      while (wi < wl.length) { const w = wl[wi++], q = P(w.p); c.save(); c.globalAlpha *= w.al; CATH_FEED.world2D(c, w.w, q[0], q[1], w.r * T, t, w.dim > 0.4); c.restore(); }
      tube(J.TC, add3(ab.c, ab.A, CAGE.a * 0.96), 0.7, 0.5, ivory); c.restore(); }
    // the legs (in death: laid down into the bridge)
    J.legs.forEach((Lg, i) => { let pts = [Lg.hip, Lg.k1, Lg.k2, Lg.tip]; if (fold > 0) { const b = bridgePts(E, i); pts = pts.map((p, k) => foldPt(E, p, b[k], fold)); }
      const w = Lg.k === 0 ? [0.5, 0.42, 0.34, 0.08] : [0.6, 0.5, 0.38, 0.06]; for (let k = 0; k < 3; k++) { tube(pts[k], pts[k + 1], w[k] * 1.25, w[k + 1] * 1.25, '#8F876F'); tube(pts[k], pts[k + 1], w[k], w[k + 1], ivory); }
      for (let k = 1; k < 3; k++) { const q = P(pts[k]); c.fillStyle = PAL.GOLD; c.beginPath(); c.arc(q[0], q[1], Math.max(1.5, w[k] * 0.62 * T), 0, TAU); c.fill(); }
      if (Lg.far && !fold) { tube(Lg.far.top, Lg.far.tip, 0.34, 0.06, ivory); const q = P(Lg.far.top); c.fillStyle = '#07050D'; c.beginPath(); c.ellipse(q[0], q[1], T * 0.8, T * 0.5, 0, 0, TAU); c.fill(); c.strokeStyle = PAL.GOLD; c.lineWidth = Math.max(1, T * 0.06); c.stroke(); } });
    // the thorax, the neck, the head
    if (fade > 0.02) { c.save(); c.globalAlpha *= fade; const tc = P(J.TC); c.fillStyle = ivory; c.beginPath(); c.ellipse(tc[0], tc[1], T * 1.7, T * 1.25, 0, 0, TAU); c.fill(); c.strokeStyle = PAL.GOLD; c.lineWidth = Math.max(1, T * 0.07); c.stroke();
      for (let i = 0; i < 3; i++) tube(J.neck[i], J.neck[i + 1], 0.62 - i * 0.1, 0.52 - i * 0.1, ivory);
      const H = J.head, pb = P(H.hb), pt = P(H.tip), pl = P(add3(add3(H.hb, H.hx, 0.65), H.hy, 1.0)), pr = P(add3(add3(H.hb, H.hx, 0.65), H.hy, -1.0)), pu = P(add3(add3(H.hb, H.hx, 0.4), H.hz, 0.7));
      c.strokeStyle = PAL.GOLD; c.lineWidth = Math.max(1, T * 0.07); const jw = 1 + 0.5 * (H.jaw || 0); for (const sd of [-1, 1]) for (const k of [0, 1]) { const a = P(add3(add3(H.hb, H.hx, 1.5 + k * 0.4), H.hy, sd * 0.3)), b = P(add3(add3(add3(H.hb, H.hx, 2.3 + k * 0.5 + 0.3 * Math.max(0, -(H.jaw || 0))), H.hy, sd * (1.1 + k * 0.5) * jw), H.hz, -0.5));   /* (v486 ZU: jw: spread for a snap, then shut) */ c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo(a[0] + (b[0] - a[0]) * 0.8, a[1], b[0], b[1]); c.stroke(); }
      c.fillStyle = '#0B0812'; c.beginPath(); c.moveTo(pt[0], pt[1]); c.lineTo(pl[0], pl[1]); c.lineTo(pu[0], pu[1]); c.lineTo(pr[0], pr[1]); c.closePath(); c.fill(); c.beginPath(); c.moveTo(pl[0], pl[1]); c.lineTo(pb[0], pb[1]); c.lineTo(pr[0], pr[1]); c.lineTo(pu[0], pu[1]); c.closePath(); c.fill();
      const pe = P(H.eye); c.fillStyle = dead > 0.5 ? '#4A6A66' : PAL.MINT; c.beginPath(); c.ellipse(pe[0], pe[1], T * 0.42, T * 0.2, 0, 0, TAU); c.fill(); c.restore(); }
    // (v486 ZU: the wind-up's light on her body; a flung world in the air, its shadow under it)
    if (typeof glowSprite === 'function') { c.save(); c.globalCompositeOperation = 'lighter'; for (const g of (J.glow || [])) { const q = P(g.p), rr = g.r * T; c.globalAlpha = 0.7 * g.k; blitSized(c, glowSprite(g.col), q[0] - rr, q[1] - rr, rr * 2, rr * 2); if (g.aim) { const e = P(g.aim); c.globalAlpha = 0.25 + 0.4 * g.k; c.strokeStyle = g.col; c.lineWidth = Math.max(1, T * 0.08); c.beginPath(); c.moveTo(q[0], q[1]); c.lineTo(e[0], e[1]); c.stroke(); } } c.restore(); }
    for (const q of (J.shots || [])) { const p = P(q.p), r = q.r * T; if (q.fly) { const g = P([q.p[0], q.p[1], 0]); c.save(); c.globalAlpha = 0.35 * q.k; c.fillStyle = '#07050D'; c.beginPath(); c.ellipse(g[0], g[1], r * 0.9, r * 0.4, 0, 0, TAU); c.fill(); c.restore(); }
      c.save(); if (typeof glowSprite === 'function') { c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.6 * q.k; blitSized(c, glowSprite(WCOL[q.w]), p[0] - r * 2.2, p[1] - r * 2.2, r * 4.4, r * 4.4); c.globalCompositeOperation = 'source-over'; } c.globalAlpha = Math.max(0.2, q.k); CATH_FEED.world2D(c, q.w, p[0], p[1], r, t, false); c.restore(); }
    c.restore(); }
})());
