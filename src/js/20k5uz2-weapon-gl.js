/* ---------- (v561 WP) WEAPON_GL: the fifty orbiting weapons as 3D models on the GPU ----------
   Each weapon is built once, when first needed, from its family's rig (02fb's builders below: a Broadsword's blade, guard, grip and
   pommel; a Claymore's slab; the Daggers' two blades; a Spear's shaft, head, ferrule and pennant; a Satellite's orb and shells) with
   item-specific geometry: the shape of the blade, the guard, the pieces that hang or turn. Rigid parts: a static body and the moving
   pieces (a 4★ weapon's moving detail, a 6★ weapon's transformation), each posed live. Drawn by GLM (WP-MAT 1720..1739: polished
   and brushed metal, lacquer, crystal, light, wood, cord, stone, pearl, honed edges), the weapon's palette carried by the pass
   (uOcc slots; a material's fraction picks its colour), a thin ink outline as every model in the game, with the game's projection
   (screen y = y 0.55 - z 0.835). Units: one model unit is the weapon's length (a Spear's shaft runs -0.5..0.5, a Satellite's orb is
   0.5 across... in its own length). WEAPON_GL.draw(c, items) lays the blades on the canvas (false: no WebGL, the caller paints its
   2D picture); snapshot(def) is a still picture for the menus; preview(c, def, t) a turning one. window.__WP_GL = 0 turns it off. */
const WEAPON_GL = (() => {
  const TAU = Math.PI * 2, SE = 0.55, CE = Math.sqrt(1 - SE * SE);
  const lerp = (a, b, u) => a + (b - a) * u, cl = u => (u < 0 ? 0 : u > 1 ? 1 : u), sm = u => { u = cl(u); return u * u * (3 - 2 * u); };
  const nowMs = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const lowFx = () => !!(typeof st !== 'undefined' && st && st.lowFx);
  const flag = k => { try { return typeof window !== 'undefined' ? window[k] : null; } catch (e) { return null; } };
  const nrm = a => { const k = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / k, a[1] / k, a[2] / k]; };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  /* materials: type (0 polished metal, 1 brushed metal, 2 lacquer, 3 crystal, 4 light, 5 wood, 6 cord, 7 stone, 8 pearl, 9 honed edge)
     and palette slot (0 blade, 1 edge, 2 guard, 3 grip, 4 accent, 5 glow, 6 second blade, 7 ink, 8 white, 9 gold, 10 silver, 11 dark) */
  const PDW = [0, CE, SE];   // (the view: depth into the screen)
  const MT = (type, slot) => 1720 + type + slot * 0.04;
  const POL = 0, BRU = 1, LAC = 2, CRY = 3, GLO = 4, WOO = 5, CRD = 6, STO = 7, PRL = 8, EDG = 9;
  const SB = 0, SE_ = 1, SG = 2, SH = 3, SA = 4, SL = 5, SB2 = 6, SK = 7, SW = 8, SGO = 9, SSI = 10, SD = 11;
  const hexRGB = h => { const n = parseInt(String(h || '#888888').slice(1), 16); return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
  const lin = c => c.map(v => Math.pow(v, 1.7));
  function palette(look) {
    const P = new Float32Array(48), put = (i, h, k) => { const c = lin(hexRGB(h)); P[i * 4] = c[0] * (k || 1); P[i * 4 + 1] = c[1] * (k || 1); P[i * 4 + 2] = c[2] * (k || 1); P[i * 4 + 3] = 0; };
    put(SB, look.b); put(SE_, look.e); put(SG, look.g); put(SH, look.h); put(SA, look.a); put(SL, look.l, 1.6); put(SB2, look.b2 || look.b); put(SK, '#2B2433'); put(SW, '#F6F4F0'); put(SGO, '#E8BE58'); put(SSI, '#D8DCE6'); put(SD, look.b, 0.45);
    return P;
  }
  /* ================= shared pieces ================= */
  /* a blade: x from x0 to x1, half widths above (wU) and below (wD) its centre line cy, half thickness th; a lens section that thins to a
     honed edge on both sides (mat on the flats, me on the edges) */
  function blade(B, o) {
    const nu = o.nu || 22, nv = o.nv || 12;
    B.surf((u, v) => { const x = lerp(o.x0, o.x1, u), ph = v * TAU, c = Math.cos(ph), s = Math.sin(ph), w = c >= 0 ? o.wU(u) : o.wD(u); return [x, o.cy(u) + w * c, (o.zo || 0) + o.th(u) * s * (1 - 0.72 * c * c)]; },
      nu, nv, (u, v) => (Math.abs(Math.cos(v * TAU)) > 0.93 && o.me != null ? o.me : o.m), { e: (u, v) => Math.pow(Math.abs(Math.cos(v * TAU)), 4), flip: true });
  }
  /* an outline in the x-y plane extruded through z (half thickness h, bevel b) */
  const slab = (B, pts, h, m, b) => B.prism(pts, -h, h, m, { b: b == null ? Math.min(0.012, h * 0.4) : b });
  const circ = (cx, cy, r, n, a0) => { const o = []; for (let i = 0; i < n; i++) { const a = (a0 || 0) + i / n * TAU; o.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return o; };
  /* a wrapped grip along x (x0 to x1), radius r */
  const grip = (B, x0, x1, r, m) => B.tube([x0, 0, 0], [x1, 0, 0], r, r * 0.92, m, { seg: 10, rings: 6, cap0: false, cap1: false });
  const ringX = (B, x, R, r, m) => B.torX([x, 0, 0], R, r, m, { seg: 16, rseg: 6 });
  /* ================= the families ================= */
  // Broadsword: blade 0..1 along x, guard at 0, grip -0.24..-0.02, pommel at -0.27
  function swordBase(B, d, o) {
    const L = d.look, bm = o.glass ? MT(CRY, SB) : o.lac ? MT(LAC, SB) : MT(POL, SB), em = o.glass ? MT(CRY, SE_) : MT(EDG, SE_);
    const W = o.w || 0.085;
    const prof = { leaf: u => W * (0.75 + 0.5 * Math.sin(Math.min(1, u / 0.85) * Math.PI * 0.9)) * (1 - sm((u - 0.8) / 0.2)), straight: u => W * (1 - 0.12 * u) * (1 - sm((u - 0.82) / 0.18)), sabre: u => W * (0.8 + 0.35 * u) * (1 - sm((u - 0.84) / 0.16)) };
    const wf = prof[o.prof || 'straight'];
    blade(B, { x0: 0.0, x1: 1, wU: o.wU || wf, wD: o.wD || wf, cy: o.cy || (() => 0), th: u => (o.th || 0.022) * (1 - 0.6 * u), m: bm, me: em });
    // a fuller down the middle
    if (o.fuller !== false) B.box([0.33, 0, 0], [0.24, W * 0.12, (o.th || 0.022) * 0.95], 0.004, o.fullerM != null ? o.fullerM : MT(POL, SE_));
    // the guard
    if (o.guard !== false) { B.box([0, 0, 0], [0.025, o.gw || 0.2, 0.03], 0.012, MT(POL, SG)); B.sph([0, o.gw || 0.2, 0], 0.032, MT(POL, SG), 10); B.sph([0, -(o.gw || 0.2), 0], 0.032, MT(POL, SG), 10); }
    grip(B, -0.235, -0.02, 0.028, MT(CRD, SH));
    ringX(B, -0.235, 0.031, 0.009, MT(POL, SG)); ringX(B, -0.025, 0.031, 0.009, MT(POL, SG));
    B.ell([-0.275, 0, 0], [0.042, 0.038, 0.038], o.pommelM != null ? o.pommelM : MT(POL, SG), { seg: 12, rings: 8 });
  }
  // Claymore: a slab 0..1 (wide), guard at 0, grip -0.3..-0.02, heavy pommel at -0.34
  function clayBase(B, d, o) {
    const W = o.w || 0.14, T = o.th || 0.042, bm = o.bm != null ? o.bm : MT(BRU, SB), em = o.em != null ? o.em : MT(EDG, SE_);
    if (o.blade !== false) blade(B, { x0: 0.02, x1: 1, wU: o.wU || (u => W * (1 - sm((u - 0.88) / 0.12) * 0.85)), wD: o.wD || (u => W * (1 - sm((u - 0.88) / 0.12) * 0.85)), cy: () => 0, th: u => T * (1 - 0.35 * u), m: bm, me: em, nu: 18, nv: 12 });
    if (o.guard !== false) { B.box([0, 0, 0], [0.04, o.gw || 0.26, 0.05], 0.018, o.gm != null ? o.gm : MT(BRU, SG)); }
    grip(B, -0.3, -0.03, 0.038, MT(CRD, SH)); ringX(B, -0.3, 0.042, 0.012, MT(POL, SG));
    B.box([-0.345, 0, 0], [0.045, 0.05, 0.05], 0.02, o.pm != null ? o.pm : MT(POL, SG));
  }
  // a Dagger (one blade): blade 0..1, a small guard, grip -0.34..-0.02, pommel; slot: SB for the first, SB2 for the second
  function daggerBase(B, d, o, slot) {
    const W = o.w || 0.11, bm = o.glass ? MT(CRY, slot) : o.lac ? MT(LAC, slot) : o.pearl ? MT(PRL, slot) : MT(POL, slot);
    if (o.blade !== false) blade(B, { x0: 0, x1: 1, wU: o.wU || (u => W * (1 - u * 0.25) * (1 - sm((u - 0.7) / 0.3))), wD: o.wD || (u => W * (1 - u * 0.25) * (1 - sm((u - 0.7) / 0.3))), cy: o.cy || (() => 0), th: u => 0.03 * (1 - 0.6 * u), m: bm, me: o.glass ? MT(CRY, SE_) : MT(EDG, SE_), nu: 18, nv: 10 });
    if (o.guard !== false) B.box([0, 0, 0], [0.03, o.gw || 0.15, 0.035], 0.014, MT(POL, SG));
    grip(B, -0.34, -0.02, 0.04, o.gripM != null ? o.gripM : MT(CRD, SH)); ringX(B, -0.34, 0.045, 0.012, MT(POL, SG));
    B.sph([-0.39, 0, 0], 0.05, o.pommelM != null ? o.pommelM : MT(POL, SG), 10);
  }
  // Spear: shaft -0.5..0.28 (radius r), a ferrule at the butt, the head 0.28..0.5
  function spearBase(B, d, o) {
    const r = o.r || 0.021, sm_ = o.shaftM != null ? o.shaftM : MT(LAC, SH);
    B.tube([-0.48, 0, 0], [0.29, 0, 0], r, r * 0.9, sm_, { seg: 10, rings: 6, cap0: false, cap1: false });
    B.tube([-0.5, 0, 0], [-0.46, 0, 0], r * 1.25, r * 1.3, MT(POL, SG), { seg: 10, cap0: 'round', cap1: 'flat' });   // the ferrule (the butt's metal cap)
    ringX(B, 0.285, r * 1.5, r * 0.45, MT(POL, SG)); ringX(B, 0.0, r * 1.25, r * 0.35, MT(POL, SG)); ringX(B, -0.3, r * 1.25, r * 0.35, MT(POL, SG));
    if (o.head !== false) blade(B, { x0: 0.29, x1: 0.5, wU: u => (o.hw || 0.05) * 1.25 * Math.sin(Math.min(1, u * 1.25 + 0.15) * Math.PI) * (1 - u * 0.3), wD: u => (o.hw || 0.05) * 1.25 * Math.sin(Math.min(1, u * 1.25 + 0.15) * Math.PI) * (1 - u * 0.3), cy: () => 0, th: u => 0.012 * (1 - 0.6 * u), m: o.headM != null ? o.headM : MT(POL, SB), me: MT(EDG, SE_), nu: 14, nv: 10 });
  }
  // Satellite: an orb of radius 0.5 at the origin (aperture toward +x)
  function orbBase(B, d, o) {
    if (o.body !== false) B.ell([0, 0, 0], [0.42, 0.42, 0.42], o.bodyM != null ? o.bodyM : MT(LAC, SB), { seg: 24, rings: 16 });
    if (o.lens !== false) { B.tube([0.36, 0, 0], [0.5, 0, 0], 0.13, 0.12, MT(POL, SG), { seg: 16, cap0: false, cap1: false }); B.ell([0.5, 0, 0], [0.025, 0.105, 0.105], MT(CRY, SA), { seg: 16, rings: 8 }); }
  }
  /* ================= the items: geometry of their own; anim parts { mesh, at: (q, t) -> transform } ================= */
  const P0 = [0, 0, 0];
  const pendulum = (px, py, pz, axis, amp, spd) => (q, t) => ({ o: [px, py, pz], ang: Math.sin(t * spd) * amp * (1 + 3 * (q.bell || 0)), axis });
  const spin = (px, py, pz, axis, spd) => (q, t) => ({ o: [px, py, pz], ang: t * spd, axis });
  const ITEM = {
    BS01(B, d) { swordBase(B, d, { prof: 'leaf', w: 0.1, gw: 0.12, th: 0.026 }); B.tube([-0.12, 0.03, 0], [-0.2, 0.09, -0.02], 0.008, 0.006, MT(CRD, SH), { seg: 6 }); B.ell([-0.29, 0, 0], [0.05, 0.04, 0.04], MT(LAC, SA), { seg: 12, rings: 8 }); },
    BS02(B, d) { swordBase(B, d, { prof: 'sabre', w: 0.08, cy: u => -0.02 * u * u, gw: 0.1 }); B.torZ([0.0, 0.0, 0], 0.11, 0.012, MT(POL, SG), { seg: 20, ph0: Math.PI * 0.55, ph1: Math.PI * 1.45 }); },
    BS02_parts: [{ build: B => { B.tube([0, 0, 0], [0, -0.04, 0], 0.004, 0.004, MT(POL, SG), { seg: 6 }); B.ell([0, -0.07, 0], [0.032, 0.03, 0.032], MT(POL, SA), { seg: 12, rings: 8, th1: Math.PI * 0.62, cap: true }); }, at: pendulum(-0.06, -0.08, 0, 'x', 0.25, 3.2) }],
    BS03(B, d) { swordBase(B, d, { prof: 'straight', w: 0.075, lac: true, gw: 0.04, guard: true }); for (let i = 0; i < 7; i++) B.ell([0.15 + i * 0.1, 0, 0.018], [0.03, 0.04, 0.008], MT(LAC, SE_), { seg: 10, rings: 4, th1: Math.PI / 2 }); [1, -1].forEach(s => slab(B, [[0, 0.03 * s], [-0.05, 0.16 * s], [0.07, 0.2 * s], [0.05, 0.05 * s]], 0.012, MT(LAC, SE_))); },
    BS04(B, d) { swordBase(B, d, { prof: 'straight', w: 0.08, gw: 0.06, fullerM: MT(CRY, SA) }); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU * 1.5; B.spike([0.02 + i * 0.012, Math.cos(a) * 0.09, Math.sin(a) * 0.06], [0.02 + i * 0.012, Math.cos(a) * 0.15, Math.sin(a) * 0.1], 0.012, MT(BRU, SG)); } B.torX([0.01, 0, 0], 0.09, 0.012, MT(BRU, SG), { seg: 18 }); B.sph([0.02, 0, 0.04], 0.04, MT(LAC, SA), 10); },
    BS05(B, d) { swordBase(B, d, { prof: 'straight', w: 0.09, gw: 0.2, pommelM: MT(BRU, SG) }); for (let i = 0; i < 4; i++) B.box([0.3 + i * 0.13, 0.1, 0], [0.025, 0.025, 0.018], 0.004, MT(BRU, SB)); },
    BS05_parts: [{ build: B => { B.tube([0, 0, 0], [0, -0.05, 0], 0.003, 0.003, MT(BRU, SG), { seg: 5 }); B.box([0, -0.09, 0], [0.025, 0.035, 0.025], 0.006, MT(BRU, SG)); B.box([0, -0.09, 0], [0.019, 0.028, 0.019], 0.002, MT(GLO, SA)); }, at: pendulum(0.42, 0.11, 0, 'x', 0.3, 2.1) }],
    BS06(B, d) { swordBase(B, d, { prof: 'straight', w: 0.095, glass: true, gw: 0.16, fuller: false }); B.box([0.3, 0, 0], [0.09, 0.022, 0.008], 0.004, MT(BRU, SA)); B.ell([0.4, 0, 0], [0.025, 0.02, 0.008], MT(BRU, SA), { seg: 8, rings: 4 }); [1, -1].forEach(s => B.torZ([0.0, 0.12 * s, 0], 0.05, 0.012, MT(POL, SG), { seg: 14, ph0: s > 0 ? 0 : Math.PI, ph1: s > 0 ? Math.PI : TAU })); },
    BS07(B, d) { swordBase(B, d, { prof: 'straight', w: 0.08, lac: true, gw: 0.04 }); B.torZ([0.02, 0, 0], 0.12, 0.016, MT(POL, SG), { seg: 20, ph0: Math.PI * 0.2, ph1: Math.PI * 1.8 }); },
    BS07_parts: [0, 1, 2].map(i => ({ build: B => { B.ell([0, 0.06, 0], [0.03, 0.06, 0.008], MT(LAC, SA), { seg: 10, rings: 6 }); }, at: (q, t) => ({ o: [0.04, 0, 0.01], ang: (q.petals > i ? 0.9 : 0.15) * (i - 1) + Math.PI * 0.5 * (i - 1) * 0.4, axis: 'x' }) })),
    BS08(B, d) { swordBase(B, d, { prof: 'straight', w: 0.09, glass: true, gw: 0.18, fuller: false }); B.torX([0.35, 0, 0], 0.035, 0.008, MT(POL, SA), { seg: 14 }); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; B.spike([0.35, Math.cos(a) * 0.035, Math.sin(a) * 0.035], [0.3, Math.cos(a) * 0.045, Math.sin(a) * 0.045], 0.008, MT(POL, SA)); } },
    BS09(B, d) { swordBase(B, d, { prof: 'straight', w: 0.11, lac: true, gw: 0.22, fuller: false });
      slab(B, [[0.3, 0.05], [0.3, -0.05], [0.5, -0.05], [0.56, 0], [0.5, 0.05]], 0.026, MT(LAC, SG)); slab(B, [[0.32, 0.032], [0.32, -0.032], [0.49, -0.032], [0.53, 0], [0.49, 0.032]], 0.028, MT(GLO, SA));
      for (let i = 0; i < 3; i++) B.spike([0.02, 0.22 - i * 0.22, 0], [0.12, 0.22 - i * 0.22, 0], 0.02, MT(POL, SG)); B.torX([-0.29, 0, 0], 0.05, 0.012, MT(POL, SG), { seg: 16 }); },
    BS10(B, d) { swordBase(B, d, { prof: 'straight', w: 0.075, guard: false, gw: 0.1 }); for (let s = -1; s <= 1; s += 2) for (let i = 0; i < 3; i++) slab(B, [[0, 0.03 * s], [0.05 + i * 0.05, (0.12 + i * 0.07) * s], [-0.02 + i * 0.03, (0.06 + i * 0.05) * s]], 0.01, MT(PRL, SW)); B.sph([0.0, 0, 0], 0.05, MT(GLO, SA), 12); },
    BS10_parts: [0, 1, 2, 3, 4, 5].map(i => ({ build: B => { B.ell([0, 0.12, 0], [0.025, 0.12, 0.006], MT(POL, SE_), { seg: 8, rings: 6 }); }, at: (q, t) => ({ o: [0.5, 0, 0], ang: (i - 2.5) * 0.45 * (q.open || 0), axis: 'z', hide: (q.open || 0) < 0.05 }) })),
    CL01(B, d) { clayBase(B, d, { w: 0.15, wU: u => 0.15 * (1 - sm((u - 0.92) / 0.08) * 0.5), wD: u => 0.15 * (1 - sm((u - 0.92) / 0.08) * 0.5), guard: false }); B.tube([0, -0.2, 0], [0, 0.2, 0], 0.035, 0.035, MT(BRU, SG), { seg: 10, cap0: 'flat', cap1: 'flat' }); B.tube([0, -0.06, 0], [0, 0.06, 0], 0.045, 0.045, MT(GLO, SA), { seg: 10, cap0: 'flat', cap1: 'flat' }); for (let i = 0; i < 5; i++) B.sph([0.12 + i * 0.16, 0.12, 0.04], 0.012, MT(POL, SG), 6); },
    CL02(B, d) { clayBase(B, d, { w: 0.16, bm: MT(STO, SB) }); B.box([0.48, 0.15, 0], [0.42, 0.012, 0.035], 0.008, MT(POL, SG)); for (let i = 0; i < 6; i++) B.ell([0.2 + i * 0.12, -0.05 + (i % 2) * 0.06, 0.045], [0.04, 0.025, 0.01], MT(STO, SA), { seg: 8, rings: 4 }); },
    CL03(B, d) { clayBase(B, d, { w: 0.13, bm: MT(STO, SB), em: MT(GLO, SE_) }); for (let i = 0; i < 7; i++) B.spike([0.15 + i * 0.11, 0.12, 0], [0.19 + i * 0.11, 0.2, 0], 0.03, MT(GLO, SA)); },
    CL04(B, d) { clayBase(B, d, { w: 0.1, guard: false }); [1, -1].forEach(s => { B.surf((u, v) => { const a = lerp(0.1, 1.4, u), r = 0.22, ph = v * TAU; return [0.05 + Math.sin(a) * r * 0.5 - 0.04, s * (Math.cos(a) * -r + r * 0.15) + Math.cos(ph) * 0.025 * s, Math.sin(ph) * 0.025]; }, 12, 8, () => MT(POL, SB), { flip: s < 0 }); B.spike([0.0, s * 0.2, 0], [0.12, s * 0.26, 0], 0.035, MT(POL, SB)); }); B.torX([-0.38, 0, 0], 0.05, 0.014, MT(POL, SG), { seg: 16 }); for (let i = 0; i < 8; i++) B.torX([0.1 + i * 0.1, 0, 0], 0.03, 0.008, MT(CRD, SA), { seg: 10, rseg: 5 }); B.torZ([-0.01, 0, 0], 0.07, 0.012, MT(POL, SG), { seg: 18 }); },
    CL05(B, d) { clayBase(B, d, { w: 0.14, th: 0.05 }); for (let i = 0; i < 26; i++) { const u = i / 25, a = u * TAU * 3.2; B.sph([0.12 + u * 0.75, Math.cos(a) * 0.1, Math.sin(a) * 0.07], 0.022, MT(POL, SG), 6); } B.box([0.5, 0, 0], [0.33, 0.035, 0.053], 0.006, MT(GLO, SA)); },
    CL06(B, d) { clayBase(B, d, { blade: false, gw: 0.28 }); [1, -1].forEach(s => blade(B, { x0: 0.02, x1: 1, wU: u => 0.07 * (1 - sm((u - 0.9) / 0.1)), wD: u => 0.07 * (1 - sm((u - 0.9) / 0.1)), cy: () => s * 0.085, th: u => 0.04, m: MT(STO, SB), me: MT(STO, SB), nu: 12, nv: 10 })); B.box([0.48, 0, 0], [0.42, 0.03, 0.03], 0.01, MT(GLO, SE_)); for (let i = 0; i < 4; i++) B.box([0.15 + i * 0.2, 0, 0.042], [0.02, 0.06, 0.005], 0.002, MT(GLO, SA)); },
    CL07(B, d) { clayBase(B, d, { w: 0.16, bm: MT(STO, SB), em: MT(STO, SE_), gw: 0.3 }); B.ell([0.52, 0, 0.04], [0.14, 0.07, 0.02], MT(STO, SE_), { seg: 16, rings: 8 }); B.ell([0.52, 0, 0.05], [0.06, 0.045, 0.02], MT(GLO, SA), { seg: 14, rings: 8 }); for (let i = 0; i < 6; i++) B.box([0.15 + i * 0.13, 0.11, 0.045], [0.04, 0.01, 0.006], 0.002, MT(POL, SG)); },
    CL08(B, d) { clayBase(B, d, { blade: false, gw: 0.22 }); [1, -1].forEach(s => B.box([0.5, s * 0.13, 0], [0.48, 0.018, 0.025], 0.01, MT(POL, SB))); blade(B, { x0: 0.04, x1: 0.96, wU: u => 0.1, wD: u => 0.1, cy: () => 0, th: u => 0.012, m: MT(CRY, SA), me: MT(CRY, SL), nu: 10, nv: 8 }); B.box([0.98, 0, 0], [0.025, 0.15, 0.03], 0.01, MT(POL, SB)); for (let i = 0; i < 5; i++) B.spike([0.98, -0.12 + i * 0.06, -0.02], [1.05, -0.12 + i * 0.06, -0.02], 0.012, MT(CRY, SW)); },
    CL09(B, d) { clayBase(B, d, { w: 0.15, bm: MT(STO, SB), em: MT(STO, SE_), th: 0.05 }); for (let i = 0; i < 9; i++) { const x = 0.15 + (i * 0.37 % 1) * 0.7, y = ((i * 0.61) % 1 - 0.5) * 0.18; B.torZ([x, y, 0.05], 0.022 + (i % 3) * 0.01, 0.006, MT(STO, SE_), { seg: 10, rseg: 4 }); } B.ell([0.55, 0, 0.052], [0.1, 0.1, 0.02], MT(GLO, SA), { seg: 18, rings: 8, th1: Math.PI / 2, ph0: -Math.PI / 2, ph1: Math.PI / 2 }); B.ell([0.55, 0, -0.052], [0.1, 0.1, 0.02], MT(GLO, SA), { seg: 18, rings: 8, th0: Math.PI / 2, ph0: Math.PI / 2, ph1: Math.PI * 1.5 }); },
    CL09_parts: [0, 1].map(i => ({ build: B => { B.ell([0, 0, 0], [0.08, 0.16, 0.16], MT(GLO, SA), { seg: 16, rings: 10, ph0: i ? Math.PI / 2 : -Math.PI / 2, ph1: i ? Math.PI * 1.5 : Math.PI / 2 }); }, at: (q, t) => ({ o: [1.05 + 0.1 * Math.sin(t), (i ? 1 : -1) * 0.18 * (1 - (q.open || 0)), 0.1], ang: 0, axis: 'z', hide: (q.open || 0) < 0.05 }) })),
    CL10(B, d) { clayBase(B, d, { blade: false, gw: 0.24, gm: MT(LAC, SG) }); [1, -1].forEach(s => { B.box([0.5, s * 0.13, 0], [0.48, 0.025, 0.035], 0.012, MT(POL, SB)); for (let i = 0; i < 4; i++) B.box([0.2 + i * 0.22, s * 0.13, 0], [0.025, 0.04, 0.045], 0.01, MT(LAC, SG)); }); slab(B, [[0.96, 0.15], [1.08, 0], [0.96, -0.15]], 0.035, MT(LAC, SG)); B.box([0.95, 0, 0], [0.03, 0.15, 0.04], 0.01, MT(POL, SB)); },
    CL10_parts: [{ build: B => { B.tube([0, 0, 0], [-0.14, 0, 0], 0.006, 0.006, MT(POL, SB), { seg: 6 }); B.lathe([[-0.14, 0.0], [-0.17, 0.04], [-0.26, 0.07], [-0.33, 0.1], [-0.34, 0.1]], MT(POL, SA), { seg: 18 }); B.sph([-0.36, 0, 0], 0.025, MT(POL, SA), 8); }, at: pendulum(0.92, 0, 0, 'z', 0.35, 2.4) }],
    DD01(B, d, s) { daggerBase(B, d, { w: 0.12, glass: true, cy: u => 0.18 * Math.sin(u * Math.PI * 0.9) * (s ? -1 : 1), wU: u => 0.12 * Math.sin(Math.min(1, u * 1.05) * Math.PI) + 0.01, wD: u => 0.05 * Math.sin(Math.min(1, u) * Math.PI) + 0.008, gripM: MT(LAC, SH), guard: false }, s ? SB2 : SB); [1, -1].forEach(k => B.ell([-0.02, 0.06 * k, 0], [0.05, 0.03, 0.008], MT(LAC, SH), { seg: 10, rings: 4 })); B.sph([0.0, 0, 0.03], 0.025, MT(PRL, SW), 8); },
    DD02(B, d, s) { daggerBase(B, d, { w: 0.035, guard: false }, s ? SB2 : SB); B.torX([-0.36, 0, 0], 0.025, 0.006, MT(POL, SB), { seg: 12, rseg: 4 }); grip(B, -0.3, -0.05, 0.043, MT(CRD, SH)); },
    DD03(B, d, s) { daggerBase(B, d, { blade: false, gw: 0.08, pearl: true }, s ? SB2 : SB); B.surf((u, v) => { const x = u, ph = v * TAU, c = Math.cos(ph), w = (0.12 * Math.sin(Math.min(1, u * 1.1) * Math.PI) + 0.01) * (c > 0 ? 1 : 0.7), cy = 0.05 * Math.sin(u * Math.PI); return [x, cy + w * c, Math.sin(ph) * 0.01 * (1 - 0.7 * c * c)]; }, 18, 10, (u, v) => MT(PRL, s ? SB2 : SB), { e: (u, v) => Math.pow(Math.abs(Math.cos(v * TAU)), 4), flip: true }); for (let i = 0; i < 8; i++) B.box([0.1 + i * 0.1, 0.05 * Math.sin((0.1 + i * 0.1) * Math.PI), 0], [0.004, 0.12, 0.004], 0.001, MT(POL, SSI)); },
    DD04(B, d, s) { if (!s) { daggerBase(B, d, { w: 0.1, lac: true }, SB); for (let i = 0; i < 5; i++) B.spike([0.15 + i * 0.14, 0.05, 0], [0.18 + i * 0.14, 0.14 + (i % 2) * 0.04, 0.0], 0.025, MT(LAC, SB)); } else { daggerBase(B, d, { w: 0.05, pearl: true }, SB2); for (let i = 0; i < 7; i++) { B.spike([0.12 + i * 0.11, 0, 0], [0.15 + i * 0.11, 0.12, 0], 0.01, MT(PRL, SB2)); B.spike([0.12 + i * 0.11, 0, 0], [0.15 + i * 0.11, -0.12, 0], 0.01, MT(PRL, SB2)); } } B.torX([-0.06, 0, 0], 0.05, 0.01, MT(CRD, SA), { seg: 12 }); },
    DD05(B, d, s) { daggerBase(B, d, s ? { w: 0.1, cy: u => 0.03 * u } : { w: 0.12, glass: false }, s ? SB2 : SB); if (!s) for (let i = 0; i < 5; i++) B.box([0.2 + i * 0.13, 0, 0.032], [0.04, 0.05, 0.004], 0.002, MT(STO, SB)); },
    DD06(B, d, s) { daggerBase(B, d, { w: 0.09, glass: true, cy: u => 0.07 * u * u, gripM: MT(CRD, SH) }, s ? SB2 : SB); B.ell([-0.02, 0, 0.05], [0.04, 0.035, 0.03], MT(CRY, SA), { seg: 10, rings: 6 }); for (let i = 0; i < 2; i++) B.torX([-0.12 - i * 0.12, 0, 0], 0.05, 0.014, MT(POL, SG), { seg: 12 }); },
    DD07(B, d, s) { daggerBase(B, d, { w: 0.14, glass: true, wU: u => 0.16 * Math.pow(Math.sin(Math.min(1, u * 1.02) * Math.PI * 0.95), 0.8), wD: u => 0.03 * (1 - u), cy: u => 0.04 * u, gripM: MT(PRL, SH), guard: false }, s ? SB2 : SB); B.ell([0.02, 0, 0], [0.05, 0.09, 0.03], MT(PRL, SG), { seg: 10, rings: 6 }); },
    DD08(B, d, s) { daggerBase(B, d, { w: 0.06, pearl: true, guard: false }, s ? SB2 : SB); for (let i = 0; i < 4; i++) B.ell([0.1 + i * 0.12, 0.06 * (i % 2 ? 1 : -1), 0], [0.035, 0.02, 0.02], MT(PRL, SW), { seg: 8, rings: 4 }); B.ell([1.03, 0, 0], [0.09, 0.045, 0.045], MT(GLO, s ? SA : SL), { seg: 12, rings: 8 }); B.sph([-0.2, 0, -0.05], 0.03, MT(POL, SGO), 8); },
    DD09(B, d, s) { daggerBase(B, d, { w: s ? 0.06 : 0.08, guard: false }, s ? SB2 : SB); slab(B, [[0.0, 0.0], [0.1, s ? 0.08 : 0.1], [0.2, 0], [0.1, s ? -0.08 : -0.1]], 0.02, MT(LAC, SG)); B.sph([0.1, 0, 0.022], 0.03, MT(CRY, SA), 10); if (s) for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; B.box([0.0 + Math.cos(a) * 0.12, Math.sin(a) * 0.12, 0], [0.012, 0.012, 0.015], 0.004, MT(POL, SGO)); } },
    DD10(B, d, s) { if (!s) { daggerBase(B, d, { w: 0.08, glass: true, guard: false }, SB); slab(B, [[0.02, 0], [-0.06, 0.06], [-0.02, 0.1], [0.02, 0.06], [0.06, 0.1], [0.1, 0.06]], 0.025, MT(LAC, SA)); [1, -1].forEach(k => slab(B, [[0, 0.06 * k], [-0.08, 0.22 * k], [0.06, 0.16 * k], [0.04, 0.08 * k]], 0.01, MT(PRL, SW))); } else { daggerBase(B, d, { w: 0.09, lac: true, guard: false }, SB2); [1, -1].forEach(k => B.spike([0.0, 0.05 * k, 0], [-0.04, 0.2 * k, 0.04], 0.03, MT(LAC, SB2))); [1, -1].forEach(k => slab(B, [[0, 0.06 * k], [-0.06, 0.24 * k], [0.08, 0.18 * k], [0.06, 0.08 * k]], 0.01, MT(LAC, SA))); B.tube([-0.4, 0, 0], [-0.55, 0.05, 0], 0.01, 0.004, MT(LAC, SB2), { seg: 6 }); } },
    SP01(B, d) { spearBase(B, d, { shaftM: MT(WOO, SH), hw: 0.05 }); for (let i = 0; i < 4; i++) ringX(B, -0.42 + i * 0.22, 0.02, 0.006, MT(WOO, SA)); B.ell([-0.5, 0, 0.02], [0.04, 0.02, 0.025], MT(POL, SG), { seg: 10, rings: 6 }); B.ell([0.24, 0.05, 0.0], [0.05, 0.02, 0.004], MT(LAC, SA), { seg: 8, rings: 4 }); },
    SP02(B, d) { spearBase(B, d, { shaftM: MT(LAC, SH), headM: MT(LAC, SB), hw: 0.06 }); for (let i = 0; i < 5; i++) B.spike([0.33 + i * 0.03, 0.04, 0], [0.31 + i * 0.03, 0.09, 0], 0.012, MT(LAC, SB)); },
    SP02_parts: [{ build: B => { B.surf((u, v) => [-u * 0.22, (v - 0.5) * 0.06 * (1 - u * 0.4), Math.sin(u * 5) * 0.01], 10, 4, () => MT(PRL, SA), {}); }, at: pendulum(0.27, -0.02, 0, 'z', 0.25, 2.6) }],
    SP03(B, d) { spearBase(B, d, { hw: 0.025 }); },
    SP03_parts: [{ build: B => { B.tube([0, 0, 0], [0, -0.04, 0], 0.002, 0.002, MT(POL, SG), { seg: 4 }); B.ell([0, -0.1, 0], [0.05, 0.06, 0.05], MT(LAC, SA), { seg: 14, rings: 8 }); B.ell([0, -0.1, 0], [0.03, 0.04, 0.03], MT(GLO, SL), { seg: 10, rings: 6 }); for (let k = -1; k <= 1; k += 2) ringX(B, 0, 0.001, 0.001, MT(POL, SG)); }, at: pendulum(0.26, 0, 0, 'x', 0.22, 2.0) }],
    SP04(B, d) { spearBase(B, d, { headM: MT(LAC, SB), hw: 0.03 }); [1, -1].forEach(s => { B.surf((u, v) => { const ph = v * TAU; return [0.22 + u * 0.24, s * (0.04 + 0.06 * Math.sin(u * Math.PI) - 0.04 * u) + Math.cos(ph) * 0.012 * (1 - u), Math.sin(ph) * 0.008]; }, 10, 6, () => MT(LAC, SA), { flip: s < 0 }); }); },
    SP05(B, d) { spearBase(B, d, { shaftM: MT(POL, SH), headM: MT(POL, SB), hw: 0.03 }); B.torX([0.27, 0, 0], 0.07, 0.012, MT(POL, SB), { seg: 18 }); B.ell([0.27, 0, 0], [0.012, 0.055, 0.055], MT(GLO, SL), { seg: 14, rings: 6 }); },
    SP05_parts: [{ build: B => { for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; B.spike([0, Math.cos(a) * 0.08, Math.sin(a) * 0.08], [0, Math.cos(a) * 0.13, Math.sin(a) * 0.13], 0.018, MT(POL, SB)); } }, at: spin(0.27, 0, 0, 'x', 1.2) }, { build: B => { B.surf((u, v) => [-u * 0.06, -0.02 - u * 0.0, -(v) * 0.3 * (1 - u * 0.3) - 0.02], 6, 8, () => MT(CRD, SA), {}); }, at: pendulum(0.25, 0, 0, 'y', 0.2, 1.7) }],
    SP06(B, d) { spearBase(B, d, { shaftM: MT(PRL, SH), headM: MT(POL, SB), hw: 0.05 }); for (let i = 0; i < 12; i++) B.ell([-0.4 + i * 0.06, 0, 0], [0.022, 0.026, 0.026], MT(PRL, SG), { seg: 10, rings: 6 }); [1, -1].forEach(s => B.spike([0.36, s * 0.03, 0], [0.31, s * 0.08, 0], 0.015, MT(POL, SB))); },
    SP07(B, d) { spearBase(B, d, { shaftM: MT(CRY, SH), head: false }); B.crystal([0.28, 0, 0], [0.5, 0.02, 0], 0.035, MT(CRY, SB), { n: 6 }); B.spike([0.33, 0.02, 0], [0.42, 0.08, 0], 0.022, MT(CRY, SB)); },
    SP08(B, d) { spearBase(B, d, { shaftM: MT(WOO, SH), head: false }); for (let i = 0; i < 40; i++) { const u = i / 39, a = u * TAU * 6; B.sph([-0.45 + u * 0.75, Math.cos(a) * 0.024, Math.sin(a) * 0.024], 0.008, MT(POL, SG), 5); if (i % 6 === 3) B.spike([-0.45 + u * 0.75, Math.cos(a) * 0.024, Math.sin(a) * 0.024], [-0.45 + u * 0.75, Math.cos(a) * 0.05, Math.sin(a) * 0.05], 0.006, MT(POL, SG)); } B.lathe([[0.28, 0.0], [0.31, 0.04], [0.38, 0.055], [0.45, 0.035], [0.5, 0.0]], MT(LAC, SB), { seg: 14 }); for (let k = 0; k < 3; k++) { const a = k / 3 * TAU; B.ell([0.3, Math.cos(a) * 0.035, Math.sin(a) * 0.035], [0.035, 0.02, 0.006], MT(LAC, SA), { seg: 8, rings: 4 }); } },
    SP09(B, d) { spearBase(B, d, { shaftM: MT(LAC, SH), hw: 0.035 }); B.sph([0.27, 0, 0], 0.045, MT(CRY, SB), 14); },
    SP09_parts: [0, 1].map(i => ({ build: B => { B.torX([0, 0, 0], 0.075, 0.008, MT(POL, SG), { seg: 20 }); for (let k = 0; k < 4; k++) { const a = k / 4 * TAU; B.spike([0, Math.cos(a) * 0.07, Math.sin(a) * 0.07], [0, Math.cos(a) * (0.11 + 0.04 * (k % 2)), Math.sin(a) * (0.11 + 0.04 * (k % 2))], 0.012, MT(POL, SG)); } }, at: (q, t) => ({ o: [0.27, 0, 0], ang: t * (i ? -0.8 : 0.8) + i * 0.8, axis: i ? 'z' : 'y' }) })),
    SP10(B, d) { spearBase(B, d, { shaftM: MT(LAC, SH), head: false }); [1, 0, -1].forEach(s => blade(B, { x0: 0.28, x1: 0.5 - Math.abs(s) * 0.05, wU: u => 0.02 * Math.sin(Math.min(1, u * 1.2 + 0.1) * Math.PI), wD: u => 0.02 * Math.sin(Math.min(1, u * 1.2 + 0.1) * Math.PI), cy: u => s * (0.05 * Math.sin(u * Math.PI * 0.6)), th: u => 0.01, m: MT(POL, SB), me: MT(EDG, SE_), nu: 10, nv: 8 })); B.box([0.28, 0, 0], [0.012, 0.075, 0.015], 0.005, MT(POL, SG)); for (let i = 0; i < 9; i++) B.sph([-0.4 + i * 0.08, 0.014 * Math.sin(i * 2.1), 0.016], 0.005, MT(GLO, SA), 4); },
    SP10_parts: [{ build: B => { for (let k = 0; k < 4; k++) { const a = k / 4 * TAU; B.spike([0, 0, 0], [0, Math.cos(a) * 0.07, Math.sin(a) * 0.07], 0.018, MT(GLO, SA)); } B.sph([0, 0, 0], 0.025, MT(GLO, SA), 8); }, at: (q, t) => ({ o: [0.58 + 0.015 * Math.sin(t * 3), 0, 0], ang: t * 1.4, axis: 'x' }) }],
    SA01(B, d) { orbBase(B, d, { bodyM: MT(WOO, SB) }); B.ell([0, 0, 0.18], [0.36, 0.36, 0.26], MT(POL, SG), { seg: 20, rings: 6, th1: Math.PI * 0.42 }); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; B.sph([Math.cos(a) * 0.4, Math.sin(a) * 0.4, 0.07], 0.018, MT(POL, SG), 6); } B.sph([0, 0, 0.47], 0.04, MT(POL, SG), 8); for (let i = 0; i < 5; i++) B.torX([0.38 + i * 0.02, 0, 0], 0.11, 0.008, MT(POL, SSI), { seg: 12, rseg: 4 }); },
    SA02(B, d) { orbBase(B, d, { bodyM: MT(CRY, SB), lens: false }); B.ell([0.04, 0, 0], [0.18, 0.1, 0.06], MT(POL, SG), { seg: 14, rings: 8 }); slab(B, [[-0.12, 0], [-0.24, 0.08], [-0.22, -0.08]], 0.02, MT(POL, SG)); B.sph([0.12, 0, 0.04], 0.035, MT(LAC, SK), 8); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.5; B.sph([Math.cos(a) * 0.43, Math.sin(a) * 0.43, 0.1], 0.045, MT(PRL, SH), 10); } B.torZ([0, 0, 0], 0.44, 0.012, MT(POL, SG), { seg: 28, ph0: 0.3, ph1: 2.6 }); },
    SA03(B, d) { orbBase(B, d, { bodyM: MT(CRY, SB) }); for (let i = 0; i < 18; i++) { const a = (i % 6) / 6 * TAU + (i / 6 | 0) * 0.5, b = (i / 6 | 0) / 2 * 1.1 - 0.55, nx = Math.cos(a) * Math.cos(b), ny = Math.sin(a) * Math.cos(b), nz = Math.sin(b); if (nx > 0.75) continue; B.along([nx * 0.42, ny * 0.42, nz * 0.42], [nx, ny, nz]); B.torX([0, 0, 0], 0.08, 0.012, MT(POL, SG), { seg: 6, rseg: 4 }); B.pop(); } [1, -1].forEach(s => { B.tube([-0.05, s * 0.15, 0.38], [-0.12, s * 0.25, 0.6], 0.008, 0.006, MT(POL, SG), { seg: 5 }); B.sph([-0.12, s * 0.25, 0.62], 0.035, MT(GLO, SA), 8); }); },
    SA03_parts: [1, -1].map(s => ({ build: B => { B.ell([0, s * 0.12, 0], [0.05, 0.12, 0.008], MT(CRY, SW), { seg: 10, rings: 6 }); }, at: (q, t) => ({ o: [-0.15, s * 0.3, 0.25], ang: Math.sin(t * 22) * 0.4 * s, axis: 'x' }) })),
    SA04(B, d) { orbBase(B, d, { bodyM: MT(CRY, SB), lens: false }); B.torY([0, 0, 0], 0.47, 0.016, MT(POL, SG), { seg: 30 }); B.torZ([0, 0, 0], 0.47, 0.016, MT(POL, SG), { seg: 30 }); B.tube([0, 0, 0.47], [0, 0, 0.62], 0.012, 0.012, MT(POL, SG), { seg: 6 }); },
    SA04_parts: [{ build: B => { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; B.ell([Math.cos(a) * 0.13, Math.sin(a) * 0.13, 0], [0.1, 0.08, 0.06], MT(PRL, SW), { seg: 10, rings: 6 }); } B.ell([0, 0, -0.06], [0.04, 0.04, 0.12], MT(GLO, SA), { seg: 8, rings: 6 }); }, at: spin(0, 0, 0, 'z', 2.5) }, { build: B => { B.tube([0, 0, 0], [0.12, 0, 0], 0.006, 0.006, MT(POL, SG), { seg: 5 }); B.tube([0, 0, 0], [-0.12, 0, 0], 0.006, 0.006, MT(POL, SG), { seg: 5 }); B.ell([0.14, 0, 0], [0.03, 0.03, 0.02], MT(POL, SG), { seg: 8, rings: 4, th1: Math.PI / 2 }); B.ell([-0.14, 0, 0], [0.03, 0.03, 0.02], MT(POL, SG), { seg: 8, rings: 4, th1: Math.PI / 2 }); }, at: spin(0, 0, 0.62, 'z', 6) }],
    SA05(B, d) { orbBase(B, d, { bodyM: MT(CRY, SB), lens: false }); for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.35; B.spike([-0.3, Math.sin(a) * 0.2, Math.cos(a) * 0.1 - 0.05], [-0.75 - Math.abs(i - 2) * -0.08, Math.sin(a) * 0.45, Math.cos(a) * 0.15], 0.06, MT(CRY, SA)); } for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.4; B.spike([Math.cos(a) * 0.38, Math.sin(a) * 0.38, 0], [Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0], 0.04, MT(POL, SG)); } },
    SA06(B, d) { orbBase(B, d, { bodyM: MT(POL, SB), lens: false }); B.ell([0, 0, 0.3], [0.2, 0.2, 0.16], MT(POL, SG), { seg: 16, rings: 6, th1: Math.PI / 2 }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; B.ell([Math.cos(a) * 0.1, Math.sin(a) * 0.1, 0.42], [0.03, 0.03, 0.03], MT(CRY, SA), { seg: 8, rings: 4 }); } B.sph([0, 0, -0.5], 0.06, MT(PRL, SH), 10); B.tube([0, 0, -0.42], [0, 0, -0.46], 0.012, 0.012, MT(POL, SG), { seg: 6 }); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 1.2; B.torZ([Math.cos(a) * 0.3, Math.sin(a) * 0.3, -0.05], 0.05, 0.01, MT(POL, SG), { seg: 12 }); } },
    SA06_parts: [{ build: B => { B.torX([0, 0, 0], 0.17, 0.03, MT(POL, SG), { seg: 20, rseg: 8 }); B.ell([0, 0, 0], [0.02, 0.15, 0.15], MT(CRY, SA), { seg: 18, rings: 8 }); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; B.sph([0.02, Math.cos(a) * 0.17, Math.sin(a) * 0.17], 0.014, MT(POL, SGO), 5); } }, at: spin(0.42, 0, 0, 'x', 0.8) }],
    SA07(B, d) { orbBase(B, d, { bodyM: MT(BRU, SB), lens: false }); B.ell([0.36, 0, 0], [0.08, 0.14, 0.14], MT(GLO, SA), { seg: 16, rings: 8 }); B.torX([0.38, 0, 0], 0.15, 0.03, MT(BRU, SG), { seg: 18 }); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; B.box([Math.cos(a) * 0.43 * 0.6, Math.sin(a) * 0.43 * 0.6, 0.33], [0.04, 0.008, 0.004], 0.002, MT(GLO, SA)); } },
    SA07_parts: [0, 1, 2].map(i => ({ build: B => { const a = i / 3 * TAU + Math.PI / 2; const nx = Math.cos(a), ny = Math.sin(a); B.tube([nx * 0.3, ny * 0.3, 0], [nx * 0.5, ny * 0.5, 0], 0.075, 0.075, MT(BRU, SG), { seg: 12, cap0: false, cap1: 'flat' }); B.tube([nx * 0.42, ny * 0.42, 0], [nx * 0.5, ny * 0.5, 0], 0.08, 0.08, MT(GLO, SA), { seg: 12, cap0: false, cap1: false }); }, at: (q, t) => ({ o: [0, 0, 0], ang: 0, axis: 'z', push: (q.pist > i ? 0.04 : 0) + 0.01 * Math.sin(t * 8 + i * 2) }) })),
    SA08(B, d) { orbBase(B, d, { bodyM: MT(LAC, SH), lens: false }); B.ell([0, 0, 0.05], [0.4, 0.4, 0.34], MT(PRL, SB), { seg: 22, rings: 10, th1: Math.PI / 2 }); B.torZ([0, 0, 0.05], 0.41, 0.03, MT(POL, SG), { seg: 28 }); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; B.box([Math.cos(a) * 0.42, Math.sin(a) * 0.42, 0.0], [0.012, 0.012, 0.04], 0.004, MT(PRL, SW)); } for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, b = 0.3; B.sph([Math.cos(a) * 0.4 * Math.cos(b), Math.sin(a) * 0.4 * Math.cos(b), -0.12], 0.014, MT(GLO, SA), 5); } },
    SA08_parts: [{ build: B => { B.tube([0, 0, 0], [0.55, 0, 0], 0.05, 0.035, MT(POL, SG), { seg: 12, cap0: 'flat', cap1: false }); ringX(B, 0.2, 0.054, 0.01, MT(POL, SG)); ringX(B, 0.4, 0.045, 0.01, MT(POL, SG)); B.ell([0.55, 0, 0], [0.012, 0.035, 0.035], MT(CRY, SA), { seg: 12, rings: 6 }); }, at: (q, t) => ({ o: [0.05, 0, 0.3], ang: -0.5 + 0.12 * Math.sin(t * 0.7), axis: 'y' }) }],
    SA09(B, d) { orbBase(B, d, { body: false, lens: false }); B.sph([0, 0, 0], 0.3, MT(GLO, SG), 18); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; B.spike([Math.cos(a) * 0.28, 0, Math.sin(a) * 0.28], [Math.cos(a) * (0.5 + 0.06 * (i % 2)), 0.0, Math.sin(a) * (0.5 + 0.06 * (i % 2))], 0.06, MT(POL, SG)); } },
    SA09_parts: [{ build: B => { B.sph([0, 0, 0], 0.27, MT(PRL, SK), 18); }, at: (q, t) => ({ o: [Math.sin(t * 0.8) * 0.1 * (1 - (q.open || 0)), -0.08, 0], ang: 0, axis: 'z' }) }],
    SA10(B, d) { orbBase(B, d, { body: false, lens: false }); B.ell([0, 0, 0], [0.18, 0.18, 0.18], MT(GLO, SA), { seg: 14, rings: 10 }); },
    SA10_parts: [0, 1, 2, 3, 4, 5].map(i => ({ build: B => { B.ell([0, 0, 0], [0.4, 0.4, 0.4], MT(PRL, SB), { seg: 10, rings: 8, ph0: i / 6 * TAU + 0.08, ph1: (i + 1) / 6 * TAU - 0.08, th0: 0.3, th1: Math.PI - 0.3 }); B.torZ([0, 0, 0], 0.405, 0.008, MT(POL, SG), { seg: 6, ph0: i / 6 * TAU + 0.08, ph1: (i + 1) / 6 * TAU - 0.08 }); }, at: (q, t) => ({ o: [0, 0, 0], ang: 0, axis: 'z', scale: 1 + 0.25 * (q.open || 0) }) })).concat([0, 1, 2].map(i => ({ build: B => { for (let k = 0; k < 4; k++) { const a = k / 4 * TAU; B.spike([0, 0, 0], [0, Math.cos(a) * 0.06, Math.sin(a) * 0.06], 0.014, MT(GLO, SL)); } B.sph([0, 0, 0], 0.022, MT(GLO, SW), 6); }, at: (q, t) => ({ o: [0.02, (i - 1) * 0.13 * (q.stars > i ? 1 : 0.4), (i - 1) * 0.06], ang: t, axis: 'x', hide: !(q.stars > i) && (q.open || 0) < 0.3 }) }))),
  };
  /* ================= building ================= */
  const MESH = {};   // def id -> { body: [mesh(es)] (two for the Daggers), parts: [{ mesh, at }] }
  function build(def) {
    if (MESH[def.id]) return MESH[def.id];
    const t0 = nowMs(), fn = ITEM[def.id], parts = ITEM[def.id + '_parts'] || [];
    const one = s => { const B = GLM.builder(0.72);   /* (v562 WP: battle detail: round segments x0.72, ~30% fewer triangles) */ if (fn) fn(B, def, s); else if (def.f === 'bs') swordBase(B, def, {}); else if (def.f === 'cl') clayBase(B, def, {}); else if (def.f === 'dd') daggerBase(B, def, {}, s ? SB2 : SB); else if (def.f === 'sp') spearBase(B, def, {}); else orbBase(B, def, {}); return B.done(); };
    const body = def.f === 'dd' ? [one(0), one(1)] : [one(0)];
    const P = parts.map(p => { const B = GLM.builder(0.72); p.build(B); return { mesh: B.done(), at: p.at }; });
    const out = { body, parts: P, pal: palette(def.look), ms: nowMs() - t0, tris: body.concat(P.map(p => p.mesh)).reduce((s, m) => s + m.ntri, 0) };
    STATS.built++; STATS.buildMs += out.ms;
    return (MESH[def.id] = out);
  }
  /* ================= the GPU's state ================= */
  let NOGL = false, FAIL = 0, RETRY = 0, LASTF = 0;
  const fail = e => { const t = nowMs(); if (t - LASTF > 20000) FAIL = 0; LASTF = t; if (++FAIL >= 3) NOGL = true; else RETRY = t + 1500; try { console.warn('Weapon GL: ' + String(e && e.message || e)); } catch (e2) {} };
  function usable() {
    if (NOGL || (RETRY && nowMs() < RETRY) || flag('__WP_GL') === 0 || typeof GLM === 'undefined' || !GLM.ok()) return false;
    if (GLM.soft && !(flag('__WP_GL') === 1 || flag('__NG_GL') === 1)) return false;
    return true;
  }
  /* ================= posing ================= */
  const LK = nrm([-0.55, 0.42, 0.75]), SBW = nrm([-0.5, -0.72, 0.55]), LR = nrm([0.62, -0.62, 0.48]), PXW = [1, 0, 0], PYW = [0, SE, -CE], UPW = [0, 0, 1];
  const OUTC = [0.03, 0.02, 0.04], GLCAP = 360, STATS = { ms: 0, n: 0, built: 0, buildMs: 0, items: 0, calls: 0, tris: 0 };
  /* the blade's frame in the world (x right, y down the screen, z up) from yaw (heading on the floor), pitch (up from the floor) and
     roll (about its own length): columns x (along it), y (across its width), z (through its thickness) */
  function frame(yaw, pitch, roll, sat) {
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const X = [cy * cp, sy * cp, sp];
    // (a blade's flat turned toward the camera, roll an offset from there; a Satellite's frame is level, roll about its aim)
    let u0 = [-sy, cy, 0]; if (!sat) { const y = cross(PDW, X), l = Math.hypot(y[0], y[1], y[2]); if (l > 0.08) u0 = [y[0] / l, y[1] / l, y[2] / l]; }
    const v0 = cross(X, u0), cr = Math.cos(roll), sr = Math.sin(roll);
    const Y = [u0[0] * cr + v0[0] * sr, u0[1] * cr + v0[1] * sr, u0[2] * cr + v0[2] * sr], Z = cross(X, Y);
    return [X, Y, Z];
  }
  const rotAx = (axis, a) => { const c = Math.cos(a), s = Math.sin(a); return axis === 'x' ? [[1, 0, 0], [0, c, s], [0, -s, c]] : axis === 'y' ? [[c, 0, -s], [0, 1, 0], [s, 0, c]] : [[c, s, 0], [-s, c, 0], [0, 0, 1]]; };   // (columns: where the local axes go)
  const mulC = (F, R) => [0, 1, 2].map(j => [0, 1, 2].map(i => F[0][i] * R[j][0] + F[1][i] * R[j][1] + F[2][i] * R[j][2]));   // F's columns applied to R's columns
  const POOL = []; let PI = 0;
  const slot = () => POOL[PI] || (POOL[PI] = { R0: new Float32Array(3), R1: new Float32Array(3), R2: new Float32Array(3), T: new Float32Array(3) });
  /* the render items of one blade (its body and moving parts) at offset (ox, oy, oz) in world units of the pass */
  function itemsOf(q, M, ox, oy, oz, s, out) {
    const F = q.F || frame(q.yaw, q.pitch, q.roll, q.def.f === 'sa'), t = q.t || 0, bodyM = q.def.f === 'dd' ? [M.body[q.sub ? 1 : 0]] : M.body;
    const put = (mesh, Fc, o, sc) => { const g = slot(); PI++; const k = s * (sc || 1); g.mesh = mesh; g.R0[0] = Fc[0][0] * k; g.R0[1] = Fc[0][1] * k; g.R0[2] = Fc[0][2] * k; g.R1[0] = Fc[1][0] * k; g.R1[1] = Fc[1][1] * k; g.R1[2] = Fc[1][2] * k; g.R2[0] = Fc[2][0] * k; g.R2[1] = Fc[2][1] * k; g.R2[2] = Fc[2][2] * k;
      g.T[0] = ox + o[0]; g.T[1] = oy + o[1]; g.T[2] = oz + o[2]; g.alpha = 1; g.glow = q.glow || 0; g.glow2 = 0.4 + 0.6 * ((q.def.s >= 5 ? 1 : 0) + (q.open || 0)) + ((q.rank | 0) >= 5 ? 0.8 : 0) + ((q.rank | 0) >= 10 ? 0.6 : 0); g.spill = 0; g.kind = q.still ? 1 : 0; g.wear = 1; g.fx = 0; g.first = 0; g.cnt = 0; g.outline = true; out.push(g); };
    bodyM.forEach(m => put(m, F, [0, 0, 0]));
    if (q.def.f !== 'dd' || !q.sub) M.parts.forEach(p => { const a = p.at(q, t); if (a.hide) return; const R = mulC(F, rotAx(a.axis || 'z', a.ang || 0)), o = a.o || P0, w = [F[0][0] * o[0] + F[1][0] * o[1] + F[2][0] * o[2], F[0][1] * o[0] + F[1][1] * o[1] + F[2][1] * o[2], F[0][2] * o[0] + F[1][2] * o[1] + F[2][2] * o[2]];
      if (a.push) { w[0] += F[0][0] * a.push; w[1] += F[0][1] * a.push; w[2] += F[0][2] * a.push; }
      put(p.mesh, R, [w[0] * s, w[1] * s, w[2] * s], a.scale || 1); });   // (a part's mesh is built about its pivot)
  }
  /* ================= drawing in battle ================= */
  /* items: [{ def, X, Y (screen point under the blade, on the floor), z (tiles up), yaw, pitch, roll, len (tiles), glow, open, k (px a tile),
     t, sub, petals, pist, stars, bell }] -> drawn; false when it cannot (the caller paints 2D) */
  function draw(c, items) {
    if (!items || !items.length || !usable()) return false;
    try {
      const m = c.getTransform(), dev0 = Math.min(2, Math.max(0.25, Math.hypot(m.a, m.b))), vw = c.canvas.width / (m.a || 1), vh = c.canvas.height / (m.d || 1), vx0 = -m.e / (m.a || 1), vy0 = -m.f / (m.d || 1);   /* (v562 WP: at most 2x pixels a blade: light on a phone's GPU) */
      for (const q of items) {
        const M = build(q.def), k = q.k, s = q.len, X0 = q.X, Y0 = q.Y - q.z * k * CE;
        PI = 0; const IT = []; itemsOf(q, M, 0, 0, 0, s, IT);
        // its screen box: the blade's reach round its centre
        const ext = (q.def.f === 'sa' ? 0.75 : 1.25) * s * k + 6, bx0 = X0 - ext, by0 = Y0 - ext, bw = ext * 2, bh = ext * 2;
        if (bx0 > vx0 + vw || by0 > vy0 + vh || bx0 + bw < vx0 || by0 + bh < vy0) continue;   // (off the screen: no pass)
        const soft = GLM.soft && !flag('__WP_GLHQ'), dev = dev0 * (soft ? 0.5 : 1); let W = Math.ceil(bw * dev), H = Math.ceil(bh * dev); const sc = Math.min(1, GLCAP / Math.max(W, H)); W = Math.max(2, Math.ceil(W * sc)); H = Math.max(2, Math.ceil(H * sc));
        // world units of the pass are tiles: T are the parts' offsets from the blade's centre (z already folded into Y0)
        const S = { px: PXW, py: PYW, pd: PDW, cl: [2 * k / bw, 2 * (X0 - bx0) / bw - 1, -2 * k / bh, 1 - 2 * (Y0 - by0) / bh], v: PDW, lk: LK, ls: SBW, lr: LR, up: UPW, low: lowFx(), t: (q.t || 0) % 1000,
          outline: Math.max(0.8, 0.7 * (W / bw)), outlineCol: OUTC, outlineBias: 0.004, occ: M.pal, nocc: 0, keep: 2 };
        const t0 = nowMs(), cvs = GLM.render(W, H, S, IT); if (!cvs) return false;
        c.save(); c.drawImage(cvs, 0, 0, W, H, bx0, by0, bw, bh); c.restore();
        STATS.ms = STATS.ms * 0.9 + (nowMs() - t0) * 0.1; STATS.n++; STATS.items = IT.length; STATS.calls += GLM.stats ? GLM.stats.calls : 0; STATS.tris = GLM.stats ? GLM.stats.tris : 0;
      }
      return true;
    } catch (e) { fail(e); return false; }
  }
  /* ================= the menus: a still picture, a turning preview ================= */
  const SNAP = {};
  const SUPW = [0, -SE, CE];   // (the screen's up, in the world)
  const menuPose = (def, t, turn) => { const f = def.f, a = turn == null ? 0 : turn; if (f === 'sa') return { yaw: -0.5 + a, pitch: 0.2, roll: 0 };
    const th = (f === 'sp' ? 48 : 52) * Math.PI / 180, X = nrm([Math.cos(th), SUPW[1] * Math.sin(th), SUPW[2] * Math.sin(th)]), yaw = Math.atan2(X[1], X[0]), pitch = Math.asin(X[2]); return { yaw, pitch, roll: 0.35 * Math.sin(a) }; };
  /* render one weapon into a 2D canvas of w x h (o.turn: an angle, o.t: time, o.glow, o.open). Returns the canvas or null */
  function render2(def, w, h, o) {
    o = o || {}; if (!usable()) return null;
    try {
      const M = build(def), P = menuPose(def, o.t || 0, o.turn), k = Math.min(w, h) * (def.f === 'sa' ? 0.72 : def.f === 'sp' ? 0.78 : def.f === 'dd' ? 0.52 : def.f === 'cl' ? 0.5 : 0.58);
      PI = 0; const IT = [];
      const subs = def.f === 'dd' ? [0, 1] : [0];
      subs.forEach(sub => { const q = Object.assign({ def, t: o.t || 0, glow: o.glow || 0, open: o.open || 0, still: o.t == null, sub, petals: o.open ? 3 : 0, pist: o.open ? 3 : 0, stars: o.open ? 3 : 2, bell: 0 }, P);
        if (def.f === 'dd') { q.yaw += sub ? 0.5 : -0.5; q.roll += sub ? Math.PI : 0; }
        const len = 1, off = def.f === 'dd' ? (sub ? 0.18 : -0.18) : 0, mid = def.f === 'sa' || def.f === 'sp' ? 0 : 0.36; const F = frame(q.yaw, q.pitch, q.roll);
        itemsOf(q, M, off - F[0][0] * mid, -F[0][1] * mid, -F[0][2] * mid, len, IT); });
      const S = { px: PXW, py: PYW, pd: PDW, cl: [2 * k / w, 0, -2 * k / h, 0], v: PDW, lk: LK, ls: SBW, lr: LR, up: UPW, low: false, t: o.t || 0, outline: Math.max(1, w / 220), outlineCol: OUTC, outlineBias: 0.004, occ: M.pal, nocc: 0 };
      const cvs = GLM.render(w, h, S, IT); if (!cvs) return null;
      const out = document.createElement('canvas'); out.width = w; out.height = h; out.getContext('2d').drawImage(cvs, 0, 0, w, h, 0, 0, w, h); return out;
    } catch (e) { fail(e); return null; }
  }
  /* a still picture's data URL (cached), or null without WebGL */
  function snapshot(def, size) { size = size || 160; const key = def.id + '|' + size; if (SNAP[key]) return SNAP[key]; const cv = render2(def, size, size, {}); if (!cv) return null; try { return (SNAP[key] = cv.toDataURL('image/png')); } catch (e) { return null; } }
  /* a turning preview drawn into the canvas c (its full size) */
  function preview(c, def, t, o) { o = o || {}; const cv = c.canvas, w = cv.width, h = cv.height, r = render2(def, w, h, { t, turn: t * 0.6, glow: o.glow || 0, open: o.open || 0 }); if (!r) return false; c.clearRect(0, 0, w, h); c.drawImage(r, 0, 0); return true; }
  return { usable, draw, build, snapshot, preview, render2, palette, frame, STATS, get off() { return NOGL; }, ITEM };
})();
if (typeof self !== 'undefined') self.WEAPON_GL = WEAPON_GL;
