/* ---------- The Drowned Belfry in HD (vNEXT HD): its props in the game (BELP_HD). The models are 31b3b + 31b3c (BELP_DEF), their materials and shapes 31b3a (BELP_KIT) ----------
   HOW   a picture a kind, variant and dungeon is made once by the art kit, copied off its working page into a picture of its own (with its halo, its fade into the dark) and handed
         to whoever asks for the old one: DunWorld.propSprite (the props and the loot; so BREAK_FX shatters the new picture, 20b2), BELPROPS.draw / sprite (the arenas' things),
         TRAP_ART's own cache (saw, track, spike plate: 20n9f asks trap()), the four floor traps (20n7 asks floor()). What was not made behind the loading screen is made one a frame,
         the old picture standing in. Things with a life of their own have 6 or 8 frames; the frame is chosen when the picture is asked for.
   SMALL the set dressing: little things at walls' feet, in corners and round props, laid by a rule out of the tiles' own numbers (the same every time), never solid, never in a
         room's middle, never by an edge, a trap, a door, a valve or anything one can use. Its places are worked out once a cell of 8 x 8 tiles and drawn under everything that stands.
     BELP_HD.on()   .get(kind, v, D, px) -> { cv, ax, ay, px }   .draw(c, kind, v, x, y, T, o)   .floor(c, kind, i, x, y, T)   .stats
   A sprite's `q` says how many of the engine's picture px one of its own is (the engine and BREAK_FX multiply by it). ---------- */
var BELP_HD = (() => {
  if (typeof HD === 'undefined' || typeof BELP_KIT === 'undefined' || !BELP_KIT || typeof BELP_DEF === 'undefined') return null;
  const A = AF_ART, DEF = BELP_DEF, SMALL = BELP_KIT.SMALL, H69 = 0.695, W1 = typeof window !== 'undefined' ? window : {}, now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const on = () => HD.on('belfry') && W1.__BELPHD !== 0, PIC = new Map(), QUE = [], ST = { made: 0, ms: 0, max: 0, late: 0, small: 0, why: '' };
  let CX = null, X = null, D0 = 1, CELL = new Map(), BYTES = 0, tick = 0;
  for (const k in SMALL) SMALL[k].dim = [0.66, 0.70, 0.70];   /* (what lies on the floor is quieter than what stands on it) */
  const LN = { 1: 'belchurch', 2: 'belfoundry', 3: 'belstorm' };
  /* a tall thing's key light stands higher, so that its shadow stays by it */
  const LC = {}; const lightOf = (h, D) => { const nm = D === 1 && CX && CX.light ? CX.light : LN[D], k = h > 2.6 ? 1 : h > 1.6 ? 0.5 : 0, key = nm + k; if (LC[key]) return LC[key]; const L = Object.assign({}, A.LIGHTS[nm] || A.LIGHTS[LN[D]]), t = [-0.40, -0.12, 0.91]; L.l = L.l.map((v, i) => v + (t[i] - v) * k); return (LC[key] = L); };
  const defOf = k => { const i = k.indexOf('@'); return DEF[i < 0 ? k : k.slice(0, i)] || null; }, dunOf = k => (k.endsWith('@d2') ? 2 : k.endsWith('@d3') ? 3 : D0);
  const items = (d, v, D, seed) => (q, ph) => { const L = [], f = [D === 2 ? 1 : 0, D === 3 ? 1 : 0, seed, d.tide || 0, d.f1 || 0.4, 0, 0, 0], B = A.builder(q); d.m(B, v, D, ph || 0); const rz = d.turn ? d.turn[v % d.turn.length] : 0; if (B.tris) L.push({ g: B.done(), f, rz, tint: d.dim }); if (d.b) { const C = A.builder(q); d.b(C, v, D, ph || 0); if (C.tris) L.push({ g: C.done(), f, rz, tint: d.dim, blend: true }); } return L; };
  /* one picture made now: { fr: [{ cv, ax, ay }], px } */
  function make(d, name, v, D, px, small) {
    const t0 = now(), T = d.trap || {}, low = HD.low(), n = d.frames ? (low ? Math.ceil(d.frames / 2) : d.frames) : 1, k = Math.round((px || A.res) * (px ? 1 : d.px || 1)), key = 'belp:' + (small ? 's.' : '') + name + '|' + v + '|' + D + '|' + k, src = items(d, v, D, (typeof v === 'number' ? v : 3) * 1.7 + name.length);
    const pic = A.bake(key, n > 1 ? (q, ph) => src(q, ph) : q => src(q, 0), { h: d.h || 1, px: k, frames: n, light: T.light || lightOf(d.h, D), pitch: T.pitch, shadow: d.ground ? 0 : T.shadow == null ? (d.shadow == null ? 1 : d.shadow) : T.shadow, glow: d.glow && !low ? d.glow(v, D) : null, pad: 0.04, now: true });
    if (!pic.ready || !pic.fr.length) { ST.why = A.S.why || name; A.drop(key); return null; }
    const out = { fr: [], px: k, n, bytes: 0 }; for (let i = 0; i < n; i++) { const r = pic.fr[i], hl = d.halo && d.halo(v, D, i / n), gr = d.ground; let x0 = -r.ax, y0 = -r.ay, x1 = x0 + r.w, y1 = y0 + r.h; if (hl) { x0 = Math.min(x0, (hl[0] - hl[2]) * k); x1 = Math.max(x1, (hl[0] + hl[2]) * k); y0 = Math.min(y0, (-hl[1] * H69 - hl[2]) * k); } if (gr) { x0 = Math.min(x0, (0.1 - gr) * k); x1 = Math.max(x1, (0.1 + gr) * k); y1 = Math.max(y1, gr * 0.5 * k); }
      if (d.fade) y0 = Math.max(y0, -d.fade[1] * H69 * k); x0 = Math.floor(x0); y0 = Math.floor(y0); const w = Math.max(1, Math.ceil(x1 - x0)), h = Math.max(1, Math.ceil(y1 - y0)), cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d');
      if (gr) { c.save(); c.translate(0.1 * k - x0, 0.05 * k - y0); c.scale(1, 0.42); const g = c.createRadialGradient(0, 0, 0, 0, 0, gr * k); g.addColorStop(0, 'rgba(4,10,14,.46)'); g.addColorStop(0.55, 'rgba(4,10,14,.26)'); g.addColorStop(1, 'rgba(4,10,14,0)'); c.fillStyle = g; c.fillRect(-gr * k, -gr * k, gr * 2 * k, gr * 2 * k); c.restore(); }
      c.drawImage(r.cv, r.x, r.y, r.w, r.h, -r.ax - x0, -r.ay - y0, r.w, r.h);
      if (hl) { const hx = hl[0] * k - x0, hy = -hl[1] * H69 * k - y0, R = hl[2] * k, g = c.createRadialGradient(hx, hy, 0, hx, hy, R); g.addColorStop(0, `rgba(${hl[3]},${hl[4]})`); g.addColorStop(0.22, `rgba(${hl[3]},${hl[4] * 0.42})`); g.addColorStop(0.6, `rgba(${hl[3]},${hl[4] * 0.10})`); g.addColorStop(1, `rgba(${hl[3]},0)`); c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.fillRect(hx - R, hy - R, R * 2, R * 2); c.globalCompositeOperation = 'source-over'; }   /* (the light in the air round a lamp) */
      if (d.fade) { const a = -d.fade[1] * H69 * k - y0, b = -d.fade[0] * H69 * k - y0, g = c.createLinearGradient(0, a, 0, b); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.globalCompositeOperation = 'destination-out'; c.fillStyle = g; c.fillRect(0, 0, w, b); }
      out.fr.push({ cv, ax: -x0, ay: -y0, P: k, q: 1 }); out.bytes += w * h * 4; }
    A.drop(key); BYTES += out.bytes; const ms = now() - t0; ST.made++; ST.ms += ms; ST.max = Math.max(ST.max, ms); return out; }
  const loading = () => { try { return !X || !X.g || X.g.t < 0.05; } catch (e) { return true; } };
  const vOf = (d, v) => (typeof v === 'number' ? (((v | 0) % (d.n || 1)) + (d.n || 1)) % (d.n || 1) : v);
  /* the pictures of a thing; force: made at once (the loading screen), else it waits its turn and null is said */
  function pics(d, name, v, D, px, force, small) { const key = name + '|' + v + '|' + D + '|' + (px || 0) + (small ? 's' : ''); let p = PIC.get(key); if (p !== undefined) return p && p.fr ? p : null; if (force || loading()) { p = null; try { p = make(d, name, v, D, px, small); } catch (e) { ST.why = name + ': ' + (e && e.message); } PIC.set(key, p); return p; }
    PIC.set(key, null); ST.late++; QUE.push([key, d, name, v, D, px, small]); return null; }
  const frame = (p, o) => p.fr[p.n > 1 ? Math.floor(((X && X.g ? X.g.t : 0) * 8 + (o || 0)) % p.n) : 0];
  function get(kind, v, px, force) { if (!on()) return null; const d = defOf(kind); if (!d || d.trap) return null; const D = dunOf(kind), k = kind.indexOf('@'), name = k < 0 ? kind : kind.slice(0, k), vv = vOf(d, v), p = pics(d, name, vv, D, px, force); return p ? frame(p, vv * 2.3) : null; }
  /* the engine's prop pictures: any kind of the Belfry's (or a loot box) in this rift */
  function hookProps() { if (typeof DunWorld === 'undefined' || !DunWorld.propSprite || DunWorld.propSprite.__belp) return; const old = DunWorld.propSprite; const f = function (kind, T, k, v) { if (X && on() && defOf(kind)) { const s = get(kind, v); if (s) { s.q = T * k / s.P; return s; } } return old.apply(this, arguments); }; for (const n of Object.keys(old)) f[n] = old[n]; f.__belp = 1; DunWorld.propSprite = f; }
  /* the arenas' and the hall's things asked for by name */
  function draw(c, name, v, x, y, T, o) { if (!on()) return false; const d = DEF[name]; if (!d || d.trap) return false; const s = get(name, typeof v === 'number' ? v : 0); if (!s) return false; o = o || {}; const f = T * (o.s || 1) / s.P; c.save(); if (o.alpha != null) c.globalAlpha *= o.alpha; c.translate(x, y); if (o.rot) c.rotate(o.rot); c.drawImage(s.cv, -s.ax * f, -s.ay * f, s.cv.width * f, s.cv.height * f); c.restore(); return true; }
  function hookBel() { const P = W1.BELPROPS; if (!P || P.__hdp) return; P.__hdp = 1; const d0 = P.draw, s0 = P.sprite, p0 = P.painter; P.draw = function (c, name, v, x, y, T, o) { return draw(c, name, v, x, y, T, o) || d0.apply(this, arguments); }; P.sprite = function (n, v) { return (on() && DEF[n] && get(n, v)) || s0.apply(this, arguments); };
    P.painter = function (list) { const old = p0.apply(this, arguments); if (!on() || !list.every(q => DEF[q[0]])) return old; return (c, k) => { for (const [n, v] of list) draw(c, n, v, 0, 0, k); }; }; }
  /* 20n9f's pictures (P px a tile; its light is the land's) */
  function trap(name, v, P) { if (!on() || W1.__BELPHD === 0) return null; const d = DEF[name]; if (!d || !d.trap) return null; const p = pics(d, name, v, D0, Math.max(8, Math.round(P)), true); return p ? p.fr[0] : null; }
  /* 20n7's floor traps: true when drawn */
  function floor(c, kind, i, x, y, T) { if (!on()) return false; const d = DEF[kind]; if (!d) return false; const p = pics(d, kind, vOf(d, i), D0); if (!p) return false; const s = p.fr[0], f = T / s.P; c.drawImage(s.cv, x - s.ax * f, y - s.ay * f, s.cv.width * f, s.cv.height * f); return true; }

  /* ======================= the set dressing ======================= */
  const hh = (x, y, s) => A.hsh(x, y, s);
  /* what lies about in each dungeon: at a wall's foot, in a corner, round a prop */
  const LAY = { 1: { wall: ['silt', 'silt', 'kelpy', 'kelpy', 'shells', 'stones', 'slates', 'hymn', 'candles', 'weedpool', 'stones'], corner: ['silt', 'kelpy', 'stones', 'coil', 'fishskull', 'candles', 'hymn', 'coins'], prop: ['shells', 'stones', 'silt', 'kelpy', 'weedpool', 'slates'] },
    2: { wall: ['silt', 'slag', 'slag', 'gears', 'stones', 'links', 'shavings', 'hymn', 'slates'], corner: ['silt', 'gears', 'coil', 'links', 'slag', 'coins', 'stones'], prop: ['slag', 'shavings', 'shavings', 'gears', 'silt', 'stones'] },
    3: { wall: ['slates', 'stones', 'weedpool', 'silt', 'kelpy', 'slates', 'links', 'candles', 'hymn'], corner: ['coil', 'slates', 'silt', 'stones', 'coil', 'fishskull', 'coins'], prop: ['stones', 'slates', 'weedpool', 'kelpy', 'shells'] } };
  const WIDE = /^(silt|weedpool|hymn|coil)$/; for (const k in LAY) LAY[k].side = LAY[k].wall.filter(q => !WIDE.test(q));   /* (at a side wall: nothing wide enough to climb it) */
  function lay(cx, cy) { const key = cx * 4096 + cy, was = CELL.get(key); if (was) return was; const L = []; CELL.set(key, L); const M = X.M; if (!M || !M.G || typeof T_FLOOR === 'undefined') return L; const { MW, MH, G } = M, C8 = 8, at = (x, y) => (x < 0 || y < 0 || x >= MW || y >= MH ? T_SOLID : G[y * MW + x]), prop = (x, y) => !!(M.props && M.props.has(y * MW + x)), wall = (x, y) => at(x, y) === T_SOLID && !prop(x, y), fl = (x, y) => at(x, y) === T_FLOOR && !prop(x, y), gap = (x, y) => at(x, y) === T_GAP, W = LAY[D0] || LAY[1];
    const objs = (X.rift && X.rift.objs) || [], keep = (x, y) => { for (const o of objs) if (o && !/^(beltrapG|beltrapL|bellate)$/.test(o.kind) && Math.abs(o.x - x) < 1.7 && Math.abs(o.y - y) < 1.7) return true; const s = M.start; if (s && Math.hypot(s.x - x, s.y - y) < 2.2) return true; for (const h of X.hazards && typeof X.hazards !== 'function' ? X.hazards : []) if (Math.abs(h.x - x) < 1.2 && Math.abs(h.y - y) < 1.2) return true; return false; };
    const put = (list, x, y, s, r, sc) => { if (keep(x, y)) return; const k = list[Math.floor(hh(x * 16, y * 16, s) * list.length)], d = SMALL[k]; L.push({ k, d, v: Math.floor(hh(x * 16, y * 16, s + 1) * d.n), x, y, s: (sc || 1) * (0.88 + 0.26 * hh(x * 16, y * 16, s + 2)), fx: hh(x * 16, y * 16, s + 3) < 0.5 ? -1 : 1 }); };
    for (let y = cy * C8; y < cy * C8 + C8; y++) for (let x = cx * C8; x < cx * C8 + C8; x++) { if (!fl(x, y)) continue; let edge = false; for (let j = -1; j <= 1 && !edge; j++) for (let i = -1; i <= 1; i++) if (gap(x + i, y + j)) { edge = true; break; } if (edge) continue;
      const n = wall(x, y - 1), w = wall(x - 1, y), e = wall(x + 1, y), h = hh(x, y, 601), h2 = hh(x, y, 607), jx = hh(x, y, 613) - 0.5, jy = hh(x, y, 617) - 0.5;
      if (n && (w || e)) { if (h < 0.85) put(W.corner, x + 0.5 + (w ? -0.16 : 0.16), y + 0.34 + jy * 0.1, 621); if (h2 < 0.6) put(W.side, x + 0.5 + (w ? 0.22 : -0.22), y + 0.66 + jy * 0.15, 631, 0, 0.85); }
      else if (n) { if (h < 0.50) put(W.wall, x + 0.5 + jx * 0.6, y + 0.30 + jy * 0.12, 641); } else if (w || e) { if (h < 0.34) put(W.side, x + 0.5 + (w ? -0.24 : 0.24), y + 0.5 + jy * 0.6, 651, 0, 0.9); } }
    /* round what stands: two or three small things at its foot, on its near side */
    if (M.props) M.props.forEach((kind, k) => { const px = k % MW, py = Math.floor(k / MW); if (px < cx * C8 || px >= cx * C8 + C8 || py < cy * C8 || py >= cy * C8 + C8 || !defOf(kind)) return; for (let i = 0; i < 3; i++) { if (hh(px, py, 661 + i) > 0.62) continue; const a = [2.75, 0.35, 1.7][i] + (hh(px, py, 671 + i) - 0.5) * 0.7, r = 0.92 + hh(px, py, 681 + i) * 0.35, x = px + 0.5 + Math.cos(a) * r, y = py + 0.85 + Math.sin(a) * r * 0.72; if (!fl(Math.floor(x), Math.floor(y)) || gap(Math.floor(x), Math.floor(y) + 1) || gap(Math.floor(x + 0.4), Math.floor(y)) || gap(Math.floor(x - 0.4), Math.floor(y))) continue; put(W.prop, x, y, 691 + i, 0, 0.85); } });
    return L; }
  function dressing(c) { if (W1.__BELPDRESS === 0) return; const T = X.Tz(), w = X.W(), h = X.H(), me = X.me; if (!me) return; const x0 = me.x - X.sx(me.x) / T, y0 = me.y - X.sy(me.y) / T, x1 = x0 + w / T, y1 = y0 + h / T; let n = 0;   /* (what the screen shows, in tiles) */
    for (let cy = Math.floor((y0 - 1) / 8); cy <= Math.floor((y1 + 1) / 8); cy++) for (let cx = Math.floor((x0 - 1) / 8); cx <= Math.floor((x1 + 1) / 8); cx++) { const L = lay(cx, cy); for (let i = 0; i < L.length; i++) { const q = L[i]; if (q.x < x0 - 0.8 || q.x > x1 + 0.8 || q.y < y0 - 0.6 || q.y > y1 + 0.8) continue; if (X.isExp && !X.isExp(q.x, q.y)) continue; const p = pics(q.d, q.k, q.v, D0, 0, false, true); if (!p) continue; const s = p.fr[0], f = T * q.s / s.P; c.drawImage(s.cv, X.sx(q.x) - s.ax * f, X.sy(q.y) - s.ay * f, s.cv.width * f, s.cv.height * f); n++; } } ST.small = n; }

  /* ======================= the stage ======================= */
  HD.use('belfry', 'props', {
    start(ctx) { CX = ctx; X = ctx.X; D0 = ctx.light === 'belfoundry' ? 2 : ctx.light === 'belstorm' ? 3 : 1; CELL = new Map(); A.count('belprops', () => BYTES); hookProps(); hookBel(); },
    jobs(ctx) { const J = [], add = (d, n, v, small) => J.push(() => { pics(d, n, v, D0, 0, true, small); }), S2 = ctx.S || {}, seen = new Set(); const W = LAY[D0]; if (!ctx.F.fiend) { for (const k of new Set([].concat(W.wall, W.corner, W.prop))) for (let v = 0; v < SMALL[k].n; v++) add(SMALL[k], k, v, true); }
      /* (the arenas' things; what a dungeon's guardian or a trap brings) */
      const ar = { belkharrox: [['urn', 3], ['belcoral', 4], ['lamppost', 4], ['bellfrag', 2]], belnhalu: [['navecol', 4], ['housing', 1], ['seaglass', 2], ['lamppost', 1]], beluldroth: [['glassurn', 1]] }[S2.boss] || []; for (const [n, k] of ar) for (let v = 0; v < k; v++) add(DEF[n], n, v);
      for (const o of (ctx.X.rift && ctx.X.rift.objs) || []) if (o.kind === 'beltrap' && !seen.has('t')) { seen.add('t'); for (const n of ['geyser', 'toll', 'riptide', 'rod']) if (n !== 'rod' || D0 === 3) for (let v = 0; v < 2; v++) add(DEF[n], n, v); } return J; },
    under(c) { if (QUE.length && (tick = (tick + 1) % 3) === 0) { const [key, d, n, v, D, px, small] = QUE.shift(); try { PIC.set(key, make(d, n, v, D, px, small)); } catch (e) { ST.why = n + ': ' + (e && e.message); } } },
    ground(c) { if (on()) dressing(c); },
    leave() { PIC.forEach(p => { if (p) for (const s of p.fr) s.cv.width = s.cv.height = 1; }); PIC.clear(); QUE.length = 0; CELL.clear(); BYTES = 0; X = CX = null; A.count('belprops', null); } });
  /* the live lights 20n lays over lamps, coral and the rising water, moved to where these stand (asked when a stage is made) */
  try { const G = BEL.GLOWS, old = Object.assign({}, G), hd = () => HD.gpu() && W1.__BELPHD !== 0; G.bellamp = v => (hd() ? [[(v % 2 ? -1 : 1) * 0.58, -2.05, 1.0, 'lamp']] : old.bellamp(v)); G.belfall = v => (hd() ? [[0, -3.3, 0.6, 'fall']] : old.belfall(v)); } catch (e) {}
  /* a pot's or a box's look, out of where it stands */
  const potV = p => (on() ? Math.floor(hh(Math.floor(p.x), Math.floor(p.y), 77) * 6) : 0);
  return { on, get, draw, trap, floor, potV, lay: (cx, cy) => lay(cx, cy), get stats() { return Object.assign({ pics: PIC.size, bytes: BYTES, wait: QUE.length }, ST); }, get dun() { return D0; } };
})();
if (typeof window !== 'undefined') window.BELP_HD = BELP_HD;
