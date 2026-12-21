/* ---------- v608 AA: the normal attack's pose and face (the user: "across all normal attacks across all pets, can we please
   add an attack animation as they attack? Maybe their arms moving and pointing and their expression change? Like in the
   concept arts") ----------
   One small record a fighting pet (rec), told of each committed normal attack (fire: the game clock, the attack's live
   interval, the aim and its target) and stepped by the drawing's clock (step: idempotent for one clock value, so the
   several drawings of one frame agree). What it gives the pet's drawing (both renderers read the same numbers):
     armL / armR (deg, the rig's own convention: each arm turned about its shoulder, + lifts it out and up from its side,
       the right one mirrored): the arm on the target's side points along the aim (the shot's own direction on screen),
       the other is pulled back and braced; wPose (0..1) how far the arms are taken from their walk / breath swing to that
       pose (the renderers blend, so the walk swing fades under it and comes back after);
     lean (rad, screen: + tips the top toward screen right): the body leans into the aim and kicks back a touch on release;
     kick (0..1) the release's recoil, decaying; wingFl (deg) a flare of ordinary wings on release, wingAmp (deg) a Legendary's
       beat a little wider while it aims;
     face (bool) the fierce face (angry lids, the shout) through the attack and a short hold after it.
   Timing from the attack's interval (iv, the live normalRate at the shot): the arm snaps to the aim on the shot (it is at 85 %
   on the first frame: the shot leaves at once and the paw is where it leaves from), holds while shots keep coming (an
   "aiming" pose with a small recoil each shot, not a fresh swing), then eases back about 0.1 + 0.2 iv s after the hold
   (hold = max(0.16, 1.25 iv) + 0.1 s after the last shot). Fast attackers get shorter holds and smaller kicks.
   block (the strong attacks', Ultimates', dodges', rides', spins', vehicles', Anima cinematics' own poses): the arms and lean
   ease out of the way at once; the face is the caller's (hurt and happy faces win over it there).
   Reduced motion: the expression stays, the arms only lift part way, no lean, no kick, no wing flare.
   paw(): where the pointing paw's tip is in the pet's picture units (the shot's visual muzzle; armless pets: the mouth).
   No allocation per frame: everything lives in the record. */
const ATK_POSE = (() => {
  const D2R = Math.PI / 180, cl = (v, a, b) => v < a ? a : v > b ? b : v;
  const CFG = { holdK: 1.25, holdMin: 0.16, holdAdd: 0.1, faceAdd: 0.35, upTau: 0.03, downTau: 0.1, downTauK: 0.2, blockTau: 0.045, snap: 0.85,
    aimMin: -72, aimMax: 52, brace: -10, braceKick: -10, armKick: 10, lean: 0.1, recoil: 0.075, wingFl: 14, wingAmp: 6, rmArm: 0.45 };
  const HAND0 = [-4, 13, 8];
  function rec() { return { last: -99, iv: 0.3, n: 0, seen: 0, ax: 1, ay: 0, tgt: null, chain: 0, k0: 1, w: 0, t: null, side: 1, kick: 0, lean: 0, aimDeg: 0, braceDeg: CFG.brace,
    armL: 0, armR: 0, wPose: 0, face: false, wingFl: 0, wingAmp: 0, a0: 73, rm: false, mx: 0, my: 0, lx: 1, ly: 0 }; }
  function reset(S) { if (!S) return; S.last = -99; S.w = 0; S.t = null; S.tgt = null; S.kick = 0; S.lean = 0; S.wPose = 0; S.face = false; S.wingFl = 0; S.wingAmp = 0; S.chain = 0; S.seen = S.n; }
  const holdOf = iv => Math.max(CFG.holdMin, CFG.holdK * iv) + CFG.holdAdd;
  // (the hand's rest direction from its shoulder, for an arm kind: the mirrored (right) arm's angle on screen, deg; 90 = straight down)
  function restDeg(f) { const H = (typeof ARM_HAND !== 'undefined' && f && f.arms && ARM_HAND[f.arms.t]) || HAND0; return Math.atan2(H[1], Math.abs(H[0])) / D2R; }
  const armed = f => !!(f && f.arms && f.arms.t && f.arms.t !== 'none');
  // the aim arm's angle for a local aim (lx, ly: the target's direction in the pet's own picture, x toward its right)
  function aimOf(S, lx, ly) { const th = cl(Math.atan2(ly, Math.abs(lx) + 1e-6) / D2R, CFG.aimMin, CFG.aimMax); return S.a0 - th; }
  /* a committed normal attack: t the game clock, iv the attack's live interval, (ax, ay) the aim's direction (world = screen),
     tgt the monster aimed at (or null), f the pet's form (the arm kind's rest angle) */
  function fire(S, t, iv, ax, ay, tgt, f) {
    iv = cl(+iv || 0.3, 0.06, 1.2);
    S.chain = t - S.last < holdOf(S.iv) ? 1 : 0; S.last = t; S.iv = iv; S.ax = ax; S.ay = ay; S.tgt = tgt || null; S.n++;
    S.k0 = (S.chain ? 0.6 : 1) * cl(iv / 0.3, 0.45, 1); if (f) S.a0 = restDeg(f);
  }
  /* the pose at clock t. fx: +1 drawn as is, -1 mirrored (the pet faces left); (mx, my) the pet's place (a live target is
     followed while the pose holds); block: another move's own pose is on; rm: reduced motion */
  function step(S, t, fx, mx, my, block, rm) {
    const dt = S.t == null ? 0 : cl(t - S.t, 0, 0.1); S.t = t; S.rm = !!rm;
    const since = t - S.last, hold = holdOf(S.iv), on = since >= 0 && since < hold;
    // the aim: toward the live target while it lives, else the shot's direction
    let dx = S.ax, dy = S.ay; const T = S.tgt; if (T && !T.dead && since < hold + 0.3) { const ex = T.x - mx, ey = T.y - my, d = Math.hypot(ex, ey); if (d > 0.05) { dx = ex / d; dy = ey / d; } }
    const lx = dx * (fx < 0 ? -1 : 1), ly = dy; S.lx = lx; S.ly = ly;
    if (Math.abs(lx) > 0.2 || S.n !== S.seen) S.side = lx >= 0 ? 1 : -1;   // (straight up or down: the arm already pointing keeps it)
    const want = block ? 0 : on ? 1 : 0;
    if (S.n !== S.seen) { S.seen = S.n; if (!block && !rm) S.w = Math.max(S.w, CFG.snap); }   // (the shot leaves now: the paw is there on its first frame)
    const tau = block ? CFG.blockTau : want > S.w ? (rm ? 0.12 : CFG.upTau) : CFG.downTau + CFG.downTauK * S.iv;
    S.w += (want - S.w) * (dt > 0 ? 1 - Math.exp(-dt / tau) : 0); if (S.w < 1e-3) S.w = 0;
    const kt = cl(S.iv * 0.3, 0.035, 0.09);
    S.kick = rm || block || since < 0 ? 0 : S.k0 * Math.exp(-since / kt);
    S.aimDeg = aimOf(S, lx, ly) + CFG.armKick * S.kick; S.braceDeg = CFG.brace + CFG.braceKick * S.kick;
    if (S.side > 0) { S.armR = S.aimDeg; S.armL = S.braceDeg; } else { S.armL = S.aimDeg; S.armR = S.braceDeg; }
    S.wPose = rm ? S.w * CFG.rmArm : S.w;
    const ss = S.side * (fx < 0 ? -1 : 1);   // (the aim's side on screen)
    S.lean = rm ? 0 : ss * S.w * (CFG.lean - CFG.recoil * S.kick);
    S.wingFl = rm ? 0 : CFG.wingFl * S.kick; S.wingAmp = rm ? 0 : CFG.wingAmp * S.w;
    S.face = since >= 0 && since < hold + CFG.faceAdd;
    return S;
  }
  /* where the aiming paw's tip is, in the pet's picture units (feet at 0, unmirrored), for the arm at deg on side (+1: the
     picture's right arm); armless pets (or a rig with no arm): the mouth. out: { x, y } (reused) */
  function paw(out, RG, f, deg, side) {
    const sc = (RG && RG.armSc) || 1;
    if (!armed(f) || !RG || !RG.armPv) { let my = -40; try { my = petGeom(f).my * sc; } catch (e) {} out.x = 0; out.y = my; return out; }
    const H = (typeof ARM_HAND !== 'undefined' && ARM_HAND[f.arms.t]) || HAND0; let s = 1; try { s = Math.min(1.05, f.arms.size || 1) * petGeom(f).k * sc; } catch (e) {}
    const hx = Math.abs(H[0]) * s, hy = H[1] * s, L = Math.hypot(hx, hy) || 1, tip = 1 + 0.5 * H[2] * s / L, a = (side > 0 ? -deg : deg) * D2R, c = Math.cos(a), sn = Math.sin(a);
    const vx = (side > 0 ? hx : -hx) * tip, vy = hy * tip;
    out.x = (side > 0 ? -RG.armPv[0] : RG.armPv[0]) + vx * c - vy * sn; out.y = RG.armPv[1] + vx * sn + vy * c; return out;
  }
  return { CFG, rec, reset, fire, step, paw, restDeg, armed, holdOf };
})();
if (typeof window !== 'undefined') window.ATK_POSE = ATK_POSE;
