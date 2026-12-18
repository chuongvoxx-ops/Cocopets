/* ---------- (R13 Fear city) R13_FEAR_CITY: the folded city of the Fear door, seen through every gap ----------
   The user (on Rift 13's rolling camera): "It's very much like inception", with concept art of folded cities (streets and
   towers on every side, a city hanging upside down overhead, towers receding into a glowing haze, lantern strings and bridges
   between them): "Add them as back drops please would look amazing".
   What it is: the cliff town of the Hanging Maw going on past the edges of the walks, folded into a square tunnel that runs
   away from the viewer: on each of its four sides a street of stacked timber houses (lattice windows lit from inside, pent
   roofs of shakes, balconies with paper lanterns, struts into the rock, cranes with lift cages, a belfry, houses perched on
   basalt columns) standing with their feet on that side and their roofs toward the tunnel's axis, ring after ring receding
   into a violet haze, with the red glow of the cliff's breath at the vanishing depth; rope bridges and lantern strings cross
   from wall to wall and fold round the tunnel's corners. The tunnel is anchored to the world: it is drawn in the backdrop
   (GAP_EXT.r13dusk.back, inside the camera's roll), so the street on the side the pet's surface faces is the one under its
   feet, the right way up: on the floor the street below stands upright and the one overhead hangs upside down; walk onto the
   ceiling and the camera's roll brings the city overhead round beneath, upright; on a wall, the street on that side. Each ring
   slides along its street at its own depth as the camera moves (parallax), and its centre shifts a little (bounded) so the
   near rings move more than the far.
   How (cheap): the towers are GLM meshes (FC-FEAR-CITY-MAT 1920..1939 for the lattice windows and paper lanterns; the timber,
   shakes, iron, rope and basalt of R13S-FEAR-SCENE-MAT 1820..1839) rendered ONCE into pictures, which are composed ONCE into one
   wrapping strip picture per ring (a street: rows of small far houses on ledges, the towers set back at their depths, stairs,
   lantern strings, chasms with rope bridges, the ring's haze, then the lights again over the haze), two spires for rings 1 and
   3 (houses stacked on stilts, reaching toward the vanishing point), and two sprites (a rope bridge, a lantern string).
   The tower pictures are let go once the strips are made. A frame only lays each ring's strip on its four sides into
   R13_FEAR_SCENE's half-resolution sky buffer (drawImage only): each side cropped to the part of it in view, and clipped to its
   quarter of the square (the mitred fold) only when that part reaches a fold. The pictures are made at the sky buffer's
   sharpness within a pixel budget (about 1 Mpx, 4 MB; 1.8 Mpx on a large screen), on the loading screen, and are kept through
   the game's own resolution changes (made again only for a much sharper screen, held 3 s, at most once in 20 s).
   Without WebGL (or __R13_GL = 0, or a software rasteriser) the towers are painted in 2D instead. lowFx: five rings instead of
   seven, fewer towers, no chasms or stairs, one spire ring and one crossing ring, a coarser strip. Reduced motion: nothing here
   moves by itself (the rings follow the camera only; the breath's glow brightens and dims). window.__R13_SCENE = 0: the stage's own backdrop (this is never called). window.__R13_CITY = 0: the dusk without the
   city (as v580). The pictures are freed with the scene's (when the dungeon closes).
   API (global R13_FEAR_CITY): prep(o) -> ready?, base(g, o), draw(g, o), jobs(W, H, k), release(), stats. */
var R13_FEAR_CITY = (() => {
  const TAU = Math.PI * 2, PI = Math.PI, HAS_W = typeof window !== 'undefined';
  const win = k => { try { return HAS_W ? window[k] : undefined; } catch (e) { return undefined; } };
  const KIT = () => (typeof R13_FEAR_SCENE !== 'undefined' && R13_FEAR_SCENE && R13_FEAR_SCENE.kit) || null;
  const lowFx = () => typeof st !== 'undefined' && st && !!st.lowFx;
  const nowMs = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const cl = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, u) => a + (b - a) * u;
  const hx = h => { const n = parseInt(String(h).slice(1, 7), 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const rgba = (h, a) => { const q = hx(h); return `rgba(${q[0]},${q[1]},${q[2]},${cl(a, 0, 1).toFixed(3)})`; };
  const mix = (h1, h2, u) => { const a = hx(h1), b = hx(h2); return '#' + [0, 1, 2].map(i => Math.round(lerp(a[i], b[i], cl(u, 0, 1))).toString(16).padStart(2, '0')).join(''); };
  const rnd = s => { let q = (Math.abs(Math.round(s)) * 9301 + 49297) % 233280 || 7; return () => (q = (q * 16807) % 2147483647) / 2147483647; };
  const mkc = (w, h) => { const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.ceil(w)); cv.height = Math.max(1, Math.ceil(h)); return cv; };
  const vadd = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], vmul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const vnrm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const vcross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const STATS = { bakes: 0, bakeMs: 0, towers: 0, gl: 0, flat: 0, strips: 0, px: 0, peakPx: 0, rings: 0, frames: 0, drawn: 0, q: 0, D0: 0, log: [] };
  let GS = null;   // (warm glow sprites laid with 'lighter')
  function glowS(col) { GS = GS || {}; if (GS[col]) return GS[col]; const s = mkc(64, 64), g = s.getContext('2d'), q = hx(col), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32), cs = `${q[0]},${q[1]},${q[2]}`;
    gr.addColorStop(0, `rgba(${cs},1)`); gr.addColorStop(0.25, `rgba(${cs},.55)`); gr.addColorStop(0.6, `rgba(${cs},.14)`); gr.addColorStop(1, `rgba(${cs},0)`); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return (GS[col] = s); }
  const glow = (c, x, y, r, col, a) => { if (!(a > 0.01) || !(r > 0.3)) return; c.globalAlpha = Math.min(1, a); c.drawImage(glowS(col), x - r, y - r, r * 2, r * 2); };
  const LAMP = '#FFB45A', LAMP_HI = '#FFE2A0', PAPER = '#FF7A3A', RED = '#FF3A52';

  /* ======================= the towers (model units: x along the street, y toward the viewer, z up; feet at z = 0) ======================= */
  const BOARD = 1820, BEAM = 1820.1, SHAKE = 1820.2, DOOR = 1820.4, IRON = 1821, BRONZE = 1821.2, ROPE = 1822, CANVAS = 1822.1, GLASS = 1823, BASALT = 1824.1, LAT = 1920, LANT = 1920.1, LATD = 1920.2;
  /* a storey: w wide, h tall; win windows (or band: one long lattice band), a door, a balcony at its floor, a pent roof of shakes
     over its front (skirt), an awning; off / lean: set off sideways and leaning (crooked, as everything in the town) */
  const TW = [
    { n: 'stack', st: [{ w: 1.7, h: 1.0, win: 2, door: 1 }, { w: 1.5, h: 0.95, win: 2, balc: 1, off: 0.08, lean: 0.025 }, { w: 1.62, h: 0.92, band: 1, skirt: 1, off: -0.05, lean: -0.03 }], roof: 'gable', rh: 0.78 },
    { n: 'tall', st: [{ w: 1.15, h: 1.0, win: 1, door: 1 }, { w: 1.32, h: 0.95, win: 2, skirt: 1 }, { w: 1.08, h: 0.9, win: 1, balc: 1, lean: 0.035 }, { w: 1.22, h: 0.9, band: 1, skirt: 1, off: 0.04, lean: -0.04 }], roof: 'ridge', rh: 0.56, pole: 1 },
    { n: 'hall', st: [{ w: 2.7, h: 1.1, band: 1, awn: 1 }, { w: 2.3, h: 0.95, win: 3, balc: 1, skirt: 1 }], roof: 'ridge', rh: 0.62, chim: 1 },
    { n: 'perch', rock: 2.3, st: [{ w: 1.35, h: 0.95, win: 1, balc: 1 }], roof: 'gable', rh: 0.62 },
    { n: 'crane', st: [{ w: 1.45, h: 1.0, win: 2 }, { w: 1.3, h: 0.9, win: 1, skirt: 1, lean: 0.02 }], roof: 'ridge', rh: 0.55, crane: 1, chim: 1 },
    { n: 'belfry', st: [{ w: 1.2, h: 1.0, win: 1, door: 1 }, { w: 1.1, h: 1.0, win: 1, skirt: 1 }], roof: 'belfry', rh: 0.95 },
  ];
  const DEP = 1.0, YF = DEP / 2;   // (a storey's depth; its front face)
  const slab = (B, c, ux, uy, h, b, m) => { const uz = vnrm(vcross(ux, uy)); B.push(ux, uy, uz, c); B.box([0, 0, 0], h, b, m); B.pop(); };
  const upLathe = (B, o, prof, m, opt) => { B.push([0, 0, 1], [1, 0, 0], [0, 1, 0], o); B.lathe(prof, m, opt); B.pop(); };
  /* walk a tower's storeys: fn(S, x, z, lean) for each, then the roof's (x, z, w) */
  function walk(T, fn) { let z = T.rock || 0, last = null; for (const S of T.st) { const x = S.off || 0; fn(S, x, z, S.lean || 0); z += S.h; last = { S, x }; } return { x: last.x, z, w: last.S.w }; }
  /* a seeded choice per window: lit or dark (the same in the 3D and the 2D tower) */
  const litOf = (v, i, j) => ((v * 7919 + i * 104729 + j * 31337) % 97) / 97 > 0.22;
  function towerMesh(v, q) { const T = TW[v], B = GLM.builder(q), L = [];
    const lp = (x0, z0, a, p) => [x0 + p[0] * Math.cos(a) + p[2] * Math.sin(a), p[1], z0 - p[0] * Math.sin(a) + p[2] * Math.cos(a)];   // (a storey's local point in the model)
    if (T.rock) { upLathe(B, [0, -0.1, 0], [[-0.25, 0.8], [0.35, 0.66], [T.rock * 0.55, 0.56], [T.rock - 0.22, 0.6], [T.rock - 0.02, 0.78], [T.rock, 0.0]], BASALT, { seg: 7 });
      for (const s of [-1, 1]) { B.tube([s * 0.55, YF * 0.4, T.rock - 0.4], [s * 0.78, YF + 0.1, T.rock - 0.02], 0.05, 0.045, BEAM, { seg: 6 }); } }
    let si = 0;
    const top = walk(T, (S, x, z, a) => { const w = S.w, h = S.h, i = si++;
      B.push([Math.cos(a), 0, -Math.sin(a)], [0, 1, 0], [Math.sin(a), 0, Math.cos(a)], [x, 0, z]);
      B.box([0, 0, h / 2], [w / 2, DEP / 2, h / 2], 0.02, BOARD);
      for (const sx of [-1, 1]) B.box([sx * w / 2, YF, h / 2], [0.055, 0.055, h / 2 + 0.01], 0.012, BEAM);
      B.box([0, YF + 0.01, 0.05], [w / 2 + 0.06, 0.05, 0.05], 0.01, BEAM); B.box([0, YF + 0.01, h - 0.035], [w / 2 + 0.05, 0.045, 0.04], 0.01, BEAM);
      if (S.band) { const bw = w * 0.8, bh = h * 0.42, zc = h * 0.56, m = Math.max(2, Math.round(bw / 0.36)), lit = litOf(v, i, 0);
        B.box([0, YF + 0.008, zc], [bw / 2, 0.012, bh / 2], 0.003, lit ? LAT : LATD);
        for (let j = 1; j < m; j++) B.box([-bw / 2 + j * bw / m, YF + 0.025, zc], [0.022, 0.02, bh / 2], 0, BEAM);
        for (const s of [-1, 1]) { B.box([0, YF + 0.025, zc + s * (bh / 2 + 0.02)], [bw / 2 + 0.045, 0.026, 0.026], 0.005, BEAM); B.box([s * (bw / 2 + 0.02), YF + 0.025, zc], [0.026, 0.026, bh / 2 + 0.02], 0.005, BEAM); }
        if (lit) for (let j = 0; j < m; j++) L.push({ p: lp(x, z, a, [-bw / 2 + (j + 0.5) * bw / m, YF, zc]), r: bh * 0.95, a: 0.42, c: LAMP }); }
      else { const n = S.win || 1; for (let j = 0; j < n; j++) { const xs = (j + 1) * w / (n + 1) - w / 2;
          if (S.door && j === 0 && n > 1) { B.box([xs, YF + 0.01, 0.33], [0.15, 0.02, 0.31], 0.008, DOOR); for (const s of [-1, 1]) B.box([xs + s * 0.17, YF + 0.025, 0.35], [0.025, 0.025, 0.34], 0.006, BEAM); B.box([xs, YF + 0.025, 0.68], [0.2, 0.03, 0.03], 0.006, BEAM);
            B.sph([xs + 0.27, YF + 0.12, 0.62], 0.05, GLASS, 8); L.push({ p: lp(x, z, a, [xs + 0.27, YF + 0.12, 0.62]), r: 0.28, a: 0.55, c: LAMP_HI }); continue; }
          const ww = Math.min(0.46, w / (n + 1) * 0.95), wh = h * 0.42, zc = h * 0.57, lit = litOf(v, i, j + 1);
          B.box([xs, YF + 0.008, zc], [ww / 2, 0.012, wh / 2], 0.003, lit ? LAT : LATD);
          for (const s of [-1, 1]) { B.box([xs + s * (ww / 2 + 0.018), YF + 0.025, zc], [0.026, 0.026, wh / 2 + 0.03], 0.005, BEAM); B.box([xs, YF + 0.025, zc + s * (wh / 2 + 0.018)], [ww / 2 + 0.04, 0.026, 0.024], 0.005, BEAM); }
          B.box([xs, YF + 0.06, zc - wh / 2 - 0.05], [ww / 2 + 0.06, 0.06, 0.02], 0.006, BEAM);
          if ((i + j) % 3 === 1) slab(B, [xs - ww / 2 - 0.13, YF + 0.06, zc - 0.01], vnrm([0.2, 0.18, -0.96]), vnrm([1, -0.08, 0.2]), [0.13, wh / 2 * 0.9, 0.012], 0.005, BOARD);   // (a crooked shutter)
          if (lit) L.push({ p: lp(x, z, a, [xs, YF, zc]), r: Math.max(ww, wh) * 0.9, a: 0.45, c: LAMP }); } }
      if (S.skirt) { slab(B, [0, YF + 0.17, h + 0.03], [1, 0, 0], vnrm([0, 1, -0.6]), [w / 2 + 0.17, 0.25, 0.03], 0.01, SHAKE);
        for (const s of [-1, 1]) { const lx = s * w * 0.32; B.tube([lx, YF + 0.3, h - 0.02], [lx, YF + 0.3, h - 0.14], 0.008, 0.008, ROPE, { seg: 4 }); B.ell([lx, YF + 0.3, h - 0.24], [0.07, 0.07, 0.095], LANT, { seg: 10, rings: 6 }); L.push({ p: lp(x, z, a, [lx, YF + 0.3, h - 0.24]), r: 0.3, a: 0.55, c: PAPER }); } }
      if (S.balc) { B.box([0, YF + 0.27, 0.0], [w / 2 + 0.07, 0.27, 0.035], 0.01, BOARD); const k = Math.max(3, Math.round(w / 0.27));
        for (let j = 0; j <= k; j++) B.box([-w / 2 - 0.05 + j * (w + 0.1) / k, YF + 0.52, 0.19], [0.018, 0.018, 0.17], 0, BEAM);
        B.box([0, YF + 0.52, 0.37], [w / 2 + 0.07, 0.024, 0.02], 0.004, BEAM); B.box([0, YF + 0.52, 0.2], [w / 2 + 0.07, 0.012, 0.012], 0, BEAM);
        for (const s of [-1, 1]) B.tube([s * w * 0.38, YF + 0.5, -0.02], [s * w * 0.3, YF + 0.02, -0.42], 0.03, 0.026, BEAM, { seg: 5 });
        for (const s of [-0.5, 0.5]) { const lx = s * w * 0.8; B.sph([lx, YF + 0.53, 0.45], 0.055, LANT, 8); L.push({ p: lp(x, z, a, [lx, YF + 0.53, 0.45]), r: 0.26, a: 0.5, c: PAPER }); } }
      if (S.awn) { slab(B, [0, YF + 0.3, h * 0.88], [1, 0, 0], vnrm([0, 1, -0.5]), [w * 0.42, 0.3, 0.016], 0.005, CANVAS); for (const s of [-1, 1]) B.tube([s * w * 0.4, YF + 0.56, h * 0.74], [s * w * 0.4, YF + 0.02, h * 0.96], 0.012, 0.012, IRON, { seg: 4 }); }
      B.pop(); });
    // the roof
    const { x, z, w } = top, rh = T.rh, oh = 0.16;
    if (T.roof === 'gable') { B.push([1, 0, 0], [0, 0, 1], [0, -1, 0], [x, 0, z]); B.prism([[-w / 2 - 0.02, 0], [w / 2 + 0.02, 0], [0, rh]], -DEP / 2, DEP / 2, BOARD); B.pop();
      const apex = [x, 0, z + rh], Lr = Math.hypot(w / 2, rh) + oh;
      for (const s of [-1, 1]) { const u = vnrm([s * w / 2, 0, -rh]), nr = vnrm([s * rh, 0, w / 2]); slab(B, vadd(vadd(apex, vmul(u, Lr / 2)), vmul(nr, 0.045)), [0, -s, 0], u, [DEP / 2 + 0.14, Lr / 2, 0.045], 0.02, SHAKE); }
      B.tube([x, -DEP / 2 - 0.14, z + rh + 0.06], [x, DEP / 2 + 0.16, z + rh + 0.06], 0.05, 0.05, BEAM, { seg: 8 });
      for (const s of [-1, 1]) B.box([x + s * 0.09, YF + 0.17, z + rh + 0.12], [0.03, 0.03, 0.17], 0.006, BEAM);   // (crossed barge ends)
      const lit = litOf(v, 9, 9); B.box([x, YF + 0.01, z + rh * 0.36], [0.12, 0.012, 0.12], 0.003, lit ? LAT : LATD); if (lit) L.push({ p: [x, YF, z + rh * 0.36], r: 0.25, a: 0.4, c: LAMP }); }
    if (T.roof === 'ridge') { B.push([0, 1, 0], [0, 0, 1], [1, 0, 0], [x, 0, z]); B.prism([[-DEP / 2, -0.01], [DEP / 2, -0.01], [0, rh]], -w / 2, w / 2, BOARD); B.pop();
      const a = DEP / 2, Lr = Math.hypot(a, rh) * (a + oh) / a, ridge = [x, 0, z + rh];
      for (const s of [-1, 1]) { const u = vnrm([0, s * a, -rh]), nr = vnrm([0, s * rh, a]); slab(B, vadd(vadd(ridge, vmul(u, Lr / 2)), vmul(nr, 0.045)), [s, 0, 0], u, [w / 2 + oh, Lr / 2, 0.045], 0.02, SHAKE); }
      B.tube([x - w / 2 - oh - 0.03, 0, z + rh + 0.06], [x + w / 2 + oh + 0.03, 0, z + rh + 0.06], 0.055, 0.055, BEAM, { seg: 8 }); }
    if (T.roof === 'belfry') { const bh = 0.95; for (const sx of [-1, 1]) for (const sy of [-1, 1]) B.box([x + sx * (w / 2 - 0.06), sy * (DEP / 2 - 0.06), z + bh / 2], [0.06, 0.06, bh / 2], 0.012, BEAM);
      B.box([x, 0, z + 0.04], [w / 2 + 0.06, DEP / 2 + 0.06, 0.05], 0.01, BOARD); B.box([x, 0, z + bh - 0.05], [w / 2 + 0.08, DEP / 2 + 0.08, 0.06], 0.01, BEAM);
      upLathe(B, [x, 0, z + bh - 0.12], [[0.0, 0.03], [-0.05, 0.16], [-0.25, 0.2], [-0.5, 0.26], [-0.56, 0.29], [-0.58, 0.27]], BRONZE, { seg: 16 }); L.push({ p: [x, 0.1, z + bh - 0.6], r: 0.4, a: 0.35, c: RED });
      upLathe(B, [x, 0, z + bh], [[0.0, w * 0.78], [0.12, w * 0.6], [T.rh, 0.03]], SHAKE, { seg: 8 }); B.tube([x, 0, z + bh + T.rh - 0.05], [x, 0, z + bh + T.rh + 0.3], 0.02, 0.01, IRON, { seg: 4 }); }
    if (T.chim) { B.box([x + w * 0.28, -0.1, z + rh * 0.8], [0.1, 0.1, 0.34], 0.02, BASALT); B.box([x + w * 0.28, -0.1, z + rh * 0.8 + 0.35], [0.13, 0.13, 0.03], 0.01, BEAM); }
    if (T.pole) { const zt = z + rh; B.tube([x - 0.15, 0.05, zt], [x - 0.3, 0.1, zt + 0.7], 0.022, 0.018, BEAM, { seg: 5 }); B.tube([x - 0.3, 0.1, zt + 0.66], [x - 0.6, 0.1, zt + 0.66], 0.014, 0.014, IRON, { seg: 4 });
      B.ell([x - 0.6, 0.1, zt + 0.5], [0.075, 0.075, 0.1], LANT, { seg: 10, rings: 6 }); L.push({ p: [x - 0.6, 0.1, zt + 0.5], r: 0.34, a: 0.6, c: PAPER }); }
    if (T.crane) { const zc = z - 0.25, x0 = x + w / 2; B.box([x0 + 0.6, 0.15, zc], [0.65, 0.05, 0.05], 0.01, BEAM); B.tube([x0, 0.15, zc - 0.55], [x0 + 0.55, 0.15, zc - 0.03], 0.03, 0.03, BEAM, { seg: 5 });
      const cx = x0 + 1.15, cz = zc - 0.85; B.tube([cx, 0.15, zc - 0.04], [cx, 0.15, cz + 0.08], 0.01, 0.01, ROPE, { seg: 4 });
      B.ell([cx, 0.15, cz], [0.2, 0.2, 0.1], IRON, { seg: 10, rings: 4, th1: PI / 2 });
      for (let i = 0; i < 8; i++) { const an = i / 8 * TAU; B.tube([cx + Math.cos(an) * 0.19, 0.15 + Math.sin(an) * 0.19, cz], [cx + Math.cos(an) * 0.19, 0.15 + Math.sin(an) * 0.19, cz - 0.48], 0.008, 0.008, IRON, { seg: 4, cap0: false, cap1: false }); }
      B.ell([cx, 0.15, cz - 0.49], [0.21, 0.21, 0.025], BOARD, { seg: 10, rings: 3 }); B.box([cx + 0.03, 0.2, cz - 0.4], [0.07, 0.07, 0.07], 0.01, BOARD); }
    return { body: B.done(), L, H: z + rh + (T.pole ? 0.8 : T.roof === 'belfry' ? 0.95 + 0.3 : 0.15) }; }

  /* the view: a street seen from the tunnel's axis, a little from above (e): px per unit s */
  const EL = 0.2, SE = Math.sin(EL), CE = Math.cos(EL);
  const P2 = (p, s) => [p[0] * s, (p[1] * SE - p[2] * CE) * s];
  const LIT = { lk: vnrm([-0.5, 0.62, 0.6]), ls: vnrm([-0.4, 0.5, 0.75]), lr: vnrm([0.35, -0.7, -0.6]), key: [0.82, 0.72, 1.02], rim: [1.15, 0.3, 0.6] };
  function glTower(v, s, q) { const K = KIT(); if (!K || !K.glBase()) return null; const M = towerMesh(v, q), p = M.body.pos;
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i = 0; i < p.length; i += 3) { const [x, y] = P2([p[i], p[i + 1], p[i + 2]], s); if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const pad = 3; x0 = Math.floor(x0 - pad); y0 = Math.floor(y0 - pad); x1 = Math.ceil(x1 + pad); y1 = Math.ceil(y1 + pad); const W = x1 - x0, H = y1 - y0;
    if (!(W > 2 && H > 2) || W > 1600 || H > 1600) { if (GLM.free) GLM.free(M.body); return null; }
    const S = { px: [1, 0, 0], py: [0, SE, -CE], pd: [0, CE, SE], cl: [2 * s / W, -2 * x0 / W - 1, -2 * s / H, 1 + 2 * y0 / H], v: [0, CE, SE], lk: LIT.lk, ls: LIT.ls, lr: LIT.lr, up: [0, 0, 1], low: lowFx(), rim: LIT.rim, amb: LIT.key, t: 2.3,
      outline: cl(s * 0.014, 0.8, 2.2), outlineCol: [0.05, 0.025, 0.07], keep: 2 };
    const one = new Float32Array([1, 0, 0]), two = new Float32Array([0, 1, 0]), three = new Float32Array([0, 0, 1]);
    let cvs = null; try { cvs = GLM.render(W, H, S, [{ mesh: M.body, R0: one, R1: two, R2: three, T: new Float32Array([0, 0, 0]), alpha: 1, glow: 1, glow2: 0, spill: 0, kind: v * 0.13, wear: 0.3 + v * 0.11, fx: 0 }]); } catch (e) { cvs = null; if (K.failed) K.failed(); }
    if (GLM.free) GLM.free(M.body); if (!cvs) return null;
    const cv = mkc(W, H); cv.getContext('2d').drawImage(cvs, 0, 0, W, H, 0, 0, W, H);
    const b = P2([0, YF, 0], s); return { cv, s, base: [b[0] - x0, b[1] - y0], L: M.L.map(l => { const [x, y] = P2(l.p, s); return { x: x - x0, y: y - y0, r: l.r * s, a: l.a, c: l.c }; }), gl: true }; }

  /* the same tower painted in 2D (no WebGL): the same storeys, windows and roofs, front on */
  function flatTower(v, s) { const T = TW[v]; let w0 = 0; walk(T, S => { w0 = Math.max(w0, S.w); }); const top = walk(T, () => {}), Hm = top.z + T.rh + 1.4, Wm = Math.max(w0, T.rock ? 1.6 : 0) + (T.crane ? 2.6 : 0) + 1.2;
    const ox = (Wm / 2 - (T.crane ? 1.3 : 0)) * s, oy = (Hm - 0.25) * s, cv = mkc(Wm * s, (Hm + 0.4) * s), g = cv.getContext('2d'), L = []; g.translate(ox, oy); g.scale(s, s); g.lineJoin = 'round';
    const ink = w => { g.strokeStyle = 'rgba(14,7,20,.9)'; g.lineWidth = w || 0.03; g.stroke(); };
    if (T.rock) { const r = T.rock; g.beginPath(); g.moveTo(-0.8, 0.1); g.lineTo(-0.56, -r * 0.5); g.lineTo(-0.62, -r + 0.2); g.lineTo(-0.78, -r); g.lineTo(0.78, -r); g.lineTo(0.6, -r + 0.2); g.lineTo(0.56, -r * 0.5); g.lineTo(0.8, 0.1); g.closePath();
      const gr = g.createLinearGradient(-0.8, 0, 0.8, 0); gr.addColorStop(0, '#3C3050'); gr.addColorStop(0.55, '#241A30'); gr.addColorStop(1, '#140E1C'); g.fillStyle = gr; g.fill(); ink();
      g.strokeStyle = 'rgba(255,60,80,.5)'; g.lineWidth = 0.02; for (const x of [-0.2, 0.25]) { g.beginPath(); g.moveTo(x, -r + 0.1); g.lineTo(x + 0.05, -r * 0.5); g.lineTo(x - 0.03, 0); g.stroke(); } }
    let si = 0;
    walk(T, (S, x, z, a) => { const w = S.w, h = S.h, i = si++; g.save(); g.translate(x, -z); g.rotate(a);
      g.beginPath(); g.rect(-w / 2, -h, w, h); const gr = g.createLinearGradient(0, -h, 0, 0); gr.addColorStop(0, '#5A4034'); gr.addColorStop(1, '#3A281E'); g.fillStyle = gr; g.fill(); ink();
      g.strokeStyle = 'rgba(15,8,6,.45)'; g.lineWidth = 0.012; for (let y = -h + 0.11; y < 0; y += 0.11) { g.beginPath(); g.moveTo(-w / 2, y); g.lineTo(w / 2, y); g.stroke(); }
      g.fillStyle = '#24160F'; g.fillRect(-w / 2 - 0.06, -0.1, w + 0.12, 0.1); g.fillRect(-w / 2 - 0.05, -h, w + 0.1, 0.08); g.fillRect(-w / 2 - 0.055, -h, 0.11, h); g.fillRect(w / 2 - 0.055, -h, 0.11, h);
      const pane = (cx, cy, ww, wh, lit) => { g.fillStyle = lit ? '#FFB050' : '#1E1024'; g.fillRect(cx - ww / 2, cy - wh / 2, ww, wh); g.strokeStyle = lit ? 'rgba(60,24,10,.85)' : 'rgba(70,40,80,.5)'; g.lineWidth = 0.012; g.beginPath();
        for (let x2 = cx - ww / 2 + 0.075; x2 < cx + ww / 2; x2 += 0.075) { g.moveTo(x2, cy - wh / 2); g.lineTo(x2, cy + wh / 2); } for (let y2 = cy - wh / 2 + 0.075; y2 < cy + wh / 2; y2 += 0.075) { g.moveTo(cx - ww / 2, y2); g.lineTo(cx + ww / 2, y2); } g.stroke();
        g.strokeStyle = '#24160F'; g.lineWidth = 0.045; g.strokeRect(cx - ww / 2, cy - wh / 2, ww, wh); };
      const toM = (px, py) => [x + px * Math.cos(a) - py * Math.sin(a), -z + px * Math.sin(a) + py * Math.cos(a)];
      if (S.band) { const bw = w * 0.8, bh = h * 0.42, lit = litOf(v, i, 0); pane(0, -h * 0.56, bw, bh, lit); if (lit) { const m = Math.max(2, Math.round(bw / 0.36)); for (let j = 0; j < m; j++) { const [X, Y] = toM(-bw / 2 + (j + 0.5) * bw / m, -h * 0.56); L.push({ x: X, y: Y, r: bh * 0.95, a: 0.42, c: LAMP }); } } }
      else { const n = S.win || 1; for (let j = 0; j < n; j++) { const xs = (j + 1) * w / (n + 1) - w / 2;
          if (S.door && j === 0 && n > 1) { g.fillStyle = '#120A0C'; g.fillRect(xs - 0.15, -0.64, 0.3, 0.64); const [X, Y] = toM(xs + 0.27, -0.62); L.push({ x: X, y: Y, r: 0.28, a: 0.55, c: LAMP_HI }); continue; }
          const ww = Math.min(0.46, w / (n + 1) * 0.95), wh = h * 0.42, lit = litOf(v, i, j + 1); pane(xs, -h * 0.57, ww, wh, lit); if (lit) { const [X, Y] = toM(xs, -h * 0.57); L.push({ x: X, y: Y, r: Math.max(ww, wh) * 0.9, a: 0.45, c: LAMP }); } } }
      if (S.skirt) { g.beginPath(); g.moveTo(-w / 2 - 0.17, -h + 0.12); g.lineTo(w / 2 + 0.17, -h + 0.12); g.lineTo(w / 2 + 0.1, -h - 0.06); g.lineTo(-w / 2 - 0.1, -h - 0.06); g.closePath(); g.fillStyle = '#3A3038'; g.fill(); ink(0.02);
        for (const s2 of [-1, 1]) { const [X, Y] = toM(s2 * w * 0.32, -h + 0.24); g.fillStyle = '#E8642A'; g.beginPath(); g.ellipse(s2 * w * 0.32, -h + 0.26, 0.07, 0.09, 0, 0, TAU); g.fill(); L.push({ x: X, y: Y, r: 0.3, a: 0.55, c: PAPER }); } }
      if (S.balc) { g.strokeStyle = '#1C120C'; g.lineWidth = 0.035; g.beginPath(); g.moveTo(-w / 2 - 0.07, -0.37); g.lineTo(w / 2 + 0.07, -0.37); g.moveTo(-w / 2 - 0.07, -0.2); g.lineTo(w / 2 + 0.07, -0.2); g.stroke();
        g.lineWidth = 0.025; for (let j = 0; j <= 6; j++) { const px = -w / 2 - 0.05 + j * (w + 0.1) / 6; g.beginPath(); g.moveTo(px, -0.37); g.lineTo(px, 0.02); g.stroke(); } g.fillStyle = '#2A1C14'; g.fillRect(-w / 2 - 0.08, -0.02, w + 0.16, 0.07);
        for (const s2 of [-0.5, 0.5]) { const [X, Y] = toM(s2 * w * 0.8, -0.45); g.fillStyle = '#E8642A'; g.beginPath(); g.arc(s2 * w * 0.8, -0.45, 0.055, 0, TAU); g.fill(); L.push({ x: X, y: Y, r: 0.26, a: 0.5, c: PAPER }); } }
      if (S.awn) { g.save(); g.beginPath(); g.moveTo(-w * 0.42, -h * 0.92); g.lineTo(w * 0.42, -h * 0.92); g.lineTo(w * 0.46, -h * 0.72); g.lineTo(-w * 0.46, -h * 0.72); g.closePath(); g.clip(); for (let k2 = 0; k2 < 12; k2++) { g.fillStyle = k2 % 2 ? '#A8141C' : '#E0D4C0'; g.fillRect(-w * 0.46 + k2 * w * 0.08, -h, w * 0.08, h * 0.4); } g.restore(); }
      g.restore(); });
    const { x, z, w } = walk(T, () => {}), rh = T.rh;
    if (T.roof === 'belfry') { g.fillStyle = '#24160F'; for (const s2 of [-1, 1]) g.fillRect(x + s2 * (w / 2 - 0.06) - 0.06, -z - 0.95, 0.12, 0.95); g.fillStyle = '#4A6A58'; g.beginPath(); g.moveTo(x - 0.12, -z - 0.85); g.lineTo(x + 0.12, -z - 0.85); g.lineTo(x + 0.28, -z - 0.3); g.lineTo(x - 0.28, -z - 0.3); g.closePath(); g.fill(); ink(0.02);
      L.push({ x, y: -z - 0.4, r: 0.4, a: 0.35, c: RED }); g.beginPath(); g.moveTo(x - w * 0.78, -z - 0.95); g.lineTo(x, -z - 0.95 - rh); g.lineTo(x + w * 0.78, -z - 0.95); g.closePath(); g.fillStyle = '#342A34'; g.fill(); ink(); }
    else { g.beginPath(); g.moveTo(x - w / 2 - 0.16, -z + 0.06); g.lineTo(x, -z - rh - 0.08); g.lineTo(x + w / 2 + 0.16, -z + 0.06); g.closePath(); const gr = g.createLinearGradient(0, -z - rh, 0, -z); gr.addColorStop(0, '#4A3C48'); gr.addColorStop(1, '#2A2028'); g.fillStyle = gr; g.fill(); ink();
      if (T.roof === 'gable') { const lit = litOf(v, 9, 9); g.fillStyle = lit ? '#FFB050' : '#1E1024'; g.fillRect(x - 0.1, -z - rh * 0.36 - 0.1, 0.2, 0.2); if (lit) L.push({ x, y: -z - rh * 0.36, r: 0.25, a: 0.4, c: LAMP }); } }
    if (T.pole) { g.strokeStyle = '#24160F'; g.lineWidth = 0.04; g.beginPath(); g.moveTo(x - 0.15, -z - rh); g.lineTo(x - 0.3, -z - rh - 0.7); g.lineTo(x - 0.6, -z - rh - 0.7); g.stroke(); g.fillStyle = '#E8642A'; g.beginPath(); g.ellipse(x - 0.6, -z - rh - 0.5, 0.075, 0.1, 0, 0, TAU); g.fill(); L.push({ x: x - 0.6, y: -z - rh - 0.5, r: 0.34, a: 0.6, c: PAPER }); }
    if (T.crane) { const x0 = x + w / 2, zc = z - 0.25; g.strokeStyle = '#24160F'; g.lineWidth = 0.08; g.beginPath(); g.moveTo(x0, -zc); g.lineTo(x0 + 1.25, -zc); g.stroke(); g.lineWidth = 0.05; g.beginPath(); g.moveTo(x0, -zc + 0.55); g.lineTo(x0 + 0.55, -zc); g.stroke();
      g.strokeStyle = '#C8C0B0'; g.lineWidth = 0.015; g.beginPath(); g.moveTo(x0 + 1.15, -zc); g.lineTo(x0 + 1.15, -zc + 0.8); g.stroke(); g.strokeStyle = '#18141C'; g.lineWidth = 0.02; for (let k2 = 0; k2 < 6; k2++) { const xx = x0 + 0.96 + k2 * 0.076; g.beginPath(); g.moveTo(xx, -zc + 0.85); g.lineTo(xx, -zc + 1.33); g.stroke(); } g.fillStyle = '#18141C'; g.beginPath(); g.ellipse(x0 + 1.15, -zc + 0.85, 0.21, 0.08, 0, PI, TAU); g.fill(); g.fillRect(x0 + 0.94, -zc + 1.32, 0.42, 0.04); }
    const sc = s; return { cv, s: sc, base: [ox, oy], L: L.map(l => ({ x: ox + l.x * s, y: oy + l.y * s, r: l.r * s, a: l.a, c: l.c })), gl: false }; }

  /* a picture halved again and again (for the far rings: each strip takes the nearest one at or above its size) */
  function mips(p) { const out = [p]; let cur = p; while (cur.cv.width > 24 && cur.cv.height > 24 && out.length < 6) { const cv = mkc(cur.cv.width / 2, cur.cv.height / 2), g = cv.getContext('2d'); g.imageSmoothingEnabled = true; try { g.imageSmoothingQuality = 'high'; } catch (e) {} g.drawImage(cur.cv, 0, 0, cv.width, cv.height);
      const k = cv.width / cur.cv.width; cur = { cv, s: cur.s * k, base: [cur.base[0] * k, cur.base[1] * k], L: cur.L, Lk: (cur.Lk || 1) * k, gl: cur.gl }; out.push(cur); } return out; }

  /* ======================= the rings: one wrapping strip of street per ring ======================= */
  const F = 0.72, HAZE = [0.04, 0.15, 0.3, 0.45, 0.58, 0.7, 0.8, 0.87], HAZEC = ['#24163E', '#34205A', '#462878', '#5E2E86', '#7C3486', '#9C3C78', '#B44868', '#CA5258'];
  const CITY = { key: '', gl: false, want: null, made: -1e9, steps: null, i: 0, done: false, R: null, TP: [], strips: [], sprites: null, t0: 0 };
  function freeAll() { for (const m of CITY.TP) if (m) for (const p of m) if (p && p.cv) p.cv.width = p.cv.height = 1; CITY.TP = []; for (const sp of CITY.strips) if (sp && sp.cv) sp.cv.width = sp.cv.height = 1; CITY.strips = [];
    if (CITY.sprites) for (const k in CITY.sprites) { const sp = CITY.sprites[k]; if (sp && sp.cv) sp.cv.width = sp.cv.height = 1; } CITY.sprites = null;
    if (CITY.spires) for (const k in CITY.spires) for (const sp of CITY.spires[k]) if (sp && sp.cv) sp.cv.width = sp.cv.height = 1; CITY.spires = null; CITY.done = false; CITY.steps = null; CITY.key = ''; STATS.px = 0; }
  /* the rings' sizes for a screen: D (css px from the centre to a ring's street), hg (its street's band), Hs (the strip's height), P (its period), s (px per model unit) */
  function rings(W, H, kb, prev) { const low = lowFx(), N = low ? 5 : 7, Rs = Math.hypot(W, H) / 2, Dn = Math.max(360, Rs * 1.04), D0 = prev && prev.low === low && prev.D0 >= Dn && prev.D0 <= Dn * 1.3 ? prev.D0 : Math.ceil(Dn / 48) * 48, R = { N, D0, D: [], hg: [], Hs: [], P: [], s: [], par: [], low };
    let A = 0; for (let i = 0; i < N; i++) { const D = D0 * Math.pow(F, i), hg = D * (1 - F); R.D.push(D); R.hg.push(hg); R.s.push(hg / 2.45); R.Hs.push(hg * 2.1); R.P.push(Math.ceil(2 * D)); R.par.push(0.5 * Math.pow(F, i)); A += R.P[i] * R.Hs[i]; }
    const cap = low ? 0.4e6 : Rs > 640 ? 1.8e6 : 1.0e6;   /* (px of strip pictures: ~4 MB on a phone, ~7 MB on a large screen) */ R.q = cl(Math.floor(Math.min(kb * (low ? 0.8 : 1), Math.sqrt(cap / A)) * 4) / 4, 0.25, 2); R.A = A; return R; }
  /* the tower pictures, at the nearest ring's size (and halved for the farther ones) */
  function bakeTower(v, R, gl) { const s = R.s[0] * R.q * 1.12; let p = null; if (gl) { try { p = glTower(v, s, R.low ? 0.6 : 1); } catch (e) { p = null; const K = KIT(); if (K && K.failed) K.failed(); } }
    if (p) STATS.gl++; else { p = flatTower(v, s); STATS.flat++; } STATS.towers++; CITY.TP[v] = mips(p); }
  /* the street of ring i: its wall band with rows of small far houses on ledges, the towers set back at their depths, stairs,
     lantern strings; the ring's haze over it; the lights again over the haze */
  function bakeStrip(i, R) { const q = R.q, P = R.P[i], hg = R.hg[i], s = R.s[i], hz = HAZE[i] || 0.87, hc = HAZEC[i] || '#D86A70', Rn = rnd(1301 + i * 977), low = R.low;
    // (the towers first: where they stand, how far set back, how tall; the strip is as tall as the tallest)
    const nT = Math.max(3, Math.round(P / (s * (low ? 3.0 : 2.3)))), slots = []; let Hs = hg * 1.1;
    for (let k = 0; k < nT; k++) { const v = Math.floor(Rn() * (low ? 4 : TW.length)), b = Math.pow(Rn(), 1.4) * 0.6 * hg, kk = 1 - 0.45 * b / hg, M = CITY.TP[v], th = M ? M[0].cv.height / M[0].s * s * kk : 0; slots.push({ x: (k + 0.15 + Rn() * 0.7) * P / nT, v, b, k: kk }); Hs = Math.max(Hs, b + th + 2); }
    const cv = mkc(P * q, Hs * q), g = cv.getContext('2d'); g.scale(q, q); g.lineJoin = 'round'; g.lineCap = 'round'; const top = Hs - hg, lights = [];
    const wrap = (x, half, fn) => { fn(x); if (x + half > P) fn(x - P); if (x - half < 0) fn(x + P); };
    // the wall band: the street seen receding (the far edge meets the next ring's street)
    let gr = g.createLinearGradient(0, top, 0, Hs); gr.addColorStop(0, '#24163A'); gr.addColorStop(0.5, '#1A1028'); gr.addColorStop(1, '#100A18'); g.fillStyle = gr; g.fillRect(0, top, P, hg);
    // rows of small houses on basalt ledges, the far (small) rows first
    const NR = low ? 2 : 4; for (let r = 0; r < NR; r++) { const u = (r + 1) / NR, yb = top + hg * Math.pow(u, 1.25), hh = hg * (0.12 + 0.2 * u), dk = 1 - u;
      g.fillStyle = mix('#1C1226', '#2C2038', dk); g.fillRect(0, yb - hh * 0.12, P, hh * 0.3 + 1); g.strokeStyle = rgba('#FF3A52', 0.18 + 0.1 * u); g.lineWidth = 0.6; for (let k = 0; k < 5; k++) { const jx = Rn() * P; g.beginPath(); g.moveTo(jx, yb - hh * 0.1); g.lineTo(jx + 2, yb + hh * 0.15); g.stroke(); }
      let x = Rn() * hh; while (x < P - hh * 0.3) { const w = hh * (0.7 + Rn() * 0.9), h = hh * (0.55 + Rn() * 0.5), y0 = yb - h, rhh = h * (0.25 + Rn() * 0.25), lit = Rn(), col = mix('#2A1C26', '#3E2E3E', dk * 0.6 + Rn() * 0.3), rc = mix('#1A1220', '#30283A', dk * 0.5);
        const nw = w > hh ? 2 : 1, wins = []; for (let k = 0; k < nw; k++) if (Rn() < 0.42) wins.push([x + w * (k + 0.5) / nw, Rn() < 0.85 ? '#E8A050' : '#E86040']); const ws = Math.max(1, hh * 0.13), wy = y0 + h * 0.42, x1 = x;
        wrap(x + w / 2, w * 0.6, X => { const o = X - (x1 + w / 2); g.fillStyle = col; g.fillRect(x1 + o, y0, w, h); g.beginPath(); g.moveTo(x1 + o - w * 0.08, y0 + 0.5); g.lineTo(x1 + o + w / 2, y0 - rhh); g.lineTo(x1 + o + w * 1.08, y0 + 0.5); g.closePath(); g.fillStyle = rc; g.fill();
          for (const [wx2, wc] of wins) { g.fillStyle = wc; g.fillRect(wx2 + o - ws / 2, wy - ws * 0.6, ws, ws * 1.2); } });
        for (const [wx2] of wins) lights.push([((wx2 % P) + P) % P, wy, ws * 2.4, 0.22, LAMP]);
        if (lit < 0.1) lights.push([((x + w) % P + P) % P, yb - hh * 0.05, hh * 0.32, 0.5, PAPER]);
        x += w + hh * (0.08 + Rn() * 0.5); } }
    // chasms: a break in the street here and there (the deeper rings show through it), a rope bridge across
    const gaps = []; if (i >= 1 && !low) { const n = Rn() < 0.55 ? 1 : 2; for (let k = 0; k < n; k++) gaps.push({ x: (k + 0.2 + Rn() * 0.6) * P / n, w: hg * (0.7 + Rn() * 0.7) }); }
    const inGap = (x, m) => gaps.some(G => { const d = Math.abs(((x - G.x) % P + P * 1.5) % P - P / 2); return d < G.w / 2 + m; });
    if (gaps.length) { g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; for (const G of gaps) wrap(G.x, G.w, X => { const R2 = rnd(Math.round(G.x * 13 + i)), x0 = X - G.w / 2, x1 = X + G.w / 2; g.beginPath(); g.moveTo(x0, top - 2);
        for (let k = 1; k <= 5; k++) g.lineTo(x0 + (R2() - 0.5) * G.w * 0.16 + k * 0.02 * G.w, top + hg * k / 5); g.lineTo(x1, Hs + 1); for (let k = 5; k >= 1; k--) g.lineTo(x1 + (R2() - 0.5) * G.w * 0.16 - k * 0.02 * G.w, top + hg * (k - 1) / 5); g.closePath(); g.fill(); }); g.globalCompositeOperation = 'source-over'; }
    for (let k = slots.length - 1; k >= 0; k--) if (inGap(slots[k].x, s * 0.9)) slots.splice(k, 1);
    for (let k = lights.length - 1; k >= 0; k--) if (lights[k][1] > top - 2 && inGap(lights[k][0], 0)) lights.splice(k, 1);
    for (const G of gaps) { const yb = top + hg * (0.45 + Rn() * 0.3), sag = hg * 0.08, x0 = G.x - G.w / 2 - 2, x1 = G.x + G.w / 2 + 2, n = Math.max(6, Math.round(G.w / (s * 0.1)));
      wrap(G.x, G.w, X => { const o = X - G.x; g.strokeStyle = 'rgba(232,224,204,.5)'; g.lineWidth = Math.max(0.5, s * 0.025); for (const dy of [-s * 0.32, -s * 0.16]) { g.beginPath(); g.moveTo(x0 + o, yb + dy); g.quadraticCurveTo(G.x + o, yb + dy + sag * 2, x1 + o, yb + dy); g.stroke(); }
        g.fillStyle = '#3E2C22'; for (let k = 0; k <= n; k++) { const u = k / n, px = lerp(x0, x1, u) + o, py = yb + sag * 4 * u * (1 - u); g.fillRect(px - s * 0.04, py - s * 0.03, s * 0.07, s * 0.08); } });
      for (const u of [0.25, 0.75]) lights.push([((lerp(x0, x1, u) % P) + P) % P, yb + sag * 4 * u * (1 - u) - s * 0.4, s * 0.36, 0.6, PAPER]); }
    // the towers, set back at their depths (the farthest first); stairs and lantern strings between neighbours
    const drawn = []; for (const t of slots.slice().sort((a, b) => b.b - a.b)) { const M = CITY.TP[t.v]; if (!M) continue; const ss = s * t.k * q; let p = M[0]; for (const m of M) if (m.s >= ss * 0.98) p = m;
      const sc = s * t.k / p.s, w = p.cv.width * sc, h = p.cv.height * sc, by = Hs - t.b, fl = (t.v + i + Math.round(t.x)) % 3 === 0 && !p.gl;
      wrap(t.x, w / 2, X => { g.save(); g.translate(X, by); if (fl) g.scale(-1, 1); g.drawImage(p.cv, -p.base[0] * sc, -p.base[1] * sc, w, h); g.restore(); });
      const lk = sc * (p.Lk || 1); for (const l of p.L) wrap(t.x, w / 2, X => lights.push([X + (fl ? -1 : 1) * (l.x * (p.Lk || 1) - p.base[0]) * sc, by + (l.y * (p.Lk || 1) - p.base[1]) * sc, l.r * lk, l.a, l.c]));
      drawn.push({ x: t.x, by, h: h * 0.8, w, sc }); }
    drawn.sort((a, b) => a.x - b.x);
    for (let k = 0; k < drawn.length; k++) { const A = drawn[k], Bt = drawn[(k + 1) % drawn.length], bx = Bt.x + (k + 1 === drawn.length ? P : 0), r = Rn();
      if (r < 0.45 && !low) { // a stair flight climbing from one tower's foot toward the next one's balcony (zigzag, with a rail and lamps)
        const x0 = A.x + A.w * 0.32, x1 = bx - Bt.w * 0.32, y0 = A.by - 2, y1 = Bt.by - Bt.h * (0.28 + Rn() * 0.2); if (x1 - x0 < s * 0.6) continue; const n = 2 + Math.floor(Rn() * 2), dx = (x1 - x0) / n;
        for (let j = 0; j < n; j++) { const ax = x0 + dx * j, ay = lerp(y0, y1, j / n), bx2 = ax + dx, byy = lerp(y0, y1, (j + 1) / n), steps = Math.max(3, Math.round(Math.hypot(dx, byy - ay) / (s * 0.12)));
          wrap(ax, dx, X => { const o = X - ax; g.strokeStyle = '#1A100C'; g.lineWidth = Math.max(0.8, s * 0.06); g.beginPath(); g.moveTo(ax + o, ay); g.lineTo(bx2 + o, byy); g.stroke();
            g.strokeStyle = '#5A4232'; g.lineWidth = Math.max(0.6, s * 0.035); g.beginPath(); for (let m = 0; m <= steps; m++) { const u = m / steps, px = lerp(ax, bx2, u) + o, py = lerp(ay, byy, u); g.moveTo(px - s * 0.06, py); g.lineTo(px + s * 0.06, py - s * 0.02); } g.stroke();
            g.strokeStyle = 'rgba(232,224,204,.55)'; g.lineWidth = Math.max(0.5, s * 0.02); g.beginPath(); g.moveTo(ax + o, ay - s * 0.3); g.lineTo(bx2 + o, byy - s * 0.3); g.stroke(); });
          lights.push([bx2, byy - s * 0.38, s * 0.34, 0.55, LAMP_HI]); } }
      else { // a lantern string from roof to roof
        const x0 = A.x, y0 = A.by - A.h * (0.6 + Rn() * 0.35), x1 = bx, y1 = Bt.by - Bt.h * (0.6 + Rn() * 0.35), sag = s * (0.5 + Rn() * 0.8), n = Math.max(3, Math.round((x1 - x0) / (s * 0.45)));
        wrap(x0, x1 - x0, X => { const o = X - x0; g.strokeStyle = 'rgba(200,180,200,.45)'; g.lineWidth = Math.max(0.5, s * 0.02); g.beginPath(); g.moveTo(x0 + o, y0); g.quadraticCurveTo((x0 + x1) / 2 + o, (y0 + y1) / 2 + sag * 2, x1 + o, y1); g.stroke(); });
        for (let j = 1; j < n; j++) { const u = j / n, px = (1 - u) * (1 - u) * x0 + 2 * u * (1 - u) * ((x0 + x1) / 2) + u * u * x1, py = (1 - u) * (1 - u) * y0 + 2 * u * (1 - u) * ((y0 + y1) / 2 + sag * 2) + u * u * y1, X = ((px % P) + P) % P;
          wrap(X, s * 0.1, Z => { g.fillStyle = j % 3 ? '#E8642A' : '#FFC070'; g.beginPath(); g.ellipse(Z, py + s * 0.06, s * 0.045, s * 0.06, 0, 0, TAU); g.fill(); }); lights.push([X, py + s * 0.06, s * 0.3, 0.6, j % 3 ? PAPER : LAMP]); } } }
    // the ring's haze (the farther, the more of the violet), deepest at the band's far edge
    g.globalCompositeOperation = 'source-atop'; gr = g.createLinearGradient(0, 0, 0, Hs); gr.addColorStop(0, rgba(hc, Math.min(0.94, hz + 0.16))); gr.addColorStop(top / Hs, rgba(hc, Math.min(0.94, hz + 0.2))); gr.addColorStop(1, rgba(hc, hz * 0.45)); g.fillStyle = gr; g.fillRect(0, 0, P, Hs);
    // the lights again over the haze (dimmer the farther)
    g.globalCompositeOperation = 'lighter'; const la = 1 - hz * 0.7; for (const [x, y, r, a, c] of lights) wrap(x, r, X => glow(g, X, y, r, c, a * la)); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    STATS.strips++; STATS.px += cv.width * cv.height; return { cv, P, Hs }; }
  /* a spire for ring i (two houses stacked on stilts, reaching toward the vanishing point; one or two to a side, drawn with the
     ring's street inside its fold): pieces [tower, scale] from the foot up, the ring's haze baked in */
  const SPIRES = [[[3, 0.78], [0, 0.66]], [[1, 0.74], [5, 0.62]]], SPIRE_RINGS = [1, 3];
  function bakeSpire(i, v, R) { const q = R.q, s = R.s[i], hz = HAZE[i] || 0.87, hc = HAZEC[i] || '#D86A70', parts = [], lights = []; let y = 0, w = 0;
    for (const [tv, k] of SPIRES[v]) { const M = CITY.TP[tv]; if (!M) return null; let p = M[0]; for (const m of M) if (m.s >= s * k * q * 0.98) p = m; const sc = s * k / p.s, h = p.base[1] * sc;
      parts.push({ p, sc, y }); w = Math.max(w, p.cv.width * sc); y -= h + s * 0.45; }
    const Ht = -y + s * 0.6, W2 = w * 1.3, cv = mkc(W2 * q, Ht * q), g = cv.getContext('2d'); g.scale(q, q); const bx = W2 / 2, by = Ht - 1;
    for (let j = parts.length - 1; j >= 0; j--) { const { p, sc, y: yy } = parts[j], X = bx, Y = by + yy;
      if (j > 0) { // the stilts and the deck under the upper house
        g.strokeStyle = '#1C120C'; g.lineWidth = Math.max(1, s * 0.07); g.lineCap = 'round'; const dw = p.cv.width * sc * 0.36; for (const sx of [-1, -0.35, 0.35, 1]) { g.beginPath(); g.moveTo(X + sx * dw, Y); g.lineTo(X + sx * dw * 0.7, Y + s * 0.5); g.stroke(); }
        g.beginPath(); g.moveTo(X - dw, Y + s * 0.42); g.lineTo(X + dw * 0.7, Y + s * 0.05); g.moveTo(X + dw, Y + s * 0.42); g.lineTo(X - dw * 0.7, Y + s * 0.05); g.stroke(); g.fillStyle = '#3A281C'; g.fillRect(X - dw * 1.15, Y - s * 0.04, dw * 2.3, s * 0.09); }
      g.drawImage(p.cv, X - p.base[0] * sc, Y - p.base[1] * sc, p.cv.width * sc, p.cv.height * sc);
      const lk = sc * (p.Lk || 1); for (const l of p.L) lights.push([X + (l.x * (p.Lk || 1) - p.base[0]) * sc, Y + (l.y * (p.Lk || 1) - p.base[1]) * sc, l.r * lk, l.a, l.c]); }
    // a lantern string down the stilts
    g.strokeStyle = 'rgba(200,180,200,.45)'; g.lineWidth = Math.max(0.5, s * 0.02); g.beginPath(); g.moveTo(bx - w * 0.45, by + parts[1].y + s * 0.2); g.quadraticCurveTo(bx, by + parts[1].y + s * 0.9, bx + w * 0.5, by - s * 0.3); g.stroke();
    for (let j = 1; j < 6; j++) { const u = j / 6, px = (1 - u) * (1 - u) * (bx - w * 0.45) + 2 * u * (1 - u) * bx + u * u * (bx + w * 0.5), py = (1 - u) * (1 - u) * (by + parts[1].y + s * 0.2) + 2 * u * (1 - u) * (by + parts[1].y + s * 0.9) + u * u * (by - s * 0.3); lights.push([px, py, s * 0.3, 0.6, PAPER]); g.fillStyle = '#E8642A'; g.beginPath(); g.arc(px, py, s * 0.05, 0, TAU); g.fill(); }
    g.globalCompositeOperation = 'source-atop'; const gr = g.createLinearGradient(0, 0, 0, Ht); gr.addColorStop(0, rgba(hc, Math.min(0.94, hz + 0.22))); gr.addColorStop(1, rgba(hc, hz * 0.45)); g.fillStyle = gr; g.fillRect(0, 0, W2, Ht);
    g.globalCompositeOperation = 'lighter'; const la = 1 - hz * 0.7; for (const [x, y2, r, a, c] of lights) glow(g, x, y2, r, c, a * la); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    STATS.px += cv.width * cv.height; return { cv, W: W2, H: Ht, bx, by }; }
  /* the sprites laid across the tunnel: a rope bridge (planks on two ropes, posts with lanterns) and a string of paper lanterns, each 400 css px long and sagging */
  function bakeSprites(R) { const q = R.q * 1.25, Lb = 400, out = {};
    { const Hh = 60, cv = mkc(Lb * q, Hh * q), g = cv.getContext('2d'); g.scale(q, q); g.lineCap = 'round'; const y0 = 16, sag = 22, Y = u => y0 + sag * 4 * u * (1 - u), n = 64, L = [];
      g.strokeStyle = 'rgba(232,224,204,.5)'; g.lineWidth = 1.1; for (const dy of [-10, -5]) { g.beginPath(); for (let k = 0; k <= 40; k++) { const u = k / 40; g[k ? 'lineTo' : 'moveTo'](u * Lb, Y(u) + dy); } g.stroke(); }
      for (let k = 0; k < n; k++) { const u = (k + 0.5) / n, x = u * Lb, y = Y(u), a = Math.atan(sag * 4 * (1 - 2 * u) / Lb); g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = k % 5 ? '#4A3426' : '#5E4432'; g.fillRect(-2.5, -1.6, 4.6, 4.6); g.restore(); }
      g.strokeStyle = '#1C120C'; g.lineWidth = 1.2; for (let k = 0; k <= 8; k++) { const u = k / 8, x = u * Lb, y = Y(u); g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 11); g.stroke(); if (k % 2 === 1) { g.fillStyle = '#E8642A'; g.beginPath(); g.ellipse(x, y - 14, 2.2, 2.8, 0, 0, TAU); g.fill(); L.push([x, y - 14]); } }
      g.globalCompositeOperation = 'lighter'; for (const [x, y] of L) glow(g, x, y, 12, PAPER, 0.7); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; out.bridge = { cv, L: Lb, H: Hh, y0 }; }
    { const Hh = 50, cv = mkc(Lb * q, Hh * q), g = cv.getContext('2d'); g.scale(q, q); const y0 = 8, sag = 26, Y = u => y0 + sag * 4 * u * (1 - u);
      g.strokeStyle = 'rgba(210,190,210,.55)'; g.lineWidth = 0.9; g.beginPath(); for (let k = 0; k <= 40; k++) { const u = k / 40; g[k ? 'lineTo' : 'moveTo'](u * Lb, Y(u)); } g.stroke();
      const n = 18, L = []; for (let k = 1; k < n; k++) { const u = k / n, x = u * Lb, y = Y(u) + 4; g.fillStyle = k % 3 ? '#E8642A' : '#FFC070'; g.beginPath(); g.ellipse(x, y, 2.4, 3.2, 0, 0, TAU); g.fill(); L.push([x, y, k % 3 ? PAPER : LAMP]); }
      g.globalCompositeOperation = 'lighter'; for (const [x, y, c] of L) glow(g, x, y, 11, c, 0.75); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; out.string = { cv, L: Lb, H: Hh, y0 }; }
    for (const k in out) STATS.px += out[k].cv.width * out[k].cv.height; CITY.sprites = out; }
  /* where the bridges and strings cross (in a ring's own frame, units of its D; drawn right after their ring) */
  const CROSS = [
    { r: 1, k: 'string', a: [-1, 0.55], b: [1, 0.62] }, { r: 1, k: 'bridge', a: [0.28, 0.86], b: [0.86, 0.22] }, { r: 2, k: 'bridge', a: [-0.48, -0.88], b: [-0.56, 0.88] },
    { r: 3, k: 'string', a: [-1, -0.42], b: [1, -0.5] }, { r: 4, k: 'bridge', a: [0.86, -0.6], b: [0.9, 0.7] },
  ];

  /* make ready (one step a frame while playing; all at once on the loading screen): true once the city can be drawn */
  function prep(o) { if (win('__R13_CITY') === 0 || typeof document === 'undefined') return false; const K = KIT(); if (!K) return false;
    const gl = !!K.glBase(); if (!gl && !CITY.done && K.glPending()) return false;   // (the GPU still waking: the dusk alone a moment longer)
    let R = rings(o.W, o.H, o.kb, CITY.R), key = R.N + '|' + R.D0 + '|' + R.q + '|' + (gl ? 'g' : 'f');
    // (kept through the game's own resolution changes: any lower sharpness, up to 1.6x higher, the GPU lost after the city was made;
    // anything else must hold for 3 s, and the city is made again at most once in 20 s)
    if (CITY.R && CITY.key && key !== CITY.key) { const P0 = CITY.R, r = R.q / P0.q, same = R.N === P0.N && R.D0 === P0.D0 && (gl === CITY.gl || (CITY.done && CITY.gl)), t = nowMs();
      if (same && r < 1.6) { R = P0; key = CITY.key; }
      else { if (!CITY.want || CITY.want.key !== key) CITY.want = { key, t }; if (t - CITY.want.t < 3000 || t - CITY.made < 20000) { R = P0; key = CITY.key; } } }
    if (CITY.key !== key) {
      if ((STATS.keys = STATS.keys || []).length < 12) STATS.keys.push(key + '<' + CITY.key);
      freeAll(); CITY.key = key; CITY.R = R; CITY.gl = gl; CITY.want = null; CITY.made = nowMs(); CITY.i = 0; CITY.t0 = 0; const st2 = [], nv = R.low ? 4 : TW.length;
      for (let v = 0; v < nv; v++) st2.push(() => bakeTower(v, R, gl)); st2.push(() => bakeSprites(R)); for (let i = 0; i < R.N; i++) st2.push(() => { CITY.strips[i] = bakeStrip(i, R); }); st2.push(() => { CITY.spires = {}; for (const i of SPIRE_RINGS) if (i < R.N && !(R.low && i > 1)) CITY.spires[i] = [bakeSpire(i, 0, R), bakeSpire(i, 1, R)]; });
      st2.push(() => { for (const m of CITY.TP) if (m) for (const p of m) if (p && p.cv) p.cv.width = p.cv.height = 1; CITY.TP = []; CITY.done = true; STATS.bakes++; STATS.rings = R.N; STATS.q = R.q; STATS.D0 = R.D0; STATS.peakPx = Math.max(STATS.peakPx, STATS.px); });
      CITY.steps = st2; }
    if (CITY.steps) { const one = o.mode === 'one', all = !one && (!(K.playing && K.playing()) || win('__R13_NOBUDGET') === 1);
      while (CITY.i < CITY.steps.length) { if (!all && !one) { if (!K.budget()) break; if (K.spend) K.spend(); } const t0 = nowMs(); try { CITY.steps[CITY.i](); } catch (e) { if (typeof console !== 'undefined') console.warn('R13_FEAR_CITY bake', e); CITY.steps = null; CITY.done = false; return false; }
        const ms = nowMs() - t0; STATS.bakeMs += ms; if (STATS.log.length < 24) STATS.log.push(CITY.i + ':' + Math.round(ms)); CITY.i++; if (!all) break; }
      if (CITY.i >= CITY.steps.length) CITY.steps = null; }
    return CITY.done; }
  /* (the loading screen) the bake as jobs: one step each */
  function jobs(W, H, k) { const out = []; if (win('__R13_CITY') === 0) return out; const kb = win('__R13_SKYFULL') === 1 ? k : Math.max(0.5, k * 0.5);
    for (let i = 0; i < 18; i++) out.push(() => { if (i === 0 || CITY.steps) prep({ W, H, kb, mode: 'one' }); }); return out; }

  /* the ring's centre on the screen (in the rolled frame): the screen's centre, shifted by its depth's share of the camera's
     offset from the town's middle (bounded: a soft limit of 6 tiles), so the near rings slide more than the far */
  function centres(o) { const K = KIT(), Lv = K && K.live, X = Lv && Lv.X, T = o.T || 48, cx = o.wx / T, cy = o.wy / T;
    let mx = cx, my = cy; try { if (X && X.M) { mx = X.M.MW / 2; my = X.M.MH / 2; } } catch (e) {}
    const KM = 6, sx = KM * T * Math.tanh((cx - mx) / KM), sy = KM * T * Math.tanh((cy - my) / KM); return { sx, sy }; }
  /* the back of the tunnel: a dark violet running to the breath's red-violet glow at the vanishing depth */
  function base(g, o) { const R = CITY.R; if (!R || !CITY.done) return; const C = centres(o), far = R.par[R.N - 1], vx = o.W / 2 - C.sx * far, vy = o.H / 2 - C.sy * far, rr = R.D0 * 1.1;
    const gr = g.createRadialGradient(vx, vy, 0, vx, vy, rr); gr.addColorStop(0, '#FFC090'); gr.addColorStop(0.025, '#FF7050'); gr.addColorStop(0.08, '#E03A4E'); gr.addColorStop(0.17, '#A02C66'); gr.addColorStop(0.36, '#5A2070'); gr.addColorStop(0.66, '#2A1248'); gr.addColorStop(1, '#140826');
    g.fillStyle = gr; g.fillRect(o.x0, o.y0, o.w, o.h); }
  /* the city: ring after ring from the farthest, each street on its four sides (clipped to its quarter: the folds), the bridges
     and strings at their rings, the breath's glow at the vanishing depth */
  function draw(g, o) { const R = CITY.R; if (!R || !CITY.done) return false; const C = centres(o), K = KIT(), Lv = K && K.live, br = Lv && Lv.breath ? cl(+Lv.breath() || 0, 0, 1) : 0.5;
    const far = R.par[R.N - 1], vx = o.W / 2 - C.sx * far, vy = o.H / 2 - C.sy * far, Df = R.D0 * Math.pow(F, 6), X0 = o.x0, Y0 = o.y0, X1 = o.x0 + o.w, Y1 = o.y0 + o.h, SP = CITY.sprites;
    const folds = [];
    for (let i = R.N - 1; i >= 0; i--) { const S = CITY.strips[i]; if (!S) continue; const D = R.D[i], par = R.par[i], cx = o.W / 2 - C.sx * par, cy = o.H / 2 - C.sy * par;
      if (cx + D < X0 || cx - D > X1 || cy + D < Y0 || cy - D > Y1) continue; const inner = D - S.Hs;
      for (let s = 0; s < 4; s++) { const th = s * PI / 2, c = Math.round(Math.cos(th)), sn = Math.round(Math.sin(th));
        // (the view in the side's own frame: the side is skipped when it is off the view, only its visible part is laid, and
        // without a clip when that part lies inside the side's quarter, as it does on a floor, a wall or a ceiling)
        let lx0 = 1e9, lx1 = -1e9, ly0 = 1e9, ly1 = -1e9; for (const [X, Y] of [[X0, Y0], [X1, Y0], [X0, Y1], [X1, Y1]]) { const dx = X - cx, dy = Y - cy, lx = dx * c + dy * sn, ly = -dx * sn + dy * c; if (lx < lx0) lx0 = lx; if (lx > lx1) lx1 = lx; if (ly < ly0) ly0 = ly; if (ly > ly1) ly1 = ly; }
        const ax = Math.max(-D, lx0 - 1), bx = Math.min(D, lx1 + 1), ay = Math.max(inner, ly0 - 1), by = Math.min(D, ly1 + 1); if (!(bx > ax && by > ay)) continue;
        const u = -(o.wx * c + o.wy * sn) * par + s * S.P * 0.37, off = ((u % S.P) + S.P) % S.P, clip = Math.max(-ax, bx) > ay;
        g.save(); g.translate(cx, cy); if (s) g.rotate(th); if (clip) { const t0 = Math.max(0, inner); g.beginPath(); g.moveTo(-t0, t0); g.lineTo(t0, t0); g.lineTo(D + 1, D + 1); g.lineTo(-D - 1, D + 1); g.closePath(); g.clip(); }
        const kq = S.cv.width / S.P, ky = S.cv.height / S.Hs, sy = (ay - inner) * ky, sh = (by - ay) * ky;
        for (let x = off - S.P * Math.ceil((off + D) / S.P); x < bx; x += S.P) { const a = Math.max(x, ax), b2 = Math.min(x + S.P, bx); if (b2 - a < 0.5) continue; g.drawImage(S.cv, (a - x) * kq, sy, (b2 - a) * kq, sh, a, ay, b2 - a, by - ay); STATS.drawn++;
          const SPs = CITY.spires && CITY.spires[i]; if (SPs) { const sp = SPs[(s + i) % 2]; if (sp) { const X = x + S.P * (0.21 + 0.17 * s); if (X + sp.W / 2 > ax && X - sp.W / 2 < bx && D - sp.by < by) { g.drawImage(sp.cv, X - sp.bx, D - sp.by, sp.W, sp.H); STATS.drawn++; } } } }
        g.restore(); }
      // the folds: where two streets meet, a crease with the breath's red in it (stroked once for all the rings, below)
      if (i < 5) folds.push([cx, cy, D * F * 1.01, D - R.hg[i] * 0.04]);
      if (SP && !(R.low && i !== 1)) for (const X of CROSS) { if (X.r !== i) continue; const sp = SP[X.k]; if (!sp) continue; const ax = cx + X.a[0] * D, ay = cy + X.a[1] * D, bx2 = cx + X.b[0] * D, by2 = cy + X.b[1] * D, len = Math.hypot(bx2 - ax, by2 - ay), th = D / R.D[1] * 1.25, m = sp.H * th;
        if (Math.max(ax, bx2) + m < X0 || Math.min(ax, bx2) - m > X1 || Math.max(ay, by2) + m < Y0 || Math.min(ay, by2) - m > Y1) continue;
        g.save(); g.translate(ax, ay); g.rotate(Math.atan2(by2 - ay, bx2 - ax)); g.globalAlpha = 1 - (HAZE[i] || 0) * 0.6; g.drawImage(sp.cv, 0, -sp.y0 * th, len, sp.H * th); g.restore(); STATS.drawn++; } }
    // a breath of violet haze over the depths (the vanishing point's glow pulled toward the viewer)
    if (folds.length) { g.save(); g.beginPath(); for (const [x, y, t0, t1] of folds) for (const [a, b] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) { g.moveTo(x + a * t0, y + b * t0); g.lineTo(x + a * t1, y + b * t1); }
      g.strokeStyle = 'rgba(10,4,14,.32)'; g.lineWidth = 2.4; g.stroke(); g.strokeStyle = rgba('#FF3A52', 0.13 + 0.13 * br); g.lineWidth = 0.9; g.stroke(); g.restore(); }
    // the breath's glow over the depths (small: the tunnel's back gradient carries the rest)
    g.save(); g.globalCompositeOperation = 'lighter'; glow(g, vx, vy, Df * 2.6, '#FF3A2A', 0.26 + 0.2 * br); g.restore();
    STATS.frames++; return true; }
  function release() { freeAll(); CITY.R = null; }
  /* (a failure anywhere stops the city for the rest of the stage: the dusk as before) */
  let DEAD = false; const safe = (fn, d) => function () { if (DEAD) return d; try { return fn.apply(null, arguments); } catch (e) { DEAD = true; if (typeof console !== 'undefined') console.warn('R13_FEAR_CITY', e); try { freeAll(); } catch (e2) { /* (nothing held) */ } return d; } };
  return { prep: safe(prep, false), base: safe(base), draw: safe(draw, false), jobs: safe(jobs, []), release: () => { DEAD = false; release(); }, TW, get strips() { return CITY.strips.map(S => S && S.cv); } /* (tests) */, get stats() { return Object.assign({ done: CITY.done, key: CITY.key, step: CITY.i, steps: CITY.steps ? CITY.steps.length : 0, mb: +(STATS.px * 4 / 1048576).toFixed(2) }, STATS); } };
})();
if (typeof window !== 'undefined') window.R13_FEAR_CITY = R13_FEAR_CITY;
