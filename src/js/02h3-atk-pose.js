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
/* v610 AB: (the user: "it currently just looks like one of their arms is pointing forward, it would be good if they move both
   hands, interchanging, left right left right as if they're commanding the weapons with their hands, and maybe do a little jump
   (50 percent lower than a normal jump) on the final attack as if they're charging up for the final attack")
   Both hands, alternating: each committed normal is commanded by the other hand from the last (S.hand: +1 the picture's right arm,
   -1 its left; a fresh attack starts with the hand on the target's side). The commanding hand cocks back a touch (wu s) and
   thrusts out (thT s, an overshoot that settles: easeOutBack) to its aim: the hand on the target's side points along the aim, the
   far hand thrusts out and up on its own side (the arms grow from behind the body: one cannot cross it); the other hand draws
   back to the chest (-26 deg, eased out over drT s) ready for the next. Fast attackers swing shorter arcs (the drawn-back hand
   stops part way) and smaller overshoots. The body leans toward the commanding hand (eased: it rocks with each swap) and kicks
   back on release; ordinary wings flare on the commanding hand's side. Armless pets: the rock left / right is wider (no arms).
   finisher(): the weapon combo's last hit (or every 4th normal of a chain without a weapon): both hands rise together overhead
   (raise deg), then thrust forward together at the hit (finTh s after the shot: the weapon's contact time, near the hop's top),
   with a charge-up hop drawn only (hz tiles, the drawing's lift; sq the squash: crouch, stretch, land) to half the normal jump's
   height; o.hop false (a move that already moves the pet: the Anklets' shooting star, a jump in progress): the hands only.
   Reduced motion: the face and the alternating hands (part way), no hop, no two-handed finisher, no lean, kick or flare. */

const ATK_POSE = (() => {
  const D2R = Math.PI / 180, cl = (v, a, b) => v < a ? a : v > b ? b : v;
  const CFG = { holdK: 1.25, holdMin: 0.16, holdAdd: 0.1, faceAdd: 0.35, upTau: 0.03, downTau: 0.1, downTauK: 0.2, blockTau: 0.045, snap: 0.85,
    aimMin: -72, aimMax: 52, brace: -26, braceKick: -8, armKick: 10, lean: 0.1, leanArmless: 0.15, leanTau: 0.05, recoil: 0.075, wingFl: 14, wingAmp: 6, rmArm: 0.45,
    farUp: 32, farTh: 0.4, farMax: 140, windup: 14, wuMax: 0.035, wuK: 0.15, thMin: 0.06, thMax: 0.12, thK: 0.3, drMin: 0.08, drMax: 0.16, drK: 0.4, over: 1.7, short: 0.45,
    chainN: 4, raise: 150, finTau: 0.12, hopK: 0.5, hopTc: 0.08, hopUp: 0.2, hopDn: 0.2, hopLand: 0.12, sqCrouch: 0.32, sqTake: -0.22, sqFall: -0.08, sqLand: 0.3, finLean: 0.12, finBack: -0.05 };
  const HAND0 = [-4, 13, 8];
  function rec() { return { last: -99, iv: 0.3, n: 0, seen: 0, ax: 1, ay: 0, tgt: null, chain: 0, k0: 1, w: 0, t: null, side: 1, kick: 0, lean: 0, aimDeg: 0, braceDeg: CFG.brace,
    armL: 0, armR: 0, wPose: 0, face: false, wingFl: 0, wingAs: 0, wingAmp: 0, a0: 73, rm: false, mx: 0, my: 0, lx: 1, ly: 0, armed: true,
    hand: 1, cn: 0, fx0: 1, fL: 0, fR: 0, wu: 0.03, thT: 0.09, drT: 0.12, ov: CFG.over, sh: 0,
    fin: false, finT0: -99, finTh: 0.28, finHop: false, finN: 0, finH: 0.5, keep: false, hopOn: false, hopT0: -99, hz: 0, sq: 0, fins: 0, hops: 0 }; }
  function reset(S) { if (!S) return; S.last = -99; S.w = 0; S.t = null; S.tgt = null; S.kick = 0; S.lean = 0; S.wPose = 0; S.face = false; S.wingFl = 0; S.wingAs = 0; S.wingAmp = 0; S.chain = 0; S.seen = S.n;
    S.cn = 0; S.fin = false; S.finT0 = -99; S.finHop = false; S.keep = false; S.hopOn = false; S.hz = 0; S.sq = 0; S.armL = S.armR = 0; S.fL = S.fR = 0; }
  const holdOf = iv => Math.max(CFG.holdMin, CFG.holdK * iv) + CFG.holdAdd;
  const finDur = S => CFG.hopTc + CFG.hopUp + CFG.hopDn + CFG.hopLand;
  // (the pose's hold after the last shot: a finisher's lasts through its hop and thrust)
  const holdNow = S => S.fin ? Math.max(holdOf(S.iv), (S.finT0 - S.last) + Math.max(finDur(S), S.finTh + 0.3) + 0.1) : holdOf(S.iv);
  // (the hand's rest direction from its shoulder, for an arm kind: the mirrored (right) arm's angle on screen, deg; 90 = straight down)
  function restDeg(f) { const H = (typeof ARM_HAND !== 'undefined' && f && f.arms && ARM_HAND[f.arms.t]) || HAND0; return Math.atan2(H[1], Math.abs(H[0])) / D2R; }
  const armed = f => !!(f && f.arms && f.arms.t && f.arms.t !== 'none');
  // the aim arm's angle for a local aim (lx, ly: the target's direction in the pet's own picture, x toward its right)
  function aimOf(S, lx, ly) { const th = cl(Math.atan2(ly, Math.abs(lx) + 1e-6) / D2R, CFG.aimMin, CFG.aimMax); return S.a0 - th; }
  // the far hand's thrust: out and up on its own side, following the aim's height a little
  function farOf(S, lx, ly) { const th = cl(Math.atan2(ly, Math.abs(lx) + 1e-6) / D2R, CFG.aimMin, CFG.aimMax); return Math.min(CFG.farMax, S.a0 - th * CFG.farTh + CFG.farUp); }
  /* the commanding hand's aim for a shot (side +1: the picture's right arm) and its angle, for (ax, ay) seen with facing fx; out reused */
  function cmdAim(out, S, fx, ax, ay) { const lx = ax * (fx < 0 ? -1 : 1), near = Math.abs(lx) > 0.2 ? (lx >= 0 ? 1 : -1) : S.side;
    const side = S.fin && S.keep ? near : S.hand; out.side = side; out.deg = side === near ? aimOf(S, lx, ay) : farOf(S, lx, ay); return out; }
  const eob = (u, c1) => { const v = u - 1; return 1 + (c1 + 1) * v * v * v + c1 * v * v; };   // (easeOutBack: past the end, then back)
  const eoc = u => 1 - (1 - u) * (1 - u) * (1 - u);
  // one arm's angle at dt after the shot: from f, cocked back by `back` over wu s, then to `to` over du s (c1: the overshoot)
  function armAt(f, to, dt, wu, du, back, c1) {
    if (dt <= 0) return f; if (wu > 0 && dt < wu) return f - back * Math.sin(dt / wu * Math.PI / 2);
    const u = (dt - wu) / du, s = f - back; if (u >= 1) return to; return s + (to - s) * (c1 > 0 ? eob(u, c1) : eoc(u));
  }
  /* a committed normal attack: t the game clock, iv the attack's live interval, (ax, ay) the aim's direction (world = screen),
     tgt the monster aimed at (or null), f the pet's form (the arm kind's rest angle), fx the facing (+1 right) */
  function fire(S, t, iv, ax, ay, tgt, f, fx) {
    iv = cl(+iv || 0.3, 0.06, 1.2);
    const gap = t - S.last, chained = gap < holdNow(S);
    S.chain = chained ? 1 : 0;
    S.cn = gap <= Math.max(1.5, 2.5 * S.iv) ? S.cn + 1 : 1;   // (the chain's count: the weapons' idle reset rule)
    // the hands: a fresh attack starts with the hand on the target's side, then they take turns
    const fx1 = fx < 0 ? -1 : 1, lx = ax * fx1, near = Math.abs(lx) > 0.2 ? (lx >= 0 ? 1 : -1) : S.side;
    // (a finisher's two-handed thrust is not cut short by the shots that follow it inside its window)
    S.keep = S.fin && t < S.finT0 + S.finTh + CFG.finTau && !S.rm;
    if (!S.keep) {
      S.fin = false;
      S.hand = chained && S.n > 0 ? -S.hand : near;
      const w = S.w; S.fL = S.armL * w; S.fR = S.armR * w;   // (from where the arms are drawn now: the pose blended from the walk's swing, ~0)
    } else S.hand = -S.hand;
    S.last = t; S.iv = iv; S.ax = ax; S.ay = ay; S.tgt = tgt || null; S.n++; S.fx0 = fx1;
    S.k0 = (S.chain ? 0.6 : 1) * cl(iv / 0.3, 0.45, 1); if (f) { S.a0 = restDeg(f); S.armed = armed(f); }
    // timing from the interval: a quick cock, a sharp thrust, the other hand drawn back; fast attackers: shorter arcs, less overshoot
    S.wu = Math.min(CFG.wuMax, CFG.wuK * iv); S.thT = cl(CFG.thK * iv, CFG.thMin, CFG.thMax); S.drT = cl(CFG.drK * iv, CFG.drMin, CFG.drMax);
    S.sh = cl((0.3 - iv) / 0.2, 0, 1) * CFG.short; S.ov = CFG.over * (1 - 0.6 * S.sh / CFG.short);
  }
  /* the combo's final hit (told after fire, the same clock): o.hop (the charge-up hop is drawn; false: the hands only), o.th (the
     weapon's contact, s after the shot: the two-handed thrust), o.jumpH (the normal jump's height, tiles) */
  function finisher(S, t, o) {
    o = o || {}; if (o.rm || S.rm) return;
    S.fin = true; S.finT0 = t; S.keep = true; S.fins++; S.finN = S.n;
    S.finHop = o.hop !== false; S.finH = CFG.hopK * (o.jumpH > 0 ? o.jumpH : 1);
    if (S.finHop) { S.hopOn = true; S.hopT0 = t; S.hops++; }   // (the hop runs to its landing whatever shots follow)
    const tc = CFG.hopTc, th = o.th > 0 ? o.th : tc + CFG.hopUp;
    S.finTh = S.finHop ? cl(th, tc + 0.12, tc + CFG.hopUp + 0.04) : cl(th, 0.1, 1.0);   // (on the hop: at the weapon's contact, kept near the top)
    S.fL = S.armL * S.w; S.fR = S.armR * S.w; S.w = Math.max(S.w, CFG.snap);
  }
  /* the pose at clock t. fx: +1 drawn as is, -1 mirrored (the pet faces left); (mx, my) the pet's place (a live target is
     followed while the pose holds); block: another move's own pose is on; rm: reduced motion */
  function step(S, t, fx, mx, my, block, rm) {
    const dt = S.t == null ? 0 : cl(t - S.t, 0, 0.1); S.t = t; S.rm = !!rm;
    const since = t - S.last, hold = holdNow(S), on = since >= 0 && since < hold;
    // the aim: toward the live target while it lives, else the shot's direction
    let dx = S.ax, dy = S.ay; const T = S.tgt; if (T && !T.dead && since < hold + 0.3) { const ex = T.x - mx, ey = T.y - my, d = Math.hypot(ex, ey); if (d > 0.05) { dx = ex / d; dy = ey / d; } }
    const lx = dx * (fx < 0 ? -1 : 1), ly = dy; S.lx = lx; S.ly = ly;
    if (Math.abs(lx) > 0.2 || S.n !== S.seen) S.side = lx >= 0 ? 1 : -1;   // (the target's side in the picture; straight up or down: kept)
    const want = block ? 0 : on ? 1 : 0;
    if (S.n !== S.seen) { S.seen = S.n; if (!block && !rm) S.w = Math.max(S.w, CFG.snap); }   // (the shot leaves now: the hand is on its way on its first frame)
    const tau = block ? CFG.blockTau : want > S.w ? (rm ? 0.12 : CFG.upTau) : CFG.downTau + CFG.downTauK * S.iv;
    S.w += (want - S.w) * (dt > 0 ? 1 - Math.exp(-dt / tau) : 0); if (S.w < 1e-3) S.w = 0;
    const kt = cl(S.iv * 0.3, 0.035, 0.09), aimN = aimOf(S, lx, ly), aimF = farOf(S, lx, ly);
    const fin = S.fin && !rm && !block, ft = t - S.finT0;   // (S.fin stays until the next shot or a reset: the arms ease out of its pose)
    if (fin) {
      // the finisher: both hands up together, then both thrust forward at the hit
      const tR = Math.min(0.14, S.finTh * 0.7), up = CFG.raise, kf = ft >= S.finTh ? S.k0 * Math.exp(-(ft - S.finTh) / Math.max(kt, 0.07)) : 0;
      S.kick = kf;
      const a = ft < S.finTh ? armAt(S.fL, up, ft, 0, tR, 0, 0) : armAt(up, aimN, ft - S.finTh, 0, 0.09, 0, CFG.over);
      const b = ft < S.finTh ? armAt(S.fR, up, ft, 0, tR, 0, 0) : a;
      S.armL = a + (ft < S.finTh ? 0 : CFG.armKick * kf); S.armR = b + (ft < S.finTh ? 0 : CFG.armKick * kf);
      S.aimDeg = aimN; S.braceDeg = aimN;
    } else {
      S.kick = rm || block || since < 0 ? 0 : S.k0 * Math.exp(-since / kt);
      const to = S.hand === S.side ? aimN : aimF, br = CFG.brace + (to - CFG.brace) * S.sh;
      const c = armAt(S.hand > 0 ? S.fR : S.fL, to, since, S.wu, S.thT, CFG.windup * (1 - S.sh), S.ov) + CFG.armKick * S.kick;
      const o = armAt(S.hand > 0 ? S.fL : S.fR, br, since, 0, S.drT, 0, 0) + CFG.braceKick * S.kick;
      if (S.hand > 0) { S.armR = c; S.armL = o; } else { S.armL = c; S.armR = o; }
      S.aimDeg = to; S.braceDeg = br;
    }
    S.wPose = rm ? S.w * CFG.rmArm : S.w;
    // the lean: toward the commanding hand (it rocks with each swap), kicked back on release; a finisher leans back, then in
    const ss = (fin ? S.side : S.hand) * (fx < 0 ? -1 : 1), amp = S.armed ? CFG.lean : CFG.leanArmless;
    const lt = rm || block ? 0 : fin ? ss * S.w * (ft < S.finTh ? CFG.finBack : CFG.finLean - CFG.recoil * S.kick) : ss * S.w * (amp - CFG.recoil * S.kick);
    S.lean = block || rm ? (rm ? 0 : S.lean * (dt > 0 ? Math.exp(-dt / CFG.blockTau) : 1)) : S.lean + (lt - S.lean) * (dt > 0 ? 1 - Math.exp(-dt / CFG.leanTau) : 0);
    // wings: the commanding hand's side flares (wingAs: + the picture's left wing, - its right); a finisher flares both
    const flr = rm ? 0 : CFG.wingFl * S.kick; S.wingFl = fin ? flr : flr * 0.5; S.wingAs = fin ? 0 : -S.hand * flr * 0.5; S.wingAmp = rm ? 0 : CFG.wingAmp * S.w;
    // the charge-up hop (drawn only: hz tiles up, sq the squash)
    let hz = 0, sq = 0;
    if (S.hopOn && (block || rm)) S.hopOn = false;   // (another move took the pet: the hop is let go)
    const hopOn = S.hopOn;
    if (hopOn) { const ht = t - S.hopT0, tc = CFG.hopTc, tu = tc + CFG.hopUp, tl = tu + CFG.hopDn, H = S.finH;
      if (ht < tc) sq = CFG.sqCrouch * Math.sin(Math.max(0, ht) / tc * Math.PI / 2);
      else if (ht < tu) { const u = (ht - tc) / CFG.hopUp; hz = H * (1 - (1 - u) * (1 - u)); sq = CFG.sqTake * (1 - u); }
      else if (ht < tl) { const u = (ht - tu) / CFG.hopDn; hz = H * (1 - u * u); sq = CFG.sqFall * u; }
      else if (ht < tl + CFG.hopLand) sq = CFG.sqLand * (1 - (ht - tl) / CFG.hopLand);
      else S.hopOn = false; }
    if (hopOn) { S.hz = hz; S.sq = sq; } else if (S.hz || S.sq) { const k = dt > 0 ? Math.exp(-dt / CFG.blockTau) : 1; S.hz *= k; S.sq *= k; if (S.hz < 1e-3) S.hz = 0; if (Math.abs(S.sq) < 1e-3) S.sq = 0; }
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
  return { CFG, rec, reset, fire, finisher, step, paw, cmdAim, restDeg, armed, holdOf };
})();
if (typeof window !== 'undefined') window.ATK_POSE = ATK_POSE;
