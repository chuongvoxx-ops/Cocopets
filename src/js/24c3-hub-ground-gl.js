/* ---------- v479 TG: Pocket Town's ground and water on the GPU (HUB_GROUND) ----------
   The town's flat world rebuilt the way Rifts 06-09 were: low-poly models baked into pictures once, then cheap blits.
   Every 512-px chunk of the ground (24c HubLand's chunk cache, its zoom and sharpness unchanged) is rendered by GLM (20k5uz) from
   hand-built meshes of the whole town in world pixels (x east, y south, z up; drawn as x, y - z, the town's own oblique view):
     the grass (a grid carrying each district's colour drift; soft blades, light and dark pools, clover and wildflowers in the
     shader), the farm's apron, raised tilled beds with furrows, the stone runnel and edging, the river (bed, shallows, depth colour,
     sky, foam lace, the north bank's lip, wet sand and pebbles feathering into the grass), the plaza's ring paving with its rosette
     and kerb, every path (bevelled flagstones with mortar, moss and a worn middle; packed earth with pebbles), the terraces (grass
     tops, retaining walls of rounded stones with moss, ivy and a coping, cut where their stairs are), the stairs (real treads and
     risers, side walls; a second small pass over the chunk, as the old painter laid them last), the three bridges (cobbled decks with
     a gentle crown, bowed parapets, posts), the dock (plank deck and landing, pilings, the mooring post and its rope), the dojo
     court, the sanctuary's ring floor and walk, the lookout's circle, the cottage yard, the flower patches and the orchard's fallen
     fruit, the fountain basin's water, and a hedge past the north edge of the map (the camera sees 60 px beyond it).
   Materials GLM 1200..1229 (one standalone block, TG-GROUND-MAT, in 20k5uz; the payload of a flat surface rides in the normal
   attribute: its pattern coordinates; a solid one's carries its true normal). Then, once per chunk in 2D: soft ground shadows
   (buildings by their footprint and height, the big props, trees, shrubs, rocks, the terraces' walls; sun from the west-north-west,
   a low-resolution mask scaled up so its edges are soft), the sanctuary's inlaid runes, the hidden garden's glow, and ink on the
   built edges (terrace rims and wall feet, stairs, parapets, the dock, the farm's edging, the courts) in the town's own ink.
   The water lives on the GPU painter (FGFX, 20k6h; kinds 808..810, light only) in the town's one pass
   (HubGPU's ground pass, 24e; this kit's own when HubGPU is absent) laid right after the ground, under
   everything standing: ripples drifting downstream catching the sky, sun glints, flow streaks, foam lace breathing at the banks,
   caustics in the shallows, pets' ripples, the basin's rings, the sanctuary's runes breathing, the hidden garden's glow.
   Off (today's 2D painting, unchanged): no WebGL, a software rasteriser (SwiftShader; window.__HUBG_GL = 1 forces it on), three
   failures, or window.__HUBG_GL = 0. Under Fewer effects the chunks are the same pictures and the live water is the old 2D one.
   API: HUB_GROUND.paintChunk(cv, cx, cy, res) -> true when it painted (24c's paintChunk asks first), live(c, cam, k, W, H, t, rings)
   -> true when it drew the water (24c's paintGround asks first), on(), release() (GPU buffers back; rebuilt on use), stats,
   addUnder(fn) (another kit's quads in the same pass: fn(Q, cam, k, W, H, t)), noShadow (a Set of kinds whose ground shadow is left
   out), soft() (is the GPU a software one: probed without compiling anything). */
const HUB_GROUND = (() => {
  'use strict';
  const TAU = Math.PI * 2, CH = 512, INK = '#2B2433';
  const win = k => { try { return typeof window !== 'undefined' ? window[k] : undefined; } catch (e) { return undefined; } };
  const lowFx = () => typeof st !== 'undefined' && st && !!st.lowFx;
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, u) => a + (b - a) * u, ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const hash = (x, y, s) => { let h = (Math.floor(x) * 374761393 + Math.floor(y) * 668265263 + ((s | 0) + 1) * 2246822519) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const HB = () => (typeof HUB !== 'undefined' ? HUB : null);
  const LAND = () => globalThis.HubLand || null;
  const STATS = { ahead: 0, queued: 0, chunks: 0, chunkMs: 0, lastMs: 0, maxMs: 0, stairs: 0, fails: 0, meshMs: 0, verts: 0, tris: 0, meshes: 0, live: 0, quads: 0, glmMs: 0 };
  const noShadow = new Set();
  /* ======================= the gate ======================= */
  // a software rasteriser is detected with a throwaway context (GLM.ok() would compile its whole shader first: minutes on SwiftShader)
  let SOFT = null;
  function soft() { if (SOFT !== null) return SOFT; SOFT = false; try { if (typeof document === 'undefined') return (SOFT = true); const cv = document.createElement('canvas'); cv.width = cv.height = 4; const gl = cv.getContext('webgl') || cv.getContext('experimental-webgl');
      if (!gl) return (SOFT = true); const di = gl.getExtension('WEBGL_debug_renderer_info'), rn = String(di ? gl.getParameter(di.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)); SOFT = /swiftshader|llvmpipe|software|softpipe/i.test(rn);
      const lx = gl.getExtension('WEBGL_lose_context'); if (lx) lx.loseContext(); } catch (e) { SOFT = true; } return SOFT; }
  let FAILS = 0, NOGL = false;
  function on() { const f = win('__HUBG_GL'), g = win('__HUB_GL'); if (NOGL || f === 0 || g === 0 || typeof GLM === 'undefined' || !HB()) return false; if (f !== 1 && g !== 1 && soft()) return false; hook(); try { const t0 = now(), ok = GLM.ok(); STATS.glmMs = Math.max(STATS.glmMs, now() - t0); return ok; } catch (e) { return false; } }
  function failed(e) { STATS.fails++; if (++FAILS >= 3) NOGL = true; if (typeof console !== 'undefined') console.warn('HUB_GROUND', e); }
  /* ======================= the world's height (the core's own: terraces and ramps) ======================= */
  const LIFT = 70;
  const liftLv = lv => { const Ld = LAND(); return Ld && Ld.lift ? Ld.lift(lv) : (lv || 0) * LIFT; };
  const lvAt = (x, y) => { const Ld = LAND(); if (Ld && Ld.lvAt) return Ld.lvAt(x, y); let lv = 0; for (const T of HB().terraces) if (T.lv > lv && inPoly(T.poly, x, y)) lv = T.lv; return lv; };
  const zAt = (x, y) => { try { if (typeof hubLiftAt === 'function') return hubLiftAt(x, y); } catch (e) {} return liftLv(lvAt(x, y)); };
  function inPoly(pts, x, y) { let inside = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const xi = pts[i][0], yi = pts[i][1], xj = pts[j][0], yj = pts[j][1]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside; } return inside; }
  const inRect = (x, y, r, m) => x > r.x - (m || 0) && x < r.x + r.w + (m || 0) && y > r.y - (m || 0) && y < r.y + r.h + (m || 0);
  // a ramp's two levels, as the core reads them (just beyond each end along its axis)
  function rampEnds(r) { const ns = r.dir === 'n' || r.dir === 's', cx = r.x + r.w / 2, cy = r.y + r.h / 2, a = ns ? [cx, r.y - 8] : [r.x - 8, cy], b = ns ? [cx, r.y + r.h + 8] : [r.x + r.w + 8, cy]; return { ns, A: liftLv(lvAt(a[0], a[1])), B: liftLv(lvAt(b[0], b[1])) }; }
  /* ======================= meshes (hand-built: aP world, aN the payload, aA material / edge / aux) ======================= */
  function MB() { const parts = []; let P = [], N = [], A = [], I = [];
    const flush = () => { if (I.length) parts.push({ pos: new Float32Array(P), nrm: new Float32Array(N), att: new Float32Array(A), idx: new Uint16Array(I), ntri: I.length / 3 }); P = []; N = []; A = []; I = []; };
    return { v(x, y, z, p0, p1, p2, m, e, a) { P.push(x, y, z); N.push(p0, p1, p2); A.push(m, e || 0, a || 0); return P.length / 3 - 1; },
      room(n) { if (P.length / 3 + n > 60000) flush(); }, tri(a, b, c) { I.push(a, b, c); }, quad(a, b, c, d) { I.push(a, b, c, a, c, d); }, done() { flush(); return parts; } }; }
  // materials (sub-ids under +.5)
  const GRASS = 1200, FLAG = 1201, DIRT = 1201.1, YARD = 1201.2, PAVE = 1202, WALL = 1203, COPE = 1203.1, STEP = 1204, SIDE = 1204.1, FLIGHT = 1204.2, RIVER = 1205, BASIN = 1205.2,
    DECK = 1206, PARA = 1206.1, POST = 1206.2, DEND = 1206.3, PLANKX = 1207, PLANKY = 1207.1, PILE = 1207.2, ROPE = 1207.3, APRON = 1208, BED = 1208.1, RUN = 1208.2, EDGE = 1208.4,
    COURT = 1209, FRAME = 1209.1, SANCT = 1210, WALK = 1210.1, LOOK = 1211, BLOOM = 1212, FRUIT = 1212.1, HEDGE = 1213;
  // a box (x0..x1, y0..y1, z0..z1) with each face's true normal as payload; faces: which to build (default all but the bottom and the
  // north face, never seen in this view)
  function box(M, x0, y0, z0, x1, y1, z1, m, o) { o = o || {}; M.room(24); const F = [
      [[0, 0, 1], [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]]], [[0, 1, 0], [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]]],
      [[-1, 0, 0], [[x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [x0, y0, z0]]], [[1, 0, 0], [[x1, y1, z1], [x1, y0, z1], [x1, y0, z0], [x1, y1, z0]]]];
    for (const [n, q] of F) { if (o.skip && o.skip.includes(n.join())) continue; const i = q.map(p => M.v(p[0], p[1], p[2], n[0], n[1], n[2], m, o.e || 0, o.a || 0)); M.quad(i[0], i[1], i[2], i[3]); } }
  // a vertical wall face along (ax, ay) -> (bx, by) from z0 to z1 (outward normal n), payload the normal, aux the top
  function face(M, ax, ay, bx, by, z0, z1, nx, ny, m, aux) { M.room(4); const a = M.v(ax, ay, z1, nx, ny, 0, m, 0, aux), b = M.v(bx, by, z1, nx, ny, 0, m, 0, aux), c = M.v(bx, by, z0, nx, ny, 0, m, 0, aux), d = M.v(ax, ay, z0, nx, ny, 0, m, 0, aux); M.quad(a, b, c, d); }
  // a flat ellipse (fan) at z: payload (dx, dy) scaled by (sx, sy), edge = its normalised radius
  function disc(M, x, y, z, rx, ry, m, ext, sx, sy, p2, n) { n = n || 40; ext = ext || 1; M.room(n + 2); const c = M.v(x, y, z, 0, 0, p2 || 0, m, 0, 0); const rim = [];
    for (let i = 0; i <= n; i++) { const a = i / n * TAU, dx = Math.cos(a) * rx * ext, dy = Math.sin(a) * ry * ext; rim.push(M.v(x + dx, y + dy, z, dx * (sx || 1), dy * (sy || 1), p2 || 0, m, ext, 0)); }
    for (let i = 0; i < n; i++) M.tri(c, rim[i], rim[i + 1]); }
  // ear-clipping a small polygon (screen y down) into triangles
  function triangulate(pts) { const n = pts.length, idx = []; for (let i = 0; i < n; i++) idx.push(i); let area = 0; for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n]; area += p[0] * q[1] - q[0] * p[1]; } const sg = area > 0 ? 1 : -1, out = [];
    const cross = (a, b, c) => ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) * sg;
    let guard = 0; while (idx.length > 3 && guard++ < 200) { let cut = false; for (let i = 0; i < idx.length; i++) { const a = pts[idx[(i + idx.length - 1) % idx.length]], b = pts[idx[i]], c = pts[idx[(i + 1) % idx.length]]; if (cross(a, b, c) <= 0) continue;
        let inside = false; for (const j of idx) { const p = pts[j]; if (p === a || p === b || p === c) continue; if (cross(a, b, p) > 0 && cross(b, c, p) > 0 && cross(c, a, p) > 0) { inside = true; break; } } if (inside) continue;
        out.push([idx[(i + idx.length - 1) % idx.length], idx[i], idx[(i + 1) % idx.length]]); idx.splice(i, 1); cut = true; break; } if (!cut) break; }
    if (idx.length === 3) out.push(idx.slice()); return out; }
  /* ---- the grass's colour drift (24c's TINTS, its north-south wash, the orchard, the hidden garden's clearing), as a multiplier ---- */
  const GBASE = [109, 173, 88];
  const TINTS = [[470, 1240, 320, 240, [210, 200, 90], 0.14], [1250, 1830, 420, 220, [90, 190, 170], 0.14], [2020, 900, 320, 260, [160, 170, 70], 0.12], [1300, 1450, 300, 200, [230, 200, 120], 0.1], [720, 520, 320, 240, [190, 230, 120], 0.12], [330, 820, 150, 120, [170, 220, 200], 0.16],
    [300, 1150, 150, 260, [150, 200, 90], 0.22], [790, 1220, 110, 190, [150, 200, 90], 0.22], [330, 820, 120, 95, [230, 240, 170], 0.32]];
  function tint(x, y, base) { const H = HB(), T = (base || GBASE).map((v, i) => v / GBASE[i]); let r = T[0], g = T[1], b = T[2];
    const mixIn = (col, a) => { r = lerp(r, col[0] / GBASE[0], a); g = lerp(g, col[1] / GBASE[1], a); b = lerp(b, col[2] / GBASE[2], a); };
    const u = clamp(y / H.H, 0, 1); mixIn([60, 120, 90], 0.16 * (1 - u)); mixIn([120, 150, 60], 0.12 * u);
    for (const [tx, ty, rx, ry, col, a] of TINTS) { const d = Math.hypot((x - tx) / rx, (y - ty) / ry); if (d < 1.25) mixIn(col, a * ss(1.25, 0.6, d)); }
    const out = Math.max(0, -x, x - H.W, -y, y - H.H); if (out > 0) { const k = 1 - 0.16 * ss(0, 90, out); r *= k; g *= k * 1.02; b *= k * 1.05; }
    return [r, g, b]; }
  /* ---- the smooth river line (24c's curve: quadratics through the midpoints), sampled, run 400 px past both ends ---- */
  let RIVL = null;
  function riverLine() { if (RIVL) return RIVL; const p = HB().river.pts, out = []; if (p.length < 2) return (RIVL = []);
    const d0 = [p[0][0] - p[1][0], p[0][1] - p[1][1]], l0 = Math.hypot(d0[0], d0[1]) || 1, n = p.length; out.push([p[0][0] + d0[0] / l0 * 400, p[0][1] + d0[1] / l0 * 400]);
    let cur = p[0]; out.push(cur.slice());
    for (let i = 1; i < n - 1; i++) { const m = [(p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2], c = p[i], len = Math.hypot(m[0] - cur[0], m[1] - cur[1]) + 1, steps = Math.max(4, Math.round(len / 18));
      for (let j = 1; j <= steps; j++) { const t = j / steps, a = (1 - t) * (1 - t), b = 2 * (1 - t) * t, cc = t * t; out.push([a * cur[0] + b * c[0] + cc * m[0], a * cur[1] + b * c[1] + cc * m[1]]); } cur = m; }
    const e = p[n - 1], le = Math.hypot(e[0] - cur[0], e[1] - cur[1]), st = Math.max(1, Math.round(le / 18)); for (let j = 1; j <= st; j++) out.push([lerp(cur[0], e[0], j / st), lerp(cur[1], e[1], j / st)]);
    const d1 = [e[0] - p[n - 2][0], e[1] - p[n - 2][1]], l1 = Math.hypot(d1[0], d1[1]) || 1; out.push([e[0] + d1[0] / l1 * 400, e[1] + d1[1] / l1 * 400]);
    let s = 0; RIVL = out.map((q, i) => { if (i) s += Math.hypot(q[0] - out[i - 1][0], q[1] - out[i - 1][1]); const a = out[Math.max(0, i - 1)], b = out[Math.min(out.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, tx = (b[0] - a[0]) / l, ty = (b[1] - a[1]) / l; return { x: q[0], y: q[1], s, tx, ty, nx: -ty, ny: tx }; });
    return RIVL; }
  function riverNear(x, y) { const R = riverLine(); let best = null, bd = 1e9; for (const q of R) { const d = Math.hypot(x - q.x, y - q.y); if (d < bd) { bd = d; best = q; } } return best || { x, y, s: 0, tx: 1, ty: 0, nx: 0, ny: 1 }; }
  const dockTop = D => { const n = riverNear(D.x + D.w / 2, D.y); return Math.min(D.y - 20, n.y + 4); };
  const farmRect = () => { const pl = HB().plots; if (!pl.length) return null; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of pl) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } return [x0 - 66, y0 - 92, x1 + 66, y1 + 22]; };
  const PLAZA = { x: 1300, y: 1030, rx: 230, ry: 200 };
  /* ---- building the town: the main pass's meshes and the stairs' ---- */
  let MAIN = null, STAIRS = null, RAMPS = null, FLOWERS = null;
  function build() { if (MAIN) return true; const t0 = now(), H = HB(), M = MB(), S = MB(); let zo = 0; const Z = () => (zo += 0.02);
    // 1. the grass: one grid over the map and 640 px past it, carrying the colour drift
    { const G = 40, gx0 = -640, gy0 = -640, nx = Math.ceil((H.W + 1280) / G), ny = Math.ceil((H.H + 1280) / G); for (let j = 0; j < ny; j++) { M.room((nx + 1) * 2 + 4); const row = [];
        for (let jj = 0; jj < 2; jj++) { const y = gy0 + (j + jj) * G, r = []; for (let i = 0; i <= nx; i++) { const x = gx0 + i * G, T = tint(x, y); r.push(M.v(x, y, 0, T[0], T[1], T[2], GRASS, 0, 0)); } row.push(r); }
        for (let i = 0; i < nx; i++) M.quad(row[0][i], row[0][i + 1], row[1][i + 1], row[1][i]); } }
    // 2. the farm: its apron, the raised beds (local payload), the runnel between the rows, the stone edging
    const F = farmRect(); if (F) { const z = Z(), [x0, y0, x1, y1] = F; M.room(4); const a = M.v(x0, y0, z, x0, y0, 0, APRON), b = M.v(x1, y0, z, x1, y0, 0, APRON), c = M.v(x1, y1, z, x1, y1, 0, APRON), d = M.v(x0, y1, z, x0, y1, 0, APRON); M.quad(a, b, c, d);
      for (const [px, py] of H.plots) { M.room(30); const zt = z + 3; const q = [[px - 45, py - 70], [px + 45, py - 70], [px + 45, py], [px - 45, py]]; const i = q.map(([x, y]) => M.v(x, y, zt, x - px, y - py, 0, BED)); M.quad(i[0], i[1], i[2], i[3]);
        const f = [[px - 45, py, zt], [px + 45, py, zt], [px + 45, py, z], [px - 45, py, z]].map(([x, y, zz]) => M.v(x, y, zz, x - px, y - py + (zt - zz), 1, BED, 1)); M.quad(f[0], f[1], f[2], f[3]); }
      const rows = [...new Set(H.plots.map(p => p[1]))].sort((a2, b2) => a2 - b2); if (rows.length >= 2) { const cy = (rows[0] + rows[1] - 70) / 2, zr = z + 0.5; M.room(4); const q = [[x0 + 10, cy - 8], [x1 - 10, cy - 8], [x1 - 10, cy + 8], [x0 + 10, cy + 8]].map(([x, y]) => M.v(x, y, zr, x - x0, y - cy, 0, RUN)); M.quad(q[0], q[1], q[2], q[3]); }
      const ew = 7, eh = 4; box(M, x0 - ew / 2, y0 - ew / 2, z, x1 + ew / 2, y0 + ew / 2, z + eh, EDGE); box(M, x0 - ew / 2, y1 - ew / 2, z, x1 + ew / 2, y1 + ew / 2, z + eh, EDGE); box(M, x0 - ew / 2, y0 + ew / 2, z, x0 + ew / 2, y1 - ew / 2, z + eh, EDGE); box(M, x1 - ew / 2, y0 + ew / 2, z, x1 + ew / 2, y1 - ew / 2, z + eh, EDGE); }
    // 3. the river: a strip along the smooth line, 30 px of bank each side (payload: along, across, half width)
    { const R = riverLine(), hw = H.river.w / 2, ext = hw + 32, z = Z(); let prev = null; for (const q of R) { M.room(4); const l = M.v(q.x - q.nx * ext, q.y - q.ny * ext, z, q.s, -ext, hw, RIVER), r = M.v(q.x + q.nx * ext, q.y + q.ny * ext, z, q.s, ext, hw, RIVER); if (prev) M.quad(prev[0], prev[1], r, l); prev = [l, r]; } }
    // 4. the plaza: rings of pavers, a rosette, a kerb and its contact shadow (payload: from its centre)
    disc(M, PLAZA.x, PLAZA.y, Z(), PLAZA.rx, PLAZA.ry, PAVE, 1.06, 1, 1, 0, 120);
    // 5. the paths on the valley floor first, then those that climb (24c's order); each a strip of three lines (edge = |across| / half)
    const pathMesh = (P, pi) => { const pts = [], w = P.w / 2, m = P.kind === 'dirt' ? DIRT : FLAG, zoff = 0.3 + pi * 0.02;
      for (let i = 0; i < P.pts.length - 1; i++) { const [ax, ay] = P.pts[i], [bx, by] = P.pts[i + 1], len = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.round(len / 8)); for (let j = 0; j < n; j++) pts.push([lerp(ax, bx, j / n), lerp(ay, by, j / n)]); }
      pts.push(P.pts[P.pts.length - 1].slice()); let s = 0, prev = null; const W2 = w * 1.12;
      for (let i = 0; i < pts.length; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, tx = (b[0] - a[0]) / l, ty = (b[1] - a[1]) / l, nx = -ty, ny = tx; if (i) s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
        const [x, y] = pts[i], z = zAt(x, y) + zoff; M.room(3); const L0 = M.v(x - nx * W2, y - ny * W2, z, s, -W2, w, m, 1.12), C0 = M.v(x, y, z, s, 0, w, m, 0), R0 = M.v(x + nx * W2, y + ny * W2, z, s, W2, w, m, 1.12);
        if (prev) { M.quad(prev[0], prev[1], C0, L0); M.quad(prev[1], prev[2], R0, C0); } prev = [L0, C0, R0];
        if (i === 0 || i === pts.length - 1) { const sg = i ? 1 : -1, c = M.v(x, y, z, s, 0, w, m, 0), rim = []; for (let k = 0; k <= 12; k++) { const an = Math.atan2(ny, nx) + (sg > 0 ? -1 : 1) * k / 12 * Math.PI; rim.push(M.v(x + Math.cos(an) * W2, y + Math.sin(an) * W2, z, s + sg * Math.abs(Math.sin(k / 12 * Math.PI)) * W2, Math.cos(k / 12 * Math.PI) * W2 * (sg > 0 ? -1 : 1), w, m, 1.12)); } for (let k = 0; k < 12; k++) M.tri(c, rim[k], rim[k + 1]); } } };
    const flat0 = P => lvAt(P.pts[0][0], P.pts[0][1]) === 0 && lvAt(P.pts[P.pts.length - 1][0], P.pts[P.pts.length - 1][1]) === 0;
    H.paths.forEach((P, i) => { if (flat0(P)) pathMesh(P, i); });
    // 6. the dock: the landing on the bank, the pier over the water, pilings, the mooring post and its rope
    const D = H.dock; if (D) { const top = dockTop(D), px = D.x + 8, pw = 52, ph = D.y - top + 6;
      for (const [qx, qy] of [[px + 7, top + 5], [px + pw - 7, top + 5], [px + 7, top + ph * 0.55], [px + pw - 7, top + ph * 0.55]]) cyl(M, qx, qy, -12, 5, 7, PILE);
      box(M, px, top, 2, px + pw, top + ph, 5, PLANKX); box(M, px - 3, top, 2, px + 1, top + ph, 6, PLANKY); box(M, px + pw - 1, top, 2, px + pw + 3, top + ph, 6, PLANKY);
      box(M, D.x, D.y, 0.5, D.x + D.w, D.y + D.h, 3.5, PLANKY);
      cyl(M, px + pw - 10, top + 2, 2, 4.5, 20, PILE); for (let i = 0; i < 3; i++) ring(M, px + pw - 10, top + 2, 8 + i * 3, 6.5, 1.4, ROPE);
      box(M, D.x + 4, D.y + 4, 3.5, D.x + 11, D.y + 11, 16, PILE); }
    // 7. the bridges: a cobbled deck with a gentle crown, bowed parapets, end posts, the south end's face
    for (const B of H.bridges) { const x = B.x, y = B.y, w = B.w, h = B.h, n = 14, zd = t => 1.5 + 2.2 * Math.sin(Math.PI * t);
      M.room((n + 1) * 2 + 8); let prev = null; for (let i = 0; i <= n; i++) { const t = i / n, yy = y + h * t, z = zd(t), a = M.v(x + 8, yy, z, 0, 0, 1, DECK, 0), b = M.v(x + w - 8, yy, z, 0, 0, 1, DECK, 1); if (prev) M.quad(prev[0], prev[1], b, a); prev = [a, b]; }
      face(M, x + 8, y + h, x + w - 8, y + h, -8, zd(1), 0, 1, DEND, 0);
      for (const side of [0, 1]) { const sg = side ? 1 : -1, xi = side ? x + w - 9 : x + 9, xo = side ? x + w + 1 : x - 1, bow = sg * 6; M.room((n + 1) * 4 + 8); let pr = null;
        for (let i = 0; i <= n; i++) { const t = i / n, yy = y + h * t, bx = bow * Math.sin(Math.PI * t), z = zd(t) + 12, z0 = zd(t) - 6, dbx = bow * Math.PI * Math.cos(Math.PI * t) / h, nl = Math.hypot(1, dbx), nx = sg / nl, ny = -sg * dbx / nl;
          const a = M.v(xi + bx, yy, z, 0, 0, 1, PARA, 0), b = M.v(xo + bx, yy, z, 0, 0, 1, PARA, 1), c = M.v(xo + bx, yy, z0, nx, ny, 0, PARA, 1), d = M.v(xo + bx, yy, z, nx, ny, 0, PARA, 1), e2 = M.v(xi + bx, yy, z, -nx, -ny, 0, PARA, 0), f = M.v(xi + bx, yy, zd(t), -nx, -ny, 0, PARA, 0);
          if (pr) { M.quad(pr[0], pr[1], b, a); M.quad(pr[3], d, c, pr[2]); M.quad(pr[4], e2, f, pr[5]); } pr = [a, b, c, d, e2, f]; }
        face(M, xi, y + h, xo, y + h, zd(1) - 6, zd(1) + 12, 0, 1, PARA, 0); }
      for (const [qx, qy] of [[x - 2, y - 2], [x + w - 12, y - 2], [x - 2, y + h - 12], [x + w - 12, y + h - 12]]) { box(M, qx, qy, -4, qx + 14, qy + 14, 18, POST); box(M, qx - 1, qy - 1, 18, qx + 15, qy + 15, 21, POST, { e: 1 }); } }
    // 8. the terraces (low to high): grass tops (subdivided for the colour drift), walls cut where their stairs are, a coping all round
    const TS = H.terraces.slice().sort((a, b) => a.lv - b.lv);
    for (const T of TS) { const Lh = liftLv(T.lv), pts = T.poly, tone = T.id === 'sanctuary' ? [121, 180, 121] : T.id === 'lookout' ? [139, 181, 98] : [124, 186, 99];
      let area = 0; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; area += p[0] * q[1] - q[0] * p[1]; } const cw = area > 0;
      for (const [ia, ib, ic] of triangulate(pts)) { const sub = (A, B, C, d) => { if (d === 0) { M.room(3); const v = [A, B, C].map(p => { const tt = tint(p[0], p[1], tone); return M.v(p[0], p[1], Lh, tt[0], tt[1], tt[2], GRASS, 0, 0); }); M.tri(v[0], v[1], v[2]); return; }
          const ab = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], bc = [(B[0] + C[0]) / 2, (B[1] + C[1]) / 2], ca = [(C[0] + A[0]) / 2, (C[1] + A[1]) / 2]; sub(A, ab, ca, d - 1); sub(ab, B, bc, d - 1); sub(ca, bc, C, d - 1); sub(ab, bc, ca, d - 1); }; sub(pts[ia], pts[ib], pts[ic], 4); }
      const ramps = allRamps();   // (v480 TG: any terrace's ramp: the cottage's east flight lands on the sanctuary, whose wall it cuts)
      for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length], dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy); let nx = dy / len, ny = -dx / len; if (!cw) { nx = -nx; ny = -ny; }
        const n = Math.max(1, Math.round(len / 10)); for (let j = 0; j < n; j++) { const u0 = j / n, u1 = (j + 1) / n, ax = p[0] + dx * u0, ay = p[1] + dy * u0, bx = p[0] + dx * u1, by = p[1] + dy * u1, mx = (ax + bx) / 2, my = (ay + by) / 2;
          if (ramps.some(r => inRect(mx - nx * 4, my - ny * 4, r, 2) || inRect(mx + nx * 4, my + ny * 4, r, 2))) continue;
          if (ny > -0.05) face(M, ax, ay, bx, by, 0, Lh, nx, ny, WALL, Lh);
          // the coping: a cap 6 px deep with a lip 2.5 px proud, its top 3 px up
          const ix = -nx * 5, iy = -ny * 5, ox = nx * 2.5, oy = ny * 2.5, zt = Lh + 3, an = Math.atan2(dy, dx); M.room(8);
          const a1 = M.v(ax + ix, ay + iy, zt, 0, 0, 1, COPE, 0, an), b1 = M.v(bx + ix, by + iy, zt, 0, 0, 1, COPE, 0, an), c1 = M.v(bx + ox, by + oy, zt, 0, 0, 1, COPE, 1, an), d1 = M.v(ax + ox, ay + oy, zt, 0, 0, 1, COPE, 1, an); M.quad(a1, b1, c1, d1);
          if (ny > -0.05) { const a2 = M.v(ax + ox, ay + oy, zt, nx, ny, 0, COPE, 1, an), b2 = M.v(bx + ox, by + oy, zt, nx, ny, 0, COPE, 1, an), c2 = M.v(bx + ox, by + oy, Lh - 5, nx, ny, 0, COPE, 1, an), d2 = M.v(ax + ox, ay + oy, Lh - 5, nx, ny, 0, COPE, 1, an); M.quad(a2, b2, c2, d2); } } }
      // the dressing on top: the dojo court, the sanctuary's floor and walk, the lookout's circle, the cottage yard
      const zt = Lh + 0.4;
      if (T.id === 'dojo') { const cx = 2060, cy = 980, w2 = 165, h2 = 85; M.room(4); const q = [[cx - w2, cy - h2], [cx + w2, cy - h2], [cx + w2, cy + h2], [cx - w2, cy + h2]].map(([x, y]) => M.v(x, y, zt, x - cx, y - cy, 0, COURT)); M.quad(q[0], q[1], q[2], q[3]);
        const f = 6; box(M, cx - w2 - f, cy - h2 - f, Lh, cx + w2 + f, cy - h2, Lh + 3, FRAME); box(M, cx - w2 - f, cy + h2, Lh, cx + w2 + f, cy + h2 + f, Lh + 3, FRAME); box(M, cx - w2 - f, cy - h2, Lh, cx - w2, cy + h2, Lh + 3, FRAME); box(M, cx + w2, cy - h2, Lh, cx + w2 + f, cy + h2, Lh + 3, FRAME); }
      if (T.id === 'sanctuary') { disc(M, 1300, 440, zt, 170, 92, SANCT, 1.04, 1, 1, 0, 96); M.room(4); const q = [[1266, 240], [1334, 240], [1334, 370], [1266, 370]].map(([x, y]) => M.v(x, y, zt + 0.1, x - 1300, y - 305, 0, WALK)); M.quad(q[0], q[1], q[2], q[3]); }
      if (T.id === 'lookout') disc(M, 2340, 300, zt, 70, 42, LOOK, 1.05, 1, 1, 0, 48);
      if (T.id === 'cottage') { M.room(4); const q = [[600, 540], [840, 540], [840, 610], [600, 610]].map(([x, y]) => M.v(x, y, zt, x - 720, y - 575, 120, YARD, 0, 35)); M.quad(q[0], q[1], q[2], q[3]); } }
    // 9. the paths that climb or run on a terrace
    H.paths.forEach((P, i) => { if (!flat0(P)) pathMesh(P, i); });
    // 10. flower patches (24c's spots), the orchard's fallen fruit, the fountain basin's water
    for (const f of flowerSpots()) disc(M, f.x, f.y, liftLv(f.lv) + 0.9, f.r * 1.15, f.r * 0.7, BLOOM, 1, 1 / (f.r * 1.15), 1 / (f.r * 0.7), (Math.floor(f.x * 3 + f.y) % 97) / 97, 18);
    for (const o of H.orchard) disc(M, o[0], o[1] - 2, 0.85, 40, 21, FRUIT, 1, 1 / 40, 1 / 21, (o[0] * 7 + o[1]) % 13 / 13, 24);
    for (const p of H.props) if (p.kind === 'fountain') disc(M, p.x, p.y - 16, zAt(p.x, p.y) + 1, 46, 24, BASIN, 1, 1 / 46, 1 / 24, 0, 40);
    // 11. a hedge past the north edge of the map
    for (let x = -80; x < H.W + 80; x += 34) { const sd = hash(x, 7, 400), r = 24 + sd * 12; blobM(M, x + (sd - 0.5) * 14, -34 - sd * 14, r * 1.1, r * 0.75, r * 0.85, HEDGE); }
    // the stairs: their own pass (laid over the chunk, as the old painter laid them last)
    RAMPS = []; for (const T of TS) for (const r of (T.ramps || [])) { const E = rampEnds(r); RAMPS.push(Object.assign({ T }, r, E)); stairs(S, r, E); }
    MAIN = M.done(); STAIRS = S.done();
    STATS.meshMs = now() - t0; STATS.meshes = MAIN.length + STAIRS.length; STATS.verts = [...MAIN, ...STAIRS].reduce((a, m) => a + m.pos.length / 3, 0); STATS.tris = [...MAIN, ...STAIRS].reduce((a, m) => a + m.ntri, 0);
    return true; }
  // a short upright cylinder (a piling, a post): payload its normals; the top cap
  function cyl(M, x, y, z0, r, z1, m) { const n = 10; M.room(n * 4 + 2); const top = [], sideT = [], sideB = []; for (let i = 0; i <= n; i++) { const a = i / n * TAU, c = Math.cos(a), s = Math.sin(a); sideT.push(M.v(x + c * r, y + s * r * 0.8, z1, c, s, 0, m, 0)); sideB.push(M.v(x + c * r, y + s * r * 0.8, z0, c, s, 0, m, 0)); top.push(M.v(x + c * r, y + s * r * 0.8, z1, 0, 0, 1, m, 1)); }
    for (let i = 0; i < n; i++) M.quad(sideT[i], sideT[i + 1], sideB[i + 1], sideB[i]); const cc = M.v(x, y, z1, 0, 0, 1, m, 0); for (let i = 0; i < n; i++) M.tri(cc, top[i], top[i + 1]); }
  // a ring of rope round a post (a thin torus)
  function ring(M, x, y, z, R, r, m) { const n = 14, k = 6, V = []; M.room((n + 1) * (k + 1)); for (let i = 0; i <= n; i++) { const a = i / n * TAU, row = []; for (let j = 0; j <= k; j++) { const b = j / k * TAU, nx = Math.cos(a) * Math.cos(b), ny = Math.sin(a) * Math.cos(b), nz = Math.sin(b); row.push(M.v(x + Math.cos(a) * (R + r * Math.cos(b)), y + Math.sin(a) * (R + r * Math.cos(b)) * 0.5, z + r * nz, nx, ny, nz, m, j / k, 0)); } V.push(row); }
    for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) M.quad(V[i][j], V[i + 1][j], V[i + 1][j + 1], V[i][j + 1]); }
  // a leafy mound (the hedge): a squashed half-ellipsoid, its normals the payload
  function blobM(M, x, y, rx, ry, rz, m) { const n = 12, k = 6, V = []; M.room((n + 1) * (k + 1)); for (let j = 0; j <= k; j++) { const th = j / k * Math.PI / 2, row = []; for (let i = 0; i <= n; i++) { const a = i / n * TAU, nx = Math.cos(a) * Math.cos(th), ny = Math.sin(a) * Math.cos(th), nz = Math.sin(th);
      row.push(M.v(x + rx * nx, y + ry * ny, rz * nz, nx / rx, ny / ry, nz / rz, m, 0, x * 0.01)); } V.push(row); }
    for (let j = 0; j < k; j++) for (let i = 0; i < n; i++) M.quad(V[j][i], V[j][i + 1], V[j + 1][i + 1], V[j + 1][i]); }
  // stairs in a ramp's rect: treads and risers (edge = how far toward a tread's front), low side walls with their tops following the slope
  function stairs(M, r, E) { const ns = E.ns, len = ns ? r.h : r.w, n = Math.max(4, Math.round(len / 13)), LA = E.A, LB = E.B, dn = LA > LB, dz = Math.abs(LA - LB), sw = 7, hs = 8;
    const treadZ = i => dn ? LA - dz * i / n : LA + dz * (i + 1) / n, at = u => ns ? [r.x, r.y + u * r.h] : [r.x + u * r.w, r.y];
    for (let i = 0; i < n; i++) { const u0 = i / n, u1 = (i + 1) / n, z = treadZ(i);
      if (ns) { const y0 = r.y + u0 * r.h, y1 = r.y + u1 * r.h, x0 = r.x + sw, x1 = r.x + r.w - sw, fwd = dn ? 1 : 0; M.room(8);
        const a = M.v(x0, y0, z, 0, 0, 1, STEP, 1 - fwd), b = M.v(x1, y0, z, 0, 0, 1, STEP, 1 - fwd), c = M.v(x1, y1, z, 0, 0, 1, STEP, fwd), d = M.v(x0, y1, z, 0, 0, 1, STEP, fwd); M.quad(a, b, c, d);
        const zn = i < n - 1 ? treadZ(i + 1) : LB; if (dn && z > zn) riser(M, x0, x1, y1, zn, z); if (!dn && i === 0) riser(M, x0, x1, y0, LA, z); }
      else if (i === 0) { // a flight seen from its side: one sloped surface with its treads painted on (true steps here would show as tall slats: their
        // risers face east or west, edge-on in this view); payload: along the flight downhill (px), a step's length, the flight's length
        const y0 = r.y + sw, y1 = r.y + r.h - sw, zW = LA, zE = LB, L2 = r.w, sl = L2 / n, uOf = x => dn ? x - r.x : r.x + r.w - x; M.room(6);
        const a = M.v(r.x, y0, zW, uOf(r.x), sl, L2, FLIGHT), b = M.v(r.x + r.w, y0, zE, uOf(r.x + r.w), sl, L2, FLIGHT), c = M.v(r.x + r.w, y1, zE, uOf(r.x + r.w), sl, L2, FLIGHT), d = M.v(r.x, y1, zW, uOf(r.x), sl, L2, FLIGHT); M.quad(a, b, c, d);
        // the north side wall's inner face above the flight (it faces the viewer)
        M.room(4); const e1 = M.v(r.x, y0, zW + hs, 0, 1, 0, SIDE, 0, 0), e2 = M.v(r.x + r.w, y0, zE + hs, 0, 1, 0, SIDE, 0, 0), e3 = M.v(r.x + r.w, y0, zE, 0, 1, 0, SIDE, 0, 0), e4 = M.v(r.x, y0, zW, 0, 1, 0, SIDE, 0, 0); M.quad(e1, e2, e3, e4); } }
    // side walls: a band on top following the slope (+8), its faces toward the viewer
    const zs = u => { const i = Math.min(n - 1, Math.floor(u * n)); return treadZ(i) + hs; };
    const sideBand = (o0, o1, front) => { const N = n * 2; M.room((N + 1) * 4); let pr = null; for (let i = 0; i <= N; i++) { const u = i / N, z = (ns ? (Math.max(LA, LB) === LA ? lerp(LA, LB + dz / n, u) : lerp(LA + dz / n, LB, u)) : lerp(LA, LB, u)) + hs, p = at(u);
        const pa = ns ? [p[0] + o0, p[1]] : [p[0], p[1] + o0], pb = ns ? [p[0] + o1, p[1]] : [p[0], p[1] + o1], a = M.v(pa[0], pa[1], z, 0, 0, 1, SIDE, 0, z), b = M.v(pb[0], pb[1], z, 0, 0, 1, SIDE, 1, z);
        const f0 = front ? M.v(pb[0], pb[1], z, 0, 1, 0, SIDE, 1, z) : -1, f1 = front ? M.v(pb[0], pb[1], Math.min(Math.min(LA, LB), groundZ(pb[0], pb[1] + 3)) - 2, 0, 1, 0, SIDE, 1, z) : -1;
        if (pr) { M.quad(pr[0], pr[1], b, a); if (front) M.quad(pr[2], f0, f1, pr[3]); } pr = [a, b, f0, f1]; } void zs; };
    if (ns) { sideBand(0, sw, false); sideBand(r.w - sw, r.w, false); const yE = r.dir === 's' ? r.y + r.h : r.y, zE = r.dir === 's' ? LB : LA; face(M, r.x, yE, r.x + sw, yE, Math.min(LA, LB) - 2, (r.dir === 's' ? LB + dz / n : LA) + hs, 0, 1, SIDE, zE + hs); face(M, r.x + r.w - sw, yE, r.x + r.w, yE, Math.min(LA, LB) - 2, (r.dir === 's' ? LB + dz / n : LA) + hs, 0, 1, SIDE, zE + hs); }
    else { sideBand(0, sw, false); sideBand(r.h - sw, r.h, true); }
    STATS.stairs++; }
  const groundZ = (x, y) => liftLv(lvAt(x, y));   // (the terrace level under a point, no ramps)
  // a riser facing the viewer (edge: 0 under the nose .. 1 at its foot, for its shade)
  function riser(M, x0, x1, y, z0, z1) { M.room(4); const a = M.v(x0, y, z1, 0, 1, 0, STEP, 0, 2), b = M.v(x1, y, z1, 0, 1, 0, STEP, 0, 2), c = M.v(x1, y, z0, 0, 1, 0, STEP, 1, 2), d = M.v(x0, y, z0, 0, 1, 0, STEP, 1, 2); M.quad(a, b, c, d); }
  const allRamps = () => { const o = []; for (const T of HB().terraces) for (const r of (T.ramps || [])) o.push(r); return o; };
  /* the flower patches: 24c's deterministic scatter (near paths, round the plaza, the gardens) */
  function flowerSpots() { if (FLOWERS) return FLOWERS; const Ld = LAND(); if (Ld && Ld.flowerSpots) return (FLOWERS = Ld.flowerSpots());
    const out = [], H = HB(); let a = 77 | 0; const R = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const add = (x, y, r, lv) => out.push({ x, y, r, lv: lv == null ? lvAt(x, y) : lv });
    H.paths.forEach(p => { for (let j = 0; j < p.pts.length - 1; j++) { const [ax, ay] = p.pts[j], [bx, by] = p.pts[j + 1], len = Math.hypot(bx - ax, by - ay); for (let s = 30; s < len - 20; s += 70) { if (R() < 0.55) continue; const u = s / len, sgn = R() < 0.5 ? -1 : 1, tx = (bx - ax) / len, ty = (by - ay) / len, o = p.w / 2 + 14 + R() * 12; add(lerp(ax, bx, u) - ty * sgn * o, lerp(ay, by, u) + tx * sgn * o, 9 + R() * 8); } } });
    for (let i = 0; i < 14; i++) { const an = i / 14 * TAU; add(PLAZA.x + Math.cos(an) * (PLAZA.rx + 22), PLAZA.y + Math.sin(an) * (PLAZA.ry + 20), 10 + R() * 6, 0); }
    [[640, 560, 16], [800, 640, 14], [560, 640, 12], [330, 790, 14], [300, 850, 12], [370, 850, 11], [1240, 1830, 16], [1340, 1810, 14], [1150, 1880, 12], [2330, 330, 12], [2400, 240, 12], [2260, 390, 10], [1720, 1800, 12], [1120, 1500, 12], [980, 1120, 12], [2140, 1300, 10]].forEach(([x, y, r]) => add(x, y, r));
    for (let i = 0; i < 14; i++) { const an = hash(i, 1, 111) * TAU, rr = 80 + hash(i, 2, 112) * 70; add(2340 + Math.cos(an) * rr, 300 + Math.sin(an) * rr * 0.8, 6 + hash(i, 3, 113) * 5, 2); }
    return (FLOWERS = out); }
  /* ======================= a chunk ======================= */
  const I3 = [new Float32Array([1, 0, 0]), new Float32Array([0, 1, 0]), new Float32Array([0, 0, 1]), new Float32Array([0, 0, 0])];
  const itemsOf = list => list.map(mesh => ({ mesh, R0: I3[0], R1: I3[1], R2: I3[2], T: I3[3], alpha: 1, glow: 0, glow2: 0, spill: 0, kind: 0, wear: 1, fx: 0, outline: false }));
  let IT = null, ITS = null;
  const view = (x0, y0) => ({ px: [1, 0, 0], py: [0, 1, -1], pd: [0, 0.008, 0.008], cl: [2 / CH, -1 - 2 * x0 / CH, -2 / CH, 1 + 2 * y0 / CH], v: [0, 0.71, 0.71], lk: [-0.574, -0.313, 0.757], ls: [-0.3, 0.3, 0.9], lr: [0.6, -0.5, 0.6], up: [0, 0, 1], low: lowFx(), t: 0, outline: 0 });
  function paintChunk(cv, cx, cy, res) { if (!on()) return false; const t0 = now();
    try { build(); if (!IT) { IT = itemsOf(MAIN); ITS = itemsOf(STAIRS); }
      const W = cv.width, H = cv.height, x0 = cx * CH, y0 = cy * CH, c = cv.getContext('2d');
      const g = GLM.render(W, H, view(x0, y0), IT); if (!g) { failed('render'); return false; } c.drawImage(g, 0, 0, W, H, 0, 0, W, H);
      const bb = [x0 - 8, y0 - 8, x0 + CH + 8, y0 + CH + 8];
      c.save(); c.scale(res, res); c.translate(-x0, -y0); shadows(c, bb, res); dress(c, bb); inkAll(c, bb, 'ground'); c.restore();   // (v480 TG: the ground's ink under the stairs, which stand in front of it)
      if (RAMPS.some(r => { const zt = Math.max(r.A, r.B) + 20; return r.x - 10 < bb[2] && r.x + r.w + 10 > bb[0] && r.y - zt - 10 < bb[3] && r.y + r.h + 10 > bb[1]; })) { const g2 = GLM.render(W, H, view(x0, y0), ITS); if (g2) c.drawImage(g2, 0, 0, W, H, 0, 0, W, H); }
      c.save(); c.scale(res, res); c.translate(-x0, -y0); inkAll(c, bb, 'stairs'); c.restore();
      const ms = now() - t0; STATS.chunks++; STATS.chunkMs += ms; STATS.lastMs = ms; STATS.maxMs = Math.max(STATS.maxMs, ms); FAILS = 0; return true;
    } catch (e) { failed(e); return false; } }
  /* ---- the baked soft shadows: a low-resolution mask of every caster's shadow on the ground, scaled up (its edges go soft), laid once ---- */
  const SHK = [0.45, 0.2];   // ground offset per pixel of height (the sun from the west-north-west, high)
  const BOX = { oak: [64, 110, 30], apple: [46, 78, 22], cherry: [62, 100, 28], pine: [48, 112, 0], willow: [56, 106, 32] };
  const SHH = { cottage: 150, shed: 70, dojo: 150, shrine: 90, altar: 80, kitchen: 110, stall: 70, workshop: 120, gate: 190, riftgate: 160, hangar: 110, hedge: 60, dome: 120, mine: 100, tent: 100, gym: 110 };
  const PROPH = { bigtree: 0, fountain: 40, well: 34, woodpile: 22, cart: 26, scarecrow: 50, dummy: 44, rack: 34, crystal: 50, torii: 0, cookpot: 18, crates: 22, baskets: 16, workbench: 24, anvil: 20, lumber: 18, sculpture: 60, floatcrystal: 0, runestone: 40, stonelantern: 36, telescope: 40, bench: 14, readingbench: 16, lanternpost: 0, wishingstar: 0, picnic: 6, rocks: 14, statue: 70 };
  let SHC = null, SHC2 = null;
  function geoOf(e) { try { if (typeof hubGeoFor === 'function') return hubGeoFor(e); } catch (x) {} return null; }
  function hull(P) { P = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = []; for (const p of P) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); } for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); } up.pop(); lo.pop(); return lo.concat(up); }
  function shadows(c, bb, res) { const H = HB(), K = 7, mx0 = Math.floor((bb[0] - 40) / (2 * K)) * 2 * K, my0 = Math.floor((bb[1] - 40) / (2 * K)) * 2 * K, sw = Math.ceil((bb[2] + 40 - mx0) / (2 * K)) * 2, shh = Math.ceil((bb[3] + 40 - my0) / (2 * K)) * 2; if (!SHC) SHC = document.createElement('canvas'); if (SHC.width !== sw || SHC.height !== shh) { SHC.width = sw; SHC.height = shh; }
    const g = SHC.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, sw, shh); g.setTransform(1 / K, 0, 0, 1 / K, -mx0 / K, -my0 / K); g.fillStyle = '#000'; let any = false;
    const near = (x0, y0, x1, y1) => x1 > bb[0] - 40 && x0 < bb[2] + 40 && y1 > bb[1] - 40 && y0 < bb[3] + 40;
    const prism = (x0, y0, x1, y1, h, z) => { const ox = SHK[0] * h, oy = SHK[1] * h; if (!near(x0, y0 - z, x1 + ox, y1 + oy - z)) return; const P = hull([[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0 + ox, y0 + oy], [x1 + ox, y0 + oy], [x1 + ox, y1 + oy], [x0 + ox, y1 + oy]]); g.beginPath(); P.forEach((p, i) => i ? g.lineTo(p[0], p[1] - z) : g.moveTo(p[0], p[1] - z)); g.closePath(); g.fill(); any = true; };
    const blob = (x, y, rx, ry, a) => { if (!near(x - rx, y - ry, x + rx, y + ry)) return; g.globalAlpha = a; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill(); g.globalAlpha = 1; any = true; };
    for (const b of H.buildings) { if (noShadow.has(b.kind)) continue; const G = geoOf(b), w = (G && G.w) || b.w, d = (G && G.d) || b.d, top = G && G.top ? G.top : (SHH[b.kind] || 100) + d, h = Math.max(20, top - d * 0.85), z = zAt(b.x, b.y); prism(b.x - w / 2 + 4, b.y - d + 6, b.x + w / 2 - 4, b.y, h * 0.9, z); }
    for (const p of H.props) { if (noShadow.has(p.kind)) continue; const G = geoOf(p); let h = PROPH[p.kind]; if (h == null) h = 20; if (!h || !G || !(G.w > 0 && G.d > 0)) { if (p.kind === 'bigtree') { const z = zAt(p.x, p.y); blob(p.x + 60, p.y + 26 - z, 120, 60, 1); } continue; } const z = zAt(p.x, p.y); prism(p.x - G.w / 2 + 3, p.y - G.d + 3, p.x + G.w / 2 - 3, p.y, h, z); }
    const trees = H.trees.map(([x, y, k, s]) => [x, y, k, s]).concat(H.orchard.map(([x, y]) => [x, y, 'apple', 1]));
    for (const [x, y, kind, s] of trees) { if (noShadow.has('tree')) break; const [hw, h, th] = BOX[kind] || BOX.oak, z = zAt(x, y), hc = (th + h * 0.45) * s; blob(x + SHK[0] * hc, y + SHK[1] * hc - z, hw * 0.92 * s, hw * 0.5 * s, 1); blob(x + 3, y - z + 1, 10 * s, 5 * s, 1); }
    for (const [x, y, s] of H.shrubs) { if (noShadow.has('shrub')) break; const z = zAt(x, y); blob(x + 7 * s, y + 3 - z, 25 * s, 10 * s, 1); }
    for (const [x, y, s] of H.rocks) { if (noShadow.has('rock')) break; const z = zAt(x, y); blob(x + 6 * s, y + 3 - z, 22 * s, 8 * s, 1); }
    // the terraces' walls cast on the ground east and south of them
    for (const T of H.terraces) { const Lh = liftLv(T.lv), pts = T.poly; let area = 0; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; area += p[0] * q[1] - q[0] * p[1]; } const cw = area > 0, ox = SHK[0] * Lh * 0.8, oy = SHK[1] * Lh * 0.8;
      for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length], dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy); let nx = dy / len, ny = -dx / len; if (!cw) { nx = -nx; ny = -ny; } if (nx * SHK[0] + ny * SHK[1] <= 0) continue;
        if (!near(Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[0], q[0]) + ox, Math.max(p[1], q[1]) + oy)) continue; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.lineTo(q[0] + ox, q[1] + oy); g.lineTo(p[0] + ox, p[1] + oy); g.closePath(); g.fill(); any = true; } }
    // the bridges' decks and the dock's pier over the water
    // (only the strip each throws on the water east of it: a prism over their own decks would shade the decks)
    const strip = (x0, y0, x1, y1) => { if (!near(x0, y0, x1, y1)) return; g.fillRect(x0, y0, x1 - x0, y1 - y0); any = true; };
    for (const B of H.bridges) strip(B.x + B.w + 1, B.y + 8, B.x + B.w + 9, B.y + B.h + 2);
    if (H.dock) { const D = H.dock, top = dockTop(D); strip(D.x + 63, top + 6, D.x + 69, D.y + 2); }
    if (!any) return; c.save(); c.globalAlpha = 0.22; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.globalCompositeOperation = 'source-over';
    // (tinted: the mask's black kept in its alpha, recoloured a cool shade)
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = 'rgb(28,38,62)'; g.fillRect(0, 0, sw, shh); g.globalCompositeOperation = 'source-over';
    // (one more softening: down to half and back up)
    if (!SHC2) SHC2 = document.createElement('canvas'); const hw2 = Math.ceil(sw / 2), hh2 = Math.ceil(shh / 2); if (SHC2.width !== hw2 || SHC2.height !== hh2) { SHC2.width = hw2; SHC2.height = hh2; } const g2 = SHC2.getContext('2d'); g2.imageSmoothingEnabled = true; g2.clearRect(0, 0, hw2, hh2); g2.drawImage(SHC, 0, 0, hw2, hh2);
    c.drawImage(SHC, 0, 0, sw, shh, mx0, my0, sw * K, shh * K); c.globalAlpha = 0.12; c.drawImage(SHC2, 0, 0, hw2, hh2, mx0, my0, hw2 * 2 * K, hh2 * 2 * K); c.restore(); void res; }
  /* ---- dressing laid once on a chunk: the sanctuary's inlaid runes, the hidden garden's glow ---- */
  function runes(c, cx, cy, col, lw) { c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'round'; c.lineJoin = 'round'; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + Math.PI / 8, x = cx + Math.cos(a) * 118, y = cy + Math.sin(a) * 64, s = 9; c.save(); c.translate(x, y); c.scale(1, 0.7); c.beginPath(); switch (i % 4) { case 0: c.moveTo(-s, s); c.lineTo(0, -s); c.lineTo(s, s); c.moveTo(-s * 0.5, 0); c.lineTo(s * 0.5, 0); break; case 1: c.moveTo(0, -s); c.lineTo(0, s); c.moveTo(-s, -s * 0.4); c.lineTo(0, s * 0.3); c.lineTo(s, -s * 0.4); break; case 2: c.moveTo(-s, -s); c.lineTo(s, s); c.moveTo(s, -s); c.lineTo(-s, s); c.moveTo(0, -s * 1.2); c.lineTo(0, s * 1.2); break; default: c.arc(0, 0, s * 0.8, 0, TAU); c.moveTo(-s * 1.2, 0); c.lineTo(s * 1.2, 0); } c.stroke(); c.restore(); } c.beginPath(); c.ellipse(cx, cy, 118, 64, 0, 0, TAU); c.lineWidth = lw * 0.6; c.stroke(); }
  const hit = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
  function dress(c, bb) { const sy = 440 - liftLv(2);
    if (hit([1300 - 140, sy - 80, 1300 + 140, sy + 80], bb)) { runes(c, 1300, sy + 1, 'rgba(255,255,255,.35)', 2.4); runes(c, 1300, sy, 'rgba(96,66,170,.55)', 1.8); }
    if (hit([180, 690, 480, 950], bb)) { const g = c.createRadialGradient(330, 820, 10, 330, 820, 110); g.addColorStop(0, 'rgba(140,255,230,.22)'); g.addColorStop(0.5, 'rgba(170,200,255,.12)'); g.addColorStop(1, 'rgba(170,200,255,0)'); c.fillStyle = g; c.beginPath(); c.ellipse(330, 820, 110, 86, 0, 0, TAU); c.fill();
      for (let i = 0; i < 18; i++) { const a = hash(i, 1, 320) * TAU, r = 20 + hash(i, 2, 321) * 80, x = 330 + Math.cos(a) * r, y = 820 + Math.sin(a) * r * 0.75, gg = c.createRadialGradient(x, y, 0, x, y, 9); gg.addColorStop(0, 'rgba(180,255,240,.45)'); gg.addColorStop(1, 'rgba(180,255,240,0)'); c.fillStyle = gg; c.beginPath(); c.arc(x, y, 9, 0, TAU); c.fill(); c.fillStyle = ['#CFFFF3', '#E8D9FF', '#FFF6C8'][i % 3]; c.beginPath(); c.arc(x, y, 1.6, 0, TAU); c.fill(); } } }
  /* ---- the ink on what is built (the town's cel look): terrace rims and wall feet, stairs, parapets and posts, the dock, the farm, the courts ---- */
  function inkAll(c, bb, part) { const H = HB(); c.save(); c.strokeStyle = INK; c.lineJoin = 'round'; c.lineCap = 'round'; c.globalAlpha = 0.85;
    const line = (pts, w, close) => { c.lineWidth = w; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); if (close) c.closePath(); c.stroke(); };
    if (part !== 'stairs') for (const T of H.terraces) { const Lh = liftLv(T.lv), pts = T.poly; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of pts) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); } if (!hit([x0 - 10, y0 - Lh - 10, x1 + 10, y1 + 10], bb)) continue;
      let area = 0; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; area += p[0] * q[1] - q[0] * p[1]; } const cw = area > 0, ramps = allRamps();
      for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length], dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy); let nx = dy / len, ny = -dx / len; if (!cw) { nx = -nx; ny = -ny; }
        const n = Math.max(1, Math.round(len / 10)); let runT = null, runF = null; const flush = () => { if (runT && runT.length > 1) line(runT, 1.6); if (runF && runF.length > 1) line(runF, 1.8); runT = null; runF = null; };
        for (let j = 0; j <= n; j++) { const u = j / n, x = p[0] + dx * u, y = p[1] + dy * u, cut = ramps.some(r => inRect(x - nx * 4, y - ny * 4, r, 1) || inRect(x + nx * 4, y + ny * 4, r, 1)); if (cut) { flush(); continue; }
          (runT = runT || []).push([x + nx * 2.5, y + ny * 2.5 - Lh - 3]); if (ny > 0.3) (runF = runF || []).push([x, y]); }
        flush(); } }
    if (part !== 'ground') for (const r of RAMPS || []) { if (!hit([r.x - 10, r.y - Math.max(r.A, r.B) - 20, r.x + r.w + 10, r.y + r.h + 10], bb)) continue; c.lineWidth = 1.3;
      if (r.ns) { const zN = r.A + 8, zS = (r.A > r.B ? r.B + (r.A - r.B) / Math.max(4, Math.round(r.h / 13)) : r.B) + 8; for (const xx of [r.x, r.x + 7, r.x + r.w - 7, r.x + r.w]) line([[xx, r.y - zN], [xx, r.y + r.h - zS]], 1.3); line([[r.x, r.y + r.h - zS], [r.x + 7, r.y + r.h - zS]], 1.3); line([[r.x + r.w - 7, r.y + r.h - zS], [r.x + r.w, r.y + r.h - zS]], 1.3); }
      else { const zW = r.A + 8, zE = r.B + 8; line([[r.x, r.y + r.h - zW], [r.x + r.w, r.y + r.h - zE]], 1.4); line([[r.x, r.y + r.h - 7 - zW], [r.x + r.w, r.y + r.h - 7 - zE]], 1.1); line([[r.x, r.y - zW], [r.x + r.w, r.y - zE]], 1.2); const gW = Math.min(r.A, r.B, groundZ(r.x, r.y + r.h + 3)), gE = Math.min(r.A, r.B, groundZ(r.x + r.w, r.y + r.h + 3)); line([[r.x + r.w, r.y + r.h - gE + 2], [r.x + r.w, r.y + r.h - zE]], 1.2); line([[r.x, r.y + r.h - gW + 2], [r.x, r.y + r.h - zW]], 1.2); } }
    if (part === 'stairs') { c.restore(); return; }
    for (const B of H.bridges) { if (!hit([B.x - 20, B.y - 30, B.x + B.w + 20, B.y + B.h + 20], bb)) continue; const zd = t => 1.5 + 2.2 * Math.sin(Math.PI * t);
      for (const side of [0, 1]) { const sg = side ? 1 : -1, xi = side ? B.x + B.w - 9 : B.x + 9, xo = side ? B.x + B.w + 1 : B.x - 1, o = [], i2 = []; for (let i = 0; i <= 14; i++) { const t = i / 14, yy = B.y + B.h * t, bx = sg * 6 * Math.sin(Math.PI * t), z = zd(t) + 12; o.push([xo + bx, yy - z]); i2.push([xi + bx, yy - z]); } line(o, 1.5); line(i2, 1.2); line([o[14], [o[14][0], o[14][1] + 18]], 1.2); }
      for (const [qx, qy] of [[B.x - 2, B.y - 2], [B.x + B.w - 12, B.y - 2], [B.x - 2, B.y + B.h - 12], [B.x + B.w - 12, B.y + B.h - 12]]) { c.lineWidth = 1.4; c.strokeRect(qx - 1, qy - 1 - 21, 16, 16); line([[qx - 1, qy + 15 - 21], [qx - 1, qy + 15 + 4]], 1.2); line([[qx + 15, qy + 15 - 21], [qx + 15, qy + 15 + 4]], 1.2); } }
    if (H.dock) { const D = H.dock, top = dockTop(D), px = D.x + 8, pw = 52, ph = D.y - top + 6; if (hit([D.x - 20, top - 30, D.x + D.w + 20, D.y + D.h + 20], bb)) { c.lineWidth = 1.5; c.strokeRect(px - 3, top - 6, pw + 6, ph); c.strokeRect(D.x, D.y - 3.5, D.w, D.h); c.lineWidth = 1.2; c.strokeRect(D.x + 4, D.y + 4 - 16, 7, 7); } }
    const F = farmRect(); if (F && hit(F, bb)) { const [x0, y0, x1, y1] = F; c.lineWidth = 1.3; c.strokeRect(x0 - 3.5, y0 - 3.5 - 4, x1 - x0 + 7, y1 - y0 + 7); c.strokeRect(x0 + 3.5, y0 + 3.5 - 4, x1 - x0 - 7, y1 - y0 - 7); c.globalAlpha = 0.35; for (const [px, py] of H.plots) c.strokeRect(px - 45, py - 70 - 3, 90, 70); c.globalAlpha = 0.85; }
    { const Lh = liftLv(1), cx = 2060, cy = 980 - Lh; if (hit([cx - 180, cy - 100, cx + 180, cy + 100], bb)) { c.lineWidth = 1.4; c.strokeRect(cx - 171, cy - 91 - 3, 342, 182); c.globalAlpha = 0.5; c.strokeRect(cx - 165, cy - 85 - 3, 330, 170); c.globalAlpha = 0.85; } }
    { const Lh = liftLv(2); if (hit([1300 - 180, 440 - Lh - 100, 1300 + 180, 440 - Lh + 100], bb)) { c.lineWidth = 1.4; c.beginPath(); c.ellipse(1300, 440 - Lh, 172, 94, 0, 0, TAU); c.stroke(); } if (hit([2340 - 80, 300 - Lh - 50, 2340 + 80, 300 - Lh + 50], bb)) { c.lineWidth = 1.3; c.beginPath(); c.ellipse(2340, 300 - Lh, 71, 43, 0, 0, TAU); c.stroke(); } }
    if (hit([PLAZA.x - PLAZA.rx - 10, PLAZA.y - PLAZA.ry - 10, PLAZA.x + PLAZA.rx + 10, PLAZA.y + PLAZA.ry + 10], bb)) { c.globalAlpha = 0.45; c.lineWidth = 1.8; c.beginPath(); c.ellipse(PLAZA.x, PLAZA.y, PLAZA.rx + 1, PLAZA.ry + 1, 0, 0, TAU); c.stroke(); }
    c.restore(); }
  /* ======================= the live water (FGFX 808..810, the town's one pass after the ground) ======================= */
  const UNDER = [];
  function fgfx() { if (win('__HUBG_GL') === 0 || win('__HUB_GL') === 0 || win('__HUBG_LIVE') === 0) return null; try { const NM = typeof NIDHOGG_MOVES !== 'undefined' ? NIDHOGG_MOVES : (typeof self !== 'undefined' ? self.NIDHOGG_MOVES : null), F = NM && NM.FGFX; if (!F || !F.usable()) return null; return F; } catch (e) { return null; } }
  let SEGS = null;
  // the river's light quads: contiguous stretches of the smooth line, cut out under the bridges' decks and the dock's pier (each carries its own
  // window across, so a stretch beside the pier stops at the pier)
  function segs() { if (SEGS) return SEGS; const H = HB(), R = riverLine(), hw = H.river.w / 2, hq = hw + 6, out = [], D = H.dock, dt = D ? dockTop(D) : 0;
    for (let i = 0; i < R.length - 1; i++) { const a = R[i], b = R[i + 1], mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, len = Math.hypot(b.x - a.x, b.y - a.y); if (len < 0.5) continue; const tx = (b.x - a.x) / len, ty = (b.y - a.y) / len, nx = -ty, ny = tx;
      let lo = -hq, hi = hq; if (H.bridges.some(B => Math.max(a.x, b.x) > B.x - 3 && Math.min(a.x, b.x) < B.x + B.w + 3)) continue;
      if (D && Math.max(a.x, b.x) > D.x + 4 && Math.min(a.x, b.x) < D.x + 64) hi = Math.min(hi, (dt - my) / Math.max(0.3, ny));
      if (hi - lo < 4) continue; out.push({ x: mx + nx * (lo + hi) / 2, y: my + ny * (lo + hi) / 2, tx, ty, nx, ny, hl: len / 2 + 4, hv: (hi - lo) / 2, dv: (lo + hi) / 2, s: (a.s + b.s) / 2, hq }); }
    return (SEGS = out); }
  // the water's quads (in hubC's CSS px, as the 2D path's numbers)
  function quads(Q, cam, k, W, H, t, rings) { if (!HB() || !on()) return 0; const sx = wx => (wx - cam.x) * k + W / 2, sy = wy => (wy - cam.y) * k + H / 2, x0 = cam.x - W / 2 / k - 80, x1 = cam.x + W / 2 / k + 80, y0 = cam.y - H / 2 / k - 80, y1 = cam.y + H / 2 / k + 120; let n = 0;
    for (const s of segs()) { if (s.x < x0 - 60 || s.x > x1 + 60 || s.y < y0 - 60 || s.y > y1 + 60) continue; const q1 = Math.round(s.hv * 10) * 1000 + s.hl, q2 = s.hq + 1000 * Math.round(s.dv + 500);
      Q.quad(808, sx(s.x), sy(s.y), s.tx * s.hl * k, s.ty * s.hl * k, s.nx * s.hv * k, s.ny * s.hv * k, '#FFFFFF', 1, s.s / 100, q1, q2); n++; }
    for (const r of rings || []) { const X = sx(r.x), Y = sy(r.y); if (X < -80 || X > W + 80 || Y < -80 || Y > H + 80) continue; const R2 = (3 + r.r) * k; Q.quad(809, X, Y, R2, 0, 0, R2 * 0.5, '#E8F6FF', 0.9, r.t / r.dur); n++; }
    const fl = globalThis.HubGeo && globalThis.HubGeo.fountainLive; if (!fl) for (const p of HB().props) if (p.kind === 'fountain') { const X = sx(p.x), Y = sy(p.y - 16); if (X < -80 || X > W + 80 || Y < -80 || Y > H + 80) continue; for (let i = 0; i < 3; i++) { const u = (t * 0.45 + i / 3) % 1; Q.quad(809, X, Y, 44 * k, 0, 0, 22 * k, '#FFFFFF', 0.55, u); n++; } }
    { const X = sx(1300), Y = sy(440 - liftLv(2)); if (X > -300 && X < W + 300 && Y > -200 && Y < H + 200) { Q.quad(810, X, Y, 140 * k, 0, 0, 76 * k, '#BE96FF', 0.9); n++; } }
    { const X = sx(330), Y = sy(820); if (X > -200 && X < W + 200 && Y > -200 && Y < H + 200) { Q.quad(0, X, Y, 120 * k, 0, 0, 96 * k, '#96FFEB', 0.16 + 0.1 * Math.sin(t * 0.8)); n++; } }
    for (const fn of UNDER) { try { fn(Q, cam, k, W, H, t); } catch (e) {} }
    STATS.live++; STATS.quads = n; return n; }
  // without HubGPU (24e) the pass is this kit's own
  function live(c, cam, k, W, H, t, rings) { if (!HB() || lowFx() || !on()) return false; const F = fgfx(); if (!F) return false; const Q = F.begin(c, null); quads(Q, cam, k, W, H, t, rings); F.flush(c); return true; }
  // 24c asks each frame whether the water is the GPU's (else it draws its 2D water): with HubGPU the quads ride its one ground pass (laid
  // by the core right after the ground, before anything standing), otherwise this kit lays its own pass here
  /* ---- chunks ahead of the camera (round 2): in play 24c paints at most ONE new chunk a frame (a flat grass fill shows until it is ready);
     the band of cells just ahead of the walking direction (and the whole ring while the town warms) is queued on HubGPU's bake queue (run
     in its warm-up and in a few ms a frame in play, nearest first), never more than the chunk cache holds, a stale cell skipped; without HubGPU this kit paints one every other frame ---- */
  let PREV = null, VEL = [0, 0], LASTQ = 0, OWNQ = [], OWNF = 0;
  function plan(c, cam, k, W, H) { const Ld = LAND(); if (!Ld || !Ld.chunk || !Ld.chunkFill) return; if (win('__HUBG_PLAN') === 0) { Ld.playChunks = 2; return; } Ld.playChunks = 1;   // (0 for the rest of a frame whose queue already painted one)
    const m = c.getTransform ? c.getTransform() : null, S = Math.min(3, Math.max(1, (m && m.a) || 1)), HG = globalThis.HubGPU, viaQ = !!(HG && HG.bake && HG.on && HG.on());
    if (PREV) { VEL[0] = VEL[0] * 0.8 + (cam.x - PREV[0]) * 0.2; VEL[1] = VEL[1] * 0.8 + (cam.y - PREV[1]) * 0.2; } PREV = [cam.x, cam.y];
    if (!viaQ && OWNQ.length && ++OWNF % 2 === 0) { const q = OWNQ.shift(); if (!Ld.chunk(q[0], q[1], k, S, false)) { Ld.chunk(q[0], q[1], k, S, true); STATS.ahead++; } }
    const t = now(); if (t - LASTQ < 200) return; LASTQ = t;
    const x0 = cam.x - W / 2 / k, x1 = cam.x + W / 2 / k, y0 = cam.y - H / 2 / k, y1 = cam.y + H / 2 / k, c0 = Math.floor(x0 / CH), c1 = Math.floor(x1 / CH), r0 = Math.floor(y0 / CH), r1 = Math.floor(y1 / CH), Hb = HB();
    const sp = Math.hypot(VEL[0], VEL[1]), dx = sp > 0.4 && Math.abs(VEL[0]) > sp * 0.35 ? Math.sign(VEL[0]) : 0, dy = sp > 0.4 && Math.abs(VEL[1]) > sp * 0.35 ? Math.sign(VEL[1]) : 0;
    // the view's cells; when walking, the band of cells just ahead (and the diagonal); the whole ring only while the town warms (entry)
    const warmNow = !!(HG && HG.warming), cells = [], seen = new Set(), add = (cx, cy, inV) => { const key = cx + ',' + cy; if (seen.has(key) || cx < -1 || cy < -1 || cx * CH > Hb.W + CH || cy * CH > Hb.H + CH) return; seen.add(key); cells.push([cx, cy, inV, Math.hypot((cx + 0.5) * CH - cam.x, (cy + 0.5) * CH - cam.y)]); };
    for (let cy = r0; cy <= r1; cy++) for (let cx = c0; cx <= c1; cx++) add(cx, cy, true);
    // (only once the view's edge is within 0.6 of a chunk of that band: painted just ahead of need, not on every turn)
    const LEAD = CH * 0.6, cdx = dx > 0 ? c1 + 1 : c0 - 1, rdy = dy > 0 ? r1 + 1 : r0 - 1, nx = dx && (dx > 0 ? cdx * CH - x1 : x0 - (cdx + 1) * CH) < LEAD, ny = dy && (dy > 0 ? rdy * CH - y1 : y0 - (rdy + 1) * CH) < LEAD;
    if (nx) for (let cy = r0; cy <= r1; cy++) add(cdx, cy, false);
    if (ny) for (let cx = c0; cx <= c1; cx++) add(cx, rdy, false);
    if (nx && ny) add(cdx, rdy, false);
    if (warmNow) for (let cy = r0 - 1; cy <= r1 + 1; cy++) for (let cx = c0 - 1; cx <= c1 + 1; cx++) add(cx, cy, false);
    cells.sort((a, b2) => (a[2] ? 0 : 1) - (b2[2] ? 0 : 1) || a[3] - b2[3]);
    const F = Ld.chunkFill(), per = Math.pow(Math.round(CH * k * S), 2), room = Math.max(4, Math.floor(F.cap / per) - 2); if (!viaQ) OWNQ = [];
    // (a queued cell is painted only if it is still near the view when its turn comes: the walker may have turned)
    const near = (cx, cy) => { const H2 = globalThis.HubCore && HubCore.hub, cm = H2 && H2.cam; if (!cm) return true; const kk = H2.k || k, vx0 = cm.x - (H2.W || W) / 2 / kk, vx1 = cm.x + (H2.W || W) / 2 / kk, vy0 = cm.y - (H2.H || H) / 2 / kk, vy1 = cm.y + (H2.H || H) / 2 / kk;
      return cx >= Math.floor(vx0 / CH) - 1 && cx <= Math.floor(vx1 / CH) + 1 && cy >= Math.floor(vy0 / CH) - 1 && cy <= Math.floor(vy1 / CH) + 1; };
    for (let i = 0; i < cells.length && i < room; i++) { const [cx, cy, inV] = cells[i]; if (Ld.chunk(cx, cy, k, S, false)) continue; const key = 'tg:chunk|' + cx + ',' + cy + '|' + k.toFixed(3) + '|' + S;
      if (viaQ) { if (!HG.queued(key)) { HG.bake(key, () => { if (!Ld.chunk(cx, cy, k, S, false) && near(cx, cy)) { Ld.chunk(cx, cy, k, S, true); STATS.ahead++; Ld.playChunks = 0; } return true; }, { x: (cx + 0.5) * CH, y: (cy + 0.5) * CH, pri: inV ? -1 : 0 }); STATS.queued++; } }
      else if (!inV) OWNQ.push([cx, cy]); } }
  let RINGS = null, PAINTER = false, HOOKED = false;
  function liveOK(c, cam, k, W, H, t, rings) { RINGS = rings; if (!HB() || !on()) return false; try { plan(c, cam, k, W, H); } catch (e) {} if (lowFx()) return false; const HG = globalThis.HubGPU;
    if (HG && HG.ground) { if (!PAINTER) { PAINTER = true; HG.ground('tg-water', (Q, V) => { quads(Q, V.cam, V.k, V.W, V.H, V.t, RINGS); }); } let p = false; try { p = !!HG.passOn(); } catch (e) {} return p && !!fgfx(); }
    return live(c, cam, k, W, H, t, rings); }
  function hook() { if (HOOKED) return; const HG = globalThis.HubGPU; if (!HG || !HG.onRelease) return; HOOKED = true; try { HG.onRelease(release); } catch (e) {} }
  function addUnder(fn) { if (typeof fn === 'function' && !UNDER.includes(fn)) UNDER.push(fn); }
  function release() { try { if (typeof GLM !== 'undefined' && GLM.free) for (const m of [...(MAIN || []), ...(STAIRS || [])]) GLM.free(m); } catch (e) {} }
  return { paintChunk, live, liveOK, quads, on, soft, release, addUnder, noShadow, build, riverLine, get stats() { return Object.assign({ on: on(), soft: SOFT, nogl: NOGL }, STATS); } };
})();
globalThis.HUB_GROUND = HUB_GROUND;
