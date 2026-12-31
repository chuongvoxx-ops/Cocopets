/* ---------- Ancient Forest: the world (W1). docs/FOREST.md is the engineering map; 30c-forest-terrain.js is the ground, baked.
   Three things live here:
     AF.terrain   AF_TERRAIN decoded once a page into typed arrays and kept (the ground is the same on every entry, so nothing is
                  built twice and nothing is ever generated): get() -> { MW, MH, K (kind a tile), G (the engine's tile types), H (height
                  of the ground sheet, 1/Q m, NOH where none), BI, pats (overlap patches), ... } and map(F) -> the engine's map object.
     'world'      the module (AF.mod): heights, floors, the walk rule, falls, sectors, the ground's drawing. What the others read is the
                  interface of FOREST.md 5.3 (tile, h, floorAt, sameFloor, los, canStand, where, band, line, along, safe, foothold, level,
                  prewarm, cutaway) plus place, zOf, surfaces, sector, drop. What the ENGINE asks (20b's FR.* hooks) is `world.engine`:
                  block, blocked, move, los, flow, petMode, air, land, holds, canHit, canHurt, sees, hides, canPick, chunk, backdrop.
                  A composer copies every module's `engine` members onto the stage module it hands the engine (first in AF.ORDER wins).
     AF.game      only if no composer is there when this file loads (30k replaces it): the bare one, enough to walk the region and to
                  test the world alone.
   THE RULES (units: tiles across, 1 tile = 2 m; heights in 1/Q m, Q = 4; 8 height units = one tile of drawn height).
     Floors.  A tile can hold several walk surfaces: the ground sheet (floor 0) and overlap patches (floors 1..n) over it. A body
              carries its own height e.afq (units) and floor e.fl; where it stands is the highest surface not above it. Nothing ever
              snaps to the highest surface at an XY: under a limb you stay under it.
     Walking. The centre of a walker crosses onto a neighbouring tile if a surface there is no more than STEP (4 units, 1 m) above it;
              the pet also takes any drop (it falls onto the lower tile, no damage), a monster no more than STEP down. A body's circle
              is stopped by a tile with no surface at all (solid forest, open air, water) and by a ledge more than WALL (6 units,
              1.5 m) above it; the bake leaves no 4-neighbour step of 5 or 6 units except shelf perches.
     Air.     In a hop the pet moves as a flier: open air and water do not stop it, solid does, and so does ground higher than the
              pet is at that moment (plus a forgiving quarter metre). The ground under it is followed in absolute height: over a
              higher shelf or a lower one the arc is rebased, so the hop ends on whatever is under it (air). At touch-down (land):
              ground under it -> it stands; else a spot within three quarters of a tile -> it is set there; else the fall rule.
     Falls.   A real lower walkway first (the bake's catch list, then any walk surface at least a metre lower within 2.5 tiles): the
              pet drops onto it. Otherwise back to its most recent stable foothold on the floor it left, outside active hitboxes,
              with one second of recovery. Nothing is healed, reset or paid; it is never set somewhere it has not stood.
     Sight.   No hit, target, pickup or aggro between surfaces more than 3 m apart in height, nor through a patch; los also stops at
              solid tiles and at ground standing more than 1.5 m over the sight line.
   Drawing (plain for now; the art is pass 3): the ground in the engine's own chunk cache (band colours, a path texture, pad rims,
   water), height read from cliff faces under southern edges, cast and contact shadows and a height tint; overlap patches as decks
   over the ground, cut away to an outline while the pet is under them. Canvas 2D like the engine's ground; nothing per frame but
   the decks. lowFx and reduced motion thin the dust and drop the shake. ---------- */
AF.terrain = (() => {
  const NOH = -32768;
  let T = null;
  function decode() {
    const t0 = typeof performance !== 'undefined' ? performance.now() : 0, Q = AF_TERRAIN, MW = Q.MW, MH = Q.MH, N = MW * MH, SEC = Q.SECTOR, SW = MW / SEC, SH = MH / SEC;
    const A = new Int8Array(128).fill(-1); { let v = 0; for (let c = 35; c < 127; c++) if (c !== 60 && c !== 92) A[c] = v++; }
    const K = new Uint8Array(N), G = new Uint8Array(N), H = new Int16Array(N).fill(NOH), BI = new Uint8Array(N);
    const WK = [0, 1, 1, 1, 1, 1, 1, 0, 0];
    const varint = (s, p) => { let m = 0, mul = 1; for (;;) { const d = A[s.charCodeAt(p.i++)]; if (d >= 45) { m += (d - 45) * mul; mul *= 45; } else return m + d * mul; } };
    { const s = Q.tiles, p = { i: 0 }; let i = 0; while (p.i < s.length) { const v = A[s.charCodeAt(p.i++)], k = v % 9, low = (v - k) / 9; let n = low + 1; if (low === 9) n = 10 + varint(s, p); if (k) K.fill(k, i, i + n); i += n; }
      if (i !== N) throw new Error('AF_TERRAIN.tiles: ' + i + ' of ' + N); }
    for (let i = 0; i < N; i++) G[i] = WK[K[i]] ? 1 /* T_FLOOR */ : K[i] >= 7 ? 2 /* T_GAP */ : 0 /* T_SOLID */;
    { const s = Q.h, p = { i: 0 }; let zeros = 0, n = 0;
      for (let i = 0; i < N; i++) { if (!WK[K[i]]) continue; n++;
        const pred = (i % MW && WK[K[i - 1]]) ? H[i - 1] : (i >= MW && WK[K[i - MW]]) ? H[i - MW] : 0; let v = 0;
        if (zeros > 0) zeros--; else { const c = A[s.charCodeAt(p.i++)]; if (c >= 60) zeros = c - 59; else v = c === 58 ? 58 + varint(s, p) : c; }
        H[i] = pred + ((v & 1) ? -((v + 1) >> 1) : (v >> 1)); }
      if (n !== Q.walk || p.i !== s.length || zeros) throw new Error('AF_TERRAIN.h: ' + n + ' of ' + Q.walk); }
    /* the district of each sector, and through it the band's land for every tile (the engine's BI) */
    const secD = new Uint8Array(SW * SH); for (let i = 0; i < SW * SH; i++) secD[i] = A[Q.secD.charCodeAt(i)];
    const BAND = d => { const b = AF.D.districts[d - 1].band; return b === 'Shorelines' ? 0 : b === 'Lower Forest' ? 1 : 2; };
    const bandOf = new Uint8Array(13); for (let d = 1; d <= 12; d++) bandOf[d] = BAND(d);
    if (typeof BIOME_ORDER !== 'undefined') { const bi = ['afshore', 'aflower', 'afhigh'].map(k => Math.max(0, BIOME_ORDER.indexOf(k)));
      for (let sy = 0; sy < SH; sy++) for (let sx = 0; sx < SW; sx++) { const v = bi[bandOf[secD[sy * SW + sx]]]; for (let y = sy * SEC; y < (sy + 1) * SEC; y++) BI.fill(v, y * MW + sx * SEC, y * MW + (sx + 1) * SEC); } }
    /* overlap patches, and which sectors hold any (a tile test looks no further where there are none) */
    const patSec = new Uint8Array(SW * SH);
    const pats = Q.patches.map(p => { const o = { fl: p[0], x: p[1], y: p[2], w: p[3], h: p[4], ref: p[5], hq: Int16Array.from(p[6]), cut: 0 };
      for (let y = o.y; y < o.y + o.h; y++) for (let x = o.x; x < o.x + o.w; x++) if (o.hq[(y - o.y) * o.w + (x - o.x)] >= 0) patSec[(y >> 4) * SW + (x >> 4)] = 1;
      return o; });
    const secRefs = new Map(); for (const r of Q.secRefs) secRefs.set(r[0], r.slice(1));
    /* (FA-blend) WHERE ONE LAND PASSES INTO THE NEXT (the user: 'transition between each area could be blended better, smoother and more gradual'). shares: how much of each
       district lies in the square of r tiles either way of a place, so a share runs evenly from 0 to 1 over 2 r tiles across a sector line: [d, share, d, share, ...], the most first.
       over: that share broken into patches that thicken as one goes (0 the first land .. 1 the second; d1 < d2, so that everyone asks alike). look: the district a plant or a
       blade there belongs to; j -1..1, its own dice. Everything that is only seen asks these; whatever counts (where one is, names, packs) keeps to the sectors */
    const LAND = 16 /* (the user: 'The transition should be even more gradual': twice what it was) */, h1 = (x, y, n) => { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(n, 1274126177)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }, vn1 = (x, y, n) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = h1(i, j, n) * (1 - u) + h1(i + 1, j, n) * u, b = h1(i, j + 1, n) * (1 - u) + h1(i + 1, j + 1, n) * u; return a * (1 - v) + b * v; };
    const part = (x, y, r) => { const x0 = x - r, x1 = x + r, y0 = y - r, y1 = y + r, a0 = Math.floor(x0 / SEC), a1 = Math.ceil(x1 / SEC) - 1, b0 = Math.floor(y0 / SEC), b1 = Math.ceil(y1 / SEC) - 1, L = []; for (let b = b0; b <= b1; b++) for (let a = a0; a <= a1; a++) { const d = secD[Math.max(0, Math.min(SH - 1, b)) * SW + Math.max(0, Math.min(SW - 1, a))], w = (Math.min(x1, (a + 1) * SEC) - Math.max(x0, a * SEC)) * (Math.min(y1, (b + 1) * SEC) - Math.max(y0, b * SEC)) / (4 * r * r); let k = 0; while (k < L.length && L[k] !== d) k += 2; if (k < L.length) L[k + 1] += w; else L.push(d, w); }
      for (let i = 2; i < L.length; i += 2) for (let k = i; k > 0 && L[k + 1] > L[k - 1]; k -= 2) { const d = L[k], w = L[k + 1]; L[k] = L[k - 2]; L[k + 1] = L[k - 1]; L[k - 2] = d; L[k - 1] = w; } return L; };
    /* (where a third land is near the square draws in, half and half again: a ground picture holds two lands, and two pictures side by side must agree) */
    const draw = (x, y, r) => { const L = part(x, y, r); if (L.length < 6 || r <= 2) return L; const k = Math.min(1, L[5] * 10), M = draw(x, y, r / 2); for (let i = 1; i < L.length; i += 2) L[i] *= 1 - k; for (let i = 0; i < M.length; i += 2) { const q = L.indexOf(M[i]); L[q + 1] += M[i + 1] * k; }
      const P = []; for (let i = 0; i < L.length; i += 2) if (L[i + 1] > 0) P.push([L[i], L[i + 1]]); P.sort((a, b) => b[1] - a[1]); return [].concat(...P); };
    const shares = (x, y, r) => (r ? part(x, y, r) : draw(x, y, LAND));
    const over = (x, y, w1, w2) => { const t = w1 + w2; if (!(t > 0)) return 0; const v = w2 / t; return v <= 0 ? 0 : v >= 1 ? 1 : v + (vn1(x * 0.21, y * 0.21, 9) * 0.30 + vn1(x * 0.50, y * 0.50, 10) * 0.40 + vn1(x * 1.15, y * 1.15, 11) * 0.30 - 0.5) * 1.5 * Math.min(1, 4 * Math.min(v, 1 - v)); /* (at the very ends the patches die away) */ };
    const look = (x, y, j) => { const L = shares(x, y); if (L.length < 4 || L[3] < 0.01) return L[0]; const a = L[0] < L[2] ? 0 : 2, b = 2 - a; return over(x, y, L[a + 1], L[b + 1]) + (j || 0) * 0.34 > 0.5 ? L[b] : L[a]; };
    /* the two lands of a picture of n tiles from (x, y): those with the largest share over it, the lower number first (one land: twice) */
    const pair = (x, y, n) => { const W = new Map(); for (let j = 0; j <= 4; j++) for (let i = 0; i <= 4; i++) { const L = shares(x + i / 4 * n, y + j / 4 * n); for (let k = 0; k < L.length; k += 2) W.set(L[k], (W.get(L[k]) || 0) + L[k + 1]); } const P = [...W].filter(q => q[1] > 1e-6).sort((a, b) => b[1] - a[1] || a[0] - b[0]); return [P[0][0], (P[1] || P[0])[0]].sort((a, b) => a - b); };
    return { shares, over, look, pair, NOH, MW, MH, N, SEC, SW, SH, Q: Q.Q, STEP: Q.STEP, WALL: 6, K, G, H, BI, WK, secD, bandOf, pats, patSec, secRefs, raw: Q, ms: typeof performance !== 'undefined' ? performance.now() - t0 : 0,
      bytes: K.byteLength + G.byteLength + H.byteLength + BI.byteLength + secD.byteLength + patSec.byteLength + pats.reduce((s, p) => s + p.hq.byteLength, 0) };
  }
  const get = () => T || (T = decode());
  /* the engine's map (20b create): the same fields a rift's hand-drawn map has. The tile arrays are the decoded ones, shared by
     every entry: forest tiles never change (a breakable is an object with its own collider, never a tile) */
  function map(F) {
    const t = get(), o = (F && F.forest) || {}, tent = AF.pad(1, 'P'), s = o.start && isFinite(o.start.x) && isFinite(o.start.y) ? o.start : tent;
    return { MW: t.MW, MH: t.MH, G: t.G, BI: t.BI, RM: null, props: new Map(), rooms: [], start: { x: s.x, y: s.y }, bossAt: null, arena: 0, lights: [], decals: [], pots: [], packs: [], hazards: [], shrines: [], nests: [],
      gremlin: null, traps: [], stones: [], sec: F.biome, ter: F.biome, forest: true };
  }
  return { get, map, NOH };
})();

/* ---- the three lands (the engine's BIOMES: a stage's fog, grade, dust; a tile's land through M.BI). rift: true keeps them out of
   the Tower's rolled floors ---- */
if (typeof BIOMES !== 'undefined') {
  const base = { rift: true, out: false, dark: 0, gap: 'pit', hazard: 'thorns', props: [], deco: '#FFE9A8' };
  BIOMES.afshore = Object.assign({}, base, { name: 'Ancient Forest · Shorelines', bg: '#8FCFD6', ambient: 'motes', accent: '#F2C766', light: '#FFF3C4', floor: ['#D9C894', '#DFCF9E', '#D2C08A'], grout: '#B9A774', hi: '#F2E6BE', top: '#8DB36A', face: '#A8946A', faceD: '#7C6A48', cliff: '#A8946A', mud: ['#B9A77C', '#C2B086'], grade: 'rgba(255,230,160,.05)', fog: '#274B52', darkRGB: '10,30,34' });
  BIOMES.aflower = Object.assign({}, base, { name: 'Ancient Forest · Lower Forest', bg: '#1F4A3A', ambient: 'leaves', accent: '#9BE07A', light: '#D8FF8A', floor: ['#5F8A4A', '#668F50', '#588244'], grout: '#42663A', hi: '#8FBF6A', top: '#3E7A3A', face: '#5A4632', faceD: '#3B2E22', cliff: '#5A4632', mud: ['#5C4B33', '#66543A'], grade: 'rgba(60,140,80,.06)', fog: '#0F2A1E', darkRGB: '6,22,12' });
  BIOMES.afhigh = Object.assign({}, base, { name: 'Ancient Forest · High Forest', bg: '#9FD6C8', ambient: 'petals', accent: '#FFD98A', light: '#FFFFD8', floor: ['#7FA256', '#86A95C', '#789A50'], grout: '#5E7C40', hi: '#B5D683', top: '#4E8A44', face: '#6B5236', faceD: '#3F2F20', cliff: '#6B5236', mud: ['#6C5A3C', '#756244'], grade: 'rgba(255,255,200,.05)', fog: '#1C3A2C', darkRGB: '10,26,16' });
  for (const id of ['afshore', 'aflower', 'afhigh']) { if (!BIOME_ORDER.includes(id)) BIOME_ORDER.push(id); if (typeof DARK_COL !== 'undefined') DARK_COL[id] = BIOMES[id].darkRGB; }
}
AF.save.reg('world', { init: () => ({ seen: 0 }), clean: o => ({ seen: (o && o.seen) & 4095 }) });   /* (seen: the districts the pet has stood in, a bit each) */

AF.mod('world', (X, made) => {
  const T = AF.terrain.get(), { NOH, MW, MH, SEC, SW, SH, K, H, WK, pats, patSec, secD, bandOf } = T, STEP = T.STEP, WALL = T.WALL, LIP = 1, QM = T.Q;
  const me = X.me, g = X.g, D = AF.D;
  const low = () => !!(typeof st !== 'undefined' && st && st.lowFx), calm = () => typeof reduceMotion !== 'undefined' && !!reduceMotion;
  const stats = { chunks: 0, chunkMs: 0, moves: 0, petHits: 0, flows: 0, flowMs: 0, falls: 0, drops: 0, deckDraws: 0 };

  /* ---------- surfaces ---------- */
  let bfl = 0;   // the floor of the surface the last query returned
  /* the highest surface at a tile no higher than lim (units), NOH if none */
  function best(tx, ty, lim) {
    if (tx < 0 || ty < 0 || tx >= MW || ty >= MH) return NOH;
    let h = NOH; bfl = 0; const gh = H[ty * MW + tx]; if (gh !== NOH && gh <= lim) h = gh;
    if (patSec[(ty >> 4) * SW + (tx >> 4)]) for (let i = 0; i < pats.length; i++) { const p = pats[i], px = tx - p.x, py = ty - p.y; if (px >= 0 && py >= 0 && px < p.w && py < p.h) { const v = p.hq[py * p.w + px]; if (v >= 0 && v <= lim && v > h) { h = v; bfl = p.fl; } } }
    return h;
  }
  /* the lowest surface at a tile, NOH if it has none */
  function lowest(tx, ty) {
    if (tx < 0 || ty < 0 || tx >= MW || ty >= MH) return NOH;
    let h = H[ty * MW + tx];
    if (patSec[(ty >> 4) * SW + (tx >> 4)]) for (let i = 0; i < pats.length; i++) { const p = pats[i], px = tx - p.x, py = ty - p.y; if (px >= 0 && py >= 0 && px < p.w && py < p.h) { const v = p.hq[py * p.w + px]; if (v >= 0 && (h === NOH || v < h)) h = v; } }
    return h;
  }
  /* the surface at a tile nearest a height */
  function nearest(tx, ty, zq) {
    if (tx < 0 || ty < 0 || tx >= MW || ty >= MH) return NOH;
    let h = H[ty * MW + tx]; bfl = 0;
    if (patSec[(ty >> 4) * SW + (tx >> 4)]) for (let i = 0; i < pats.length; i++) { const p = pats[i], px = tx - p.x, py = ty - p.y; if (px >= 0 && py >= 0 && px < p.w && py < p.h) { const v = p.hq[py * p.w + px]; if (v >= 0 && (h === NOH || Math.abs(v - zq) < Math.abs(h - zq))) { h = v; bfl = p.fl; } } }
    return h;
  }
  /* the surface of one floor at a tile */
  function onFloor(tx, ty, fl) {
    if (tx < 0 || ty < 0 || tx >= MW || ty >= MH) return NOH;
    if (!fl) return H[ty * MW + tx];
    for (let i = 0; i < pats.length; i++) { const p = pats[i]; if (p.fl !== fl) continue; const px = tx - p.x, py = ty - p.y; if (px >= 0 && py >= 0 && px < p.w && py < p.h) { const v = p.hq[py * p.w + px]; if (v >= 0) return v; } }
    return NOH;
  }
  const patchOver = (tx, ty, zq) => { if (tx < 0 || ty < 0 || tx >= MW || ty >= MH || !patSec[(ty >> 4) * SW + (tx >> 4)]) return null; for (let i = 0; i < pats.length; i++) { const p = pats[i], px = tx - p.x, py = ty - p.y; if (px >= 0 && py >= 0 && px < p.w && py < p.h) { const v = p.hq[py * p.w + px]; if (v >= 0 && v > zq + WALL) return p; } } return null; };

  /* ---------- a body's height and floor ---------- */
  /* (a body moved by something else: a teleport, a leap, a ride: it is found again on the surface nearest the height it had) */
  function sync(e) {
    if (e.afx === e.x && e.afy === e.y && e.afq !== undefined) return;
    const tx = Math.floor(e.x), ty = Math.floor(e.y), hint = e.afq !== undefined ? e.afq : e.af && e.af.z != null ? e.af.z * QM : me.afq !== undefined && e !== me ? me.afq : 0;
    const h = nearest(tx, ty, hint); if (h !== NOH) { e.afq = h; e.fl = bfl; } else if (e.afq === undefined) { e.afq = hint; e.fl = 0; }
    e.afx = e.x; e.afy = e.y;
  }
  /* set a body down at a place and a height (metres), on the surface nearest it: a spawn, a Traverse landing, a camp return */
  function place(e, x, y, z) { e.x = x; e.y = y; e.afq = z == null ? (e.afq !== undefined ? e.afq : 0) : Math.round(z * QM); e.afx = e.afy = NaN; sync(e); return e; }
  const zOf = e => { sync(e); return e.afq / QM; };

  /* ---------- the walk rule ---------- */
  /* is a tile a wall to a circle: mode 0 a walker at height zq, mode 1 a flier at altitude A */
  function wall(tx, ty, mode, zq, A) {
    if (tx < 0 || ty < 0 || tx >= MW || ty >= MH) return true;
    const lo = lowest(tx, ty);
    if (mode === 1) return lo === NOH ? K[ty * MW + tx] === 0 : lo > A;
    return lo === NOH || lo > zq + WALL;
  }
  /* would the circle, moved from (ox, oy) to (nx, ny), press further into a wall */
  function pressed(ox, oy, nx, ny, r, mode, zq, A) {
    const x0 = Math.floor(nx - r), x1 = Math.floor(nx + r), y0 = Math.floor(ny - r), y1 = Math.floor(ny + r), rr = r * r;
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
      if (!wall(tx, ty, mode, zq, A)) continue;
      const cx = nx < tx ? tx : nx > tx + 1 ? tx + 1 : nx, cy = ny < ty ? ty : ny > ty + 1 ? ty + 1 : ny, dn = (nx - cx) * (nx - cx) + (ny - cy) * (ny - cy);
      if (dn >= rr) continue;
      const px = ox < tx ? tx : ox > tx + 1 ? tx + 1 : ox, py = oy < ty ? ty : oy > ty + 1 ? ty + 1 : oy, d0 = (ox - px) * (ox - px) + (oy - py) * (oy - py);
      if (dn < d0 - 1e-12) return true;
    }
    return false;
  }
  const hopping = () => !!(me.jump && me.jump.kind === 'hop');
  /* a flier's altitude: the pet in a hop is as high as it is drawn; a flying monster two metres up; a knocked body just clears a step */
  const altOf = e => e.afq + (e === me ? Math.max(0, me.z || 0) * 8 + LIP : e.mv === 1 ? 8 : STEP);
  let dropping = false, dropV = 0;
  function step(e, nx, ny, mode) {
    const ox = e.x, oy = e.y, zq = e.afq, pet = e === me;
    if (mode === 1) { const A = altOf(e); if (pressed(ox, oy, nx, ny, e.r, 1, zq, A)) return false; e.x = nx; e.y = ny;
      if (!pet || !hopping()) { const tx = Math.floor(nx), ty = Math.floor(ny); if (tx !== Math.floor(ox) || ty !== Math.floor(oy)) { const b = best(tx, ty, A); if (b !== NOH) { e.afq = b; e.fl = bfl; } } }   /* (the pet's hop is followed in air()) */
      return true; }
    const tx = Math.floor(nx), ty = Math.floor(ny); let nz = zq, nfl = e.fl | 0;
    if (tx !== Math.floor(ox) || ty !== Math.floor(oy)) { const b = best(tx, ty, zq + STEP); if (b === NOH) return false; if (!pet && b < zq - STEP && !e.afDrop) return false; nz = b; nfl = bfl; }
    if (pressed(ox, oy, nx, ny, e.r, 0, nz > zq ? nz : zq, 0)) return false;
    e.x = nx; e.y = ny;
    if (nz !== zq || nfl !== (e.fl | 0)) { e.afq = nz; e.fl = nfl; if (pet && zq - nz > STEP) drop((zq - nz) / 8); }
    return true;
  }
  /* (H3) the engine's moveEnt: the same axis-separated steps of at most a fifth of a tile */
  function move(e, dx, dy, mode) {
    stats.moves++; sync(e);
    if (mode === 2) { e.x += dx; e.y += dy; e.afx = e.x; e.afy = e.y; return false; }
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 0.2)), sx = dx / n, sy = dy / n; let hit = false;
    for (let i = 0; i < n; i++) { if (sx && !step(e, e.x + sx, e.y, mode)) hit = true; if (sy && !step(e, e.x, e.y + sy, mode)) hit = true; }
    e.afx = e.x; e.afy = e.y; if (hit && e === me) stats.petHits++;
    return hit;
  }
  /* (H3) blocked(x, y, r, mode) asked without a body: a spot for a walker at the height of the surface there nearest the pet's */
  function blocked(x, y, r, mode) {
    if (mode === 2) return false;
    const tx = Math.floor(x), ty = Math.floor(y); let zq = 0;
    if (mode !== 1) { zq = nearest(tx, ty, me.afq === undefined ? 0 : me.afq); if (zq === NOH) return true; }
    const x0 = Math.floor(x - r), x1 = Math.floor(x + r), y0 = Math.floor(y - r), y1 = Math.floor(y + r), rr = r * r;
    for (let yy = y0; yy <= y1; yy++) for (let xx = x0; xx <= x1; xx++) {
      if (!wall(xx, yy, mode === 1 ? 1 : 0, zq, 32767)) continue;
      const cx = x < xx ? xx : x > xx + 1 ? xx + 1 : x, cy = y < yy ? yy : y > yy + 1 ? yy + 1 : y;
      if ((x - cx) * (x - cx) + (y - cy) * (y - cy) < rr) return true;
    }
    return false;
  }
  /* (H3) blockT: a tile no walker can stand on at any height (no surface at all); a flier: solid */
  const block = (tx, ty, mode) => mode === 2 ? false : lowest(tx, ty) === NOH ? (mode === 1 ? K[ty * MW + tx] === 0 : true) : false;
  function canStand(x, y, fl, r) { const tx = Math.floor(x), ty = Math.floor(y), zq = onFloor(tx, ty, fl | 0); if (zq === NOH) return false; r = r || 0.3;
    for (let yy = Math.floor(y - r); yy <= Math.floor(y + r); yy++) for (let xx = Math.floor(x - r); xx <= Math.floor(x + r); xx++) { if (!wall(xx, yy, 0, zq, 0)) continue; const cx = clamp(x, xx, xx + 1), cy = clamp(y, yy, yy + 1); if ((x - cx) ** 2 + (y - cy) ** 2 < r * r) return false; }
    return true; }
  /* the nearest standable spot to (x, y) on a floor within r tiles, or null */
  function safe(x, y, fl, r) { if (canStand(x, y, fl, 0.36)) return { x, y }; for (let rr = 0.25; rr <= (r || 2) + 1e-6; rr += 0.25) for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832, px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr; if (canStand(px, py, fl, 0.36)) return { x: px, y: py }; } return null; }

  /* ---------- drops, hops, falls ---------- */
  function drop(tiles) { me.z = (me.z || 0) + tiles; if (!dropping) dropV = 0; dropping = true; stats.drops++; }
  function puff(k) { const n = low() ? 3 : 7; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + Math.random() * 0.6, v = (1.2 + Math.random()) * k; X.part({ kind: 'smoke', x: me.x + Math.cos(a) * 0.15, y: me.y + 0.12, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.4 - 0.1, life: 0.4, max: 0.4, size: 0.16, color: 'rgba(236,236,220,' }); } }
  /* (H4) the pet in a hop, every frame: the ground under it is followed in absolute height */
  function air(J, u) {
    sync(me);
    const tx = Math.floor(me.x), ty = Math.floor(me.y), A = me.afq + J.z * 8, b = best(tx, ty, A + LIP);
    me.afVoid = b === NOH; if (!(J.afTop >= A)) J.afTop = A;
    if (b !== NOH && (b !== me.afq || bfl !== (me.fl | 0))) { const dz = (b - me.afq) / 8; me.afq = b; me.fl = bfl; if (dz) { if (1 - u > 0.04) J.z0 -= dz / (1 - u); J.z = Math.max(0, J.z - dz); me.z = J.z; } }
    /* a limb overhead: the hop stops a metre under it (nothing is ever entered from below) */
    const over = patchOver(tx, ty, me.afq); if (over) { const cap = (onFloor(tx, ty, over.fl) - 4 - me.afq) / 8; if (J.z > cap) { J.z = Math.max(0, cap); me.z = J.z; } }
  }
  const FALL = { af: 'fall' };
  let fall = null;
  /* (H4) touch-down. false: it stands (the engine's landing goes on); true: the forest has the pet (a fall) */
  function land(J) {
    sync(me); dropping = false;
    const tx = Math.floor(me.x), ty = Math.floor(me.y), A = me.afq + LIP + 1, b = best(tx, ty, A);
    if (b !== NOH) { const d = me.afq - b; me.afq = b; me.fl = bfl; me.afVoid = false; if (d > STEP) drop(d / 8); return false; }
    /* a forgiving edge: ground within three quarters of a tile, at the height it came down to first, then (a ledge it brushed
       past) at any height the hop rose above */
    const top = J && J.afTop > A ? J.afTop + LIP : A;
    for (let pass = 0; pass < (top > A ? 2 : 1); pass++) for (let rr = 0.25; rr <= 0.751; rr += 0.25) for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832, px = me.x + Math.cos(a) * rr, py = me.y + Math.sin(a) * rr, h = best(Math.floor(px), Math.floor(py), pass ? top : A);
      if (h !== NOH && h >= me.afq - STEP) { const fl = bfl; if (canStand(px, py, fl, me.r)) { me.x = px; me.y = py; me.afq = h; me.fl = fl; me.afx = px; me.afy = py; me.afVoid = false; return false; } } }
    startFall(); return true;
  }
  const hitboxAt = (x, y) => { const Z = X.zones; if (Z) for (let i = 0; i < Z.length; i++) { const z = Z[i]; if (z.own !== 'pet' && z.r && (x - z.x) * (x - z.x) + (y - z.y) * (y - z.y) < (z.r + 0.5) * (z.r + 0.5)) return true; } return false; };
  /* footholds: where the pet last stood on plain ground, clear of edges and of hitboxes (the newest last; a few kept, so a foothold
     inside a hitbox at the moment of the fall gives way to the one before it) */
  const holds = []; let lastFl = 0;
  function noteFoothold() {
    if (me.dead || me.jump || me.ride || dropping || (me.z || 0) > 0.01 || me.dodge || me.dash || fall) return;
    sync(me); const x = me.x, y = me.y, zq = me.afq, fl = me.fl | 0;
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832, h = onFloor(Math.floor(x + Math.cos(a) * 0.62), Math.floor(y + Math.sin(a) * 0.62), fl); if (h === NOH || Math.abs(h - zq) > STEP) return; }
    if (hitboxAt(x, y)) return;
    lastFl = fl; const t = holds[holds.length - 1];
    if (t && t.fl === fl && (t.x - x) * (t.x - x) + (t.y - y) * (t.y - y) < 2.25) { t.x = x; t.y = y; t.q = zq; return; }
    holds.push({ x, y, q: zq, fl }); if (holds.length > 6) holds.shift();
  }
  function footholdFor(fl) {
    for (let pass = 0; pass < 2; pass++) for (let i = holds.length - 1; i >= 0; i--) { const h = holds[i]; if (h.fl === fl && (pass || !hitboxAt(h.x, h.y))) return h; }
    for (let i = holds.length - 1; i >= 0; i--) if (!hitboxAt(holds[i].x, holds[i].y)) return holds[i];
    return holds[holds.length - 1] || null;
  }
  function startFall() {
    stats.falls++; const fl = lastFl, x = me.x, y = me.y, A = me.afq;
    /* 1. a real lower walkway: the bake's list, then whatever lies at least a metre lower within 2.5 tiles */
    let to = null;
    for (const c of T.raw.catch) if (x >= c[0] && y >= c[1] && x <= c[2] && y <= c[3]) { const h = nearest(Math.floor(c[4]), Math.floor(c[5]), A - 40); if (h !== NOH) to = { x: c[4], y: c[5], q: h, fl: bfl, kind: 'catch' }; break; }
    if (!to) { let bd = 1e9; for (let rr = 0.5; rr <= 2.5 && !to; rr += 0.5) for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832, px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr, h = best(Math.floor(px), Math.floor(py), A - STEP);
      if (h !== NOH) { const f2 = bfl; if (canStand(px, py, f2, me.r) && rr < bd) { bd = rr; to = { x: px, y: py, q: h, fl: f2, kind: 'catch' }; } } } }
    /* 2. the last stable foothold of the floor it left */
    if (!to) { const h = footholdFor(fl); if (h) to = { x: h.x, y: h.y, q: h.q, fl: h.fl, kind: 'back' }; }
    if (!to) { const p = safe(x, y, fl, 6) || { x: X.M.start.x, y: X.M.start.y }, h = nearest(Math.floor(p.x), Math.floor(p.y), A); to = { x: p.x, y: p.y, q: h === NOH ? A : h, fl: bfl, kind: 'back' }; }
    me.jump = null; me.hopSq = 0; me.vx = me.vy = 0; me.ride = FALL; g.jLand = 0;
    const high = Math.max(0, (A - to.q) / 8);
    fall = { t: 0, kind: to.kind, x0: x, y0: y, x1: to.x, y1: to.y, q: to.q, fl: to.fl, z0: to.kind === 'catch' ? high : 0, dur: to.kind === 'catch' ? clamp(0.3 + 0.06 * high, 0.35, 0.8) : 1.0, moved: false, petK: g.petK };
    if (X.sfx && X.sfx.whoosh) X.sfx.whoosh();
    AF.emit('af:fall', { x, y, fl, to: { x: to.x, y: to.y, fl: to.fl, kind: to.kind } });
  }
  function fallTick(dt) {
    const f = fall; f.t += dt; if (me.ride !== FALL) { g.petK = f.petK; fall = null; return; }   /* (something else took the pet) */
    if (f.kind === 'catch') { const u = clamp(f.t / f.dur, 0, 1); me.x = lerp(f.x0, f.x1, u); me.y = lerp(f.y0, f.y1, u); me.z = f.z0 * (1 - u * u); me.afx = me.x; me.afy = me.y;
      if (u >= 1) { me.afq = f.q; me.fl = f.fl; me.z = 0; me.ride = null; me.inv = Math.max(me.inv || 0, 0.4); fall = null; puff(1.2); if (!calm()) X.shake(3, 0.15); AF.emit('af:recover', { x: me.x, y: me.y, fl: me.fl, to: 'catch' }); }
      return; }
    /* back to the foothold: it drops out of sight (0.4 s), comes down onto the foothold (to 0.65 s) and finds its feet (to 1 s) */
    if (f.t < 0.4) { const u = f.t / 0.4; me.z = -1.6 * u * u; g.petK = (f.petK || 1) * (1 - 0.75 * u); }
    else { if (!f.moved) { f.moved = true; me.x = f.x1; me.y = f.y1; me.afq = f.q; me.fl = f.fl; me.afx = me.x; me.afy = me.y; }
      const u = clamp((f.t - 0.4) / 0.25, 0, 1); me.z = 1.4 * (1 - u) * (1 - u); g.petK = (f.petK || 1) * (0.5 + 0.5 * u); if (u >= 1 && !f.puffed) { f.puffed = true; puff(1); } }
    if (f.t >= f.dur) { me.z = 0; g.petK = f.petK; me.ride = null; me.inv = Math.max(me.inv || 0, 0.3); fall = null; AF.emit('af:recover', { x: me.x, y: me.y, fl: me.fl, to: 'back' }); }
  }

  /* ---------- sight, hits, pickups (H3, H7) ---------- */
  const SEE = 12;   // 3 m: taller than this between two surfaces and nothing passes (tunable)
  const near = (a, b) => { sync(a); sync(b); return Math.abs(a.afq - b.afq) <= ((a.fl | 0) === (b.fl | 0) ? SEE : STEP * 2); };
  const sameFloor = (a, b) => { sync(a); sync(b); return (a.fl | 0) === (b.fl | 0) && Math.abs(a.afq - b.afq) <= SEE; };
  /* the line between two points at given heights (units): solid tiles, ground over the line, a patch passed through */
  function sight(x0, y0, z0, x1, y1, z1) {
    if (Math.abs(z0 - z1) > SEE) return false;
    const dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy), n = Math.ceil(d * 2.5), e0 = z0 + 5, e1 = z1 + 5; let side = null;
    for (let i = 1; i < n; i++) { const t = i / n, tx = Math.floor(x0 + dx * t), ty = Math.floor(y0 + dy * t), zl = e0 + (e1 - e0) * t;
      if (tx < 0 || ty < 0 || tx >= MW || ty >= MH) return false;
      const k = ty * MW + tx; if (K[k] === 0 && !patSec[(ty >> 4) * SW + (tx >> 4)]) return false;
      const gh = H[k]; if (gh !== NOH && gh > zl + 1) return false;
      if (patSec[(ty >> 4) * SW + (tx >> 4)]) { let any = gh !== NOH || K[k] !== 0;
        for (let j = 0; j < pats.length; j++) { const p = pats[j], px = tx - p.x, py = ty - p.y; if (px < 0 || py < 0 || px >= p.w || py >= p.h) continue; const v = p.hq[py * p.w + px]; if (v < 0) continue; any = true;
          const s = zl >= v - 1 ? 1 : -1; if (!side) side = new Map(); const was = side.get(p); if (was && was !== s) return false; side.set(p, s); }
        if (!any) return false; } }
    return true;
  }
  const heightAt = (x, y) => { const h = nearest(Math.floor(x), Math.floor(y), me.afq === undefined ? 0 : me.afq); return h === NOH ? (me.afq || 0) : h; };
  /* (H3) the engine's los(x0, y0, x1, y1): each end at the surface there nearest the pet's height (the pet's own at the pet) */
  const losXY = (x0, y0, x1, y1) => sight(x0, y0, x0 === me.x && y0 === me.y ? me.afq : heightAt(x0, y0), x1, y1, x1 === me.x && y1 === me.y ? me.afq : heightAt(x1, y1));
  const los = (a, b) => { sync(a); sync(b); return sight(a.x, a.y, a.afq, b.x, b.y, b.afq); };
  const sees = m => near(m, me);
  const canHit = (m, o) => !!(o && o.afAny) || near(m, me);
  const canHurt = (src, o) => !(src && typeof src === 'object' && src.x != null && src.maxhp != null) || !!(o && o.afAny) || near(src, me);
  function canPick(p) { if (p.afq === undefined) { const h = nearest(Math.floor(p.x), Math.floor(p.y), me.afq); p.afq = h === NOH ? me.afq : h; p.fl = bfl; } return Math.abs(p.afq - me.afq) <= 8; }
  const holdsBody = m => { sync(m); return (m.fl | 0) > 0 && onFloor(Math.floor(m.x), Math.floor(m.y), m.fl) !== NOH; };
  /* a patch the pet is under is cut away, and what stands on it is not drawn; from above, what is under a patch is not drawn */
  function hides(m) { if (!pats.length) return false; sync(m); const tx = Math.floor(m.x), ty = Math.floor(m.y); if (!patSec[(ty >> 4) * SW + (tx >> 4)]) return false;
    for (const p of pats) { const px = tx - p.x, py = ty - p.y; if (px < 0 || py < 0 || px >= p.w || py >= p.h || p.hq[py * p.w + px] < 0) continue; return p.cut > 0.5 ? m.fl === p.fl : m.fl !== p.fl; }
    return false; }

  /* ---------- (H2) the flow field: a 96 x 96 window round the pet, by the step rule, over whatever surface the search stands on ---------- */
  const FW = 96, fq = new Int32Array(FW * FW), fh = new Int16Array(FW * FW); let fbox = null;
  function flow(F) {
    const t0 = performance.now(); sync(me);
    if (!fbox) F.fill(9999); else for (let y = fbox[1]; y < fbox[1] + FW; y++) F.fill(9999, y * MW + fbox[0], y * MW + fbox[0] + FW);
    const bx = clamp(Math.floor(me.x) - FW / 2, 0, MW - FW), by = clamp(Math.floor(me.y) - FW / 2, 0, MH - FW); fbox = [bx, by];
    const sx = Math.floor(me.x), sy = Math.floor(me.y); if (best(sx, sy, me.afq + STEP) === NOH) { stats.flows++; return; }
    let h = 0, tl = 0; F[sy * MW + sx] = 0; fh[(sy - by) * FW + (sx - bx)] = me.afq; fq[tl++] = (sy - by) * FW + (sx - bx);
    while (h < tl) { const w = fq[h++], wx = w % FW, wy = (w / FW) | 0, x = wx + bx, y = wy + by, d = F[y * MW + x] + 1, z = fh[w]; if (d > 45) continue;
      for (let q = 0; q < 4; q++) { const nx = q === 0 ? wx - 1 : q === 1 ? wx + 1 : wx, ny = q === 2 ? wy - 1 : q === 3 ? wy + 1 : wy; if (nx < 0 || ny < 0 || nx >= FW || ny >= FW) continue;
        const k = (ny + by) * MW + nx + bx; if (F[k] <= d) continue; const b = best(nx + bx, ny + by, z + STEP); if (b === NOH || b < z - STEP) continue; F[k] = d; fh[ny * FW + nx] = b; fq[tl++] = ny * FW + nx; } }
    stats.flows++; stats.flowMs += performance.now() - t0;
  }

  /* ---------- places ---------- */
  const PADR = k => k === 'M' ? 10.5 : 'NOP'.includes(k) ? 5 : 9;
  let IDX = null;   /* the point anchors of each sector, indexed on first use (their coordinates are AF_DATA's; the strips come from the bake) */
  function index() { if (IDX) return IDX; const S = Array.from({ length: SW * SH }, () => null), at = (x, y) => { const i = clamp(Math.floor(y / SEC), 0, SH - 1) * SW + clamp(Math.floor(x / SEC), 0, SW - 1); return S[i] || (S[i] = { pads: [], sites: [], slots: [], traps: [], devices: [], landings: [], gather: [], footholds: [], gates: [], strips: [], courses: [] }); };
    AF.graph().nodes.forEach(p => at(p.x, p.y).pads.push(p.ix)); AF.sites().forEach(s => at(s.x, s.y).sites.push(s.ix)); AF.slots().forEach(s => at(s.x, s.y).slots.push(s.ix)); AF.traps().forEach(t => at(t.x, t.y).traps.push(t.ix));
    AF.devices().forEach(d => d.ends.forEach((e, n) => at(e.x, e.y).devices.push(d.ix * 2 + n))); AF.courses().forEach(c => c.land.forEach((l, n) => at(l[0], l[1]).landings.push(c.ix * 16 + n)));
    T.raw.gather.forEach((q, i) => at(q[1], q[2]).gather.push(i)); T.raw.footholds.forEach((q, i) => at(q[0], q[1]).footholds.push(i)); T.raw.gates.forEach((q, i) => at(q[3], q[4]).gates.push(i));
    T.secRefs.forEach((list, s) => { const o = S[s] || (S[s] = { pads: [], sites: [], slots: [], traps: [], devices: [], landings: [], gather: [], footholds: [], gates: [], strips: [], courses: [] }); for (const v of list) (v >= 100000 ? o.courses : o.strips).push(v >= 100000 ? v - 100000 : v); });
    return (IDX = S); }
  const EMPTY = Object.freeze({ pads: [], sites: [], slots: [], traps: [], devices: [], landings: [], gather: [], footholds: [], gates: [], strips: [], courses: [] });
  const sectorOf = (x, y) => clamp(Math.floor(y / SEC), 0, SH - 1) * SW + clamp(Math.floor(x / SEC), 0, SW - 1);
  /* what a sector holds: { d, pads, sites, slots, traps, devices (ix * 2 + end), landings (course * 16 + n), gather, footholds, gates, strips, courses } */
  const sector = s => Object.assign({ d: secD[s] }, index()[s] || EMPTY);
  const NLINK = T.raw.strips.length - D.passages.length;   // strips: the walk links, then the 23 passages
  function where(x, y) { const tx = Math.floor(x), ty = Math.floor(y), s = sectorOf(x, y), out = { d: secD[s], pad: null, passage: null, sector: s }; if (tx < 0 || ty < 0 || tx >= MW || ty >= MH) return out;
    const k = K[ty * MW + tx], N = AF.graph().nodes;
    if (k >= 1 && k <= 3) { let bd = 1e9; for (let yy = -1; yy <= 1; yy++) for (let xx = -1; xx <= 1; xx++) { const o = index()[clamp(Math.floor(y / SEC) + yy, 0, SH - 1) * SW + clamp(Math.floor(x / SEC) + xx, 0, SW - 1)]; if (o) for (const ix of o.pads) { const p = N[ix], dd = Math.hypot(p.x - x, p.y - y) / PADR(p.k); if (dd < bd) { bd = dd; out.pad = p.k; out.d = p.d; } } } }
    else if (k === 5 || patSec[s]) { let bd = 9; const o = index()[s]; if (o) for (const ix of o.strips) { if (ix < NLINK) continue; const L = line(T.raw.strips[ix][0]); for (let i = 0; i < L.length; i += 2) { const dd = (L[i][0] - x) ** 2 + (L[i][1] - y) ** 2; if (dd < bd) { bd = dd; out.passage = T.raw.strips[ix][0]; const e = D.passages[ix - NLINK]; out.d = i < L.length / 2 ? e.a : e.b; } } } }
    return out; }
  const BANDS = ['shore', 'lower', 'high'];
  const band = d => BANDS[bandOf[d] || 0];
  /*<FA-world>*/ const GR = typeof AF_GROUND !== 'undefined' && typeof AF_ART !== 'undefined' ? AF_GROUND : null;
  const artK = () => { const T = X.TS(); return Math.max(1, Math.round(T * Math.min(X.SK ? X.SK() : 1, 1.5) * (typeof DRAWK !== 'undefined' ? DRAWK.world : 1))) / T * (low() ? 0.6 : 1); };   /* the pictures' sharpness: the engine's own ground pictures' (20b getChunk) */ /*</FA-world>*/
  /* a link's or a passage's final centre-line, [[x, y, z (m), fl], ...] about a tile apart (ref: AF.graph().edges[i].ref of a walk
     link or a passage). The height follows the strip's own surface: over an overlap patch it is the patch */
  const lines = new Map(), BOW = new Map(); for (const q of T.raw.strips) BOW.set(q[0], q[2] || 0);
  function line(ref) { let L = lines.get(ref); if (L) return L; let pts = null;
    if (T.raw.lines[ref]) { const q = T.raw.lines[ref]; pts = []; for (let i = 0; i < q.length; i += 2) pts.push([q[i] / 10, q[i + 1] / 10]); }
    else { const m = /^(AF\d\d):([A-P])([A-P])$/.exec(ref); if (!m) return null; const a = AF.pad(m[1], m[2]), b = AF.pad(m[1], m[3]), dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy), n = Math.max(1, Math.round(len)), bow = BOW.get(ref) || 0; pts = [];
      for (let i = 0; i <= n; i++) { const t = i / n, k = bow * t * (1 - t) * (1 - 2 * t) * 10.392304845413264 / len; pts.push([a.x + dx * t - dy * k, a.y + dy * t + dx * k]); } }   /* (the bake's own curve: forest-bake.py link_point) */
    let z = nearest(Math.floor(pts[0][0]), Math.floor(pts[0][1]), 0); L = [];
    for (const p of pts) { const h = nearest(Math.floor(p[0]), Math.floor(p[1]), z); if (h !== NOH) z = h; L.push([p[0], p[1], z / QM, h === NOH ? 0 : bfl]); }
    lines.set(ref, L); return L; }
  function along(ref, dist) { const L = line(ref); if (!L) return null; let d = Math.max(0, dist);
    for (let i = 1; i < L.length; i++) { const a = L[i - 1], b = L[i], s = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d <= s || i === L.length - 1) { const t = s ? Math.min(1, d / s) : 0; return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, z: a[2] + (b[2] - a[2]) * t, fl: t < 0.5 ? a[3] : b[3], a: Math.atan2(b[1] - a[1], b[0] - a[0]) }; } d -= s; }
    return null; }

  /* ---------- sectors: live (the view and a sector round it), awake (two more), asleep; leaning a sector the way the camera goes ---------- */
  const lvl = new Uint8Array(SW * SH), want = new Uint8Array(SW * SH), LV = ['asleep', 'awake', 'live'];
  let lastCam = null, held = [], district = 0, sectorN = 0;
  function sectorTick() {
    const cam = X.cam, Tz = X.TS() * (g.zoom || 1), hw = X.W() / 2 / Tz, hh = X.H() / 2 / Tz;
    let lx = 0, ly = 0; if (lastCam) { const vx = cam.x - lastCam[0], vy = cam.y - lastCam[1]; if (Math.abs(vx) > 0.25) lx = vx > 0 ? 1 : -1; if (Math.abs(vy) > 0.25) ly = vy > 0 ? 1 : -1; } lastCam = [cam.x, cam.y];
    const x0 = Math.floor((cam.x - hw) / SEC), x1 = Math.floor((cam.x + hw) / SEC), y0 = Math.floor((cam.y - hh) / SEC), y1 = Math.floor((cam.y + hh) / SEC);
    want.fill(0);
    const mark = (ax, ay, bx, by, v) => { for (let y = Math.max(0, ay); y <= Math.min(SH - 1, by); y++) for (let x = Math.max(0, ax); x <= Math.min(SW - 1, bx); x++) if (want[y * SW + x] < v) want[y * SW + x] = v; };
    mark(x0 - 3 + Math.min(0, lx), y0 - 3 + Math.min(0, ly), x1 + 3 + Math.max(0, lx), y1 + 3 + Math.max(0, ly), 1);
    mark(x0 - 1 + Math.min(0, lx), y0 - 1 + Math.min(0, ly), x1 + 1 + Math.max(0, lx), y1 + 1 + Math.max(0, ly), 2);
    for (let i = held.length - 1; i >= 0; i--) { const h = held[i]; if (g.t > h.until) { held.splice(i, 1); continue; } mark(h.x0, h.y0, h.x1, h.y1, h.v); }
    /* only the sectors round the old and the new view can change: but the grid is 1,804 bytes, so it is simply compared */
    for (let s = 0; s < lvl.length; s++) { const a = lvl[s], b = want[s]; if (a === b) continue; lvl[s] = b;
      if (b > a) { for (let v = a + 1; v <= b; v++) AF.emit('af:sector:in', { sector: s, level: LV[v] }); } else { for (let v = a; v > b; v--) AF.emit('af:sector:out', { sector: s, level: LV[v] }); } }
    sectorN++;
    const w = where(me.x, me.y); if (w.d !== district) { const from = district; district = w.d; if (typeof st !== 'undefined' && st && st.af && st.af.world) st.af.world.seen |= 1 << (w.d - 1); AF.emit('af:district', { d: w.d, from }); /*<FA-world>*/ if (GR) GR.want(w.d); if (typeof AF_ART !== 'undefined') AF_ART.setLight(band(w.d)); /*</FA-world>*/ }
  }
  const level = s => LV[lvl[s] || 0];
  /* a view about to be shown (a Traverse's arc, a boss camera): its sectors held live and its ground painted ahead */
  function prewarm(points, secs) { if (!points || !points.length) return; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of points) { const x = p.x != null ? p.x : p[0], y = p.y != null ? p.y : p[1]; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    held.push({ x0: Math.floor(x0 / SEC) - 1, y0: Math.floor(y0 / SEC) - 1, x1: Math.floor(x1 / SEC) + 1, y1: Math.floor(y1 / SEC) + 1, v: 2, until: g.t + (secs || 3) });
    const p = points[points.length - 1]; try { X.warmView(1, p.x != null ? p.x : p[0], p.y != null ? p.y : p[1], secs || 3); } catch (e) {} }

  /* ---------- the ground's drawing ---------- */
  const tone = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = v => clamp(Math.round(k >= 0 ? v + (255 - v) * k : v * (1 + k)), 0, 255); return 'rgb(' + f(n >> 16) + ',' + f((n >> 8) & 255) + ',' + f(n & 255) + ')'; };
  const PAL = [
    { ground: '#D8C792', path: '#EADDB6', rim: '#F6EED6', shelf: '#C9B88A', face: '#AD9868', faceD: '#6E5E40', mass: '#5F8756', massD: '#4C7147', water: '#45AFC9', foam: '#EAF8F6', mist: '#9ED4D6' },
    { ground: '#5F8A4A', path: '#8C7651', rim: '#A9C67C', shelf: '#6E8E58', face: '#5E4934', faceD: '#33271C', mass: '#23492C', massD: '#1A3A23', water: '#2FB3AE', foam: '#CFF3E6', mist: '#2E5E4A' },
    { ground: '#7FA256', path: '#A78C5C', rim: '#CFE090', shelf: '#8BA862', face: '#6E5538', faceD: '#3C2D1F', mass: '#2F6A3A', massD: '#24552E', water: '#5CC3DA', foam: '#EFFCFF', mist: '#A9DCCB' }];
  for (const P of PAL) { P.g = [-0.14, -0.07, 0, 0.07, 0.14].map(k => tone(P.ground, k)); P.p = [-0.12, -0.06, 0, 0.06, 0.12].map(k => tone(P.path, k)); P.s = [-0.12, -0.06, 0, 0.06, 0.12].map(k => tone(P.shelf, k)); }
  const hsh = (x, y, n) => { let h = (x * 374761393 + y * 668265263 + n * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const PROPT = new Set(); for (const q of T.raw.props) for (let i = 0; i < q[3]; i++) PROPT.add(Math.floor(q[2]) * MW + Math.floor(q[1]) + i);
  const kAt = (x, y) => x < 0 || y < 0 || x >= MW || y >= MH ? 0 : K[y * MW + x];
  const hAt = (x, y) => x < 0 || y < 0 || x >= MW || y >= MH ? NOH : H[y * MW + x];
  const CH = typeof DunWorld !== 'undefined' ? DunWorld.CH : 8;
  /*<FA-flora>*/ const SCN = typeof AF_SCENERY !== 'undefined' && AF_SCENERY ? AF_SCENERY.make(X, T) : null, TILE = (c, t) => { c.scale(t, t); return c; }; /*</FA-flora>*/
  /* (the engine's chunk painter for the forest: one 8 x 8 picture, T px a tile at sharpness k) */
  function chunk(cx, cy, TS, k) {
    const t0 = performance.now(), P = Math.round(CH * TS * k), cv = document.createElement('canvas'); cv.width = cv.height = P; const c = cv.getContext('2d'), Tt = TS;
    c.scale(k, k); c.translate(-cx * CH * Tt, -cy * CH * Tt);
    const x0 = cx * CH - 1, x1 = cx * CH + CH, y0 = cy * CH - 1, y1 = cy * CH + CH;
    /* 1. the tiles */
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      if (x < 0 || y < 0 || x >= MW || y >= MH) { c.fillStyle = PAL[1].massD; c.fillRect(x * Tt, y * Tt, Tt + 0.5, Tt + 0.5); continue; }
      const kk = K[y * MW + x], s = (y >> 4) * SW + (x >> 4), d = secD[s], Pp = PAL[bandOf[d]], X0 = x * Tt, Y0 = y * Tt, r1 = hsh(x, y, 1), r2 = hsh(x, y, 2);
      if (kk === 8) continue;   /* open air: the far view shows through */
      if (kk === 0 && PROPT.has(y * MW + x)) { c.fillStyle = Pp.g[2]; c.fillRect(X0, Y0, Tt + 0.5, Tt + 0.5); c.fillStyle = 'rgba(8,12,20,.22)'; c.beginPath(); c.ellipse(X0 + Tt * 0.5, Y0 + Tt * 0.7, Tt * 0.6, Tt * 0.3, 0, 0, 6.283); c.fill(); continue; }   /* (under a thing that stands: the tent) */
      if (kk === 0) { c.fillStyle = Pp.massD; c.fillRect(X0, Y0, Tt + 0.5, Tt + 0.5); continue; }   /* (its crowns are laid over the tiles below) */
      if (kk === 7) { c.fillStyle = Pp.water; c.fillRect(X0, Y0, Tt + 0.5, Tt + 0.5); c.fillStyle = 'rgba(255,255,255,.10)'; c.fillRect(X0 + Tt * r1 * 0.6, Y0 + Tt * (0.25 + r2 * 0.5), Tt * 0.34, Math.max(1, Tt * 0.04));
        c.fillStyle = Pp.foam; const f = Tt * 0.14; if (WK[kAt(x, y - 1)]) { c.globalAlpha = 0.75; c.fillRect(X0, Y0, Tt, f); } if (WK[kAt(x, y + 1)]) { c.globalAlpha = 0.55; c.fillRect(X0, Y0 + Tt - f, Tt, f); } if (WK[kAt(x - 1, y)]) { c.globalAlpha = 0.6; c.fillRect(X0, Y0, f, Tt); } if (WK[kAt(x + 1, y)]) { c.globalAlpha = 0.6; c.fillRect(X0 + Tt - f, Y0, f, Tt); } c.globalAlpha = 1; continue; }
      /* walkable: the band's ground, lighter the higher it stands in its district; a path's own colour and grain; a shelf's */
      const z = D.districts[d - 1], hm = H[y * MW + x] / QM, lv = clamp(Math.round((hm - z.altM) / Math.max(4, z.riseM) * 2) + 1, 0, 4);
      c.fillStyle = kk === 4 || kk === 5 ? Pp.p[lv] : kk === 6 ? Pp.s[lv] : Pp.g[lv]; c.fillRect(X0, Y0, Tt + 0.5, Tt + 0.5);
      if (kk === 4 || kk === 5) { c.fillStyle = 'rgba(0,0,0,.10)'; c.fillRect(X0 + Tt * (0.15 + r1 * 0.5), Y0 + Tt * (0.2 + r2 * 0.55), Tt * 0.22, Tt * 0.07); c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(X0 + Tt * (0.55 - r2 * 0.4), Y0 + Tt * (0.62 - r1 * 0.4), Tt * 0.16, Tt * 0.06);
        /* a crossing over water: planks */
        const wv = kAt(x, y - 1) === 7 || kAt(x, y + 1) === 7, wh = kAt(x - 1, y) === 7 || kAt(x + 1, y) === 7;
        if (wv || wh) { c.fillStyle = 'rgba(96,70,44,.55)'; c.fillRect(X0, Y0, Tt + 0.5, Tt + 0.5); c.fillStyle = 'rgba(255,240,200,.16)'; for (let q = 0; q < 3; q++) { if (wv) c.fillRect(X0 + Tt * (0.06 + q * 0.33), Y0, Tt * 0.24, Tt); else c.fillRect(X0, Y0 + Tt * (0.06 + q * 0.33), Tt, Tt * 0.24); } } }
      else if (r2 < 0.12) { c.fillStyle = 'rgba(255,255,255,.10)'; c.fillRect(X0 + Tt * r1 * 0.8, Y0 + Tt * r2 * 6, Tt * 0.08, Tt * 0.16); }
      /* a pad's rim where it ends (the arena's a double one), and the ledges round the tile */
      const h0 = H[y * MW + x];
      for (let q = 0; q < 4; q++) { const nx = x + (q === 1 ? 1 : q === 3 ? -1 : 0), ny = y + (q === 0 ? -1 : q === 2 ? 1 : 0), nk = kAt(nx, ny), nh = WK[nk] ? hAt(nx, ny) : NOH;
        const ex = q === 1 ? X0 + Tt : X0, ey = q === 2 ? Y0 + Tt : Y0, horiz = q === 0 || q === 2;
        if (kk <= 3 && !(nk >= 1 && nk <= 3) && !(nk === 4 || nk === 5)) { c.fillStyle = Pp.rim; const w = Tt * (kk === 3 ? 0.16 : 0.1); if (horiz) c.fillRect(X0, q === 2 ? ey - w : ey, Tt, w); else c.fillRect(q === 1 ? ex - w : ex, Y0, w, Tt);
          if (kk === 3) { c.fillStyle = 'rgba(0,0,0,.25)'; const w2 = Tt * 0.04; if (horiz) c.fillRect(X0, q === 2 ? ey - w - w2 : ey + w, Tt, w2); else c.fillRect(q === 1 ? ex - w - w2 : ex + w, Y0, w2, Tt); } }
        if (nh !== NOH && nh - h0 > WALL) {   /* higher ground beside: its shadow on this tile (the light comes from the upper left), deeper the taller it stands */
          const a = clamp(0.16 + (nh - h0) * 0.006, 0.16, 0.42), w = Tt * (q === 0 || q === 3 ? clamp(0.3 + (nh - h0) * 0.012, 0.3, 0.85) : 0.16); c.fillStyle = 'rgba(8,12,20,' + a.toFixed(3) + ')';
          if (horiz) c.fillRect(X0, q === 2 ? ey - w : ey, Tt, w); else c.fillRect(q === 1 ? ex - w : ex, Y0, w, Tt); }
        else if (nk === 0) { const w = Tt * (q === 0 || q === 3 ? 0.42 : 0.14); c.fillStyle = 'rgba(8,12,20,.26)'; if (horiz) c.fillRect(X0, q === 2 ? ey - w : ey, Tt, w); else c.fillRect(q === 1 ? ex - w : ex, Y0, w, Tt); }
        else if (nk === 7) { const w = Tt * 0.34; c.fillStyle = 'rgba(60,70,60,.16)'; if (horiz) c.fillRect(X0, q === 2 ? ey - w : ey, Tt, w); else c.fillRect(q === 1 ? ex - w : ex, Y0, w, Tt); }   /* wet ground at the water's edge */
        else if ((nh !== NOH && h0 - nh > WALL) || nk === 8) { c.fillStyle = 'rgba(255,255,255,.30)'; const w = Math.max(1, Tt * 0.06); if (horiz) c.fillRect(X0, q === 2 ? ey - w : ey, Tt, w); else c.fillRect(q === 1 ? ex - w : ex, Y0, w, Tt); }   /* a lip of light along a drop */
        else if (nh !== NOH && Math.abs(nh - h0) > STEP) { c.fillStyle = 'rgba(0,0,0,.22)'; const w = Math.max(1, Tt * 0.05); if (horiz) c.fillRect(X0, q === 2 ? ey - w : ey, Tt, w); else c.fillRect(q === 1 ? ex - w : ex, Y0, w, Tt); } }   /* a perch's edge */
    }
    /* 1b. what softens the grid: slow patches of light and shade on the ground (they cross tile edges, and a neighbour chunk paints
       the same ones), and the crowns of the forest mass, each lit from the upper left and overhanging the ground beside it a little */
    for (let y = y0 - 1; y <= y1 + 1; y++) for (let x = x0 - 1; x <= x1 + 1; x++) { const kk = kAt(x, y), r1 = hsh(x, y, 11), r2 = hsh(x, y, 12), X0 = x * Tt, Y0 = y * Tt;
      if (WK[kk]) { if (r1 < 0.34) { c.fillStyle = r2 < 0.5 ? 'rgba(0,0,0,.045)' : 'rgba(255,255,255,.06)'; c.beginPath(); c.ellipse(X0 + Tt * (0.2 + r2 * 0.6), Y0 + Tt * (0.2 + r1 * 1.6), Tt * (0.7 + r2 * 0.5), Tt * (0.45 + r1 * 0.6), r2 * 3, 0, 6.283); c.fill(); } }
      else if (!SCN && kk === 0 && x >= 0 && y >= 0 && x < MW && y < MH && !PROPT.has(y * MW + x)) { const Pp = PAL[bandOf[secD[(y >> 4) * SW + (x >> 4)]]], cxp = X0 + Tt * (0.3 + r1 * 0.4), cyp = Y0 + Tt * (0.3 + r2 * 0.4), rr = Tt * (0.52 + r1 * 0.2);
        c.fillStyle = 'rgba(0,0,0,.16)'; c.beginPath(); c.arc(cxp + rr * 0.16, cyp + rr * 0.2, rr, 0, 6.283); c.fill();
        c.fillStyle = Pp.mass; c.beginPath(); c.arc(cxp, cyp, rr, 0, 6.283); c.fill();
        c.fillStyle = 'rgba(255,255,255,.07)'; c.beginPath(); c.arc(cxp - rr * 0.25, cyp - rr * 0.28, rr * 0.55, 0, 6.283); c.fill(); } }
    /* 1c. an arena's ring and its four rim marks (plain standing stones for now, each its own shape) */
    for (const a of T.raw.arenas) { const ax = a[2], ay = a[3], r = a[4]; if (ax + r + 2 < x0 || ax - r - 2 > x1 + 1 || ay + r + 2 < y0 || ay - r - 2 > y1 + 1) continue; const Pp = PAL[bandOf[a[0]]];
      c.lineWidth = Tt * 0.14; c.strokeStyle = 'rgba(255,255,255,.22)'; c.beginPath(); c.arc(ax * Tt, ay * Tt, (r - 0.55) * Tt, 0, 6.283); c.stroke(); c.lineWidth = Tt * 0.05; c.strokeStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.arc(ax * Tt, ay * Tt, (r - 0.9) * Tt, 0, 6.283); c.stroke(); c.beginPath(); c.arc(ax * Tt, ay * Tt, r * 0.42 * Tt, 0, 6.283); c.stroke();
      for (let q = 0; q < 4; q++) { const mx = a[5][q * 2] * Tt, my = a[5][q * 2 + 1] * Tt, w = Tt * (0.5 + 0.08 * q), hgt = Tt * (1.5 - 0.2 * q);
        c.fillStyle = 'rgba(8,12,20,.30)'; c.beginPath(); c.ellipse(mx + w * 0.3, my + Tt * 0.1, w * 1.1, Tt * 0.28, 0, 0, 6.283); c.fill();
        c.fillStyle = tone(Pp.face, -0.25); c.beginPath(); if (q === 0) { c.moveTo(mx - w, my); c.lineTo(mx, my - hgt); c.lineTo(mx + w, my); } else if (q === 1) { c.rect(mx - w * 0.7, my - hgt, w * 1.4, hgt); } else if (q === 2) { c.ellipse(mx, my - hgt * 0.5, w * 0.8, hgt * 0.55, 0, 0, 6.283); } else { c.moveTo(mx - w, my); c.lineTo(mx - w * 0.5, my - hgt); c.lineTo(mx + w * 0.5, my - hgt * 0.8); c.lineTo(mx + w, my); } c.closePath(); c.fill();
        c.fillStyle = tone(Pp.rim, 0); c.globalAlpha = 0.55; c.fillRect(mx - w * 0.5, my - hgt * (q === 2 ? 0.9 : 0.8), w * 0.35, hgt * 0.5); c.globalAlpha = 1; } }
    /* 2. cliff faces: under the southern edge of ground that drops, as long as the drop is tall (a quarter tile a metre), never
       further over walkable ground than half a tile, at most five tiles, fading into mist over open air */
    for (let y = y0 - 5; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const kk = kAt(x, y); if (!WK[kk]) continue; const sk = kAt(x, y + 1), h0 = hAt(x, y), sh = WK[sk] ? hAt(x, y + 1) : NOH;
      let len = 0, mist = false;
      if (sh !== NOH) { if (h0 - sh <= WALL) continue; len = clamp((h0 - sh) / QM * 0.12, 0.22, 0.5); }
      else if (sk === 8 || sk === 7) { let free = 0; while (free < 5 && !WK[kAt(x, y + 1 + free)] && kAt(x, y + 1 + free) !== 0) free++; len = sk === 7 ? Math.min(free, 0.45) : Math.min(free + 0.4, 5); mist = sk === 8; }
      else continue;
      const Pp = PAL[bandOf[secD[(clamp(y, 0, MH - 1) >> 4) * SW + (x >> 4)]]], X0 = x * Tt, Y0 = (y + 1) * Tt, L = len * Tt;
      if (mist) { const gr = c.createLinearGradient(0, Y0, 0, Y0 + L); gr.addColorStop(0, Pp.face); gr.addColorStop(0.35, Pp.faceD); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(X0, Y0, Tt + 0.5, L); }
      else { c.fillStyle = Pp.face; c.fillRect(X0, Y0, Tt + 0.5, L * 0.45); c.fillStyle = Pp.faceD; c.fillRect(X0, Y0 + L * 0.45, Tt + 0.5, L * 0.55);
        c.fillStyle = 'rgba(8,12,20,.30)'; c.fillRect(X0, Y0 + L, Tt + 0.5, Tt * 0.22); }   /* the contact shadow at its foot */
      if (hsh(x, y, 5) > 0.5) { c.fillStyle = 'rgba(0,0,0,.14)'; c.fillRect(X0 + Tt * (0.2 + hsh(x, y, 6) * 0.5), Y0, Math.max(1, Tt * 0.05), Math.min(L, Tt * 0.6)); }
    }
    /*<FA-flora> (the plain painter's: with the ground on, AF_GROUND.onChunk calls it) */ if (SCN) SCN.chunk(TILE(c, Tt), { x0: cx * CH, y0: cy * CH, x1: cx * CH + CH, y1: cy * CH + CH, k: Tt * k, bare: false }); /*</FA-flora>*/
    stats.chunks++; stats.chunkMs += performance.now() - t0;
    return cv;
  }
  /* what shows through open air: a mist of the band's colour for now (the far view, 30d3, takes this over) */
  function backdrop(c, W, H2, Tz) { const d = secD[sectorOf(X.cam.x, X.cam.y)] || 1; c.fillStyle = PAL[bandOf[d]].mist; c.fillRect(0, 0, W, H2); return true; }
  /* overlap patches: a deck over the ground with its shadow; cut away to an outline while the pet is under it */
  const deckPics = new Map();
  function deckPic(p, TS, k) { const key = p.fl + '|' + TS + '|' + k; let cv = deckPics.get(key); if (cv) return cv; /*<FA-world>*/ if (GR && (cv = GR.deck(p, TS, k))) { deckPics.set(key, cv); return cv; } /*</FA-world>*/
    cv = document.createElement('canvas'); cv.width = Math.round(p.w * TS * k); cv.height = Math.round((p.h + 1) * TS * k); const c = cv.getContext('2d'); c.scale(k, k);
    const Pp = PAL[bandOf[secD[(p.y >> 4) * SW + (p.x >> 4)]]], has = (x, y) => x >= 0 && y >= 0 && x < p.w && y < p.h && p.hq[y * p.w + x] >= 0;
    for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) { if (!has(x, y)) continue; const X0 = x * TS, Y0 = y * TS;
      if (!has(x, y + 1)) { c.fillStyle = Pp.faceD; c.fillRect(X0, Y0 + TS, TS + 0.5, TS * 0.3); }
      c.fillStyle = Pp.p[hsh(p.x + x, p.y + y, 1) < 0.5 ? 3 : 4]; c.fillRect(X0, Y0, TS + 0.5, TS + 0.5); c.fillStyle = 'rgba(0,0,0,.10)'; c.fillRect(X0, Y0 + TS * 0.46, TS, Math.max(1, TS * 0.05));
      c.fillStyle = Pp.rim; const w = TS * 0.1; if (!has(x, y - 1)) c.fillRect(X0, Y0, TS, w); if (!has(x, y + 1)) c.fillRect(X0, Y0 + TS - w, TS, w); if (!has(x - 1, y)) c.fillRect(X0, Y0, w, TS); if (!has(x + 1, y)) c.fillRect(X0 + TS - w, Y0, w, TS); }
    deckPics.set(key, cv); return cv; }
  function drawGround(c) {
    /*<FA-flora>*/ if (SCN) SCN.drawGround(c); /*</FA-flora>*/
    if (!pats.length) return; const TS = X.TS(), Tz = TS * (g.zoom || 1), k = X.SK(), W = X.W(), Hh = X.H();
    sync(me); const ptx = Math.floor(me.x), pty = Math.floor(me.y);
    for (const p of pats) { const X0 = X.sx(p.x), Y0 = X.sy(p.y); if (X0 > W || Y0 > Hh || X0 + p.w * Tz < 0 || Y0 + (p.h + 1) * Tz < 0) { p.cut = 0; continue; }
      const px = ptx - p.x, py = pty - p.y, under = (me.fl | 0) !== p.fl && px >= -1 && py >= -1 && px <= p.w && py <= p.h && me.afq < onFloorNear(p, px, py) - WALL;
      p.cut += ((under ? 1 : 0) - p.cut) * (calm() ? 1 : 0.25); if (p.cut < 0.02) p.cut = 0;
      const cv = deckPic(p, TS, k); stats.deckDraws++;
      /* its shadow on what lies below, down and to the right */
      if (cv.afShade) { c.save(); c.globalAlpha = 0.42 * (1 - 0.5 * p.cut); c.drawImage(cv.afShade, X0 - 0.55 * Tz, Y0 - 0.35 * Tz, (p.w + 2) * Tz, (p.h + 2) * Tz); c.restore(); } /* FA */ else { c.save(); c.globalAlpha = 0.22 * (1 - 0.5 * p.cut); c.fillStyle = '#060A12'; for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) if (p.hq[y * p.w + x] >= 0) c.fillRect(X0 + (x + 0.35) * Tz, Y0 + (y + 0.6) * Tz, Tz + 0.5, Tz + 0.5); c.restore(); }
      c.save(); c.globalAlpha = 1 - 0.82 * p.cut; if (cv.afPad) c.drawImage(cv, X0 - Tz, Y0 - Tz, (p.w + 2) * Tz, (p.h + 2) * Tz); /* FA */ else c.drawImage(cv, X0, Y0, p.w * Tz, (p.h + 1) * Tz); c.restore(); }
  }
  const onFloorNear = (p, px, py) => { const x = clamp(px, 0, p.w - 1), y = clamp(py, 0, p.h - 1); for (let r = 0; r < 3; r++) for (let yy = y - r; yy <= y + r; yy++) for (let xx = x - r; xx <= x + r; xx++) if (xx >= 0 && yy >= 0 && xx < p.w && yy < p.h && p.hq[yy * p.w + xx] >= 0) return p.hq[yy * p.w + xx]; return 32767; };
  const cutaway = (x, y) => { const tx = Math.floor(x), ty = Math.floor(y); for (const p of pats) { const px = tx - p.x, py = ty - p.y; if (px >= 0 && py >= 0 && px < p.w && py < p.h && p.hq[py * p.w + px] >= 0) return p.cut; } return 0; };

  /* ---------- things that stand (plain for now): the tents of the three camps (01 P, 05 O, 10 N; the flag
     is gold once the camp is found; the camp module's own plain markers are put away) and the gold seed lantern of 01 P ---------- */
  const propPics = new Map();
  function propPic(kind, TS, k) { const key = kind + '|' + TS + '|' + k; let cv = propPics.get(key); if (cv) return cv; const P = TS * k;
    cv = document.createElement('canvas'); cv.width = Math.round(P * 3); cv.height = Math.round(P * 2.6); const c = cv.getContext('2d'); c.translate(cv.width / 2, cv.height - P * 0.25);
    if (kind === 'tent' || kind === 'tent0') { c.fillStyle = 'rgba(8,12,20,.28)'; c.beginPath(); c.ellipse(P * 0.15, P * 0.05, P * 1.25, P * 0.3, 0, 0, 6.283); c.fill();
      c.fillStyle = '#F3E7C6'; c.beginPath(); c.moveTo(-P * 1.15, 0); c.lineTo(0, -P * 1.75); c.lineTo(P * 1.15, 0); c.closePath(); c.fill();
      c.fillStyle = '#D9B45A'; c.beginPath(); c.moveTo(-P * 0.62, 0); c.lineTo(0, -P * 1.75); c.lineTo(-P * 0.3, 0); c.closePath(); c.fill(); c.beginPath(); c.moveTo(P * 0.62, 0); c.lineTo(0, -P * 1.75); c.lineTo(P * 0.3, 0); c.closePath(); c.fill();
      c.fillStyle = '#3A2C22'; c.beginPath(); c.moveTo(-P * 0.26, 0); c.lineTo(0, -P * 0.95); c.lineTo(P * 0.26, 0); c.closePath(); c.fill();
      c.strokeStyle = '#6B4E2E'; c.lineWidth = P * 0.05; c.beginPath(); c.moveTo(0, -P * 1.75); c.lineTo(0, -P * 2.05); c.stroke(); c.fillStyle = kind === 'tent' ? '#E8B84A' : '#9A8FA8'; c.beginPath(); c.moveTo(0, -P * 2.05); c.lineTo(P * 0.42, -P * 1.93); c.lineTo(0, -P * 1.8); c.closePath(); c.fill(); }
    else { c.fillStyle = 'rgba(8,12,20,.25)'; c.beginPath(); c.ellipse(0, 0, P * 0.3, P * 0.1, 0, 0, 6.283); c.fill(); c.strokeStyle = '#6B4E2E'; c.lineWidth = P * 0.07; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(P * 0.05, -P * 0.8, P * 0.28, -P * 1.15); c.stroke();
      c.fillStyle = 'rgba(255,214,110,.35)'; c.beginPath(); c.arc(P * 0.3, -P * 1.0, P * 0.42, 0, 6.283); c.fill(); c.fillStyle = '#FFD86E'; c.beginPath(); c.ellipse(P * 0.3, -P * 1.0, P * 0.17, P * 0.22, 0, 0, 6.283); c.fill(); c.fillStyle = '#FFF6CF'; c.beginPath(); c.arc(P * 0.25, -P * 1.06, P * 0.06, 0, 6.283); c.fill(); }
    propPics.set(key, cv); return cv; }
  let ownTents = false;   /* the camp markers were put away (made.camp exists only once the stage is put together) */
  const PROPS = T.raw.props.map(q => { const o = { kind: q[0], d: secD[(Math.floor(q[2]) >> 4) * SW + (Math.floor(q[1]) >> 4)], x: q[1] + (q[3] ? q[3] / 2 - 0.5 : 0), y: q[2] + 0.45, draw(c) { /*<FA-props>*/ if (typeof AF_PROPS !== 'undefined' && AF_PROPS.drawProp(c, X, o, band(o.d), !made.camp || !made.camp.discovered || made.camp.discovered(o.d))) return; /*</FA-props>*/ const TS = X.TS(), k = X.SK(), z = (g.zoom || 1), cv = propPic(o.kind === 'tent' && o.d && made.camp && made.camp.discovered && !made.camp.discovered(o.d) ? 'tent0' : o.kind, TS, k), w = cv.width / k * z, h = cv.height / k * z, sway = o.kind === 'lantern' && !calm() ? Math.sin(g.t * 1.7) * 0.05 : 0;
      const sx = X.sx(o.x), sy = X.sy(o.y); if (sway) { c.save(); c.translate(sx, sy); c.rotate(sway); c.drawImage(cv, -w / 2, -h + TS * z * 0.25, w, h); c.restore(); } else c.drawImage(cv, sx - w / 2, sy - h + TS * z * 0.25, w, h); } }; return o; });
  function ents() { if (!PROPS.length) return NONE; if (!ownTents && made.camp && made.camp.art) { ownTents = true; made.camp.art(false); } const cam = X.cam, Tz = X.TS() * (g.zoom || 1), hw = X.W() / 2 / Tz + 3, hh = X.H() / 2 / Tz + 4; let out = null; for (const o of PROPS) if (Math.abs(o.x - cam.x) < hw && Math.abs(o.y - cam.y) < hh) (out || (out = [])).push([o.y, o]); return out || NONE; }
  const NONE = [];
  /* (forest-stream) a camera that leans (a Traverse's bank) sees past the screen's own corners: what fills the whole screen is laid that much wider, about the same middle */
  const wide = (c, W, H, f) => { const a = Math.abs(g.roll && g.roll.a || 0); if (a < 1e-4) return f(W, H); const s = Math.sin(Math.max(a, 0.05)), px = Math.ceil(H / 2 * s) + 4, py = Math.ceil(W / 2 * s) + 4; c.save(); c.translate(-px, -py); const r = f(W + px * 2, H + py * 2); c.restore(); return r; };
  /* ---------- the module ---------- */
  const ANCH = {};
  const self = {
    T, stats,
    /* 5.3: read by everyone */
    tile: (x, y) => { const tx = Math.floor(x), ty = Math.floor(y); return tx < 0 || ty < 0 || tx >= MW || ty >= MH ? 0 : T.G[ty * MW + tx]; },
    kind: (x, y) => kAt(Math.floor(x), Math.floor(y)),
    h: (x, y, fl) => { const v = fl == null ? nearest(Math.floor(x), Math.floor(y), me.afq || 0) : onFloor(Math.floor(x), Math.floor(y), fl | 0); return v === NOH ? null : v / QM; },
    floorAt: (x, y, zHint) => { const v = nearest(Math.floor(x), Math.floor(y), (zHint == null ? (me.afq || 0) / QM : zHint) * QM); return v === NOH ? -1 : bfl; },
    surfaces: (x, y) => { const tx = Math.floor(x), ty = Math.floor(y), out = [], gh = hAt(tx, ty); if (gh !== NOH) out.push({ fl: 0, z: gh / QM }); for (const p of pats) { const v = onFloor(tx, ty, p.fl); if (v !== NOH) out.push({ fl: p.fl, z: v / QM }); } return out; },
    sameFloor, los, canStand, safe, where, band, line, along, level, sector, sectorOf, prewarm, cutaway, place, zOf,
    foothold: () => { const h = holds[holds.length - 1]; return h ? { x: h.x, y: h.y, fl: h.fl, z: h.q / QM } : null; },
    falling: () => !!fall, drop: tiles => drop(tiles),
    /* the fixed anchors the bake places (the survey's own are AF.pad / sites / slots / traps / devices / courses) */
    gates: () => ANCH.gates || (ANCH.gates = T.raw.gates.map(q => ({ passage: q[0], end: q[1], pad: q[2], x: q[3], y: q[4], ux: q[5], uy: q[6] }))),   /* 46: where a passage meets its gate pad's rim, facing along it */
    camps: () => ANCH.camps || (ANCH.camps = T.raw.camps.map(q => ({ d: q[0], pad: q[1], ix: q[2], x: q[3], y: q[4], r: q[5] }))),   /* 01 P, 05 O, 10 N */
    gather: () => ANCH.gather || (ANCH.gather = T.raw.gather.map(q => ({ id: q[0], x: q[1], y: q[2] }))),   /* the 72 patches, in AF_DATA's order */
    arenas: () => ANCH.arenas || (ANCH.arenas = T.raw.arenas.map(q => ({ d: q[0], ix: q[1], x: q[2], y: q[3], r: q[4], marks: [0, 1, 2, 3].map(i => ({ x: q[5][i * 2], y: q[5][i * 2 + 1] })) }))),   /* the 12 arenas M and their four rim marks */
    arches: () => ANCH.arches || (ANCH.arches = T.raw.arches.map(q => ({ d: q[0], ref: q[1], fl: q[2], x: q[3], y: q[4], ux: q[5], uy: q[6], hw: q[7], z: q[8], rl: q[9], hd: q[10] }))),   /* a district's underpass: the link below, the deck's floor, where and which way */
    props: () => ANCH.props || (ANCH.props = T.raw.props.map(q => ({ kind: q[0], x: q[1], y: q[2], w: q[3] }))),
    shelves: ix => { const c = T.raw.courses[ix]; return c ? c.slice(1).map(q => ({ x: q[0], y: q[1], z: q[2], ux: q[3], uy: q[4], hl: q[5], hw: q[6], slope: q[7] })) : null; },   /* a jump course's landings: centre, height, the course's direction there, half length and width, slope (m a tile along the direction) */
    socket: (ix, end) => { const d = AF.devices()[ix]; if (!d) return null; const e = d.ends[end ? 1 : 0], o = d.ends[end ? 0 : 1], dd = Math.hypot(o.x - e.x, o.y - e.y) || 1, h = nearest(Math.floor(e.x), Math.floor(e.y), e.z * QM); return { x: e.x, y: e.y, z: h === NOH ? e.z : h / QM, fl: h === NOH ? 0 : bfl, ux: (o.x - e.x) / dd, uy: (o.y - e.y) / dd, pad: e.pad }; },   /* a Traverse end: where it stands, the way it faces */
    STEP_M: STEP / QM, WALL_M: (WALL + 1) / QM, SEE_M: SEE / QM,
    /* 5.4: what the engine asks */
    engine: { block, blocked, move, los: losXY, flow, petMode: () => (hopping() ? 1 : 0), air, land, holds: holdsBody, canHit, canHurt, sees, hides, canPick, /*<FA-world>*/ chunkMax: (a, b) => (GR && AF_ART.usable() ? Math.max(12, a * b + 4) : 40), chunkQuick: () => !!(GR && AF_ART.usable()), chunkNext: (x0, y0, x1, y1, has) => (GR ? GR.next(X.cam, x0, y0, x1, y1, has) : null), chunk: (cx, cy, TS, k) => (GR && GR.chunk(cx, cy, TS, k)) || chunk(cx, cy, TS, k), backdrop: (c, W, Hh, Tz) => (GR ? wide(c, W, Hh, (w2, h2) => GR.back(c, w2, h2, Tz, X.cam, calm() ? 0 : g.t, PAL[bandOf[secD[sectorOf(X.cam.x, X.cam.y)] || 1]].mist)) : backdrop(c, W, Hh, Tz)), /* (forest-stream: the ground laid on the screen, and painted ahead, by 30d5) */ sheet: GR && GR.view ? (c, k) => GR.view(c, X, k) : null, sheetWarm: GR && GR.view ? (cx, cy, k) => GR.on() && GR.warmAsk(cx, cy, X.TS(), k) : null, open: GR ? GR.openAt : null, lay: c => { if (GR) wide(c, X.W(), X.H(), (w2, h2) => GR.lay(c, w2, h2, X.TS() * (g.zoom || 1), X.cam, calm() ? 0 : g.t)); } /*</FA-world>*/ },
    start() { /*<FA-world>*/ if (typeof AF_ART !== 'undefined') AF_ART.enter({ cap: low() ? 9e6 : 22e6, light: band(secD[sectorOf(me.x, me.y)] || 1) }); /* (the engine is still being made here: its tile size and sharpness come with preload) */ /*</FA-world>*/ const h = nearest(Math.floor(me.x), Math.floor(me.y), X.F.forest && X.F.forest.z != null ? X.F.forest.z * QM : 0); me.afq = h === NOH ? 0 : h; me.fl = h === NOH ? 0 : bfl; me.afx = me.x; me.afy = me.y; noteFoothold(); sectorTick(); },
    update(dt) {
      /*<FA-world>*/ if (typeof AF_ART !== 'undefined') { AF_ART.setRes(X.TS() * artK()); AF_ART.pump(3); } if (GR) { GR.wake(X); GR.tick(X, dt); } /*</FA-world>*/
      /*<FA-flora>*/ if (SCN) SCN.update(dt); /*</FA-flora>*/
      if (fall) fallTick(dt);
      else if (dropping) { if (me.jump || me.ride || me.leap || me.swIn || me.dead) dropping = false; else { dropV -= 34 * dt; me.z = Math.max(0, (me.z || 0) + dropV * dt); if (me.z <= 0) { me.z = 0; dropping = false; puff(Math.min(1.6, 0.6 - dropV * 0.06)); if (X.sfx && X.sfx.note) X.sfx.note(150, 0.07, 'sine', 0.14, 96); } } }
    },
    slow() { noteFoothold(); sectorTick(); },
    drawGround, ents: /*<FA-flora>*/ () => (SCN ? SCN.ents(ents()) : ents()) /*</FA-flora>*/, cam: () => null, /*<FA-world>*/ preload: () => (GR ? AF_ART.setRes(X.TS() * artK()) || GR.preload(secD[sectorOf(X.M.start.x, X.M.start.y)] || 1) : []) /*<FA-flora>*/ .concat(SCN ? SCN.preload() : []) /* (forest-stream) */ .concat(GR && GR.warmNext ? Array.from({ length: 30 }, () => () => GR.warmNext()) : []), scenery: SCN, /*</FA-flora>*/ /*</FA-world>*/
    destroy() { /*<FA-flora>*/ if (SCN) SCN.destroy(); /*</FA-flora>*/ /*<FA-world>*/ if (typeof AF_ART !== 'undefined') AF_ART.leave(); if (GR) GR.leave(); /*</FA-world>*/ deckPics.forEach(cv => { try { cv.width = cv.height = 1; } catch (e) {} }); deckPics.clear(); propPics.forEach(cv => { try { cv.width = cv.height = 1; } catch (e) {} }); propPics.clear(); lines.clear(); if (fall) { g.petK = fall.petK; fall = null; } for (let s = 0; s < lvl.length; s++) if (lvl[s]) { for (let v = lvl[s]; v > 0; v--) AF.emit('af:sector:out', { sector: s, level: LV[v] }); lvl[s] = 0; } },
    /* for tests and the developer's overlay */
    _dbg: { best, lowest, nearest, onFloor, holds, lvl, get fall() { return fall; }, get dropping() { return dropping; }, sectorTick, noteFoothold, startFall, wall },
  };
  return self;
});

/* ---- the bare composer: the region walked with the world alone. 30k-forest-game.js (W8) replaces AF.game; this one is here so the
   world can be entered and tested before it exists, and shows what a composer owes the engine: the rift module's own members
   (update, goal, ents, drawGround, drawObj, drawOver, tap, cam, hud) and every module's `engine` hooks ---- */
if (!AF.game) AF.game = {
  bare: true,
  map: F => AF.terrain.map(F),
  create(X) {
    const made = AF.make(X), order = AF.ORDER.map(n => made[n]).filter(Boolean), took = new Set(); let slowT = 0;
    const FR = { made, bare: true,
      update(dt) { for (const m of order) if (m.update) m.update(dt); slowT += dt; if (slowT >= 0.2) { for (const m of order) if (m.slow) m.slow(slowT); slowT = 0; } },
      goal: () => 'Ancient Forest', hud: () => null, act: () => false, hideHud: () => false,
      ents() { let out = []; for (const m of order) if (m.ents) { const e = m.ents(); if (e && e.length) out = out.concat(e); } return out; },
      drawGround(c) { for (const m of order) if (m.drawGround) m.drawGround(c); },
      drawObj(c, e) { if (e && e.draw) e.draw(c); },
      drawOver(c) { for (const m of order) { if (m.drawOver) m.drawOver(c); if (m.drawHud) m.drawHud(c); } },
      tap(x, y) { for (const m of order) if (m.tap && m.tap(x, y)) return true; return false; },
      key(k, on) { for (const m of order) if (m.key && m.key(k, on)) return true; return false; },
      cam() { for (const n of ['hunt', 'traverse', 'world']) { const m = made[n], v = m && m.cam ? m.cam() : null; if (v) return v; } return null; },
      preload(P) { let out = []; for (const m of order) if (m.preload) { const j = m.preload(P); if (j && j.length) out = out.concat(j); } return out; },
      idle() {}, boss() {}, intro: () => null,
      destroy() { for (const m of order) if (m.destroy) { try { m.destroy(); } catch (e) {} } } };
    for (const m of order) if (m.engine) for (const k in m.engine) if (!took.has(k)) { took.add(k); FR[k] = m.engine[k]; }
    for (const m of order) if (m.start) m.start();
    return FR;
  },
};
