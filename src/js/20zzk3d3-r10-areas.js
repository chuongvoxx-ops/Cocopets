/* ---------- v620 SC: RIFT 10 IN BIG, SPECIALLY DESIGNED AREAS (the user, 2026-12-21, after Rift 8 and 9: "After you finish and check
   that rift 8 and 9 are up to high standard, move onto rift 10 and do the same redesign").
   The Sea of Fallen Colours' three fight lands (the Grey Shore, the Prism Reefs, the Deep of the Fallen Colour) get what Rift 8 and 9 got
   in 20zzk3d2 (R89_AREAS, whose kit, layout over the abyss, rooms, banner and tests these use as they are): a start landing and three
   of four hand-drawn set pieces a stage, each one island joined to the next by the land's rides. Each set piece tells the rift's story,
   a world whose colours are running down into the sea:
     the Grey Shore     Lighthouse Point (a headland curling round a cove to the grey lighthouse), the Shipwreck Strand (a beach round the
                        hull-shaped hole a ship left, its driftwood ribs standing, a plank across its broken deck, its cargo of colour
                        spilled at the stern), the Grey Pier (four jetties off a promenade, crossed by glass boardwalks), the Salt Flats
                        (wide lobed flats pocked with tide pools, the last shards of colour lying in them)
     the Prism Reefs    the Prism Garden (six spokes of glass reef round the great prism, a bed of glass coral at each spoke's end, the
                        six colours at its foot), the Refraction Steps (four terraces fanning out from a prism, as light split by it,
                        glass stairs between them), the Coral Arches (a winding reef path under crystal arches, coral pockets at its
                        bends), the Lens Lagoon (a ring of reef round a round lagoon of light, glass causeways out to the lens)
     the Deep           the Whale Fall (the long curved skeleton of a star whale on the sea floor: its skull, spine, ribs and flukes are
                        the floor, star coral grown on the bones, a pearl in the skull), the Sunken Observatory (a domed ring round a
                        moat, bridges in to the plinth of the great lens, its telescope gallery pointing out at the stars), the Trench
                        Stair (switchbacks slanting down into the dark, pillars at the turns, the colour at the bottom), the Starfall
                        Scar (the crater where the colour fell, cracks running out of it, meteor glass flung out in rays, blooms in the
                        cracks); for the Blooming Dark the Abyssal Garden (a dense wood of glowing flora round four glades, a pearl in
                        each) and the Bloom Well (a flower of six petals round the well the fallen colour wells up out of)
   window.__R89_AREAS = 0 still turns all of them off (the old grown islands). ---------- */
(() => {
  const A = typeof R89_AREAS !== 'undefined' ? R89_AREAS : null; if (!A || !A.kit) return;
  const { TAU, clamp, area, put, at, rect, disc, cap, ellipse, lobed, prop, pick, count, hole, edgeDist, scatter, rimLine } = A.kit;
  const D = A.D;
  /* a rotated ellipse (the Bloom Well's petals) */
  const rell = (a, cx, cy, rx, ry, ang, v) => { const c = Math.cos(ang), s = Math.sin(ang), R0 = Math.max(rx, ry) + 1;
    for (let y = Math.floor(cy - R0); y <= Math.ceil(cy + R0); y++) for (let x = Math.floor(cx - R0); x <= Math.ceil(cx + R0); x++) { const dx = x + 0.5 - cx, dy = y + 0.5 - cy, u = (dx * c + dy * s) / rx, w = (-dx * s + dy * c) / ry; if (u * u + w * w <= 1) put(a, x, y, v); } };
  /* a curve drawn as a chain of discs (w: its width at u), from u 0 to 1 */
  const path = (a, P, w, v, n) => { n = n || 120; for (let i = 0; i <= n; i++) { const u = i / n, p = P(u); disc(a, p.x, p.y, w(u) / 2, v); } };
  const bez = (p0, p1, p2) => u => ({ x: (1 - u) * (1 - u) * p0[0] + 2 * u * (1 - u) * p1[0] + u * u * p2[0], y: (1 - u) * (1 - u) * p0[1] + 2 * u * (1 - u) * p1[1] + u * u * p2[1] });
  const tang = (P, u) => { const e = 0.002, p = P(Math.max(0, u - e)), q = P(Math.min(1, u + e)), L = Math.hypot(q.x - p.x, q.y - p.y) || 1; return { x: (q.x - p.x) / L, y: (q.y - p.y) / L }; };

  /* ================= the Grey Shore ================= */
  /* Lighthouse Point: a beach, and from it a headland walkway curling inward round a crescent cove to the round plaza of the grey lighthouse */
  D.lighthouse = R => { const a = area(48, 48, 'Lighthouse Point'), cx = 24, cy = 24, t0 = R() * TAU, dir = R() < 0.5 ? 1 : -1, span = 1.5 * Math.PI + R() * 0.25, rA = 16.6, rB = 7.2;
    const P = u => { const t = t0 + dir * span * u, r = rA - (rA - rB) * Math.pow(u, 0.85); return { x: cx + Math.cos(t) * r, y: cy + Math.sin(t) * r }; };
    path(a, P, u => 5.4 - 1.0 * u + 0.5 * Math.sin(u * 9 + t0), 1, 180);
    disc(a, cx, cy, 6.1, 1);   // (the lighthouse's plaza at the curl's heart)
    { const p = P(0), ux = Math.cos(t0), uy = Math.sin(t0); lobed(a, p.x + ux * 1.5, p.y + uy * 1.5, 7.6, R, 0.18, 1); lobed(a, p.x + ux * 3 - uy * dir * 5, p.y + uy * 3 + ux * dir * 5, 5.0, R, 0.2, 1); }   // (the beach the headland sets out from)
    prop(a, cx, cy, 'greylighthouse', true);
    for (let i = 0; i < 3; i++) { const t = t0 + dir * span + i * TAU / 3 + 0.6; prop(a, cx + Math.cos(t) * 2.6, cy + Math.sin(t) * 2.6, 'prismshard'); }   // (the last shards of colour, gathered at the lamp's foot)
    rimLine(a, R, ['greyrock'], 3.6, { cx, cy, only: (x, y) => Math.hypot(x + 0.5 - cx, y + 0.5 - cy) < 6.4 });
    for (let u = 0.12, s = 1; u < 0.86; u += 0.085, s = -s) { const p = P(u), tg = tang(P, u), o = 1.5 * s; prop(a, p.x - tg.y * o, p.y + tg.x * o, s > 0 ? 'greyrock' : 'bleachcoral'); }   // (rocks and bleached coral lining the headland, side to side)
    { const p = P(0); for (let i = 0; i < 4; i++) { const t = R() * TAU, d = 2.5 + R() * 3.5; prop(a, p.x + Math.cos(t0) * 2.5 + Math.cos(t) * d, p.y + Math.sin(t0) * 2 + Math.sin(t) * d, i ? 'bleachcoral' : 'driftwood'); } }
    a.wild = 0.3; { const t = t0 + dir * span + Math.PI; a.exit = { x: cx + Math.cos(t) * 3, y: cy + Math.sin(t) * 3 }; } return a; };
  /* the Shipwreck Strand: a broad beach round the hull-shaped hole a stranded ship left in it: its driftwood ribs stand along both
     sides, a glass plank crosses its broken deck, its cargo of colour is spilled at the stern, a rock at the bow */
  D.wreck = R => { const a = area(48, 32, 'The Shipwreck Strand'), cy = 16, x0 = 10, x1 = 38, hw = 3.7 + R() * 0.5;
    ellipse(a, 24, cy, 21.5, 11.5, 1); for (let i = 0; i < 4; i++) { const t = (i + R() * 0.6) / 4 * TAU; lobed(a, 24 + Math.cos(t) * 16, cy + Math.sin(t) * 8.5, 5 + R() * 2, R, 0.25, 1); }   // (the beach, swelling into dunes)
    const half = x => { const u = (x - x0) / (x1 - x0) * 2 - 1; return u < 0 ? hw * Math.sqrt(Math.max(0, 1 - Math.pow(-u, 3))) : hw * (1 - u * u); };   // (blunt at the stern, pointed at the bow)
    hole(a, () => { for (let y = 0; y < a.H; y++) for (let x = x0; x <= x1; x++) if (Math.abs(y + 0.5 - cy) < half(x + 0.5)) put(a, x, y, 0); });
    const dk = Math.round(x0 + (x1 - x0) * (0.42 + R() * 0.12)); for (let y = cy - 5; y <= cy + 5; y++) for (let x = dk; x <= dk + 2; x++) if (!at(a, x, y)) put(a, x, y, 2);   // (a plank across the broken deck)
    for (let x = x0 + 2.5; x < x1 - 2; x += 3) { if (x >= dk - 1.5 && x <= dk + 3.5) continue; const h = half(x); if (h < 1.2) continue; prop(a, x, cy - h - 1.0, 'driftwood'); prop(a, x, cy + h + 0.6, 'driftwood'); }   // (the ribs)
    prop(a, x1 + 1.5, cy, 'greyrock', true);   // (the rock it struck)
    for (let i = 0; i < 4; i++) prop(a, x0 - 2.5 - R() * 2.5, cy + (R() - 0.5) * 9, i ? 'prismshard' : 'greyrock');   // (its cargo of colour, spilled on the sand at the stern)
    scatter(a, R, 5, ['bleachcoral'], { minE: 2, sep: 5, not: (x, y) => Math.abs(y + 0.5 - cy) < half(x + 0.5) + 2.5 && x > x0 - 3 && x < x1 + 3 });
    scatter(a, R, 3, ['greyrock', 'driftwood'], { minE: 1, sep: 5 });
    a.wild = 0.55; a.exit = { x: x0 - 1, y: cy + 0.5 }; return a; };
  /* the Grey Pier: a promenade along the shore, four long jetties out from it, crossed by glass boardwalks, a square pierhead at each end */
  D.pier = R => { const n = 4, sp = 11, jw = 3, L = 15 + Math.floor(R() * 3), o = 4, W = n * sp + 2 + o * 2, a = area(W, L + 19, 'The Grey Pier'), y0 = 1, ph = 6;
    rect(a, o, y0, W - 1 - o, y0 + 6, 1);   // (the promenade, seven deep)
    const bs = R() < 0.5 ? 0 : 1; disc(a, bs ? W - o - 1 : o, y0 + 3.5, 4.6, 1);   // (a round bastion at one end of it)
    const xs = [], Ls = [], tee = Math.floor(R() * n), brk = (tee + 1 + Math.floor(R() * (n - 1))) % n;
    for (let i = 0; i < n; i++) { const x = o + 4 + i * sp, Li = L + Math.floor(R() * 5) - 1; xs.push(x); Ls.push(Li); rect(a, x, y0 + 7, x + jw - 1, y0 + 7 + Li, 1);
      if (i === tee) rect(a, x - 3, y0 + 7 + Li, x + jw + 2, y0 + 7 + Li + 3, 1); else rect(a, x - 1, y0 + 7 + Li, x + jw, y0 + 7 + Li + ph - 1, 1); }   // (the jetties, a T-head on one, a square pierhead on the rest)
    { const x = xs[brk], yb = y0 + 7 + Math.floor(Ls[brk] * 0.68); for (let y = yb; y < yb + 3; y++) for (let xx = x; xx < x + jw; xx++) put(a, xx, y, 2); }   // (where one jetty fell in, glass laid over the gap)
    const b1 = y0 + 7 + Math.floor(L * 0.4); for (let i = 0; i < n - 1; i++) { for (let x = xs[i] + jw; x < xs[i + 1]; x++) for (const y of [b1, b1 + 1, b1 + 2]) if (!at(a, x, y)) put(a, x, y, 2); }   // (a boardwalk across them all)
    { const k = Math.floor(R() * (n - 1)), b2 = y0 + 7 + Math.min(Ls[k], Ls[k + 1]) - 3; for (let x = xs[k] + jw; x < xs[k + 1]; x++) for (const y of [b2, b2 + 1]) if (!at(a, x, y)) put(a, x, y, 2); }   // (and one more out near the end)
    for (let x = o + 2; x < W - o - 2; x += 5) { if (xs.some(j => x >= j - 1 && x <= j + jw)) continue; prop(a, x, y0, x % 2 ? 'driftwood' : 'greyrock'); }
    xs.forEach((x, i) => { const yh = y0 + 7 + Ls[i], tH = i === tee; prop(a, x - (tH ? 3 : 1), yh + (tH ? 3 : ph - 1), 'greyrock'); prop(a, x + jw + (tH ? 2 : 0), yh + (tH ? 3 : ph - 1), 'greyrock'); prop(a, x + 1, yh + (tH ? 1 : 2), i === tee ? 'prismshard' : i === brk ? 'driftwood' : 'bleachcoral'); prop(a, x - 1, y0 + 6, 'bleachcoral'); });   // (mooring stones on each pierhead, a shard, a coral or a log on it)
    prop(a, bs ? W - o - 1 : o, y0 + 3.5, 'greyrock', true); prop(a, bs ? o + 1 : W - o - 2, y0 + 3, 'bleachcoral');
    a.wild = 0.05; a.exit = { x: xs[tee] + 1.5, y: y0 + 7 + Ls[tee] + 2.5 }; return a; };
  /* the Salt Flats: wide lobed flats pocked with tide pools in clusters, the last shards of colour lying glinting among them */
  D.flats = R => { let a; for (let tr = 0; tr < 8; tr++) { a = area(48, 38, 'The Salt Flats'); lobed(a, 24, 19, 12, R, 0.16, 1);
      for (let i = 0; i < 5; i++) { const t = (i + R() * 0.5) / 5 * TAU; lobed(a, 24 + Math.cos(t) * 12, 19 + Math.sin(t) * 9, 5.5 + R() * 2.5, R, 0.22, 1); }
      const n = count(a); if (n >= 600 && n <= 760) break; }
    const ed = edgeDist(a), pools = [];
    for (let j = 0; j < 200 && pools.length < 9; j++) { const near = pools.length && R() < 0.55 ? pools[Math.floor(R() * pools.length)] : null, t = R() * TAU;
      const hx = near ? near.x + Math.cos(t) * (near.r + 3.4) : 4 + R() * (a.W - 8), hy = near ? near.y + Math.sin(t) * (near.r + 3.4) : 4 + R() * (a.H - 8), hr = 1.4 + R() * 0.9, k = Math.floor(hy) * a.W + Math.floor(hx);
      if (k < 0 || k >= a.g.length || a.g[k] !== 1 || ed[k] < hr + 2.5 || pools.some(q => Math.hypot(q.x - hx, q.y - hy) < q.r + hr + 2.2)) continue; if (hole(a, () => disc(a, hx, hy, hr, 0))) pools.push({ x: hx, y: hy, r: hr }); }   // (tide pools, most in clusters)
    for (const q of pools) if (R() < 0.7) { const t = R() * TAU; prop(a, q.x + Math.cos(t) * (q.r + 1.2), q.y + Math.sin(t) * (q.r + 1.2), R() < 0.5 ? 'greyrock' : 'bleachcoral'); }
    scatter(a, R, 5, ['prismshard'], { minE: 3, sep: 7 }); scatter(a, R, 4, ['driftwood'], { minE: 1, maxE: 2, sep: 6 }); scatter(a, R, 6, ['bleachcoral', 'greyrock', 'bleachcoral'], { minE: 2, sep: 4 });
    a.wild = 0.5; return a; };

  /* ================= the Prism Reefs ================= */
  /* the Prism Garden: six spokes of glass reef out from the great prism, a bed of glass coral at the end of each, a broken ring between them */
  D.prismgarden = R => { const S = 42, a = area(S, S, 'The Prism Garden'), c = S / 2, t0 = R() * TAU / 6, n = 6, rb = 15.4;
    disc(a, c, c, 5.4, 1);
    for (let i = 0; i < n; i++) { const t = t0 + i / n * TAU; cap(a, c + Math.cos(t) * 4, c + Math.sin(t) * 4, c + Math.cos(t) * (rb - 2), c + Math.sin(t) * (rb - 2), 3.9, 1); disc(a, c + Math.cos(t) * rb, c + Math.sin(t) * rb, 3.5, 1); }
    const gaps = new Set([Math.floor(R() * n)]); if (R() < 0.5) gaps.add((Math.floor(R() * n) + 3) % n);
    for (let i = 0; i < n; i++) { if (gaps.has(i)) continue; const ta = t0 + i / n * TAU; for (let t = ta; t <= ta + TAU / n; t += 0.03) disc(a, c + Math.cos(t) * 10.2, c + Math.sin(t) * 10.2, 1.5, 1); }   // (the ring path between the spokes, broken once or twice)
    prop(a, c, c, 'prismspire', true);
    for (let i = 0; i < n; i++) { const t = t0 + (i + 0.5) / n * TAU; prop(a, c + Math.cos(t) * 3.4, c + Math.sin(t) * 3.4, 'prismshard'); }   // (the six colours at its foot)
    for (let i = 0; i < n; i++) { const t = t0 + i / n * TAU, bx = c + Math.cos(t) * rb, by = c + Math.sin(t) * rb; prop(a, bx, by, 'glasscoral', true);
      for (const o of [-1, 1]) prop(a, bx + Math.cos(t + o * 1.6) * 2.4, by + Math.sin(t + o * 1.6) * 2.4, i % 2 ? 'glassurchin' : 'lightkelp');
      prop(a, c + Math.cos(t) * 7.2 - Math.sin(t) * (i % 2 ? 1 : -1), c + Math.sin(t) * 7.2 + Math.cos(t) * (i % 2 ? 1 : -1), 'lightkelp'); }
    a.wild = 0.12; a.exit = { x: c + Math.cos(t0) * 4.2 + 0.5, y: c + Math.sin(t0) * 4.2 + 0.5 }; return a; };
  /* the Refraction Steps: four terraces fanning out from a prism as the light it splits, glass stairs between them that never line up */
  D.refraction = R => { const a = area(46, 38, 'The Refraction Steps'), cx = 23, cy = 35.5, h = 0.66 + R() * 0.06, mid = -Math.PI / 2;
    const B = [[6.5, 11], [13.2, 17.7], [19.9, 24.6], [26.8, 31.6]];
    const band = (r0, r1) => { for (let y = 0; y < a.H; y++) for (let x = 0; x < a.W; x++) { const dx = x + 0.5 - cx, dy = y + 0.5 - cy, d = Math.hypot(dx, dy), t = Math.atan2(dy, dx); if (d >= r0 && d <= r1 && Math.abs(Math.atan2(Math.sin(t - mid), Math.cos(t - mid))) <= h) put(a, x, y, 1); } };
    for (const [r0, r1] of B) band(r0, r1); disc(a, cx, cy - 1.5, 4.4, 1);   // (the bands and the prism's own landing at the apex)
    const stair = (r0, r1, t) => { for (let d = r0 - 0.6; d <= r1 + 0.6; d += 0.25) for (let o = -1.5; o <= 1.5; o += 0.5) { const x = cx + Math.cos(t) * d - Math.sin(t) * o, y = cy + Math.sin(t) * d + Math.cos(t) * o; if (!at(a, x, y)) put(a, x, y, 2); } };
    const side = R() < 0.5 ? 1 : -1; stair(4.6, 6.5, mid); stair(B[0][1], B[1][0], mid + side * h * 0.62); stair(B[1][1], B[2][0], mid - side * h * 0.62); stair(B[2][1], B[3][0], mid + side * h * 0.1);   // (the stairs zigzag up the fan)
    prop(a, cx, cy - 1.5, 'prismspire', true);
    for (const s of [-1, 1]) { const t = mid + s * h * 0.78; prop(a, cx + Math.cos(t) * 8.8, cy + Math.sin(t) * 8.8, 'glassurchin'); }
    for (const s of [-1, 1]) { const t = mid + s * h * 0.8; prop(a, cx + Math.cos(t) * 15.4, cy + Math.sin(t) * 15.4, 'crystalarch', true); }
    for (let i = 0; i < 7; i++) { const t = mid - h * 0.85 + i / 6 * h * 1.7; prop(a, cx + Math.cos(t) * 24, cy + Math.sin(t) * 24, 'lightkelp'); }   // (a row of light kelp along the third's far edge)
    for (const s of [-1, 0, 1]) { const t = mid + s * h * 0.55; prop(a, cx + Math.cos(t) * 30.6, cy + Math.sin(t) * 30.6, 'crystalarch', true); }
    for (const s of [-1, 1]) { const t = mid + s * h * 0.93; prop(a, cx + Math.cos(t) * 29.2, cy + Math.sin(t) * 29.2, 'glasscoral', true); }
    for (let i = 0; i < 2; i++) { const t = mid + (R() - 0.5) * h * 1.2, d = 21.5 + R() * 1.5; prop(a, cx + Math.cos(t) * d, cy + Math.sin(t) * d, 'prismshard'); }
    a.wild = 0; a.exit = { x: cx + 0.5, y: cy - 4.2 }; return a; };
  /* the Coral Arches: a winding reef path under crystal arches, pockets of glass coral at its bends, a cove at each end */
  D.arches = R => { const a = area(52, 32, 'The Coral Arches'), p = R() * TAU, amp = 5.6 + R(), cyf = x => 16 + amp * Math.sin(x * 0.19 + p), hwf = x => 3.1 + 0.6 * Math.sin(x * 0.37 + p * 2);
    for (let x = 5; x <= 47; x += 0.4) disc(a, x, cyf(x), hwf(x), 1);
    disc(a, 5, cyf(5), 4.6, 1); disc(a, 47, cyf(47), 4.8, 1);
    const pk = []; for (let x = 10; x < 44; x += 0.5) { const d1 = cyf(x + 0.5) - cyf(x), d0 = cyf(x) - cyf(x - 0.5); if (d1 * d0 < 0 && (!pk.length || x - pk[pk.length - 1].x > 6)) { const s = d0 > 0 ? 1 : -1; pk.push({ x, y: cyf(x) + s * (hwf(x) + 1.6) }); } }   // (pockets at the outside of each bend)
    for (const q of pk) disc(a, q.x, q.y, 3.4, 1);
    for (let x = 8.5, s = 1; x < 44; x += 5.2, s = -s) { const y = cyf(x), hw = hwf(x); prop(a, x, y + s * (hw - 1.0), 'crystalarch', true); }   // (the arches, side to side over the path)
    for (const q of pk) prop(a, q.x, q.y, 'glasscoral', true);
    rimLine(a, R, ['lightkelp', 'lightkelp', 'glassurchin'], 5.6, { cx: a.W / 2, cy: 16 });
    prop(a, 47.5, cyf(47), 'prismspire', true); prop(a, 4.5, cyf(5), 'glasscoral', true); prop(a, 46, cyf(47) - 2.5, 'prismshard'); prop(a, 46, cyf(47) + 2.5, 'prismshard');
    a.wild = 0.3; a.exit = { x: 44.8, y: cyf(46) + 0.5 }; return a; };
  /* the Lens Lagoon: a ring of reef round a round lagoon of light, glass causeways out over it to the lens at its heart */
  D.lagoon = R => { const S = 40, a = area(S, S, 'The Lens Lagoon'), c = S / 2, r = 15.2, r0 = 8.8, t0 = R() * TAU, nc = R() < 0.55 ? 2 : 3;
    for (let i = 0; i < nc; i++) { const t = t0 + i / nc * TAU; cap(a, c + Math.cos(t) * 4, c + Math.sin(t) * 4, c + Math.cos(t) * (r0 + 0.8), c + Math.sin(t) * (r0 + 0.8), 3, 2); }   // (the glass causeways)
    disc(a, c, c, r, 1, r0); disc(a, c, c, 4.7, 1);
    for (let i = 0; i < 3; i++) { const t = t0 + (i + 0.5) / 3 * TAU + (R() - 0.5) * 0.6; lobed(a, c + Math.cos(t) * (r + 0.6), c + Math.sin(t) * (r + 0.6), 3.6 + R(), R, 0.2, 1); }   // (bays bulging out of the reef)
    { const t = t0 + 0.5 / nc * TAU; prop(a, c - Math.cos(t) * 2.2, c - Math.sin(t) * 2.2, 'prismspire', true); }
    for (let i = 0; i < nc; i++) { const t = t0 + i / nc * TAU; for (const o of [-1, 1]) { const u = t + o * 0.34; prop(a, c + Math.cos(u) * (r0 + 1.4), c + Math.sin(u) * (r0 + 1.4), 'crystalarch', true); } }   // (an arch either side of each causeway's foot)
    rimLine(a, R, ['lightkelp', 'lightkelp', 'glassurchin'], 3.4, { cx: c, cy: c, only: (x, y) => Math.hypot(x + 0.5 - c, y + 0.5 - c) < r0 + 1.3 });
    rimLine(a, R, ['glasscoral', 'glassurchin', 'glasscoral', 'prismshard'], 5.2, { cx: c, cy: c, only: (x, y) => Math.hypot(x + 0.5 - c, y + 0.5 - c) > r - 1.5 });
    a.wild = 0.15; { const t = t0 + 0.5 / nc * TAU; a.exit = { x: c + Math.cos(t) * 2.6 + 0.5, y: c + Math.sin(t) * 2.6 + 0.5 }; } return a; };

  /* ================= the Deep of the Fallen Colour ================= */
  /* the Whale Fall: the skeleton of a star whale lying on the sea floor, and the floor is its bones: the skull, a long curved spine,
     ribs curving back from it on both sides, the flukes at the tail; star coral grown on the bones, a pearl in the skull */
  D.whalefall = R => { const a = area(62, 46, 'The Whale Fall'), bend = 4 + R() * 4, P = bez([10, 24], [30, 24 - bend * 2], [52, 24 + (R() - 0.5) * 4]);
    path(a, P, u => u < 0.2 ? 4.6 : u < 0.68 ? 4.4 - (u - 0.2) * 1.4 : 3.7 - (u - 0.68) * 3.2, 1, 150);   // (the spine)
    const skullT = tang(P, 0); { const p = P(0); rell(a, p.x - skullT.x * 3.8, p.y - skullT.y * 3.8, 7.2, 5.6, Math.atan2(skullT.y, skullT.x), 1); }   // (the skull)
    const ribs = [];
    for (let u = 0.16, i = 0; u < 0.67; u += 0.15, i++) { const p = P(u), tg = tang(P, u), L = 11.5 - (u - 0.16) * 9;
      for (const s of [-1, 1]) { const nx = -tg.y * s, ny = tg.x * s, m = { x: p.x + nx * L * 0.6 - tg.x * L * 0.14, y: p.y + ny * L * 0.6 - tg.y * L * 0.14 }, e = { x: p.x + nx * L - tg.x * L * 0.55, y: p.y + ny * L - tg.y * L * 0.55 };
        cap(a, p.x, p.y, m.x, m.y, 3.1, 1); cap(a, m.x, m.y, e.x, e.y, 2.7, 1); ribs.push({ e, m, s, i }); } }   // (the ribs, curving back)
    { const p = P(1), tg = tang(P, 1); for (const s of [-1, 1]) { const nx = -tg.y * s, ny = tg.x * s; rell(a, p.x + tg.x * 1.8 + nx * 3.4, p.y + tg.y * 1.8 + ny * 3.4, 5, 2.4, Math.atan2(ny + tg.y * 0.7, nx + tg.x * 0.7), 1); } }   // (the flukes)
    { const p = P(0); prop(a, p.x - skullT.x * 4, p.y - skullT.y * 4, 'voidpearl', true); for (const s of [-1, 1]) prop(a, p.x - skullT.x * 7.5 - skullT.y * s * 2.4, p.y - skullT.y * 7.5 + skullT.x * s * 2.4, 'meteorshard'); for (const s of [-1, 1]) prop(a, p.x - skullT.x * 2.5 - skullT.y * s * 3.8, p.y - skullT.y * 2.5 + skullT.x * s * 3.8, 'starcoral'); }
    for (const q of ribs) prop(a, q.e.x, q.e.y, q.i % 2 ? 'huebloom' : 'starcoral');   // (star coral and blooms on the rib tips)
    for (const q of ribs) if (q.i % 2 === 0) prop(a, q.m.x, q.m.y, q.s > 0 ? 'huebloom' : 'starcoral');
    { const p = P(1), tg = tang(P, 1); prop(a, p.x + tg.x * 2, p.y + tg.y * 2, 'meteorshard', true); }
    for (let u = 0.74; u < 0.97; u += 0.11) { const p = P(u); prop(a, p.x, p.y, 'huebloom'); }
    a.wild = 0.05; { const p = P(0); a.exit = { x: p.x - skullT.x * 1, y: p.y - skullT.y * 1 }; } return a; };
  /* the Sunken Observatory: a domed ring of pillars round a moat, bridges in to the plinth of the great lens, and its telescope
     gallery running out from the ring to an eyepiece pointed at the stars */
  D.observatory = R => { const a = area(50, 38, 'The Sunken Observatory'), cx = 17.5, cy = 19, r = 14.2, r0 = 9.8, rp = 5.9, t0 = Math.PI / 4 + (R() < 0.5 ? 0 : Math.PI / 4);
    for (let i = 0; i < 4; i++) { const t = t0 + i * TAU / 4; cap(a, cx + Math.cos(t) * (rp - 0.6), cy + Math.sin(t) * (rp - 0.6), cx + Math.cos(t) * (r0 + 0.6), cy + Math.sin(t) * (r0 + 0.6), 3, 2); }   // (four bridges over the moat)
    disc(a, cx, cy, r, 1, r0); disc(a, cx, cy, rp, 1);
    for (let i = 0; i < 8; i++) { const t = (i + 0.5) / 8 * TAU; if (Math.abs(Math.atan2(Math.sin(t), Math.cos(t))) < 0.5) continue; disc(a, cx + Math.cos(t) * (r + 0.4), cy + Math.sin(t) * (r + 0.4), 2.4, 1); }   // (buttresses round the dome's drum)
    rect(a, cx + r - 1.5, cy - 2, cx + r + 10, cy + 1, 1); disc(a, cx + r + 12.5, cy - 0.5, 3.9, 1);   // (the telescope gallery and its eyepiece)
    prop(a, cx, cy, 'voidpearl', true);
    for (let i = 0; i < 4; i++) { const t = t0 + (i + 0.5) * TAU / 4; prop(a, cx + Math.cos(t) * 3.4, cy + Math.sin(t) * 3.4, 'huecolumn', true); }   // (the dome's inner pillars round the lens)
    for (let i = 0; i < 8; i++) { const t = (i + 0.5) / 8 * TAU; if (Math.abs(Math.atan2(Math.sin(t), Math.cos(t))) < 0.5) continue; prop(a, cx + Math.cos(t) * (r + 0.6), cy + Math.sin(t) * (r + 0.6), i % 2 ? 'huecolumn' : 'starcoral', i % 2 === 1); }
    for (let i = 0; i < 4; i++) { const t = t0 + i * TAU / 4; for (const o of [-1, 1]) prop(a, cx + Math.cos(t) * (r0 + 1.2) - Math.sin(t) * o * 2.4, cy + Math.sin(t) * (r0 + 1.2) + Math.cos(t) * o * 2.4, 'meteorshard'); }   // (meteor glass flanking each bridge's foot)
    prop(a, cx + r + 13.5, cy - 0.5, 'prismshard'); prop(a, cx + r + 11.5, cy - 3, 'starcoral'); prop(a, cx + r + 11.5, cy + 2, 'starcoral');
    for (let x = cx + r + 1.5; x < cx + r + 9; x += 3) { prop(a, x, cy - 2, 'huebloom'); }
    a.wild = 0.05; a.exit = { x: cx + Math.cos(t0) * 4 + 0.5, y: cy + Math.sin(t0) * 4 + 0.5 }; return a; };
  /* the Trench Stair: four slanting runs switching back down into the dark, a pillar at every turn, the fallen colour at the bottom */
  D.trench = R => { const a = area(42, 52, 'The Trench Stair'), L0 = 5.5, L1 = 30, sp = 9.6, w = 4.4, sl = 4 + R() * 1.6;
    const ys = [0, 1, 2, 3].map(i => 7 + i * sp);
    ys.forEach((y, i) => { const lft = i % 2 === 0; cap(a, L0, y + (lft ? 0 : sl), L1, y + (lft ? sl : 0), w, 1); });   // (the runs, each slanting down the way it goes)
    const turns = []; for (let i = 0; i < 3; i++) { const x = i % 2 === 0 ? L1 : L0, y0 = ys[i] + (i % 2 === 0 ? sl : 0), y1 = ys[i + 1] + (i % 2 === 0 ? sl : 0); cap(a, x, y0, x, y1, w + 0.6, 1); disc(a, x + (i % 2 === 0 ? 1 : -1), (y0 + y1) / 2, 3.2, 1); turns.push({ x: x + (i % 2 === 0 ? 1.6 : -1.6), y: (y0 + y1) / 2 }); }   // (the landings at the turns)
    lobed(a, L0 - 0.5, ys[0] - 1.5, 4.6, R, 0.15, 1);   // (the trench's lip, at the top)
    { const yb = ys[3] + sl; lobed(a, L1 + 0.5, yb + 3.5, 6.6, R, 0.2, 1); }   // (the floor of the trench)
    for (const q of turns) prop(a, q.x, q.y, 'huecolumn', true);
    ys.forEach((y, i) => { const lft = i % 2 === 0; for (let x = L0 + 6 + (i % 2) * 2.5; x < L1 - 5; x += 6) { const u = (x - L0) / (L1 - L0), yy = y + (lft ? sl * u : sl * (1 - u)); prop(a, x, yy + (i % 2 ? -1.4 : 1.4), i % 2 ? 'meteorshard' : 'starcoral'); } });
    { const yb = ys[3] + sl + 3.5; prop(a, L1 + 1.5, yb + 0.5, 'voidpearl', true); for (let i = 0; i < 4; i++) { const t = (i + 0.3) / 4 * TAU; prop(a, L1 + 1.5 + Math.cos(t) * 3.4, yb + 0.5 + Math.sin(t) * 3.4, i % 2 ? 'huebloom' : 'starcoral'); } }
    prop(a, L0 - 2, ys[0] - 3, 'meteorshard'); prop(a, L0 + 1, ys[0] - 3.5, 'starcoral');
    a.wild = 0.22; a.exit = { x: L1 - 1.5, y: ys[3] + sl + 4.5 }; return a; };
  /* the Starfall Scar: the crater where the colour fell, cracks running out of it to the sea, meteor glass flung out in rays, blooms in the cracks */
  D.starfall = R => { let a; const c = { x: 22, y: 20 }; for (let tr = 0; tr < 8; tr++) { a = area(44, 40, 'The Starfall Scar'); lobed(a, c.x, c.y, 14.2, R, 0.14, 1);
      for (let i = 0; i < 4; i++) { const t = (i + R() * 0.7) / 4 * TAU; lobed(a, c.x + Math.cos(t) * 13, c.y + Math.sin(t) * 12, 4.2 + R() * 1.6, R, 0.3, 1); }   // (the splash of its ejecta)
      const n = count(a); if (n >= 620 && n <= 800) break; }
    hole(a, () => disc(a, c.x, c.y, 4.0 + R() * 0.5, 0));   // (the crater: straight down to the deep)
    const nr = 5, t0 = R() * TAU, cracks = []; for (let i = 0; i < nr; i++) { const t = t0 + i / nr * TAU + (R() - 0.5) * 0.4, l0 = 6.2, l1 = 10.5 + R() * 3; cracks.push(t);
      hole(a, () => { for (let s = l0; s <= l1; s += 0.3) { const wob = Math.sin(s * 1.3 + i) * 0.5; disc(a, c.x + Math.cos(t) * s - Math.sin(t) * wob, c.y + Math.sin(t) * s + Math.cos(t) * wob, 1.15 * (1 - 0.55 * (s - l0) / (l1 - l0)), 0); } });   // (the cracks the impact sent out)
      for (const o of [-1, 1]) prop(a, c.x + Math.cos(t + o * 0.17) * (l1 - 0.5), c.y + Math.sin(t + o * 0.17) * (l1 - 0.5), 'huebloom'); }
    for (let i = 0; i < nr; i++) { const t = t0 + (i + 0.5) / nr * TAU; for (const [d, k, big] of [[6.6, 'meteorshard', false], [9.4, 'meteorshard', true], [12.6, 'starcoral', false]]) prop(a, c.x + Math.cos(t) * d, c.y + Math.sin(t) * d, k, big); }   // (meteor glass flung out in rays between the cracks)
    for (let i = 0; i < 3; i++) { const t = t0 + (i * 2 + 1) / nr * TAU * 0.5 + 0.3; prop(a, c.x + Math.cos(t) * 5.4, c.y + Math.sin(t) * 5.4, 'voidpearl'); }
    scatter(a, R, 5, ['starcoral', 'huebloom', 'starcoral'], { minE: 1, maxE: 3, sep: 4 });
    a.wild = 0.3; { const t = t0 + 0.5 / nr * TAU; a.exit = { x: c.x + Math.cos(t) * 5.5, y: c.y + Math.sin(t) * 5.5 }; } return a; };
  /* the Abyssal Garden: a dense wood of glowing deep-sea flora, winding paths between four glades, a pearl at the heart of each */
  D.abyssgarden = R => { const a = area(42, 42, 'The Abyssal Garden'), c = 21; lobed(a, c, c, 14.8, R, 0.15, 1);
    for (let i = 0; i < 3; i++) { const t = R() * TAU; lobed(a, c + Math.cos(t) * 12, c + Math.sin(t) * 12, 4.2 + R() * 1.4, R, 0.22, 1); }
    const t0 = R() * TAU, gl = [{ x: c, y: c, r: 4.2 }]; for (let i = 0; i < 3; i++) { const t = t0 + i / 3 * TAU + (R() - 0.5) * 0.4; gl.push({ x: c + Math.cos(t) * 9.4, y: c + Math.sin(t) * 9.4, r: 3.2 }); }
    const segs = []; for (let i = 1; i < 4; i++) { const g = gl[i], b = (R() - 0.5) * 3, mx = (g.x + c) / 2 - (g.y - c) / 9.4 * b, my = (g.y + c) / 2 + (g.x - c) / 9.4 * b; segs.push([c, c, mx, my], [mx, my, g.x, g.y]); const h = gl[i % 3 + 1]; segs.push([g.x, g.y, (g.x + h.x) / 2 * 1.08 - c * 0.08, (g.y + h.y) / 2 * 1.08 - c * 0.08]); const t = Math.atan2(g.y - c, g.x - c) + (R() - 0.5) * 0.8; segs.push([g.x, g.y, c + Math.cos(t) * 16, c + Math.sin(t) * 16]); }   // (paths: the heart to each glade, glade to glade, and out to the edge)
    const onPath = (x, y) => segs.some(([x0, y0, x1, y1]) => { const vx = x1 - x0, vy = y1 - y0, u = clamp(((x + 0.5 - x0) * vx + (y + 0.5 - y0) * vy) / (vx * vx + vy * vy || 1), 0, 1); return Math.hypot(x + 0.5 - x0 - vx * u, y + 0.5 - y0 - vy * u) < 1.7; }) || gl.some(g => Math.hypot(x + 0.5 - g.x, y + 0.5 - g.y) < g.r);
    gl.forEach((g, i) => prop(a, g.x, g.y, i ? 'voidpearl' : 'huecolumn', true));
    const ed = edgeDist(a); for (let j = 0; j < 2600; j++) { const x = 1 + Math.floor(R() * (a.W - 2)), y = 1 + Math.floor(R() * (a.H - 2)), k = y * a.W + x; if (a.g[k] !== 1 || ed[k] < 2 || onPath(x, y)) continue;
      if (a.props.some(p => Math.max(Math.abs(p.x - x), Math.abs(p.y - y)) < 3)) continue; prop(a, x, y, pick(R, ['huebloom', 'huebloom', 'huebloom', 'starcoral', 'starcoral', 'huecolumn', 'meteorshard'])); }   // (the flora, dense off the paths)
    a.wild = 0.4; a.exit = { x: c + 0.5, y: c + 2.5 }; return a; };
  /* the Bloom Well: a flower of six petals round the well where the fallen colour wells up out of the dark */
  D.bloomwell = R => { const S = 46, a = area(S, S, 'The Bloom Well'), c = S / 2, t0 = R() * TAU, n = 6;
    disc(a, c, c, 8.2, 1);
    for (let i = 0; i < n; i++) { const t = t0 + i / n * TAU; rell(a, c + Math.cos(t) * 12.2, c + Math.sin(t) * 12.2, 7.2, 3.9, t, 1); }   // (the petals)
    hole(a, () => disc(a, c, c, 3.1, 0));   // (the well)
    for (let i = 0; i < n; i++) { const t = t0 + (i + 0.5) / n * TAU; prop(a, c + Math.cos(t) * 5.6, c + Math.sin(t) * 5.6, i % 2 ? 'huecolumn' : 'huebloom', i % 2 === 1); }   // (pillars and blooms round the well's lip)
    for (let i = 0; i < n; i++) { const t = t0 + i / n * TAU; prop(a, c + Math.cos(t) * 10.6, c + Math.sin(t) * 10.6, 'huebloom'); prop(a, c + Math.cos(t) * 17.4, c + Math.sin(t) * 17.4, i % 2 ? 'voidpearl' : 'starcoral', i % 2 === 1); for (const o of [-1, 1]) prop(a, c + Math.cos(t) * 14 - Math.sin(t) * o * 2.3, c + Math.sin(t) * 14 + Math.cos(t) * o * 2.3, 'starcoral'); }   // (along each petal, a pearl or a coral at its tip)
    a.wild = 0.1; { const t = t0; a.exit = { x: c + Math.cos(t) * 4.2, y: c + Math.sin(t) * 4.2 }; } return a; };

  /* ================= the tables ================= */
  Object.assign(A.LANDS, { greyshore: 'colours', prismreef: 'colours', huedeep: 'colours' });
  Object.assign(A.COL, { greyshore: '#E2E2EA', prismreef: '#BFF0FF', huedeep: '#4CFFD8' });
  Object.assign(A.START_P, { greyshore: 'driftwood', prismreef: 'glassurchin', huedeep: 'starcoral' });
  Object.assign(A.LMK, { greylighthouse: 1, prismspire: 1, crystalarch: 1, huecolumn: 1, voidpearl: 1 });
  Object.assign(A.SETS, { greyshore: [['lighthouse', 'wreck', 'pier', 'flats']], prismreef: [['prismgarden', 'refraction', 'arches', 'lagoon']], huedeep: [['whalefall', 'observatory', 'trench', 'starfall'], ['abyssgarden', 'bloomwell', 'whalefall', 'trench']] });
  Object.assign(A.CLIMAX, { greyshore: 'lighthouse', prismreef: 'lagoon', huedeep: ['observatory', 'bloomwell'] });
  A.SETI.huedeep = /Blooming/i;
  A.hook('colours');
})();
