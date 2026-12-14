/* ---------- v492 PH: PET_HANG: a pet hanging from a zip line's grip (the user: "When the pets zip lining, their arms and
   hands should be up holding the rope") ----------
   A pose for drawPetRig (12-arcade): pose.hang (0..1, the blend in and out) with pose.hangGy (the grip's height over the
   drawn feet, in the pet's drawn heights) and pose.hangSw (the sway, radians, already turned for a flipped pet). Both arms
   swing out and up from their shoulders, straight up past the sides of the head (just clear of its outline), and REACH: each
   arm is lengthened along itself past a cut just short of its paw (the part between the shoulder and the paw drawn out like a
   cartoon's stretchy arm, the shoulder and the paw keeping their own shape), so the paws close round the grip's bar ends over
   the head; the body hangs under them, its feet dangling (kicking a little), the whole pet swinging about the grip with the
   ride's sway. Every pet: an arm of any kind (paw, claw, mitten, flipper, wingarm, tentacle, crystal, leaf ...) is turned and
   lengthened the same way; a pet with no arms gets two small stretchy arms of its coat's colour drawn from its sides up to two
   small paws gripping the bar.
   GPU (PetGL, 02h): the arm's layer is lengthened in PetGL's vertex shader (uStr / uStr2: everything past the cut moved out
   along the arm, the band at the cut stretched over the gap) on its fine grid; nothing is made again (the same textures).
   2D (no WebGL): the arm's picture laid along its length once, then each (length, turn) drawn ahead as one still (kept, a few
   at most: the slide is one still), so a frame lays plain copies as baked() does.
   The zip line (CATH_ISLES, 20zzk3d; its look, 20zzk3e): PET_HANG.zip(pose, me, ...) from 20b's petLook: the weight from the
   ride's phases (the boarding leap reaching up, the ride's own board, the slide, letting go in the drop); the bar's ends and
   the gaps left under the paws (PET_HANG.bar, read by 20zzk3e's trolley) from what the pet drew this frame.
   window.__PH_HANG = 0: as v491 (no hang pose). */
const PET_HANG = (() => {
  const D2R = Math.PI / 180, sm = u => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const off = () => typeof window !== 'undefined' && window.__PH_HANG === 0;
  // (where a pet's arm's paw sits from its shoulder and how big it is, in the rig's picture units; how far the outline of the
  // body reaches out above the shoulders: one look at the pet's shape, kept with its parts)
  const GEO = new WeakMap();
  function geo(f, sc, pv) {
    let G = GEO.get(f); if (G && G.sc === sc && (!pv || (G.pv && G.pv[0] === pv[0] && G.pv[1] === pv[1]))) return G;
    const g = typeof petGeom === 'function' ? petGeom(f) : null; if (!g) return null;
    const t = f.arms && f.arms.t, armed = t && t !== 'none', s = Math.min(1.05, (f.arms && f.arms.size) || 1) * g.k, H = (typeof ARM_HAND !== 'undefined' && ARM_HAND[t]) || [-4, 13, 8];
    const art = typeof petArt === 'function' && petArt(), hv = [(H[0] - (art ? 3 : 0)) * s * sc, H[1] * s * sc], hl = Math.hypot(hv[0], hv[1]) || 1, pr = H[2] * s * sc;
    // the widest the body is from the shoulders up (its tufts a little past the outline)
    const sy = (pv ? pv[1] / sc : g.ay); let hw = 0; for (const p of g.poly) if (p[1] <= sy + 2) hw = Math.max(hw, Math.abs(p[0])); hw = (hw + 2.5 * g.k) * sc;
    // the cut: just short of the paw, clear of the shoulder's round (r 5 s about its root)
    const cut = Math.max(5.6 * s * sc, Math.min(hl - pr * 0.85, hl * 0.7));
    G = { sc, pv: pv ? pv.slice() : null, armed, hv: [hv[0] / hl, hv[1] / hl], hl, pr: armed ? Math.max(pr, (g.h + 9) * 0.075 * sc) : (g.h + 9) * 0.1 * sc, cut, hw, ax: g.ax * sc, ay: g.ay * sc, k: g.k, top: g.top * sc };
    GEO.set(f, G); return G; }
  // the turn (deg, about the shoulder, the left arm's way: out and up) and the length added to reach the target from the shoulder
  function solve(G, S, tg) { const dx = tg[0] - S[0], dy = tg[1] - S[1], L = Math.hypot(dx, dy);
    let a = (Math.atan2(dy, dx) - Math.atan2(G.hv[1], G.hv[0])) / D2R; a = ((a % 360) + 360) % 360; if (a > 300) a -= 360;   // (out and up past the side, never across the face)
    return { deg: a, ext: Math.max(0, Math.min(L - G.hl, G.hl * 6 + 90)) }; }
  /* drawPetRig's part: the geometry for this frame in the pet's picture units (feet at 0, y down; k its px per unit). Turns c
     about the grip by the sway. Returns null when it does not hang */
  let LAST = null;   // (what the pet drew this frame: the bar's ends and the paws on it, in the caller's px)
  function rig(c, RG, S, k, P) {
    const w = +P.hang || 0; if (!(w > 0.001) || off() || !S || !S.form) return null;
    const f = S.form, sc = RG.armSc || 1, G = geo(f, sc, RG.arm ? RG.armPv : null); if (!G) return null;
    const syK = P.hangSy || 1, gy = (P.hangGy || 1.07) * S.bodyTop / syK;   // (the grip over the feet, in units)
    const sw = (P.hangSw || 0) * w; if (sw) { c.translate(0, -gy * k); c.rotate(sw); c.translate(0, gy * k); }
    const pv = RG.arm && RG.armPv ? RG.armPv : [G.ax, G.ay], ax = Math.abs(pv[0]);
    // the paws a little wider than the head (so the arms run up past it, not behind it), on the bar, the bar through them
    const hx = Math.max(ax * 0.96, Math.min(G.hw + G.pr * 0.45, ax + G.pr * 1.4)), tg = [-hx, -gy];
    const H = { w, gy, hx, pr: G.pr, G, armed: !!(RG.arm && G.armed), kick: P.hangKick == null ? 1 : P.hangKick, t: P.t || 0 };
    if (H.armed) { H.gl = solve(G, [pv[0] - 2, pv[1] - 1.5], tg); H.d2 = solve(G, pv, tg); }   // (PetGL lifts a raised arm's shoulder 2 out, 1.5 up)
    LAST = { ts: now(), w, hx: hx * k * (P.hangSx || 1), pr: G.pr * k * (P.hangSx || 1) * (H.armed ? 0.8 : 1) };
    return H; }
  // the feet dangling, each kicking a little out of step with the other (reduced motion: still)
  const foot = (H, sd) => { const kk = H.kick * H.w; return [sd * 0.8 * H.w + Math.sin(H.t * 3.7 + sd * 1.9) * 0.9 * kk, H.w * 2.4 + Math.sin(H.t * 4.6 + (sd < 0 ? 2.2 : 0)) * 1.3 * kk]; };
  /* the 2D arm: lengthened by ext past its cut and turned by deg about its shoulder, as one still (baked()'s { cv, x0, y0, w, h }) */
  function arm2D(pt2, pv, ppu, G, ext, deg) {
    if (!pt2 || !pt2.img || typeof petRaster !== 'function') return null; const R = petRaster(pt2, ppu, true); if (!R) return null;
    let H = pt2.__hang; if (!H || H.R !== R) { if (H) H.F.forEach(F => { F.cv.width = F.cv.height = 0; }); H = pt2.__hang = { R, A: null, F: new Map() }; }
    const qe = Math.round(ext / 1.5) * 1.5, qd = Math.round(deg / 3) * 3, key = qe + '|' + qd, hit = H.F.get(key); if (hit) return hit;
    const kz = R.k, [vx, vy, vw, vh] = pt2.vb, phi = Math.atan2(G.hv[1], G.hv[0]);
    if (!H.A) {   // (the arm laid along +u from its shoulder, v across it)
      const cs = Math.cos(-phi), sn = Math.sin(-phi); let u0 = 1e9, v0 = 1e9, u1 = -1e9, v1 = -1e9;
      for (const [x, y] of [[vx, vy], [vx + vw, vy], [vx, vy + vh], [vx + vw, vy + vh]]) { const dx = x - pv[0], dy = y - pv[1], u = dx * cs - dy * sn, v = dx * sn + dy * cs; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
      const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.ceil((u1 - u0) * kz)); cv.height = Math.max(1, Math.ceil((v1 - v0) * kz));
      const g = cv.getContext('2d'); g.setTransform(kz, 0, 0, kz, -u0 * kz, -v0 * kz); g.rotate(-phi); g.translate(-pv[0], -pv[1]); g.drawImage(R.cv, vx, vy, vw, vh);
      H.A = { cv, u0, v0, u1, v1 }; }
    const A = H.A, M = new DOMMatrix().translate(pv[0], pv[1]).rotate(phi / D2R + qd);
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [u, v] of [[A.u0, A.v0], [A.u1 + qe, A.v0], [A.u0, A.v1], [A.u1 + qe, A.v1]]) { const p = M.transformPoint({ x: u, y: v }); x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }
    const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.ceil((x1 - x0) * kz)); cv.height = Math.max(1, Math.ceil((y1 - y0) * kz));
    const g = cv.getContext('2d'); g.setTransform(kz, 0, 0, kz, -x0 * kz, -y0 * kz); g.transform(M.a, M.b, M.c, M.d, M.e, M.f);
    const Aw = A.cv.width, Ah = A.cv.height, c0 = Math.max(1, Math.min(Aw - 2, Math.round((G.cut - A.u0) * kz))), cu = A.u0 + c0 / kz;
    g.drawImage(A.cv, 0, 0, c0, Ah, A.u0, A.v0, c0 / kz, Ah / kz);                                  // (the shoulder's end)
    g.drawImage(A.cv, c0, 0, Aw - c0, Ah, cu + qe, A.v0, (Aw - c0) / kz, Ah / kz);                 // (the paw's end, moved out)
    if (qe > 0) g.drawImage(A.cv, c0, 0, 1, Ah, cu - 0.6 / kz, A.v0, qe + 1.2 / kz, Ah / kz);     // (the band at the cut drawn out between)
    const F = { cv, x0, y0, w: x1 - x0, h: y1 - y0 }; H.F.set(key, F);
    if (H.F.size > 24) { const k0 = H.F.keys().next().value, o0 = H.F.get(k0); H.F.delete(k0); o0.cv.width = o0.cv.height = 0; }
    return F; }
  /* a pet with no arms: two small stretchy arms of its coat from its sides up to two small paws on the bar
     (behind: the arms, under the body; front: the paws) */
  function paws(c, H, k, f, front) {
    const G = H.G, w = H.w, pal = (f && f.pal) || {}, F = pal.base || '#D8C8E8', dk = pal.dk || '#8A7A9A', lt = pal.lt || '#FFFFFF', ink = '#2B2433';
    const a0 = sm(w / 0.35); if (a0 < 0.01) return;
    const sx0 = Math.abs(G.ax) - 1.5 * G.k, sy0 = G.ay, r = G.pr, lw = r * 1.2, ow = Math.max(1, 1.6 * G.k * (G.sc || 1));
    c.save(); c.globalAlpha *= a0;
    for (const sd of [-1, 1]) {
      const ex = sd * lerp(sx0 + r * 0.6, H.hx, sm(w)), ey = lerp(sy0 + r * 0.5, -H.gy, sm(w)), bx = sd * sx0, by = sy0;
      const mx = (bx + ex) / 2 + sd * r * 0.5, my = (by + ey) / 2;   // (a little bow outward)
      if (!front) { c.lineCap = 'round'; c.beginPath(); c.moveTo(bx * k, by * k); c.quadraticCurveTo(mx * k, my * k, ex * k, ey * k);
        c.strokeStyle = ink; c.lineWidth = (lw + ow * 2) * k; c.stroke(); c.strokeStyle = F; c.lineWidth = lw * k; c.stroke();
        c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = lw * 0.28 * k; c.beginPath(); c.moveTo((bx - sd * lw * 0.18) * k, by * k); c.quadraticCurveTo((mx - sd * lw * 0.18) * k, my * k, (ex - sd * lw * 0.18) * k, (ey + r * 0.4) * k); c.stroke(); continue; }
      // the paw closed round the bar: a round fist, its fingers curled over the front, the knuckles' lines
      const px = ex * k, py = ey * k, R = r * k, gr = c.createRadialGradient(px - R * 0.35, py - R * 0.4, R * 0.1, px, py, R * 1.1); gr.addColorStop(0, lt); gr.addColorStop(0.35, F); gr.addColorStop(1, dk);
      c.fillStyle = gr; c.strokeStyle = ink; c.lineWidth = ow * k; c.beginPath(); c.ellipse(px, py, R, R * 0.88, 0, 0, Math.PI * 2); c.fill(); c.stroke();
      c.lineWidth = ow * 0.75 * k; c.lineCap = 'round'; c.beginPath(); for (const q of [-0.36, 0.36]) { c.moveTo(px + q * R, py - R * 0.05); c.lineTo(px + q * R * 0.9, py + R * 0.55); } c.stroke(); }
    c.restore(); }
  /* ---- the zip line's part (Rift 12's islands: CATH_ISLES, 20zzk3d) ---- */
  const CI = () => (typeof CATH_ISLES !== 'undefined' ? CATH_ISLES : null);
  // how far into the hang the pet is: reaching up in the boarding leap, the ride's board, the slide, letting go in the drop
  function weight(me) {
    if (!me || me.dead || off()) return 0; const R = me.ride, C = CI(), Z = (C && C.ZIP) || {};
    if (R && R.kind === 'zoom' && R.seed) { if (R.ph === 'enter') return sm(R.t / ((R.en || 0.5) * 0.85)); if (R.ph === 'zoom') return 1; if (R.ph === 'exit') return 1 - sm(R.t / ((R.ex || 0.5) * 0.7)); return 0; }   // v502 EO: hanging under the dandelion's puff
    if (R) { if (R.kind !== 'zip') return 0; if (R.ph === 'board') return sm(R.t / ((Z.board || 0.36) * 0.85)); if (R.ph === 'slide') return 1; if (R.ph === 'drop') return 1 - sm(R.t / ((Z.drop || 0.32) * 0.7)); return 0; }
    const J = me.jump; if (J && J.kind === 'leap' && J.z1 > 0 && C) { const S = C.cur(); if (S) for (const d of S.devs) if (d.kind === 'zip' && ((d.a.tx === J.x1 && d.a.ty === J.y1) || (d.b.tx === J.x1 && d.b.ty === J.y1))) return sm((J.t / (J.dur || 0.36) - 0.15) / 0.75); }
    return 0; }
  // (the grip's height over the pet's ground point, in tiles: the look's own (20zzk3e), else the same reckoning)
  const gripZ = me => { const L = typeof STORM_ISLES_GL !== 'undefined' && STORM_ISLES_GL.gripZ; if (L) { try { const v = L(me); if (v > 0) return v; } catch (e) {} } const sz = Math.max(0.04, Math.min(0.2, ((me && me.r) || 0.3) - 0.2)) / 0.1; return 0.9 * 1.02 * sz * 1.035; };
  /* 20b's petLook: the pose of a pet on (or leaping onto) a zip line. T: a tile in px, h: the pet's drawn height in px, fl: its
     float over its feet (a Celestial six-star), the feet drawn 0.18 T under the ground point */
  function zip(pose, me, T, h, fl) {
    const w = weight(me); if (!(w > 0.001) || !pose || !(h > 0)) return pose;
    const R = me.ride, rm = typeof reduceMotion !== 'undefined' && !!reduceMotion;
    pose.hang = w; pose.hangGy = (T * 0.18 - (fl || 0) + gripZ(me) * T) / h; pose.hangSw = (R && (R.kind === 'zip' || R.seed) ? R.sway || 0 : 0) * (me.face < 0 ? -1 : 1); pose.hangKick = rm ? 0 : 1;
    pose.yaw = 0; pose.cast = 0; return pose; }
  // 20zzk3e's trolley: the bar's half-length and the gaps under the paws (px along the bar from its middle), while the pet hangs
  function bar(T) { const L = LAST; if (!L || now() - L.ts > 700 || off()) return null; const full = L.hx + L.pr + T * 0.07, half = lerp(T * 0.2, Math.max(T * 0.2, full), sm(L.w / 0.6)), cap = T * 0.035;   // (cap: the rod's round end)
    return { half, gaps: L.w > 0.9 ? [Math.max(0, L.hx - L.pr * 0.75 - cap), L.hx + L.pr * 0.75 + cap] : null }; }
  return { rig, foot, arm2D, paws, solve, geo, weight, zip, bar, gripZ, get last() { return LAST; } };
})();
if (typeof window !== 'undefined') window.PET_HANG = PET_HANG;
