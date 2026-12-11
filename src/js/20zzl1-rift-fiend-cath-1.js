/* ---------- (v484 XI) IRIX, THE WALKING CATHEDRAL ----------
   The Cathedral of Uncreation's first boss, on the forecourt under the nave the streets of the coffin city end beneath: a 36-metre
   circular court of polished black, four symbolic gates at its cardinal edges and two control pedestals (CATH_PASSAGE, 20zzl0).
   The nave stands up: a headless six-legged beast carrying a cathedral as its carapace. Three overlapping ivory roof plates make its
   steep back, a broken spire grows from the rear one; six black two-jointed limbs with broad gold-edged feet; its front splits along
   a vertical seam into an arched mouth lined with square pillars round a tiny, brightly lit corridor that recedes farther than the
   body could hold; three door-shaped apertures a flank blink with mint light; an eye-shaped golden pendulum swings in its chest. It
   moves like a huge predatory animal: every foot is planted where it lands and stays there until its turn to step.
   (Drawn about three quarters of the spec's sixteen by eleven metres, so that side-on it still fits a phone at the fight's zoom.)
   ITS CYCLE (the first of each alone, then in turn):
   1. PROCESSIONAL CHARGE: it crouches, shows its ENTRY gate and projects the linked EXIT lane; a ghost of it walks the whole run
      before it commits. It runs into the entry and comes out of the exit across the court: the exit lane is the danger.
   2. THE SECOND FOOTFALL: its front legs stamp one half of the court; two seconds later the same footprints strike again. Both are
      numbered from the start ("1", "2"): one dodge into the other half avoids both; stepping back too soon takes the second.
   3. RING THE INNER BELL: the pendulum charges a beam toward a marked gate. A pedestal turns the links so the beam's exit meets the
      cracked gold plate on its flank; the input, the output and the impact point are previewed throughout. Returned, the beam
      STAGGERS it for twelve seconds and it takes half as much damage again; missed, the output lane is struck (shown from the
      start) and the next cycle offers the bell again. It can be hurt the whole time.
   AT HALF HEALTH the shell lifts off a larger corridor of stars and two paradox mites climb out, once. From then a charge is paired
   with ONE delayed footfall on the lane it has just left ("1" the run, "2" the echo), and the bell follows in a window of its own:
   nothing resolves on a pedestal while it is being turned.
   (v486 ZI) MORE AGGRESSIVE: three times the health, 1.4 times the blows; it hunts the pet round the court between acts, and fills the
   gaps between them with DIRECT ATTACKS (two, three past half health): the TALON STOMP, THE NAVE BITES, THE ROOF SHRUGS (see below).
   Its front and middle feet and its lowered chest share one health pool and stay in reach (the front ones leave the floor only for
   the short rise before a stamp). The spire is scenery.
   IT DIES by folding its legs under it and settling: its mouth, at the floor now and still lit, is the way on into the Orrery (the
   stage's exit: the pet walks through it; 20m's rewards follow as for any fallen boss).
   Drawn by IRIX_GL (20zzl1a: a sculpted, lit GPU model posed on this file's skeleton, RIG); without WebGL the plain drawing below.
   Its marks on the floor and its light in the air go through the rift's own GPU passes (CATH_PROPS' queues) when they run. */
const CATH_IRIX = (() => {
  const ENTRY = { id: 'irix', hpK: 2.76, dmgK: 3.64,   /* v486 ZI: health x3, blows x1.4 (the user's request; was 0.92 / 2.6, v484 XD's measured tuning) */ name: 'Irix', title: 'The Walking Cathedral', color: '#171222', glow: '#F2DDA0', accent: '#9CF0DE', biome: 'coffincity', r: 3.0, els: ['light', 'dark'], phases: 2 };
  const { TAU, hit } = RiftFiend, PK = CATH_PASSAGE, PAL = PK.PAL;
  const cl = (x, a, b) => x < (a == null ? 0 : a) ? (a == null ? 0 : a) : x > (b == null ? 1 : b) ? (b == null ? 1 : b) : x, sm = u => { u = cl(u); return u * u * (3 - 2 * u); }, lerp = (a, b, u) => a + (b - a) * u;
  const toward = (v, want, dt, k) => (v || 0) + (want - (v || 0)) * Math.min(1, dt * k), decay = (v, dt, k) => Math.max(0, (v || 0) - dt * k);
  const angTo = (a, b) => { let d = b - a; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; return d; }, turnTo = (a, b, dt, w) => a + cl(angTo(a, b), -w * dt, w * dt);
  const add3 = (a, b, k) => [a[0] + b[0] * (k == null ? 1 : k), a[1] + b[1] * (k == null ? 1 : k), a[2] + b[2] * (k == null ? 1 : k)], sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len3 = a => Math.hypot(a[0], a[1], a[2]), nrm3 = a => { const l = len3(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, lerp3 = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
  const AR = 18;
  /* (v486 ZI) its blows, as shares of its own blow (m.dmg); with the x1.4 define line no single blow may pass ~90% of the pet's health
     (the bench's pet: m.dmg is ~0.72 of its health), so the signature blows came down (were charge 1.5, lane echo 1.25, stamp 1.6 / 1.35,
     the bell's miss 1.6); the direct attacks sit at ~25-45% */
  const DMG = { charge: 1.15, echo: 1.0, stamp: 1.2, stamp2: 1.05, miss: 1.2, stomp: 0.6, bite: 0.6, tile: 0.35 };
  /* the body's measures (its own frame: u forward, v left, h up; tiles) */
  const GEO = { X0: -5.3, X1: 4.2, HW: 1.9, Z0: 3.0, Z1: 5.6, HIPS: [3.0, -0.45, -3.85], HIPV: 2.0, HIPH: 2.8, L1: 1.55, L2: 1.95, FOOTV: 3.5, ANK: 0.62, FOOTR: 1.12,
    ROOF: [{ x0: 0.75, x1: 4.95, zr: 9.0, ze: 4.97, ye: 2.32 }, { x0: -2.75, x1: 1.4, zr: 8.25, ze: 5.23, ye: 2.25 }, { x0: -5.95, x1: -2.15, zr: 7.6, ze: 5.4, ye: 2.2 }],
    MOUTH: { x: 4.2, hw: 1.15, z0: 3.0, zs: 5.3, z1: 6.8 }, PEND: { x: 3.95, z: 6.65, len: 1.35 }, WIN: [2.55, -0.55, -3.65], WINZ: [3.55, 4.2, 4.75], PLATE: { x: 1.02, z: 4.25, r: 0.8 }, SPIRE: { x: -4.7 } };
  const GG = () => (typeof IRIX_GL !== 'undefined' ? IRIX_GL : null), ggGPU = () => { const o = GG(); return !!(o && o.gpu()); };
  /* the stage this fight runs in (its module makes itself known here: CATH_IRIX.make) */
  let CUR = null; const cur = FX => (CUR && FX && FX.H && CUR.g === FX.H.g ? CUR : null);
  const view = (FX, T, t) => ({ sx: FX.sx, sy: FX.sy, T, t });
  const arena = { R: AR, carve() {}, start: C => ({ x: C.x + 0.5, y: C.y + AR - 4.2 }) };

  /* ---------- the skeleton: where everything is (shared by the GPU model and the plain drawing) ---------- */
  function pose(m, M) { const hd = M.hd == null ? Math.PI / 2 : M.hd, bt = M.bt || 0, fold = M.fold || 0, cr = M.crouch || 0, rear = M.rear || 0, stag = M.stag || 0, rc = M.recoil || 0, sl = M.slam || 0, sc = M.scale == null ? 1 : M.scale, low = M.low == null ? 0.35 : M.low;
    const cf = Math.cos(hd), sf = Math.sin(hd), life = (1 - fold) * (1 - (M.still || 0)), br = Math.sin(bt * 1.15) * 0.05 * life, st = M.step || 0;
    const B = { x: m.x - cf * rc * 0.35, y: m.y - sf * rc * 0.35 };
    const z = -cr * 0.95 - fold * (GEO.Z0 - 0.06) - stag * 0.62 + br - st * 0.1 + rear * 0.35 - sl * 0.3;
    const pitch = rear * 0.34 - cr * 0.085 - low * 0.05 * (1 - fold) - sl * 0.07 + rc * 0.05 + stag * 0.06 * Math.sin(bt * 2.3) + (M.pitchK || 0) * 0.5;
    const roll = (Math.sin(bt * 0.7) * 0.012 + (M.rollK || 0) * 0.6 + stag * 0.07 * Math.sin(bt * 1.7)) * (1 - fold);
    const W0 = RiftFiend.frame(B, hd, { z, pitch, roll, scale: sc }), O = W0(0, 0, 0), dirW = (u, v, h) => sub3(W0(u, v, h), O);
    return { hd, cf, sf, B, W0, dirW, O, z, pitch, roll, sc, fold, bt, fw: [cf, sf] }; }
  // a foot's place of rest on the floor (world), from the heading alone
  function restOf(m, M, i, lead) { const sd = i < 3 ? 1 : -1, k = i % 3, hd = M.hd == null ? Math.PI / 2 : M.hd, cf = Math.cos(hd), sf = Math.sin(hd), sc = M.scale == null ? 1 : M.scale, fold = M.fold || 0, cr = M.crouch || 0;
    const u = (GEO.HIPS[k] + (k === 0 ? 0.55 : k === 2 ? -0.5 : 0) + (lead || 0)) * sc, v = sd * lerp(GEO.FOOTV + cr * 0.45, 2.95, fold) * sc; return [m.x + cf * u - sf * v, m.y + sf * u + cf * v, 0]; }
  /* a leg: the hip on the body, the foot where it is planted (or lifted: a step, a stamp), the knee solved between them, bowed out and up */
  function legPose(P, M, i) { const sd = i < 3 ? 1 : -1, k = i % 3, G = GEO, sc = P.sc, Lg = (M.legs && M.legs[i]) || null, hip = P.W0(G.HIPS[k], sd * G.HIPV, G.HIPH);
    let foot = Lg ? [Lg.x, Lg.y, Lg.z || 0] : restOf({ x: P.B.x, y: P.B.y }, M, i);
    // a stamping front leg: swung up, forward and out, then driven down
    const stp = k === 0 ? (sd > 0 ? M.stompL || 0 : M.stompR || 0) : 0; if (stp > 0.001) { const up = P.W0(G.HIPS[0] + 2.6, sd * 3.0, 0); foot = [lerp(foot[0], up[0], stp), lerp(foot[1], up[1], stp), Math.max(foot[2], stp * 3.3 * sc)]; }
    // (v486 ZI) the talon stomp: this foot raised high over the marked spot (up), then driven down onto it (slam)
    const rc = M.reach; if (rc && rc.i === i) { const up = rc.up || 0, sl = rc.slam || 0, hx = lerp(foot[0], rc.x, 0.8), hy = lerp(foot[1], rc.y, 0.8), hz = (2.9 + 0.45 * up) * sc, f = [lerp(foot[0], hx, up), lerp(foot[1], hy, up), lerp(foot[2], hz, up)]; foot = [lerp(f[0], rc.x, sl), lerp(f[1], rc.y, sl), f[2] * (1 - sl)]; }
    const ank = [foot[0], foot[1], foot[2] + G.ANK * sc]; let d = sub3(ank, hip), L = len3(d); const l1 = G.L1 * sc, l2 = G.L2 * sc, mx = (l1 + l2) * 0.985;
    if (L > mx) { d = [d[0] * mx / L, d[1] * mx / L, d[2] * mx / L]; L = mx; }
    const a = Math.max(-1, Math.min(1, (l1 * l1 + L * L - l2 * l2) / (2 * l1 * Math.max(L, 1e-4)))), al = a * l1, hh = Math.sqrt(Math.max(0, l1 * l1 - al * al)), ax = nrm3(d);
    // the pole: out from the body and up (folded: more up than out, the knees stand high beside the roof's eaves)
    const out = P.dirW(0, sd, 0), pole0 = add3([out[0] * 0.8, out[1] * 0.8, out[2] * 0.8], [0, 0, 0.75 + P.fold * 0.9 + (M.crouch || 0) * 0.3]), pd = pole0[0] * ax[0] + pole0[1] * ax[1] + pole0[2] * ax[2], pole = nrm3(sub3(pole0, [ax[0] * pd, ax[1] * pd, ax[2] * pd]));
    const knee = add3(add3(hip, ax, al), pole, hh), an2 = add3(hip, d);
    return { hip, knee, ank: an2, foot: [an2[0], an2[1], an2[2] - G.ANK * sc], sd, k, lift: foot[2] }; }
  // where the pendulum hangs and how far it has swung (radians about the body's long axis), its bob's place
  function pendPose(P, M) { const G = GEO.PEND, a = M.pend || 0, top = P.W0(G.x, 0, G.z), bob = P.W0(G.x, -Math.sin(a) * G.len, G.z - Math.cos(a) * G.len); return { top, bob, a }; }
  const chestAt = (P, M) => pendPose(P, M).bob;
  const mouthAt = P => P.W0(GEO.MOUTH.x + 0.5, 0, 0);
  const plateAt = (P, sd) => P.W0(GEO.PLATE.x, sd * (GEO.HW + 0.2), GEO.PLATE.z);
  /* the feet: each stays where it is planted until its rest place has drifted a stride away and its neighbours are down; then it
     steps (an arc, a moment), landing ahead of where the body is going. free: 0 planted .. 1 carried with the body (the charge's gallop) */
  function stepLegs(FX, m, M, dt) { const L = M.legs, sp = Math.hypot(M.vx || 0, M.vy || 0), free = M.legFree || 0, sc = M.scale == null ? 1 : M.scale; let lift = 0, lL = 0, lR = 0, lF = 0, lB = 0;
    for (let i = 0; i < 6; i++) { const Lg = L[i], k = i % 3, sd = i < 3 ? 1 : -1, rest = restOf(m, M, i);
      if (M.reach && M.reach.i === i && free < 0.5) { Lg.sw = null; Lg.z = 0; continue; }   // (v486 ZI: the stomping foot is the act's)
      if (free > 0.5) { // the gallop: diagonal pairs thrown forward together
        const ph = (M.gait || 0) + ((k + (sd > 0 ? 0 : 1)) % 2 ? Math.PI : 0) + k * 0.35, s = Math.sin(ph), hd = M.hd, st = 1.7 * sc; Lg.x = rest[0] + Math.cos(hd) * Math.cos(ph) * st; Lg.y = rest[1] + Math.sin(hd) * Math.cos(ph) * st; Lg.z = Math.max(0, s) * 1.25 * sc; Lg.sw = null; lift += Lg.z; continue; }
      if (Lg.sw) { const S = Lg.sw; S.u += dt / S.dur; const u = cl(S.u), e = sm(u); Lg.x = lerp(S.x0, S.x1, e); Lg.y = lerp(S.y0, S.y1, e); Lg.z = Math.sin(u * Math.PI) * S.h;
        if (S.u >= 1) { Lg.sw = null; Lg.z = 0; Lg.down = 1; if (FX && !M.quiet) footfall(FX, m, M, Lg, S.h > 0.8); } }
      else { Lg.z = 0; const d = Math.hypot(rest[0] - Lg.x, rest[1] - Lg.y), thr = (M.fold > 0.3 ? 0.25 : 0.95 + sp * 0.07) * sc;
        if (d > thr) { // (neighbours: the next leg along the same side and the one across)
          const nb = [sd > 0 ? (k + 1) % 3 : 3 + (k + 1) % 3, sd > 0 ? (k + 2) % 3 : 3 + (k + 2) % 3, sd > 0 ? i + 3 : i - 3], busy = nb.some(j => L[j].sw && L[j].sw.u < 0.62);
          if (!busy || d > thr * 2.1) { const ld = Math.min(1.5, sp * 0.26), tx = rest[0] + (M.vx || 0) / Math.max(sp, 0.01) * ld, ty = rest[1] + (M.vy || 0) / Math.max(sp, 0.01) * ld; Lg.sw = { u: 0, dur: (0.3 - Math.min(0.12, sp * 0.014)) * (M.fold > 0.3 ? 1.5 : 1), x0: Lg.x, y0: Lg.y, x1: tx, y1: ty, h: (0.55 + Math.min(0.75, d * 0.35)) * sc }; } } }
      Lg.down = decay(Lg.down, dt, 3); lift += Lg.z; if (sd > 0) lL += Lg.z; else lR += Lg.z; if (k === 0) lF += Lg.z; if (k === 2) lB += Lg.z; }
    // the body rides its legs: it dips toward a lifted corner and sinks a little as the weight comes off
    M.step = toward(M.step, cl(lift * 0.55), dt, 9); M.rollK = toward(M.rollK, cl((lR - lL) * 0.05, -0.08, 0.08), dt, 7); M.pitchK = toward(M.pitchK, cl((lB - lF) * 0.035, -0.06, 0.06), dt, 7); }
  function plant(m, M) { M.legs = []; for (let i = 0; i < 6; i++) { const r = restOf(m, M, i); M.legs.push({ x: r[0], y: r[1], z: 0, sw: null, down: 0 }); } }
  function footfall(FX, m, M, Lg, heavy) { dust(FX, Lg.x, Lg.y, heavy ? 0.9 : 0.5, heavy ? 3 : 1); M.falls.push({ x: Lg.x, y: Lg.y, t: 0, life: 0.7, r: heavy ? 1.5 : 1.1, seed: Math.random() * 40 }); if (M.falls.length > 14) M.falls.shift(); if (heavy && !M.end) FX.H.shake(1.6, 0.08); if (heavy && FX.H.sfx.thud && Math.random() < 0.4) FX.H.sfx.thud(); }
  function dust(FX, x, y, r, n) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, d = r * (0.3 + Math.random() * 0.7), life = 0.6 + Math.random() * 0.5; FX.H.part({ kind: 'smoke', x: x + Math.cos(a) * d * 0.6, y: y + Math.sin(a) * d * 0.4, vx: Math.cos(a) * (0.8 + r), vy: Math.sin(a) * (0.5 + r * 0.5) - 0.6, drag: 1.2, life, max: life, size: 0.45 + r * 0.25, color: Math.random() < 0.5 ? '#4A4058' : '#8A8196' }); } }
  // the hit proxies: the four forward feet and the lowered chest (one pool); a foot in the air is out of reach while it is up
  function bodyParts(m, M) { const P = pose(m, M), out = []; for (const i of [0, 3, 1, 4]) { const L = legPose(P, M, i); out.push(hit('f' + i, [L.foot[0], L.foot[1], L.foot[2] * 2.2 + 0.2], 1.05, m)); }
    const c = P.W0(GEO.MOUTH.x + 0.3, 0, GEO.Z0 - 0.4); out.push(hit('ch', [c[0], c[1], Math.max(0, c[2] - 1.2) * 1.6], 1.5, m)); return out; }

  /* ---------- the fight ---------- */
  const say = (FX, key, s, sub, col, long) => { const M = FX.mem, first = !M.seen[key]; M.seen[key] = true; FX.H.banner(s, sub, col, first ? (long || 3.0) : 1.2, true); };
  const inLane = (L, x, y, rr) => { const rx = x - L.x, ry = y - L.y, al = rx * Math.cos(L.a) + ry * Math.sin(L.a), of = Math.abs(-rx * Math.sin(L.a) + ry * Math.cos(L.a)); return al > -rr && al < L.len + rr && of < L.w / 2 + rr; };
  const inHalf = (C, n, x, y, rr) => (x - C.x) * n[0] + (y - C.y) * n[1] > -rr && Math.hypot(x - C.x, y - C.y) < AR + rr;
  function clearActs(FX, m, M) { const P = M.P; if (m.under) FX.untarget(false); if ((M.scale != null && M.scale < 0.99) || M.legFree) { M.scale = 1; plant(m, M); } M.A = null; P.hide(); P.locked = false; P.armed = false; M.rearTo = 0; M.crouchTo = 0; M.legFree = 0; M.scaleTo = 1; M.hidden = 0; M.echo = null; M.half = null; M.bellK = 0; m.act = 'prowl'; m.actT = 0;
    M.reach = null; M.blane = null; M.shrugTo = 0; M.tellTo = 0; M.jawTo = 0; if (M.spots) M.spots = M.spots.filter(s => s.tile); }   // (v486 ZI: a direct attack cut short leaves nothing marked; tiles already flung still land on their shown spots)
  function toProwl(FX, m, M, rest) { M.A = null; m.act = 'prowl'; m.actT = -(rest || 0); }
  function choose(FX, m, M) { let k = M.nextAct; M.nextAct = null; const P2 = FX.S.lv >= 3;
    // (v486 ZI) between its signature acts it goes for the pet itself: two direct attacks (three past half health), then the next act
    if (k === 'stomp' || k === 'bite' || k === 'tiles') { startDirect(FX, m, M, k); return; }
    if (!k && M.dq > 0) { M.dq--; startDirect(FX, m, M, null); return; }
    if (!k) { const CY = P2 ? ['combo', 'bell'] : ['charge', 'foot', 'bell']; k = CY[M.picks % CY.length]; M.picks++; }
    M.dq = P2 ? 3 : 2;
    if (k === 'charge' || k === 'combo') startCharge(FX, m, M, k === 'combo'); else if (k === 'foot') startFoot(FX, m, M); else startBell(FX, m, M); }
  // walking: toward a point at a speed, turning to face where it goes (or a given heading once close)
  function walk(FX, m, M, x, y, spd, dt, faceA) { const dx = x - m.x, dy = y - m.y, d = Math.hypot(dx, dy); if (d > 0.08) { const v = Math.min(spd, d * 3 + 0.4), s = Math.min(d, v * dt); m.x += dx / d * s; m.y += dy / d * s; M.hdTo = d > 1.6 ? Math.atan2(dy, dx) : faceA == null ? M.hdTo : faceA; } else if (faceA != null) M.hdTo = faceA; return d; }

  /* ---- 1. Processional Charge (and, past half health, its delayed footfall on the vacated lane) ---- */
  function startCharge(FX, m, M, combo) { const P = M.P, me = FX.me, F = FX.S.fast, P2 = FX.S.lv >= 3; let best = null;
    // the exit whose lane lies nearest the pet: the run is aimed at it; its partner, as the links stand, is the entry it shows
    for (const g of P.gates) { const L = P.lane(g.id, { from: 0.6 }), rx = me.x - L.x, ry = me.y - L.y, E0 = P.gate(P.partner(g.id)), off = Math.abs(-rx * Math.sin(L.a) + ry * Math.cos(L.a)) + 0.02 * Math.hypot(E0.x - m.x, E0.y - m.y); if (!best || off < best.off) best = { g, off }; }
    const exit = best.g.id, entry = P.partner(exit), lane = P.lane(exit, { from: 0.6, len: 2 * (AR - 0.8) - 5.2, w: 5 }), first = !M.seen.charge;
    M.A = { k: 'charge', combo, t: 0, step: 0, W: ((P2 ? 2.8 : 3.2) + (first ? 0.8 : 0)) / F, entry, exit, lane, x0: m.x, y0: m.y, u: 0, hitDone: false };
    P.locked = true; P.armed = false; m.act = 'charge'; m.actT = 0; M.stat.charges++;
    P.show('run', { kind: 'run', src: () => ({ x: M.A ? M.A.x0 : m.x, y: M.A ? M.A.y0 : m.y }), entry, k: 0, w: 5, len: lane.len, from: 0.6, n: combo ? 1 : null });
    if (FX.H.sfx.hum) FX.H.sfx.hum();
    if (combo) say(FX, 'combo', 'THE PROCESSION RETURNS', 'After its run, ONE more footfall lands on the same lane ("2"). Stay out until both have passed', PAL.CORAL_HI, 3.2);
    else say(FX, 'charge', 'PROCESSIONAL CHARGE', 'It enters the gold gate and comes OUT of its partner: the coral lane is the danger. Its ghost shows the whole run', PAL.GOLD_HI, 3.4); }
  function chargeStep(FX, m, M, dt) { const A = M.A, P = M.P, me = FX.me, E = P.gate(A.entry), X = P.gate(A.exit), L = A.lane; A.t += dt; const pv = P.pv.run;
    if (A.step === 0) { const k = cl(A.t / A.W); if (pv) pv.k = k; M.crouchTo = sm(k * 1.6); M.hdTo = Math.atan2(E.y - m.y, E.x - m.x); M.ghostU = (A.t * 0.42) % 1; M.jawTo = 0.25 + 0.5 * k;
      if (A.t >= A.W) { A.step = 1; A.t = 0; A.x0 = m.x; A.y0 = m.y; M.ghostU = -1; M.legFree = 1; if (FX.H.sfx.whoosh) FX.H.sfx.whoosh(); FX.H.shake(4, 0.2); } }
    else if (A.step === 1) { const dur = 0.85, u = cl(A.t / dur), e = u * u; m.x = lerp(A.x0, E.x, e); m.y = lerp(A.y0, E.y, e); M.hd = M.hdTo = Math.atan2(E.y - A.y0, E.x - A.x0); M.crouchTo = 0.55; M.scaleTo = 1; M.scale = lerp(1, 0.22, sm((u - 0.7) / 0.3)); M.hidden = sm((u - 0.82) / 0.18);
      if (Math.random() < dt * 30) dust(FX, m.x + FX.rnd(-2, 2), m.y + FX.rnd(-1, 1), 0.8, 1);
      if (u >= 1) { A.step = 2; A.t = 0; M.hidden = 1; FX.untarget(true); FX.H.ring(E.x, E.y, 0.4, 3.2, 0.4, PAL.GOLD_HI, 0.3); FX.H.flash(0.12, PAL.GOLD_HI); m.x = X.x; m.y = X.y; M.hd = M.hdTo = X.a; plant(m, M); } }
    else if (A.step === 2) { if (pv) pv.k = 1; if (A.t >= 0.4) { A.step = 3; A.t = 0; FX.untarget(false); FX.H.ring(X.x, X.y, 0.4, 3.6, 0.45, PAL.CORAL_HI, 0.3); FX.H.shake(8, 0.3); if (FX.H.sfx.crash) FX.H.sfx.crash(); if (A.combo) M.echo = { lane: L, t: 0, at: 2.0, done: false }; } }
    else if (A.step === 3) { const dur = 1.0, u = cl(A.t / dur), e = 1 - (1 - u) * (1 - u), d = e * (L.len - 2.6), ca = Math.cos(L.a), sa = Math.sin(L.a); m.x = L.x + ca * d; m.y = L.y + sa * d; M.hd = M.hdTo = L.a; M.scale = lerp(0.22, 1, sm(u / 0.18)); M.hidden = 1 - sm(u / 0.1); M.crouchTo = 0.45 * (1 - u); A.u = u; A.front = d + 4.4;
      if (Math.random() < dt * 40) dust(FX, m.x + FX.rnd(-2.4, 2.4), m.y + FX.rnd(-1.5, 1.5), 1, 1);
      // the run itself: whatever stands in the lane as its front passes is struck, once
      if (!A.hitDone && !me.dead) { const rx = me.x - L.x, ry = me.y - L.y, al = rx * ca + ry * sa, of = Math.abs(-rx * sa + ry * ca); if (of < L.w / 2 + me.r * 0.4 && al > d - 5.6 && al < A.front) { A.hitDone = true; M.stat.chargeIn++; if (FX.hurt(m.dmg * DMG.charge)) { M.stat.chargeHit++; const s = (-rx * sa + ry * ca) >= 0 ? 1 : -1; me.push = { vx: -sa * s * 11, vy: ca * s * 11, t: 0.22 }; FX.H.text(me.x, me.y - 1.6, 'Trampled!', PAL.CORAL_HI, 15); } } }
      if (u >= 1) { A.step = 4; A.t = 0; M.legFree = 0; M.scale = 1; M.hidden = 0; plant(m, M); P.hide('run'); if (!A.hitDone) M.stat.chargeMiss++; } }
    else { M.crouchTo = 0; M.jawTo = 0; M.hdTo = FX.angPet(m.x, m.y); const hold = A.combo && M.echo && !M.echo.done; if (A.t >= 1.0 && !hold) { P.locked = false; toProwl(FX, m, M, 0.2); } } }
  // the delayed footfall on the vacated lane ("2"): the same lane struck once more, two seconds after it came out
  function echoStep(FX, m, M, dt) { const E = M.echo; if (!E) return; E.t += dt; if (E.done) { if (E.t > E.at + 0.7) M.echo = null; return; }
    if (E.t >= E.at) { E.done = true; const me = FX.me, L = E.lane; for (let d = 1.5; d < L.len; d += 4.2) { const x = L.x + Math.cos(L.a) * d, y = L.y + Math.sin(L.a) * d; M.falls.push({ x: x - Math.sin(L.a) * 1.3, y: y + Math.cos(L.a) * 1.3, t: 0, life: 0.9, r: 1.6, seed: d, echo: 1 }); M.falls.push({ x: x + Math.sin(L.a) * 1.3, y: y - Math.cos(L.a) * 1.3, t: 0, life: 0.9, r: 1.6, seed: d + 7, echo: 1 }); dust(FX, x, y, 1, 1); }
      FX.H.shake(7, 0.25); if (FX.H.sfx.thud) FX.H.sfx.thud(); M.stat.echoes++;
      if (!me.dead && inLane(L, me.x, me.y, me.r * 0.4)) M.stat.echoIn++; if (!me.dead && inLane(L, me.x, me.y, me.r * 0.4) && FX.hurt(m.dmg * DMG.echo)) { M.stat.echoHit++; FX.H.text(me.x, me.y - 1.6, 'The second footfall!', PAL.CORAL_HI, 15); } } }

  /* ---- 2. The Second Footfall: one half of the court, twice, two seconds apart ---- */
  function startFoot(FX, m, M) { const P = M.P, F = FX.S.fast, first = !M.seen.foot; M.A = { k: 'foot', t: 0, step: 0, W: ((FX.S.lv >= 3 ? 2.3 : 2.6) + (first ? 0.9 : 0)) / F, gap: 2.0, n: null }   /* (the spec's two seconds, at every cycle) */; m.act = 'foot'; m.actT = 0; P.locked = true; P.armed = false; M.stat.foots++;
    say(FX, 'foot', 'THE SECOND FOOTFALL', 'It stamps HALF the court ("1"), and the same footprints strike again two seconds later ("2"). Cross to the other half and STAY', PAL.CORAL_HI, 3.6); }
  function footStep(FX, m, M, dt) { const A = M.A, C = FX.C, me = FX.me; A.t += dt;
    if (A.step === 0) { // to its stance by the court's middle, turned toward the half the pet stands in
      let nx = me.x - C.x, ny = me.y - C.y; const l = Math.hypot(nx, ny); if (l < 0.6) { nx = Math.cos(M.hd); ny = Math.sin(M.hd); } else { nx /= l; ny /= l; }
      const d = walk(FX, m, M, C.x - nx * 2.3, C.y - ny * 2.3, 6.2, dt, Math.atan2(ny, nx)); if ((d < 0.5 && Math.abs(angTo(M.hd, Math.atan2(ny, nx))) < 0.5) || A.t > 3.2) { A.step = 1; A.t = 0; A.n = [nx, ny]; A.a = Math.atan2(ny, nx); M.hdTo = A.a; M.half = { n: A.n, a: A.a, t: 0, W: A.W, gap: A.gap, s: 1 }; if (FX.H.sfx.hum) FX.H.sfx.hum(); } }
    else if (A.step === 1) { const k = cl(A.t / A.W), up = sm((A.t - (A.W - 1.05)) / 0.8); M.half.t = A.t; M.rearTo = up; M.stompTo = [up, up]; M.hdTo = A.a; M.jawTo = 0.3 * k;
      if (A.t >= A.W) { A.step = 2; A.t = 0; stampNow(FX, m, M, A, false); } }
    else if (A.step === 2) { M.half.t = A.W + A.t; M.half.s = 2; M.rearTo = 0; M.stompTo = [0, 0]; if (A.t >= A.gap) { A.step = 3; A.t = 0; stampNow(FX, m, M, A, true); } }
    else { M.half.t = A.W + A.gap + A.t; M.half.s = 3; if (A.t >= 0.9) { M.half = null; M.P.locked = false; toProwl(FX, m, M, 0.3); } } }
  function stampNow(FX, m, M, A, echo) { const me = FX.me, C = FX.C, P = pose(m, M); M.slam = 1; M.stompL = M.stompR = 0; M.stompTo = [0, 0]; M.rear = echo ? M.rear : 0;
    for (const i of [0, 3]) { const L = legPose(P, M, i); M.falls.push({ x: L.foot[0], y: L.foot[1], t: 0, life: 1.1, r: 2.6, seed: i * 3 + (echo ? 9 : 0), echo: echo ? 1 : 0, big: 1 }); dust(FX, L.foot[0], L.foot[1], 1.4, 5); }
    for (let i = 0; i < 16; i++) { const a = A.a + (Math.random() - 0.5) * Math.PI, d = 2 + Math.random() * (AR - 3); dust(FX, C.x + Math.cos(a) * d, C.y + Math.sin(a) * d, 0.8, 1); }
    FX.H.shake(echo ? 8 : 11, 0.35); if (FX.H.sfx.crash) FX.H.sfx.crash(); FX.H.flash(0.06, echo ? PAL.MINT : PAL.CORAL_HI); M.stat.stamps++; M.wave = { n: A.n, t: 0, echo };
    if (!me.dead && inHalf(C, A.n, me.x, me.y, me.r * 0.3)) { if (echo) M.stat.in2++; else M.stat.in1++; if (FX.hurt(m.dmg * (echo ? DMG.stamp2 : DMG.stamp))) { if (echo) M.stat.stampHit2++; else M.stat.stampHit++; FX.H.text(me.x, me.y - 1.6, echo ? 'The second footfall!' : 'Stamped!', PAL.CORAL_HI, 15); } } else if (!echo) M.stat.stampDodge++; }

  /* ---- 3. Ring the Inner Bell: the beam, the pedestals, the plate ---- */
  const bellTargets = (m, M) => { const P = pose(m, M), p = plateAt(P, M.plateSide), o = P.dirW(0, M.plateSide, 0), l = Math.hypot(o[0], o[1]) || 1; return [{ key: 'plate', x: p[0], y: p[1], r: 1.0, n: [o[0] / l, o[1] / l] }, { key: 'shell', x: P.B.x, y: P.B.y, r: 1.8 }]; };   // (the plate takes a beam only from the side it faces; the shell stops any other)
  function startBell(FX, m, M) { const P = M.P, C = FX.C, F = FX.S.fast, first = !M.seen.bell;
    // the plate must face the gate the beam can be sent out of: north or south, and never the way the links already stand
    let want = Math.random() < 0.7 ? 'S' : 'N', entry = Math.random() < 0.5 ? 'E' : 'W'; if (first) { want = 'S'; entry = P.partner('E') === 'S' ? 'W' : 'E'; } if (P.partner(entry) === want) entry = entry === 'E' ? 'W' : 'E';
    const hd = entry === 'E' ? 0 : Math.PI, side = (entry === 'E') === (want === 'S') ? 1 : -1;
    M.A = { k: 'bell', t: 0, step: 0, W: ((FX.S.lv >= 3 ? 6.6 : 7.6) + (first ? 1.6 : 0)) / F, entry, want, hd, q: 0, spot: { x: C.x - GEO.PLATE.x * Math.cos(hd), y: C.y } }; M.plateSide = side; m.act = 'bell'; m.actT = 0; P.locked = true; P.armed = false; M.stat.bells++; }
  function bellStep(FX, m, M, dt) { const A = M.A, P = M.P; A.t += dt;
    if (A.step === 0) { const d = walk(FX, m, M, A.spot.x, A.spot.y, 6.2, dt, A.hd); if ((d < 0.4 && Math.abs(angTo(M.hd, A.hd)) < 0.12) || A.t > 4) { A.step = 1; A.t = 0; m.x = lerp(m.x, A.spot.x, 1); m.y = lerp(m.y, A.spot.y, 1); M.hdTo = A.hd; P.locked = false; P.armed = true; if (FX.H.sfx.hum) FX.H.sfx.hum();
        P.show('bell', { kind: 'beam', src: () => { const c = chestAt(pose(m, M), M); return { x: c[0], y: c[1] }; }, entry: A.entry, targets: () => bellTargets(m, M), want: 'plate', k: 0, w: 2.4 });
        say(FX, 'bell', 'RING THE INNER BELL', 'Its beam enters the gold gate and leaves by the partner. Stand at a PEDESTAL to turn the links until the exit meets the cracked gold plate', PAL.MINT, 4.2); } }
    else if (A.step === 1) { const c = chestAt(pose(m, M), M), rt = P.route({ x: c[0], y: c[1] }, A.entry, bellTargets(m, M), { want: 'plate' }), busy = P.busy(), lockAt = 1 - 0.5 / A.W;
      // (set true and let go: the bell rings sooner; a channel in progress is never cut short)
      const rate = rt.hit && !busy && A.q > 2.0 / A.W ? 3.2 : busy && A.q > lockAt - 0.02 ? 0 : 1; A.q = Math.min(1, A.q + dt / A.W * rate); A.ok = rt.hit; M.hdTo = A.hd; M.bellK = A.q; M.jawTo = 0.5 + 0.5 * A.q; if (P.pv.bell) P.pv.bell.k = A.q;
      if (A.q >= lockAt && !P.locked) { P.locked = true; P.armed = false; }
      if (A.q >= 1) { A.step = 2; A.t = 0; const h = chestAt(pose(m, M), M)[2]; M.rung = 1; if (FX.H.sfx.note) FX.H.sfx.note(196, 0.9, 'sine', 0.5, 98); FX.H.shake(4, 0.2);
        P.hide('bell'); A.rt = rt; if (!rt.hit) M.miss = { lane: { x: rt.outSeg[0], y: rt.outSeg[1], a: rt.a, len: rt.len, w: 2.4 }, t: 0, at: 0.55 };
        P.fire(rt, { dur: 0.55, h, h2: rt.hit ? GEO.PLATE.z : 0.3, col: PAL.GOLD_HI, col2: rt.hit ? PAL.MINT : PAL.CORAL_HI, w: 0.55, onImpact: r => bellLands(FX, m, M, r) }); } }
    else { M.bellK = decay(M.bellK, dt, 1.5); M.jawTo = 0; if (A.t >= 1.5) { P.locked = false; toProwl(FX, m, M, 0.2); } } }
  function bellLands(FX, m, M, rt) { const me = FX.me; if (!m || m.dead || M.end) return;
    if (rt.hit) { M.stat.bellHit++; M.plateHit = 1; M.vuln = 12; M.vulnMax = 12; M.A = null; M.P.locked = false; M.P.armed = false; m.act = 'prowl'; m.actT = 0; m.stunT = Math.max(m.stunT || 0, 12); M.stunKind = 'bell'; M.recoil = 1;
      FX.H.shake(12, 0.5); FX.H.flash(0.3, PAL.MINT); if (FX.H.sfx.crash) FX.H.sfx.crash(); FX.H.ring(rt.impact.x, rt.impact.y, 0.5, 6, 0.6, PAL.MINT, 0.35);
      const first = !M.seen.stag; M.seen.stag = true; FX.H.banner('THE BELL RETURNS', first ? 'Its own beam breaks through the cracked plate: Irix is STAGGERED and takes more damage. Strike it!' : 'Staggered: strike it!', PAL.MINT, first ? 2.8 : 1.2, true); }
    else { M.stat.bellMiss++; const L = M.miss && M.miss.lane; FX.H.shake(6, 0.25); if (L) for (let d = 1; d < L.len; d += 3) M.falls.push({ x: L.x + Math.cos(L.a) * d, y: L.y + Math.sin(L.a) * d, t: 0, life: 0.8, r: 1.3, seed: d });
      if (L && !me.dead && inLane(L, me.x, me.y, me.r * 0.4) && FX.hurt(m.dmg * DMG.miss)) FX.H.text(me.x, me.y - 1.6, 'The bell\'s beam!', PAL.CORAL_HI, 15);
      const first = !M.seen.miss; M.seen.miss = true; FX.H.banner('THE BEAM GOES WIDE', first ? 'The exit did not meet the cracked plate. Next time turn a pedestal until the mint mark sits on the plate' : 'Turn a pedestal next time', PAL.CORAL_HI, first ? 2.8 : 1.2, true); M.miss = null; } }

  /* ---- (v486 ZI) ITS DIRECT ATTACKS: the gaps between the signature acts filled with the body itself, at the pet ----
     Each has a wind-up pose and a glow on the body (the raised foot, the opening mouth, the lifting roof), a glow on the floor where it
     will strike (a closing ring on a spot, a lane), then the strike; each is avoided by stepping out of its mark. None starts while a
     pedestal is being turned or the bell is up (they run only from its prowl, never inside an act), and tiles already in the air land
     only on the spots shown for them.
     TALON STOMP: it turns and steps so a front foot hangs over the pet's spot, raises it high, and drives it down (past half health,
     a second stomp follows at the pet's new spot with the other foot). THE NAVE BITES: it coils low, its pillared mouth opening wide
     and lit, aims a lane at the pet (it tracks, then sets) and lunges down it, the gable snapping shut. THE ROOF SHRUGS: its three
     plates heave and fling ivory roof tiles in arcs onto the pet's spot and round it (three; five past half health). */
  const STOMP_U = 4.25, STOMP_V = 2.5, STOMP_R = 2.2, TILE_R = 1.45, BITE_W = 3.6;
  function startDirect(FX, m, M, k) { const me = FX.me, P2 = FX.S.lv >= 3, d = Math.hypot(me.x - m.x, me.y - m.y);
    if (!k) { let o = d < 9.5 ? ['stomp', 'bite'] : d < 14 ? ['bite', 'tiles'] : ['tiles']; if (P2 && d < 9.5) o.push('tiles'); if (o.length > 1) o = o.filter(q => q !== M.lastD); k = o[Math.min(o.length - 1, Math.floor(Math.random() * o.length))]; }
    M.lastD = k; if (k === 'stomp') startStomp(FX, m, M); else if (k === 'bite') startBite(FX, m, M); else startTiles(FX, m, M); }
  // where the pet will be a moment from now (it is aimed at, not ahead of it), kept on the court
  const aimAt = (FX, lead, pad) => { const me = FX.me; return FX.clampArena({ x: me.x + (me.vx || 0) * lead, y: me.y + (me.vy || 0) * lead }, pad); };
  function startStomp(FX, m, M) { const P2 = FX.S.lv >= 3, first = !M.seen.stomp; M.A = { k: 'stomp', dir: 1, t: 0, step: 0, n: P2 ? 2 : 1, i: 0 }; m.act = 'stomp'; m.actT = 0; M.stat.stomps++;
    aimStomp(FX, m, M, first ? 1.5 : 1.15); if (first) say(FX, 'stomp', 'TALON STOMP', 'A front foot rises over you and comes down where the ring closes: step out of it', PAL.CORAL_HI, 2.4); }
  function aimStomp(FX, m, M, W) { const A = M.A, T = aimAt(FX, 0.15, 1.6), dx = T.x - m.x, dy = T.y - m.y, sd = Math.cos(M.hd) * dy - Math.sin(M.hd) * dx >= 0 ? 1 : -1;
    Object.assign(A, { T, sd, li: sd > 0 ? 0 : 3, W: Math.max(0.85, W / FX.S.fast), t: 0, step: 0 }); A.spot = { x: T.x, y: T.y, r: STOMP_R, t: 0, T: A.W, hitT: null }; M.spots.push(A.spot);
    M.reach = { i: A.li, x: T.x, y: T.y, up: 0, slam: 0 }; if (FX.H.sfx.hum) FX.H.sfx.hum(); }
  function stompStep(FX, m, M, dt) { const A = M.A, R = M.reach; A.t += dt; if (!R && A.step < 2) { toProwl(FX, m, M, 0.3); return; }
    if (A.step === 0) { const k = cl(A.t / A.W), v0 = A.sd * STOMP_V, hdW = Math.atan2(A.T.y - m.y, A.T.x - m.x) - Math.atan2(v0, STOMP_U);
      // (to its stance: the body set so the striking foot hangs over the spot; it stops shifting before the foot comes down)
      if (k < 0.7) { const c = Math.cos(M.hd), s = Math.sin(M.hd), B = FX.clampArena({ x: A.T.x - (c * STOMP_U - s * v0), y: A.T.y - (s * STOMP_U + c * v0) }, 5.5); walk(FX, m, M, B.x, B.y, 7.5, dt, hdW); }
      M.hdTo = hdW; R.up = sm((A.t - 0.08) / (A.W * 0.72)); M.rearTo = 0.3 * R.up; M.jawTo = 0.3; M.tellTo = k;
      if (A.t >= A.W) { A.step = 1; A.t = 0; } }
    else if (A.step === 1) { R.slam = sm(A.t / 0.09); if (A.t >= 0.09) { stompLands(FX, m, M, A); A.step = 2; A.t = 0; } }
    else { M.rearTo = 0; M.tellTo = 0; if (A.t >= (A.i + 1 < A.n ? 0.28 : 0.55)) { A.i++; if (A.i < A.n) aimStomp(FX, m, M, 0.95); else toProwl(FX, m, M, 0.35); } } }
  function stompLands(FX, m, M, A) { const me = FX.me, T = A.T, Lg = M.legs && M.legs[A.li]; if (Lg) Object.assign(Lg, { x: T.x, y: T.y, z: 0, sw: null, down: 1 }); M.reach = null; M.slam = 1; A.spot.hitT = 0;
    M.falls.push({ x: T.x, y: T.y, t: 0, life: 1.0, r: STOMP_R, seed: Math.random() * 40, big: 1 }); dust(FX, T.x, T.y, 1.4, 6); FX.H.shake(9, 0.28); if (FX.H.sfx.crash) FX.H.sfx.crash(); FX.H.flash(0.05, PAL.CORAL_HI); M.stat.stompN++;
    if (!me.dead && Math.hypot(me.x - T.x, me.y - T.y) < STOMP_R + me.r * 0.3) { M.stat.stompIn++; if (FX.hurt(m.dmg * DMG.stomp)) { M.stat.stompHit++; const a = Math.atan2(me.y - T.y, me.x - T.x); me.push = { vx: Math.cos(a) * 9, vy: Math.sin(a) * 9, t: 0.2 }; FX.H.text(me.x, me.y - 1.6, 'Crushed!', PAL.CORAL_HI, 15); } } }
  function startBite(FX, m, M) { const P2 = FX.S.lv >= 3, first = !M.seen.bite, W = Math.max(0.9, ((first ? 1.5 : P2 ? 1.0 : 1.15)) / FX.S.fast);
    M.A = { k: 'bite', dir: 1, t: 0, step: 0, W, a: FX.angPet(m.x, m.y), D: 4, lock: 0.45 }; m.act = 'bite'; m.actT = 0; M.stat.bites++; M.blane = { lane: biteLane(FX, m, M, M.A), t: 0, T: W, hitT: null };
    if (FX.H.sfx.hum) FX.H.sfx.hum(); if (first) say(FX, 'bite', 'THE NAVE BITES', 'Its pillared mouth opens and it lunges down the glowing lane: step to the side', PAL.CORAL_HI, 2.4); }
  // the lane its mouth will run: from its front feet to just past the pet, the body kept on the court
  function biteLane(FX, m, M, A) { const me = FX.me, ca = Math.cos(A.a), sa = Math.sin(A.a), dp = Math.max(0, (me.x - m.x) * ca + (me.y - m.y) * sa); let D = cl(dp - GEO.MOUTH.x + 1.4, 2.5, 7.5);
    while (D > 2.5 && Math.hypot(m.x + ca * D - FX.C.x, m.y + sa * D - FX.C.y) > AR - 5.5) D -= 0.25; A.D = D; return { x: m.x + ca * 3.0, y: m.y + sa * 3.0, a: A.a, len: D + 2.2, w: BITE_W }; }
  function biteStep(FX, m, M, dt) { const A = M.A, me = FX.me; A.t += dt;
    if (A.step === 0) { const k = cl(A.t / A.W); if (k < A.lock) { M.hdTo = FX.angPet(m.x, m.y); A.a = M.hd; M.blane.lane = biteLane(FX, m, M, A); } else M.hdTo = A.a;   // (it tracks the pet, then its aim is set)
      M.crouchTo = 0.6 * sm(k * 1.4); M.rearTo = 0.35 * k; M.jawTo = 1.5 * sm(k * 1.3); M.tellTo = k;
      if (A.t >= A.W) { A.step = 1; A.t = 0; A.x0 = m.x; A.y0 = m.y; M.legFree = 1; M.rearTo = 0; M.crouchTo = 0.25; if (FX.H.sfx.whoosh) FX.H.sfx.whoosh(); } }
    else if (A.step === 1) { const dur = 0.3, u = cl(A.t / dur), e = 1 - (1 - u) * (1 - u), ca = Math.cos(A.a), sa = Math.sin(A.a); m.x = A.x0 + ca * A.D * e; m.y = A.y0 + sa * A.D * e; M.hd = M.hdTo = A.a;
      if (u > 0.7) { M.jawTo = 0; M.jaw = Math.max(0, (M.jaw || 0) - dt * 14); }
      if (Math.random() < dt * 30) dust(FX, m.x + FX.rnd(-2, 2), m.y + FX.rnd(-1, 1), 0.8, 1);
      if (!A.hitDone && !me.dead) { const L = M.blane.lane, rx = me.x - L.x, ry = me.y - L.y, al = rx * ca + ry * sa, of = Math.abs(-rx * sa + ry * ca), front = 2.2 + A.D * e;
        if (of < L.w / 2 + me.r * 0.4 && al > -0.6 && al < front) { A.hitDone = true; M.stat.biteIn++; if (FX.hurt(m.dmg * DMG.bite)) { M.stat.biteHit++; const s = (-rx * sa + ry * ca) >= 0 ? 1 : -1; me.push = { vx: (ca * 0.6 - sa * s) * 10, vy: (sa * 0.6 + ca * s) * 10, t: 0.22 }; FX.H.text(me.x, me.y - 1.6, 'Bitten!', PAL.CORAL_HI, 15); } } }
      if (u >= 1) { A.step = 2; A.t = 0; M.slam = 1; M.blane.hitT = 0; const p = mouthAt(pose(m, M)); dust(FX, p[0], p[1], 1.2, 4); M.falls.push({ x: p[0], y: p[1], t: 0, life: 0.8, r: 1.6, seed: Math.random() * 40, big: 1 }); FX.H.shake(7, 0.25); if (FX.H.sfx.crash) FX.H.sfx.crash(); } }
    else { M.legFree = 0; M.crouchTo = 0; M.jawTo = 0; M.tellTo = 0; if (A.t >= 0.6) toProwl(FX, m, M, 0.3); } }
  function startTiles(FX, m, M) { const P2 = FX.S.lv >= 3, first = !M.seen.tiles, W = Math.max(0.7, (first ? 1.25 : 0.8) / FX.S.fast), n = P2 ? 5 : 3, a = FX.angPet(m.x, m.y), aim = aimAt(FX, 0.35, 1.4), px = -Math.sin(a), py = Math.cos(a);
    const OFF = [[0, 0], [3.3, 0], [-3.3, 0], [0, 3.3], [0, -3.3]], A = { k: 'tiles', dir: 1, t: 0, step: 0, W, vol: { hit: false }, list: [] }; M.A = A; m.act = 'tiles'; m.actT = 0; M.stat.volleys++;
    for (let i = 0; i < n; i++) { const o = OFF[i], s = FX.clampArena({ x: aim.x + px * o[0] + Math.cos(a) * o[1], y: aim.y + py * o[0] + Math.sin(a) * o[1] }, 1.2), delay = i * 0.1, dur = 0.85 + (i % 2) * 0.08, sp = { x: s.x, y: s.y, r: TILE_R, t: 0, T: W + delay + dur, hitT: null, tile: true }; M.spots.push(sp); A.list.push({ s: sp, delay, dur }); }
    if (FX.H.sfx.hum) FX.H.sfx.hum(); if (first) say(FX, 'tiles', 'THE ROOF SHRUGS', 'Its roof plates heave and fling tiles onto the glowing rings: keep out of them until they land', PAL.CORAL_HI, 2.4); }
  function tilesStep(FX, m, M, dt) { const A = M.A; A.t += dt;
    if (A.step === 0) { const k = cl(A.t / A.W); M.hdTo = FX.angPet(m.x, m.y); M.shrugTo = sm(k * 1.25); M.crouchTo = 0.35 * k; M.tellTo = k;
      if (A.t >= A.W) { A.step = 1; A.t = 0; M.shrugTo = 0; M.shrug = 1.25; const P = pose(m, M), RX = [2.6, 0.2, -2.4, 1.4, -1.2];
        A.list.forEach((q, i) => { const sd = i % 2 ? -1 : 1, src = P.W0(RX[i], sd * 1.1, 7.3 + (M.lift || 0) * 0.9), d = Math.hypot(q.s.x - src[0], q.s.y - src[1]), ax = Math.random() * TAU;
          M.tiles.push({ x0: src[0], y0: src[1], z0: src[2], x1: q.s.x, y1: q.s.y, t: -q.delay, dur: q.dur, h: 2.6 + d * 0.16, ax, spin: (6 + Math.random() * 5) * (Math.random() < 0.5 ? -1 : 1), s: q.s, vol: A.vol, done: false }); });
        if (FX.H.sfx.whoosh) FX.H.sfx.whoosh(); FX.H.shake(3, 0.15); M.stat.tiles += A.list.length; } }
    else { M.crouchTo = 0; M.tellTo = 0; if (A.t > 0.3 && !M.tiles.some(q => q.vol === A.vol)) toProwl(FX, m, M, 0.3); } }
  // a flung tile in the air: u 0..1 along its arc (world x, y, height)
  const tilePos = q => { const u = cl(q.t / q.dur); return { x: lerp(q.x0, q.x1, u), y: lerp(q.y0, q.y1, u), z: lerp(q.z0, 0.15, u) + 4 * q.h * u * (1 - u), u }; };
  function tileLands(FX, m, M, q) { const me = FX.me, s = q.s; s.hitT = 0; M.falls.push({ x: s.x, y: s.y, t: 0, life: 0.8, r: TILE_R, seed: Math.random() * 40, big: 1 }); dust(FX, s.x, s.y, 0.9, 3);
    for (let i = 0; i < 5; i++) { const a = Math.random() * TAU, v = 2 + Math.random() * 3; FX.H.part({ kind: 'spark', x: s.x, y: s.y - 0.3, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6 - 1.5, drag: 1.4, life: 0.5, max: 0.5, size: 3, color: i % 2 ? PAL.IVORY : PAL.GOLD_HI }); }
    FX.H.shake(3, 0.12); if (FX.H.sfx.thud && Math.random() < 0.6) FX.H.sfx.thud();
    if (!me.dead && !q.vol.hit && Math.hypot(me.x - s.x, me.y - s.y) < TILE_R + me.r * 0.3) { M.stat.tileIn++; if (FX.hurt(m.dmg * DMG.tile)) { q.vol.hit = true; M.stat.tileHit++; FX.H.text(me.x, me.y - 1.6, 'Struck by a tile!', PAL.CORAL_HI, 14); } } }
  // (every frame, whatever the act: the tiles fly and land, the marks age)
  function directUpdate(FX, m, M, dt) { for (const q of M.tiles) { q.t += dt; if (!q.done && q.t >= q.dur) { q.done = true; if (!M.end) tileLands(FX, m, M, q); } } if (M.tiles.length) M.tiles = M.tiles.filter(q => !q.done);
    for (const s of M.spots) { s.t += dt; if (s.hitT != null) s.hitT += dt; } if (M.spots.length) M.spots = M.spots.filter(s => s.hitT == null || s.hitT < 0.45);
    if (M.blane) { M.blane.t += dt; if (M.blane.hitT != null) { M.blane.hitT += dt; if (M.blane.hitT > 0.45) M.blane = null; } }
    M.shrug = toward(M.shrug, M.shrugTo || 0, dt, (M.shrugTo || 0) > (M.shrug || 0) ? 3.2 : 9); M.tell = toward(M.tell, M.tellTo || 0, dt, 7); }
  // the danger marks as shapes (the bench's practised player reads them; nothing in the game needs this)
  function dangers(M) { const out = []; for (const s of M.spots || []) if (s.hitT == null) out.push({ shape: 'circle', x: s.x, y: s.y, r: s.r, t: s.t, T: s.T }); if (M.blane && M.blane.hitT == null) out.push(Object.assign({ shape: 'line', t: M.blane.t, T: M.blane.T }, M.blane.lane)); return out; }

  /* ---- its death: it folds its legs and settles; its mouth is the way on ---- */
  function fall(FX, m, M) { if (M.end) return; clearActs(FX, m, M); M.tiles = []; M.spots = []; M.shrug = 0; /* (v486 ZI: nothing of its attacks outlives it) */ const C = FX.C; M.end = { t: 0, x0: m.x, y0: m.y, hd0: M.hd, x1: C.x, y1: C.y - 8.2, open: false }; M.vuln = 0; M.miss = null; M.wave = null; m.stunT = 0; M.quiet = false; FX.noParts(); if (FX.H.sfx.hum) FX.H.sfx.hum();
    M.corpse = { kind: 'corpse', x: m.x, y: m.y + 0.3, s: 1 }; FX.S.props.push(M.corpse); }   // (fallen, it stands among the props: the pet walks in front of it, and into its mouth)
  function endStep(FX, m, M, dt) { const E = M.end; E.t += dt; const u = sm(E.t / 1.9); m.x = lerp(E.x0, E.x1, u); m.y = lerp(E.y0, E.y1, u); if (M.corpse) { M.corpse.x = m.x; M.corpse.y = m.y + 0.3; } M.hd = M.hdTo = E.hd0 + angTo(E.hd0, Math.PI / 2) * sm(E.t / 1.7);
    M.stagTo = E.t < 1.9 ? 0.6 : 0; M.fold = sm((E.t - 1.9) / 1.7); M.jawTo = sm((E.t - 2.4) / 1.2); M.dim = sm((E.t - 2.6) / 2.2); M.still = sm((E.t - 3.0) / 1.5); M.liftTo = 0; M.quiet = E.t > 2.2;
    if (E.t > 1.9 && E.t < 3.7 && Math.random() < dt * 16) dust(FX, m.x + FX.rnd(-3, 3), m.y + FX.rnd(-1.5, 3.5), 1, 1);
    if (!E.thud && E.t > 3.5) { E.thud = true; FX.H.shake(9, 0.4); if (FX.H.sfx.thud) FX.H.sfx.thud(); for (let i = 0; i < 10; i++) dust(FX, m.x + FX.rnd(-3.5, 3.5), m.y + FX.rnd(-1, 4.5), 1.3, 2); }
    if (!E.open && E.t > 4.1) { E.open = true; const p = mouthAt(pose(m, M)); E.door = { x: p[0], y: p[1] + 0.3, r: 1.5, label: 'Into the Orrery', h: 3.6 }; } }

  /* ---------- the plain drawing (no WebGL): the same skeleton, flat ---------- */
  function draw2D(c, FX, m, X, Y, T, t, ghost) { const M = FX.mem || {}, P = pose(m, M), pr = w => [X + (w[0] - m.x) * T, Y + (w[1] - m.y - w[2]) * T], G = GEO, lw = Math.max(1.4, T * 0.07), dim = M.dim || 0, al = ghost ? ghost : 1 - (M.hidden || 0); if (al < 0.02) return;
    const INK = '#120D1B', IV = ghost ? PAL.MINT : dim > 0.5 ? '#A8A294' : PAL.IVORY, IVD = ghost ? PAL.MINT : dim > 0.5 ? '#77705F' : '#B9B09A', GD = ghost ? PAL.MINT : PAL.GOLD, BK = ghost ? PAL.MINT : '#241C33';
    c.save(); c.globalAlpha *= al * (ghost ? 0.55 : 1); c.lineJoin = 'round'; c.lineCap = 'round';
    const poly = (pts, fill, stroke) => { c.beginPath(); pts.forEach((p, i) => { const q = pr(p); i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); }); c.closePath(); if (fill && !ghost) { c.fillStyle = fill; c.fill(); } if (ghost) { c.fillStyle = PK.rgba(PAL.MINT, 0.16); c.fill(); } c.strokeStyle = ghost ? PAL.MINT : stroke || INK; c.lineWidth = lw; c.stroke(); };
    if (!ghost) { const g0 = pr([P.B.x, P.B.y + 0.4, 0]); c.fillStyle = 'rgba(8,5,14,.45)'; c.beginPath(); c.ellipse(g0[0], g0[1], T * 5.6 * P.sc, T * 3.3 * P.sc, 0, 0, TAU); c.fill(); }
    const legs = []; for (let i = 0; i < 6; i++) legs.push(legPose(P, M, i)); const far = legs.filter(L => L.foot[1] < P.B.y), near = legs.filter(L => L.foot[1] >= P.B.y);
    const leg = L => { const a = pr(L.hip), b = pr(L.knee), d = pr(L.ank), f = pr(L.foot); c.strokeStyle = INK; c.lineWidth = T * 0.62 * P.sc; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(d[0], d[1]); c.stroke(); c.strokeStyle = BK; c.lineWidth = T * 0.46 * P.sc; c.stroke();
      c.fillStyle = GD; for (const q of [b, d]) { c.beginPath(); c.arc(q[0], q[1], T * 0.3 * P.sc, 0, TAU); c.fill(); c.strokeStyle = INK; c.lineWidth = lw; c.stroke(); }
      c.beginPath(); c.ellipse(f[0], f[1] - T * 0.2 * P.sc, T * G.FOOTR * P.sc, T * 0.5 * P.sc, 0, 0, TAU); c.fillStyle = BK; c.fill(); c.strokeStyle = GD; c.lineWidth = lw * 1.6; c.stroke(); };
    far.forEach(leg);
    // the nave: its near wall, its three roof plates (front to back), the mouth, the spire
    const W = P.W0, hw = G.HW, wall = sd => poly([W(G.X0, sd * hw, G.Z0), W(G.X1, sd * hw, G.Z0), W(G.X1, sd * hw, G.Z1), W(G.X0, sd * hw, G.Z1)], IVD), sideNear = Math.cos(P.hd) >= 0 ? 1 : -1, lift = (M.lift || 0) * 0.9;
    wall(-sideNear); poly([W(G.X0, -hw, G.Z0), W(G.X0, hw, G.Z0), W(G.X0, hw, G.Z1), W(G.X0, 0, G.Z1 + 2.2), W(G.X0, -hw, G.Z1)], IVD);
    { const s = G.SPIRE.x, zs = G.ROOF[2].zr - 0.5 + lift; poly([W(s - 0.6, 0, zs), W(s + 0.6, 0, zs), W(s - 0.5, 0, zs + 3.4), W(s - 1.1, 0, zs + 2.6)], IV); }
    wall(sideNear);
    if (!ghost) for (const sd of [1, -1]) G.WIN.forEach((wx, j) => { const blink = dim > 0.6 ? 0 : 0.55 + 0.45 * Math.sin((M.bt || 0) * 1.3 + j * 1.9 + sd); poly([W(wx - 0.42, sd * (hw + 0.02), G.WINZ[0]), W(wx + 0.42, sd * (hw + 0.02), G.WINZ[0]), W(wx + 0.42, sd * (hw + 0.02), G.WINZ[1]), W(wx, sd * (hw + 0.02), G.WINZ[2]), W(wx - 0.42, sd * (hw + 0.02), G.WINZ[1])], PK.rgba(PAL.MINT, 0.25 + 0.7 * blink), GD); });
    if (!ghost && M.plateSide) { const p = pr(plateAt(P, M.plateSide)); c.beginPath(); c.arc(p[0], p[1], T * 0.8, 0, TAU); c.fillStyle = (M.bellK || 0) > 0.02 ? PAL.GOLD_HI : PAL.GOLD; c.fill(); c.strokeStyle = INK; c.lineWidth = lw; c.stroke(); c.beginPath(); c.moveTo(p[0] - T * 0.5, p[1] - T * 0.3); c.lineTo(p[0], p[1] + T * 0.1); c.lineTo(p[0] - T * 0.1, p[1] + T * 0.5); c.moveTo(p[0], p[1] + T * 0.1); c.lineTo(p[0] + T * 0.5, p[1] - T * 0.1); c.stroke(); }
    for (let k = 2; k >= 0; k--) { const R = G.ROOF[k], z = lift * (1 + (2 - k) * 0.25) + shrugZ(M, k); for (const sd of [-sideNear, sideNear]) poly([W(R.x0, 0, R.zr + z), W(R.x1, 0, R.zr + z + (k === 0 ? 0.15 : 0)), W(R.x1, sd * R.ye, R.ze + z), W(R.x0, sd * R.ye, R.ze + z)], sd === sideNear ? IV : IVD, GD); }
    // the front: the two halves of the gable, the lit corridor between them, the pendulum
    { const Mo = G.MOUTH, j = (M.jaw || 0) * 0.45, x = Mo.x; poly([W(x, -hw, G.Z0), W(x, hw, G.Z0), W(x, hw, G.Z1), W(x, 0, G.ROOF[0].zr - 0.3), W(x, -hw, G.Z1)], IV);
      if (!ghost) { const a = pr(W(x + 0.02, 0, Mo.z1)), b = pr(W(x + 0.02, 0, Mo.z0)), gr = c.createLinearGradient(a[0], a[1], b[0], b[1]); gr.addColorStop(0, dim > 0.5 ? '#FFE9B8' : '#FFF6DC'); gr.addColorStop(1, '#E7A64E'); poly([W(x + 0.02, -(Mo.hw + j), Mo.z0), W(x + 0.02, Mo.hw + j, Mo.z0), W(x + 0.02, Mo.hw + j, Mo.zs), W(x + 0.02, j * 0.5, Mo.z1), W(x + 0.02, -j * 0.5, Mo.z1), W(x + 0.02, -(Mo.hw + j), Mo.zs)], gr, GD); }
      const pp = pendPose(P, M), a = pr(pp.top), b = pr(pp.bob); c.strokeStyle = GD; c.lineWidth = lw * 1.4; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); c.beginPath(); c.ellipse(b[0], b[1], T * 0.62 * P.sc, T * 0.34 * P.sc, 0, 0, TAU); c.fillStyle = ghost ? PK.rgba(PAL.MINT, 0.3) : (M.bellK || 0) > 0.05 ? PAL.HOT : PAL.GOLD_HI; c.fill(); c.strokeStyle = ghost ? PAL.MINT : INK; c.lineWidth = lw; c.stroke(); if (!ghost) { c.fillStyle = INK; c.beginPath(); c.arc(b[0], b[1], T * 0.14 * P.sc, 0, TAU); c.fill(); } }
    near.forEach(leg); c.restore();
    if (!ghost && M.tiles) for (const q of M.tiles) if (q.t >= 0 && !q.done) tile2D(c, q, pr, T); }   // (v486 ZI: the flung roof tiles)
  // (v486 ZI) the roof plates heaving (the shrug before the tiles fly): each plate up a little more toward the front, a shiver in it
  const shrugZ = (M, k) => { const s = M.shrug || 0; return s > 0.001 ? s * (0.85 - k * 0.12) + (PK.calm() ? 0 : s * 0.08 * Math.sin((M.bt || 0) * 31 + k * 2.1)) : 0; };
  function tile2D(c, q, pr, T) { const w = tilePos(q), p = pr([w.x, w.y, w.z]), a = q.t * q.spin + q.ax, s = T * 0.62, fl = 0.35 + 0.65 * Math.abs(Math.cos(q.t * q.spin * 0.7 + q.ax));
    c.save(); c.translate(p[0], p[1]); c.rotate(a); c.scale(1, fl); c.beginPath(); c.moveTo(-s, -s * 0.42); c.lineTo(s * 0.9, -s * 0.5); c.lineTo(s, s * 0.42); c.lineTo(-s * 0.9, s * 0.5); c.closePath();
    c.fillStyle = PAL.IVORY; c.fill(); c.lineWidth = Math.max(1.2, T * 0.05); c.strokeStyle = '#120D1B'; c.stroke(); c.beginPath(); c.moveTo(-s * 0.9, s * 0.5); c.lineTo(s, s * 0.42); c.strokeStyle = PAL.GOLD; c.lineWidth = Math.max(1.5, T * 0.08); c.stroke(); c.restore(); }
  /* its marks on the floor and its light in the air as plain strokes (the painter's twins are in drawFloor / drawAir below) */
  function floorMarks(FX, M, m, V, Q, c) { const P = M.P, T = V.T, C = FX.C; let n = 0;
    if (M.half) { const H = M.half, a = H.a, u1 = H.s === 1 ? cl(H.t / H.W) * 0.999 : 1 + cl((H.t - H.W) / 0.6), u2 = H.s === 1 ? 0.25 * cl(H.t / H.W) : H.s === 2 ? 0.25 + 0.749 * cl((H.t - H.W) / H.gap) : 1 + cl((H.t - H.W - H.gap) / 0.6);
      if (Q) { if (H.s <= 2) n += P.sectorQ(Q, V, C.x, C.y, AR, a, Math.PI / 2, PAL.CORAL, H.s === 1 ? 1 : 0.9, u1, 0); n += P.sectorQ(Q, V, C.x, C.y, AR, a, Math.PI / 2, H.s === 1 ? PAL.CORAL : PAL.CORAL_HI, H.s === 1 ? 0.55 : 1, u2, 1); }
      else { if (H.s === 1) P.sector2D(c, V, C.x, C.y, AR, a, Math.PI / 2, PAL.CORAL, u1); if (H.s <= 2) P.sector2D(c, V, C.x, C.y, AR - 0.5, a, Math.PI / 2, PAL.CORAL_HI, H.s === 1 ? 0.2 : u2, true); } }
    if (M.echo && !M.echo.done) { const E = M.echo, u = cl(E.t / E.at) * 0.999; if (Q) n += P.laneQ(Q, V, E.lane, PAL.CORAL_HI, 1, u, 1); else P.lane2D(c, V, E.lane, PAL.CORAL_HI, u, true); }
    if (M.miss) { const u = cl(M.miss.t / M.miss.at) * 0.3 + 0.699; if (Q) n += P.laneQ(Q, V, M.miss.lane, PAL.CORAL, 1, u, 0); else P.lane2D(c, V, M.miss.lane, PAL.CORAL, 1); }
    // (v486 ZI) the direct attacks' marks: a ring closing on each spot a foot or a tile will strike, the lane its bite will run
    if (M.spots) for (const s of M.spots) { const u = s.hitT == null ? cl(s.t / s.T) * 0.999 : 1 + cl(s.hitT / 0.45); if (Q) n += P.sectorQ(Q, V, s.x, s.y, s.r, 0, Math.PI + 0.6, PAL.CORAL_HI, 0.95, u, 0); else if (u < 1) disc2D(c, V, s.x, s.y, s.r, u); }   // (a spread past a half turn: a whole disc with no seam)
    if (M.blane) { const B = M.blane, u = B.hitT == null ? cl(B.t / B.T) * 0.999 : 1 + cl(B.hitT / 0.45); if (Q) n += P.laneQ(Q, V, B.lane, PAL.CORAL_HI, 0.95, u, 0); else if (u < 1) P.lane2D(c, V, B.lane, PAL.CORAL_HI, u); }
    if (!Q && M.tiles) for (const q of M.tiles) if (q.t >= 0 && !q.done) { const w = tilePos(q), k = cl(1 - w.z / 12); c.save(); c.fillStyle = `rgba(8,5,14,${(0.25 + 0.3 * k).toFixed(3)})`; c.beginPath(); c.ellipse(V.sx(w.x), V.sy(w.y), T * 0.8 * k, T * 0.5 * k, 0, 0, TAU); c.fill(); c.restore(); }
    for (const f of M.falls) { const u = cl(f.t / f.life); if (Q) n += P.stampQ(Q, V, f.x, f.y, f.r, f.echo ? PAL.MINT : f.big ? PAL.CORAL_HI : PAL.GOLD, f.big ? 1 : 0.55, u, f.seed); else { c.save(); c.strokeStyle = PK.rgba(f.echo ? PAL.MINT : PAL.GOLD_HI, (1 - u) * 0.7); c.lineWidth = Math.max(1.5, T * 0.07); c.beginPath(); c.ellipse(V.sx(f.x), V.sy(f.y), T * f.r * (0.4 + u * 0.7), T * f.r * (0.4 + u * 0.7) * 0.8, 0, 0, TAU); c.stroke(); c.restore(); } }
    return n; }
  // (v486 ZI) a struck spot in plain 2D: a faint wash, a soft rim, a ring closing on its middle as the blow nears
  function disc2D(c, V, x, y, r, u) { const X = V.sx(x), Y = V.sy(y), R = r * V.T; c.save(); c.fillStyle = PK.rgba(PAL.CORAL_HI, 0.08 + 0.14 * u); c.beginPath(); c.arc(X, Y, R, 0, TAU); c.fill(); c.lineWidth = Math.max(1.5, V.T * 0.07); c.strokeStyle = PK.rgba(PAL.CORAL_HI, 0.5 + 0.4 * u); c.stroke();
    c.strokeStyle = PK.rgba('#FFFFFF', 0.35 + 0.5 * u); c.beginPath(); c.arc(X, Y, Math.max(1, R * (1 - u)), 0, TAU); c.stroke(); c.restore(); }
  function ground(Q, S) { const FX = S.FX, M = FX.mem, m = FX.m, V = S.V, T = V.T; if (!M || !M.stat || !m) return 0; let n = 0; const P = pose(m, M), hid = M.hidden || 0;
    // its shadow: the nave's long dark under it, a pool under each foot
    if (hid < 0.95) { const k = (1 - hid) * P.sc, a = P.hd, ca = Math.cos(a), sa = Math.sin(a), hl = 6.4 * T * k, hw2 = 3.5 * T * k; Q.quad(PK.KIND.SPILL, V.sx(P.B.x - ca * 0.5) + T * 0.3, V.sy(P.B.y - sa * 0.5) + T * 0.25, -sa * hw2, ca * hw2 * 0.9, ca * hl, sa * hl, '#07040D', 0.62 * (1 - hid) * (0.75 + 0.25 * (M.fold || 0)), 2, 0, 0); n++;
      for (let i = 0; i < 6; i++) { const L = legPose(P, M, i), s = cl(1 - L.lift / 3); Q.quad(PK.KIND.SPILL, V.sx(L.foot[0]) + T * 0.12, V.sy(L.foot[1]) + T * 0.1, T * 1.35 * k * (1 + L.lift * 0.15), 0, 0, T * 1.05 * k * (1 + L.lift * 0.15), '#07040D', 0.5 * s * (1 - hid), 2, 1, 0); n++; } }
    // the corridor's light out of its mouth onto the polished floor (the bell: brighter; dying: steady)
    if (hid < 0.5) { const p = P.W0(GEO.MOUTH.x + 0.2, 0, 0), a = P.hd, ca = Math.cos(a), sa = Math.sin(a), k = (0.5 + 0.5 * (M.jaw || 0) + 0.6 * (M.bellK || 0)) * (1 - hid), hl = 4.2 * T, hw2 = 3.0 * T; Q.quad(PK.KIND.SPILL, V.sx(p[0] + ca * 3.6), V.sy(p[1] + sa * 3.6), -sa * hw2, ca * hw2, ca * hl, sa * hl, (M.lift || 0) > 0.5 && !M.end ? '#FFE9C2' : PAL.WARM, 0.55 * k, 0, (M.bt || 0) * 0.2, M.lift || 0); n++; }
    // (v486 ZI) a flung tile's shadow, small and faint high up, gathering as it falls
    if (M.tiles) for (const q of M.tiles) if (q.t >= 0 && !q.done) { const w = tilePos(q), k = cl(1 - w.z / 12); Q.quad(PK.KIND.SPILL, V.sx(w.x), V.sy(w.y), T * 0.95 * k, 0, 0, T * 0.65 * k, '#07040D', 0.3 + 0.35 * k, 2, 1, 0); n++; }
    n += floorMarks(FX, M, m, V, Q, null); return n; }
  function air(Q, S) { const FX = S.FX, M = FX.mem, m = FX.m, V = S.V, T = V.T; if (!M || !M.stat || !m) return 0; let n = 0; const P = pose(m, M), hid = M.hidden || 0, sx = V.sx, sy = V.sy, at = w => [sx(w[0]), sy(w[1]) - w[2] * T];
    if (hid < 0.9 && !M.end) { // the pendulum's light, the bell gathering in it
      const pp = pendPose(P, M), b = at(pp.bob), k = M.bellK || 0; Q.glow(b[0], b[1], T * (1.1 + 2.4 * k), k > 0.05 ? PAL.HOT : PAL.GOLD_HI, (0.16 + 0.7 * k) * (1 - hid)); n++;
      if (k > 0.05) { for (let i = 0; i < 4; i++) { const a = (M.bt || 0) * 2.4 + i * TAU / 4; Q.star(b[0] + Math.cos(a) * T * 1.3 * (1.2 - k), b[1] + Math.sin(a) * T * 0.7 * (1.2 - k), T * 0.4, 0.8 * k, PAL.HOT); n++; } Q.ring(b[0], b[1], T * (2.6 - 1.8 * k), PAL.GOLD_HI, 0.5 * k, T * 0.16); n++; } }
    // the cracked plate: marked while the bell charges (the target), bursting when the beam returns
    if (M.plateSide && ((M.bellK || 0) > 0.02 || (M.plateHit || 0) > 0.02 || (M.vuln || 0) > 0) && !M.end) { const p = at(plateAt(P, M.plateSide)), k = M.bellK || 0, ph = M.plateHit || 0, vu = (M.vuln || 0) > 0 ? 1 : 0;
      Q.glow(p[0], p[1], T * (1.7 + ph * 3), ph > 0.05 || vu ? PAL.MINT : PAL.GOLD_HI, 0.25 + 0.4 * k + 0.6 * ph + 0.2 * vu); n++; if (k > 0.02) n += M.P.reticleQ(Q, { sx: () => p[0], sy: () => p[1], T }, 0, 0, 1.15, PAL.GOLD_HI, 0.8, 2, k); }
    // staggered: the time left as a draining ring over it (no digits), mint stars round the spire
    if (m.stunT > 0 && M.stunKind === 'bell' && !m.dead) { const p = at(P.W0(0, 0, 9.4)), left = cl(m.stunT / 12); Q.quad(787, p[0], p[1], T * 1.25, 0, 0, T * 0.78, PAL.MINT, 0.95, left, 0, 0); n++; for (let i = 0; i < 5; i++) { const a = (M.bt || 0) * 2.6 + i * TAU / 5; Q.star(p[0] + Math.cos(a) * T * 2.1, p[1] + T * 1.5 + Math.sin(a) * T * 0.55, T * (i % 2 ? 0.46 : 0.34), 0.9, i % 2 ? PAL.MINT_HI : PAL.MINT); n++; } }
    else if ((M.vuln || 0) > 0 && !m.dead) { const p = at(P.W0(0, 0, 9.4)); Q.quad(787, p[0], p[1], T * 1.0, 0, 0, T * 0.62, PAL.MINT, 0.8, cl(M.vuln / (M.vulnMax || 12)), 0, 0); n++; }
    // a stamp's shock running out over its half
    if (M.wave) { const w = M.wave, u = cl(w.t / 0.55); n += M.P.sectorQ(Q, V, FX.C.x, FX.C.y, AR * (0.15 + 0.85 * u), Math.atan2(w.n[1], w.n[0]), Math.PI / 2, w.echo ? PAL.MINT : PAL.CORAL_HI, (1 - u) * 0.8, 1.2 + 0.7 * u, w.echo ? 1 : 0); }
    // the gates it passes through: a burst of light as it shrinks into one and grows out of the other
    if (M.A && M.A.k === 'charge' && (M.A.step === 1 || M.A.step === 2 || M.A.step === 3)) { const A = M.A, g = M.P.gate(A.step === 3 ? A.exit : A.entry), k = A.step === 1 ? sm((A.t / 0.85 - 0.6) / 0.4) : A.step === 2 ? 1 : 1 - sm(A.t / 0.5); if (k > 0.02) { Q.glow(sx(g.x), sy(g.y) - 2.2 * T, T * (3 + 2 * k), A.step === 3 ? PAL.CORAL_HI : PAL.GOLD_HI, 0.75 * k); Q.star(sx(g.x), sy(g.y) - 2.4 * T, T * 2.4 * k, 0.9 * k, PAL.HOT); n += 2; } }
    // (v486 ZI) the direct attacks' light on its body: the raised foot burning, the mouth's corridor flaring, the roof's ridges; the tiles' glint
    for (const g of bodyTells(M, m, P)) { const p = at(g.w); if (g.to && g.ba > 0.01) { const q = at(g.to); Q.rbeam(q[0], q[1], p[0], p[1], T * g.bw, g.col, g.ba, g.to[2] < 0.01 ? 1 : 0, 1); n++; } Q.glow(p[0], p[1], T * g.r, g.col, g.a); n++; if (g.star) { Q.star(p[0], p[1], T * g.star, Math.min(1, g.a + 0.2), PAL.HOT); n++; } }
    // the way on: its lit mouth, once it has settled
    if (M.end && M.end.open) { const p = at(P.W0(GEO.MOUTH.x + 0.2, 0, 2.2)); Q.glow(p[0], p[1], T * (3.2 + 0.3 * Math.sin((M.bt || 0) * 2)), PAL.WARM, 0.42); n++; }
    return n; }
  // (v486 ZI) where its body glows while a direct attack winds up: [{ w (world point), r (tiles), col, a, star }]
  function bodyTells(M, m, P) { const A = M.A, out = []; if (!A || M.end || (M.hidden || 0) > 0.5) return M.tiles && !M.end ? tileGlints(M, out) : out;
    if (A.k === 'stomp' && M.reach) { const L = legPose(P, M, M.reach.i), up = M.reach.up || 0; out.push({ w: L.foot, r: 1.4 + 1.8 * up, col: up > 0.6 ? PAL.CORAL_HI : PAL.GOLD_HI, a: 0.4 + 0.55 * up, star: up > 0.7 ? 1.6 : 0, to: [M.reach.x, M.reach.y, 0], bw: 0.7, ba: 0.5 * up }); }
    if (A.k === 'bite' && A.step === 0) { const k = cl(A.t / A.W); out.push({ w: P.W0(GEO.MOUTH.x + 0.3, 0, 4.3), r: 1.6 + 2.2 * k, col: k > 0.55 ? PAL.CORAL_HI : PAL.WARM, a: 0.3 + 0.6 * k, star: k > 0.6 ? 1.8 * k : 0 }); }
    if ((M.shrug || 0) > 0.03) for (const u of [3.0, 0.2, -2.6]) out.push({ w: P.W0(u, 0, 8.9 + (M.lift || 0)), r: 2.4, col: PAL.WARM, a: 0.7 * Math.min(1, M.shrug), star: M.shrug > 0.6 ? 1.1 : 0 });
    return tileGlints(M, out); }
  function tileGlints(M, out) { for (const q of M.tiles || []) if (q.t >= 0 && !q.done) { const w = tilePos(q), b = tilePos(Object.assign({}, q, { t: Math.max(0, q.t - 0.16) })); out.push({ w: [w.x, w.y, w.z], r: 1.3, col: PAL.GOLD_HI, a: 0.6, to: [b.x, b.y, b.z], bw: 0.45, ba: 0.55 }); } return out; }
  function air2D(c, FX, M, m, V) { const T = V.T, P = pose(m, M), at = w => [V.sx(w[0]), V.sy(w[1]) - w[2] * T];
    if (typeof glowSprite === 'function') for (const g of bodyTells(M, m, P)) { const p = at(g.w), r = g.r * T; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha *= Math.min(1, g.a); blitSized(c, glowSprite(g.col), p[0] - r, p[1] - r, r * 2, r * 2); if (g.to && g.ba > 0.01) { const q = at(g.to), gr = c.createLinearGradient(q[0], q[1], p[0], p[1]); gr.addColorStop(0, PK.rgba(g.col, g.to[2] < 0.01 ? g.ba : 0)); gr.addColorStop(1, PK.rgba(g.col, g.ba)); c.globalAlpha = 1; c.strokeStyle = gr; c.lineCap = 'round'; c.lineWidth = g.bw * T; c.beginPath(); c.moveTo(q[0], q[1]); c.lineTo(p[0], p[1]); c.stroke(); } c.restore(); }   // (v486 ZI)
    if (M.plateSide && (M.bellK || 0) > 0.02 && !M.end) { const p = at(plateAt(P, M.plateSide)); c.save(); c.strokeStyle = PAL.GOLD_HI; c.lineWidth = Math.max(2, T * 0.08); c.beginPath(); c.arc(p[0], p[1], T * (1.5 - 0.4 * M.bellK), 0, TAU); c.stroke(); c.restore(); }
    if (m.stunT > 0 && M.stunKind === 'bell' && !m.dead) { const p = at(P.W0(0, 0, 9.4)); c.save(); c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = T * 0.2; c.beginPath(); c.arc(p[0], p[1], T * 0.8, 0, TAU); c.stroke(); c.strokeStyle = PAL.MINT; c.beginPath(); c.arc(p[0], p[1], T * 0.8, -Math.PI / 2, -Math.PI / 2 + TAU * cl(m.stunT / 12)); c.stroke(); c.restore(); } }
  // the order badges and the few words (2D, after the passes)
  function labels(c, FX, M, m, V) { const T = V.T, C = FX.C; M.P.labels(c, V);
    if (M.half && M.half.s <= 2) { const H = M.half, px = -H.n[1], py = H.n[0], bx = C.x + H.n[0] * 9, by = C.y + H.n[1] * 9;   /* (well into the struck half, clear of its body and of the gate's roundel) */ const OGf = typeof CATH !== 'undefined' && CATH.orderGlow ? CATH.orderGlow : (c2, x2, y2, s2, n2, col2) => PK.badge(c2, x2, y2, s2 / 2, n2, col2);   /* v492 JB: the halves' order by glow, no digits */ if (H.s === 1) OGf(c, V.sx(bx - px * 3), V.sy(by - py * 3), T * 1.2, 1, PAL.CORAL_HI); OGf(c, V.sx(bx + px * 3), V.sy(by + py * 3), T * (H.s === 2 ? 1.32 : 1.0), 2, H.s === 2 ? PAL.CORAL_HI : PAL.GOLD); }
    if (M.echo && !M.echo.done) { const L = M.echo.lane; if (typeof CATH !== 'undefined' && CATH.orderGlow) CATH.orderGlow(c, V.sx(L.x + Math.cos(L.a) * 7), V.sy(L.y + Math.sin(L.a) * 7), T * 1.24, 2, PAL.CORAL_HI); /* v492 JB */ else PK.badge(c, V.sx(L.x + Math.cos(L.a) * 7), V.sy(L.y + Math.sin(L.a) * 7), T * 0.62, 2, PAL.CORAL_HI); }
    if (M.end && M.end.open && M.end.door) { const d = M.end.door; c.save(); c.font = `800 ${Math.round(T * 0.3)}px ${typeof arcFont !== 'undefined' ? arcFont : 'sans-serif'}`; c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.6)'; c.fillStyle = PAL.HOT; c.strokeText(d.label, V.sx(d.x), V.sy(d.y) + T * 1.1); c.fillText(d.label, V.sx(d.x), V.sy(d.y) + T * 1.1); c.restore(); } }
  // the ghost of the charge: Irix's own silhouette walking the run it is about to make (into the entry, out of the exit, down the lane)
  function ghostAt(M, m) { const A = M.A; if (!A || A.k !== 'charge' || A.step !== 0 || M.ghostU == null || M.ghostU < 0) return null; const P = M.P, E = P.gate(A.entry), X = P.gate(A.exit), L = A.lane, u = M.ghostU, d1 = Math.hypot(E.x - m.x, E.y - m.y), tot = d1 + L.len - 2.6, s = u * tot, fade = Math.min(1, u / 0.08, (1 - u) / 0.1);
    if (s < d1) { const k = s / Math.max(d1, 0.01); return { x: lerp(m.x, E.x, k), y: lerp(m.y, E.y, k), hd: Math.atan2(E.y - m.y, E.x - m.x), sc: lerp(1, 0.3, sm((k - 0.72) / 0.28)), a: fade * (1 - sm((k - 0.85) / 0.15)) }; }
    const k = (s - d1) / Math.max(0.01, tot - d1); return { x: L.x + Math.cos(L.a) * k * (L.len - 2.6), y: L.y + Math.sin(L.a) * k * (L.len - 2.6), hd: L.a, sc: lerp(0.3, 1, sm(k / 0.16)), a: fade * sm(k / 0.06) }; }

  const DEF = {
    arenaR: AR, carve: arena.carve, start: arena.start, firstAct: 'prowl', artY: 0.74, ambient: 'motes',
    artPoses: [{ name: 'prowling: chest low, the pendulum swinging', mem: { hd: 1.2, pend: 0.3 } },
      { name: 'three-quarter view', mem: { hd: 0.62, pend: -0.25 } },
      { name: 'side-on', mem: { hd: 0.0, pend: 0.2, plateSide: 1, bellK: 0.6, jaw: 0.6 } },
      { name: 'charge wind-up: crouched, the mouth parting', mem: { hd: 1.57, crouch: 1, jaw: 0.7 } },
      { name: 'the stamp: reared, both front legs up', mem: { hd: 1.35, rear: 1, stompL: 1, stompR: 1, jaw: 0.3 } },
      { name: 'the shell lifted (half health): the corridor of stars', mem: { hd: 1.0, lift: 1, pend: 0.3 } },
      { name: 'staggered', mem: { hd: 1.3, stag: 1, plateSide: 1, plateHit: 0.6 }, m: { stunT: 6 } },
      { name: 'fallen: folded, the mouth the way on', mem: { hd: 1.5708, fold: 1, jaw: 1, dim: 1, still: 1 } },
      { name: 'the bite (v486): coiled, the mouth wide', mem: { hd: 1.35, crouch: 0.6, rear: 0.35, jaw: 1.5, tell: 1 } },
      { name: 'the shrug (v486): the roof plates heaving', mem: { hd: 1.2, shrug: 1.1, crouch: 0.35, tell: 1 } }],
    phaseNames: ['The Forecourt', 'The Forecourt', 'The Corridor of Stars', 'The Corridor of Stars'],
    // the four gates and the two pedestals stand as the fight's own props (depth sorted with the pet)
    props(C) { const P = mkPassage(C), out = []; for (const g of P.gates) out.push({ kind: 'gate', g, P, x: g.x, y: g.y + (Math.sin(g.a) < -0.5 ? 0.5 : 0), s: 1 }); for (const p of P.peds) out.push({ kind: 'ped', p, P, x: p.x, y: p.y, s: 1 }); DEF._P = P; return out; },
    drawProp(c, FX, p, X, Y, T, t) { if (p.kind === 'corpse') { const m = FX.m, o = GG(); if (m && !(o && o.draw(c, FX, m, FX.sx(m.x), FX.sy(m.y), T, t))) draw2D(c, FX, m, FX.sx(m.x), FX.sy(m.y), T, t); return; } if (p.kind === 'gate') p.P.drawGate(c, p.g, FX.sx(p.g.x), FX.sy(p.g.y), T, t); else p.P.drawPed(c, p.p, X, Y, T, t); },
    paintGround(c, A2) { try { if (typeof CATH_PIECES !== 'undefined' && CATH_PIECES.arenaFloor && CATH_PIECES.arenaFloor(c, 'irix', A2)) return; } catch (e) { /* (the plain court below) */ } paintCourt(c, A2); }, sky(c, W, H, t, cam, T) { paintSky(c, W, H, T); },
    RIG: { GEO, pose, legPose, pendPose, plateAt, mouthAt, restOf, draw2D, tilePos, shrugZ, dangers },   // (v486 ZI: + tilePos, shrugZ, dangers)
    get MODEL() { return GG(); }, preload(Pp) { const o = GG(); return o && o.preload ? o.preload(Pp) : []; },
    init(FX) { const M = FX.mem, m = FX.m; m.noTouch = true; m.act = 'enter';
      const P = (FX.S.props.find(q => q.P) || {}).P || DEF._P || mkPassage(FX.C);
      Object.assign(M, { P, bt: 0, hd: Math.PI / 2, hdTo: Math.PI / 2, fold: 1, dim: 1, still: 1, crouch: 0, crouchTo: 0, rear: 0, rearTo: 0, stag: 0, stagTo: 0, recoil: 0, slam: 0, low: 0.35, jaw: 0, jawTo: 0, lift: 0, liftTo: 0, scale: 1, hidden: 0, legFree: 0, gait: 0, step: 0, rollK: 0, pitchK: 0,
        stompL: 0, stompR: 0, stompTo: [0, 0], pend: 0, pendV: 0, pendA: 0.3, bellK: 0, rung: 0, plateSide: 1, plateHit: 0, vuln: 0, vulnMax: 12, vx: 0, vy: 0, px: m.x, py: m.y, legs: null, falls: [], A: null, half: null, echo: null, miss: null, wave: null, ghostU: -1,
        picks: 0, nextAct: null, seen: {}, taught: false, wasStun: false, stunKind: null, end: null, mites: false, quiet: true,
        stat: { charges: 0, chargeIn: 0, chargeHit: 0, chargeMiss: 0, foots: 0, stamps: 0, in1: 0, in2: 0, stampHit: 0, stampHit2: 0, stampDodge: 0, echoes: 0, echoIn: 0, echoHit: 0, bells: 0, bellHit: 0, bellMiss: 0,
          stomps: 0, stompN: 0, stompIn: 0, stompHit: 0, bites: 0, biteIn: 0, biteHit: 0, volleys: 0, tiles: 0, tileIn: 0, tileHit: 0 } });
      Object.assign(M, { dq: 1, lastD: null, reach: null, spots: [], blane: null, tiles: [], shrug: 0, shrugTo: 0, tell: 0, tellTo: 0 });   // (v486 ZI: the direct attacks' state; it opens with one)
      plant(m, M); P.locked = false; P.armed = false; P.hide(); },
    phase(FX, p, lv) { const M = FX.mem, m = FX.m; clearActs(FX, m, M); m.stunT = 0; M.vuln = 0; M.recoil = 1;
      if (lv >= 3) { M.liftTo = 1; M.nextAct = 'combo'; FX.H.banner('THE SHELL LIFTS', 'A corridor of stars opens inside it. Its charge now leaves ONE more footfall on the lane it ran', PAL.MINT, 3.0, true);
        if (!M.mites) { M.mites = true; const Pq = pose(m, M); for (const sd of [-1, 1]) { const q = Pq.W0(GEO.MOUTH.x + 1.6, sd * 1.6, 0); try { if (typeof MON !== 'undefined' && MON.paradoxmite) FX.minion('paradoxmite', q[0], q[1], { rift: true }); } catch (e) { /* (no mites in this build) */ } } } } },
    ai(FX, m, dt) { const M = FX.mem; m.actT += dt; m.noTouch = true;
      switch (m.act) {
        case 'prowl': { const me = FX.me, C = FX.C, d = Math.hypot(me.x - m.x, me.y - m.y); M.hdTo = FX.angPet(m.x, m.y);
          // (it hunts: v486 ZI, it follows the pet round the court at a walk, turning to keep it in front, never onto the rim)
          if (d > 6.5) { const a = FX.angPet(m.x, m.y), q = FX.clampArena({ x: m.x + Math.cos(a) * 2, y: m.y + Math.sin(a) * 2 }, 6.5); walk(FX, m, M, q.x, q.y, FX.S.lv >= 3 ? 4.6 : 3.8, dt, a); }
          if (m.actT > (FX.S.lv >= 3 ? 0.35 : 0.55) / FX.S.fast && !(M.echo && !M.echo.done) && !M.P.busy()) choose(FX, m, M); break; }
        case 'stomp': stompStep(FX, m, M, dt); break;   // (v486 ZI)
        case 'bite': biteStep(FX, m, M, dt); break;
        case 'tiles': tilesStep(FX, m, M, dt); break;
        case 'charge': chargeStep(FX, m, M, dt); break;
        case 'foot': footStep(FX, m, M, dt); break;
        case 'bell': bellStep(FX, m, M, dt); break;
        default: toProwl(FX, m, M); }
      if (!M.hidden) FX.parts(bodyParts(m, M)); },
    stunned(FX, m, dt) { const M = FX.mem; m.noTouch = true; FX.parts(bodyParts(m, M)); if (Math.random() < dt * 4) { const a = Math.random() * TAU; FX.H.part({ kind: 'spark', x: m.x + Math.cos(a) * 2, y: m.y - 3 + Math.sin(a), vx: Math.cos(a) * 1.4, vy: -1.4, drag: 0.6, life: 0.6, max: 0.6, size: 3, color: Math.random() < 0.5 ? PAL.MINT : PAL.GOLD_HI }); } },
    update(FX, dt) { const M = FX.mem, m = FX.m; if (!m || !M.stat) return; M.bt += dt; const P = M.P, stun = m.stunT > 0 && !m.dead, bt = M.bt;
      if (!stun && M.wasStun) { M.wasStun = false; M.stunKind = null; M.recoil = 0.5; if (!M.end) { FX.H.text(m.x, m.y - 6, 'It finds its feet', PAL.IVORY, 13); P.locked = false; } }
      if (stun) M.wasStun = true;
      M.vuln = Math.max(0, (M.vuln || 0) - dt);
      // the entrance: the nave stands up off its folded legs, its apertures lighting, the pendulum beginning to swing
      if (m.act === 'enter') { const e = FX.S.enterT || 0; M.fold = 1 - sm((e - 0.5) / 2.0); M.dim = 1 - sm((e - 0.3) / 1.6); M.still = 1 - sm((e - 1.6) / 1.2); M.quiet = e < 0.6; if (e > 0.5 && e < 2.6 && Math.random() < dt * 12) dust(FX, m.x + FX.rnd(-3.2, 3.2), m.y + FX.rnd(-1, 4), 1, 1); }
      else if (M.end) endStep(FX, m, M, dt);
      else { M.fold = toward(M.fold, 0, dt, 4); M.dim = toward(M.dim, 0, dt, 3); M.still = toward(M.still, 0, dt, 3); M.quiet = false; }
      if (!M.taught && m.act === 'prowl') { M.taught = true; m.actT = -2.2; FX.H.banner('THE WALKING CATHEDRAL', 'Strike its feet and its lowered chest. Read the gates: what enters one leaves by its partner', '#FFFFFF', 3.2, true); }
      // eased parts of the pose (the acts set the wants each frame)
      M.crouch = toward(M.crouch, M.crouchTo, dt, 5); M.rear = toward(M.rear, M.rearTo, dt, M.rearTo > M.rear ? 4.5 : 12); M.stag = toward(M.stag, stun ? 1 : M.stagTo || 0, dt, stun ? 5 : 2.5); M.jaw = toward(M.jaw, Math.max(M.jawTo, stun ? 0.4 : 0), dt, 4); M.lift = toward(M.lift, M.liftTo, dt, 1.4);
      M.stompL = toward(M.stompL, M.stompTo[0], dt, M.stompTo[0] > M.stompL ? 5 : 30); M.stompR = toward(M.stompR, M.stompTo[1], dt, M.stompTo[1] > M.stompR ? 5 : 30);
      M.recoil = decay(M.recoil, dt, 2.2); M.slam = decay(M.slam, dt, 3.0); M.plateHit = decay(M.plateHit, dt, 0.5); M.rung = decay(M.rung, dt, 1.2);
      if (!M.A) { M.crouchTo = 0; M.rearTo = 0; M.stompTo = [0, 0]; M.jawTo = M.end ? M.jawTo : 0; M.bellK = decay(M.bellK, dt, 1.5); }
      if (!stun && !M.end && m.act !== 'enter' && !(M.A && M.A.k === 'charge' && M.A.step >= 1 && M.A.step <= 3)) M.hd = turnTo(M.hd, M.hdTo == null ? M.hd : M.hdTo, dt, M.A ? (M.A.dir ? 3.4 : 2.4) : 1.9);   // (v486 ZI: quicker to turn on the pet)
      directUpdate(FX, m, M, dt);   // (v486 ZI)
      // how fast it moves; its gallop's phase; its feet
      if (dt > 1e-4) { M.vx = toward(M.vx, (m.x - M.px) / dt, dt, 10); M.vy = toward(M.vy, (m.y - M.py) / dt, dt, 10); M.px = m.x; M.py = m.y; }
      M.gait += dt * 15; if (!M.legs) plant(m, M); stepLegs(FX, m, M, dt);
      // the pendulum: a slow swing; wide and quick as the bell gathers; hanging still in death
      { const k = M.bellK || 0, amp = (M.end ? 0.02 : stun ? 0.4 : 0.27 + 0.14 * k) * (1 - (M.still || 0)), w = 1.5 + 3.4 * k, want = amp * Math.sin(bt * w) + (M.rollK || 0) * 2; M.pendV += (40 * (want - M.pend) - 7 * M.pendV) * dt; M.pend += M.pendV * dt; }
      echoStep(FX, m, M, dt); if (M.miss) M.miss.t += dt; if (M.wave) { M.wave.t += dt; if (M.wave.t > 0.6) M.wave = null; }
      for (const f of M.falls) f.t += dt; if (M.falls.length) M.falls = M.falls.filter(f => f.t < f.life);
      P.update(dt, FX.me); },
    dmgK(FX, m, o) { const M = FX.mem; if (!M || !M.stat) return 1; M.recoil = Math.max(M.recoil || 0, 0.3); return (M.vuln || 0) > 0 ? 1.5 : 1; },
    ending(FX, m) { const M = FX.mem, S = cur(FX); if (S && S.mod.fallen) return { title: 'THE NAVE KNEELS', sub: 'Through its mouth: the Orrery of Stillborn Worlds', col: PAL.HOT, delay: 2.3, bannerAt: 0, quiet: true, slow: 0 };
      fall(FX, m, M); return { title: 'THE NAVE KNEELS', sub: 'Irix the Walking Cathedral folds its legs', col: PAL.HOT, delay: 5.6, bannerAt: 1.6, quiet: true }; },
    camFocus(FX, m) { const M = FX.mem, me = FX.me, C = FX.C; if (!M || !M.stat) return null; if (m.act === 'enter') return { x: m.x, y: m.y - 3, k: 0.75, zoom: 0.44 };
      if (M.end) return M.end.open ? { x: m.x, y: m.y + 1, k: 0.45, zoom: 0.5 } : { x: m.x, y: m.y - 2, k: 0.7, zoom: 0.46 };
      const A = M.A; if (A && A.k === 'charge') return { x: me.x * 0.5 + C.x * 0.5, y: C.y, k: 0.8, zoom: 0.4 };   // (the whole court: both gates of the run)
      if (A && A.k === 'bell' && A.step >= 1) return { x: (me.x + m.x) / 2, y: (me.y + m.y) / 2 - 1.5, k: 0.5, zoom: 0.42 };
      if (M.half || (M.echo && !M.echo.done)) return { x: me.x * 0.5 + C.x * 0.5, y: C.y - 1, k: 0.7, zoom: 0.4 };
      // (the body's middle on screen is ~4 tiles above its feet; lean toward it as far as keeps the pet within ~10 tiles of the screen's middle)
      const x = m.x, y = m.y - 4.2, d = Math.hypot(x - me.x, y - me.y) || 1; return { x, y, k: Math.min(0.6, 10 / d), zoom: 0.44 }; },
    get keep() { return ggGPU() ? null : { every: 2, pad: 6 }; },
    draw(c, FX, m, X, Y, T, t) { const M = FX.mem || {}; if ((M.hidden || 0) > 0.98) return; { const o = GG(); if (o && o.draw(c, FX, m, X, Y, T, t)) return; } draw2D(c, FX, m, X, Y, T, t); },
    overlay(c, FX, t, T) { const M = FX.mem, m = FX.m; if (!M || !M.stat || !m) return; const V = view(FX, T, t), S = cur(FX), X = S ? S.X : null;
      M.P.draw(c, X, V, 'g'); if (!PK.lay(c, 'irix', 'g', X, { FX, V }, ground)) floorMarks(FX, M, m, V, null, c); },
    drawFx(c, FX, T, t) { const M = FX.mem, m = FX.m; if (!m || !M || !M.stat) return; const V = view(FX, T, t), S = cur(FX), X = S ? S.X : null, o = GG();
      // the ghost of the run it is about to make
      const gh = ghostAt(M, m); if (gh && gh.a > 0.02) { if (!(o && o.ghost && o.ghost(c, FX, gh, T, t))) { const M2 = Object.assign({}, M, { hd: gh.hd, scale: gh.sc, legs: null, crouch: 0.3, hidden: 0, jaw: 0.3 }), m2 = { x: gh.x, y: gh.y }; c.save(); try { const FX2 = Object.assign({}, FX, { mem: M2 }); draw2D(c, FX2, m2, FX.sx(gh.x), FX.sy(gh.y), T, t, gh.a); } finally { c.restore(); } } }
      M.P.draw(c, X, V, 'o'); if (!PK.lay(c, 'irix', 'o', X, { FX, V }, air)) air2D(c, FX, M, m, V);
      labels(c, FX, M, m, V); },
  };
  function mkPassage(C) { return PK.make({ C, R: AR, pedestals: [{ id: 'cw', x: C.x - 6, y: C.y + 7.5, dir: 1 }, { id: 'ccw', x: C.x + 6, y: C.y + 7.5, dir: -1 }], laneW: 5 }); }
  /* the forecourt's own floor and sky when the rift's environment does not paint them (a plain polished black court with gold rings) */
  function paintCourt(c, A2) { const R = A2.R; let g = c.createRadialGradient(0, 0, R * 0.1, 0, 0, R + 1.4); g.addColorStop(0, '#221A31'); g.addColorStop(0.75, '#171222'); g.addColorStop(0.96, '#0D0916'); g.addColorStop(1, 'rgba(13,9,22,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, R + 1.4, 0, TAU); c.fill();
    const rnd = A2.rnd; c.fillStyle = 'rgba(228,255,248,.5)'; for (let i = 0; i < 220; i++) { const a = rnd() * TAU, d = Math.sqrt(rnd()) * (R - 0.6); c.globalAlpha = 0.15 + rnd() * 0.5; c.fillRect(Math.cos(a) * d, Math.sin(a) * d, 0.05 + rnd() * 0.05, 0.05 + rnd() * 0.05); } c.globalAlpha = 1;
    c.strokeStyle = 'rgba(184,154,96,.55)'; for (const [r, w] of [[R - 0.5, 0.14], [R - 1.6, 0.05], [9, 0.07], [8.6, 0.03], [3.2, 0.06]]) { c.lineWidth = w; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); }
    c.lineWidth = 0.04; for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; c.beginPath(); c.moveTo(Math.cos(a) * 9, Math.sin(a) * 9); c.lineTo(Math.cos(a) * (R - 1.6), Math.sin(a) * (R - 1.6)); c.stroke(); } }
  function paintSky(c, W, H, T) { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0B0812'); g.addColorStop(0.6, '#171222'); g.addColorStop(1, '#221a33'); c.fillStyle = g; c.fillRect(0, 0, W, H); }

  /* ---------- the stage's module (XC's bossMake.irix calls it): it knows the fight's passage set, and owns the way on ---------- */
  function make(X, self, H) { const C = X.M.FC ? { x: X.M.FC.x, y: X.M.FC.y, R: X.M.FC.R } : { x: X.M.MW / 2, y: X.M.MH / 2, R: AR };
    const mod = { X, C, fallen: null, rewarded: false, arena, FX: null,
      get P() { return mod.FX ? mod.FX.mem.P : DEF._P; },
      // the boss's death is ours: it kneels and the pet stays free; walking into its mouth takes the way on (then the engine's own rewards)
      onBossDeath(m) { if (mod.fallen) return false; mod.fallen = m; const FXq = mod.FX; if (FXq) fall(FXq, m, FXq.mem); for (const q of X.mons) if (!q.dead && q !== m && !q.fobj) { try { X.killMon(q); } catch (e) { /* (already gone) */ } }
        X.banner('IRIX KNEELS', 'It folds its legs under it. Its mouth is the way on', PAL.HOT, 3.0, true); if (X.sfx && X.sfx.fanfare) X.sfx.fanfare(); X.shake(10, 0.5); return true; },
      update(dt) { const m = mod.fallen, FXq = mod.FX; if (!m || !FXq || mod.rewarded) return; const E = FXq.mem.end, me = X.me;
        if (E && E.open && E.door && !me.dead && !X.g.won && Math.hypot(me.x - E.door.x, me.y - E.door.y) < E.door.r) { mod.rewarded = true; const d = E.door;
          // the walk into its mouth (20b's own exit walk), the section's end, then the fallen boss's rewards as for any other
          try { me.dodge = me.dash = me.leap = me.push = null; X.g.exitIn = { t: 0, dur: 0.9, x0: me.x, y0: me.y, tx: d.x, ty: d.y - 2.8, ex: { x: d.x, y: d.y - 1.9 } }; } catch (e) { /* (no exit walk) */ }
          if (X.winStage) X.winStage(); try { m.dead = false; m.hp = 0; X.killMon(m); } catch (e) { /* (the engine's own death flow) */ } m.dead = true; } },
      hint() { const FXq = mod.FX, E = FXq && FXq.mem && FXq.mem.end; return E && E.open && !mod.rewarded ? E.door : null; },
      goal() { const FXq = mod.FX, E = FXq && FXq.mem && FXq.mem.end; return E ? (E.open ? 'Walk through its mouth' : 'Irix kneels') : self.goalText || 'Irix, the Walking Cathedral'; } };
    CUR = { X, mod, g: X.g }; return mod; }
  // the fight tells the stage which FX it is (init runs after make)
  const init0 = DEF.init; DEF.init = function (FX) { init0.call(this, FX); const S = cur(FX); if (S) S.mod.FX = FX; };
  RiftFiend.define(ENTRY, DEF);
  return { arena, make, GEO };
})();
