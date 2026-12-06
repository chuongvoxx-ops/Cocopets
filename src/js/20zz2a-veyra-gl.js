/* ---------- (v482 KB) VEYRA, THE THROAT OF NIGHT in three dimensions (Rift 11's second boss: the Pipe Bridge) ----------
   The 2D bat of 20zz2-rift-fiend-choir-2.js rebuilt as a sculpted, lit GPU model (CHO3's kit, 20zz1a), posed every frame on the
   fight's own skeleton (its RIG: pose() -> the body frame W, the wings' shoulder / elbow / wrist / three finger tips / trailing point,
   the legs, the neck, the head frame, the throat sac's centre and axes, the ears), so every part lies where the 2D drew it; its hit
   areas and weak point are the fight's own (read from the same skeleton), its timings untouched.
   (v482 KB rebuild, a biomechanical demon bat: dark steel grafted onto the bone: a riveted strap down the keel, bands across the ribs,
   overlapping plates down the spine, armour on the skull with a bladed ridge and riveted cheek plates, the forearms, finger struts and
   shins of riveted steel with gear joints at elbow, wrist and knee, a piston along each finger, an armoured upper arm, steel claws;
   leathery veined membranes with ragged tears at the trailing edge and a few holes; four ribbed cables from the breast into the sac,
   its light pulsing up them. The head a third larger than the 2D's, its jaw gaping as the sac fills.)
   THE BODY: a narrow chest of dark wet flesh in a cage of five bone ribs, a keel and two collarbones, a furred belly and haunches, hip
   bones; a furred neck with a ridge of vertebrae; the head a smooth eyeless wedge of glossy black horn, its lower jaw hinged, a wet
   coral mouth, long pale fangs; two tall ringed black ears with coral beads at their tips. THE WINGS: each held by a furred arm, a
   wrist knuckle with its thumb claw and three long jointed finger bones; the membranes are real surfaces rewritten every frame, three
   panels a wing (between the fingers, and from the last finger back to the flank and the arm): thin maroon skin with veins from the
   wrist, light coming through it, scalloped between the tips; folded, the slack skin SAGS between the joints (by gravity, deepest
   while it hangs upside down), creased. THE THROAT SAC: a long coral pouch down the whole underside of the neck, from the jaw to the
   chest: slack it hangs wrinkled in folds; as it fills before a song its folds pull smooth and it swells into a taut glossy globe that
   changes the profile of the whole neck (shape first, the glow only once it is full: it reads with the glow turned down), the chest
   heaving as it draws the breath; the skin thins and lets its coral light through.
   ITS MOMENTS (visual only, from the fight's own state): the DROP from the arch carries weight: as it lets go and falls the wing tips
   trail up against the air, on the landing frame the body slams down and squashes, the wings slap flat and rebound, the head whips;
   sprawled it heaves; as the window ends it presses up on its wrists. The wing cone's rise and slam, the leaps, the singing reared up,
   the shudder and fall of its death and the wings folding over it are the 2D's own poses.
   Draws: the torso (one still mesh, breathing), the head, jaw, neck, ears, arms, fingers and legs (one group), the membranes
   (one patch mesh: six panels), the throat sac (one grid): 4. Its marks (the sung lanes' SAFE wash, the next wedge's shelter rising
   from the wedge, the throat's light pooled under it, the landing scars, its shadow) and its light in the air (the lanes' waves of
   song, the throat's glow, the ear beads, the landing's draining ring: no countdown numbers) on the FGFX painter. */
const VEYRA_GL = (() => {
  const C3 = CHO3, S3 = C3.S3, MN = C3.MN, Y = C3.Y, A = C3.A, K = C3.K, { TAU, lerp, vadd, vsub, vmul, vnrm, vcross, vdot, vlen, M3 } = K, MAT = C3.MAT, COL = C3.COL, cl = C3.cl, sm = C3.sm, nowMs = K.nowMs;
  const RIG = () => { try { return typeof FIEND_DEFS !== 'undefined' && FIEND_DEFS.veyra ? FIEND_DEFS.veyra.RIG : null; } catch (e) { return null; } };
  const INFO = { calls: 0, tris: 0, W: 0, H: 0, ms: 0, poseMs: 0 }, SETS = [null, null];
  const CFG = [{ q: 1, wu: 12, wv: 12, su: 20, sv: 24, s: 12, sph: 14 }, { q: 0.62, wu: 6, wv: 6, su: 10, sv: 12, s: 7, sph: 8 }];
  const G = A.model('Veyra', () => ({}));
  const gpu = () => !!RIG() && G.on() && !!A.fg();
  const lerp3 = K.vlerp, DOWN = [0, 0, -1];
  /* ---- the meshes ---- */
  // the torso in the body's own units (u along the spine to the head, v left, w to the back): wet dark flesh in a cage of bone, the fur behind
  function torsoMesh(C) { const B = GLM.builder(C.q), sg = Math.round(18 * C.q) + 6;
    B.ell([0.68, 0, 0], [0.46, 0.33, 0.37], MAT.SHELL + 0.1, { seg: sg, rings: sg >> 1 });
    B.ell([0.3, 0, -0.02], [0.37, 0.29, 0.28], MAT.BLACK + 0.1, { seg: sg, rings: sg >> 1 }); B.ell([0.02, 0, 0.01], [0.28, 0.27, 0.25], MAT.BLACK + 0.1, { seg: sg, rings: sg >> 1 });
    for (const sd of [-1, 1]) B.ell([0.04, sd * 0.2, 0.06], [0.14, 0.075, 0.085], MAT.BONE, { seg: 9, rings: 5 });
    // the ribs: rings round the chest (tilted toward the belly), each a bone hoop
    [[0.4, 0.9], [0.54, 1.0], [0.68, 1.03], [0.82, 1.0], [0.95, 0.88]].forEach(([u, k], i) => { const e = Math.max(0, 1 - Math.pow((u - 0.68) / 0.44, 2)), rl = 0.34 * Math.sqrt(e) * 1.07 * k + 0.03, rw = 0.38 * Math.sqrt(e) * 1.07 * k + 0.03, rr = 0.05 - i * 0.003;
      const ctr = th => [u - 0.07 * (1 + Math.cos(th)) * 0.5, rl * Math.sin(th), rw * Math.cos(th)];
      B.surf((s, v) => { const th = s * TAU, c = ctr(th), t1 = vnrm(vsub(ctr(th + 0.01), c)), n1 = vnrm([0, Math.sin(th) / rl, Math.cos(th) / rw]), b1 = vcross(t1, n1), ph = v * TAU; return vadd(c, vadd(vmul(n1, Math.cos(ph) * rr), vmul(b1, Math.sin(ph) * rr * 0.8))); }, Math.round(28 * C.q) + 8, 5, () => MAT.BONE, { e: s => s, a: (s, v) => v }); });
    // the keel down the breast, the collarbones out to the shoulders
    C3.horn(B, [0.32, 0, -0.36], [0.7, 0, -0.45], 0.07, 0.1, MAT.BONE, { seg: 7, nu: 3 }); C3.horn(B, [0.7, 0, -0.45], [1.08, 0, -0.33], 0.1, 0.06, MAT.BONE, { seg: 7, nu: 3 });
    for (const sd of [-1, 1]) C3.horn(B, [1.04, sd * 0.06, -0.26], [1.0, sd * 0.3, 0.06], 0.04, 0.035, MAT.BONE, { seg: 6, nu: 3, bend: 0.1 });
    // (v482 KB rebuild, biomechanical: dark steel grafted onto the bone: a riveted strap down the keel, bands bolted across the ribs, overlapping plates down the spine, brass bolts)
    { const kp = u => { const t = cl((u - 0.32) / 0.76); return t < 0.5 ? lerp3([0.32, 0, -0.38], [0.7, 0, -0.47], t * 2) : lerp3([0.7, 0, -0.47], [1.08, 0, -0.35], t * 2 - 1); };
      B.surf((u, v) => { const p = kp(lerp(0.34, 1.06, u)), w = (v - 0.5) * 0.16 * (1 - 0.3 * u); return [p[0], w, p[2] - 0.055 - 0.02 * Math.cos((v - 0.5) * Math.PI)]; }, 14, 4, () => MAT.STEEL, { e: (u, v) => u, a: (u, v) => v });
      for (let k = 0; k < 6; k++) { const p = kp(0.38 + k * 0.13); B.sph([p[0], 0.055, p[2] - 0.085], 0.018, MAT.BRASS, 5); B.sph([p[0], -0.055, p[2] - 0.085], 0.018, MAT.BRASS, 5); } }
    for (const [u, k] of [[0.61, 1.0], [0.75, 1.02]]) { const e = Math.max(0, 1 - Math.pow((u - 0.68) / 0.44, 2)), rl = 0.34 * Math.sqrt(e) * 1.07 * k + 0.05, rw = 0.38 * Math.sqrt(e) * 1.07 * k + 0.05;
      B.surf((s, v) => { const th = lerp(Math.PI * 0.55, Math.PI * 1.45, s), x = u - 0.07 * (1 + Math.cos(th)) * 0.5 + (v - 0.5) * 0.06; return [x, rl * Math.sin(th), rw * Math.cos(th)]; }, 16, 2, () => MAT.STEEL, { e: (s, v) => s, a: (s, v) => v }); }
    { const el = (x, c, a, r) => r * Math.sqrt(Math.max(0, 1 - Math.pow((x - c) / a, 2))), top = x => Math.max(el(x, 0.02, 0.28, 0.25), el(x, 0.3, 0.37, 0.28), el(x, 0.68, 0.46, 0.37)), wid = x => Math.max(el(x, 0.02, 0.28, 0.27), el(x, 0.3, 0.37, 0.29), el(x, 0.68, 0.46, 0.33));
      for (let k = 0; k < 6; k++) { const u0 = -0.12 + k * 0.17;
        B.surf((s, v) => { const th = lerp(-1.05, 1.05, s), x = u0 + v * 0.21, o = 0.025 + 0.025 * v; return [x, Math.sin(th) * (wid(x) + o), Math.cos(th) * (top(x) + o)]; }, 10, 3, () => MAT.STEEL, { e: (s, v) => v, a: (s, v) => s });
        for (const sd of [-1, 1]) { const x = u0 + 0.05; B.sph([x, Math.sin(sd * 0.85) * (wid(x) + 0.03), Math.cos(0.85) * (top(x) + 0.03)], 0.02, MAT.BRASS, 5); } } }
    return B.done(); }
  // the head (its own frame, units of the 2D's head: a toward the snout, b left, c up): the upper skull, eyeless; a palate, fangs
  function headMesh(C) { const B = GLM.builder(C.q), w = x => 0.27 * Math.pow(Math.max(0, 1 - Math.pow((x - 0.22) / 0.62, 2)), 0.6), top = x => -0.05 + 0.33 * (1 - Math.pow((x + 0.02) / 0.84, 2)), bot = x => -0.09 - 0.03 * Math.sin(Math.PI * cl((x + 0.1) / 0.9));
    B.surf((u, v) => { const x = lerp(-0.18, 0.79, u), th = v * TAU, c = Math.cos(th), s = Math.sin(th), e = 2.4, cx = Math.sign(c) * Math.pow(Math.abs(c), 2 / e), sx = Math.sign(s) * Math.pow(Math.abs(s), 2 / e), mid = (top(x) + bot(x)) / 2, hh = (top(x) - bot(x)) / 2;
      let z = mid + sx * hh; if (sx > 0) z += 0.03 * Math.exp(-Math.pow(cx * w(x) / 0.05, 2)) * sx; return [x, cx * w(x), z]; }, Math.round(14 * C.q) + 6, Math.round(22 * C.q) + 6, () => MAT.BLACK, { e: u => u, a: (u, v) => v });
    B.ell([0.79, 0, (top(0.79) + bot(0.79)) / 2], [0.06, w(0.79), (top(0.79) - bot(0.79)) / 2], MAT.BLACK, { seg: 10, rings: 5 });
    B.ell([0.3, 0, -0.095], [0.42, 0.2, 0.02], MAT.CORAL + 0.3, { seg: 12, rings: 4 });   // (the palate)
    // (long hooked fangs at the front, a crowded row of smaller ones behind)
    for (const [a, b, L, r] of [[0.64, 0.075, 0.36, 0.045], [0.64, -0.075, 0.36, 0.045], [0.52, 0.13, 0.17, 0.026], [0.52, -0.13, 0.17, 0.026], [0.41, 0.16, 0.13, 0.022], [0.41, -0.16, 0.13, 0.022], [0.3, 0.18, 0.1, 0.019], [0.3, -0.18, 0.1, 0.019], [0.2, 0.19, 0.08, 0.016], [0.2, -0.19, 0.08, 0.016]]) C3.horn(B, [a, b, -0.08], [a - 0.02, b * 0.9, -0.08 - L], r, 0.003, MAT.BONE, { seg: 5, nu: 3, bend: 0.16 });
    // (v482 KB rebuild: armour: overlapping steel plates down the crown with a bladed ridge, riveted cheek plates, a brass rivet at each corner)
    for (let k = 0; k < 4; k++) { const x0 = -0.14 + k * 0.17, x1 = x0 + 0.22;
      B.surf((u, v) => { const x = lerp(x0, x1, u), s = v - 0.5, o = 0.012 + 0.018 * u; return [x, s * 2 * w(x) * 0.72, top(x) + o - 0.09 * Math.pow(Math.abs(s * 2), 2.2) * (w(x) / 0.27) + 0.02 * (1 - Math.abs(s) * 2)]; }, 6, 8, () => MAT.STEEL, { e: (u, v) => u, a: (u, v) => v });
      for (const sd of [-1, 1]) B.sph([x0 + 0.04, sd * w(x0 + 0.04) * 0.55, top(x0 + 0.04) - 0.03], 0.014, MAT.BRASS, 5); }
    C3.horn(B, [-0.16, 0, top(-0.16) + 0.04], [0.62, 0, top(0.62) + 0.03], 0.035, 0.012, MAT.STEEL, { seg: 6, nu: 6, flat: 2.2, up: [0, 1, 0] });
    for (const sd of [-1, 1]) { B.surf((u, v) => { const x = sd > 0 ? lerp(0.02, 0.5, u) : lerp(0.5, 0.02, u), z = lerp(bot(x) + 0.03, lerp(bot(x), top(x), 0.6), v); return [x, sd * (w(x) * Math.sqrt(Math.max(0.05, 1 - Math.pow((z - (top(x) + bot(x)) / 2) / ((top(x) - bot(x)) / 2 + 0.02), 2))) + 0.014), z]; }, 6, 4, () => MAT.STEEL, { e: (u, v) => u, a: (u, v) => v });
      for (const x of [0.06, 0.26, 0.46]) B.sph([x, sd * (w(x) * 0.93 + 0.02), lerp(bot(x), top(x), 0.3)], 0.014, MAT.BRASS, 5); }
    return B.done(); }
  // the lower jaw (its hinge at the origin; x toward its tip, z up): a keel of black horn, a coral floor, small teeth
  function jawMesh(C) { const B = GLM.builder(C.q), w = x => 0.19 * Math.pow(Math.max(0, 1 - Math.pow(x / 0.8, 2)), 0.5) + 0.01, dep = x => 0.05 + 0.18 * Math.sin(Math.PI * cl(x / 0.82)) * (1 - 0.3 * x);
    B.surf((u, v) => { const x = u * 0.8, th = v * TAU, c = Math.cos(th), s = Math.sin(th), e = 2.4, cx = Math.sign(c) * Math.pow(Math.abs(c), 2 / e), sx = Math.sign(s) * Math.pow(Math.abs(s), 2 / e); return [x, cx * w(x), sx > 0 ? -0.04 + sx * 0.03 : -0.04 + sx * dep(x)]; }, Math.round(10 * C.q) + 4, Math.round(18 * C.q) + 6, () => MAT.BLACK, { e: u => u, a: (u, v) => v });
    B.ell([0.36, 0, -0.01], [0.34, 0.14, 0.02], MAT.CORAL + 0.3, { seg: 10, rings: 4 });
    for (const [a, b, L, r] of [[0.58, 0.1, 0.16, 0.03], [0.58, -0.1, 0.16, 0.03], [0.44, 0.14, 0.09, 0.02], [0.44, -0.14, 0.09, 0.02], [0.3, 0.16, 0.07, 0.017], [0.3, -0.16, 0.07, 0.017]]) C3.horn(B, [a, b, -0.01], [a - 0.03, b, -0.01 + L], r, 0.002, MAT.BONE, { seg: 5, nu: 2, bend: 0.1 });
    return B.done(); }
  // the membranes: two wings of three panels (edge across a panel 0..1, aux out from the wrist 0..1 + 2 x the panel)
  const wingMesh = C => C3.patches(6, C.wu, C.wv, (k, i, j) => [MAT.MEMB + 0.1, i / C.wu, j / C.wv + 2 * (k % 3)]);
  // the throat sac: a grid along the neck's underside (edge along it, aux round)
  // (v482 KB rebuild: with four cables in the same grid mesh, patches 1..4: ribbed dark tubes from the chest into the sac, its light pulsing up them)
  const NCB = 4, sacMesh = C => C3.patches(1 + NCB, C.su, C.sv, (k, i, j) => k ? [MAT.CABLE, i / C.su, j / C.sv] : [MAT.CORAL + 0.1, i / C.su, j / C.sv]);
  const SL = {}; let NSL = 0;
  function set(L) { if (SETS[L] && G.MESH && G.MESH['grp' + L]) return SETS[L]; const t0 = nowMs(), C = CFG[L], q = C.q, out = {};
    out['torso' + L] = torsoMesh(C); out['wing' + L] = wingMesh(C); out['sac' + L] = sacMesh(C);
    const fur = C3.useg(q, MAT.BLACK + 0.1, u => 1 - 0.15 * u, C.s), bone = C3.useg(q, MAT.BONE, u => 1 - 0.25 * u + 0.15 * Math.exp(-u * 10), C.s - 1), tip = C3.useg(q, MAT.BONE + 0.1, u => Math.max(0.05, 1 - u * 0.95), C.s - 2, 4), ear = C3.useg(q, MAT.BLACK + 0.2, u => 1 - 0.3 * u, C.s, 6);
    const ball = C3.uball(q, MAT.BONE, C.sph), bead = C3.uball(q, MAT.CORAL, C.sph), fball = C3.uball(q, MAT.BLACK + 0.1, C.sph), head = headMesh(C), jaw = jawMesh(C);
    // (v482 KB rebuild, biomechanical: steel struts (a bone core showing at the ends), gear joints, pistons, steel claws)
    const strut = C3.useg(q, MAT.STEEL, u => 1 - 0.2 * u + 0.12 * Math.exp(-Math.pow((u - 0.08) / 0.05, 2)) + 0.12 * Math.exp(-Math.pow((u - 0.9) / 0.05, 2)), C.s, 8), sball = C3.uball(q, MAT.STEEL, C.sph), gear = C3.gear(q, 10, MAT.STEEL);
    const sleeve = C3.useg(q, MAT.STEEL, u => 1, C.s - 3, 2), prod = C3.useg(q, MAT.CHROME, u => 1, C.s - 5, 2), claw = C3.useg(q, MAT.STEEL, u => Math.max(0.04, 1 - u * 0.96), C.s - 2, 5), plate = C3.useg(q, MAT.STEEL, u => 1 + 0.15 * Math.sin(u * Math.PI), C.s, 3);
    const list = []; NSL = 0; const add = (nm, mesh) => { SL[nm] = NSL++; list.push(mesh); };
    add('head', head); add('jaw', jaw); add('nk0', fur); add('nk1', fur); add('nkb', fball); for (let i = 0; i < 4; i++) add('vb' + i, ball);
    for (const s of ['L', 'R']) { for (let i = 0; i < 4; i++) add('ear' + i + s, ear); add('eb' + s, bead);
      add('arm' + s, fur); add('fore' + s, strut); add('elb' + s, gear); add('wr' + s, gear); add('th' + s, bone); add('tc' + s, claw); add('ap' + s, plate);
      for (let f = 0; f < 3; f++) { add('fa' + f + s, strut); add('fb' + f + s, tip); add('fk' + f + s, sball); add('pi' + f + s, sleeve); add('pj' + f + s, prod); }
      add('lt' + s, fur); add('ls' + s, strut); add('lk' + s, gear); add('ft' + s, sball); for (let c = 0; c < 3; c++) add('cl' + c + s, claw); }
    out['grp' + L] = S3.group(list);
    Object.assign(G.MESH, out); SETS[L] = { C, ms: nowMs() - t0 }; return SETS[L]; }

  /* ---------- posing on the fight's skeleton ---------- */
  // the moments the fight implies (visual only): falling (0..1, its speed), the landing's impact (time since), the push up as a landing ends
  function moments(M, m) { let fall = 0, imp = -1, rise = 0;
    if (m.act === 'drop' && M.Dr && M.Dr.st === 'fall') fall = cl(M.Dr.t / 0.55);
    if (m.act === 'leap' && M.Lp && M.Lp.st === 'fly') { const u = cl(M.Lp.t / M.Lp.fly); fall = u > 0.5 ? (u - 0.5) * 2 : 0; }
    if (M.end && M.end.st === 'fall') fall = cl(M.end.t0 / 0.55);
    if (m.stunT > 0 && M.stunKind === 'land' && M.landDur) { imp = Math.max(0, M.landDur - m.stunT); rise = M.end ? 0 : sm((0.75 - m.stunT) / 0.75); }
    if (M.end && M.end.st === 'fold') imp = M.end.t0;
    return { fall, imp, rise }; }
  function pose(FX, m, o) { const R0 = RIG(), L = MN.lod(); set(L); const ME = G.MESH, M = FX.mem || {}, C = SETS[L].C, J = M.J && M.J.O && M.J.O[0] === m.x && !M.end ? M.J : R0.pose(m, M), SC = R0.SC, HSC = R0.HSC;
    const ox = m.x, oy = m.y, rel = p => [p[0] - ox, p[1] - oy, p[2]], items = [], halo = [], occ = [], fl2 = o.flash ? 1 : 0, dead = M.dead || 0, bt = M.bt || 0, MO = moments(M, m);
    const ik = J.sac.k, inf = cl(M.inf || 0), hit = M.sacHit || 0;
    // the landing's slam: a squash that springs back; the wing tips' slap and rebound
    const im = MO.imp >= 0 ? Math.exp(-MO.imp * 7) : 0, bounce = MO.imp >= 0 ? Math.exp(-MO.imp * 5) * Math.cos(MO.imp * 18) : 0;
    const Rb = A.frameOf(J.W, 1), O = J.W(0, 0, 0), br = 1 + Math.sin(bt * 1.7) * 0.035 * (1 - dead), heave = 1 + 0.1 * inf * (1 - dead) + MO.rise * 0.04;
    const sqz = [1 + 0.06 * im, (br + 0.12 * im) * heave, (br - 0.25 * im) * heave];
    const drop = [0, 0, -0.22 * im];
    const P = p => vadd(p, drop);
    // the torso (breathing; heaving as it draws breath; squashed on a landing)
    items.push({ mesh: ME['torso' + L], R: Rb, o: rel(P(O)), sc: sqz, glow2: fl2 * 0.5, fx: dead, wear: 0.5 });
    occ.push([...rel(P(J.chestC)), 0.42 * SC], [...rel(P(J.abdC)), 0.34 * SC]);
    // the group
    const GR = ME['grp' + L], hideS = nm => S3.ghide(GR, SL[nm]), put = (nm, R, p, sc) => S3.gput(GR, SL[nm], R, rel(P(p)), sc);
    const seg = (nm, a, b, r, r2) => { const d = vsub(b, a), Lq = vlen(d); if (Lq < 1e-3 || r < 1e-3) { hideS(nm); return; } S3.gput(GR, SL[nm], Y.along(d), rel(P(a)), [Lq, r, r2 == null ? r : r2]); };
    const ball = (nm, p, r) => put(nm, K.I3(), p, [r, r, r]);
    // the neck and its vertebrae
    seg('nk0', J.nk0, J.nk1, 0.19 * SC); seg('nk1', J.nk1, J.hb, 0.165 * SC); ball('nkb', J.nk1, 0.18 * SC);
    for (let i = 0; i < 4; i++) ball('vb' + i, vadd(lerp3(J.nk0, J.hb, 0.12 + i * 0.25), vmul(J.D, 0.15 * SC)), 0.06 * SC);
    // the head and its jaw (hinged at the back, opening down)
    // (the head a third larger than the 2D's, scaled about its base; the jaw gaping wide as the breath fills the sac)
    const HS2 = HSC * 1.3, hA = J.hA, hl = J.hl, hu = J.hu, RH = M3(vmul(hA, HS2), vmul(hl, HS2), vmul(hu, HS2)), whip = MO.imp >= 0 ? Math.exp(-MO.imp * 6) * Math.sin(MO.imp * 16) * 0.12 : 0, hb = vadd(J.hb, vmul(hu, -whip * HSC));
    put('head', RH, hb, null); occ.push([...rel(P(vadd(J.hb, vmul(vsub(J.headC, J.hb), 1.3)))), 0.34 * HS2]);
    { const ja = cl(Math.max(M.jaw || 0, cl((ik - 0.3) / 0.55) * 0.85)) * 0.78, c = Math.cos(ja), s = Math.sin(ja), xj = vsub(vmul(hA, c), vmul(hu, s)), zj = vadd(vmul(hA, s), vmul(hu, c)); put('jaw', M3(vmul(xj, HS2), vmul(hl, HS2), vmul(zj, HS2)), vadd(hb, vmul(vadd(vmul(hA, -0.06), vmul(hu, -0.08)), HS2)), null); }
    // the ears: tall ringed horns, their beads lit as it sings (their roots carried out with the larger head)
    for (const E0 of J.ears) { const sh = vmul(vsub(E0.root, J.hb), 0.3), E = { side: E0.side, root: vadd(E0.root, sh), mid: vadd(E0.mid, sh), tip: vadd(E0.tip, sh) }, s = E.side > 0 ? 'L' : 'R', a = vadd(E.root, vmul(hu, -whip * HSC)), q1 = lerp3(a, E.mid, 0.5), q2 = lerp3(E.mid, E.tip, 0.5), rr = 0.21 * SC;
      seg('ear0' + s, a, q1, rr, rr * 0.7); seg('ear1' + s, q1, E.mid, rr * 0.82, rr * 0.6); seg('ear2' + s, E.mid, q2, rr * 0.62, rr * 0.45); seg('ear3' + s, q2, E.tip, rr * 0.45, rr * 0.3); ball('eb' + s, E.tip, 0.07 * SC);
      const ek = cl(M.ear || 0) * (1 - dead); if (ek > 0.3) halo.push([P(E.tip), 0.7, COL.CORAL_HI, 0.3 * ek]); }
    // the wings: arm, wrist, thumb, fingers (the weight: tips trailing up as it falls, slapping down on a landing and rebounding)
    const WM = ME['wing' + L]; let furlMax = 0;
    J.wings.forEach((w0, wi) => { const s = w0.side > 0 ? 'L' : 'R', tipK = k => (k === 0 ? 0.55 : k === 1 ? 0.75 : 0.95), w = { S: w0.S, E: w0.E, Wr: w0.Wr, Tr: w0.Tr, flank: w0.flank, F: w0.F.map((f, k) => vadd(f, [0, 0, (0.75 * MO.fall - 0.35 * bounce) * tipK(k) * SC])) };
      const fw = 0.6 + 0.4 * cl(vlen(vsub(w.F[0], w.F[2])) / 2.2), furl = cl((1 - fw) / 0.4); furlMax = Math.max(furlMax, furl);
      seg('arm' + s, w.S, w.E, 0.16 * SC, 0.12 * SC); seg('fore' + s, w.E, w.Wr, 0.105 * SC, 0.075 * SC); seg('ap' + s, lerp3(w.S, w.E, 0.3), lerp3(w.S, w.E, 0.82), 0.175 * SC, 0.15 * SC);
      let nW = vcross(vsub(w.E, w.S), vsub(w.Wr, w.E)); nW = vlen(nW) > 1e-6 ? vnrm(nW) : [0, 0, 1]; if (nW[2] < 0) nW = vmul(nW, -1);
      const gput = (nm, p, ax, r, th) => { const e1 = vnrm(vcross(ax, Math.abs(ax[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])); put(nm, M3(ax, e1, vcross(ax, e1)), p, [th, r, r]); };
      gput('elb' + s, w.E, nW, 0.15 * SC, 0.09 * SC); gput('wr' + s, w.Wr, nW, 0.17 * SC, 0.1 * SC);
      const td = vnrm(vsub(w.Wr, w.E)), th1 = vadd(vadd(w.Wr, vmul(td, 0.2 * SC)), vmul(J.D, 0.06 * SC)), th2 = vadd(vadd(th1, vmul(td, 0.12 * SC)), vmul(J.D, -0.12 * SC)); seg('th' + s, w.Wr, th1, 0.05 * SC); seg('tc' + s, th1, th2, 0.045 * SC);
      const kn = w.F.map((f, i) => vadd(lerp3(w.Wr, f, 0.44), vmul(vsub(w.F[Math.min(2, i + 1)], f), 0.035)));
      w.F.forEach((f, i) => { seg('fa' + i + s, w.Wr, kn[i], 0.065 * SC * fw, 0.05 * SC * fw); seg('fb' + i + s, kn[i], f, 0.05 * SC * fw); ball('fk' + i + s, kn[i], 0.075 * SC);
        const dW = vsub(kn[i], w.Wr), pA = vadd(vadd(w.Wr, vmul(dW, 0.1)), vmul(nW, 0.085 * SC)), pB = vadd(vadd(w.Wr, vmul(dW, 0.88)), vmul(nW, 0.06 * SC)), pd = vsub(pB, pA), pl = vlen(pd);
        if (pl > 0.05) { const pu = vmul(pd, 1 / pl); seg('pi' + i + s, pA, vadd(pA, vmul(pu, pl * 0.55)), 0.036 * SC * fw); seg('pj' + i + s, vadd(pA, vmul(pu, pl * 0.45)), pB, 0.019 * SC * fw); } else { hideS('pi' + i + s); hideS('pj' + i + s); } });
      // the membranes: along a finger bone (wrist, knuckle, tip) at v
      const bone = (i, v) => v < 0.44 ? lerp3(w.Wr, kn[i], v / 0.44) : lerp3(kn[i], w.F[i], (v - 0.44) / 0.56);
      const sagOf = (a, b) => { const d = vlen(vsub(a, b)), open = 1.35 * SC; return cl(1 - d / open) * (0.55 + 0.45 * (1 - J.gl)) * 0.5 * SC; };
      for (let pn = 0; pn < 2; pn++) { const sg = sagOf(w.F[pn], w.F[pn + 1]) * (1 - 0.6 * MO.fall);
        C3.pset(WM, wi * 3 + pn, (i, j) => { const u = i / C.wu, v = j / C.wv, vs = v * (1 - 0.2 * Math.sin(Math.PI * u) * sm((v - 0.6) / 0.4)), p = lerp3(bone(pn, vs), bone(pn + 1, vs), u); return P(vadd(p, vmul(DOWN, sg * Math.sin(Math.PI * u) * Math.sin(Math.PI * Math.min(1, v * 1.1)) * (0.4 + 0.6 * v)))); }); }
      // the inner panel (a Coons patch): the last finger, its free trailing edge to the flank, the body from the flank to the shoulder, the arm back to the wrist
      { const cb = u => bone(2, u), cl0 = v => v < 0.5 ? lerp3(w.Wr, w.E, v * 2) : lerp3(w.E, w.S, (v - 0.5) * 2), ct = u => u < 0.5 ? lerp3(w.S, w.flank, u * 2) : lerp3(w.flank, w.Tr, (u - 0.5) * 2), ctr = lerp3(lerp3(w.Wr, w.Tr, 0.5), w.flank, 0.4);
        const cr = v => vadd(lerp3(w.F[2], w.Tr, v), vmul(vsub(ctr, lerp3(w.F[2], w.Tr, 0.5)), 0.3 * Math.sin(Math.PI * v))), P00 = w.Wr, P10 = w.F[2], P01 = w.S, P11 = w.Tr, sg = sagOf(w.F[2], w.Tr) * 0.8 * (1 - 0.6 * MO.fall);
        C3.pset(WM, wi * 3 + 2, (i, j) => { const u = i / C.wu, v = j / C.wv, a = cb(u), b = ct(u), c = cl0(v), d = cr(v);
          const p = [0, 1, 2].map(k => (1 - v) * a[k] + v * b[k] + (1 - u) * c[k] + u * d[k] - ((1 - u) * (1 - v) * P00[k] + u * (1 - v) * P10[k] + (1 - u) * v * P01[k] + u * v * P11[k]));
          return P(vadd(p, vmul(DOWN, sg * Math.sin(Math.PI * u) * Math.sin(Math.PI * v)))); }); } });
    C3.pdone(WM); items.push({ mesh: WM, o: [-ox, -oy, 0], glow: 0, glow2: fl2 * 0.4, spill: furlMax, fx: dead, outline: true });
    // the legs and their hooked claws (gripping the arch overhead while it hangs)
    for (const Lg of J.legs) { const s = Lg.side > 0 ? 'L' : 'R'; seg('lt' + s, Lg.hip, Lg.knee, 0.1 * SC, 0.08 * SC); seg('ls' + s, Lg.knee, Lg.foot, 0.055 * SC, 0.045 * SC);
      { let ax = vcross(vsub(Lg.knee, Lg.hip), vsub(Lg.foot, Lg.knee)); ax = vlen(ax) > 1e-6 ? vnrm(ax) : [1, 0, 0]; const e1 = vnrm(vcross(ax, Math.abs(ax[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])); put('lk' + s, M3(ax, e1, vcross(ax, e1)), Lg.knee, [0.07 * SC, 0.1 * SC, 0.1 * SC]); ball('ft' + s, Lg.foot, 0.065 * SC); }
      const d = vnrm(vsub(Lg.foot, Lg.knee)), up = J.gl < 0.5 ? -1 : 1, side = vnrm(vcross(d, J.D)); for (let c = 0; c < 3; c++) { const a = vadd(Lg.foot, vmul(side, (c - 1) * 0.05 * SC)), b = vadd(vadd(a, vmul(d, 0.14 * SC)), vadd(vmul(J.D, up * 0.1 * SC), vmul(side, (c - 1) * 0.05 * SC))); seg('cl' + c + s, a, b, 0.03 * SC); } }
    S3.gdone(GR); items.push({ mesh: GR, kind: 2, glow: cl((ik - 0.5) / 0.4) * (0.8 + 0.4 * (M.pulse || 0)), glow2: fl2 * 0.5, fx: dead, wear: 0.5 });
    // the throat sac: a pouch the length of the neck's underside, swelling from slack folds into a taut globe
    { const SK = ME['sac' + L], T0 = J.W(1.0, 0, -0.24), T1 = J.P(0.3, 0, -0.17), ax = vsub(T1, T0), len = vlen(ax) || 1e-3, nA = vmul(ax, 1 / len), dv = vmul(J.D, -1), V = vnrm(vsub(dv, vmul(nA, vdot(dv, nA)))), Lr = vnrm(vcross(V, nA));
      const k = cl(ik, 0, 1.15), slack = Math.pow(1 - cl(k), 1.4), aA = vlen(J.sac.ax[0]) * SC * 1.25, aL = vlen(J.sac.ax[1]) * SC, aV = vlen(J.sac.ax[2]) * SC, cS = J.sac.c, tc = cl(vdot(vsub(cS, T0), nA) / len, 0.15, 0.85), offV = vdot(vsub(cS, lerp3(T0, T1, tc)), V), nr = 0.14 * SC;
      C3.pset(SK, 0, (i, j) => { const t = i / C.su, th = j / C.sv * TAU, d = (t - tc) * len, e = Math.sqrt(Math.max(0, 1 - (d / aA) * (d / aA))), ends = Math.sin(Math.PI * t), base = lerp3(T0, T1, t);
        const fold = 1 - slack * 0.16 * (0.5 + 0.5 * Math.cos(t * TAU * 5 + 0.4)) - slack * 0.05 * Math.sin(th * 9 + t * 3), rL = Math.max(nr * 0.8 * Math.pow(ends, 0.4), aL * e * k + nr * 0.95 * (1 - k) * Math.pow(ends, 0.5)) * fold, rV0 = Math.max(nr * 0.7 * Math.pow(ends, 0.4), aV * e * k + nr * 1.1 * (1 - k) * Math.pow(ends, 0.5)) * fold;
        const sn = Math.sin(th), rV = sn >= 0 ? rV0 : Math.min(rV0, nr * 0.75) , cOff = offV * Math.pow(e, 0.6) * k + nr * 0.5 * (1 - k) * ends;
        let p = vadd(vadd(base, vmul(V, cOff)), vadd(vmul(Lr, Math.cos(th) * rL), vmul(V, sn * rV)));
        p = vadd(p, vmul(DOWN, slack * 0.16 * SC * ends * (0.5 + 0.5 * sn))); return P(p); }, true);
      // (v482 KB rebuild: the cables: from sockets on the breast into the sac's skin, bowed out, ferrules at their ends)
      { const su = C.su, sv = C.sv, gp = (i, j) => { const o = (j * (su + 1) + i) * 3; return [SK.pos[o], SK.pos[o + 1], SK.pos[o + 2]]; }, ends = [[0.13, -0.28, 0.24, 0.12], [-0.13, -0.28, 0.24, 0.38], [0.26, -0.18, 0.32, 0.62], [-0.26, -0.18, 0.32, 0.88]];
        ends.forEach(([vv, ww, tt2, jj], k) => { const S0 = P(J.W(0.93, vv, ww)), E0 = gp(Math.round(su * tt2), Math.round(sv * jj) % sv), mid = vadd(vadd(lerp3(S0, E0, 0.5), vmul(V, 0.1 * SC)), vmul(DOWN, 0.04 * SC)), rc = 0.03 * SC;
          C3.ptube(SK, 1 + k, [S0, lerp3(S0, mid, 0.6), mid, lerp3(mid, E0, 0.6), E0], u => rc * (1 + 0.35 * Math.exp(-Math.pow((u - 0.96) / 0.04, 2)) + 0.3 * Math.exp(-Math.pow(u / 0.04, 2)))); }); }
      C3.pdone(SK); const glow = cl((k - 0.55) / 0.4) * (0.75 + 0.3 * (M.pulse || 0) + hit * 0.5 + 0.1 * Math.sin(bt * 6)) * (1 - dead);
      items.push({ mesh: SK, o: [-ox, -oy, 0], glow, glow2: fl2 * 0.4 + hit * 0.4, spill: k, fx: dead, outline: true });
      if (glow > 0.02) halo.push([P(cS), 2.2 + k * 1.3, COL.CORAL_HI, 0.5 * glow], [P(cS), 0.9 + 0.3 * k, COL.HOT, 0.26 * glow]);
      if (ik > 0.3 && !dead) { const mo = P(vadd(hb, vmul(hA, 0.45 * HS2))); halo.push([mo, 0.8, COL.CORAL_HI, 0.25 * cl((ik - 0.3) / 0.5)]); } }   /* (the gaping mouth lit from the throat) */
    INFO.lod = L; return { items, halo, occ, J, MO, im }; }

  function draw(c, FX, m, X, Y0, T, t) { if (!gpu()) return false; const M = FX.mem || {}; let R;
    try { const t0 = nowMs(); R = pose(FX, m, { flash: m.flash > 0 }); INFO.poseMs = +(INFO.poseMs * 0.9 + (nowMs() - t0) * 0.1).toFixed(2); } catch (e) { G.fail(); if (typeof console !== 'undefined') console.warn('Veyra: pose', e); return false; }
    let ok = false; try { ok = MN.draw(c, X, Y0, T, R.items, { light: 'bridge', t: M.bt || t, flash: 0, occ: R.occ, outlineCol: [0.04, 0.015, 0.035], ink: 1.45 }, G, INFO); } catch (e) { G.fail(); if (typeof console !== 'undefined') console.warn('Veyra: draw', e); }
    if (ok) { for (const h of R.halo) C3.halo(c, X + (h[0][0] - m.x) * T, Y0 + (h[0][1] - m.y - h[0][2]) * T, h[1] * T, h[2], h[3]); draw.last = R; }
    return ok; }

  /* ---------- on the floor: its shadow, the landing scars, the throat's light, the sung lanes' SAFE wash, the next wedge's shelter ---------- */
  function ground(Q, FX, t, T) { const M = FX.mem, m = FX.m; if (!M || !M.stat || !m || !M.mod) return 0; const sx = FX.sx, sy = FX.sy, mod = M.mod, PL = mod.platform; let n = 0;
    { const J = M.J; if (J && !m.dead) { const gz = J.O[2], sp = 0.6 + J.s * 1.9, a = 0.4 / (1 + gz * 0.25); Q.sshadow(sx(m.x), sy(m.y) + T * 0.15, T * sp * 1.25, T * (0.55 + J.s * 0.25) * 1.25, a, '#0E060C'); n++; } }
    for (const k of M.marks) { const a = cl((k.life - k.t) / 1.5) * cl(k.t / 0.08); if (a < 0.01) continue; const r = (k.big ? 3.2 : 2.2) * T; C3.rect(Q, sx(k.x), sy(k.y) - r * 0.45, Math.PI / 2, r * 0.9, r * 1.6, '#3A2234', 1, 2, (k.x * 7.3 + k.y) % 40, a); n++; }
    const J = M.J; if (J && (M.inf || 0) > 0.4 && !M.end) { const s = J.sac.c, r = T * (1.6 + J.sac.k * 1.6); Q.glow(sx(s[0]), sy(s[1]) + T * 0.2, r, COL.CORAL, 0.28 * (M.inf || 0), 0.5); n++; }
    const P = M.P; if (!P) return n; const next = P.steps.find(s => !s.done), last = P.steps.filter(q => q.done).pop();
    P.steps.filter(s => s.done).forEach(s => { const h = mod.horns[s.i], X0 = sx((h.lane.x0 + h.lane.x1) / 2); C3.rect(Q, X0, sy(PL.y0), Math.PI / 2, (PL.y1 - PL.y0) * T, (h.lane.x1 - h.lane.x0) * T - 6, COL.SAFE, s === last ? 1 : 0.7, 0, s.i * 7, 0); n++; });
    if (next) { const w = mod.wedges[next.i]; if (w) { C3.rect(Q, sx(w.x), sy(w.y + 1.0), Math.PI / 2, 7 * T, 2.9 * T, COL.SAFE, 1, 1, next.i, 0.5 + 0.5 * Math.sin(t * 8)); n++; } }
    return n; }
  function overlay(c, FX, t, T) { const M = FX.mem, m = FX.m; if (!M || !M.stat || !m || !M.mod) return false; if (!G.on() || !RIG() || !A.fg()) return false;
    C3.lay(c, 'veyra', 'g', FX, t, T, ground); RIG().overLabels(c, FX, t, T, true); return true; }

  /* ---------- in the air: the waves of song down the lanes and from the throat, the landing's draining ring ---------- */
  function air(Q, FX, t, T) { const M = FX.mem, m = FX.m; if (!M || !M.stat || !m || !M.mod) return 0; const sx = FX.sx, sy = FX.sy, mod = M.mod, PL = mod.platform; let n = 0;
    for (const w of M.waves) { const u = cl(w.t / (w.big ? 1.2 : 0.8));
      if (w.horn != null) { const h = mod.horns[w.horn], X = sx(h.x), y = PL.y0 + u * (PL.y1 - PL.y0), Y0 = sy(y), hw = (h.lane.x1 - h.lane.x0) / 2 * T * 0.95; for (let k = 0; k < 3; k++) { const yy = Y0 - k * T * 1.2, a = (1 - u) * (0.6 - k * 0.15); Q.rbeam(X - hw, yy, X + hw, yy, T * (0.9 - k * 0.2), k ? COL.CORAL_HI : COL.HOT, a, 1, 0.3); n++; } }
      else { const X = sx(w.x), Y0 = sy(w.y) - w.z * T; for (let k = 0; k < 3; k++) { const r = T * (0.6 + u * 5 - k * 0.8); if (r <= 0) continue; Q.ring(X, Y0, r, COL.CORAL_HI, (1 - u) * 0.55, T * 0.18); n++; } } }
    if (m.stunT > 0 && M.stunKind === 'land' && !m.dead && M.J) { M.kbLand = Math.max(M.kbLand || 0, m.stunT); const top = sy(m.y) - (M.J.O[2] + 1.6) * T; C3.ringLeft(Q, sx(m.x), top, T * 0.9, m.stunT / M.kbLand, COL.HOT, 0.9); n++; } else M.kbLand = 0;
    return n; }
  function drawFx(c, FX, T, t) { const M = FX.mem, m = FX.m; if (!m || !M || !M.stat || !M.mod) return false; if (!G.on() || !RIG() || !A.fg()) return false;
    if (m.dead && M.end && !draw(c, FX, m, FX.sx(m.x), FX.sy(m.y), T, t)) return false;
    C3.lay(c, 'veyra', 'o', FX, t, T, air); RIG().airLabels(c, FX, T, t, true); return true; }
  function preload(Pp) { if (!Pp || !Pp.gl) return []; return [() => { if (G.on() && RIG()) set(MN.lod()); }]; }
  const info = () => MN.info(G, INFO);
  return { G, gpu, draw, overlay, drawFx, preload, info, get kit() { return A; } };
})();
