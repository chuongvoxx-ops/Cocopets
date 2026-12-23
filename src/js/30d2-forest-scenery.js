/* ---------- (FA-flora) AF_SCENERY: where the Ancient Forest's trees and plants stand, and how they are laid down ----------
   The models are AF_FLORA's (30d6). This file decides, from the baked ground alone (AF.terrain), what grows on every tile, and draws it:
     THE WOOD (solid tiles): a dark floor with mist, undergrowth in it, trees at three heights standing in rows whose fronts show trunks and
       roots, thinning into glades and thickening into walls by a slow noise; every tree throws its shadow on what stands behind and beside it.
       Painted ONCE into the engine's ground chunks (paint(): 30d's chunk painter calls it last), so a frame pays nothing for it.
     THE EDGE: roots, ferns, great leaves, shrubs, moss and stones along every solid tile that touches open ground, never a leaf further
       over it than OVER tiles; a tree is never planted where its crown would reach over ground north of it.
     THE LIVING PART (drawGround): the tallest crowns, raised over the wood (they slide a little faster than the ground as the camera goes:
       that is what makes the depth) and swayed by one slow wave of wind; grasses and flowers on the open ground that bend from the pet and
       from whatever runs by; leaves and petals in the air. The landmark trees of a district stand in ents() and thin out while the pet is
       behind them. Whatever lives over open ground fades where an enemy's warning lies.
   Seeded by the tile, never by chance: the same tree stands in the same place on every visit and in every chunk that shows a part of it.
   make(X, T) -> { paint, drawGround, ents, update, rustle, preload, destroy, stats }. ---------- */
var AF_SCENERY = (() => {
  const F = typeof AF_FLORA !== 'undefined' ? AF_FLORA : null; if (!F) return null;
  const GY = 0.72, ZK = 0.695, OVER = 0.42, RISE = 0.45, SLIDE = 0.45, PAR = 0.06, TAU = Math.PI * 2, cl = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, u) => a + (b - a) * u;
  const hsh = (x, y, n) => { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(n, 1274126177)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
  const nz = (x, y, n) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return lerp(lerp(hsh(i, j, n), hsh(i + 1, j, n), a), lerp(hsh(i, j + 1, n), hsh(i + 1, j + 1, n), a), b); };
  const mkc = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };

  /* ======================= pictures ======================= */
  /* the box a mesh fills in the picture (tiles, its foot at 0, 0) */
  function bounds(m) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let i = 0; i < m.P.length; i += 3) { const x = m.P[i], y = m.P[i + 1] * GY - m.P[i + 2] * ZK; if (x < a) a = x; if (x > c) c = x; if (y < b) b = y; if (y > d) d = y; } return [a - 0.04, b - 0.04, c + 0.04, d + 0.04]; }
  const API = { bake: null, bounds, GY, ZK, RISE, SLIDE };   /* bake(mesh, px a tile, box) -> canvas: the art kit's (set by link()); null: the painted fallback */
  /* no GPU: the same triangles, back to front, each filled with one colour worked out from its material */
  const HUE = [[40, '#1f5c2a', '#77a83a'], [41, '#33691f', '#a0bf44'], [42, '#2f6b43', '#8fb86a'], [43, '#4c8078', '#c2e0b6'], [44, '#1d6428', '#6bb340'], [45, '#33701f', '#a4c145'], [46, '#2b7323', '#86c23a'], [47, '#20543a', '#6b9958'], [48, '#357039', '#9ec26c'], [49, '#336b1e', '#90b836'], [50, '#0c2a17', '#1a4520'], [51, '#3f7427', '#d0663f'], [52, '#66451f', '#bc8f4d'], [53, '#6b8560', '#c2d19a'], [54, '#356b1a', '#a0bd3a'], [55, '#5b8058', '#bccc95'], [56, '#42751f', '#a8c247'], [57, '#426b33', '#a3b257'], [58, '#20733c', '#73b857'], [60, '#51391f', '#b28c5e'], [61, '#6b5b46', '#ccba94'], [62, '#75593b', '#d6b57f'], [63, '#573220', '#b77f5b'], [64, '#6b4a2b', '#dbab6b'], [65, '#704c33', '#d1a370'], [66, '#bc8c51', '#f4d18e'], [67, '#806651', '#e0c79e'], [68, '#e06b0c', '#ffcc4c'], [69, '#5b5e5b', '#bcbcad'], [70, '#3d6619', '#99b738'], [75, '#d9ded0', '#ffffff'], [76, '#e07aa2', '#ffd6e0'], [77, '#c02a34', '#f08060'], [78, '#e8a030', '#ffe07a'], [79, '#5f58c4', '#cfccff'], [80, '#d89a28', '#ffe88a'], [81, '#8a4a2c', '#e6b070'], [82, '#36b8a4', '#c8fff0'], [83, '#b8a888', '#fff4d8'], [84, '#c86a18', '#ffd070'], [85, '#5a3e22', '#c69a60'], [86, '#5a2060', '#d090d0'], [87, '#5a5220', '#c4b660'], [88, '#6cc0bc', '#ffffff'], [89, '#c8ae98', '#fff4e2']].reduce((o, q) => { const x = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16)); o[q[0]] = [x(q[1]), x(q[2])]; return o; }, {});
  function flat(m, S, b) { const cv = mkc((b[2] - b[0]) * S, (b[3] - b[1]) * S), c = cv.getContext('2d'), n = m.I.length / 3, P = m.P, N = m.N, A = m.A, I = m.I, L = F.SUN, D = new Float32Array(n), O = new Array(n); for (let i = 0; i < n; i++) { const a = I[i * 3] * 3, q = I[i * 3 + 1] * 3, r = I[i * 3 + 2] * 3; D[i] = (P[a + 1] + P[q + 1] + P[r + 1]) * ZK + (P[a + 2] + P[q + 2] + P[r + 2]) * GY; O[i] = i; } O.sort((x, y) => D[x] - D[y]);
    c.setTransform(S, 0, 0, S, -b[0] * S, -b[1] * S); c.lineWidth = 0.8 / S; for (const i of O) { const a = I[i * 3] * 3, q = I[i * 3 + 1] * 3, r = I[i * 3 + 2] * 3, h = HUE[Math.floor(A[a])] || HUE[40]; let nl = Math.abs(N[a] * L[0] + N[a + 1] * L[1] + N[a + 2] * L[2]); const w = cl((nl * 0.5 + 0.5) * (0.25 + 0.75 * Math.floor(A[a + 2]) / 31), 0, 1), k = w < 0.35 ? 0.35 + w : 0.7 + w * 0.3, col = [0, 1, 2].map(j => Math.round(lerp(h[0][j], h[1][j], cl(w * 1.5 - 0.45, 0, 1)) * k)); c.fillStyle = c.strokeStyle = 'rgb(' + col + ')'; c.beginPath(); for (const v of [a, q, r]) { const X = P[v], Y = P[v + 1] * GY - P[v + 2] * ZK; v === a ? c.moveTo(X, Y) : c.lineTo(X, Y); } c.closePath(); c.fill(); c.stroke(); }
    return cv; }
  /* one species' picture: { cv, x, y, w0, h0 (its place in the kit's sheet or its own canvas), sil (its silhouette, a third the size: shadow and shade), S, b } */
  const gpu = () => { try { return typeof AF_ART !== 'undefined' && AF_ART.usable(); } catch (e) { return false; } };
  /* a stand-in while the real picture is on its way: a mass of leaf in the plant's own colours (a third of a millisecond) */
  function plain(k, b, S) { const cv = mkc((b[2] - b[0]) * S, (b[3] - b[1]) * S), c = cv.getContext('2d'), h = F.SP[k].h, m = { coco: 45, fanpalm: 45, pine: 47, dune: 55, grape: 42, cloud: 43, beardtree: 43, elder: 54, spray: 54, giant: 41, kapok: 41, mossrock: 69, log: 60, stump: 60, rootmat: 64 }[k] || 40, H = HUE[m], tree = h > 1.4, col = (i, a) => 'rgba(' + H[i].map(v => Math.round(v * (i ? 0.85 : 0.75))) + ',' + a + ')'; c.setTransform(S, 0, 0, S, -b[0] * S, -b[1] * S);
    if (tree) { c.strokeStyle = '#4a3826'; c.lineWidth = 0.3; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, b[1] * 0.6); c.stroke(); } const cy = tree ? b[1] * 0.68 : b[1] * 0.45, rx = (b[2] - b[0]) * 0.36, ry = -b[1] * (tree ? 0.24 : 0.42);
    for (let i = 0; i < 26; i++) { const a = i * 2.4, q = Math.sqrt(i / 26), x = Math.cos(a) * rx * q, y = cy + Math.sin(a) * ry * q; c.fillStyle = col(i % 3 && Math.sin(a) < 0.3 ? 1 : 0, 0.9); c.beginPath(); c.ellipse(x, y, rx * 0.34, ry * 0.34, a, 0, TAU); c.fill(); } return cv; }
  /* how wide and tall a plant's picture is, column by column (a quarter tile each): what it may cover is decided by this, not by a guess */
  function profile(m) { const n = Math.ceil(12 / 0.25), t = new Float32Array(n).fill(1e9), u = new Float32Array(n).fill(-1e9), P = m.P, I = m.I, X = i => P[i * 3], Y = i => P[i * 3 + 1] * GY - P[i * 3 + 2] * ZK, put = (x, y) => { const q = Math.floor((x + 6) * 4); if (q >= 0 && q < n) { if (y < t[q]) t[q] = y; if (y > u[q]) u[q] = y; } };
    for (let i = 0; i < I.length; i += 3) for (let e = 0; e < 3; e++) { const a = I[i + e], b = I[i + (e + 1) % 3], x0 = X(a), y0 = Y(a), x1 = X(b), y1 = Y(b), k = Math.max(1, Math.ceil(Math.abs(x1 - x0) * 8)); for (let j = 0; j < k; j++) put(x0 + (x1 - x0) * j / k, y0 + (y1 - y0) * j / k); }
    const o = []; for (let q = 0; q < n; q++) if (t[q] < 1e8) o.push([(q + 0.5) / 4 - 6, t[q], u[q]]); return o; }
  const BOX = new Map(), shape = (k, v) => { const q = k + v; let o = BOX.get(q); if (!o) { const m = F.mesh(k, v); BOX.set(q, o = { b: bounds(m), p: profile(m) }); } return o; };

  /* THE PICTURES. A plant is asked for by name; get() answers at once: the picture, or its stand-in with `plain` set while the kit paints it (one at a
     time, the nearest need first, a pause between two: feed()). Each band's plants are a set of their own (the kit's owner 'flora0'..'flora2', the
     shared undergrowth 'flora3'): a set nobody within REACH needs is let go whole. RES is the most pixels a tile ever gets. */
  const RES = 80, REACH = 40, setOf = k => { const s = F.SP[k]; return s.set != null ? s.set : 'slh'.indexOf(s.band) < 0 ? 3 : 'slh'.indexOf(s.band); };
  function makePics(stats, onReady) {
    const M = new Map(), want = []; let own = 0, sils = 0, wait = 0, low = false; const size = c => c.width * c.height * 4;
    const drop = (p, key) => { if (p.sil) { sils -= size(p.sil); p.sil.width = p.sil.height = 1; } if (p.key) AF_ART.drop(p.key); if (p.own) { own -= size(p.own); p.own.width = p.own.height = 1; } M.delete(key); };
    const silOf = p => { const s = mkc(p.w0 / 3 + 6, p.h0 / 3 + 6), g = s.getContext('2d'); g.globalAlpha = 0.25; for (const [x, y] of [[2, 2], [4, 2], [2, 4], [4, 4], [3, 3]]) g.drawImage(p.cv, p.x, p.y, p.w0, p.h0, x, y, p.w0 / 3, p.h0 / 3); g.globalAlpha = 1; g.globalCompositeOperation = 'source-in'; g.fillStyle = '#04120F'; g.fillRect(0, 0, s.width, s.height); return s; };
    const fill = (p, cv, x, y, w, h, b) => { if (p.sil) { sils -= size(p.sil); p.sil.width = 1; } p.cv = cv; p.x = x; p.y = y; p.w0 = w; p.h0 = h; p.b = b; p.w = b[2] - b[0]; p.h = b[3] - b[1]; p.sil = silOf(p); sils += size(p.sil); };
    function rec(k, v, S) { S = Math.min(RES, S) * (low ? 0.5 : 1); const key = k + v; let p = M.get(key); if (p && Math.abs(p.S / S - 1) < 0.12) return p; const was = p; if (was) drop(was, key); p = { k, v, S, set: setOf(k), plain: true, asked: false }; M.set(key, p); want.push(p); stats.pics = M.size; return p; }
    function get(k, v, S) { const p = rec(k, v, S); if (!p.cv) { const b = shape(k, v).b, cv = plain(k, b, p.S * 0.5); p.own = cv; own += size(cv); fill(p, cv, 0, 0, cv.width, cv.height, b); stats.plains++; } return p; }
    /* paint one; true when it is done (never twice) */
    function make(p, now) { const key = p.k + p.v, t0 = performance.now(); if (M.get(key) !== p || !p.plain) return true; let r = null;
      if (gpu() && !p.bad) { const id = 'flora' + p.set + ':' + key; if (now) AF_ART.ready('flora', true); if (!p.asked) { shape(p.k, p.v); p.pic = AF_ART.bake(id, () => F.kit(p.k, p.v), { now: !!now, shadow: 0, px: p.S, h: F.SP[p.k].h, ink: 0.55, light: 'lower' }); p.asked = true; p.key = id; }
        if (!p.pic.ready) { if (p.pic.bad) { p.bad = 1; stats.err = AF_ART.S.why; AF_ART.drop(id); p.key = null; } stats.bakeMs += performance.now() - t0; return false; } r = p.pic.fr[0]; }
      const old = p.own; if (r) fill(p, r.cv, r.x, r.y, r.w, r.h, [-r.ax / p.S, -r.ay / p.S, (r.w - r.ax) / p.S, (r.h - r.ay) / p.S]); else { const b = shape(p.k, p.v).b, cv = flat(F.mesh(p.k, p.v), p.S, b); fill(p, cv, 0, 0, cv.width, cv.height, b); p.own = cv; own += size(cv); stats.flat++; }
      if (old) { own -= size(old); old.width = old.height = 1; if (p.own === old) p.own = null; } p.plain = false; p.pic = null; F.drop(p.k, p.v); stats.bakeMs += performance.now() - t0; stats.baked++; if (onReady) onReady(p); return true; }
    /* a frame's share of the work: the picture in hand, or the next one after a pause of two frames */
    function feed(dt) { if (!want.length || (wait -= 1) > 0) return 0; const p = want[0]; if (make(p, false)) { want.shift(); wait = 3; } return want.length; }
    function bytes() { let s = own + sils; if (typeof AF_ART !== 'undefined') { const by = AF_ART.mem().by; for (const k in by) if (k.startsWith('flora')) s += by[k]; } if (s > stats.peak) stats.peak = s; return s; }
    /* keep only the sets named */
    function keep(sets) { const gone = new Set(); for (const [k, p] of [...M]) if (!sets.has(p.set)) { gone.add(p.set); drop(p, k); } for (let i = want.length - 1; i >= 0; i--) if (!sets.has(want[i].set)) want.splice(i, 1); for (const s of gone) if (typeof AF_ART !== 'undefined') AF_ART.free('flora' + s); stats.pics = M.size; }
    return { get, rec, make, feed, keep, bytes, want, all: M, setLow: v => { low = v; }, free() { keep(new Set()); want.length = 0; stats.pics = 0; } }; }

  /* ======================= what grows where ======================= */
  /* per band: trees by height (tall, middle, low) and the undergrowth, [name, weight] */
  const KIT = [
    { floor: ['#5a6a45', '#3a4a33'], mist: '#96cdbe', tall: [['coco', 5], ['pine', 3]], mid: [['fanpalm', 3], ['pandan', 3], ['grape', 3], ['pine', 1]], low: [['dune', 4], ['grape', 2], ['bush', 1], ['fanpalm', 1]], under: [['dune', 5], ['tuft', 5], ['fern', 1], ['bush', 2], ['mossrock', 2], ['taro', 1], ['log', 1]], water: 'pandan' },
    { floor: ['#12352a', '#0a201b'], mist: '#5faa8c', tall: [['fig', 4], ['giant', 4], ['kapok', 3]], mid: [['tfern', 4], ['banana', 2], ['giant', 1], ['mang', 1]], low: [['bush', 3], ['tfern', 2], ['banana', 2], ['taro', 2]], under: [['fern', 6], ['taro', 5], ['bush', 3], ['rootmat', 3], ['shroom', 2], ['mossrock', 2], ['log', 1], ['stump', 1]], water: 'mang' },
    { floor: ['#2b5a4c', '#173a35'], mist: '#afe1d2', tall: [['elder', 5], ['cloud', 3]], mid: [['spray', 4], ['cloud', 3], ['beardtree', 2]], low: [['bromtree', 3], ['spray', 2], ['bush', 2]], under: [['fern', 5], ['bush', 3], ['taro', 2], ['rootmat', 3], ['shroom', 1], ['mossrock', 1], ['log', 1]], water: 'beardtree' }];
  const pick = (L, r) => { let s = 0; for (const q of L) s += q[1]; r *= s; for (const q of L) { r -= q[1]; if (r <= 0) return q[0]; } return L[0][0]; };
  function fields(T) { if (T._scn) return T._scn; const { MW, MH, K } = T, N = MW * MH, D = new Uint8Array(N), U = new Uint8Array(N), W = new Uint8Array(N);   /* D how deep in the wood (tiles x 4, cap 60); U how many solid tiles stand north of it (itself counted); W the same depth on open ground */
    const prop = new Uint8Array(N); for (const q of T.raw.props) for (let i = 0; i < q[3]; i++) prop[Math.floor(q[2]) * MW + Math.floor(q[1]) + i] = 1;
    const sol = i => K[i] === 0 && !prop[i], pass = (A, on) => { for (let i = 0; i < N; i++) A[i] = on(i) ? 60 : 0; const mn = (i, j, d) => { const v = A[j] + d; if (v < A[i]) A[i] = v; }; for (let y = 1; y < MH; y++) for (let x = 1; x < MW - 1; x++) { const i = y * MW + x; if (!A[i]) continue; mn(i, i - 1, 4); mn(i, i - MW, 4); mn(i, i - MW - 1, 6); mn(i, i - MW + 1, 6); } for (let y = MH - 2; y >= 0; y--) for (let x = MW - 2; x > 0; x--) { const i = y * MW + x; if (!A[i]) continue; mn(i, i + 1, 4); mn(i, i + MW, 4); mn(i, i + MW + 1, 6); mn(i, i + MW - 1, 6); } };
    pass(D, sol); pass(W, i => !sol(i)); for (let i = 0; i < N; i++) U[i] = sol(i) ? Math.min(40, (i >= MW ? U[i - MW] : 20) + 1) : 0;
    return (T._scn = { D, U, W, prop }); }

  function make(X, T) {
    const { MW, MH, SW, K, WK, secD, bandOf } = T, { D, U, W, prop } = fields(T), stats = { pics: 0, bytes: 0, bakeMs: 0, flat: 0, plains: 0, baked: 0, peak: 0, paints: 0, paintMs: 0, plants: 0, live: 0, tall: 0, err: '' }, PX = makePics(stats, null);
    const at = (x, y) => (x < 0 || y < 0 || x >= MW || y >= MH ? 0 : K[y * MW + x]), dep = (x, y) => { x = Math.floor(x); y = Math.floor(y); return x < 0 || y < 0 || x >= MW || y >= MH ? 12 : D[y * MW + x] / 4; }, upT = (x, y) => { x = Math.floor(x); y = Math.floor(y); return x < 0 || y < 0 || x >= MW || y >= MH ? 20 : U[y * MW + x]; };
    const dis = (x, y) => secD[cl(Math.floor(y / 16), 0, T.SH - 1) * SW + cl(Math.floor(x / 16), 0, SW - 1)] || 1;
    const solid = (x, y) => { x = Math.floor(x); y = Math.floor(y); return x < 0 || y < 0 || x >= MW || y >= MH || (K[y * MW + x] === 0 && !prop[y * MW + x]); };
    const seaNear = (x, y) => { for (const [a, b] of [[2, 0], [-2, 0], [0, 2], [0, -2], [1, 1], [-1, 1]]) if (at(Math.floor(x + a), Math.floor(y + b)) === 7) return true; return false; };
    const thin = (x, y) => !!(T.V && T.V[Math.floor(y) * MW + Math.floor(x)]);   /* (where the far view shows through the wood: nothing is rooted) */
    /* THE COVER RULE. A point of a plant's picture may lie on the wood; over water or open air no more than a tile from it; over ground one can stand on
       (any floor) no more than OVER from it. Every plant with its foot in the wood passes this, column by column, or it is not planted */
    const deck = T.patSec ? (x, y) => { if (!T.patSec[(y >> 4) * SW + (x >> 4)]) return false; for (const p of T.pats) { const a = x - p.x, b = y - p.y; if (a >= 0 && b >= 0 && a < p.w && b < p.h && p.hq[b * p.w + a] >= 0) return true; } return false; } : () => false;
    function okPt(x, y, hang) { const tx = Math.floor(x), ty = Math.floor(y); if (tx < 0 || ty < 0 || tx >= MW || ty >= MH) return true; const i = ty * MW + tx, dk = deck(tx, ty); if (K[i] === 0 && !prop[i] && !dk) return true; if (hang && K[i] >= 7 && !dk) return true; const lim = K[i] >= 7 && !dk ? 1 : OVER - 0.05, u = x - tx, v = y - ty;
      for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { if (!a && !b) continue; const dx = a < 0 ? u : a > 0 ? 1 - u : 0, dy = b < 0 ? v : b > 0 ? 1 - v : 0; if (dx * dx + dy * dy <= lim * lim && solid(tx + a, ty + b) && !deck(tx + a, ty + b)) return true; } return false; }
    function clear(k, v, s, f, x, y) { const p = shape(k, v).p, hg = k === 'vinefall'; for (let i = 0; i < p.length; i++) { const c = p[i], a = y + c[1] * s, b = y + c[2] * s; for (const e of [-0.125, 0.125]) { const X0 = x + (c[0] + e) * s * f; for (let q = a; q < b; q += 0.2) if (!okPt(X0, q, hg)) return false; if (!okPt(X0, b, hg)) return false; } } return true; }
    /* a raised crown is drawn RISE higher and slides up to SLIDE either way with the camera: in every place it can be, it keeps the same rule */
    const raised = (k, v, s, f, x, y) => { for (const a of [-SLIDE, SLIDE]) for (const b of [-SLIDE, SLIDE]) if (!clear(k, v, s, f, x + a, y - RISE + b)) return false; return true; };
    const box = (k, v) => shape(k, v).b;
    /* ---- the plants whose foot is in block (bx, by) of 8 x 8 tiles ---- */
    const BL = new Map();
    function block(bx, by) { const key = by * 4096 + bx; let L = BL.get(key); if (L) return L; L = []; const x0 = bx * 8, y0 = by * 8;
      const put = (k, x, y, s, f, o) => { const v = Math.floor(hsh(Math.round(x * 64), Math.round(y * 64), 5) * F.SP[k].n); f = f ? -1 : 1; for (const q of [1, 0.78, 0.6]) if (clear(k, v, s * q, f, x, y)) { L.push(Object.assign({ k, v, x, y, s: s * q, f, z: 0 }, o)); return true; } return false; };
      /* 1. trees: a jittered lattice (rows 1.35 tiles apart, a row's trees 2.1), tall where the wood is deep and thick */
      const CX = 2.1, CY = 1.35; for (let j = Math.floor(y0 / CY); j <= Math.floor((y0 + 8) / CY); j++) for (let i = Math.floor(x0 / CX) - 1; i <= Math.floor((x0 + 8) / CX); i++) { const r1 = hsh(i, j, 21), r2 = hsh(i, j, 22), r3 = hsh(i, j, 23), r4 = hsh(i, j, 24), x = (i + 0.5 * (j & 1) + 0.18 + r1 * 0.64) * CX, y = (j + 0.15 + r2 * 0.7) * CY; if (x < x0 || x >= x0 + 8 || y < y0 || y >= y0 + 8 || x < 1 || y < 1 || x >= MW - 1 || y >= MH - 1) continue; const d = dep(x, y); if (d < 0.9 || thin(x, y) || !solid(x, y + 0.45) || deck(Math.floor(x), Math.floor(y))) continue;
        const B = KIT[bandOf[dis(x, y)]], den = nz(x / 7, y / 6, 31), sp = (nz(x / 8 + 50, y / 8, 32) * 1.7 + r3 * 0.55) % 1, glade = den < 0.27; let done = false;
        if (glade && r4 > 0.25) continue;
        const wat = seaNear(x, y), tiers = den > 0.36 || d < 2.5 ? [['tall', 0.92 + r4 * 0.24], ['tall', 0.76], ['mid', 0.92 + r4 * 0.22], ['low', 0.95]] : [['mid', 0.9 + r4 * 0.25], ['low', 1]];
        for (const [t, s] of tiers) { const k = wat && B.water && r4 < 0.6 ? B.water : pick(B[t], sp), v = Math.floor(hsh(Math.round(x * 64), Math.round(y * 64), 5) * F.SP[k].n); const f = r1 < 0.5 ? -1 : 1; if (!clear(k, v, s, f, x, y)) continue; const lift = t === 'tall' && d > 3.6 && r4 > 0.72 && den > 0.4 && raised(k, v, s, f, x, y) ? 1 : 0; L.push({ k, v, x, y, s, f, z: lift, dd: hsh(Math.round(x * 64), Math.round(y * 64), 6), t: t === 'tall' ? 2 : t === 'mid' ? 1 : 0, sh: 1 }); done = true; break; }
        if (!done && d > 0.9) { put(pick(B.low, r3), x, y, 0.7, r1 < 0.5, { t: 0, sh: 1 }); } }
      /* 2. the wood's own undergrowth, seen in its gaps, and 3. the edge, tile by tile */
      for (let y = y0; y < y0 + 8; y++) for (let x = x0; x < x0 + 8; x++) { if (x < 1 || y < 1 || x >= MW - 1 || y >= MH - 1) continue; const kk = K[y * MW + x], r1 = hsh(x, y, 41), r2 = hsh(x, y, 42), r3 = hsh(x, y, 43), r4 = hsh(x, y, 44), dd = dis(x, y), bn = bandOf[dd], B = KIT[bn];
        if (deck(x, y) || thin(x, y)) continue; if (kk === 0 && !prop[y * MW + x]) { const d = D[y * MW + x] / 4;
          const n = solid(x, y - 1), s = solid(x, y + 1), w = solid(x - 1, y), e = solid(x + 1, y), edge = d <= 1.01 || !n || !s || !w || !e;
          if (edge) { const pch = nz(x / 3.2, y / 3.2, 51), kind = pch < 0.16 ? F.FLW[dd] : pick(B.under, (pch * 1.6 + r3 * 0.5) % 1), sk = F.SP[kind], sc = (0.72 + r4 * 0.34) * (sk.r > 1 ? 0.8 : 1);
            /* its foot: back from the side the open ground is on, so that the leaves and not the plant hang over */
            const in2 = Math.max(0.1, sk.r * sc - OVER), fx = x + (!w && !e ? 0.5 : !w ? cl(in2 + r1 * 0.2, 0.2, 0.95) : !e ? 1 - cl(in2 + r1 * 0.2, 0.2, 0.95) : 0.15 + r1 * 0.7), fy = y + (!s ? 0.52 + r2 * 0.26 : !n ? 0.88 : 0.35 + r2 * 0.5);
            if (!put(kind, fx, fy, sc, r1 < 0.5, { e: 1 }) && !put(bn ? 'fern' : 'dune', fx, y + 0.9, 0.62, r1 < 0.5, { e: 1 })) put('tuft', x + 0.5, y + 0.92, 0.6, r1 < 0.5, { e: 1 });
            if (r4 > 0.45) put(r2 < 0.5 ? 'tuft' : bn === 0 ? 'dune' : 'fern', x + 0.15 + r3 * 0.7, y + (s ? 0.6 + r1 * 0.35 : 0.72 + r1 * 0.2), 0.5 + r2 * 0.25, r3 < 0.5, { e: 1 });
            if (!s && bn && r2 > 0.55) put('rootmat', x + r1, y + 0.45, 0.75 + r3 * 0.3, r4 < 0.5, { e: 1 }); }
          else if (r1 < 0.62) put(pick(B.under, r3), x + r2, y + r4, 0.8 + r3 * 0.35, r4 < 0.5, { dk: 1 });
          if (at(x, y + 1) === 8 && r2 < 0.55) put('vinefall', x + 0.5 + (r1 - 0.5) * 0.4, y + 0.95, 0.85 + r3 * 0.4, r1 < 0.5, { e: 1 }); }
        else if (WK[kk]) { const w = W[y * MW + x] / 4;   /* open ground: tufts and flowers near its edge, a few further in; none in an arena, few on a path */
          if (at(x, y + 1) === 8 && r2 < 0.5) put('vinefall', x + 0.5 + (r1 - 0.5) * 0.4, y + 1.04, 0.8 + r3 * 0.35, r1 < 0.5, { e: 1 });
          const p = kk === 3 ? (w <= 1.6 ? 0.16 : 0) : kk === 4 || kk === 5 ? (w <= 1.1 ? 0.22 : 0.015) : w <= 1.6 ? 0.34 : 0.05 * (nz(x / 4, y / 4, 61) > 0.55 ? 2.2 : 0.4);
          if (kk !== 6 && r1 < p) { const fl = r2 < 0.24; L.push({ k: fl ? F.FLW[dd] : 'tuft', v: Math.floor(r3 * (fl ? 2 : 3)) + (bn === 0 && !fl && r4 < 0.6 ? 3 - Math.floor(r3 * 3) : 0), x: x + 0.2 + r3 * 0.6, y: y + 0.35 + r4 * 0.5, s: fl ? 0.62 + r4 * 0.2 : 0.62 + r4 * 0.4, f: r4 < 0.5 ? -1 : 1, z: 0, g: 1 }); } } }
      L.sort((a, b) => a.y - b.y); if (BL.size > 400) BL.clear(); BL.set(key, L); stats.plants += L.length; return L; }

    /* ---- paint one chunk's share of it (c is in tile px, the whole map's place) ---- */
    function lay(c, q, P, TS) { const w = P.w * TS * q.s, h = P.h * TS * q.s, X0 = q.x * TS, Y0 = q.y * TS; if (q.f < 0) { c.save(); c.translate(X0, 0); c.scale(-1, 1); c.drawImage(P.cv, P.x, P.y, P.w0, P.h0, P.b[0] * TS * q.s, Y0 + P.b[1] * TS * q.s, w, h); c.restore(); } else c.drawImage(P.cv, P.x, P.y, P.w0, P.h0, X0 + P.b[0] * TS * q.s, Y0 + P.b[1] * TS * q.s, w, h); }
    function shade(c, q, P, TS, dx, dy, a) { const w = P.w * TS * q.s, h = P.h * TS * q.s, X0 = (q.x + dx) * TS, Y0 = (q.y + dy) * TS, e = 9 / P.S * TS * q.s; c.globalAlpha = a; if (q.f < 0) { c.save(); c.translate(X0, 0); c.scale(-1, 1); c.drawImage(P.sil, P.b[0] * TS * q.s - e, Y0 + P.b[1] * TS * q.s - e, w + e * 2, h + e * 2); c.restore(); } else c.drawImage(P.sil, X0 + P.b[0] * TS * q.s - e, Y0 + P.b[1] * TS * q.s - e, w + e * 2, h + e * 2); c.globalAlpha = 1; }
    const BB = new Map(), blob = col => { let b = BB.get(col); if (!b) { b = mkc(64, 64); const g = b.getContext('2d'), q = [1, 3, 5].map(i => parseInt(col.substr(i, 2), 16)).join(','), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(' + q + ',1)'); gr.addColorStop(0.42, 'rgba(' + q + ',.92)'); gr.addColorStop(0.72, 'rgba(' + q + ',.34)'); gr.addColorStop(1, 'rgba(' + q + ',0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); BB.set(col, b); } return b; };
    const foot = (c, x, y, r, a, TS) => { c.fillStyle = 'rgba(4,16,12,' + a + ')'; c.beginPath(); c.ellipse(x * TS, y * TS, r * TS, r * 0.45 * TS, 0, 0, TAU); c.fill(); };
    function paint(c, cx, cy, TS, k, bare) { let whole = true; const t0 = performance.now(), S = TS * k * 1.05, E1 = TS > 4 ? 0.5 : 0.02, x0 = cx * 8, y0 = cy * 8, x1 = x0 + 8, y1 = y0 + 8;
      /* the wood's floor: dark, its outline rounded off the tiles, mist lying in its glades */
      if (!bare) for (let y = y0 - 1; y <= y1; y++) for (let x = x0 - 1; x <= x1; x++) { if (!solid(x, y)) continue; const B = KIT[bandOf[dis(x, y)]]; if (dep(x, y) > 1.6) { c.fillStyle = B.floor[1]; c.fillRect(x * TS - E1, y * TS - E1, TS + E1 * 2, TS + E1 * 2); } }
      if (!bare) for (let y = y0 - 2; y <= y1 + 1; y++) for (let x = x0 - 2; x <= x1 + 1; x++) { if (!solid(x, y) || dep(x, y) > 2.6) continue; const r = (0.86 + hsh(x, y, 71) * 0.22) * TS; c.drawImage(blob(KIT[bandOf[dis(x, y)]].floor[1]), (x + 0.5 + (hsh(x, y, 74) - 0.5) * 0.3) * TS - r, (y + 0.42) * TS - r, r * 2, r * 2); }
      for (let y = y0 - 2; y <= y1 + 1; y++) for (let x = x0 - 2; x <= x1 + 1; x++) { if (!solid(x, y) || dep(x, y) < 1.2) continue; const B = KIT[bandOf[dis(x, y)]], r = hsh(x, y, 72), m = 1 - nz(x / 7, y / 6, 31) * 1.7; c.globalAlpha = 0.5; c.fillStyle = B.floor[0]; c.beginPath(); c.ellipse((x + r) * TS, (y + hsh(x, y, 73)) * TS, TS * (0.8 + r * 0.7), TS * 0.5, 0, 0, TAU); c.fill(); if (m > 0.05) { c.globalAlpha = m * 0.20; c.drawImage(blob(B.mist), (x - 1.2) * TS, (y - 1.2) * TS, TS * 3.4, TS * 3.4); } } c.globalAlpha = 1;
      const L = []; for (let by = cy - 1; by <= cy + 1; by++) for (let bx = cx - 1; bx <= cx + 1; bx++) if (bx >= 0 && by >= 0) for (const q of block(bx, by)) { if (q.g) continue; const b = box(q.k, q.v), s = q.s, rx = Math.max(-b[0], b[2]) * s + 0.8; if (q.x + rx < x0 || q.x - rx > x1 || q.y + b[1] * s - 0.3 > y1 || q.y + b[3] * s + 0.8 < y0) continue; L.push(q); } L.sort((a, b) => a.y - b.y || a.x - b.x);
      for (const q of L) { const P = PX.get(q.k, q.v, S); if (P.plain) whole = false;
        if (q.z && !flatLand()) { shade(c, q, P, TS, 0.55, 0.35, 0.5); continue; }   /* (a raised crown: only its shadow lies here; drawGround draws it) */
        if (q.sh) { shade(c, q, P, TS, 0.5, 0.26, 0.55); foot(c, q.x, q.y + 0.05, 0.55 * q.s, 0.4, TS); } else if (q.e) { shade(c, q, P, TS, 0.12, 0.10, 0.34); }
        lay(c, q, P, TS); const dk = q.dk ? 0.42 : q.sh ? [0.30, 0.16, 0][q.t || 0] + (q.dd > 0.62 ? (q.dd - 0.62) * 0.75 : 0) : 0; if (dk) shade(c, q, P, TS, 0, 0, dk); }
      stats.paints++; stats.paintMs += performance.now() - t0; return whole; }

    /* ======================= the living part ======================= */
    const low = () => !!(typeof st !== 'undefined' && st && st.lowFx), calm = () => typeof reduceMotion !== 'undefined' && !!reduceMotion, flatLand = low;
    const me = X.me, g = X.g; let t = 0, lastS = 0, need = '', slow = 0, half = false, waitStale = false; const leaves = [], who = [], LAST = new WeakMap();
    const sharp = () => X.TS() * Math.min(1.5, Math.max(1, X.SK ? X.SK() / (g.zoom || 1) : 1.5)) * 1.05;
    /* every picture a band can ask for, the commonest first */
    const LISTS = {}; function names(set, d) { const id = set + '|' + d; if (LISTS[id]) return LISTS[id]; const N = new Set(); if (set < 3) { const B = KIT[set]; for (const q of ['tall', 'mid', 'low', 'under']) for (const e of B[q]) N.add(e[0]); if (B.water) N.add(B.water); } for (const k of ['tuft', 'vinefall', 'fern', 'rootmat', F.FLW[d]]) if (k) N.add(k); const out = []; for (const k of N) for (let v = 0; v < F.SP[k].n; v++) out.push([k, v]); return (LISTS[id] = out); }
    /* the bands and districts within REACH of the pet: what they need is asked for (nearest first), the rest let go */
    function plan() { const x = me.x, y = me.y, S = sharp(), seen = new Map(); for (const r of [0, REACH * 0.5, REACH]) for (let i = 0; i < (r ? 8 : 1); i++) { const a = i / 8 * TAU, d = dis(x + Math.cos(a) * r, y + Math.sin(a) * r); if (!seen.has(d)) seen.set(d, r); }
      const key = [...seen.keys()].join() + '|' + Math.round(S) + low(); if (key === need) return; need = key; if (low() !== half) { half = low(); PX.setLow(half); } const sets = new Set([3]); for (const d of seen.keys()) sets.add(bandOf[d]); PX.keep(sets); for (const d of seen.keys()) for (const [k, v] of names(bandOf[d], d)) PX.rec(k, v, S); }
    /* is a place under an enemy's warning (its own reach and a margin) */
    function warned(x, y, r) { const Z = X.zones; if (Z) for (let i = 0; i < Z.length; i++) { const z = Z[i]; if (z.own === 'pet' || (z.kind !== 'warn' && z.own !== 'enemy')) continue; const R = Math.max(z.r || 0, z.len || 0, z.w || 0, 0.6) + r; if ((x - z.x) * (x - z.x) + (y - z.y) * (y - z.y) < R * R) return true; } return false; }
    const COL = [['#E9DFA0', '#9CB86A'], ['#7FB23E', '#C9A640'], ['#F0C8D4', '#BFD070']];
    function shed(x, y, n, z) { if (low() || calm()) return; const C = COL[bandOf[dis(x, y)]]; for (let i = 0; i < n && leaves.length < 26; i++) leaves.push({ x: x + (Math.random() - 0.5) * 1.4, y: y + (Math.random() - 0.5) * 0.6, z: z + Math.random() * 0.7, a: Math.random() * 6, v: 0.35 + Math.random() * 0.3, c: C[Math.random() < 0.7 ? 0 : 1], w: Math.random() * 6 }); }
    function update(dt) { t += dt; PX.feed(dt); if ((slow -= dt) <= 0) { slow = 0.5; plan(); if (!PX.want.length && waitStale) { waitStale = false; if (X.stale) X.stale(); } }
      who.length = 0; const add = (b, r, big) => { let l = LAST.get(b); if (!l) LAST.set(b, l = { x: b.x, y: b.y, v: 0 }); const dx = b.x - l.x, dy = b.y - l.y, v = Math.min(12, Math.hypot(dx, dy) / Math.max(dt, 0.004)); l.v += (v - l.v) * 0.2; l.x = b.x; l.y = b.y; who.push({ x: b.x, y: b.y, r, v: l.v, dx: Math.sign(dx) || 1, big }); };
      add(me, 0.75, false); const M = X.mons; if (M) for (let i = 0; i < M.length && who.length < 16; i++) { const m = M[i]; if (m.dead || Math.abs(m.x - X.cam.x) > 9 || Math.abs(m.y - X.cam.y) > 12) continue; const big = m.boss || (m.af && m.af.kind === 'boss'); add(m, (m.r || 0.4) + (big ? 1.4 : 0.45), big); }
      for (let i = leaves.length - 1; i >= 0; i--) { const l = leaves[i]; l.z -= l.v * dt; l.x += Math.sin(t * 1.7 + l.w) * 0.35 * dt + 0.12 * dt; l.a += dt * 1.6; if (l.z < -0.7) leaves.splice(i, 1); } }
    /* one slow wave of wind over the whole wood, with gusts in it */
    const wind = (x, y) => Math.sin(t * 1.05 - x * 0.32 - y * 0.21) * (0.65 + 0.35 * Math.sin(t * 0.31 + x * 0.06)) + 0.25 * Math.sin(t * 2.3 - x * 0.7 + y * 0.4);
    function live(c, P, q, X0, Y0, T, k, a) { const s = q.s * T; c.save(); if (a < 1) c.globalAlpha = a; c.translate(X0, Y0); c.transform(q.f, 0, -k * q.f, 1, 0, 0); c.drawImage(P.cv, P.x, P.y, P.w0, P.h0, P.b[0] * s, P.b[1] * s, P.w * s, P.h * s); c.restore(); }
    function drawGround(c) { const T = X.TS() * (g.zoom || 1), W = X.W(), H = X.H(), S = sharp(), hw = W / 2 / T, hh = H / 2 / T, still = calm() || low(), cam = X.cam, up = []; stats.live = stats.tall = 0;
      for (let by = Math.max(0, Math.floor((cam.y - hh - 2) / 8)); by <= Math.floor((cam.y + hh + 5) / 8); by++) for (let bx = Math.max(0, Math.floor((cam.x - hw - 3) / 8)); bx <= Math.floor((cam.x + hw + 3) / 8); bx++) { const L = block(bx, by); if (!L.live) L.live = L.filter(q => q.z || q.g || q.e);
        for (const q of L.live) { if (q.x < cam.x - hw - 3 || q.x > cam.x + hw + 3 || q.y < cam.y - hh - 1 || q.y > cam.y + hh + 5) continue; if (q.z) { up.push(q); continue; }
          let bend = 0, hit = false; for (const b of who) { const dx = q.x - b.x, dy = (q.y - b.y) * 1.2, d2 = dx * dx + dy * dy, r = b.r + (q.e ? 0.35 : 0); if (d2 < r * r) { const d = Math.sqrt(d2); if (b.v > 0.4) hit = true; bend += (dx >= 0 ? 1 : -1) * (1 - d / r) * (q.e ? 0.12 : 0.7); } }
          if (hit && q.e && !(q.rt > t - 1.2) && !still) { q.rt = t; if (Math.random() < 0.5) shed(q.x, q.y, 1 + (Math.random() * 2 | 0), 0.5); }
          if (q.e) { const u = t - (q.rt || -9); if (u < 0.8 && !still && !warned(q.x, q.y, 1)) { const P = PX.get(q.k, q.v, S); if (!P.plain) { live(c, P, q, X.sx(q.x), X.sy(q.y), T, Math.sin(u * 19) * 0.075 * (1 - u / 0.8), 1); stats.live++; } } continue; }
          q.b = (q.b || 0) + (bend - (q.b || 0)) * 0.22; const al = warned(q.x, q.y, 0.3) ? 0.12 : 1; q.a = q.a == null ? al : q.a + (al - q.a) * 0.3; const P = PX.get(q.k, q.v, S); live(c, P, q, X.sx(q.x), X.sy(q.y), T, (still ? 0 : wind(q.x, q.y) * 0.07) + q.b, q.a); stats.live++; } }
      if (!low()) { up.sort((a, b) => a.y - b.y); for (const q of up) { const P = PX.get(q.k, q.v, S), dx = cl((q.x - cam.x) * PAR, -SLIDE, SLIDE), dy = cl((q.y - cam.y) * PAR, -SLIDE, SLIDE); live(c, P, q, X.sx(q.x + dx), X.sy(q.y - RISE + dy), T, still ? 0 : wind(q.x, q.y) * 0.022, 1); stats.tall++; if (!still && leaves.length < 7 && Math.random() < 0.004) shed(q.x, q.y - 1.6, 1, 1.2); } }
      for (const l of leaves) { const x = X.sx(l.x), y = X.sy(l.y) - l.z * T * ZK; c.save(); c.translate(x, y); c.rotate(l.a); c.scale(1, 0.35 + 0.65 * Math.abs(Math.sin(l.a * 1.7))); c.globalAlpha = Math.min(1, (l.z + 0.7) * 2.5) * 0.92; c.fillStyle = l.c; c.beginPath(); c.moveTo(-T * 0.075, 0); c.quadraticCurveTo(0, -T * 0.055, T * 0.075, 0); c.quadraticCurveTo(0, T * 0.055, -T * 0.075, 0); c.fill(); c.restore(); } }
    /* the loading screen's work: the pictures of where the pet will stand */
    function preload() { need = ''; plan(); const n = PX.want.length; return PX.want.map((q, i) => () => { const p = PX.want.shift(); if (p) PX.make(p, true); if (i === n - 1 && waitStale) { waitStale = false; if (X.stale) X.stale(); } }); }
    /* the ground's hook (AF_GROUND.onChunk): c in tiles; false: a stand-in was used, paint it again */
    function chunk(c, R) { let whole = true; const x1 = Math.floor((R.x1 - 0.001) / 8), y1 = Math.floor((R.y1 - 0.001) / 8); for (let cy = Math.floor(R.y0 / 8); cy <= y1; cy++) for (let cx = Math.floor(R.x0 / 8); cx <= x1; cx++) if (!paint(c, cx, cy, 1, R.k, R.bare !== false)) whole = false; return whole; }
    const destroy = () => { PX.free(); BL.clear(); BOX.clear(); F.drop(); leaves.length = 0; };
    const self = { update, drawGround, preload, destroy, chunk, warned, plan, bytes: PX.bytes, leaves, who, need: v => { if (v) waitStale = true; }, stats, PX, block, paint, clear, okPt, shape, box, KIT, lay, shade, solid, dis, dep };
    return self; }
  API.make = make; API.fields = fields; API.hsh = hsh; API.nz = nz; return API;
})();
