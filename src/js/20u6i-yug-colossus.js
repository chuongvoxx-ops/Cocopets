/* v542 CL: MCOL, the Yuggoth Engine's seated colossus (the user, 2026-12-15, on the giant in Rift 06's far background: "redraw it to
   something more detailed and realistic, it looks very cartoonish at the moment, the shape is very simple"). An original design, a
   dead war machine the size of a cathedral, slumped on a throne of armoured columns: its head bowed, its chest plates sprung open on
   a cold reactor ring, its right forearm laid along its thigh with the hand hanging over the knee, its left arm torn off at the
   elbow with the cables still hanging. Painted once into its own canvas (the far field's deep layer in 20u6e bakes it; it costs
   nothing to draw after that).
   paint(q, pal, R, o): local units, origin at the seat, x -17..17, y -22..27 (about 48 tall). pal: { hi, mid, body, rim } (hex),
   R: a random 0..1, o.lift: how far the metal is lifted toward a cold grey so its plates read in the dark (default 0.22). */
const MCOL = (() => {
  const TAU = Math.PI * 2, hex = h => { const n = parseInt(String(h).slice(1, 7), 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  function paint(q, pal, R, o) { o = o || {}; const lift = o.lift == null ? 0.22 : o.lift;
    const hx = hex(pal.hi), bx = hex(pal.body), mx2 = hex(pal.mid), rx = hex(pal.rim), ST = [92, 98, 112],
      mix = (a, b, t, al) => `rgba(${Math.round(a[0] + (b[0] - a[0]) * t)},${Math.round(a[1] + (b[1] - a[1]) * t)},${Math.round(a[2] + (b[2] - a[2]) * t)},${al == null ? 1 : al})`,
      LT = mix(hx, ST, lift + 0.18), MD = mix(mx2, hx, 0.4 + lift * 0.6), BD = mix(bx, mx2, 0.55), DK = mix(bx, [0, 0, 0], 0.5), RIM = mix(rx, ST, 0.4, 0.5), HL = mix(hx, ST, 0.6, 0.38), ROD = mix(hx, ST, 0.75);
    const pth = pts => { q.beginPath(); pts.forEach(([a, b], k) => k ? q.lineTo(a, b) : q.moveTo(a, b)); q.closePath(); };
    const bb = pts => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [a, b] of pts) { x0 = Math.min(x0, a); y0 = Math.min(y0, b); x1 = Math.max(x1, a); y1 = Math.max(y1, b); } return [x0, y0, x1, y1]; };
    const ol = (w, a) => { q.strokeStyle = `rgba(0,0,0,${a == null ? 0.55 : a})`; q.lineWidth = w || 0.06; q.stroke(); };
    // (a bevel: a dark line just inside the lower right, a lit one just inside the upper left)
    const bev = (pts, k) => { q.save(); pth(pts); q.clip(); q.translate(0.08 * k, 0.1 * k); pth(pts); q.strokeStyle = 'rgba(0,0,0,.55)'; q.lineWidth = 0.2 * k; q.stroke(); q.translate(-0.16 * k, -0.2 * k); pth(pts); q.strokeStyle = HL; q.lineWidth = 0.12 * k; q.stroke(); q.restore(); };
    // (a rounded part shaded across x, lit on the left, a cold rim on the right; cylH the same across y, for a part lying sideways)
    const cyl = (pts, k) => { const [x0, , x1] = bb(pts), gr = q.createLinearGradient(x0, 0, x1, 0); gr.addColorStop(0, DK); gr.addColorStop(0.18, LT); gr.addColorStop(0.34, MD); gr.addColorStop(0.66, BD); gr.addColorStop(0.9, DK); gr.addColorStop(1, RIM); q.fillStyle = gr; pth(pts); q.fill(); bev(pts, 0.5); pth(pts); ol(k); };
    const cylH = (pts, k) => { const [, y0, , y1] = bb(pts), gr = q.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, LT); gr.addColorStop(0.3, MD); gr.addColorStop(0.75, BD); gr.addColorStop(1, DK); q.fillStyle = gr; pth(pts); q.fill(); bev(pts, 0.5); pth(pts); ol(k); };
    // (a flat armour plate lit from the upper left; t: a face turned away, darker)
    const slab = (pts, t, k) => { const [x0, y0, x1, y1] = bb(pts), gr = q.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, t ? MD : LT); gr.addColorStop(0.45, t ? BD : MD); gr.addColorStop(1, DK); q.fillStyle = gr; pth(pts); q.fill(); bev(pts, 0.9); pth(pts); ol(k); };
    const groove = (a, b, c2, d, w) => { q.lineCap = 'round'; q.strokeStyle = 'rgba(0,0,0,.6)'; q.lineWidth = w || 0.08; q.beginPath(); q.moveTo(a, b); q.lineTo(c2, d); q.stroke(); q.strokeStyle = HL; q.lineWidth = (w || 0.08) * 0.55; q.beginPath(); q.moveTo(a + 0.05, b + 0.07); q.lineTo(c2 + 0.05, d + 0.07); q.stroke(); q.lineCap = 'butt'; };
    const quad = (ax, ay, bx2, by2, w0, w1) => { const L = Math.hypot(bx2 - ax, by2 - ay) || 1, nx = -(by2 - ay) / L, ny = (bx2 - ax) / L; return [[ax + nx * w0, ay + ny * w0], [bx2 + nx * w1, by2 + ny * w1], [bx2 - nx * w1, by2 - ny * w1], [ax - nx * w0, ay - ny * w0]]; };
    const tube = (ax, ay, bx2, by2, w0, w1, k) => cyl(quad(ax, ay, bx2, by2, w0, w1), k);
    const rivets = (x0, y0, x1, y1, n, r) => { for (let k = 0; k < n; k++) { const u = n > 1 ? k / (n - 1) : 0.5, x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u; q.fillStyle = 'rgba(0,0,0,.6)'; q.beginPath(); q.arc(x + r * 0.3, y + r * 0.3, r, 0, TAU); q.fill(); q.fillStyle = HL; q.beginPath(); q.arc(x - r * 0.15, y - r * 0.15, r * 0.6, 0, TAU); q.fill(); } };
    // (a round joint: a domed disc, a groove ring, a bolt in its middle)
    const disc = (x, y, r) => { const gr = q.createRadialGradient(x - r * 0.35, y - r * 0.4, 0, x, y, r * 1.05); gr.addColorStop(0, LT); gr.addColorStop(0.5, MD); gr.addColorStop(1, DK); q.fillStyle = gr; q.beginPath(); q.arc(x, y, r, 0, TAU); q.fill(); ol(0.06);
      q.strokeStyle = 'rgba(0,0,0,.5)'; q.lineWidth = r * 0.12; q.beginPath(); q.arc(x, y, r * 0.62, 0, TAU); q.stroke(); q.fillStyle = DK; q.beginPath(); q.arc(x, y, r * 0.24, 0, TAU); q.fill(); q.fillStyle = HL; q.beginPath(); q.arc(x - r * 0.08, y - r * 0.08, r * 0.1, 0, TAU); q.fill(); };
    // (a hydraulic ram: its barrel, a collar, the bright rod sliding out of it, an eye at each end)
    const ram = (ax, ay, bx2, by2, w) => { const mx = ax + (bx2 - ax) * 0.56, my = ay + (by2 - ay) * 0.56; tube(ax, ay, mx, my, w, w * 0.94, 0.05);
      const P = quad(mx, my, bx2, by2, w * 0.42, w * 0.42), [x0, , x1] = bb(P), gr = q.createLinearGradient(x0, 0, x1, 0); gr.addColorStop(0, DK); gr.addColorStop(0.3, ROD); gr.addColorStop(0.55, LT); gr.addColorStop(1, DK); q.fillStyle = gr; pth(P); q.fill(); ol(0.04);
      cyl(quad(mx - (bx2 - ax) * 0.03, my - (by2 - ay) * 0.03, mx + (bx2 - ax) * 0.03, my + (by2 - ay) * 0.03, w * 1.18, w * 1.18), 0.05); disc(ax, ay, w * 0.95); disc(bx2, by2, w * 0.7); };
    const bz = (P, u) => { const v = 1 - u; return P.length === 3 ? [v * v * P[0][0] + 2 * v * u * P[1][0] + u * u * P[2][0], v * v * P[0][1] + 2 * v * u * P[1][1] + u * u * P[2][1]] : [v * v * v * P[0][0] + 3 * v * v * u * P[1][0] + 3 * v * u * u * P[2][0] + u * u * u * P[3][0], v * v * v * P[0][1] + 3 * v * v * u * P[1][1] + 3 * v * u * u * P[2][1] + u * u * u * P[3][1]]; };
    // (a cable: dark, a thin lit line along it)
    const cable = (P, w) => { q.lineCap = 'round'; q.beginPath(); q.moveTo(P[0][0], P[0][1]); if (P.length === 3) q.quadraticCurveTo(P[1][0], P[1][1], P[2][0], P[2][1]); else q.bezierCurveTo(P[1][0], P[1][1], P[2][0], P[2][1], P[3][0], P[3][1]);
      q.strokeStyle = DK; q.lineWidth = w; q.stroke(); q.save(); q.translate(-w * 0.22, -w * 0.18); q.strokeStyle = HL; q.lineWidth = w * 0.28; q.stroke(); q.restore(); q.lineCap = 'butt'; };
    // (a ribbed duct along a curve: short barrel segments, a collar every few)
    const duct = (P, w, n) => { let [px, py] = bz(P, 0); for (let k = 1; k <= n; k++) { const [x, y] = bz(P, k / n); tube(px, py, x, y, w, w, 0.05); if (k % 3 === 0) { const dx = x - px, dy = y - py; cyl(quad(x - dx * 0.12, y - dy * 0.12, x + dx * 0.12, y + dy * 0.12, w * 1.22, w * 1.22), 0.05); } px = x; py = y; } };
    const vent = (x, y, w, h, n) => { for (let k = 0; k < n; k++) { const yy = y + k * h / n; q.fillStyle = 'rgba(0,0,0,.72)'; q.fillRect(x, yy, w, h / n * 0.5); q.fillStyle = HL; q.fillRect(x, yy + h / n * 0.5, w, h / n * 0.12); } };
    q.save(); q.lineJoin = 'miter';

    // ── the throne's back: a wall of armoured columns, its crown broken into stumps ──
    const TB = [[-12.6, 27], [-12.6, -6], [-11.4, -10.5], [-9.6, -9.2], [-8.2, -14.6], [-6.4, -12.8], [-4.6, -17.2], [-2.2, -15.4], [0.4, -18.4], [2.6, -15], [4.8, -16.8], [6.6, -12.4], [8.8, -14], [10.4, -9.6], [12.6, -8], [12.6, 27]];
    slab(TB, 1, 0.1); q.save(); pth(TB); q.clip();
    for (let k = 0; k < 6; k++) { const x0 = -11.9 + k * 4.0, x1 = x0 + 2.9;
      q.fillStyle = 'rgba(0,0,0,.75)'; q.fillRect(x1, -20, 1.1, 48); tube(x1 + 0.55, -20, x1 + 0.55, 27, 0.26, 0.26, 0.03);   // (the gap behind, a pipe in it)
      cyl([[x0, -20], [x1, -20], [x1, 27], [x0, 27]], 0.06);
      for (let y = -17 + (k % 2) * 1.6; y < 26; y += 3.4) { groove(x0 + 0.1, y, x1 - 0.1, y, 0.07); rivets(x0 + 0.45, y + 0.5, x1 - 0.45, y + 0.5, 3, 0.1); }
      if (k % 2) vent(x0 + 0.6, -4 + k, x1 - x0 - 1.2, 2.2, 5); }
    q.restore();
    // (shards of the crown still standing, bent; a snapped mast)
    slab([[-5.4, -16.4], [-4.1, -21.2], [-3.2, -20.7], [-4.0, -15.8]], 0, 0.06); slab([[5.2, -15.8], [7.6, -19.8], [8.5, -19.1], [6.5, -15.1]], 0, 0.06); slab([[-0.4, -18.2], [0.3, -22], [1.1, -21.6], [0.8, -17.6]], 1, 0.06);
    tube(11, -9.2, 12.0, -19.6, 0.42, 0.3, 0.05); for (let k = 0; k < 4; k++) groove(10.6 + k * 0.27, -11 - k * 2.4, 12.2 + k * 0.1, -11.2 - k * 2.4, 0.07);
    // ── two great ducts arching off the throne's crown down into its pylons ──
    duct([[-9.4, -12], [-14.6, -12.4], [-15.6, -5], [-14.4, 1.4]], 1.0, 12); duct([[9.6, -11.6], [14.8, -12], [15.8, -4.6], [14.4, 1.4]], 1.0, 12);
    // ── the pylons each side: armoured blocks, grilles, rivet seams ──
    for (const s of [-1, 1]) { const P = [[s * 16.6, 0.6], [s * 12.4, -0.6], [s * 12.4, 27], [s * 16.6, 27]]; s < 0 ? slab(P, 0, 0.08) : slab(P, 1, 0.08);
      vent(Math.min(s * 15.8, s * 13.2), 3, 2.6, 4, 7); vent(Math.min(s * 15.8, s * 13.2), 14, 2.6, 3, 5); groove(s * 12.6, 9.4, s * 16.4, 9.8, 0.08); groove(s * 12.6, 19.6, s * 16.4, 20, 0.08); rivets(s * 13, 10.2, s * 16, 10.5, 5, 0.12); }
    // ── the seat: a lit top, its front face in panels and vents ──
    slab([[-13.6, 9.4], [13.6, 9.4], [14.4, 12], [-14.4, 12]], 0, 0.08); slab([[-14.4, 12], [14.4, 12], [14.4, 27], [-14.4, 27]], 1, 0.08);
    for (let k = 0; k < 6; k++) { const x0 = -13.6 + k * 4.6; groove(x0, 12.4, x0, 26.6, 0.08); vent(x0 + 0.8, 16.2, 3, 2.4, 5); rivets(x0 + 0.6, 13, x0 + 3.8, 13, 4, 0.1); }
    groove(-14.2, 21.4, 14.2, 21.4, 0.1);
    // ── the pelvis and the hips' armour ──
    slab([[-6.2, 5.2], [6.2, 5.2], [7, 10], [-7, 10]], 1, 0.08); groove(-5.6, 7.4, 5.6, 7.4, 0.07);
    // ── legs: thighs coming forward, armoured knees, shins with rams down their sides, heavy feet ──
    for (const s of [-1, 1]) {
      slab([[s * 1.4, 7.2], [s * 5.6, 6.4], [s * 8.2, 8], [s * 8.5, 12.6], [s * 5.4, 13.6], [s * 1.8, 12.8]], s > 0 ? 1 : 0, 0.08);
      slab([[s * 2.4, 6.6], [s * 6.8, 6.1], [s * 7.9, 8.6], [s * 3, 9.5]], 0, 0.06); rivets(s * 3, 9.1, s * 7.4, 8.4, 5, 0.1); groove(s * 2.2, 11.2, s * 8.2, 10.8, 0.07);
      ram(s * 8.0, 9.4, s * 7.8, 19.6, 0.38);
      cyl([[s * 2.5, 13.1], [s * 7.5, 13.1], [s * 7.1, 23.7], [s * 2.9, 23.7]], 0.08);
      slab([[s * 3.3, 14.8], [s * 6.7, 14.8], [s * 6.3, 22.5], [s * 3.7, 22.5]], s > 0 ? 1 : 0, 0.06); for (let k = 0; k < 4; k++) groove(s * 3.6, 16.6 + k * 1.5, s * 6.4, 16.6 + k * 1.5, 0.06);
      ram(s * 2.9, 14.8, s * 3.1, 22.8, 0.28);
      slab([[s * 3.4, 12.0], [s * 6.6, 11.8], [s * 7.4, 13.8], [s * 6.2, 15.6], [s * 3.8, 15.6], [s * 2.8, 13.8]], 0, 0.07); groove(s * 5, 12.2, s * 5, 15.3, 0.06); disc(s * 5, 13.8, 0.55);   // (the knee's cap)
      disc(s * 5, 23.8, 1.1);
      slab([[s * 1.6, 24.0], [s * 8.4, 23.6], [s * 9.7, 26.9], [s * 0.9, 26.9]], 1, 0.08); for (let k = 1; k < 4; k++) groove(s * (1.3 + k * 2.1), 24.6, s * (1.1 + k * 2.3), 26.7, 0.07); }
    // ── the torso: segmented belly, flex cables at its sides ──
    for (let k = 0; k < 4; k++) { const y0 = 1.4 + k * 1.15, hw = 5.0 - k * 0.25; cylH([[-hw, y0], [hw, y0], [hw - 0.2, y0 + 1.05], [-hw + 0.2, y0 + 1.05]], 0.05); rivets(-hw + 0.5, y0 + 0.5, hw - 0.5, y0 + 0.5, 7, 0.08); }
    for (const s of [-1, 1]) for (let k = 0; k < 2; k++) cable([[s * (5.0 + k * 0.6), 0.6], [s * (6.8 + k * 0.6), 2.6], [s * (6.6 + k * 0.4), 5.4], [s * (5.4 + k * 0.6), 7.4]], 0.36);
    // (the chest a cage sprung open: the dark inside, a spine, girder ribs, the reactor's ring gone cold)
    const CV = [[-6.6, -9.6], [6.6, -9.6], [6.0, -1.2], [3.8, 1.8], [-3.8, 1.8], [-6.0, -1.2]];
    slab(CV, 1, 0.08); q.save(); pth(CV); q.clip(); q.fillStyle = 'rgba(0,0,0,.72)'; q.fillRect(-7, -10, 14, 12);
    for (let k = 0; k < 4; k++) for (const s of [-1, 1]) { const y = -8.4 + k * 2.3; slab([[s * 0.6, y], [s * 5.6, y - 0.5 + k * 0.1], [s * 5.8, y + 0.5], [s * 0.6, y + 0.7]], 1, 0.04); }
    for (let k = 0; k < 6; k++) disc(0, -8.6 + k * 1.9, 0.62);
    q.restore();
    q.strokeStyle = DK; q.lineWidth = 0.9; q.beginPath(); q.arc(0, -3.6, 2.1, 0, TAU); q.stroke(); q.strokeStyle = MD; q.lineWidth = 0.5; q.beginPath(); q.arc(0, -3.6, 2.1, 0, TAU); q.stroke(); q.strokeStyle = HL; q.lineWidth = 0.14; q.beginPath(); q.arc(0, -3.6, 2.3, Math.PI * 1.05, Math.PI * 1.7); q.stroke();
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; rivets(Math.cos(a) * 2.1, -3.6 + Math.sin(a) * 2.1, Math.cos(a) * 2.1, -3.6 + Math.sin(a) * 2.1, 1, 0.12); }
    q.fillStyle = '#000'; q.beginPath(); q.arc(0, -3.6, 1.3, 0, TAU); q.fill(); groove(-0.6, -4.4, 0.5, -3.2, 0.06); groove(0.5, -3.2, 0.2, -2.6, 0.05);
    // (the chest plates: the right one hinged open, whole; the left one broken off ragged)
    slab([[2.4, -10.4], [7.1, -10], [7.5, -3.6], [5.9, -0.4], [3.2, -1.6]], 1, 0.08); groove(3, -8.6, 6.9, -8.4, 0.07); groove(3.1, -5.8, 7.2, -5.4, 0.07); rivets(3.4, -9.6, 6.6, -9.4, 5, 0.1);
    slab([[-6.7, -10], [-2.6, -10.4], [-2.2, -6.2], [-3.3, -4.6], [-4.0, -5.8], [-4.9, -3.4], [-5.6, -4.6], [-6.9, -3.8]], 0, 0.08); groove(-6.3, -8.6, -2.6, -8.8, 0.07); rivets(-6, -9.6, -3, -9.8, 4, 0.1);
    // (the yoke over the chest)
    slab([[-7.2, -11.8], [7.2, -11.8], [6.4, -9.6], [-6.4, -9.6]], 0, 0.08); rivets(-6.2, -10.6, 6.2, -10.6, 11, 0.1);
    // ── the left arm, torn off at the elbow: the stump, its cables hanging, a snapped strut ──
    tube(-8.3, -7.4, -9.7, -0.8, 1.5, 1.3, 0.07); slab([[-10.2, -6.8], [-7.6, -7.2], [-8.0, -2.6], [-10.6, -2.2]], 0, 0.06); groove(-10.3, -4.4, -7.8, -4.8, 0.06);
    q.fillStyle = 'rgba(0,0,0,.85)'; pth([[-11.1, -1.6], [-8.3, -0.2], [-8.7, 0.6], [-9.3, 0.0], [-9.8, 0.9], [-10.5, 0.1], [-11.2, 0.5]]); q.fill();
    for (let k = 0; k < 6; k++) { const x0 = -10.8 + k * 0.45, L = 6 + R() * 7; cable([[x0, 0], [x0 - 0.8 - R(), L * 0.35], [x0 + 0.6 * (R() - 0.5), L * 0.7], [x0 - 0.6 + R() * 0.8, L]], 0.22 + R() * 0.12); }
    tube(-9.2, 0, -8.0, 4.8, 0.26, 0.2, 0.04);
    // ── the right arm: upper arm, its elbow and rams, the forearm laid along the thigh, the hand hanging over the knee ──
    tube(8.3, -7.4, 9.5, 1.4, 1.5, 1.3, 0.07); slab([[7.4, -7.0], [10.2, -6.6], [10.6, -2.2], [7.8, -2.6]], 1, 0.06); groove(7.6, -4.8, 10.4, -4.4, 0.06); rivets(7.8, -3.2, 10.2, -2.9, 4, 0.1);
    ram(10.9, -3.6, 10.6, 5.6, 0.32);
    disc(9.5, 1.9, 1.5);
    tube(9.5, 2.0, 7.4, 10.2, 1.4, 1.1, 0.07); slab([[8.5, 3.0], [10.6, 3.6], [9.0, 9.6], [7.2, 9.0]], 1, 0.06); vent(8.0, 5.0, 1.4, 2.6, 5);
    disc(7.4, 10.4, 0.9);
    slab([[5.5, 9.9], [8.9, 10.2], [8.5, 12.7], [5.6, 12.5]], 1, 0.07); groove(5.8, 11.3, 8.5, 11.5, 0.06);
    for (let k = 0; k < 4; k++) { const x = 5.9 + k * 0.78, d = (k - 1.5) * 0.1; tube(x, 12.4, x - 0.15 + d, 13.9, 0.32, 0.3, 0.04); tube(x - 0.15 + d, 13.9, x - 0.45 + d * 2, 15.3, 0.3, 0.25, 0.04); disc(x - 0.15 + d, 13.9, 0.28); }
    tube(8.6, 11.0, 9.5, 13.2, 0.34, 0.28, 0.04);
    // ── the shoulders: pauldrons of stacked plates, riveted; the left cracked across ──
    for (const s of [-1, 1]) for (let k = 2; k >= 0; k--) { const P = [[s * (4.4 + k * 0.5), -13.2 + k * 1.3], [s * (9.6 + k * 0.4), -12.4 + k * 1.4], [s * (10.7 + k * 0.3), -8.2 + k * 1.2], [s * (8.9 + k * 0.2), -6.6 + k * 1.1], [s * (5.6 + k * 0.3), -8 + k * 1.1]];
      slab(P, s > 0 ? 1 : 0, 0.07); rivets(s * (5.0 + k * 0.5), -12.6 + k * 1.3, s * (9.2 + k * 0.4), -11.9 + k * 1.4, 5, 0.1); }
    groove(-6.2, -13.1, -8.6, -9.0, 0.09); groove(-8.6, -9.0, -9.8, -8.0, 0.07);
    // ── the head, bowed: a ridged helm, a dead cluster of eyes, jaw plates; vanes swept back off its crown; cables into its neck ──
    for (const s of [-1, 1]) cable([[s * 3.0, -11.2], [s * 3.8, -12.8], [s * 3.4, -14.2], [s * 2.4, -14.6]], 0.34);
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const bx2 = s * (1.3 + k * 0.7), by2 = -14.8 + k * 0.6, tx = s * (3.4 + k * 1.9), ty = -20.2 + k * 1.6; slab([[bx2 - s * 0.3, by2], [tx, ty], [tx + s * 0.4, ty + 0.4], [bx2 + s * 0.35, by2 + 0.3]], s > 0 ? 1 : 0, 0.05); }
    const HD = [[-3.0, -13.4], [-2.3, -15.6], [0, -16.4], [2.3, -15.6], [3.0, -13.4], [2.8, -10.1], [1.8, -7.4], [0, -6.6], [-1.8, -7.4], [-2.8, -10.1]];
    cyl(HD, 0.08); groove(0, -16.1, 0, -11.8, 0.08); groove(-1.2, -15.8, -1.5, -12, 0.06); groove(1.2, -15.8, 1.5, -12, 0.06);
    slab([[-2.95, -11.8], [2.95, -11.8], [2.6, -10.6], [-2.6, -10.6]], 0, 0.06);
    for (const [ex, ey] of [[-1.2, -9.8], [0, -9.5], [1.2, -9.8]]) { q.fillStyle = '#000'; q.beginPath(); q.ellipse(ex, ey, 0.44, 0.26, 0, 0, TAU); q.fill(); q.strokeStyle = RIM; q.lineWidth = 0.06; q.beginPath(); q.ellipse(ex, ey + 0.04, 0.46, 0.28, 0, 0.3, Math.PI - 0.3); q.stroke(); }
    for (const s of [-1, 1]) { slab([[s * 2.2, -8.8], [s * 0.2, -8.4], [s * 0.35, -6.9], [s * 1.6, -7.3]], s > 0 ? 1 : 0, 0.05); vent(s > 0 ? 1.7 : -2.5, -9.4, 0.8, 0.9, 3); disc(s * 3.05, -12, 0.75); }
    // ── weathering: grime run down from every edge, speckle, scratches, dents ──
    q.save(); q.globalCompositeOperation = 'source-atop';
    for (let k = 0; k < 90; k++) { const x = (R() - 0.5) * 32, y = -20 + R() * 44, L = 1.2 + R() * 5.5, w = 0.06 + R() * 0.24, gr = q.createLinearGradient(0, y, 0, y + L); gr.addColorStop(0, 'rgba(0,0,0,0.38)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = gr; q.fillRect(x, y, w, L); }
    for (let k = 0; k < 700; k++) { const x = (R() - 0.5) * 34, y = -22 + R() * 49, s2 = 0.05 + R() * 0.14; q.fillStyle = R() < 0.6 ? 'rgba(0,0,0,.3)' : HL; q.fillRect(x, y, s2, s2); }
    q.lineWidth = 0.05; for (let k = 0; k < 26; k++) { const x = (R() - 0.5) * 28, y = -16 + R() * 40, a = R() * TAU, L = 0.6 + R() * 1.6; q.strokeStyle = HL; q.beginPath(); q.moveTo(x, y); q.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); q.stroke(); }
    for (let k = 0; k < 14; k++) { const x = (R() - 0.5) * 26, y = -14 + R() * 38, r = 0.25 + R() * 0.45; q.fillStyle = 'rgba(0,0,0,.4)'; q.beginPath(); q.ellipse(x, y, r, r * 0.7, 0, 0, TAU); q.fill(); q.strokeStyle = HL; q.lineWidth = 0.05; q.beginPath(); q.ellipse(x, y + 0.04, r, r * 0.7, 0, 0.2, Math.PI - 0.2); q.stroke(); }
    q.restore(); q.restore(); }
  return { paint };
})();
