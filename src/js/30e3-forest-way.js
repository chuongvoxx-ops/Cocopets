/* ---------- AF_WAY: something to do on the long ways (vNEXT WAY) ----------
   The user: 'I find these long connection pathways really boring, they're beautiful but boring to play, put more monsters, traps and things you can
   gather or mines here so player have something to do on the way. You can also gather materials here as well for food'. The 23 passages (AF.D.passages) had
   nothing on them. This file puts traps, seams, herbs and food along them; the monsters are 30f's (AF_POP.passagePacks, respected where it is there).
     PLACES    AF_WAY.layout(): worked out once a page from the baked ground (AF.terrain, its centre-lines) with seeded dice: the same places on every visit and
               every machine, nothing baked is touched. Every place is checked against the ground itself: see RULE.
                 .traps  [{ ix (72 + n), id, d, type, x, y, zq, ux, uy, dry, trig, way, s }]   rows for 30e2, whose rules, warnings and damage they keep
                 .seams  [{ ix (144 + n), id, d, x, y, z, el, rich, way, s }]                 rows for 30i2 (E.sites()), mined as every seam is
                 .finds  [{ id, k, x, y, z, d, b (band 0..2), way, s, f (which way it faces) }]  k: a key of KINDS (food, herbs, crystals) or of RARE
                 .patches [{ id: 'AF01-G1', k: 'herb' | 'shroom', … }] the 72 of the districts, .all: the finds and these
                 .sets   [{ way, k, s0, s1, x, y }] the set pieces: hive, mine, patch, orchard, alley        .room  [{ id, x, y, s, r }] where a pack has room
               AF_WAY.yielded() -> the ids of the packs (AF_POP.passagePacks()) that stand among a set piece's traps, which are therefore not there: laid without these few, every set
               piece is whole. AF_WAY.quiet() -> [{ id, x, y, r }] the set pieces' own ground.
     RULE      a trap covers one side of the way and comes a quarter tile past its middle; nearly three metres beside it stay dry (30e2's own rule), so each is walked round, and
               with every trap of a passage live at once there is still a way through (tests/_forest-way.js walks it). Never within APART (6 tiles) of a camp, a landing
               or device, a passage's gate or a pack; never two overlapping; none that covers a find or the spot one stands on to take it.
     FINDS     taken with the forest's one interact button (30j2). KINDS says how many pieces and how long until they grow back (on AF.clock: real time, a clock set back or
               a reload changes nothing). Food goes into the pantry (st.pantry, 999 at most), herbs and crystals into the forest's bag through AF_ECON.grant.
     RARE      hive (Moon honeycomb), hollow and shrine (Ambrosia), basket (a Heart tart or a Kindred sundae). 16 places, but a day (24 h of AF.clock) fills only 5 or 6
               of them: day n's dice, from a seed of the save's own, pick 2 hives, 2 jars and 1 or 2 baskets. One who walks the whole forest every day finds 5.5 a day; one
               who comes twice a day finds no more; what was left lying is gone with the day. AF_WAY.rares(day, seed).
     SAVE      st.af.way = { v, seed, due: { id: when it is grown back }, day, got: [ids taken that day] }: a branch of its own, so an older version simply leaves it out. ---------- */
const AF_WAY = (() => {
  const D = AF.D, hyp = Math.hypot, TAU = Math.PI * 2, H1 = 3600e3, DAY = 24 * H1, cl = (v, a, b) => (v < a ? a : v > b ? b : v);
  /* ======================= what there is to find ======================= */
  /* n: pieces [least, most]; back: ms until it has grown back; t: seconds of picking; food: into the pantry; item: into the forest's bag; w: how often, by band */
  const KINDS = {
    sunberry: { name: 'Sunberries', food: 'sunberry', n: [2, 5], back: 20 * H1, t: 0.6, col: '#FFAA3D', w: [2, 2.6, 2.3] },
    carrot: { name: 'Carrots', food: 'carrot', n: [2, 4], back: 20 * H1, t: 0.6, col: '#FF9F43', w: [2.6, 2.3, 1.7] },
    pumpkin: { name: 'Pumpkin', food: 'pumpkin', n: [2, 2], back: 20 * H1, t: 0.7, col: '#FF8A2B', w: [1, 1.2, 0.9] },
    starfruit: { name: 'Starfruit', food: 'starfruit', n: [2, 2], back: 20 * H1, t: 0.7, col: '#FFE37A', w: [0.7, 0.7, 0.9], tall: 2.3 },
    herb: { name: 'Leaf polish', item: 'af_polish', n: [1, 1], back: 2 * D.defaults.herbS * 1000, t: 0.6, col: '#9BD15E', w: [5, 4, 5] },
    shroom: { name: 'Cap resin', item: 'af_resin', n: [1, 1], back: 2 * D.defaults.herbS * 1000, t: 0.6, col: '#E8A84A', w: [4, 5, 4] },
    glint: { name: 'Crystal', item: '*', n: [1, 1], back: 300e3, t: 0.7, col: '#CFF3FF', w: [4, 5, 5] },
  };
  const RARE = {
    hive: { name: 'Moon honeycomb', food: ['honeycomb'], t: 0.95, col: '#FFC23D', tall: 2.2, empty: 'The hive is empty today' },
    hollow: { name: 'Ambrosia', food: ['ambrosia'], t: 0.95, col: '#FFC45C', tall: 2.0, empty: 'Nothing in the hollow today' },
    shrine: { name: 'Ambrosia', food: ['ambrosia'], t: 0.95, col: '#FFC45C', tall: 1.4, empty: 'The shrine is bare today' },
    basket: { name: 'Picnic basket', food: ['hearttart', 'sundae'], t: 0.95, col: '#FF8FB4', tall: 0.8, empty: 'Only crumbs today' },
  };
  const isRare = k => !!RARE[k];
  /* the seams of the ways: mined and paid as every ordinary one is, but twice as long in coming back: worth a stop, no better than a district's own */
  const SEAM_K = 2, SEAM0 = D.counts.sites, TRAP0 = D.counts.traps;
  const APART = 6;
  /* the set pieces, a passage of 90 tiles or more has at least one: kind, then what lies at its end */
  const SETS = { AFP01: ['alley:basket'], AFP02: ['patch'], AFP03: ['hive', 'alley:starfruit'], AFP04: ['alley:shrine'], AFP06: ['patch:basket'], AFP07: ['hive', 'orchard'], AFP08: ['hive'], AFP11: ['alley:shrine'],
    AFP13: ['mine', 'alley:basket'], AFP14: ['hive', 'patch', 'alley:hollow'], AFP15: ['mine', 'alley:basket', 'hive'], AFP17: ['alley:hollow', 'mine'], AFP19: ['hive', 'patch'], AFP20: ['orchard:basket'], AFP23: ['alley:shrine', 'mine'] };
  const SETNAME = { hive: 'guarded hive', mine: 'old mine mouth', patch: 'pumpkin patch', orchard: 'starfruit orchard', alley: 'trap alley' };

  /* ======================= the ground beside a passage ======================= */
  /* across the way (tiles): what a trap covers, and how far it reaches along it from its middle */
  const TW = { T: 1.5, R: 1.6, B: 2.5, S: 1.5, V: 1, E: 2 }, TR = { T: 0.8, R: 1.65, B: 2, S: 0.8, V: 0.55, E: 1.05 }, DRY = 1.4, OVER = 0.25, STEP = 0.5;
  function ground() {
    const T = AF.terrain.get(), { MW, MH, K, H, WK } = T; if (!T.V && typeof AF_GROUND !== 'undefined' && AF_GROUND.set) try { AF_GROUND.set(); } catch (e) {} let V = T.V; if (!V && typeof AF_FAR !== 'undefined' && AF_FAR.mask) try { V = AF_FAR.mask(T); } catch (e) {} const k = (x, y) => (x < 0 || y < 0 || x >= MW || y >= MH ? 0 : K[Math.floor(y) * MW + Math.floor(x)]);
    const h = (x, y) => (x >= 0 && y >= 0 && x < MW && y < MH && WK[k(x, y)] ? H[Math.floor(y) * MW + Math.floor(x)] : null);
    const over = (x, y, r) => T.pats.some(p => x > p.x - r && x < p.x + p.w + r && y > p.y - r && y < p.y + p.h + r);   /* (a second walk over or under: nothing is put there) */
    /* how far one can go from x, y along nx, ny without a wall, a drop or a ledge */
    const reach = (x, y, nx, ny, max) => { let h0 = h(x, y), d = 0; if (h0 == null) return -1; while (d < max) { const q = h(x + nx * (d + 0.125), y + ny * (d + 0.125)); if (q == null || Math.abs(q - h0) > 4) break; h0 = q; d += 0.125; } return d; };
    const solid = (x, y) => k(x, y) === 0, wood = (x, y) => k(x, y) === 0 && !(V && V[Math.floor(y) * MW + Math.floor(x)]);   /* (wood that stands: not where the far view shows) */
    return { T, k, h, over, reach, solid, wood };
  }
  /* a passage as samples half a tile apart: { s, x, y, zq, ux, uy, e: [reach to its -n side, to its +n side] (the least within a tile and a quarter either way), n: slope } */
  function profile(G, p) {
    const q = G.T.raw.lines[p.id], P = []; for (let i = 0; i < q.length; i += 2) P.push([q[i] / 10, q[i + 1] / 10]);
    const out = []; let s = 0, k = 0, left = 0; const len = P.reduce((a, b, i) => a + (i ? hyp(b[0] - P[i - 1][0], b[1] - P[i - 1][1]) : 0), 0);
    for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], l = hyp(b[0] - a[0], b[1] - a[1]); while (left <= l) { const t = left / l; out.push({ s: k++ * STEP, x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t }); left += STEP; } left -= l; s += l; }
    const N = out.length; out.forEach((o, i) => { const a = out[Math.max(0, i - 4)], b = out[Math.min(N - 1, i + 4)], l = hyp(b.x - a.x, b.y - a.y) || 1; o.ux = (b.x - a.x) / l; o.uy = (b.y - a.y) / l; o.zq = G.h(o.x, o.y); o.over = G.over(o.x, o.y, 4); });
    out.forEach((o, i) => { o.w = [-1, 1].map(sg => G.reach(o.x, o.y, -o.uy * sg, o.ux * sg, 5)); const a = out[Math.max(0, i - 3)], b = out[Math.min(N - 1, i + 3)]; o.n = a.zq == null || b.zq == null ? 9 : Math.abs(b.zq - a.zq) / 4 / Math.max(1, b.s - a.s); });
    out.forEach((o, i) => { o.e = [0, 1].map(j => { let m = 9; for (let a = -3; a <= 3; a++) { const c = out[cl(i + a, 0, N - 1)]; m = Math.min(m, c.w[j]); } return m; }); });
    const gate = G.T.raw.gates.filter(r => r[0] === p.id).map(r => { let bi = 0, bd = 1e9; out.forEach((o, i) => { const d = hyp(o.x - r[3], o.y - r[4]); if (d < bd) { bd = d; bi = i; } }); return out[bi].s; }).sort((a, b) => a - b);
    return { p, len, at: out, g0: gate[0], g1: gate[1], i: s2 => out[cl(Math.round(s2 / STEP), 0, N - 1)] };
  }

  /* ======================= the layout ======================= */
  let LAY = null, busy = false;
  function layout() {
    if (LAY || busy) return LAY || { traps: [], seams: [], finds: [], sets: [], room: [], mouths: [], patches: [], all: [], ms: 0 }; busy = true;
    const t0 = typeof performance !== 'undefined' ? performance.now() : 0, G = ground(), fix = [], OCC = [], L = { traps: [], seams: [], finds: [], sets: [], room: [], packs: [], ways: [], ms: 0 };
    /* what stands already: [x, y, how near a trap may come, how near a find] */
    for (const c of G.T.raw.camps) fix.push([c[3], c[4], APART + c[5], 3 + c[5]]);
    for (const g of G.T.raw.gates) fix.push([g[3], g[4], APART, 2]); for (const p of D.passages) for (const [d, k] of [[p.a, p.ga], [p.b, p.gb]]) { const q = AF.pad(d, k); fix.push([q.x, q.y, APART, 7]); }
    for (const c of AF.courses()) for (const l of c.land) fix.push([l[0], l[1], APART, 3]); for (const v of AF.devices()) for (const e of v.ends) fix.push([e.x, e.y, APART, 3]);
    for (const s of AF.sites()) fix.push([s.x, s.y, 4, 4]); for (const s of AF.slots()) fix.push([s.x, s.y, APART, 2.01]); for (const t of AF.traps()) fix.push([t.x, t.y, 5, 4]); for (const g of G.T.raw.gather) fix.push([g[1], g[2], 4, 4]);
    const grid = new Map(), cell = (x, y) => (y >> 4) * 4096 + (x >> 4); for (const f of fix) { const c = cell(f[0], f[1]); if (!grid.has(c)) grid.set(c, []); grid.get(c).push(f); }
    const clear = (x, y, i) => { for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) for (const f of grid.get(cell(x + a * 16, y + b * 16)) || []) if (hyp(f[0] - x, f[1] - y) < f[i]) return false; return true; };
    const bandOf = d => G.T.bandOf[d];
    const profs = D.passages.map(p => profile(G, p));

    /* ---- one thing put down ---- */
    const tdist = (a, b) => hyp(a.x - b.x, a.y - b.y);
    function trapAt(W, s, type, side) {   /* side: the dry one, 0 or 1 */
      const c = W.i(s); if (c.zq == null || c.over || c.n > (type === 'R' || type === 'B' ? 0.6 : 0.95)) return null; const w = TW[type], eD = c.e[side], eT = c.e[1 - side], dry = side ? 1 : -1;
      const over = Math.min(OVER, eD - DRY), inner = type === 'B' ? Math.max(over, w - eT - 0.4) : over; if (inner < -0.3 || eD - inner < (type === 'B' ? 1.05 : DRY) - 0.01 || eT < (type === 'E' ? 1.4 : 1)) return null;   /* (a whip roots in the wood's edge) */
      const mid = dry * (inner - w / 2), t = { type, x: c.x - c.uy * mid, y: c.y + c.ux * mid, ux: c.ux, uy: c.uy, dry, zq: c.zq, s: c.s, way: W.p.id, r: TR[type] };
      if (!clear(t.x, t.y, 2) || c.s < W.g0 + APART || c.s > W.g1 - APART) return null;
      const lies = G.h(t.x, t.y); if (lies != null && Math.abs(lies - c.zq) > 4) return null; if ((type === 'E' || type === 'T') && lies == null) return null;
      if (type === 'R') { const wall = q => { const e = c.e[q] + 0.6, n = q ? 1 : -1; return G.k(c.x - c.uy * n * e, c.y + c.ux * n * e); }; if (wall(1 - side) !== 0 && wall(side) !== 0) return null; }   /* (stones need a slope of the wood to fall from) */
      for (const q of L.packs) if (hyp(q.x - t.x, q.y - t.y) < APART) return null;
      for (const q of L.traps) { const d = tdist(t, q); if (d < 8 && d < t.r + q.r + (q.dry === dry ? 0.5 : 0.95)) return null; }
      for (const q of OCC) if (tdist(t, q) < t.r + q.r + 1.15 || hides(q, tallOf(q.k), t, t.r * 0.8)) return null;
      /* it wakes as far off as a run covers in seven eighths of its warning (30e2's own measure), so that one who runs straight on meets it; never within 3 tiles of a gate, a jump or a camp */
      { let far = 9; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) for (const f of grid.get(cell(t.x + a * 16, t.y + b * 16)) || []) if (f[2] >= APART && f[3] !== 2.01) far = Math.min(far, hyp(f[0] - t.x, f[1] - t.y)); t.trig = +cl(4.3 * D.trapTypes[type].tell * 0.86, 2, Math.max(2, far - 3.02)).toFixed(3); } t.d = dOf(W, c.s); for (const f of ['x', 'y', 'ux', 'uy']) t[f] = +t[f].toFixed(3); L.traps.push(t); return t; }
    const dOf = (W, s) => (s < W.len / 2 ? W.p.a : W.p.b);
    /* a place at the way's edge: its foot a hand's breadth inside, wood or a drop behind it. side 0 | 1; tall: how much hangs over what stands north of it */
    function edgeAt(W, s, side, r, tall) { const c = W.i(s); if (c.zq == null || c.over || c.n > 1.2) return null; const n = side ? 1 : -1, e = Math.min(c.w[side], W.i(c.s - 0.5).w[side] + 0.15, W.i(c.s + 0.5).w[side] + 0.15); if (e < 0.9 || e > 4.4) return null;
      const o = e - Math.min(0.42, r), x = c.x - c.uy * n * o, y = c.y + c.ux * n * o, z = G.h(x, y); if (z == null || Math.abs(z - c.zq) > 5) return null; for (const [a, b] of [[0.28, 0], [-0.28, 0], [0, 0.2], [0, -0.2]]) if (G.h(x + a, y + b) == null) return null;
      if (tall) { let hid = 0, all = 0, wood = 0; for (let v = 0.7; v < tall; v += 0.25) for (const u of [-0.6, 0, 0.6]) { all++; if (G.h(x + u, y - v) != null) hid++; else if (G.solid(x + u, y - v)) wood++; } if (hid > all * 0.34 || wood < all * 0.4) return null; }
      return { x: +x.toFixed(2), y: +y.toFixed(2), z: z / 4, s: c.s, f: x > c.x ? -1 : 1, way: W.p.id, d: dOf(W, c.s) }; }
    /* a tall one stands before what is north of it: it hides no other find and no trap (its crown is a tile and a half across) */
    const tallOf = k => { const K = KINDS[k] || RARE[k]; return k === 'rich' ? 1.2 : K && K.tall > 1 ? K.tall : 0; }, hides = (a, h, b, r) => h > 0 && Math.abs(a.x - b.x) < 0.75 + r && a.y > b.y && a.y - b.y < h + 0.1;
    const free = (q, r, gap, k) => { if (!clear(q.x, q.y, 3)) return false; const h = tallOf(k); for (const o of OCC) if (hides(q, h, o, 0.45) || hides(o, tallOf(o.k), q, 0.45)) return false; for (const t of L.traps) if (hides(q, h, t, t.r * 0.8)) return false; for (const o of OCC) if (tdist(o, q) < r + o.r + gap) return false; for (const t of L.traps) if (tdist(t, q) < t.r + r + 1.15) return false; for (const p of L.packs) if (hyp(p.x - q.x, p.y - q.y) < 1.8) return false; return q.s > W0.g0 + 1.5 && q.s < W0.g1 - 1.5; };
    let W0 = null; const SIZE = { sunberry: 0.5, carrot: 0.5, pumpkin: 0.55, starfruit: 0.5, herb: 0.45, shroom: 0.45, glint: 0.4, seam: 0.5, rich: 0.65, hive: 0.55, hollow: 0.6, shrine: 0.5, basket: 0.55 };
    function findAt(W, s, k, side, gap) { W0 = W; const K = KINDS[k] || RARE[k], r = SIZE[k], q = edgeAt(W, s, side, r, K ? K.tall : k === 'rich' ? 1.3 : 0); if (!q || !free(q, r, gap == null ? 1.4 : gap, k)) return null; q.b = bandOf(q.d); q.r = r; q.k = k;
      if (k === 'seam' || k === 'rich') { q.rich = k === 'rich'; L.seams.push(q); } else L.finds.push(q); OCC.push(q); return q; }
    const near = (W, s, k, dice, gap, span) => { for (let i = 0; i < (span || 9); i++) for (const sd of dice.next() < 0.5 ? [0, 1] : [1, 0]) { const q = findAt(W, s + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 0.5, k, sd, gap); if (q) return q; } return null; };
    const undo = m => { L.traps.length = m[0]; L.finds.length = m[1]; L.seams.length = m[2]; OCC.length = m[3]; }, mark = () => [L.traps.length, L.finds.length, L.seams.length, OCC.length];
    /* the kinds of trap a passage has: those of the two districts it joins (the survey's), of the six that are built */
    const mix = W => { const N = {}; for (const d of [W.p.a, W.p.b]) for (const t of AF.district(d).traps) if (TW[t.type]) N[t.type] = (N[t.type] || 0) + 1; const b = bandOf(W.p.b); for (const t of b === 0 ? ['T', 'V', 'R'] : b === 1 ? ['S', 'V', 'E'] : ['B', 'S', 'E']) N[t] = (N[t] || 0) + 0.7; return N; };
    const draw = (N, dice, not) => { let t = 0; for (const k in N) if (k !== not) t += N[k]; let r = dice.next() * t; for (const k in N) { if (k === not) continue; r -= N[k]; if (r < 0) return k; } return Object.keys(N)[0]; };

    /* ---- the packs: 30f's own places where it has them (asked once, before anything is laid) ---- */
    let packs = null; try { if (typeof AF_POP !== 'undefined' && AF_POP.passagePacks) packs = AF_POP.passagePacks(); } catch (e) { packs = null; } if (packs && !packs.length) packs = null;
    const crowd = m => (packs ? packs.filter(p => L.traps.slice(m[0]).some(t => hyp(p.x - t.x, p.y - t.y) < APART)).length : 0);

    /* ---- the set pieces ---- */
    const PIECE = {
      /* five traps in a row, their dry sides in turn, no two of a kind together; what is worth it lies past the last one, with something sure beside it */
      alley(W, s, dice, end) { const N = mix(W); let side = dice.int(2), last = '', c = s; const T = []; for (let n = 0; n < 5; n++) { let t = null; for (let i = 0; i < 12 && !t; i++) { const ty = draw(N, dice, last); for (let j = 0; j < 5 && !t; j++) t = trapAt(W, c + j * 0.5, ty, i < 9 ? side : 1 - side); } if (!t) break; T.push(t); last = t.type; side = t.dry > 0 ? 0 : 1; c = t.s + 2.2; } if (T.length < 4) return null;
        const e = T[T.length - 1].s, r = near(W, e + 4.2, end, dice, 1, 11); if (!r || r.s < e + 2) return null; near(W, r.s + 1.5, dice.next() < 0.5 ? 'seam' : 'glint', dice, 0.5, 9); return [T[0].s - 1, r.s + 1.5]; },
      /* a hive on its trunk, a trap before it and one behind, berry bushes about it */
      hive(W, s, dice) { const N = mix(W), h = near(W, s, 'hive', dice, 1, 5); if (!h) return null; const a = [], T = []; for (const sg of [-1, 1]) for (let i = 0; i < 14; i++) { const t = trapAt(W, h.s + sg * (3.2 + (i % 5) * 0.5), draw(N, dice, T[0] && T[0].type), i % 2 ? 1 : 0); if (t) { T.push(t); break; } } if (!T.length) return null; for (const d of [-1.6, 1.7, 5.4]) { const q = near(W, h.s + d, 'sunberry', dice, 0.3, 5); if (q) a.push(q); } if (!a.length) return null; return [Math.min(h.s - 2, T[0].s) - 1, Math.max(h.s + 2, T[T.length - 1].s) + 1]; },
      /* a timbered mouth in the bank, seams about it: a rich one beside it */
      mine(W, s, dice, end, loose) { W0 = W; let m = null; for (const sd of [0, 1]) { const c = W.i(s), n = sd ? 1 : -1; if ((c.ux * n) > -0.55 || c.zq == null || c.over || c.n > 0.95) continue; /* (that side is the upper one on the screen) */ const e = c.w[sd]; if (e < 1.1 || e > 3.6) continue; const x = c.x - c.uy * n * e, y0 = c.y + c.ux * n * e; let y = y0; while (G.h(x, y) != null && y > y0 - 1.5) y -= 0.1; let ok = true; for (let u = -1.3; u <= 1.31 && ok; u += 0.325) for (let v = 0.55; v <= 1.9 && ok; v += 0.3) if (!(loose ? G.solid : G.wood)(x + u, y - v)) ok = false; for (const u of [-0.9, 0, 0.9]) if (G.h(x + u, y + 0.75) == null) ok = false; if (!ok) continue; const q = { x: +x.toFixed(2), y: +(y + 0.12).toFixed(2), z: c.zq / 4, s: c.s, f: 1, way: W.p.id, d: dOf(W, c.s), k: 'mouth', r: 0.9 }; q.b = bandOf(q.d); if (free(q, 0.9, 0.6)) { m = q; break; } }
        if (!m) return null; L.finds.push(m); OCC.push(m); const S2 = []; for (const [d, k] of [[1.9, 'rich'], [-1.9, 'seam'], [-3.6, 'seam'], [3.7, 'seam'], [5.2, 'seam']]) { if (S2.length >= 4) break; const q = near(W, m.s + d, k, dice, 0.12, 6) || (k === 'rich' ? near(W, m.s - d, k, dice, 0.12, 6) : null); if (q) S2.push(q); } if (S2.length < 3) return null; const t = trapAt(W, m.s - 7.2, draw(mix(W), dice), dice.int(2)) || trapAt(W, m.s + 8, draw(mix(W), dice), dice.int(2)); return [Math.min(...S2.map(q => q.s), t ? t.s : 1e9) - 1, Math.max(...S2.map(q => q.s), t ? t.s : 0) + 1]; },
      patch(W, s, dice, end) { const A = []; for (const [d, k] of [[0, 'pumpkin'], [1.8, 'pumpkin'], [-1.8, 'carrot'], [3.6, 'pumpkin'], [-3.6, 'carrot'], [5.2, 'sunberry']]) { const q = near(W, s + d, k, dice, 0.15, 4); if (q) A.push(q); } if (A.filter(q => q.k === 'pumpkin').length < 3 || A.length < 5) return null; if (end) { const q = near(W, s + 7.4, end, dice, 0.4, 9) || near(W, s - 6.2, end, dice, 0.4, 9); if (!q) return null; A.push(q); } return [Math.min(...A.map(q => q.s)) - 1, Math.max(...A.map(q => q.s)) + 1]; },
      orchard(W, s, dice, end) { const A = []; for (const [d, k] of [[0, 'starfruit'], [2.6, 'starfruit'], [5.2, 'starfruit'], [-2.4, 'herb'], [1.3, 'sunberry']]) { const q = near(W, s + d, k, dice, 0.3, 6); if (q) A.push(q); } if (A.filter(q => q.k === 'starfruit').length < 2 || A.length < 4) return null; if (end) { const q = near(W, s + 7.5, end, dice, 0.4, 11) || near(W, s - 4.6, end, dice, 0.4, 9); if (!q) return null; A.push(q); } return [Math.min(...A.map(q => q.s)) - 1, Math.max(...A.map(q => q.s)) + 1]; },
    };
    profs.forEach((W, wi) => { const list = SETS[W.p.id] || [], span = W.g1 - W.g0; let from = W.g0 + 6.5; list.forEach((def, n) => { const [k, end] = def.split(':'), aim = W.g0 + span * (list.length === 1 ? 0.36 + 0.2 * AF.dice(7001 + wi * 97 + n * 13).next() : (n + 0.5) / list.length) - (k === 'alley' ? 9 : 0); let got = null;
        /* the nearest place to where it is wanted that fits; where packs stand already, the one with the fewest of them among its traps */
        const dice = AF.dice(7001 + wi * 97 + n * 13), at = i => { const j = i % 160, s = aim + (j % 2 ? -1 : 1) * Math.ceil(j / 2) * (k === 'mine' ? 0.8 : 0.5); if (s < from || s > W.g1 - 6) return null; const q = PIECE[k](W, s, dice, end, i >= 160); return q && q[0] >= from - 1.5 ? q : null; }; let best = null;
        for (let i = 0; i < 240 && !got; i++) { const m = mark(), s0 = dice.s, q = at(i), c = q ? crowd(m) : 9; if (c < (best ? best.c : 9)) best = { c, i, s0 }; if (q && !c) got = q; else undo(m); if (best && i - best.i > 60 && i >= 60) break; } if (!got && best) { dice.s = best.s0; got = at(best.i); }
        if (got) { const c = W.i((got[0] + got[1]) / 2); L.sets.push({ way: W.p.id, k, end: end || '', s0: got[0], s1: got[1], x: +c.x.toFixed(1), y: +c.y.toFixed(1) }); from = got[1] + 5; } else L.sets.push({ way: W.p.id, k, end: end || '', miss: true }); }); });
    /* a way without one gets a trap or two before the packs' room is measured out, so that no passage is without */
    profs.forEach((W, wi) => { const dice = AF.dice(8101 + wi * 17), N = mix(W), want = Math.max(1, Math.floor((W.g1 - W.g0) / 48)); let have = L.traps.filter(t => t.way === W.p.id).length; for (let n = 0; have < want && n < want; n++) { const aim = W.g0 + (W.g1 - W.g0) * (n + 0.5) / want; let t = null; for (let i = packs ? -480 : 0; i < 320 && !t; i++) { const j = (i + 480) % 480 >> 2, m = mark(); t = trapAt(W, aim + (j % 2 ? -1 : 1) * Math.ceil(j / 2) * 0.5, draw(N, dice), i & 1); if (t && i < 0 && crowd(m)) { undo(m); t = null; } } if (t) have++; } });   /* (first where no pack is) */
    L.finds.forEach(q => { q.set = true; }); L.seams.forEach(q => { q.set = true; }); L.traps.forEach(q => { q.set = true; });

    /* ---- where the packs are: 30f's own places, or the room kept for them ---- */
    profs.forEach((W, wi) => { const dice = AF.dice(9001 + wi * 31), sets = L.sets.filter(q => q.way === W.p.id && !q.miss); let s = W.g0 + 4 + dice.next() * 4; while (s < W.g1 - 3) { const c = W.i(s), t = L.traps.find(q => hyp(q.x - c.x, q.y - c.y) < APART + 0.2), z = sets.find(q => s > q.s0 - 1 && s < q.s1 + 1); if (t || z || c.over || c.zq == null) { s += 1; continue; } L.room.push({ id: W.p.id, x: +c.x.toFixed(2), y: +c.y.toFixed(2), s: c.s, r: 2 }); s += 12 + dice.next() * 4; } });
    /* a pack has the right of way: a set piece's trap that stands nearer to one than the rule allows is not there. L.yielded names the packs that cost one: laid without them
       (tools/forest/packs-make.js, 30a3), every set piece finds its place whole */
    L.yielded = packs ? packs.filter(q => L.traps.some(t => hyp(q.x - t.x, q.y - t.y) < APART)).map(q => q.id) : [];
    for (const q of packs || L.room) L.packs.push({ x: q.x, y: q.y, r: q.r || 2 });
    if (packs) L.traps = L.traps.filter(t => !L.packs.some(q => hyp(q.x - t.x, q.y - t.y) < APART));

    /* what no way is without: something to eat, something to mine, something to gather */
    profs.forEach((W, wi) => { const dice = AF.dice(10007 + wi * 41), kinds = f => L.finds.some(q => q.way === W.p.id && KINDS[q.k] && KINDS[q.k][f]), b = bandOf(W.p.b), span = W.g1 - W.g0; const put = (k, u) => { const q = near(W, W.g0 + span * u, k(), dice, 1.4, 60); if (q) q.must = true; }; const any = o => () => draw(o, dice);
      if (!kinds('food')) put(any({ sunberry: 5, carrot: KINDS.carrot.w[b], pumpkin: 2 }), 0.22 + 0.16 * dice.next()); if (!L.seams.some(q => q.way === W.p.id)) put(() => 'seam', 0.56 + 0.12 * dice.next()); if (!kinds('item')) put(any({ herb: 1, shroom: 1 }), 0.8 + 0.1 * dice.next()); });

    /* ---- the rest of the way: something every few steps, in moods: a quiet stretch, a plain one, a rich pocket ---- */
    profs.forEach((W, wi) => { const dice = AF.dice(11003 + wi * 61), sets = L.sets.filter(q => q.way === W.p.id && !q.miss), N = mix(W); let s = W.g0 + 2.5 + dice.next() * 2, mood = 1, till = s + 14, lastT = '', side = dice.int(2), lastK = '';
      const has = l => l.some(q => q.way === W.p.id);
      const tight = (sets.length ? 1.08 : 0.88) * (packs ? 1.25 : 1), step = () => tight * (mood === 0 ? 13 + dice.next() * 3 : mood === 1 ? 9 + dice.next() * 3 : 4.8 + dice.next() * 2);
      while (s < W.g1 - 2) { if (s > till) { const r = dice.next(); mood = mood === 0 ? (r < 0.6 ? 1 : 2) : r < 0.22 ? 0 : r < 0.62 ? 1 : 2; till = s + (mood === 0 ? 12 : 16) + dice.next() * 10; }
        const z = sets.find(q => s > q.s0 - 2 && s < q.s1 + 2); if (z) { s = z.s1 + 2.5; continue; } let got = null;
        if (dice.next() < 0.8) for (let i = 0; i < 14 && !got; i++) got = trapAt(W, s + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 0.5, draw(N, dice, lastT), i < 8 ? side : 1 - side);   /* (between two packs there is room for one, or a pair) */
        if (got) { lastT = got.type; side = got.dry > 0 ? 0 : 1; if (dice.next() < 0.42) { let q = null; for (let i = 0; i < 10 && !q; i++) q = trapAt(W, got.s + 2.4 + i * 0.35, i < 4 ? got.type : draw(N, dice), i < 7 ? side : 1 - side); if (q) { got = q; side = q.dry > 0 ? 0 : 1; } } }
        else { const b = bandOf(dOf(W, s)), C = {}; for (const k in KINDS) if (k !== lastK) C[k] = KINDS[k].w[b]; C.seam = lastK === 'seam' ? 0 : has(L.seams) ? 6.5 : 24; if (!has(L.finds.filter(q => KINDS[q.k] && KINDS[q.k].food))) { C.sunberry = (C.sunberry || 0) * 2; C.carrot = (C.carrot || 0) * 2; } if (!has(L.finds.filter(q => KINDS[q.k] && KINDS[q.k].item))) { C.herb = (C.herb || 0) * 2; C.shroom = (C.shroom || 0) * 2; } for (let i = 0; i < 4 && !got; i++) { const k = draw(C, dice); got = near(W, s, k, dice, 1.4, 5); if (got) lastK = k; } }
        { const next = (got ? got.s : s - 3) + step(), had = L.finds.concat(L.seams).filter(q => q.must && q.way === W.p.id && Math.abs(q.s - next) < 2.5)[0]; s = had ? had.s + 3.5 : next; } } });

    /* ---- names and numbers, in the order one meets them ---- */
    const by = (a, b) => (a.way < b.way ? -1 : a.way > b.way ? 1 : a.s - b.s), num = (list, f) => { list.sort(by); const n = {}; list.forEach((q, i) => { const c = f(q); n[q.way + c] = (n[q.way + c] || 0) + 1; q.id = q.way + '-' + c + n[q.way + c]; q.n = i; }); };
    num(L.traps, () => 'T'); num(L.seams, () => 'S'); num(L.finds, q => (q.k === 'mouth' ? 'M' : isRare(q.k) ? 'R' : KINDS[q.k].food ? 'F' : 'G'));
    L.traps.forEach((t, i) => { t.ix = TRAP0 + i; t.on = t.way; });
    const els = d => AF.district(d).habitats.map(h => D.elements[h.el]); L.seams.forEach((q, i) => { q.ix = SEAM0 + i; const E = els(q.d); q.el = E[AF.dice(501 + i).int(E.length)]; delete q.k; }); L.finds.forEach((q, i) => { if (q.k === 'glint') { const E = els(q.d); q.el = E[AF.dice(701 + i).int(E.length)]; } });
    L.ways = profs.map(W => ({ id: W.p.id, name: W.p.name, len: W.len, s0: W.g0, s1: W.g1 })); L.mouths = L.finds.filter(q => q.k === 'mouth'); L.finds = L.finds.filter(q => q.k !== 'mouth'); L.rare = L.finds.filter(q => isRare(q.k));
    /* the districts' own 72 herb and mushroom patches, where the survey and the bake put them: gathered, paid and grown back as those of the ways are */
    { const ty = {}; for (const z of D.districts) for (const q of z.gather) ty[q.id] = q.type; L.patches = G.T.raw.gather.map(r => { const d = +r[0].slice(2, 4); return { id: r[0], k: ty[r[0]] === 'mushroom' ? 'shroom' : 'herb', x: r[1], y: r[2], z: (G.h(r[1], r[2]) || 0) / 4, d, b: bandOf(d), r: 0.45 }; }); L.all = L.finds.concat(L.patches); }
    L.ms = typeof performance !== 'undefined' ? performance.now() - t0 : 0; busy = false; return (LAY = L);
  }
  /* the set pieces' own ground, as rounds (30f: no pack inside): the pieces themselves, and six tiles about each trap that was laid before the packs */
  const quiet = () => layout().sets.filter(q => !q.miss).map(q => ({ id: q.way, k: q.k, x: q.x, y: q.y, r: +((q.s1 - q.s0) / 2 + 1).toFixed(1) })).concat(layout().traps.filter(t => t.set).map(t => ({ id: t.way, k: 'trap', x: t.x, y: t.y, r: APART })));
  return { KINDS, RARE, SETS, SETNAME, SEAM_K, SEAM0, TRAP0, SEAM_MAX: 400, APART, TW, TR, DAY, isRare, layout, quiet, room: () => layout().room, yielded: () => layout().yielded, traps: () => layout().traps, seams: () => layout().seams, finds: () => layout().finds, drop() { LAY = null; }, _prof: () => { const G = ground(); return D.passages.map(p => profile(G, p)); } };
})();

/* ======================= what was taken, and when it is back (the save's own branch) ======================= */
(() => {
  const W = AF_WAY, IDR = /^AF(P\d\d-[FGR]|\d\d-G)\d{1,3}$/, fin = v => typeof v === 'number' && isFinite(v), CAP = 999;
  AF.save.reg('way', {
    /* seed: this save's own dice (0: not thrown yet); due: a find's return on the forest clock (absent: it is there); day: the day `got` belongs to; got: the rare ones taken that day */
    init: () => ({ v: 1, seed: 0, due: {}, day: 0, got: [] }),
    clean(o) { const s = { v: 1, seed: fin(o && o.seed) ? Math.abs(Math.floor(o.seed)) % 2147483647 : 0, due: {}, day: fin(o && o.day) ? Math.max(0, Math.floor(o.day)) : 0, got: [] }; const d = o && o.due && typeof o.due === 'object' && !Array.isArray(o.due) ? o.due : {};
      for (const k in d) if (IDR.test(k) && fin(d[k]) && d[k] > 0) s.due[k] = Math.floor(d[k]); if (o && Array.isArray(o.got)) for (const k of o.got.slice(0, 64)) if (typeof k === 'string' && IDR.test(k) && !s.got.includes(k)) s.got.push(k); return s; },
  });
  const now = () => AF.clock.now(), S = () => (typeof st !== 'undefined' && st && st.af && st.af.way ? st.af.way : null);
  const seedOf = w => { if (!w.seed) w.seed = 1 + Math.floor(Math.random() * 2147483645); return w.seed; };
  /* the places a day fills: two hives, two jars, one basket and every other day (by the dice) a second: 5 or 6. A basket holds a tart seven times in ten, else a sundae */
  let RC = null;
  W.rares = (day, seed) => { if (RC && RC.day === day && RC.seed === seed) return RC.m; const dice = AF.dice(((seed | 0) ^ Math.imul(day + 1, 0x5bd1e995)) | 0), m = new Map(), all = W.layout().rare; dice.next();
    const take = (list, n, food) => { const L = list.slice(); for (let i = 0; i < n && L.length; i++) { const q = L.splice(dice.int(L.length), 1)[0]; m.set(q.id, food()); } };
    take(all.filter(q => q.k === 'hive'), 2, () => 'honeycomb'); take(all.filter(q => q.k === 'hollow' || q.k === 'shrine'), 2, () => 'ambrosia'); take(all.filter(q => q.k === 'basket'), dice.next() < 0.5 ? 1 : 2, () => (dice.next() < 0.7 ? 'hearttart' : 'sundae')); RC = { day, seed, m }; return m; };
  const dayOf = t => Math.floor(t / W.DAY);
  /* the day's own list; a new day lays out new ones and forgets what was taken */
  const today = () => { const w = S(); if (!w) return null; const d = dayOf(now()); if (w.day !== d) { w.day = d; w.got = []; } return { d, m: W.rares(d, seedOf(w)), got: w.got }; };
  /* what is there now: '' nothing (left(): how long still), else the key of what one gets */
  W.has = q => { const w = S(); if (!w) return ''; if (W.isRare(q.k)) { const t = today(); return t && !t.got.includes(q.id) && t.m.get(q.id) || ''; } return w.due[q.id] > now() ? '' : q.k; };
  W.left = q => { const w = S(); if (!w) return 0; if (W.isRare(q.k)) return W.DAY - now() % W.DAY; return Math.max(0, (w.due[q.id] || 0) - now()); };
  /* how many pieces this time: by the find and the day, not by a throw that a reload could repeat */
  const pieces = (q, K) => K.n[0] + AF.dice(Math.imul(q.x * 100 | 0, 31) + Math.floor(now() / W.DAY) * 7).int(K.n[1] - K.n[0] + 1);
  /* THE ONE WAY IN: one step of the save, so nothing is ever paid twice and nothing is taken without being paid. inReach: asked inside the step.
     -> { ok, list: [[key, n, food?]], rare, why: '' | gone | full | far | bad } */
  W.take = (q, inReach) => { const w = S(); if (!w || !q || !AF.tx) return { ok: false, why: 'bad' }; const what = W.has(q); if (!what) return { ok: false, why: 'gone' }; if (inReach && !inReach()) return { ok: false, why: 'far' };
    if (W.isRare(q.k)) { const t = today(), id = 'w.' + t.d.toString(36) + '.' + q.id; if ((st.pantry && st.pantry[what] || 0) >= CAP) return { ok: false, why: 'full' };
      const r = AF.tx.grant(id, s => { if (t.got.includes(q.id)) return false; s.pantry = s.pantry || {}; s.pantry[what] = Math.min(CAP, (s.pantry[what] || 0) + 1); t.got.push(q.id); }, true); return r.ok ? { ok: true, rare: true, list: [[what, 1, true]] } : { ok: false, why: 'gone' }; }
    const K = W.KINDS[q.k], n = pieces(q, K), back = s => { s.af.way.due[q.id] = now() + K.back; };
    if (K.food) { const have = st.pantry && st.pantry[K.food] || 0, m = Math.min(n, CAP - have); if (m <= 0) return { ok: false, why: 'full' };
      const r = AF.tx.grant(AF.tx.next('way'), s => { if (s.af.way.due[q.id] > now()) return false; s.pantry = s.pantry || {}; s.pantry[K.food] = have + m; back(s); }); return r.ok ? { ok: true, list: [[K.food, m, true]] } : { ok: false, why: 'gone' }; }
    const list = [[K.item === '*' ? AF_ECON.gemOf(q.el, 1) : K.item, n]], r = AF_ECON.grant(AF.tx.next('way'), list, { why: 'gather', guard: () => !(st.af.way.due[q.id] > now()), then: () => back(st) }); return r.ok ? { ok: true, list, queued: r.queued } : { ok: false, why: r.why === 'refused' ? 'full' : 'gone' }; };
  /* what is grown back is struck from the list (the save stays small) */
  W.sweep = () => { const w = S(), t = now(); if (w) for (const k in w.due) if (!(w.due[k] > t)) delete w.due[k]; };
  W.time = ms => { const m = Math.ceil(ms / 60000); return m >= 60 ? Math.floor(m / 60) + ' h ' + String(m % 60).padStart(2, '0') : m + ' min'; };

  /* ======================= on the stage ======================= */
  AF.mod('way', (X, made) => {
    const me = X.me, g = X.g, L = W.layout(), REACH = AF.m(2.25) + 0.12, hyp = Math.hypot, body = new Map(), stats = { taken: 0, food: 0, rare: 0 };
    const low = () => !!(typeof st !== 'undefined' && st && st.lowFx), calm = () => typeof reduceMotion !== 'undefined' && !!reduceMotion;
    const snd = (k, a, b) => { try { const s = X.sfx && X.sfx[k] ? X.sfx : typeof sfx !== 'undefined' ? sfx : null; if (s && s[k]) s[k](a, b); else AF.miss('sfx.' + k); } catch (e) {} };
    const STAY = 0.35, HOLD = 1.4;   /* (as in mining, 30i2: a blow that lands puts the hand off, it does not end the work) */
    let near = [], mouths = [], cur = null, curD = 9, pick = null, hit = null, offHud = null, tell = -9; const cards = [];
    const bodyOf = q => { let b = body.get(q.id); if (!b) { b = { x: q.x, y: q.y }; const w = made.world; if (w && w.place) try { w.place(b, q.x, q.y, q.z); } catch (e) {} body.set(q.id, b); } return b; };
    const same = q => { const w = made.world; if (!w || !w.zOf) return true; try { const b = bodyOf(q); return (me.fl | 0) === (b.fl | 0) && Math.abs(w.zOf(me) - w.zOf(b)) <= 1.5; } catch (e) { return true; } };
    const dist = q => hyp(me.x - q.x, me.y - q.y), inReach = q => dist(q) <= REACH && same(q), busy = () => !!(me.dead || g.over || g.won || me.dodge || me.ride || me.leap || me.jump || me.dash || me.z > 0.05 || (made.economy && made.economy.mining && made.economy.mining()));
    const infoOf = q => W.KINDS[q.k] || W.RARE[q.k];
    function start(q) { if (!q || pick) return false; if (busy() || !inReach(q)) return false; if (!W.has(q)) { if (g.t - tell > 0.6) { tell = g.t; snd('chime', 98, 0.6); const I = infoOf(q); try { X.text(q.x, q.y - 0.9, W.isRare(q.k) ? I.empty : 'Growing back \u00b7 ' + W.time(W.left(q)), '#D8DEC8', 13); } catch (e) {} } return false; }
      pick = { q, t0: g.t, hurt: me.hurtT, n: 0, off: 0 }; const d = dist(q) || 1; me.ax = (q.x - me.x) / d; me.ay = (q.y - me.y) / d; if (Math.abs(q.x - me.x) > 0.05) me.face = q.x < me.x ? -1 : 1; AF.emit('af:way:start', { id: q.id, k: q.k }); return true; }
    function stop(why) { const p = pick; if (!p) return; pick = null; AF.emit('af:way:cancel', { id: p.q.id, why }); if (why !== 'reach') try { X.text(me.x, me.y - 1.1, 'Stopped', '#C9CED6', 12); } catch (e) {} }
    /* a tug at it: the pet's own pose, a rustle, a few leaves */
    function tug(q, n) { hit = { id: q.id, t: g.t }; try { if (typeof ATK_POSE !== 'undefined' && me.atk && typeof formOf === 'function') { const P = X.party()[X.partyCur()].p; ATK_POSE.fire(me.atk, g.t, 0.24, q.x - me.x, q.y - me.y, null, formOf(P), me.face < 0 ? -1 : 1); } } catch (e) {} const F = typeof AF_FX !== 'undefined' && AF_FX.cur; if (F && !low()) try { F.burst(q.k === 'glint' ? F.K.GEM : F.K.LEAF, q.x, q.y - 0.05, 4, { z: 0.4, up: 0.8, col: q.k === 'glint' ? '#CFF3FF' : undefined }); } catch (e) {} snd(q.k === 'glint' ? 'crack' : q.k === 'carrot' ? 'dig' : 'pop'); }
    function finish(q) { const r = W.take(q, () => inReach(q) && !me.dead); pick = null; hit = { id: q.id, t: g.t };
      if (!r.ok) { if (r.why === 'full') { try { X.text(me.x, me.y - 1.2, infoOf(q).item ? 'Bag full' : 'Pantry full', '#FF9F6B', 14); } catch (e) {} snd('wrong'); } AF.emit('af:way:cancel', { id: q.id, why: r.why }); return; }
      const [k, n, food] = r.list[0], name = food ? (typeof SNACKS !== 'undefined' && SNACKS[k] ? SNACKS[k].name : infoOf(q).name) : AF_ECON.name(k), sub = food ? (r.rare ? (typeof foodEffect === 'function' ? foodEffect(k, playing()) : '') : 'In the pantry') : r.queued ? 'Bag full: in the inbox' : 'In the field bag';
      cards.push({ x: q.x, y: q.y - (infoOf(q).tall ? 1.4 : 0.9), t: g.t, k, food, n, name, sub, rare: !!r.rare }); if (cards.length > 4) cards.shift(); stats.taken++; if (food) stats.food += n; if (r.rare) stats.rare++;
      try { X.ring(q.x, q.y, 0.2, r.rare ? 1.9 : 1.2, 0.4, infoOf(q).col, 0.12); X.sparks(q.x, q.y - 0.4, infoOf(q).col, low() ? 3 : r.rare ? 16 : 7, 4); } catch (e) {} snd(r.rare ? 'sparkle' : food ? 'yum' : 'chime', food ? undefined : 392, food ? undefined : 0.5); AF.emit('af:way:got', { id: q.id, k: q.k, list: r.list, rare: !!r.rare }); }
    const playing = () => { try { return X.party()[X.partyCur()].p; } catch (e) { return undefined; } };
    const offerNow = () => { if (!cur || pick) return null; const has = W.has(cur), I = infoOf(cur), rare = W.isRare(cur.k); return { d: curD, ready: true, label: has ? 'Gather' : rare ? 'Empty' : 'Growing', kind: 'gather', col: has ? '' : '#9AA3AE', note: '', at: has ? { x: cur.x, y: cur.y - (I.tall && I.tall > 1 ? 0.75 : 0) } : null }; };
    /* ---- the card: the food's own picture (SNACK_SVG), how many, and where it went ---- */
    const IMG = new Map(); const picOf = (k, food) => { if (IMG.has(k)) return IMG.get(k); let im = null; try { if (food && typeof SNACK_SVG !== 'undefined' && SNACK_SVG[k] && typeof Image !== 'undefined') { im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(SNACK_SVG[k].replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" ').replace(/var\(--pet-line\)/g, '#2A2230')); } } catch (e) { im = null; } IMG.set(k, im); return im; };
    function drawCards(c) { for (let i = cards.length - 1; i >= 0; i--) { const q = cards[i], life = q.rare ? 3.2 : 2, t = g.t - q.t; if (t > life || t < 0) { cards.splice(i, 1); continue; } const u = Math.min(1, t / 0.18), al = Math.min(1, t * 8, (life - t) * 3), sc = calm() ? 1 : 0.8 + 0.2 * (1 - (1 - u) * (1 - u)) + 0.08 * Math.sin(u * Math.PI), f = typeof arcFont !== 'undefined' ? arcFont : 'sans-serif', s1 = '+' + q.n + ' ' + q.name; c.save(); c.font = `800 15px ${f}`; const w1 = c.measureText(s1).width; c.font = `700 11px ${f}`; const w = Math.max(w1, c.measureText(q.sub).width) + 62, h = 42; let x = X.sx(q.x), y = X.sy(q.y) - (calm() ? 0 : Math.min(1, t) * 14); if (x < -30 || x > X.W() + 30 || y < 30 || y > X.H()) { c.restore(); cards.splice(i, 1); continue; } x = Math.max(w / 2 + 6, Math.min(X.W() - w / 2 - 6, x));
        c.translate(x, y); c.scale(sc, sc); c.globalAlpha = al; c.fillStyle = 'rgba(24,18,36,.86)'; c.strokeStyle = q.rare ? '#FFD66B' : 'rgba(255,255,255,.35)'; c.lineWidth = q.rare ? 2.5 : 1.5; c.beginPath(); if (c.roundRect) c.roundRect(-w / 2, -h / 2, w, h, 14); else c.rect(-w / 2, -h / 2, w, h); c.fill(); c.stroke(); const im = picOf(q.k, q.food), ix = -w / 2 + 26; if (im && im.complete && im.naturalWidth) c.drawImage(im, ix - 17, -17, 34, 34); else if (!q.food) try { AF_ECON.icon(c, q.k, ix, 0, 14); } catch (e) {}
        c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = q.rare ? '#FFE9A0' : '#FFFDF8'; c.font = `800 15px ${f}`; c.fillText(s1, -w / 2 + 50, -7); c.fillStyle = '#CFC8E0'; c.font = `700 11px ${f}`; c.fillText(q.sub, -w / 2 + 50, 10); c.restore(); } }
    /* ---- drawing ---- */
    function drawOne(c, q) { const T = X.Tz(), x = X.sx(q.x), y = X.sy(q.y); if (x < -T * 2 || x > X.W() + T * 2 || y < -T * 1.5 || y > X.H() + T * 2.6) return; const has = q.k === 'mouth' ? '' : W.has(q), rare = W.isRare(q.k);
      if (typeof AF_WAYART !== 'undefined' && AF_WAYART && AF_PK.usable()) { if (!AF_WAYART.draw(c, X, q, x, y, { on: !!has, k: has, hit: hit && hit.id === q.id ? g.t - hit.t : 9, rare })) { if (AF_PK.hold(AF_WAYART.keyOf(q, !!has, has))) return; plain(c, q, x, y, T, has); } } else plain(c, q, x, y, T, has);
      if (pick && pick.q === q) { const u = Math.min(1, (g.t - pick.t0) / infoOf(q).t); c.save(); c.strokeStyle = '#CFF59A'; c.lineWidth = Math.max(2, T * 0.07); c.beginPath(); c.arc(x, y - T * (infoOf(q).tall > 1 ? 1.5 : 1.05), T * 0.18, -1.5708, -1.5708 + u * 6.283); c.stroke(); c.restore(); } }
    /* (no WebGL: a leafy round and its fruit) */
    function plain(c, q, x, y, T, has) { if (q.k === 'mouth') { c.fillStyle = '#5E4934'; c.fillRect(x - T, y - T * 1.5, T * 2, T * 1.5); c.fillStyle = '#17141A'; c.fillRect(x - T * 0.6, y - T * 1.1, T * 1.2, T * 1.1); return; } const col = infoOf(q).col; c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(x, y, T * 0.45, T * 0.18, 0, 0, 6.283); c.fill(); c.fillStyle = W.isRare(q.k) ? '#8A6A44' : '#4F8A3C'; c.strokeStyle = '#22301C'; c.lineWidth = 2; c.beginPath(); c.arc(x, y - T * 0.32, T * 0.36, 0, 6.283); c.fill(); c.stroke(); if (has) for (let i = 0; i < 4; i++) { c.fillStyle = col; c.beginPath(); c.arc(x + (i - 1.5) * T * 0.17, y - T * (0.25 + 0.16 * (i % 2)), T * 0.1, 0, 6.283); c.fill(); c.stroke(); } }
    const DRAW = new Map(); const ent = q => { let o = DRAW.get(q.id); if (!o) DRAW.set(q.id, o = { draw(c) { drawOne(c, q); } }); return o; };
    function slow() { near = L.all.filter(q => Math.abs(q.x - me.x) < 34 && Math.abs(q.y - me.y) < 34); mouths = L.mouths.filter(q => Math.abs(q.x - me.x) < 34 && Math.abs(q.y - me.y) < 34); }
    const self = {
      L, stats, take: W.take, _start: start, nearest: () => cur, picking: () => pick, cards,
      /* for the maps: every find, where it stands, whether there is something in it */
      marks: () => { const M2 = self._marks || (self._marks = L.all.map(q => ({ id: q.id, x: q.x, y: q.y, k: q.k, col: infoOf(q).col, rare: W.isRare(q.k), ready: true }))); for (let i = 0; i < M2.length; i++) M2[i].ready = !!W.has(L.all[i]); return M2; },
      start() { W.sweep(); slow(); const hud = made.map && made.map.hud; if (hud && hud.offer) offHud = hud.offer({ id: 'way', kind: 'gather', label: 'Gather', can: () => offerNow() || false, act: () => start(cur) }); },
      update() { cur = null; curD = 9; for (let i = 0; i < near.length; i++) { const q = near[i], d = dist(q); if (d > REACH || !same(q)) continue; const w = d + (W.has(q) ? 0 : 3); if (w < curD) { cur = q; curD = w; } }   /* (a bare one gives way to anything that can be taken: the button is the nearest offer's) */
        const p = pick; if (!p) return; if (me.dead || g.over) return stop('down'); if (me.dodge) return stop('dodge'); if (me.hurtT < p.hurt && p.off < HOLD) { const d = Math.min(STAY, HOLD - p.off); p.t0 += d; p.off += d; } p.hurt = me.hurtT; if (me.ride || me.leap || me.jump) return stop('air'); if (!inReach(p.q)) return stop('reach');
        const t = g.t - p.t0, K = infoOf(p.q), at = [0.05, K.t * 0.55]; while (p.n < 2 && t >= at[p.n]) { tug(p.q, p.n); p.n++; } if (t >= K.t) finish(p.q); },
      slow,
      ents() { const out = []; for (const q of near) if (Math.abs(q.x - me.x) < 16 && Math.abs(q.y - me.y) < 16) out.push([q.y, ent(q)]); for (const q of mouths) out.push([q.y - 0.3, ent(q)]); return out; },
      drawOver(c) { if (cards.length) drawCards(c); },
      key(k, on) { if (k !== 'act' || !on || (made.map && made.map.interact)) return false; return cur ? start(cur) : false; },
      destroy() { if (offHud) { offHud(); offHud = null; } pick = cur = null; near = []; mouths = []; cards.length = 0; body.clear(); DRAW.clear(); IMG.clear(); },
    };
    return self;
  });
})();
