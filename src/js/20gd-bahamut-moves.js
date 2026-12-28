/* ---------- (BH) Bahamut, The Thirteenth Anima, in a fight: flight, the mind, Scarlet Cross, Aether Bind, Eclipse Sweep, Starfall (Final Judgement is 20ge) ----------
   Summoned, Bahamut (02e key 'ophiuchus': Anima No. XIII, his registered element 'cosmic') fights through the Anima cycle (20g calls tick / fin /
   update and the draw hooks below). His body is the GPU model BAHA_GL (02fc), driven ONLY through the pose object S (a.bhS, every field filled
   every frame from SIMULATION time: hover, travel with bank, each attack's wind-up / contact / recovery, the arrival's unfolding, the ultimate's
   phases, the dismissal) and BAHA_GL's draw / anchor / bounds / warm / usable / release; until that model is there (or where the GPU cannot draw)
   a plain stand-in rig with the same anchors is drawn from the same pose, so every effect still leaves the right joint.
   The summon rules are the existing ones (20g): 30.0 s of active time from combat-ready (the arrival not counted), autonomous, the ultimate once
   as that time ends (Final Judgement, 6.0 s, 20ge), gone when its last frame is done. Each attack has its own readiness timer (the brief's
   cooldowns, in CFG: pacing data, as Leviathan's powers have); no attack is begun that could not finish inside the time left, so the ultimate's
   window is never eaten, and a committed hit (a crescent in flight, a lance already marked) still lands.
   DAMAGE: every blow's base number comes from BAHA_DMG.plan(form, the owner's attack) (20gg: each attack's full connection on one target =
   4 x the strongest other Anima's non-ultimate cast) and goes through the shared pipeline (20g hit -> 20b hitMon) once. Combat events and
   the pictures read the same simulation clock (A.t, game time: it pauses, slows and hit-stops with the game); hits never depend on a picture
   (BAHA_DMG.DIAG.noFx turns every effect and effect draw off: the hits stay the same).
     Scarlet Cross   1.8 s  a fast frontal attack: he banks and folds the two long gold blades forward in sequence; at 0.24 s a diagonal scarlet
                            crescent leaves through the target, at 0.46 s the opposing one. Each crescent is a blade edge travelling on the floor
                            plane, swept through its previous and current positions every step (no tunnelling at any frame rate); each hits an
                            enemy once for half the cast (an enemy caught by one takes half); the bright crossing adds no third hit.
     Aether Bind     7 s    at 0.20 s the eight dorsal tendrils fan toward up to eight distinct targets, wrap them at 0.45 s, pull the eligible
                            ones toward a walkable centre over 0.55 s (bosses, the still, the protected are held where they stand: the game's
                            own displacement rule; walls and arena edges through the game's mover), tighten at 1.00 s: one full damage event per
                            tethered enemy. Spare tendrils coil a lone target (a look, no extra hit). Every tether is let go on the snap or a cancel.
     Eclipse Sweep   5 s    close defence: the tail drawn in, a shoulder dropped, a full circle from 0.30 to 0.85 s; the swept floor sector of
                            the tail and its wave resolves the whole cast once per enemy as the front crosses it (a set per cast: nothing at the
                            rotation's seam, nothing per tail segment); the tip overshoots, then the tail finds its S again.
     Starfall        8 s    six gold sigils, one per wing; the impact circles are marked (and locked) at 0.30 s, the lances strike at 0.70 s and
                            every 0.12 s; each carries one sixth of the cast (whole shares that sum exactly). A pack: the six circles overlap
                            at the chosen centre; a boss or a lone target: all six on it. A target that leaves a marked circle escapes that lance.
   The mind: a scattered pack -> Bind (up to 8), then Starfall on the cluster (chained when both are ready); enemies closing on the pet -> he flies
   into reach and sweeps, the circle centred on himself; a lone mobile target -> Scarlet Cross, Starfall in a readable opening (held, slowed or
   just struck); an immovable boss -> never moved, Bind's damage and all six lances on it; no valid target -> he keeps his place above and behind
   the pet and looks again through the game's own targeting. The player keeps full control of the Cocopet throughout: nothing here freezes it.
   Flight: a stable place above and behind the pet, on his own side (in Dual Binding the second Anima takes the other); a small body for walls
   (the game's mover, flying), the wings never collide; his place is kept inside the view by his real extents (BAHA_GL.bounds) and behind the pet
   (drawn before it); he is solid wherever he is (v677): an enemy's warning that he covers is painted again over him.
   Effects: BAHA_FX (20gf) on the shared FGFX painter and the GL mesh system, from his real joints (anchor()); pooled, bounded, nothing allocated a
   frame; Fewer effects thins them, reduced motion removes shakes and flashes. */
const BAHA_MOVES = (() => {
  const { sin, cos, hypot, max, min, abs, exp, pow, atan2, sqrt, floor, ceil, round, asin, PI } = Math, TAU = PI * 2;
  const cl = u => (u < 0 ? 0 : u > 1 ? 1 : u), cl1 = u => (u < -1 ? -1 : u > 1 ? 1 : u), lerp = (a, b, u) => a + (b - a) * u, fin0 = v => (v === v && v !== Infinity && v !== -Infinity ? v : 0);
  const sstep = (a, b, x) => { const u = cl((x - a) / (b - a)); return u * u * (3 - 2 * u); }, eout = u => 1 - pow(1 - cl(u), 3);
  const bump = (t, a, b, c, d) => sstep(a, b, t) * (1 - sstep(c, d, t)), ex = (r, dt) => 1 - exp(-r * dt);
  const angD = (a, b) => { let d = (a - b) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };
  const BIG = 1.46;   // his size against the zodiac's (the model's `size` = a tile x ANIMA_SIZE[form] x BIG). The user, after the first previews: 'Bahamut should be 2x bigger' (it was 0.73): at full spread his wings now pass a phone's screen on both sides, by design; his place and the judgement's rise go by his BODY, never by his extents
  /* the ability data: every timing, range and curve the attacks read (s, tiles); starting values, meant to be tuned here */
  const CFG = {
    life: 30, enter: 2.9,
    hover: { z: 2.1, side: 2.3, back: 1.5, zAtk: 1.7 },
    move: { cruise: 4.2, max: 10.5, acc: 16, dec: 20, turn: 4.4, r: 0.42 },   // (acc, dec: his flight into reach of an attack)
    /* (BH-motion) following the pet: many tons on a long spring. w: how eagerly he comes to his place (1/s), z: its damping (under 1: he runs a little past it and
       settles back), jerk: how fast his push may build (a start and a stop swell, they never snap), acc: the most he can push (tiles/s2; more when the pet is far ahead) */
    follow: { w: 2.5, z: 0.9, acc: 10, far: 18, jerk: 8, stop: 2.2 },   // (stop: how much harder he can brake than push: six wings opened against the air)
    /* his stroke's clock, strokes a second: the hover; more with speed, in a climb, when he beats hard; less with the wings open against the air */
    stroke: { hover: 0.4, run: 0.1, climb: 0.1, beat: 0.1, brake: 0.08, rm: 0.7 },
    cd0: { cross: 0.35, bind: 0.15, sweep: 0, star: 0.9 },   // (readiness as the fight begins: a pack is bound, then struck)
    cross: { cd: 1.8, cuts: [0.24, 0.46], end: 0.86, reach: 8.6, half: 1.55, ang: 0.66, spd: 17, s0: 0.7, over: 2.2, minS: 4.2, maxS: 11, swing: 0.36 },
    bind: { cd: 7, fan: 0.20, wrap: 0.45, pull: 0.55, snap: 1.00, end: 1.46, max: 8, reach: 10.5, ring: 0.55, lead: 0.03 },
    sweep: { cd: 5, t0: 0.30, t1: 0.85, flick: 1.06, end: 1.28, R: 5.8 /* (BH-anim: twice the size, twice the tail: was 2.9) */ /* (the real tail's reach as he turns, and the thin shock front it leads: its tip passes 2.5 to 3.4 tiles from his centre at this size (tests/_bahamut-size.js measures it), the front between) */, near: 2.4, z: 1.1 },
    star: { cd: 8, open: 0.10, openGap: 0.05, mark: 0.30, first: 0.70, gap: 0.12, n: 6, R: 1.3, ring: 0.8, fall: 0.2, end: 1.78, reach: 11.5, zSig: 4.6 },
    ai: { think: 0.2, sight: 11.5, close: 2.9, pack: 3, spread: 2.4, cluster: 2.0, opening: 0.7 },
  };
  /* scarlet is Bahamut's alone (Thunder stays gold, Light pink): scarlet aether, white-hot cores, the gold of his blades, the blue-white star */
  const COL = { scarlet: '#FF1F36', deep: '#9A0E1E', ember: '#FF5A3A', hot: '#FFF4EC', gold: '#FFC940', pale: '#FFE9B4', star: '#A8D4FF', dark: '#160A10', steel: '#C9CEDA' };
  const NAMES = { cross: 'Scarlet Cross', bind: 'Aether Bind', sweep: 'Eclipse Sweep', star: 'Starfall', ult: 'Final Judgement' };
  const lowFx = () => !!(typeof st !== 'undefined' && st && st.lowFx), rmo = () => typeof reduceMotion !== 'undefined' && !!reduceMotion;
  const GLB = () => (typeof BAHA_GL !== 'undefined' ? BAHA_GL : null);
  const glUsable = () => { const G = GLB(); try { return !!(G && G.usable && G.usable()); } catch (e) { return false; } };
  const DG = () => (typeof BAHA_DMG !== 'undefined' ? BAHA_DMG.DIAG : null), noFx = () => { const d = DG(); return !!(d && d.noFx); };

  /* ================= the pose (the contract's object S) ================= */
  function newPose() { const T8 = []; for (let i = 0; i < 8; i++) T8.push({ x: null, y: null, tension: 0, pulse: 0, wrap: 0 });
    return { t: 0, dt: 0, form: 0, tile: 40, alpha: 1, lowFx: false, rm: false, flash: 0, face: 1, yaw: 0.6, hd: 0.64 /* (optional extra: the exact heading, rad, 0 = screen right, PI / 2 = toward the view; face and yaw are sin / cos of it) */, bank: 0, pitch: 0, z: CFG.hover.z, vx: 0, vy: 0, speed: 0, turnRate: 0, settle: 0,
      spread: [0.9, 0.92, 0.86], beat: 0.35, ph: 0, brake: 0, unfold: 1, wingPulse: [0, 0, 0, 0, 0, 0], slashL: 0, slashR: 0, bladeGlow: 0.2, headAim: null, jaw: 0.05, lookDown: 0, roar: 0, eye: 0.6,
      star: 0.6, starOpen: 0, lock: 0, jointGlow: 0.4, tailMode: 'rest', tailK: 0, sweep: 0, spin: 0, tendrils: T8, converge: 0, tendrilGlow: 0.5, dissolve: 0, charge: 0.2, _ha: { x: 0, y: 0 },
      /* (BH-anim) the choreography's own fields (POSE_CONTRACT.md, all 0 at rest): the body rears / flares its wings / twists, a side's wings tuck, the tendrils fan, the brace, recoil and tremble against the beam, the shielding flinch, the shock front (and where it blows to), the neck's coil, the bow, each blade cocked, each wing pointing */
      rear: 0, flare: 0, twist: 0, tuckL: 0, tuckR: 0, tendrilFan: 0, brace: 0, recoil: 0, shake: 0, flinch: 0, gust: 0, gustX: 0, gustY: 0, neckCoil: 0, bow: 0, windL: 0, windR: 0, wingPoint: [0, 0, 0, 0, 0, 0],
      /* (BH-motion) vigor: 0 his calm, slow ease in everything .. 1 a cast's own quickness; stroke (-1 drawn back .. 1 reaching forward) with strokeK 0..1: the wings held at that place of the stroke (a gathering before a blow) */ vigor: 0, stroke: 0, strokeK: 0, /* the body's weight in a blow: -1 gathered back and down .. 1 thrown forward into it (hips, chest, wings, tail, in that order) */ lunge: 0 }; }
  /* a pose for menus, cards and portraits (no fight): a slow hover, the wings out, the tail in its S, the tendrils adrift */
  const IDLE = newPose();
  function idlePose(k, t, size) { const S = IDLE; S.t = t; S.dt = 0; S.form = max(0, min(2, (k | 0) - 1)); S.tile = size ? size / 2.4 : 40; S.alpha = 1; S.lowFx = lowFx(); S.rm = rmo(); S.flash = 0; S.face = 1; S.yaw = 0.88; S.hd = 0.88 * PI / 2; S.bank = 0.03 * sin(t * 0.37); S.pitch = 0.025 * sin(t * 0.43 + 1);
    S.z = 0.35 + 0.04 * sin(t * 0.5); S.ground = 0 /* (BH-body: no floor in a menu: the legs hang at their length instead of folding for a landing) */; S.vx = 0; S.vy = 0; S.speed = 0; S.turnRate = 0; S.settle = 0; S.spread[0] = 0.9 + 0.03 * sin(t * 0.5); S.spread[1] = 0.94 + 0.02 * sin(t * 0.41 + 1); S.spread[2] = 0.86 + 0.03 * sin(t * 0.57 + 2);
    S.brake = 0; S.unfold = 1; for (let i = 0; i < 6; i++) S.wingPulse[i] = 0; S.slashL = 0; S.slashR = 0; S.bladeGlow = 0.25 + 0.1 * sin(t * 0.9); S.headAim = null; S.jaw = 0.06 + 0.02 * sin(t * 0.6); S.lookDown = 0; S.roar = 0; S.eye = 0.7;
    S.star = 0.7 + 0.15 * sin(t * 1.2); S.starOpen = 0; S.lock = 0; S.jointGlow = 0.45; S.tailMode = 'rest'; S.tailK = 0; S.sweep = 0; S.spin = 0; for (const e of S.tendrils) { e.x = null; e.y = null; e.tension = 0; e.pulse = 0; e.wrap = 0; } S.converge = 0; S.tendrilGlow = 0.55; S.dissolve = 0; S.charge = 0.25; S.beat = 0.42; S.ph = (t * CFG.stroke.hover * (S.rm ? CFG.stroke.rm : 1)) % 1; return S; }

  /* ================= the stand-in rig =================
     A cheap proxy of the dragon with the model's anchors (the contract's names), computed from the pose alone: body space (F forward, D to his
     right, U up; 110 units = `size`) turned by his heading (face, yaw, spin), banked, lifted S.z tiles, laid on the screen. Points are reused. */
  const RG = { pts: {}, tail: [], tr: [], tt: [], wr: [], wt: [], x0: 0, y0: 0, x1: 0, y1: 0 };
  const P3 = () => [0, 0, 0];
  for (const n of ['C', 'head', 'mouth', 'muzzle', 'throat', 'star', 'hornCrest', 'shoulderL', 'shoulderR', 'bladeRootL', 'bladeRootR', 'bladeTipL', 'bladeTipR', 'clawL', 'clawR', 'hip', 'neck']) RG.pts[n] = P3();
  for (let i = 0; i < 12; i++) RG.tail.push(P3()); for (let i = 0; i < 8; i++) { RG.tr.push(P3()); RG.tt.push(P3()); } for (let i = 0; i < 6; i++) { RG.wr.push(P3()); RG.wt.push(P3()); }
  const WL = [58, 128, 68], WE = [1.08, 0.26, -0.66], WROOT = [[4, 6, 12], [6, 9, 8], [-8, 7, -4]], TFREE = [[-8, 22, 70], [-14, 86, 22], [-20, 60, -46], [-12, 18, -76]];
  function rig(S, size) {
    const R = RG, u = max(1e-3, size / 110), tile = S.tile || 40, t = S.t || 0, f = S.face < 0 ? -1 : 1, yw = cl1(S.yaw == null ? 0.6 : S.yaw);
    const psi = (S.hd != null ? S.hd : atan2(yw, f * sqrt(max(0, 1 - yw * yw)))) + (S.spin || 0), cp = cos(psi), sp = sin(psi), bank = S.bank || 0, cb = cos(bank), sb = sin(bank), pit = S.pitch || 0;
    const un = cl(S.unfold == null ? 1 : S.unfold), cy = -(S.z || 0) * tile - 44 * u + (sin(t * 1.7) * 1.4 + (S.settle || 0) * 6) * u;
    let x0 = 0, x1 = 0, y0 = cy, y1 = cy;
    /* body space -> screen px from the ground point (the bank rolls him about his forward axis, the pitch tips his nose) */
    const bp = (o, F, D, U) => { const U2 = U * cb - D * sb + F * pit * 0.5, D2 = D * cb + U * sb, F2 = F - U * pit * 0.3, dx = F2 * cp - D2 * sp, dd = F2 * sp + D2 * cp;
      o[0] = dx * u; o[1] = cy + (-U2 * 0.93 + dd * 0.36) * u; o[2] = dd; if (o[0] < x0) x0 = o[0]; if (o[0] > x1) x1 = o[0]; if (o[1] < y0) y0 = o[1]; if (o[1] > y1) y1 = o[1]; return o; };
    const Q = R.pts; bp(Q.C, 0, 0, 0); bp(Q.hip, -12, 0, -4); bp(Q.neck, 14, 0, 8);
    const ld = S.lookDown || 0, jaw = S.jaw || 0; let hF = 25 + 3 * ld, hU = 15 - 9 * ld - 3 * (S.roar || 0);
    bp(Q.head, hF, 0, hU); let hx = 0, hy = 0;   // (the head leans a little toward what it watches: the shift is carried to its own points)
    if (S.headAim) { const ax = S.headAim.x - Q.head[0], ay = S.headAim.y - Q.head[1], al = hypot(ax, ay) || 1, k = min(9 * u, al * 0.2) / al; hx = ax * k; hy = ay * k; Q.head[0] += hx; Q.head[1] += hy; }
    bp(Q.mouth, hF + 8, 0, hU - 2 - jaw * 2.5); Q.mouth[0] += hx; Q.mouth[1] += hy; bp(Q.muzzle, hF + 15, 0, hU - 3.5 - jaw); Q.muzzle[0] += hx; Q.muzzle[1] += hy;
    bp(Q.hornCrest, hF - 4, 0, hU + 10); Q.hornCrest[0] += hx; Q.hornCrest[1] += hy; bp(Q.throat, 15, 0, 5); bp(Q.star, 9, 0, -2); bp(Q.shoulderL, 6, -9, 8); bp(Q.shoulderR, 6, 9, 8); bp(Q.clawL, 12, -5, -16); bp(Q.clawR, 12, 5, -16);
    // the six wings (0 the upper crown, 1 the main pair, 2 the lower): the chest star lights first, then they unfold in sequence; the main pair drives the stroke
    const ph = (S.ph || 0) * TAU, beat = S.beat || 0, brake = S.brake || 0;
    for (let p = 0; p < 3; p++) for (let q = 0; q < 2; q++) { const s = q ? 1 : -1, i = p * 2 + q, uf = cl((un - 0.22 - [0.12, 0, 0.26][p] - q * 0.04) / 0.42), spv = cl(S.spread ? S.spread[p] : 0.9) * (0.16 + 0.84 * uf);
      const str = (p === 1 ? -cos(ph - 0.3) * 1.5 : p === 0 ? -cos(ph - 1.1) * 0.4 : -cos(ph - 1.7) * 0.6) * beat, e = WE[p] + (p === 2 ? 0.3 * brake : 0) - (1 - uf) * (p === 2 ? -0.5 : 0.9), L = WL[p] * (0.3 + 0.7 * spv), W = WROOT[p];
      bp(R.wr[i], W[0], s * W[1], W[2]); bp(R.wt[i], W[0] - L * 0.12 - 10 * brake * (p === 2 ? 1 : 0) + L * cos(e) * sin(str), s * (W[1] + L * cos(e) * cos(str)), W[2] + L * sin(e)); }   // (BH-motion: they sweep back to front, as the model's do)
    // the two long gold leading blades (the main pair's): folded forward through a cut (0 rest, 0.5 contact, 1 recovered)
    for (let q = 0; q < 2; q++) { const s = q ? 1 : -1, sl = cl(q ? S.slashR || 0 : S.slashL || 0), w = pow(sin(PI * sl), 0.8), r = R.wr[2 + q], tp = R.wt[2 + q], rt = q ? Q.bladeRootR : Q.bladeRootL, tt = q ? Q.bladeTipR : Q.bladeTipL;
      rt[0] = lerp(r[0], tp[0], 0.45); rt[1] = lerp(r[1], tp[1], 0.45); rt[2] = lerp(r[2], tp[2], 0.45); tt[0] = tp[0]; tt[1] = tp[1]; tt[2] = tp[2];
      if (w > 0.001) { const a = bp(RG._a || (RG._a = P3()), 62, s * (20 - 44 * sl), 2 - 30 * sl), b = bp(RG._b || (RG._b = P3()), 26, s * (16 - 14 * sl), 8 - 8 * sl); for (let j = 0; j < 3; j++) { tt[j] = lerp(tt[j], a[j], w); rt[j] = lerp(rt[j], b[j], w); } tp[0] = tt[0]; tp[1] = tt[1]; tp[2] = tt[2]; } }
    // the tail: a broad S below him at rest; drawn in; laid out flat behind him for the sweep (the body's spin carries it round); the flick's overshoot
    const tm = S.tailMode || 'rest', tk = cl(S.tailK || 0), kd = tm === 'draw' ? tk : 0, ks = tm === 'sweep' ? tk : tm === 'flick' ? 1 - 0.6 * tk : 0, kf = tm === 'flick' ? sin(PI * tk) : 0, sl2 = (CFG.sweep.R * tile / u) * 0.94;
    for (let i = 0; i < 12; i++) { const v = i / 11, wv = sin(v * PI * 1.9 + t * 0.9);
      let F = -14 - 32 * v + 10 * wv * v, D = 13 * sin(v * PI * 2.1 + t * 0.7) * v, U = -6 - 64 * v;
      F = lerp(F, -12 + 8 * sin(v * PI), kd); U = lerp(U, -8 - 26 * v + 10 * sin(v * PI), kd); D = lerp(D, 8 * sin(v * PI * 1.5), kd);
      F = lerp(F, -12 - sl2 * v, ks); U = lerp(U, -(S.z || 0) * tile / u * 0.86 * v - 6, ks); D = lerp(D, -26 * v * v * (1 - (S.sweep || 0)) * (ks > 0 ? 1 : 0), ks) + kf * 34 * v * v;
      bp(R.tail[i], F, D, U); }
    // the eight tendrils (0..3 his left, top to bottom; 4..7 his right): adrift in their S curves, drawn taut to a target, spiralling into the muzzle
    const cv = cl(S.converge || 0), TD = S.tendrils;
    for (let i = 0; i < 8; i++) { const j = i % 4, s = i < 4 ? -1 : 1, fr = TFREE[j], wob = 7 * sin(t * (0.9 + 0.13 * i) + i * 1.7); bp(R.tr[i], -4 - 2 * j, s * (5 + j), 10 - 5 * j);
      const tp = bp(R.tt[i], fr[0] + wob * 0.6, s * (fr[1] + wob), fr[2] + 6 * sin(t * (0.7 + 0.11 * i) + i)), e = TD && TD[i], tn = e && e.x != null ? cl(e.tension) : 0;
      if (tn > 0) { tp[0] = lerp(tp[0], e.x, tn); tp[1] = lerp(tp[1], e.y, tn); }
      if (cv > 0) { const an = i * TAU / 8 + t * 7 * (i % 2 ? 1 : -1), rr = (1 - cv) * 30 * u; tp[0] = lerp(tp[0], Q.muzzle[0] + cos(an) * rr, cv); tp[1] = lerp(tp[1], Q.muzzle[1] + sin(an) * rr * 0.7, cv); } }
    for (const L of [R.tt, R.tail]) for (const p of L) { if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0]; if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1]; }
    R.x0 = x0; R.y0 = y0; R.x1 = x1; R.y1 = y1; return R; }
  function rigPoint(R, name) { const Q = R.pts; if (Q[name]) return Q[name];
    if (name.charCodeAt(0) === 119 /* w */ && name.slice(0, 7) === 'wingTip') return R.wt[(+name[7]) * 2 + (name[8] === 'R' ? 1 : 0)] || Q.C;
    if (name.slice(0, 11) === 'tendrilRoot') return R.tr[+name.slice(11)] || Q.C; if (name.slice(0, 10) === 'tendrilTip') return R.tt[+name.slice(10)] || Q.C;
    if (name === 'tailRoot') return R.tail[0]; if (name === 'tailMid') return R.tail[6]; if (name === 'tailTip') return R.tail[11]; if (name.slice(0, 4) === 'tail') return R.tail[+name.slice(4)] || R.tail[11];
    return Q.C; }
  function rigAnchor(S, name, size, out) { const p = rigPoint(rig(S, size), name); out.x = p[0]; out.y = p[1]; out.z = p[2]; return true; }
  const BB = { x0: 0, y0: 0, x1: 0, y1: 0 };
  function rigBounds(size, S) { const R = rig(S, size), m = size * 0.04; BB.x0 = R.x0 - m; BB.y0 = R.y0 - m; BB.x1 = R.x1 + m; BB.y1 = R.y1 + m; return BB; }
  /* the model's anchor when it can draw, else the stand-in's (px from the ground point X, Y) */
  function anchor(S, name, size, out) { const G = GLB(); if (G && G.anchor && glUsable()) { try { if (G.anchor(name, size, S, out) !== false && out.x === out.x && out.y === out.y) return true; } catch (e) {} } return rigAnchor(S, name, size, out); }
  /* v675 HD: where the RULES read him (his place in the view goes by his crest): always the old model's own crest, whatever body is drawn, so his places are what they were */
  function anchorR(S, name, size, out) { const G = GLB(); if (G && G.anchor0 && glUsable()) { try { if (G.anchor0(name, size, S, out) !== false && out.x === out.x && out.y === out.y) return true; } catch (e) {} } return anchor(S, name, size, out); }
  function bounds(size, S) { const G = GLB(); if (G && G.bounds && glUsable()) { try { const b = G.bounds(size, S); if (b && isFinite(b.x0) && isFinite(b.y1)) return b; } catch (e) {} } return rigBounds(size, S); }
  /* the stand-in drawn (only where the GPU model cannot be: no WebGL, or the model not in the build): flat shapes from the rig, cheap */
  function drawProxy(c, X, Y, size, S) {
    const al = (S.alpha == null ? 1 : S.alpha) * (1 - cl(S.dissolve || 0)); if (!(al > 0.01)) return; const R = rig(S, size), u = size / 110, Q = R.pts, ch = S.charge || 0;
    c.save(); c.translate(X, Y); c.globalAlpha = al; c.lineCap = 'round'; c.lineJoin = 'round';
    const line = (L, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(L[0][0], L[0][1]); for (let i = 1; i < L.length; i++) c.lineTo(L[i][0], L[i][1]); c.stroke(); };
    // tendrils (a soft scarlet line with a hot core), the tail (black and gold, its red tip)
    for (let i = 0; i < 8; i++) { const a = R.tr[i], b = R.tt[i], e = S.tendrils && S.tendrils[i], tn = e ? e.tension || 0 : 0, mx = lerp(a[0], b[0], 0.5) + (1 - tn) * 9 * u * sin((S.t || 0) * 1.3 + i), my = lerp(a[1], b[1], 0.5) + (1 - tn) * 9 * u * cos((S.t || 0) * 1.1 + i);
      c.globalAlpha = al * 0.55; c.strokeStyle = COL.scarlet; c.lineWidth = max(1, 3.2 * u); c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo(mx, my, b[0], b[1]); c.stroke(); c.globalAlpha = al * 0.9; c.strokeStyle = '#FFB0A8'; c.lineWidth = max(0.6, 1 * u); c.stroke(); }
    c.globalAlpha = al; line(R.tail, max(1.5, 5 * u), '#1B1418'); line(R.tail, max(0.8, 1.6 * u), COL.gold); c.fillStyle = COL.scarlet; c.beginPath(); c.arc(R.tail[11][0], R.tail[11][1], max(1.5, 3.2 * u), 0, TAU); c.fill();
    // wings: a scarlet sail between the root, the tip and a trailing point, edged in black steel; the long main blades in gold
    for (const i of [4, 5, 0, 1, 2, 3]) { const r = R.wr[i], tp = R.wt[i], dx = tp[0] - r[0], dy = tp[1] - r[1], nx = -dy, ny = dx, k = (i >> 1) === 1 ? 0.2 : 0.3, sg = ny > 0 ? 1 : -1, wp = S.wingPulse ? S.wingPulse[i] || 0 : 0;
      c.fillStyle = COL.deep; c.globalAlpha = al * 0.9; c.beginPath(); c.moveTo(r[0], r[1]); c.lineTo(tp[0], tp[1]); c.lineTo(r[0] + dx * 0.55 + nx * k * sg, r[1] + dy * 0.55 + ny * k * sg); c.closePath(); c.fill();
      c.globalAlpha = al; c.strokeStyle = (i >> 1) === 1 ? COL.gold : '#2A2430'; c.lineWidth = max(1, ((i >> 1) === 1 ? 2.6 : 2) * u); c.beginPath(); c.moveTo(r[0], r[1]); c.lineTo(tp[0], tp[1]); c.stroke();
      if (wp > 0.01) { c.fillStyle = COL.pale; c.globalAlpha = al * min(1, wp * 1.5); c.beginPath(); c.arc(lerp(r[0], tp[0], cl(wp)), lerp(r[1], tp[1], cl(wp)), max(1.5, 3 * u), 0, TAU); c.fill(); c.globalAlpha = al; } }
    // body, neck, head, jaw, claws, the Star Core
    line([Q.hip, Q.C, Q.neck, Q.head], max(2, 9 * u), '#17121A'); line([Q.neck, Q.head, Q.mouth], max(1.5, 5 * u), '#221A24'); line([Q.head, Q.hornCrest], max(1, 2 * u), COL.gold); line([Q.C, Q.clawL], max(1, 2.4 * u), '#2A2430'); line([Q.C, Q.clawR], max(1, 2.4 * u), '#2A2430');
    c.fillStyle = COL.gold; c.globalAlpha = al * (0.5 + 0.5 * cl(S.jointGlow || 0)); for (const p of [Q.shoulderL, Q.shoulderR]) { c.beginPath(); c.arc(p[0], p[1], max(1.2, 2.6 * u), 0, TAU); c.fill(); }
    c.globalAlpha = al; c.fillStyle = (S.jaw || 0) > 0.3 ? '#FFB28A' : COL.scarlet; c.beginPath(); c.arc(Q.mouth[0], Q.mouth[1], max(1, (1.4 + 2 * (S.jaw || 0)) * u), 0, TAU); c.fill();
    const sr = max(1.5, (2.6 + 2.4 * cl(S.star || 0) + 3 * cl(S.starOpen || 0)) * u); c.fillStyle = COL.star; c.globalAlpha = al * (0.6 + 0.4 * cl((S.star || 0) + ch * 0.3)); c.beginPath(); for (let i = 0; i < 8; i++) { const an = i * PI / 4, rr = i % 2 ? sr * 0.35 : sr; c.lineTo(Q.star[0] + cos(an) * rr, Q.star[1] + sin(an) * rr); } c.closePath(); c.fill();
    c.restore(); }

  /* ================= the body drawn (AnimaArt.draw calls this for 'ophiuchus'): the GPU model when it can, else the stand-in ================= */
  const WARN = new Set(); function warnOnce(w, e) { const kk = w + ':' + (e && e.message); if (WARN.has(kk) || WARN.size > 40) return; WARN.add(kk); try { console.warn('Bahamut ' + w + ': ' + (e && e.message)); } catch (e2) {} }
  function drawBody(c, k, x, y, size, t, o) {
    o = o || {}; const a = o.inst && o.inst.bhS ? o.inst : null, S = a ? a.bhS : idlePose(k, t, size);
    /* (the awakened size grows in, never pops. Eased on the clock, not per draw call, and in TILES: the camera's zoom changes the tile under him and he must change with it at once, at any frame rate) */
    if (a) { const tl = o.tile > 0 ? o.tile : S.tile > 0 ? S.tile : 0, kk = tl > 0 ? size / tl : 0, now = S.t, dts = a.bhSzT != null ? max(0, min(0.1, now - a.bhSzT)) : 0; a.bhSzT = now;   /* (the fight's clock: the pose's own time) */
      if (kk > 0) { a.bhSzK = a.bhSzK > 0 ? a.bhSzK + (kk - a.bhSzK) * (1 - Math.exp(-dts * 5)) : kk; size = a.bhSzK * tl; } a.bhSz = size; }
    if (!a) { S.alpha = o.alpha == null ? 1 : o.alpha; S.face = o.flip ? -1 : 1; S.hd = o.flip ? PI - 0.88 * PI / 2 : 0.88 * PI / 2; if (o.tile) S.tile = o.tile; } else S.alpha = o.alpha == null ? 1 : o.alpha;
    if (!a) try { if (typeof BAHAMUT_HD !== 'undefined' && BAHAMUT_HD && BAHAMUT_HD.on() && BAHAMUT_HD.stage(c, x, y, size, S, { flip: o.flip })) return true; } catch (e) {}   /* v675 HD: on a page he stands as his sheet shows him */
    const G = GLB(); if (G && glUsable()) { try { if (G.draw(c, x, y, size, S)) return true; } catch (e) { warnOnce('BAHA_GL.draw', e); } }
    try { drawProxy(c, x, y, size, S); } catch (e) { warnOnce('stand-in', e); } return true; }
  /* the preview (roster, loadout): the same master model through BAHA_GL.drawPreview when it has one, else the body at an idle pose */
  function drawPreview(c, w, h, k, t) { const S = idlePose(k, t || 0, h * 0.5), G = GLB(); if (G && G.drawPreview && glUsable()) { try { if (G.drawPreview(c, w, h, S) !== false) return true; } catch (e) { warnOnce('BAHA_GL.drawPreview', e); } }
    return drawBody(c, k, w / 2, h * 0.86, h * 0.5, t || 0, {}); }
  /* ================= a fight ================= */
  let NTH = 0;
  function create(H) {
    const X = H.X, me = H.me, g = H.g, T = H.T, S = H.S;
    const WHO = 'bfight' + (++NTH); let gone = false; setTimeout(() => { try { const G = GLB(); if (G && !gone && G.warm) G.warm(WHO); } catch (e) {} }, 300);   /* v675 HD: the name this fight holds the new body under (BAHA_GL.warm / release) */
    const NMv = () => (typeof self !== 'undefined' && self.NIDHOGG_MOVES) || null;
    const gpu = () => { try { const F = NMv(); return !noFx() && !!(F && F.FGFX && F.FGFX.usable()); } catch (e) { return false; } };
    const fgOpen = (c, pet) => { const F = NMv().FGFX; F.flush(c); return F.begin(c, pet || null); };
    const fgClose = c => { const F = NMv().FGFX; F.flush(c); F.begin(c, null); };
    const wn = (w, e) => warnOnce(w, e);
    const sf = X.sfx || {}, sfx = n => { try { if (sf[n]) sf[n](); } catch (e) {} };
    const note = (f, d, ty, v, f1, dl) => { try { if (sf.note) sf.note(f, d, ty, v, f1, dl); } catch (e) {} }, hiss = (d, v, f, dl) => { try { if (sf.hiss) sf.hiss(d, v, f, dl); } catch (e) {} };
    /* his voice (05-sfx's notes and noise): metal on metal, a deep aether bass, gold bells, a tail's resonance */
    const SND = {
      snap(i) { note(i ? 2350 : 1980, 0.09, 'square', 0.05, i ? 940 : 760); note(i ? 4200 : 3600, 0.16, 'triangle', 0.035, 2100, 0.01); hiss(0.11, 0.12, 5200); },   // (a blade's metallic snap; the second a little higher)
      cut() { hiss(0.16, 0.1, 2800); note(620, 0.12, 'sawtooth', 0.03, 180); },
      xflash() { note(1318, 0.5, 'sine', 0.06, 1318); note(1976, 0.4, 'sine', 0.04, 1976, 0.02); hiss(0.2, 0.07, 6400); },
      fan() { hiss(0.3, 0.07, 1500); note(196, 0.35, 'sine', 0.05, 294); },
      wrap() { note(330, 0.2, 'triangle', 0.05, 220); hiss(0.14, 0.06, 2400); },
      bass() { note(55, 0.7, 'sine', 0.34, 31); note(82, 0.35, 'sawtooth', 0.07, 41, 0.01); hiss(0.18, 0.14, 420); sfx('thud'); },   // (the tightening: a sharp bass snap)
      draw() { note(110, 0.3, 'sawtooth', 0.04, 82); hiss(0.26, 0.05, 900); },
      sweep() { hiss(0.55, 0.16, 1100); note(147, 0.55, 'sawtooth', 0.05, 73); sfx('whoosh'); },
      reson() { note(392, 1.1, 'triangle', 0.07, 388); note(784, 0.9, 'sine', 0.045, 778, 0.02); note(1176, 0.7, 'sine', 0.025, 1170, 0.04); hiss(0.12, 0.08, 3600); },   // (the tail's short metallic resonance)
      sigil(i) { note(880 + i * 110, 0.22, 'sine', 0.035, 880 + i * 110); },
      lance(i, last) { const f = [1568, 1397, 1175, 1047, 880, 587][i] || 587; note(f, last ? 0.9 : 0.4, 'triangle', last ? 0.1 : 0.07, f * 0.99); note(f * 2, 0.25, 'sine', 0.03, f * 2, 0.01); hiss(last ? 0.3 : 0.12, last ? 0.16 : 0.1, last ? 900 : 3200); if (last) { note(73, 0.9, 'sine', 0.26, 41); sfx('crash'); } else sfx('thud'); },
      arrive() { note(98, 1.4, 'sine', 0.12, 73); note(1568, 0.8, 'sine', 0.04, 1568, 0.3); hiss(0.7, 0.1, 700); },
      wings(i) { hiss(0.22, 0.09, 1300 + i * 260); note(262 + i * 66, 0.25, 'triangle', 0.035, 330 + i * 66); },
      star() { try { if (sf.chime) sf.chime(1760, 0.5); else note(1760, 0.5, 'sine', 0.05, 1760); } catch (e) {} },
      roar(k) { k = k || 1; note(82, 0.9, 'sawtooth', 0.11 * k, 46); note(123, 0.7, 'square', 0.03 * k, 61, 0.03); hiss(0.7, 0.18 * k, 480); },
    };
    const shk = (m, t) => { if (!rmo() && !noFx()) X.shake(m, t); };
    let RS = ((Math.random() * 2147483645) | 0) + 1; const rnd = () => (RS = RS * 16807 % 2147483647) / 2147483647;
    const kOf = a => max(1, min(3, a.k | 0)), LQ = () => (lowFx() ? 0.5 : 1);
    const LST = []; let lstT = -1, lstN = -1; const list = () => { if (lstT !== g.t || lstN !== S.list.length) { lstT = g.t; lstN = S.list.length; LST.length = 0; for (const a of S.list) if (a.id === 'ophiuchus') LST.push(a); } return LST; };   // (once a frame, no new array)
    const sx = x => X.sx(x), sy = y => X.sy(y);
    const sizeT = a => { const aw = a.st === 'awaken' || a.bhUlt; return ANIMA_SIZE[aw ? 3 : kOf(a)] * (aw ? 1.18 : 1) * BIG; };
    const szPx = a => (a.bhSz > 0 ? a.bhSz : T() * sizeT(a));
    const LV = [], liv = () => { LV.length = 0; for (const m of X.mons) if (!m.dead && !m.under && !m.falling && !(m.fobj && m.forward)) LV.push(m); return LV; };
    /* who may be moved: the game's own displacement rule (bosses, the planted, a fiend's parts, the buried and the falling stay where they are) */
    const pullable = m => !m.boss && !m.still && !m.fobj && !m.under && !m.dead && !m.falling && !(m.freeze > 0);
    /* who a blow may land on at all (a sleeping or arriving boss, an invulnerable part: the pipeline would turn it away, so it is never counted or struck) */
    const strikable = m => !!m && !m.dead && !m.under && !m.falling && !(m.fobj && (m.forward || m.invuln)) && !(m.boss && (m.act === 'enter' || m.act === 'sleep'));
    let TID = 1; const tid = m => m.bhId || (m.bhId = TID++);
    let INST = 1, CAST = 1;
    const planOf = a => BAHA_DMG.plan(kOf(a), H.ST().atk);
    /* one blow through the shared pipeline (20g hit -> 20b hitMon: crits, allied buffs, marks, armour, shields, phase gates, health floors, once) */
    function blow(a, m, raw, kind, cast, idx, o) { if (!strikable(m) || !(raw > 0)) return 0; const ab = a && a.bh, d = DG(); let r = 0;
      try { r = H.hit(m, raw, { el: 'cosmic', bh: 1, big: !!(o && o.big), kb: m.boss ? 0 : (o && o.kb) || 0, stun: (o && o.stun) || 0, noCrit: !!(d && d.noCrit) || undefined }) || 0; } catch (e) { wn('hit', e); }
      if (ab) { ab.dealt += r; ab.blows++; } m.bhHitT = g.t; BAHA_DMG.note(kind, (a ? a.bhInst : 0) * 100000 + cast, idx, tid(m), raw, r, g.t); return r; }
    const FX = typeof BAHA_FX !== 'undefined' ? BAHA_FX.create({ X, g, T, sx, sy, me, lowFx, rmo, gpu, noFx, COL, CFG, rnd: () => rnd(), anW: (a, n, o) => anW(a, n, o) }) : null;
    /* HD (v675): the powers of 31x4 while they can be drawn; the old pictures (20gf) wherever they cannot */
    let HX = null, hxT = 0; const hx = () => { if (HX === null && typeof BAHAMUT_FX !== 'undefined' && BAHAMUT_FX) { try { HX = BAHAMUT_FX.create(H2); } catch (e) { HX = false; wn('powers', e); } } return HX && !noFx() && hxT < 3 && HX.on() ? HX : null; };
    const fx = () => (noFx() ? null : hx() || FX || null);
    let released = true;

    /* ---- the ultimate (20ge) ---- */
    let UL = null;
    const ulOn = () => { try { return !!(UL && UL.active()); } catch (e) { return false; } };

    /* ================= state ================= */
    const DEF = { bank: 0, pitch: 0, z: CFG.hover.z, s0: 0.9, s1: 0.92, s2: 0.86, beat: 0.35, brake: 0, glow: 0.2, jaw: 0.05, look: 0, roar: 0, eye: 0.6, star: 0.6, open: 0, lock: 0, joint: 0.4, tglow: 0.5, conv: 0, charge: 0.2, flash: 0, settle: 0 };
    const RATE = { bank: 7, pitch: 6, z: 3.2, s0: 5, s1: 5.5, s2: 6, beat: 5, brake: 6, glow: 12, jaw: 14, look: 7, roar: 10, eye: 8, star: 5, open: 4, lock: 6, joint: 4, tglow: 10, conv: 9, charge: 5, flash: 12, settle: 9 };
    function stOf(a) {
      if (!a.bh) { const td = []; for (let i = 0; i < 8; i++) td.push({ on: 0, m: null, x: 0, y: 0, z: 0, tension: 0, pulse: 0, wrap: 0 });
        a.bh = { act: null, go: null, cd: { cross: 0, bind: 0, sweep: 0, star: 0 }, thinkT: 0.2, ready: false, en: -1, beats: {}, clock: 0, fightT: 0, body: { x: a.x, y: a.y, r: CFG.move.r, mv: 1 },
          vx: 0, vy: 0, sp: 0, sp0: 0, accS: 0, hd: a.side < 0 ? 0.9 : PI - 0.9, face: a.side < 0 ? 1 : -1, trS: 0, faceAt: null, fa: { x: 0, y: 0 }, wph: rnd(),
          T: Object.assign({}, DEF), C: Object.assign({}, DEF), X: { slashL: 0, slashR: 0, tailMode: 'rest', tailK: 0, sweep: 0, spin: 0, wp: [0, 0, 0, 0, 0, 0], unfold: 0, dissolve: 0, rear: 0, flare: 0, twist: 0, tuckL: 0, tuckR: 0, tfan: 0, brace: 0, recoil: 0, shake: 0, flinch: 0, gust: 0, gx: 0, gy: 0, coil: 0, bow: 0, lunge: 0, windL: 0, windR: 0, pt: [0, 0, 0, 0, 0, 0] }, syT: 0, syP: 0, hur: 0, hold: 0, gV: -1, gK: 0, gOn: 0, vg: 0, ax: 0, ay: 0, lkT: 0, lkx: 0, lky: 0, lko: 0, hid: [], zHud: 0, env: null, td,
          aim: { x: 0, y: 0, on: 0 }, lk: null, lookT: 0, veilT: 0, dealt: 0, blows: 0, casts: { cross: 0, bind: 0, sweep: 0, star: 0 }, last: null, fin5: 0, hit: new Set(), tg: [], sp8: new Float32Array(12), chainN: 0, pvx: 0, pvy: 0, pmx: null, pmy: null, readyT: { star: 0 } };
        a.bhS = newPose(); a.bhS.big = 1; /* (v675 HD: in a fight the new body is drawn 1.6 times as large, 31x2; where he flies is still reckoned from BIG) */ a.bhInst = INST++; }
      return a.bh; }
    /* a joint of his in picture-plane world units (screen = sx(x), sy(y)): the model's anchor, else the stand-in's */
    const AO = { x: 0, y: 0, z: 0 };
    function anW(a, name, out) { if (!a || !a.bhS) return false; const Tz = T(); anchor(a.bhS, name, szPx(a), AO); out.x = a.x + AO.x / Tz; out.y = a.y + AO.y / Tz - 0.02 - (a.dropZ || 0); out.z = AO.z; return true; }
    const AW = { x: 0, y: 0, z: 0 }, AW2 = { x: 0, y: 0, z: 0 };

    /* ================= flight: a small body in the game's mover (flying), the wings never collide ================= */
    function drive(a, dt, tx, ty, vmax, stop) { const ab = a.bh; if (!(dt > 0)) return 0; const dx = tx - a.x, dy = ty - a.y, d = hypot(dx, dy), M = CFG.move; stop = stop || 0.06;
      const want = d > stop ? min(vmax, sqrt(2 * M.dec * max(0, d - stop))) : 0, wx = d > 1e-4 ? dx / d * want : 0, wy = d > 1e-4 ? dy / d * want : 0;
      let ddx = wx - ab.vx, ddy = wy - ab.vy; const dl = hypot(ddx, ddy), lim = (want >= ab.sp ? M.acc : M.dec) * dt; if (dl > lim) { ddx *= lim / dl; ddy *= lim / dl; }
      ab.vx += ddx; ab.vy += ddy; step(a, dt); return d; }
    function brake(a, dt) { const ab = a.bh, sp = hypot(ab.vx, ab.vy); if (sp > 1e-4) { const k = max(0, sp - CFG.move.dec * dt) / sp; ab.vx *= k; ab.vy *= k; } step(a, dt); }
    function step(a, dt) { const ab = a.bh, B = ab.body; B.x = a.x; B.y = a.y; const mx = ab.vx * dt, my = ab.vy * dt; let hit = false;
      B.x += mx; B.y += my;   /* (v675 HD: he flies over rocks, walls and trees; they threw him sideways and back when each step went through moveEnt. His place is always by the pet or by his mark, so he cannot be lost) */
      if (hit && dt > 0) { ab.vx = lerp(ab.vx, (B.x - a.x) / dt, 0.8); ab.vy = lerp(ab.vy, (B.y - a.y) / dt, 0.8); }
      if (B.x === B.x && B.y === B.y) { a.x = B.x; a.y = B.y; } ab.sp = hypot(ab.vx, ab.vy); return hit; }
    function faceTo(a, x, y) { const ab = a.bh; ab.fa.x = x; ab.fa.y = y; ab.faceAt = ab.fa; }
    /* the heading turns toward the travel (or what he faces), never faster than he can bank; at rest he hangs three-quarters toward the view, his wings across it */
    function heading(a, dt) { const ab = a.bh; let want; if (ab.faceAt && hypot(ab.faceAt.x - a.x, ab.faceAt.y - a.y) > 0.3) want = atan2(ab.faceAt.y - a.y, ab.faceAt.x - a.x); else if (ab.sp > 1.2) want = atan2(ab.vy, ab.vx); else want = (a.side || -1) < 0 ? 1.25 : PI - 1.25;
      const d = angD(want, ab.hd), mxd = CFG.move.turn * (ab.faceAt ? 1.8 : 0.5) * dt, st2 = max(-mxd, min(mxd, d)); ab.hd += st2; ab.trS += ((dt > 0 ? st2 / dt : 0) - ab.trS) * ex(8, dt);
      const c = cos(ab.hd); if (c > 0.12) ab.face = 1; else if (c < -0.12) ab.face = -1; ab.faceAt = null; }
    /* his place: above and behind the pet, on his own side (the other Anima keeps the other), inside the view by his real extents, behind the pet in the draw order */
    const SP = { x: 0, y: 0 };
    function spot(a) { const ab = a.bh, Hv = CFG.hover, side = a.side || -1; let tx = me.x + side * Hv.side + ab.pvx * 0.22, ty = me.y - Hv.back + ab.pvy * 0.22;
      try { const W = X.W ? X.W() : 0, Hh = X.H ? X.H() : 0, s0 = sx(me.x), kx = sx(me.x + 1) - s0, y0 = sy(me.y);
        /* (BH-anim: at twice the size his wings pass the screen's edges by design, so his place is kept by his BODY: the chest inside the middle third of the view (both wings then show), the horn crest under the top bar; the crest's height is taken as an envelope so his place does not ride his own strokes) */
        if (W > 0 && Hh > 0 && kx > 1 && a.bhS) { anchorR(a.bhS, 'hornCrest', szPx(a), AO); const k = 1 - Math.exp(-max(0, min(0.1, g.t - (ab.crT || 0))) * 0.22); ab.crT = g.t; ab.crY = ab.crY == null || !(ab.crY === ab.crY) || AO.y < ab.crY ? AO.y : ab.crY + (AO.y - ab.crY) * k;
          const xl = me.x + (W * 0.36 - s0) / kx, xr = me.x + (W * 0.64 - s0) / kx, yt = me.y + (Hh * 0.115 - ab.crY - y0) / kx; tx = max(xl, min(xr, tx)); if (ty < yt) ty = min(yt, me.y - 0.25); } } catch (e) {}
      if (ty > me.y - 0.25) ty = me.y - 0.25;   // (never in front of the pet: he is drawn before it, so the pet stays in sight)
      SP.x = tx; SP.y = ty; return SP; }
    function hover(a, dt) { const ab = a.bh, dp = hypot(me.x - a.x, me.y - a.y);
      if (dt > 0 && ab.pmx != null) { ab.pvx = lerp(ab.pvx, (me.x - ab.pmx) / dt, ex(6, dt)); ab.pvy = lerp(ab.pvy, (me.y - ab.pmy) / dt, ex(6, dt)); } ab.pmx = me.x; ab.pmy = me.y;
      if (dp > 16) { const p = spot(a); a.x = p.x; a.y = p.y; ab.vx = ab.vy = 0; return; }   // (the pet was carried far off: he is there at once, as every Anima is)
      /* (BH-motion: he comes to his place on a long, slightly loose spring that knows how fast the pet goes: his push builds and dies away smoothly, he runs a
         little past where he stops and settles back; the further he is left behind, the harder he may push, so he always keeps up. Stepped in slices, the same at any frame rate) */
      const p = spot(a), M = CFG.follow; if (!(dt > 0)) return; const n = max(1, ceil(dt * 120)), h = dt / n, x0 = a.x, y0 = a.y; let x = a.x, y = a.y, vx = ab.vx, vy = ab.vy, ax = ab.ax, ay = ab.ay;
      const d = hypot(p.x - x, p.y - y), far = sstep(2, 5, d), lim0 = lerp(M.acc, M.far, far), w = M.w * (1 + 0.45 * far), pvx = ab.pvx, pvy = ab.pvy, mx = CFG.move.max * (1 + 0.25 * far);
      for (let i = 0; i < n; i++) { const br = cl(((vx - pvx) * vx + (vy - pvy) * vy) * 0.5), dk = 2 * M.z * w * (1 + (M.stop - 1) * br), lim = lim0 * (1 + (M.stop - 1) * br), jk = 1 - exp(-h * M.jerk * (1 + far + br)); let wx = w * w * (p.x - x) + dk * (pvx - vx), wy = w * w * (p.y - y) + dk * (pvy - vy); const wl = hypot(wx, wy); if (wl > lim) { wx *= lim / wl; wy *= lim / wl; } ax += (wx - ax) * jk; ay += (wy - ay) * jk; vx += ax * h; vy += ay * h; const vl = hypot(vx, vy); if (vl > mx) { vx *= mx / vl; vy *= mx / vl; } x += vx * h; y += vy * h; }
      ab.ax = ax; ab.ay = ay; ab.vx = (x - x0) / dt; ab.vy = (y - y0) / dt; if (step(a, dt)) { ab.ax *= 0.5; ab.ay *= 0.5; } else { ab.vx = vx; ab.vy = vy; ab.sp = hypot(vx, vy); } }

    /* ================= the mind ================= */
    const DUR = { cross: CFG.cross.end, bind: CFG.bind.end, sweep: CFG.sweep.end, star: CFG.star.end };
    const fit = (a, kind) => a.life > DUR[kind] + 0.08 && a.bh.cd[kind] <= 0;
    const FO = [], NB = [];
    function foes(a) { FO.length = 0; const R = CFG.ai.sight; for (const m of liv()) { if (!strikable(m)) continue; const d = hypot(m.x - me.x, m.y - me.y); if (d < R + m.r || hypot(m.x - a.x, m.y - a.y) < R * 0.8) FO.push(m); } return FO; }
    const CL = { x: 0, y: 0, n: 0, scat: 0 };
    /* the densest cluster of the non-boss foes (centre, count within r) and how scattered the whole pack is (mean distance from its centroid) */
    function cluster(L, r) { let cx = 0, cy = 0, n = 0; for (const m of L) if (!m.boss) { cx += m.x; cy += m.y; n++; } if (!n) { CL.n = 0; CL.scat = 0; return CL; } cx /= n; cy /= n; let sc = 0; for (const m of L) if (!m.boss) sc += hypot(m.x - cx, m.y - cy); CL.scat = sc / n;
      let best = null, bn = 0; for (const m of L) { if (m.boss) continue; let k = 0; for (const q of L) if (!q.boss && hypot(q.x - m.x, q.y - m.y) < r) k++; if (k > bn) { bn = k; best = m; } }
      let bx = 0, by = 0, c = 0; for (const q of L) if (!q.boss && hypot(q.x - best.x, q.y - best.y) < r) { bx += q.x; by += q.y; c++; } CL.x = bx / c; CL.y = by / c; CL.n = c; return CL; }
    const opening = m => m.stun > 0 || m.freeze > 0 || m.chill > 0 || (m.stunT > 0) || (m.bhHitT != null && g.t - m.bhHitT < CFG.ai.opening) || m.still || !(m.spd > 0);
    const CH = { kind: null, m: null, x: 0, y: 0, mode: null, chain: false };
    function choose(a) {
      const ab = a.bh, L = foes(a); if (!L.length) { ab.readyT.star = 0; return null; }
      const A = CFG.ai; let boss = null, nb = 0, close = 0, ccx = 0, ccy = 0, nearest = null, nd = 1e9;
      for (const m of L) { if (m.boss) { if (!boss || hypot(m.x - me.x, m.y - me.y) < hypot(boss.x - me.x, boss.y - me.y)) boss = m; } else nb++;
        const d = hypot(m.x - me.x, m.y - me.y) - m.r; if (d < A.close) { close++; ccx += m.x; ccy += m.y; } if (d < nd) { nd = d; nearest = m; } }
      CH.chain = false; CH.mode = null; CH.m = null;
      // enemies closing on the pet: into reach, then the sweep, its circle centred on himself
      if (close >= 1 && fit(a, 'sweep') && (close >= 2 || nd < A.close * 0.7 || !fit(a, 'cross'))) { CH.kind = 'sweep'; const k = 1 / close, cx = ccx * k, cy = ccy * k, dx = cx - me.x, dy = cy - me.y, dl = hypot(dx, dy) || 1, lim = min(dl, 1.1); CH.x = me.x + dx / dl * lim; CH.y = me.y + dy / dl * lim; return CH; }
      // an immovable boss (any boss: never moved): all six lances on it, Bind for its damage, the Cross between
      if (boss) { if (fit(a, 'star')) { CH.kind = 'star'; CH.m = boss; CH.mode = 'boss'; return CH; } if (fit(a, 'bind')) { CH.kind = 'bind'; CH.m = boss; return CH; } if (fit(a, 'cross')) { CH.kind = 'cross'; CH.m = boss; return CH; } }
      // a pack: scattered, it is bound (then struck where it gathers); gathered already, it is struck
      if (nb >= A.pack) { const c = cluster(L, A.cluster);
        if (c.scat > A.spread * 0.6 && fit(a, 'bind')) { CH.kind = 'bind'; CH.chain = true; return CH; }
        if (fit(a, 'star') && (c.n >= 3 || !fit(a, 'bind'))) { CH.kind = 'star'; CH.mode = 'pack'; CH.x = c.x; CH.y = c.y; return CH; }
        if (fit(a, 'bind')) { CH.kind = 'bind'; CH.chain = true; return CH; } }
      // a lone mobile target (one or two): the Cross leads; Starfall in a readable opening (or bound first, when both are ready)
      else if (nb > 0) { const m = nearest && !nearest.boss ? nearest : L.find(q => !q.boss);
        const sf = fit(a, 'star'); if (sf) ab.readyT.star += A.think;
        if (sf && opening(m)) { CH.kind = 'star'; CH.mode = 'lone'; CH.m = m; return CH; }   // (a readable opening: it is held, slowed, or still reeling from his last blow)
        if (fit(a, 'cross')) { CH.kind = 'cross'; CH.m = m; return CH; }   // (the Cross leads)
        if (sf && fit(a, 'bind') && pullable(m)) { CH.kind = 'bind'; CH.chain = true; return CH; }   // (the Cross spent and no opening: he makes one)
        if (sf && ab.readyT.star > 3) { CH.kind = 'star'; CH.mode = 'lone'; CH.m = m; return CH; } }
      if (fit(a, 'cross') && nearest) { CH.kind = 'cross'; CH.m = nearest; return CH; }
      return null; }

    /* ================= the attacks ================= */
    function start(a, kind, o) { const ab = a.bh, k = kOf(a); o = o || CH; ab.go = null; const A = ab.act = { kind, t: 0, k, id: CAST++, plan: planOf(a), hits: 0, m: null, tx: a.x, ty: a.y, end: DUR[kind] }; ab.cd[kind] = CFG[kind].cd; ab.casts[kind]++; ab.last = kind; ab.ax = ab.ay = 0;
      if (kind === 'cross') { const m = o.m || null; A.m = m; A.tx = m ? m.x : a.x + ab.face * 3; A.ty = m ? m.y : a.y + 1; A.sd = (A.tx >= a.x ? 1 : -1); A.c0 = -1; A.c1 = -1; A.D = 0; A.xf = 0; const f = fx(); if (f) f.cut(a); SND.cut(); }
      else if (kind === 'bind') bindStart(a, A, o);
      else if (kind === 'sweep') { A.dir = (a.side || -1) < 0 ? 1 : -1; A.pu = 0; A.u = 0; A.th0 = ab.hd + PI; A.done = 0; ab.hit.clear(); SND.draw(); }
      else if (kind === 'star') { A.mode = o.mode || (o.m ? (o.m.boss ? 'boss' : 'lone') : 'pack'); A.m = o.m || null; A.tx = A.m ? A.m.x : o.x; A.ty = A.m ? A.m.y : o.y; A.marked = 0; A.i = 0; ab.readyT.star = 0; SND.star(); }
      return A; }
    function endAct(a) { const ab = a.bh; if (!ab || !ab.act) return; const A = ab.act; ab.act = null; ab.thinkT = 0.08; if (A.kind === 'bind') release(a); }
    /* a clean cancel: the tethers let go, nothing pending in the cast lands (a crescent already loosed and a lance already marked are committed: they finish) */
    function interrupt(a) { const ab = a && a.bh; if (!ab) return; ab.go = null; if (!ab.act) return; const A = ab.act; ab.act = null; ab.thinkT = 0.15; if (A.kind === 'bind') release(a);
      if (A.kind === 'star' && A.marked) { for (let i = A.i; i < CFG.star.n; i++) lateLance(a, A, i); } }
    function act(a, dt) { const ab = a.bh, A = ab.act, t0 = A.t; A.t += dt; const t = A.t, cross = x => t0 < x && t >= x;
      if (A.kind === 'cross') crossStep(a, A, t0, t, dt, cross); else if (A.kind === 'bind') bindStep(a, A, t0, t, dt, cross); else if (A.kind === 'sweep') sweepStep(a, A, t0, t, dt, cross); else if (A.kind === 'star') starStep(a, A, t0, t, dt, cross);
      if (ab.act === A && t >= A.end) { const chain = A.kind === 'bind' && A.chain && A.n > 0; endAct(a); if (chain && fit(a, 'star')) { CH.kind = 'star'; CH.m = A.solo && A.solo.boss ? A.solo : null; CH.mode = CH.m ? 'boss' : 'pack'; CH.x = A.cx; CH.y = A.cy; start(a, 'star', CH); ab.chainN++; } } }

    /* ---- Scarlet Cross ---- */
    /* a blade's phase through its cut: 0 at rest, 0.5 exactly as the crescent leaves, 1 recovered (accelerating into the cut, easing out of it) */
    const slashPh = (t, tc) => { const w = CFG.cross.swing * 0.5; return t <= tc - w ? 0 : t < tc ? 0.5 * pow((t - (tc - w)) / w, 1.7) : 0.5 + 0.5 * eout((t - tc) / (w * 1.5)); };
    const CR = []; for (let i = 0; i < 6; i++) CR.push({ on: 0, a: null, cast: 0, idx: 0, ox: 0, oy: 0, ux: 0, uy: 0, ex: 0, ey: 0, s: 0, ps: 0, reach: 0, half: 0, dmg: 0, D: 0, hit: new Set(), t: 0, slot: i, n: 0 });
    function crossStep(a, A, t0, t, dt, cross) { const ab = a.bh, C = CFG.cross, T2 = ab.T, Xp = ab.X;
      if (A.m && !A.m.dead) { A.tx = A.m.x; A.ty = A.m.y; }
      brake(a, dt); faceTo(a, A.tx, A.ty); ab.aim.on = 1; ab.aim.x = A.tx; ab.aim.y = A.ty;
      Xp.slashL = slashPh(t, C.cuts[0]); Xp.slashR = slashPh(t, C.cuts[1]);
      T2.bank = A.sd * (0.17 * bump(t, 0, 0.16, 0.26, 0.4) - 0.17 * bump(t, 0.3, 0.42, 0.52, 0.74)); T2.pitch = -0.08 * bump(t, 0, 0.05, 0.1, 0.18) + 0.2 * bump(t, 0.1, 0.24, 0.5, 0.8); T2.z = CFG.hover.zAtk; T2.glow = 1; T2.eye = 1; T2.jaw = 0.3 + 0.3 * bump(t, 0.16, 0.24, 0.5, 0.7); T2.s1 = 0.94; T2.s0 = 1; T2.beat = 0.15; T2.joint = 0.8; T2.charge = 0.5;
      /* (BH-anim) the body through the Cross. Anticipation: he rears a little and turns his left shoulder back, the first blade cocked from the first frame; the second is raised while the first cuts (its follow-through is the second's wind-up); the upper pair flares as a counterweight; after the second cut he sags and recovers */
      { const c0 = C.cuts[0], c1 = C.cuts[1], w = C.swing * 0.5; Xp.windL = bump(t, 0, 0.06, c0 - w * 0.6, c0 - w * 0.25); Xp.windR = bump(t, 0.05, c0 - 0.02, c1 - w * 0.6, c1 - w * 0.25);
        /* (BH-motion: his whole weight goes into it: gathered back and down with the first blade, the hips thrown round and forward ahead of each cut and the chest after them, caught again on the far side, the second cut the heavier; then he runs on past it, sinks, and rocks back to his place) */
        Xp.twist = 0.75 * bump(t, 0, 0.07, c0 - w * 0.8, c0 - 0.05) - 0.75 * bump(t, c0 - w * 0.7, c0 - 0.02, c0 + 0.03, c1 - w * 0.6) + 0.95 * bump(t, c1 - w * 0.7, c1 - 0.02, c1 + 0.08, C.end - 0.06);
        Xp.lunge = -0.85 * bump(t, 0, 0.07, c0 - w * 0.85, c0 - 0.06) + 0.6 * bump(t, c0 - w * 0.75, c0 - 0.01, c0 + 0.03, c0 + 0.1) - 0.35 * bump(t, c0 + 0.05, c0 + 0.09, c1 - w * 0.75, c1 - 0.07) + bump(t, c1 - w * 0.75, c1 - 0.01, c1 + 0.07, c1 + 0.24) - 0.3 * bump(t, c1 + 0.2, c1 + 0.29, C.end - 0.08, C.end); Xp.rear = 0.45 * bump(t, 0, 0.06, c0 - 0.1, c0); Xp.flare = 0.5 * bump(t, 0.02, 0.12, c1 + 0.02, c1 + 0.25); T2.settle = 0.55 * bump(t, c1 + 0.03, c1 + 0.09, c1 + 0.2, C.end); }
      for (let i = 0; i < 2; i++) if (cross(C.cuts[i])) loose(a, A, i); }
    /* a crescent leaves: from his floor point toward the target as it stands now, its edge a diagonal (the second the opposing one) */
    function loose(a, A, i) { const C = CFG.cross; let cr = null; for (const q of CR) if (!q.on) { cr = q; break; } if (!cr) { cr = CR[0]; for (const q of CR) if (q.t > cr.t) cr = q; }
      const dx = A.tx - a.x, dy = A.ty - a.y, D = hypot(dx, dy) || 1, ux = dx / D, uy = dy / D, an = (i ? -1 : 1) * C.ang, px = -uy, py = ux;
      cr.on = 1; cr.a = a; cr.cast = A.id; cr.idx = i; cr.ox = a.x; cr.oy = a.y; cr.ux = ux; cr.uy = uy; cr.ex = px * cos(an) + ux * sin(an); cr.ey = py * cos(an) + uy * sin(an); cr.s = 0; cr.ps = 0; cr.D = D; cr.reach = max(C.minS, min(C.maxS, D + C.over)); cr.half = C.half; cr.dmg = A.plan.cross[i]; cr.hit.clear(); cr.t = 0; cr.n = 0; cr.A = A;
      if (i) A.c1 = cr.slot; else A.c0 = cr.slot; A.D = D; SND.snap(i); const f = fx(); if (f) f.loose(cr, a); }
    /* the crescents travel in game time; each step its edge sweeps the floor between where it was and where it is: an enemy inside that swept strip is cut once */
    function crescents(dt) { if (!(dt > 0)) return; for (const cr of CR) { if (!cr.on) continue; const C = CFG.cross; cr.t += dt; cr.ps = cr.s; cr.s = min(cr.reach, cr.s + C.spd * dt);
        const det = cr.ux * cr.ey - cr.uy * cr.ex; if (abs(det) > 1e-4) for (const m of liv()) { if (cr.hit.has(m)) continue; const rx = m.x - cr.ox, ry = m.y - cr.oy, al = (rx * cr.ey - ry * cr.ex) / det, be = (cr.ux * ry - cr.uy * rx) / det, pad = (m.r || 0.4) * 1.1;
          if (al >= cr.ps - pad && al <= cr.s + pad && abs(be) <= cr.half + pad) { cr.hit.add(m); cr.n++; if (cr.a && S.list.includes(cr.a)) { blow(cr.a, m, cr.dmg, 'cross', cr.cast, cr.idx, { kb: 2 }); if (cr.A) cr.A.hits++; } } }
        // the second crescent crossing the first's path at the target: the X's white flash and its gold sparks (a picture and a sound: no third hit)
        if (cr.idx === 1 && cr.ps < cr.D && cr.s >= cr.D && cr.A && !cr.A.xf) { cr.A.xf = 1; const f = fx(); if (f) f.xflash(cr.ox + cr.ux * cr.D, cr.oy + cr.uy * cr.D, cr.ux, cr.uy, cr.ex, cr.ey); SND.xflash(); shk(3, 0.12); }
        if (cr.s >= cr.reach) { cr.on = 0; cr.a = null; cr.A = null; } } }

    /* ---- Aether Bind ---- */
    function bindStart(a, A, o) { const ab = a.bh, C = CFG.bind, L = ab.tg; L.length = 0;
      for (const m of liv()) { if (!strikable(m)) continue; if (hypot(m.x - a.x, m.y - a.y) > C.reach + m.r) continue; let ok = true; try { ok = !X.los || X.los(me.x, me.y, m.x, m.y) || X.los(a.x, a.y, m.x, m.y); } catch (e) {} if (ok) L.push(m); }
      L.sort((p, q) => (q.boss ? 1 : 0) - (p.boss ? 1 : 0) || hypot(p.x - me.x, p.y - me.y) - hypot(q.x - me.x, q.y - me.y)); if (L.length > C.max) L.length = C.max;
      A.n = L.length; A.chain = !!o.chain && ab.cd.star <= C.end; A.solo = L.length === 1 ? L[0] : null; A.teth = 0; A.snap = 0;
      // the centre the eligible are drawn to: their centroid, put on walkable ground
      let cx = 0, cy = 0, c = 0; for (const m of L) if (pullable(m)) { cx += m.x; cy += m.y; c++; } if (c) { cx /= c; cy /= c; } else if (L.length) { cx = L[0].x; cy = L[0].y; } else { cx = a.x; cy = a.y; }
      try { const p = X.walkPoint(cx, cy, { r: 0.4, mv: 0, x: c ? cx : a.x, y: c ? cy : a.y }); if (p && p.x === p.x) { cx = p.x; cy = p.y; } } catch (e) {} A.cx = cx; A.cy = cy; A.pn = c;
      // a tendril each (0..7); with fewer than eight targets the spare ones coil the same captives (a look: the damage is one event per enemy)
      for (let i = 0; i < 8; i++) { const e = ab.td[i]; e.on = L.length ? 1 : 0; e.m = L.length ? L[i % L.length] : null; e.spare = i >= L.length ? 1 : 0; e.tension = 0; e.pulse = 0; e.wrap = 0; if (e.m) { e.x = e.m.x; e.y = e.m.y; e.z = (e.m.r || 0.4) * 0.8; } }
      SND.fan(); }
    function release(a) { const ab = a.bh; for (const e of ab.td) { e.on = 0; e.m = null; } }
    function bindStep(a, A, t0, t, dt, cross) { const ab = a.bh, C = CFG.bind, T2 = ab.T, Xp = ab.X, L = ab.tg;
      brake(a, dt); faceTo(a, A.cx, A.cy); ab.aim.on = 1; ab.aim.x = A.cx; ab.aim.y = A.cy;
      const reel = sstep(C.wrap, C.snap, t), rec = sstep(C.snap, C.snap + 0.3, t);
      T2.z = CFG.hover.z + 0.25 * bump(t, 0, C.fan, C.snap - 0.1, C.snap + 0.1); T2.pitch = -0.1 * bump(t, 0, C.fan, C.wrap, C.snap) + 0.16 * bump(t, C.snap - 0.05, C.snap, C.snap + 0.1, C.end); T2.s0 = 1; T2.s1 = 0.98 - 0.12 * reel * (1 - rec); T2.s2 = 0.95; T2.beat = 0.5 * (1 - reel) + 0.15;
      T2.tglow = 0.7 + 0.3 * sstep(0, C.wrap, t) + 0.5 * bump(t, C.snap - 0.04, C.snap, C.snap + 0.05, C.snap + 0.3); T2.star = 0.9; T2.jaw = 0.2 + 0.5 * bump(t, C.snap - 0.1, C.snap, C.snap + 0.1, C.snap + 0.35); T2.charge = 0.55; T2.settle = 0.7 * bump(t, C.snap, C.snap + 0.05, C.snap + 0.12, C.end); T2.joint = 0.7;
      /* (BH-anim) the body through the Bind: he rears and flares all six wings while the eight tendrils stand out in a fan; throws them with one heavy downstroke (the stroke is timed to it); leans back against the reel, wings drawing in; at the snap the wings cinch with the tendrils and he recoils, then opens again */
      { Xp.rear = 0.85 * bump(t, 0, C.fan * 0.6, C.fan + 0.02, C.wrap) + 0.4 * reel * (1 - sstep(C.snap - 0.05, C.snap + 0.05, t)); Xp.flare = bump(t, 0, C.fan * 0.7, C.fan + 0.04, C.wrap + 0.05) + 0.6 * bump(t, C.snap + 0.12, C.snap + 0.25, C.end - 0.15, C.end); Xp.tfan = bump(t, 0, C.fan * 0.55, C.fan, C.fan + 0.1);
        const cin = bump(t, C.snap - 0.07, C.snap, C.snap + 0.1, C.snap + 0.34); Xp.tuckL = Xp.tuckR = 0.25 * reel * (1 - rec) + 0.75 * cin; Xp.recoil = 0.8 * bump(t, C.snap - 0.01, C.snap + 0.04, C.snap + 0.12, C.snap + 0.45); Xp.lunge = -0.8 * bump(t, 0, C.fan * 0.55, C.fan - 0.02, C.fan + 0.07) + 0.95 * bump(t, C.fan, C.fan + 0.1, C.wrap - 0.08, C.wrap + 0.06) - 0.65 * sstep(C.wrap, C.snap - 0.12, t) * (1 - sstep(C.snap - 0.06, C.snap - 0.01, t)) - bump(t, C.snap - 0.05, C.snap + 0.01, C.snap + 0.1, C.snap + 0.3) + 0.25 * bump(t, C.snap + 0.24, C.snap + 0.32, C.end - 0.06, C.end);   /* (gathered, thrown after the tendrils, leaning his weight back against the reel, one hard haul at the snap, and rocking forward out of it) */
        Xp.twist = 0; Xp.shake = 0.3 * reel * (1 - sstep(C.snap - 0.03, C.snap, t));
        if (t < C.fan) { ab.syT = C.fan - t; ab.syP = 0; T2.beat = 0.9; } else if (t < C.wrap + 0.12) { T2.beat = 0.9; ab.hur = 0.95; } }   /* (BH-motion: all the wings are swept back as he rears, and swung round to the front with the throw) */
      if (cross(C.wrap)) { A.teth = 1; SND.wrap(); const f = fx(); if (f) for (let i = 0; i < 8; i++) if (ab.td[i].on) f.wrapped(a, i, ab.td[i]); }
      // the pull: each eligible captive toward its place round the centre, arriving as the tendrils tighten (the game's mover: walls and edges hold)
      if (t > C.wrap && t0 < C.snap && A.pn > 0) { const te = min(t, C.snap), ts = max(t0, C.wrap), rem = C.snap - ts, fr = rem > 1e-4 ? min(1, (te - ts) / rem) : 1; let j = 0;
        for (let i = 0; i < L.length; i++) { const m = L[i]; if (!pullable(m)) continue; const an = j * 2.399963 + 0.6, rr = A.pn > 1 ? C.ring * sqrt((j + 0.5) / A.pn) * 1.6 : 0, gx = A.cx + cos(an) * rr, gy = A.cy + sin(an) * rr; j++;
          const dx = (gx - m.x) * fr, dy = (gy - m.y) * fr; if (abs(dx) + abs(dy) > 1e-5) { try { X.moveEnt(m, dx, dy); } catch (e) {} m.kbx = m.kby = 0; } } }
      // the tendrils: fanning out (each a beat after the last), taut once wrapped, a pulse down each as it straightens, loosed after the snap
      for (let i = 0; i < 8; i++) { const e = ab.td[i]; if (!e.on) continue; const m = e.m; if (!m || m.dead) { e.on = 0; e.m = null; continue; } e.x = m.x; e.y = m.y; e.z = (m.r || 0.4) * 0.8;
        const ti = C.fan + i * C.lead; e.tension = t < C.snap ? 0.25 * sstep(0, C.fan, t) + 0.75 * sstep(ti, C.wrap, t) : 1 - sstep(C.snap + 0.04, C.snap + 0.34, t); e.wrap = t < C.snap ? sstep(C.wrap - 0.08, C.wrap + 0.06, t) * (0.6 + 0.4 * reel) : 1 - sstep(C.snap, C.snap + 0.2, t);
        const pt = t - (C.wrap - 0.05 + i * 0.012); e.pulse = pt > 0 && pt < 0.22 ? pt / 0.22 : (t > C.snap - 0.08 && t < C.snap + 0.1 ? (t - (C.snap - 0.08)) / 0.18 : 0); }
      // the snap: one full damage event per tethered enemy (each distinct enemy once, however many tendrils hold it)
      if (cross(C.snap)) { A.snap = 1; for (let i = 0; i < L.length; i++) { const m = L[i]; if (!m || m.dead) continue; blow(a, m, A.plan.bind, 'bind', A.id, 0, { stun: m.boss ? 0 : 0.35 }); A.hits++; const f = fx(); if (f) f.snap(m.x, m.y, (m.r || 0.4)); }
        SND.bass(); shk(5, 0.2); const f = fx(); if (f) f.bindPulse(A.cx, A.cy); }
      if (t >= C.snap + 0.36) release(a); }

    /* ---- Eclipse Sweep ---- */
    function sweepStep(a, A, t0, t, dt, cross) { const ab = a.bh, C = CFG.sweep, T2 = ab.T, Xp = ab.X;
      brake(a, dt); const u = cl((t - C.t0) / (C.t1 - C.t0)), ue = u * u * (3 - 2 * u);
      T2.z = lerp(CFG.hover.z, max(C.z, 1.8), sstep(0, C.t0, t) * (1 - sstep(C.t1, C.end, t)));   /* (BH-anim: he dips less: the tail's reach is the model's to keep at any height, and at 1.8 tiles his body and tucked wings pass over the pet, not across it) */ T2.bank = A.dir * (0.2 * sstep(0, C.t0, t) * (1 - sstep(C.t1 - 0.1, C.flick, t))); T2.pitch = 0.1 * bump(t, 0, C.t0, C.t1, C.end); T2.s0 = 1; T2.s1 = 0.82 + 0.16 * ue; T2.s2 = 0.7; T2.brake = 0.6 * (1 - sstep(C.t1, C.end, t)); T2.beat = 0.1; T2.joint = 0.9; T2.glow = 0.6; T2.charge = 0.5; T2.settle = 0.5 * bump(t, C.t1, C.t1 + 0.06, C.flick, C.end);
      /* (BH-anim) the body through the Sweep: while the tail is drawn in he coils AGAINST the turn and looks into it over the dropped shoulder (the model turns the head from the twist); through the turn the wings are tucked, the inside ones hard, the outside ones half; as it ends they are thrown open to stop it (the air brake), then he settles */
      { const k = sstep(0, C.t0 * 0.8, t) * (1 - sstep(C.t1 - 0.1, C.t1 + 0.08, t)); Xp.twist = -A.dir * 0.95 * bump(t, 0, C.t0 * 0.5, C.t0 * 0.8, C.t0 + 0.05) + A.dir * 0.75 * bump(t, C.t0, C.t0 + 0.12, C.t1, C.t1 + 0.1) - A.dir * 0.4 * bump(t, C.t1 + 0.05, C.t1 + 0.15, C.flick, C.end);   /* (the coil, the hips pulling him round, and the turn's own weight carrying the chest past before it comes back) */
        Xp.lunge = -0.9 * bump(t, 0, C.t0 * 0.6, C.t0 * 0.85, C.t0 + 0.08) + 0.4 * bump(t, C.t0, C.t0 + 0.15, C.t1 - 0.1, C.t1 + 0.02) - 0.6 * bump(t, C.t1 - 0.03, C.t1 + 0.06, C.t1 + 0.14, C.end);
        Xp.tuckL = k * (A.dir > 0 ? 0.8 : 0.42); Xp.tuckR = k * (A.dir > 0 ? 0.42 : 0.8); Xp.flare = 0.9 * bump(t, C.t1 - 0.04, C.t1 + 0.07, C.flick - 0.04, C.end - 0.02); Xp.rear = 0.35 * bump(t, C.t1 - 0.02, C.t1 + 0.08, C.flick, C.end); T2.jaw = 0.25 + 0.35 * bump(t, C.t0 - 0.05, C.t0 + 0.05, C.t1, C.t1 + 0.1); T2.eye = 1; }
      if (t < C.t0) { Xp.tailMode = 'draw'; Xp.tailK = sstep(0, C.t0 * 0.85, t); Xp.sweep = 0; Xp.spin = A.dir * 0.002; }   /* (a breath of spin: the model learns which way the turn will go before it starts) */
      else if (t < C.t1 || !A.done) { Xp.tailMode = 'sweep'; Xp.tailK = 1; Xp.sweep = ue; Xp.spin = A.dir * TAU * ue; }
      else if (t < C.flick) { Xp.tailMode = 'flick'; Xp.tailK = (t - C.t1) / (C.flick - C.t1); Xp.sweep = 1; Xp.spin = 0; }
      else { Xp.tailMode = 'rest'; Xp.tailK = 0; Xp.sweep = 0; Xp.spin = 0; }
      if (cross(C.t0)) SND.sweep();
      // the front: the floor sector the tail and its wave swept this step; each enemy inside it takes the whole cast once (a set per cast: no seam, no segments)
      if (t > C.t0 && !A.done) { const d0 = A.pu * TAU, d1 = ue * TAU; A.u = ue;
        for (const m of liv()) { if (ab.hit.has(m)) continue; const rx = m.x - a.x, ry = m.y - a.y, d = hypot(rx, ry), mr = m.r || 0.4; if (d > C.R + mr) continue;
          let inSec = d < 0.55 + mr; if (!inSec) { let de = (A.dir * (atan2(ry, rx) - A.th0)) % TAU; if (de < 0) de += TAU; const pad = asin(min(1, mr / d)); inSec = (de >= d0 - pad && de <= d1 + pad) || (de - TAU >= d0 - pad && de - TAU <= d1 + pad) || (de + TAU <= d1 + pad && de + TAU >= d0 - pad); }
          if (inSec) { ab.hit.add(m); blow(a, m, A.plan.sweep, 'sweep', A.id, 0, { kb: 3.5 }); A.hits++; const f = fx(); if (f) f.sweepHit(m.x, m.y, rx / (d || 1), ry / (d || 1)); } }
        const f = fx(); if (f) f.front(a, A, a.x, a.y, A.th0 + A.dir * d0, A.th0 + A.dir * d1, C.R);
        A.pu = ue; if (ue >= 1) { A.done = 1; SND.reson(); shk(4, 0.18); } }
      if (cross(C.t1 + 0.02)) { const f = fx(); if (f) f.flick(a); } }

    /* ---- Starfall ---- */
    function starStep(a, A, t0, t, dt, cross) { const ab = a.bh, C = CFG.star, T2 = ab.T, Xp = ab.X, P8 = ab.sp8;
      brake(a, dt); if (!A.marked && A.m && !A.m.dead) { A.tx = A.m.x; A.ty = A.m.y; } faceTo(a, A.tx, A.ty); ab.aim.on = 1; ab.aim.x = A.tx; ab.aim.y = A.ty;
      T2.z = CFG.hover.z + 0.5 * sstep(0, C.first, t) * (1 - sstep(C.end - 0.3, C.end, t)); T2.s0 = 1; T2.s1 = 1; T2.s2 = 1; T2.beat = 0.08; T2.pitch = -0.12 * bump(t, 0, C.mark, C.first + 0.5, C.end); T2.star = 1; T2.joint = 1; T2.charge = 0.7; T2.look = 0.3; T2.jaw = 0.15 + 0.5 * bump(t, C.first + 5 * C.gap - 0.1, C.first + 5 * C.gap, C.first + 5 * C.gap + 0.15, C.end);
      /* (BH-anim) the body through Starfall: he rises with his chest out; each wing in turn snaps out to point as its pulse runs to the tip (the model springs it past its mark), holds, stabs down as its lance is called and lets go; after the last lance all six spread wide, then ease */
      { const tl5 = C.first + (C.n - 1) * C.gap; Xp.rear = 0.4 * sstep(0, C.mark, t) * (1 - sstep(tl5, tl5 + 0.3, t)); Xp.flare = bump(t, tl5 + 0.03, tl5 + 0.13, C.end - 0.25, C.end);
        Xp.lunge = -0.7 * sstep(0, C.mark, t) * (1 - sstep(C.first - 0.12, C.first - 0.02, t));   /* (he rises gathered, and stabs his weight down into each lance; the last is the heaviest) */
        for (let i = 0; i < 6; i++) { const tl = C.first + i * C.gap; Xp.lunge += (i === 5 ? 1 : 0.42) * bump(t, tl - 0.07, tl - 0.005, tl + 0.02, tl + (i === 5 ? 0.3 : 0.09)); }
        for (let i = 0; i < 6; i++) { const tp = C.open + i * C.openGap, tl = C.first + i * C.gap; Xp.pt[i] = cl(sstep(tp, tp + 0.06, t) * (1 - sstep(tl + 0.04, tl + 0.26, t)) - 0.5 * bump(t, tl - 0.08, tl - 0.015, tl + 0.02, tl + 0.12)); } }
      // a pulse runs to the tip of each wing in turn (each lights its sigil); and again as its lance is called down
      for (let i = 0; i < 6; i++) { const tp = C.open + i * C.openGap, ti = C.first + i * C.gap - 0.1; Xp.wp[i] = max(t > tp && t < tp + 0.2 ? (t - tp) / 0.2 : 0, t > ti && t < ti + 0.12 ? (t - ti) / 0.12 : 0); if (cross(tp + 0.18)) SND.sigil(i); }
      // the impact circles are marked here and do not move again: a target that walks out of its circle escapes that lance
      if (cross(C.mark)) { A.marked = 1; let cx = A.tx, cy = A.ty; if (A.mode === 'pack') { let sx2 = 0, sy2 = 0, n = 0; for (const m of liv()) if (!m.boss && strikable(m) && hypot(m.x - cx, m.y - cy) < CFG.ai.cluster + 0.6) { sx2 += m.x; sy2 += m.y; n++; } if (n) { cx = sx2 / n; cy = sy2 / n; } }
        A.cx = cx; A.cy = cy; for (let i = 0; i < 6; i++) { const an = i * TAU / 6 + 0.52, rr = A.mode === 'pack' ? C.ring : 0; P8[i * 2] = cx + cos(an) * rr; P8[i * 2 + 1] = cy + sin(an) * rr; }
        const f = fx(); if (f) f.marks(a, A, P8, C.R); }
      for (let i = A.i; i < C.n; i++) { const ti = C.first + i * C.gap; if (t >= ti) { if (!A.marked) { A.marked = 1; A.cx = A.tx; A.cy = A.ty; for (let j = 0; j < 6; j++) { P8[j * 2] = A.tx; P8[j * 2 + 1] = A.ty; } } lance(a, A, i, P8[i * 2], P8[i * 2 + 1]); A.i = i + 1; } else break; } }
    function lance(a, A, i, x, y) { const C = CFG.star, last = i === C.n - 1; let n = 0; for (const m of liv()) { if (hypot(m.x - x, m.y - y) > C.R + (m.r || 0.4)) continue; blow(a, m, A.plan.star[i], 'star', A.id, i, { stun: last && !m.boss ? 0.3 : 0 }); n++; } A.hits += n;
      SND.lance(i, last); shk(last ? 6 : 2.5, last ? 0.25 : 0.1); const f = fx(); if (f) f.impact(x, y, C.R, i, last, n); }
    /* a marked lance whose cast was cut short still falls at its time (committed), through a small queue */
    const LQ2 = []; function lateLance(a, A, i) { const C = CFG.star, P8 = a.bh.sp8; LQ2.push({ a, A, i, x: P8[i * 2], y: P8[i * 2 + 1], t: max(0, C.first + i * C.gap - A.t) }); }
    function lateStep(dt) { for (let n = LQ2.length - 1; n >= 0; n--) { const q = LQ2[n]; q.t -= dt; if (q.t <= 0) { LQ2.splice(n, 1); if (S.list.includes(q.a)) lance(q.a, q.A, q.i, q.x, q.y); } } }

    /* ================= the pose: every field, every frame, from the simulation ================= */
    const MODES = { rest: 1, draw: 1, sweep: 1, flick: 1 };
    const en1 = ab => ab.en >= 0 && ab.en < CFG.enter + 0.4;
    function poseOf(a, dt) {
      const ab = a.bh, P = a.bhS, T2 = ab.T, C2 = ab.C, Xp = ab.X, k = kOf(a), Tz = T(); if (!P) return;
      ab.clock += dt;
      // flight's own share: the stroke quickens with speed, the lower pair brakes when he slows, he banks into his turns, the nose dips into a run
      const sp = ab.sp, accl = dt > 0 ? (sp - ab.sp0) / dt : 0; ab.sp0 = sp; ab.accS = lerp(ab.accS, max(-30, min(30, accl)), ex(6, dt)); const run = sstep(0.4, 4.6, sp);
      { const vw = ab.act || a.bhUlt || (en1(ab) && ab.en > CFG.enter * 0.6) ? 1 : 0; ab.vg += (vw - ab.vg) * ex(vw > ab.vg ? 24 : 2.2, dt); }
      if (!ab.act && !a.bhUlt && ab.lift > 0.01) { T2.z += 0.9 * ab.lift; T2.s2 -= 0.3 * ab.lift; T2.s1 -= 0.08 * ab.lift; }   // (an enemy's warning under his wings: he rises and draws the lower pair in, so the telegraph reads)
      const clm = cl((T2.z - C2.z) * 1.3);   // (a climb under way: the height he is asked for is above him)
      if (!ab.act && !a.bhUlt) { T2.beat += 0.07 + 0.36 * run + 0.3 * clm; T2.brake += cl(-ab.accS / 6); T2.pitch += 0.1 * run + 0.014 * max(-7, min(5, ab.accS)); T2.s0 -= 0.05 * run; T2.s1 -= 0.1 * run; T2.s2 -= 0.14 * run; }
      /* the heading he SHOWS. His spread wings are presented to the camera in every state (the model: yaw 1 = facing the view, 0 = side-on, where six
         wings are a line): the heading he fights on (ab.hd) only leans him toward his target, 5 to 15 degrees off the view, to its side of the screen.
         The Eclipse Sweep's full turn is the one exception (spin). His banking follows the turn he shows, as an accent. */
      { const cxh = cos(ab.hd), lat = sstep(0.12, 0.92, abs(cxh)); if (ab.shF == null) { ab.shF = cxh >= 0 ? 1 : -1; ab.shY = 0.95 - 0.12 * lat; ab.shH = PI / 2; ab.shR = 0; } if (cxh > 0.2) ab.shF = 1; else if (cxh < -0.2) ab.shF = -1;
        ab.shY += (0.95 - 0.12 * lat - ab.shY) * ex(1.8 + 3.2 * ab.vg, dt); const hs = ab.shF > 0 ? ab.shY * PI / 2 : PI - ab.shY * PI / 2, rr = dt > 0 ? (hs - ab.shH) / dt : 0; ab.shH = hs; ab.shR = lerp(ab.shR, max(-3, min(3, rr)), ex(8, dt)); }
      T2.bank += max(-0.22, min(0.22, -ab.shR * 0.11 - 0.035 * (ab.vx || 0) * (sp > 0.6 ? 1 : 0)));
      // the last five seconds: the star and the joints brighten, the tendrils stir (the judgement is near)
      const fin5 = a.st === 'fight' && ab.ready && a.life < 5 ? 1 - max(0, a.life) / 5 : 0; ab.fin5 = fin5;
      /* (BH-notes: 'reduce brightness slightly during idle and intensify during attacks') the tendrils gather light with the wind-up of each move, stand at their brightest on the blow and let it go; its own clock, through the pose's springs */
      { const A3 = ab.act; if (A3 && A3.kind !== 'bind') { const q = A3.t, C3 = CFG[A3.kind], pk = A3.kind === 'cross' ? bump(q, 0, C3.cuts[0], C3.cuts[1] + 0.06, C3.end) : A3.kind === 'sweep' ? bump(q, 0, C3.t0 + 0.08, C3.t1, C3.end) : A3.kind === 'star' ? bump(q, 0, C3.first, C3.first + C3.gap * (C3.n - 1), C3.end) : 0; if (pk > 0) { T2.tglow = max(T2.tglow, 0.5 + 0.8 * pk); T2.eye = max(T2.eye, 0.6 + 0.4 * pk); } } else if (A3) T2.eye = max(T2.eye, 0.6 + 0.4 * sstep(0, CFG.bind.wrap, A3.t) * (1 - sstep(CFG.bind.snap + 0.1, CFG.bind.end, A3.t))); }
      if (fin5 > 0) { T2.star = max(T2.star, 0.6 + 0.4 * fin5); T2.joint = max(T2.joint, 0.4 + 0.5 * fin5); T2.tglow = max(T2.tglow, 0.5 + 0.4 * fin5); T2.charge = max(T2.charge, 0.2 + 0.4 * fin5); }
      // the arrival: he comes down from above, the chest star lights, the six wings unfold in sequence; the leaving: the wings fold and he thins away
      /* (BH-anim) he comes down curled in his own wings, the tail coiled under him; the star lights, he uncurls and the pairs unfurl in turn (the model: main, upper, lower); they stretch past full, he rears and roars, and the first heavy downstroke falls as the stretch lets go (the stroke is timed to it) */
      const en = ab.en; if (en >= 0 && en < CFG.enter + 0.6) { const E = CFG.enter, e = cl(en / E); Xp.unfold = sstep(0.12, 0.92, e); T2.z = CFG.hover.z + 5.5 * (1 - eout(cl(en / (E * 0.7)))); T2.star = 1; T2.joint = 0.3 + 0.7 * e; if (en < E + 0.3) T2.s0 = T2.s1 = T2.s2 = 1;
        if (!ab.act) { T2.beat = 0.12 + 0.85 * bump(en, E * 0.86, E * 0.93, E + 0.3, E + 0.6); if (en < E * 0.93) { ab.syT = E * 0.93 - en; ab.syP = 0; } } T2.brake = 0.8 * bump(en, E * 0.4, E * 0.7, E * 0.88, E + 0.1); T2.tglow = e; T2.charge = 0.3 + 0.5 * bump(en, E * 0.7, E * 0.9, E, E + 0.4); T2.roar = bump(en, E * 0.82, E * 0.9, E, E + 0.2); T2.jaw = 0.1 + 0.8 * T2.roar;
        if (!ab.act) { Xp.bow = 1 - sstep(0.08, 0.5, e); Xp.flare = bump(en, E * 0.74, E * 0.86, E * 0.93, E + 0.1); Xp.rear = 0.75 * bump(en, E * 0.78, E * 0.88, E + 0.05, E + 0.4); Xp.shake = 0.3 * T2.roar; if (e < 0.75) { Xp.tailMode = 'draw'; Xp.tailK = 1 - sstep(0.3, 0.75, e); } }
        if (en < E * 0.7) C2.z = T2.z; }
      else if (ab.ready || a.st !== 'enter') Xp.unfold = 1;
      /* the leaving: a last beat, then he bows his head, the wings fold round him, the tail coils in, and he thins away upward */
      if (a.st === 'leave') { const u = cl((a.lv || 0) / 0.7); Xp.dissolve = max(Xp.dissolve, u); T2.s0 = T2.s1 = T2.s2 = 0.35; T2.z = CFG.hover.z + 1.6 * u; T2.tglow = 0.2; T2.star = 0.3; T2.beat = 0.6; Xp.bow = sstep(0, 0.55, u); Xp.tailMode = 'draw'; Xp.tailK = sstep(0, 0.8, u); }
      if (a.bhUlt && UL && UL.pose) { try { UL.pose(a, T2, Xp, C2); } catch (e) { wn('ult pose', e); }
        /* (BH-motion) the judgement's climb: two whole sweeps from behind him to the front, the deepest and strongest he makes, each heaving him up; then the wings swing out wide and are held there, dead still, until the blast */
        const J = UL.state, U = UL.UT; if (J && U && J.t < U.det) { if (J.t < U.asc + 0.52) { T2.beat = 1; C2.beat = max(C2.beat, 0.9); ab.hur = 1.6; } else ab.hold = 1; }
        /* his weight in the judgement: he leans back as the sphere gathers, throws head and chest into the beam as it leaves, is driven back and holds against it, and pitches forward when it lets go */
        if (J && U) { const q = J.t; Xp.lunge = -0.7 * sstep(U.asc + 0.4, U.conv - 0.35, q) * (1 - sstep(U.conv - 0.14, U.conv - 0.04, q)) + 0.9 * bump(q, U.conv - 0.13, U.conv - 0.02, U.conv + 0.03, U.conv + 0.14) - 0.8 * sstep(U.conv + 0.06, U.conv + 0.22, q) * (1 - sstep(U.det + 0.3, U.det + 0.9, q)); }   /* (BH-body: he holds his weight back through the silence, dead still, and leans into the blast's shock front before he comes forward again: rocking forward inside those 0.15 s moved the wings more than the beam's own tremble had) */ }
      /* (BH-anim) the judgement's rise stops under the top bar: what his crown would pass it by is taken off the height he is asked for (eased, on the clock) */
      { let want = 0; if (a.bhUlt) { try { const Hh = X.H ? X.H() : 0; if (Hh > 0) { anchorR(P, 'hornCrest', szPx(a), AO); const top = sy(a.y) + AO.y - 0.93 * Tz * max(0, T2.z - ab.zHud - P.z), JU = UL && UL.state, lim = Hh * (0.075 + 0.055 * (1 - sstep(0.55, 1.1, JU ? JU.t : 9)));   /* (and more room in the first half second, for the head he throws up as he rears with the first stroke) */   /* (BH-body: where his crest will be when he has climbed as far as he means to, not where it is: the correction came after it, and his crest passed under the bar on the way up; the bar's edge is at 0.06 of the height, he may climb nearly to it) */ want = max(0, min(2.4 /* (1.8 before: on a short phone, 375 x 667, the larger head's crest was under the top bar through the charge) */, ab.zHud + (lim - top) / Tz)); } } catch (e) {} } ab.zHud += (want - ab.zHud) * ex(a.bhUlt ? (want > ab.zHud ? 14 : 5) : 2, dt);   /* (BH-body: held down at once, let up gently) */ if (ab.zHud > 0.005) T2.z -= ab.zHud; }
      // a little life in the hover: breathing, the wings' small independent adjustments, the star's slow pulse
      const t = ab.clock; T2.s0 += 0.025 * sin(t * 0.47); T2.s1 += 0.02 * sin(t * 0.39 + 1); T2.s2 += 0.03 * sin(t * 0.55 + 2); T2.star += 0.08 * sin(t * 1.2); T2.pitch += 0.02 * sin(t * 0.41 + 1); T2.tglow += 0.06 * sin(t * 1.0);
      { const cm = 0.5 + 0.5 * ab.vg; for (const kk in DEF) C2[kk] += (T2[kk] - C2[kk]) * ex(RATE[kk] * cm, dt); }   /* (BH-motion: calm in flight, quick in a cast) */
      /* (BH-motion) the stroke's clock: CFG.stroke, about one stroke in two and a half seconds in the hover, a little quicker in travel, in a climb and when he beats hard, slower with the
         wings open against the air; it only ever changes its speed. An attack may time a power stroke (syT s from now it must begin; ab.hur: its own speed): the wings are then drawn back from
         wherever they are (strokeK, the hold) while the clock underneath is brought to the stroke's start, and they swing from there */
      { const R = CFG.stroke; let rate = (R.hover + R.run * run + R.climb * clm + R.beat * cl((C2.beat - 0.45) * 2) - R.brake * cl(C2.brake)) * (rmo() ? R.rm : 1); if (ab.hur > 0) { rate = max(rate, ab.hur); ab.hur = 0; }
        if (ab.syT > 0.001 && ab.syT < 0.6) { ab.gOn = 1; ab.gV = -1; ab.gK += (1 - ab.gK) * (1 - exp(-dt * max(9, 3 / max(0.02, ab.syT)))); ab.wph = (ab.wph + dt * rate * (1 - ab.gK)) % 1; }
        else if (ab.hold > 0) { ab.gV += (0 - ab.gV) * (ab.gK < 0.02 ? 1 : ex(8, dt)); ab.gK += (1 - ab.gK) * ex(9, dt); ab.wph = (ab.wph + dt * rate) % 1; }
        else { if (ab.gOn) { ab.gOn = 0; ab.wph = 0; } ab.gK = ab.gK > 0.001 ? ab.gK * exp(-dt * (ab.gV < -0.5 ? 16 : 2.5)) : 0; ab.wph = (ab.wph + dt * rate) % 1; } ab.syT = 0; ab.hold = 0; }
      // the head: an attack's aim wins; else the nearest enemy the game's targeting gives (looked for a few times a second)
      ab.lookT -= dt; if (ab.lookT <= 0) { ab.lookT = 0.3; let f = null; try { f = H.near(a.x, a.y, 9)[0] || null; } catch (e) {} ab.lk = f; }
      const ha = P._ha; let aim = false;
      /* (BH-motion: he looks at a place, not after every step an enemy takes: the look moves on when the one he watches has gone a tile and a half from it, or is another, and never twice within a second) */
      ab.lkT -= dt; if (ab.lk && !ab.lk.dead) { if (ab.lkT <= 0 && (ab.lko !== ab.lk || hypot(ab.lk.x - ab.lkx, ab.lk.y - ab.lky) > 1.5)) { ab.lko = ab.lk; ab.lkx = ab.lk.x; ab.lky = ab.lk.y; ab.lkT = 1.1; } } else if (ab.lkT <= 0) ab.lko = 0;
      if (ab.aim.on) { ha.x = (ab.aim.x - a.x) * Tz; ha.y = (ab.aim.y - 0.5 - a.y) * Tz; aim = true; } else if (ab.lko) { ha.x = (ab.lkx - a.x) * Tz; ha.y = (ab.lky - 0.5 - a.y) * Tz; aim = true; }
      // write the contract's object (exact where a hit is timed by it: the blades, the sweep, the wing pulses, the tendrils)
      P.t = g.t; P.dt = dt; P.form = k - 1; P.tile = Tz; P.alpha = a.alpha == null ? 1 : a.alpha; P.lowFx = lowFx(); P.rm = rmo(); P.flash = cl(C2.flash);
      P.face = ab.shF; P.yaw = cl1(fin0(ab.shY)); P.hd = fin0(ab.shH); P.bank = max(-0.34, min(0.34, fin0(C2.bank))); P.pitch = max(-0.22, min(0.36, fin0(C2.pitch))); P.z = max(0, fin0(C2.z)); P.vx = fin0(ab.vx); P.vy = fin0(ab.vy); P.speed = fin0(sp); P.turnRate = fin0(ab.shR); P.settle = cl(C2.settle);
      P.spread[0] = cl(C2.s0); P.spread[1] = cl(C2.s1); P.spread[2] = cl(C2.s2); P.beat = cl(C2.beat); P.ph = ab.wph; P.vigor = cl(ab.vg); P.strokeK = cl(ab.gK); P.stroke = ab.gV; P.brake = cl(C2.brake); P.unfold = cl(Xp.unfold); for (let i = 0; i < 6; i++) P.wingPulse[i] = cl(Xp.wp[i]);
      P.slashL = cl(Xp.slashL); P.slashR = cl(Xp.slashR); P.bladeGlow = cl(C2.glow); P.headAim = aim ? ha : null; P.jaw = cl(C2.jaw); P.lookDown = cl(C2.look); P.roar = cl(C2.roar); P.eye = cl(C2.eye);
      P.star = cl(C2.star); P.starOpen = cl(C2.open); P.lock = cl(C2.lock); P.jointGlow = cl(C2.joint);
      P.tailMode = MODES[Xp.tailMode] ? Xp.tailMode : 'rest'; P.tailK = cl(Xp.tailK); P.sweep = cl(Xp.sweep); P.spin = fin0(Xp.spin);
      const oy = 0.02 + (a.dropZ || 0); for (let i = 0; i < 8; i++) { const e = ab.td[i], q = P.tendrils[i]; if (e.on) { q.x = (e.x - a.x) * Tz; q.y = (e.y - e.z - a.y + oy) * Tz; q.tension = cl(e.tension); q.pulse = cl(e.pulse); q.wrap = cl(e.wrap); } else { q.x = null; q.y = null; q.tension = 0; q.pulse = 0; q.wrap = 0; } }
      P.converge = cl(C2.conv); P.tendrilGlow = max(0, min(1.5, C2.tglow)); P.dissolve = cl(Xp.dissolve); P.charge = cl(C2.charge);
      P.rear = cl(fin0(Xp.rear)); P.flare = cl(fin0(Xp.flare)); P.twist = max(-1, min(1, fin0(Xp.twist))); P.tuckL = cl(fin0(Xp.tuckL)); P.tuckR = cl(fin0(Xp.tuckR)); P.tendrilFan = cl(fin0(Xp.tfan)); P.brace = cl(fin0(Xp.brace)); P.recoil = cl(fin0(Xp.recoil)); P.shake = cl(fin0(Xp.shake)); P.flinch = cl(fin0(Xp.flinch));
      P.gust = cl(fin0(Xp.gust)); P.gustX = fin0(Xp.gx); P.gustY = fin0(Xp.gy); P.neckCoil = cl(fin0(Xp.coil)); P.bow = cl(fin0(Xp.bow)); P.lunge = max(-1, min(1, fin0(Xp.lunge))); P.windL = cl(fin0(Xp.windL)); P.windR = cl(fin0(Xp.windR)); for (let i = 0; i < 6; i++) P.wingPoint[i] = cl(fin0(Xp.pt[i]));
      // next frame's targets start from rest
      Xp.rear = Xp.flare = Xp.twist = Xp.tuckL = Xp.tuckR = Xp.tfan = Xp.brace = Xp.recoil = Xp.shake = Xp.flinch = Xp.gust = Xp.coil = Xp.bow = Xp.lunge = Xp.windL = Xp.windR = 0; for (let i = 0; i < 6; i++) Xp.pt[i] = 0;
      for (const kk in DEF) T2[kk] = DEF[kk]; ab.aim.on = 0; if (!ab.act) { Xp.slashL = 0; Xp.slashR = 0; if (!a.bhUlt) { Xp.tailMode = 'rest'; Xp.tailK = 0; Xp.sweep = 0; Xp.spin = 0; } for (let i = 0; i < 6; i++) Xp.wp[i] = 0; }
      /* v677 (the user: "when the anima is near the pet, they become transparent ... we don't have to do this"): he is solid wherever he is. The pet is drawn over him; an enemy's warning that his body or a
         wing's membrane covers (BAHA_GL.covers, looked at a few times a second) lifts him, the lower pair drawn in, and is painted again over him while he covers it (tells(), 20b) */
      ab.veilT -= dt; if (ab.veilT <= 0) { ab.veilT = 0.15; let zn = 0; for (const h of ab.hid) h.on = 0; try { const G = GLB(), sz = szPx(a), X0 = sx(a.x), Y0 = sy(a.y);
          if (G && G.covers) for (const z of X.zones) { if (z.own !== 'enemy') continue; if (z.r > 0 && !zn) { const zr = min(1.2, z.r) * 0.6 * Tz; if ((G.covers0 || G.covers)(sz, P, sx(z.x) - X0, sy(z.y) - Y0, zr)) zn = 1; }
              if (z.kind === 'warn' && !(z.drawn && z.drawn())) { const ln = z.len > 0 && !(z.r > 0), zr = ln ? 0.3 * Tz : min(3, z.r || 0.5) * 0.8 * Tz; let cv = 0; for (let i = 0; i < (ln ? 4 : 1) && !cv; i++) { const l = ln ? z.len * (i + 0.5) / 4 : 0; cv = G.covers(sz, P, sx(z.x + cos(z.a || 0) * l) - X0, sy(z.y + sin(z.a || 0) * l) - Y0, zr); } if (cv) { let h = ab.hid.find(q => q.z === z); if (!h) ab.hid.push(h = { z, k: 0, on: 1 }); h.on = 1; } } } } catch (e) {} ab.liftW = zn; }
      for (let i = ab.hid.length - 1; i >= 0; i--) { const h = ab.hid[i]; h.k = cl(h.k + (h.on ? dt : -dt) * 7); if ((!h.on && h.k <= 0) || X.zones.indexOf(h.z) < 0) ab.hid.splice(i, 1); }
      ab.lift = (ab.lift || 0) + ((ab.liftW || 0) - (ab.lift || 0)) * ex(4, dt);
    }

    /* ================= the fighter's loop (20g's tick in 'fight'); his time counts only from combat-ready ================= */
    function tick(a, dt) {
      const ab = stOf(a); a.feet = true;
      if (!ab.ready) { a.life += dt; if (ab.en >= 0 && ab.en < CFG.enter) { hover(a, dt); heading(a, dt); return; } ab.ready = true; a.life = CFG.life - 1e-6; ab.fightT = 0; ab.cd.cross = CFG.cd0.cross; ab.cd.bind = CFG.cd0.bind; ab.cd.sweep = CFG.cd0.sweep; ab.cd.star = CFG.cd0.star; }
      else ab.fightT += dt;
      ab.cd.cross -= dt; ab.cd.bind -= dt; ab.cd.sweep -= dt; ab.cd.star -= dt;
      if (me.dead) { interrupt(a); hover(a, dt); heading(a, dt); return; }
      if (ab.act) { act(a, dt); heading(a, dt); return; }
      if (ab.go) { const G2 = ab.go; G2.t += dt; const d = drive(a, dt, G2.x, G2.y, CFG.move.max, 0.15); let inR = 0; if (G2.kind === 'sweep') for (const m of liv()) if (hypot(m.x - a.x, m.y - a.y) < CFG.sweep.near + (m.r || 0.4)) inR++;
        if (d < 0.35 || G2.t > 0.9 || (G2.kind === 'sweep' && inR >= G2.need && d < 1.6)) { const kd = G2.kind; ab.go = null; if (fit(a, kd)) { if (kd !== 'sweep' || inR > 0) { CH.kind = kd; CH.m = G2.m; CH.mode = G2.mode; CH.x = G2.tx; CH.y = G2.ty; CH.chain = G2.chain; start(a, kd, CH); act(a, 0); } } }
        heading(a, dt); return; }
      ab.thinkT -= dt;
      if (ab.thinkT <= 0) { ab.thinkT = CFG.ai.think; const ch = choose(a);
        if (ch) { // in reach already? then now; else he flies into reach first
          let gx = a.x, gy = a.y, need = false;
          if (ch.kind === 'sweep') { gx = ch.x; gy = ch.y; need = hypot(gx - a.x, gy - a.y) > 0.7; }
          else if (ch.kind === 'cross' && ch.m) { const d = hypot(ch.m.x - a.x, ch.m.y - a.y); if (d > CFG.cross.reach) { const k2 = (d - CFG.cross.reach * 0.8) / d; gx = a.x + (ch.m.x - a.x) * k2; gy = a.y + (ch.m.y - a.y) * k2; need = true; } }
          else if (ch.kind === 'star') { const tx = ch.m ? ch.m.x : ch.x, ty = ch.m ? ch.m.y : ch.y, d = hypot(tx - a.x, ty - a.y); if (d > CFG.star.reach) { const k2 = (d - CFG.star.reach * 0.8) / d; gx = a.x + (tx - a.x) * k2; gy = a.y + (ty - a.y) * k2; need = true; } }
          if (need) { let close = 0; if (ch.kind === 'sweep') for (const m of FO) if (hypot(m.x - me.x, m.y - me.y) - m.r < CFG.ai.close) close++; ab.go = { kind: ch.kind, x: gx, y: gy, t: 0, m: ch.m, mode: ch.mode, tx: ch.x, ty: ch.y, chain: ch.chain, need: max(1, close) }; }
          else { start(a, ch.kind, ch); act(a, 0); heading(a, dt); return; } } }
      if (!ab.go) hover(a, dt); heading(a, dt);
    }
    /* ---- the end of his time: Final Judgement (20ge), once ---- */
    function fin(a) { begin(a); }
    function begin(a) { const ab = stOf(a); if (a.bhUlt) return false; a.bhUlt = true; interrupt(a); a.hold = true;
      let ok = false; if (!UL) { try { if (typeof BAHA_ULT !== 'undefined') UL = BAHA_ULT.create(H2); } catch (e) { UL = null; wn('ult create', e); } }
      if (UL) { try { ok = !!UL.start(a); } catch (e) { ok = false; wn('ult start', e); } }
      if (!ok) { // (without the ultimate's module the judgement still falls, once, plainly)
        const P0 = planOf(a).ult, c = CAST++; let i = 0; for (const m of liv()) if (hypot(m.x - me.x, m.y - me.y) < 16 + m.r) blow(a, m, P0, 'ult', c, i++, { big: true }); a.hold = false; a.judg = false; ab.X.dissolve = 0; }
      return ok; }
    /* ---- the loop (every frame, from 20g's update) ---- */
    function update(dt, dtReal) {
      const L = list();
      for (const a of L) { const ab = stOf(a); a.feet = true;
        if (a.st === 'enter' && a.en >= 0) { if (ab.en < 0) ab.en = 0; ab.en += dtReal; a.dropZ = 0; a.scale = 1; a.alpha = min(1, ab.en / 0.5); beats(a); }
        else if (ab.en >= 0 && !ab.ready) { ab.en += dtReal; beats(a); }
        else if (ab.en >= 0 && ab.en < CFG.enter + 1) ab.en += dtReal;
        if (a.st === 'awaken' || a.bhUlt) a.hold = true;
        if (a.st !== 'fight' && ab.act) interrupt(a);
        if (a.st !== 'fight' && ab.go) ab.go = null;
        if (a.st !== 'fight' && !(ulOn() && UL.holds && UL.holds(a))) { const d = a.st === 'enter' ? dtReal : dt; if (a.st === 'enter' || a.st === 'awaken') hover(a, d); else brake(a, d); heading(a, d); } }   // (the ultimate holds him itself)
      if (UL) { try { UL.update(dt, dtReal); } catch (e) { wn('ult update', e); try { UL.stop(); } catch (e2) {} UL = null; for (const a of L) { a.judg = false; a.hold = false; a.jA = 1; } } }   // (a failing ultimate ends cleanly: he leaves, never stuck)
      for (const a of L) { poseOf(a, a.st === 'enter' ? dtReal : dt); released = false; }
      crescents(dt); lateStep(dt); if (FX) { try { FX.update(dt, dtReal); } catch (e) { wn('fx update', e); } } if (HX) { try { HX.update(dt, dtReal); } catch (e) { hxT++; wn('powers update', e); } }
      if (!L.length && !ulOn() && !(UL && UL.stage && UL.stage()) && !(FX && FX.linger && FX.linger())) { if (!released) { released = true; cleanup(); } }   // (Bahamut gone: his effects, his pooled state and his GPU buffers go with him)
      if (me.dead) for (const a of L) interrupt(a);
    }
    function cleanup() { for (const cr of CR) { cr.on = 0; cr.a = null; cr.A = null; cr.hit.clear(); } LQ2.length = 0; if (FX) try { FX.clear(); } catch (e) {} if (HX) HX.clear(); freeGL(); }
    function freeGL() { const G = GLB(); if (G && G.release) try { G.release(); } catch (e) {} if (FX && FX.release) try { FX.release(); } catch (e) {} }
    function stop() { for (const a of S.list) if (a.id === 'ophiuchus') { interrupt(a); if (a.bh) release(a); a.hold = false; a.judg = false; a.jA = 1; } if (UL) try { UL.stop(); } catch (e) {} cleanup(); if (FX && FX.clearAll) try { FX.clearAll(); } catch (e) {} released = true; gone = true; const G = GLB(); if (G && G.release) try { G.release(WHO); } catch (e) {} }   /* (clearAll: the judgement's lingering aftermath goes with the stage) */

    /* ================= the arrival: he comes down out of the dark above, the Star Core lights, the six wings unfold pair by pair ================= */
    function descent(a) { const ab = stOf(a); ab.en = 0; ab.ready = false; ab.beats = {}; a.feet = true; a.dropZ = 0; a.scale = 1; a.life = CFG.life; ab.X.unfold = 0; ab.X.dissolve = 0; ab.vx = ab.vy = 0; ab.body.x = a.x; ab.body.y = a.y; { const p = spot(a); a.x = p.x; a.y = p.y; }
      X.light && X.light(a.x, a.y, 4, 0.8); SND.arrive();
      setTimeout(() => { try { const G = GLB(); if (G && !gone && G.warm && glUsable()) G.warm(WHO); const F = NMv() && NMv().FGFX; if (F) F.usable(); if (FX && FX.warm) FX.warm(); if (!UL && typeof BAHA_ULT !== 'undefined') UL = BAHA_ULT.create(H2); if (UL && UL.warm) UL.warm(); } catch (e) {} }, 300); }
    function beats(a) { const ab = a.bh, e = ab.en, B = ab.beats, once = (n, at, f) => { if (!B[n] && e >= at) { B[n] = 1; f(); } }, E = CFG.enter;
      once('star', E * 0.18, () => { SND.star(); const f = fx(); if (f) f.arrive(a, 0); });
      for (let i = 0; i < 3; i++) once('w' + i, E * (0.34 + 0.16 * i), () => SND.wings(i));
      once('roar', E * 0.84, () => { SND.roar(1); shk(5, 0.3); const f = fx(); if (f) f.arrive(a, 1); }); }
    function entrance(a) { stOf(a); }

    const H2 = Object.assign({}, H, { FX, CFG, COL, SND, blow, planOf, kOf, sizeT, szPx, liv, strikable, pullable, tid, gpu, hx: () => hx(), fgOpen, fgClose, sfx, note, hiss, shk, rmo, lowFx, noFx, LQ, rnd, stOf, anW, hover, heading, faceTo, brake, drive, sx, sy, nextCast: () => CAST++, list });

    /* ================= drawing ================= */
    const hxDraw = (c, f) => { const h = hx(); if (!h) return false; try { h[f](c, list(), CR); } catch (e) { hxT++; wn('powers ' + f, e); } return true; };
    /* v675 HD: Final Judgement has a stage of its own (31x7): while it stands nothing else of his is drawn. What lies on the floor lies under every warning (20g drawUnder) */
    const staged = a => !!(UL && UL.staged && UL.staged(a)), stg = () => (UL && UL.stage ? UL.stage() : null); let laid = false;
    function drawUnder(c) { if (stg()) { UL.stageDraw(c, false); laid = true; return; } if (!hx() || ulOn()) return; drawGround(c); laid = true; }
    /* what of his powers lies on the floor now, for 20g layers(): add(x, y, how far to each side, how far up the screen), in tiles */
    function floor(add) { const h = hx(); if (h && h.floor && !stg()) h.floor(add); }
    function drawGround(c) { if (laid) { laid = false; return; } if (stg()) { UL.stageDraw(c, false); return; } const L = list(), hd1 = hxDraw(c, 'under'); if (noFx() || (!L.length && !(FX && (FX.count() || (FX.after && FX.after()))) && !ulOn())) return; if (hd1) { if (ulOn()) { const Q = gpu() ? fgOpen(c) : null; try { UL.drawGround(c, Q); } catch (e) { wn('ult ground', e); } if (Q) fgClose(c); } return; }
      if (!gpu()) { if (FX) try { FX.draw2D(c, 0, L, CR); } catch (e) { wn('fx ground 2D', e); } if (UL) try { UL.drawGround(c, null); } catch (e) { wn('ult ground 2D', e); } return; }
      if (FX) for (const a of L) try { FX.airLight(c, a); } catch (e) { wn('airLight', e); }   /* (BH-aether) */
      const Q = fgOpen(c); try { if (FX) FX.drawGround(Q, L, CR); if (UL) UL.drawGround(c, Q); } catch (e) { wn('drawGround', e); } fgClose(c); if (FX && FX.drawGP) try { FX.drawGP(c, 1); } catch (e) { wn('drawGP under', e); } }   // (BH-fx: the particles that pass BEHIND him, under the bodies)
    function drawFx(c) { if (stg()) { UL.stageDraw(c, true); return; } const L = list(), hd1 = hxDraw(c, 'air'); if (noFx() || (!L.length && !(FX && (FX.count() || (FX.after && FX.after()))) && !ulOn())) return; if (hd1 && !ulOn()) return;
      if (!gpu()) { if (FX) try { FX.draw2D(c, 1, L, CR); } catch (e) { wn('fx air 2D', e); } if (UL) try { UL.drawFx(c, null); } catch (e) { wn('ult fx 2D', e); } return; }
      const Q = fgOpen(c, null);   // (no clear spot round the Cocopet, the user: "it's okay if they're being covered by the smoke or the explosion, that's how it's supposed to look")
      try { if (FX) FX.drawAir(Q, L, CR); if (UL) UL.drawFx(c, Q); } catch (e) { wn('drawFx', e); } fgClose(c); if (FX && FX.drawGP) try { FX.drawGP(c); } catch (e) { wn('drawGP', e); } }   // (BH-fx: the GPU's particles, one pass over the air layer)
    function drawBodyFx(c, a) { if (noFx() || !FX || !a.bh || !gpu() || hx()) return; try { FX.motes(c, a); } catch (e) { wn('motes', e); } const Q = fgOpen(c); try { FX.drawBody(Q, a); } catch (e) { wn('drawBodyFx', e); } fgClose(c); }
    function drawCine(c, W, Hh) { if (noFx()) return; if (UL) try { UL.drawCine(c, W, Hh); } catch (e) { wn('ult drawCine', e); } }
    /* the summon button: the time left (a scarlet arc), and four pips for the attacks' readiness */
    function drawBtn(c, b) { const a = list().find(q => q.st === 'fight' || q.st === 'awaken'); if (!a || !a.bh) return; const ab = a.bh, R = b.r + 6, life = ab.ready ? cl(a.life / CFG.life) : 1;
      c.save(); c.lineCap = 'round'; c.lineWidth = 4; c.strokeStyle = 'rgba(24,6,10,.75)'; c.beginPath(); c.arc(b.x, b.y, R, 0, TAU); c.stroke();
      c.strokeStyle = ab.fin5 > 0 ? COL.hot : COL.scarlet; c.beginPath(); c.arc(b.x, b.y, R, -PI / 2, -PI / 2 + TAU * life); c.stroke();
      const K = ['cross', 'bind', 'sweep', 'star']; for (let i = 0; i < 4; i++) { const an = -PI / 2 + (i - 1.5) * 0.3, x = b.x + cos(an) * (R + 8), y = b.y + sin(an) * (R + 8), on = ab.cd[K[i]] <= 0; c.fillStyle = on ? COL.gold : 'rgba(255,255,255,.22)'; c.beginPath(); c.arc(x, y, on ? 2.6 : 2, 0, TAU); c.fill(); }
      c.restore(); }
    /* (tests, the developer menu) cast a named attack now */
    function cast(a, kind, o) { const ab = stOf(a); ab.ready = true; if (ab.en < CFG.enter) ab.en = CFG.enter + 1; ab.X.unfold = 1; if (ab.act) interrupt(a); ab.go = null; ab.cd[kind] = 0; o = o || {}; let m = o.m || null;
      if (!m && o.x == null) { const L = foes(a); if (!L.length && kind !== 'sweep') return false; m = L[0] || null; if (kind === 'star' && L.length >= 3 && !L.some(q => q.boss)) { const c2 = cluster(L, CFG.ai.cluster); o = { mode: 'pack', x: c2.x, y: c2.y }; m = null; } }
      CH.kind = kind; CH.m = m; CH.mode = o.mode || null; CH.x = o.x != null ? o.x : m ? m.x : a.x; CH.y = o.y != null ? o.y : m ? m.y : a.y; CH.chain = !!o.chain; start(a, kind, CH); return true; }
    return { drawUnder, floor, staged, covers: () => (stg() ? UL.covers() : 0), solo: () => (stg() && UL.solo ? UL.solo() : 0) /* v677 */, tells: fn => { for (const a of list()) { const h = a.bh && a.bh.hid; if (h && !a.bhUlt) for (const q of h) if (q.k > 0.02) fn(q.z, q.k); } } /* v677 */, skyLit: () => (stg() ? UL.lit() : 0), tick, fin, cast, choose, update, stop, descent, entrance, interrupt, drawGround, drawFx, drawBodyFx, drawCine, drawBtn, blow, planOf, CFG, FX, SND, anW, list, CR, H2,
      get ult() { return UL; }, ensureUlt() { if (!UL && typeof BAHA_ULT !== 'undefined') { try { UL = BAHA_ULT.create(H2); } catch (e) { wn('ult create', e); } } return UL; },
      camFocus: () => { try { return UL && UL.cam ? UL.cam() : null; } catch (e) { return null; } }, get fx() { return FX; }, get crescents() { let n = 0; for (const q of CR) if (q.on) n++; return n; }, get late() { return LQ2.length; }, glBody: () => glUsable() };
  }
  return { create, CFG, BIG, COL, NAMES, newPose, idlePose, rig, rigAnchor, rigBounds, anchor, bounds, drawBody, drawPreview, drawProxy };
})();
if (typeof self !== 'undefined') self.BAHA_MOVES = BAHA_MOVES;
