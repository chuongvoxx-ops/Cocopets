/* ---------- the element reactions in play (v651): 36a's models as pictures ----------
   Everything is painted once on the GPU by the art kit (held open here for every dungeon, as an Anima holds it) and shared: a body in a cage or in ice costs three drawImages, a
   mark one, no gradient, no live GL. Nothing here hurts, holds or times anything: it reads what the rules set (m.freeze, m.chill, m.rxCage, m.brittle, m.deathfrost, m.mark,
   m.judge, m.prism, m.curse) and the parts they throw (kinds 'spike', 'iciclefall', 'rockfall', 'hand').
   GROUPS (G): cage, ice, dfrost, quake, frac, marks, core, star, falls, and one a kind of spire. A group is used when ALL its pictures are there; until then, and without the
   kit (no WebGL2, window.__RX_HD = 0), every hook answers false and the old drawing stands.
     jobs(els)            behind the loading screen (20b preloadJobs): what a party of these elements can cause
     back / front(c, m, X, Y, r, T, t)   20b's drawMon, before and after the body      ground(c) / fx(c)   20j's drawing passes      marks(c, m, X, Y, T, t), core(...)
     spike / fall / hand (c, p, X, Y, T, a)   a part, in place of its old drawing      cage(m), rupture(m), fracture(m), armour(me)   20j tells what has happened
   MEMORY: three small owners, so the kit gives half pages (1 MB each); 3 to 4 MB with every element. ---------- */
const REACT_HD = (() => {
  const G = typeof REACT_GL !== 'undefined' ? REACT_GL : null; if (!G || typeof AF_ART === 'undefined') return null;
  const W1 = typeof window !== 'undefined' ? window : {}, PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, min = Math.min, max = Math.max, cl = (v, a, b) => (v < a ? a : v > b ? b : v), eo = u => 1 - (1 - u) * (1 - u) * (1 - u);
  const OWN = ['rxc', 'rxi', 'rxs'], low = () => { try { return !!(typeof st !== 'undefined' && st && st.lowFx); } catch (e) { return false; } }, still = () => typeof reduceMotion !== 'undefined' && !!reduceMotion, ease = () => (typeof GQ !== 'undefined' && GQ.ease ? GQ.ease() : 1);
  /* one light for every land: a warm key from the upper left, a cool sky */
  const LIGHT = { l: [-0.60, -0.14, 0.79], key: [1.46, 1.36, 1.22], sky: [0.42, 0.46, 0.60], gnd: [0.26, 0.22, 0.20], rim: [0.80, 0.85, 1.10], shade: [0.14, 0.13, 0.24], ink: [0.04, 0.03, 0.06] };
  let X = null, held = false, PX = 66, LAND = '#8A7258', bad = 0; const GR = new Map(), S = { baked: 0, why: '' };
  const P = (own, key, src, o) => { const k = o && o.k || 1; return AF_ART.bake(own + ':' + key, () => { G.det(PX > 60 ? 0.9 : 0.75); return src(); }, { h: 1.4, px: Math.round(PX * k), shadow: 0, tight: 1, light: LIGHT, ink: o && o.ink != null ? o.ink : 0.62, inkW: 1, keep: 1, stay: 1, pri: o && o.pri || 3 }); };
  const seq = (n, f) => { const L = []; for (let i = 0; i < n; i++) L.push(f(i)); return L; };
  /* ---- the groups: name -> () => { its pictures } ---- */
  const CG = [[0.45, 0], [1, 0], [1, 0.42], [1, 0.85]], KINDS = Object.keys(G.SPIRE), AN = { thunder: 3, wind: 4, water: 4 };
  const DEF = {
    foot: () => ({ s: seq(2, i => P('rxs', 'fs' + LAND + i, () => G.foot(LAND, 0.24, 6, i + 1, 0.12), { ink: 0.5 })), l: P('rxs', 'fl' + LAND, () => G.foot(LAND, 0.62, 8, 2, 0.8), { ink: 0.5, k: 0.85 }), land: seq(2, i => P('rxs', 'bl' + LAND + i, () => G.bit('land', i, LAND))), dust: seq(4, i => P('rxs', 'du' + LAND + i, () => [G.cloud(16, 5, i / 3, 0.12, 0.52, 0.32, 0.11, 0.21, 4112, 0.85 * (1 - i / 3) + 0.03, LAND)], { k: 0.55 })) }),
    cage: () => ({ b: seq(12, i => P('rxc', 'b' + i, () => G.cage(i >> 2, CG[i & 3][0], CG[i & 3][1], -1), { k: 0.80 })), f: seq(12, i => P('rxc', 'f' + i, () => G.cage(i >> 2, CG[i & 3][0], CG[i & 3][1], 1), { k: 0.80 })), bit: seq(2, i => P('rxs', 'bg' + i, () => G.bit('grave', i))) }),
    ice: () => ({ b: seq(4, i => P('rxi', 'b' + i, () => G.ice(1 + (i >> 1), i & 1 ? 1 : 0.2, -1, 0), { k: 0.84 })), f: seq(6, i => P('rxi', 'f' + i, () => G.ice(1 + (i / 3 | 0), i % 3 ? 1 : 0.2, 1, i % 3 === 2 ? 1 : 0), { k: 0.84 })), s: seq(4, i => P('rxi', 's' + i, () => G.shatter(0.08 + i * 0.28), { k: 0.62 })), rime: P('rxi', 'rime', () => G.rime()), bit: seq(2, i => P('rxs', 'bi' + i, () => G.bit('ice', i))) }),
    dfrost: () => ({ b: P('rxi', 'db', () => G.dfrost(-1)), f: P('rxi', 'df', () => G.dfrost(1)), s: seq(4, i => P('rxi', 'ds' + i, () => G.shatter(0.08 + i * 0.28, 1), { k: 0.55 })) }),
    quake: () => ({ q: seq(4, i => P('rxs', 'q' + LAND + i, () => G.quake(LAND, [0.10, 0.34, 0.62, 0.92][i]), { k: 0.62 })) }),
    frac: () => ({ c: P('rxi', 'cr', () => G.crackle(), { ink: 0, k: 0.9 }) }),
    marks: () => { const o = {}; for (const k in G.COL) o[k] = P('rxs', 'g' + k, () => G.gem(k), { k: 1.15 }); return o; },
    core: () => ({ c: seq(5, i => P('rxs', 'c' + i, () => G.core(i / 5), { k: 0.85 })) }),
    star: () => ({ s: seq(5, i => P('rxs', 's' + i, () => G.star(i / 5))) }),
    /* v703: a grove of the same ice, larger, for the dive of an ice pet (20b8) */ grove: () => ({ v: seq(4, i => P('rxi', 'gv' + i, () => G.SPIRE.ice(i + 3), { k: i < 2 ? 2.3 : 1.4 })), b: seq(3, i => P('rxi', 'gb' + i, () => G.bit('ice', i), { k: 2.6 })) }),
    falls: () => ({ i: P('rxs', 'ici', () => G.icicle()), r: seq(2, i => P('rxs', 'rk' + i, () => G.boulder(i))) , h: P('rxs', 'hand', () => G.hand()) }) };
  for (const k of KINDS) DEF['s_' + k] = () => { const n = AN[k] || 2, o = { v: seq(n, i => P('rxs', k + i, () => (AN[k] ? G.SPIRE[k](1, i / n) : G.SPIRE[k](i + 1, 0)))) }; if (k === 'fire') o.fl = seq(4, i => P('rxs', 'fl' + i, () => G.flame(i / 4), { ink: 0, k: 0.8 })); if (G.BITM[k]) o.bit = seq(2, i => P('rxs', 'b_' + k + i, () => G.bit(k, i))); return o; };
  const can = () => W1.__RX_HD !== 0 && held;   /* (what is painted is a 2D picture: it stands when the context is lost) */
  function want(n) { if (!held) return null; let g = GR.get(n); if (g) return g; const pics = [], walk = v => { if (!v) return; if (Array.isArray(v)) v.forEach(walk); else if (v.fr) pics.push(v); else for (const k in v) walk(v[k]); }; let o = null; try { o = DEF[n](); } catch (e) { S.why = String(e && e.message); if (++bad > 6) end(); return null; } walk(o); g = { o, pics, ok: false }; GR.set(n, g); return g; }
  /* the group's pictures when all of them are there; else null (and they are asked for) */
  function of(n) { if (!can()) return null; const g = want(n); if (!g) return null; if (!g.ok) { for (const p of g.pics) if (!p.fr.length) return null; g.ok = true; } return g.o; }

  /* ---- made ahead ---- */
  const NEED = { any: ['foot', 'marks', 'star', 'ice', 'falls', 's_ice', 's_earth', 's_thorn'], ice: ['ice', 'grove'], water: ['ice'], dark: ['cage', 's_grave'], earth: ['quake', 's_earth'] };
  let TRY = 0;
  function begin(X2) { if (!X && X2 && X2.g) X = X2; /* v652: only a real game: the loading screen's list hands over { F, TS } */ TRY = 1; if (W1.__RX_HD === 0) return false; try { const a = typeof arc !== 'undefined' ? arc : null, T = X2 && X2.TS ? X2.TS() : 47; PX = cl(T * min(1.5, (a && a.dpr) || 1.5), 40, 72) * (low() ? 0.75 : 1); } catch (e) {} held = AF_ART.hold('react', { own: OWN, ranges: ['react'], cap: 16e6 }); if (!held) S.why = AF_ART.S.why || 'no kit'; return held; }
  /* the land's own colour, for what is thrown out of the ground */
  function landOf(X2) { try { const q = /^#[0-9a-f]{6}$/i, HDG = { dunes: '#A07A50', mesa: '#A05A3A', nightdune: '#46536E' }[X2.F.biome], B = HDG ? null : BIOMES[X2.F.biome], c = HDG || (B && (B.floor && q.test(B.floor[0]) ? B.floor[0] : B.cliff)); return c && q.test(c) ? c : '#8A7258'; } catch (e) { return '#8A7258'; } }
  function jobs(els, X2, more) { const L = [], set = new Set(NEED.any.concat(more || [])), E = new Set(els || []); for (const e of E) for (const n of NEED[e] || []) set.add(n); if (E.has('dark') && E.has('light')) set.add('core'); if (E.has('dark') && E.has('ice')) set.add('dfrost'); if (E.has('ice') && E.has('thunder')) set.add('frac'); if (E.size < 2) set.delete('quake');
    L.push(() => { if (BYE) { clearTimeout(BYE); BYE = 0; } LAND = landOf(X2); FX.length = BITS.length = LIVE.length = 0; begin(X2); if (WASPX && Math.abs(PX - WASPX) > 2) { for (const o of OWN) AF_ART.free(o); GR.clear(); } else if (WASLAND && WASLAND !== LAND) for (const n of ['foot', 'quake']) { const g = GR.get(n); if (g) { for (const p of g.pics) AF_ART.drop(p.key); GR.delete(n); } } WASPX = PX; WASLAND = LAND; if (held) for (const n of set) want(n); }); L.push(() => { if (held) AF_ART.ready('react', false); }); L.push(() => { if (held) AF_ART.ready('react', true); });
    for (const n of set) for (let i = 0; i < 5; i++) L.push(() => { const g = held && GR.get(n); if (!g) return; let k = 0; for (const p of g.pics) if (!p.fr.length && p.q && k++ < 7) AF_ART.finish(p); }); return L; }
  /* from one floor to the next the kit and its pictures stay: they go when no new floor has begun 6 s after the last one ended */
  let BYE = 0, WASPX = 0, WASLAND = '';
  function quiet() { X = null; TRY = 0; FX.length = BITS.length = LIVE.length = 0; if (held && !BYE) BYE = setTimeout(() => { BYE = 0; if (!X) end(); /* v652: a new floor is already there (its loading took longer than these 6 s): nothing goes, least of all its X */ }, 6000); }
  function end() { if (BYE) { clearTimeout(BYE); BYE = 0; } if (held) { held = false; AF_ART.release('react'); } WASPX = 0; GR.clear(); FX.length = BITS.length = LIVE.length = 0; X = null; TRY = 0; }

  /* ---- what flies, bursts and lies there for a moment ---- */
  const FX = [], BITS = [], LIVE = [], now = () => (X && X.g ? X.g.t : 0);
  const add = (n, x, y, z, s, d, o) => { if (FX.length < 60) FX.push(Object.assign({ n, x, y, z: z || 0, s: s || 1, d: d || 0.5, t: now() }, o)); };
  function bits(k, x, y, z, n, sp, up, s) { n = Math.max(2, Math.round(n * ease() * (low() ? 0.5 : 1))); for (let i = 0; i < n && BITS.length < 90; i++) { const a = Math.random() * TAU, v = sp * (0.4 + 0.6 * Math.random()); BITS.push({ k, v: i & 1, x, y, z: z + Math.random() * 0.3, vx: cos(a) * v, vy: sin(a) * v * 0.72, vz: up * (0.6 + 0.6 * Math.random()), r: Math.random() * 6, vr: (Math.random() - 0.5) * 16, s: (s || 1) * (0.7 + 0.6 * Math.random()), t: now(), d: 0.55 + 0.3 * Math.random() }); } }
  const bitPic = b => { const g = of(b.k === 'land' ? 'foot' : b.k === 'grave' ? 'cage' : b.k === 'ice' ? 'ice' : 's_' + b.k); return g && (b.k === 'land' ? g.land : g.bit); };

  /* ---- a picture: at (x, y) on the screen, T a tile now; ky: taller; k < 1: only so much of it stands out of the ground yet ---- */
  function put(c, p, x, y, T, ky, k, a) { if (!p || !p.fr.length) return false; const f = p.fr[0], s = T / p.k, g0 = c.globalAlpha; if (a != null && a < 1) c.globalAlpha = g0 * max(0, a); ky = ky || 1; if (k == null || k >= 0.999) c.drawImage(f.cv, f.x, f.y, f.w, f.h, x - f.ax * s, y - f.ay * s * ky, f.w * s, f.h * s * ky); else if (k > 0.03) { const h = max(1, min(f.h, f.ay * k)); c.drawImage(f.cv, f.x, f.y, f.w, h, x - f.ax * s, y - h * s * ky, f.w * s, h * s * ky); } c.globalAlpha = g0; return true; }

  /* ======================= a body: before it is drawn, and after ======================= */
  /* how a body stands: s its width against the models' (0.42 of a tile across), ky how tall */
  const RK = r => cl(r / 0.42, 0.72, 2.3), KY = m => cl((1.62 + (m.hdDraw ? m.hdUp || 0 : 0.1)) / 1.62, 0.9, 1.5);
  const track = m => { if (!m.rxHD) { m.rxHD = { ice: 0, lay: 0, sd: (Math.random() * 2) | 0, x: m.x, y: m.y, r: m.r, z: 0 }; LIVE.push(m); } return m.rxHD; };
  const caged = m => m.rxCage != null && now() - m.rxCage < 3.05 && now() >= m.rxCage, cageStep = u => (u < 0.08 ? 0 : u < 2.5 ? 1 : u < 2.68 ? 2 : 3);
  function back(c, m, x, y, r, T, t) { if (!held) return; const cg = caged(m), fz = m.freeze > 0; if (!cg && !fz && !m.deathfrost && !(m.rxHD && m.rxHD.ice)) return; const V = track(m), s = T * RK(m.r), gy = y + r * 0.62, ky = KY(m); V.x = m.x; V.y = m.y; V.r = m.r; V.z = m.z || 0;
    if (cg) { const g = of('cage'), f = of('foot'); if (!g || !f) return; const u = t - m.rxCage, i = cageStep(u), a = u > 2.75 ? cl((3.05 - u) / 0.3, 0, 1) : 1, k = u < 0.15 ? eo(u / 0.15) * 1.06 : 1; put(c, f.l, x, gy, s * min(1, 0.55 + u * 4), 1, 1, a); if (!low()) { const sp = typeof glowSprite === 'function' ? glowSprite('#8A3CFF') : null; if (sp) { const g0 = c.globalCompositeOperation, a0 = c.globalAlpha, q = s * 1.05; c.globalCompositeOperation = 'lighter'; c.globalAlpha = a0 * a * (V.many || 1) * (0.26 + (still() ? 0 : 0.08 * sin(t * 5 + V.sd * 2))) * (u < 0.3 ? 1.5 : 1); c.drawImage(sp, x - q, gy - q * 0.75, q * 2, q * 1.5); c.globalAlpha = a0; c.globalCompositeOperation = g0; } } put(c, g.b[V.lay * 4 + i], x, gy, s, ky * min(1, k), 1, a); return; }
    if (fz) { const g = of('ice'); if (!g) return; if (!V.ice) V.ice = t; const u = t - V.ice; put(c, g.b[V.sd * 2 + (u < 0.07 ? 0 : 1)], x, gy, s * (u < 0.16 ? 1.08 - 0.5 * u : 1), ky, 1); }
    if (m.deathfrost) { const g = of('dfrost'); if (g) { const k = cl(1 - m.deathfrost.t / 2.5, 0.02, 1); put(c, g.b, x, gy, s, ky, 0.25 + 0.75 * eo(k)); } } }
  /* -> true: what the old look would lay over the body is not wanted */
  function front(c, m, x, y, r, T, t) { if (!can()) return false; const V = m.rxHD, s = T * RK(m.r), gy = y + r * 0.62, ky = KY(m); let ate = false;
    if (caged(m)) { const g = of('cage'); if (g && V && of('foot')) { const u = t - m.rxCage, i = cageStep(u), a = u > 2.75 ? cl((3.05 - u) / 0.3, 0, 1) : 1, k = u < 0.15 ? eo(u / 0.15) * 1.06 : 1; put(c, g.f[V.lay * 4 + i], x, gy, s, ky * min(1, k), 1, a); if (i === 2 && !V.brk) { V.brk = 1; if (!still()) bits('grave', m.x, m.y + 0.1, 0.5, 6, 2.2, 2.6, 1); } if (i < 2) V.brk = 0; ate = true; } }
    else if (m.freeze > 0) { const g = of('ice'); if (g && V) { const u = t - (V.ice || t); put(c, g.f[V.sd * 3 + (u < 0.07 ? 0 : m.freeze < 0.45 ? 2 : 1)], x + (m.freeze < 0.45 && !still() ? sin(t * 70) * T * 0.012 : 0), gy, s * (u < 0.16 ? 1.08 - 0.5 * u : 1), ky, 1); ate = true; } }
    else if (m.chill > 0) { const g = of('ice'); if (g) { put(c, g.rime, x, gy, s, 1, 1, min(1, m.chill * 1.5)); ate = true; } }
    if (m.deathfrost) { const g = of('dfrost'); if (g) { const k = cl(1 - m.deathfrost.t / 2.5, 0.02, 1); put(c, g.f, x, gy, s, ky, 0.25 + 0.75 * eo(k)); } }
    if (m.brittle > 0) { const g = of('frac'); if (g) { const g0 = c.globalCompositeOperation; c.globalCompositeOperation = 'lighter'; put(c, g.c, x, gy, s * 0.86, ky * 0.92, 1, min(1, m.brittle) * (still() ? 0.6 : 0.52 + 0.16 * sin(t * 7 + m.x))); c.globalCompositeOperation = g0; } }
    return ate; }
  /* a stunned body's three stars */
  function stars(c, x, y, r, t) { const g = of('star'); if (!g) return false; const T = X.Tz(); for (let i = 0; i < 3; i++) { const a = t * 5 + i * 2.09; put(c, g.s[((t * 9 + i * 2) | 0) % 5], x + cos(a) * r * 0.8, y + sin(a) * r * 0.25, T * (0.95 + 0.15 * sin(a))); } return true; }

  /* ---- once a frame: whose ice has gone ---- */
  function update() { if (!held && !TRY && X) begin(null); if (!held || !X) return; const t = now(); for (let i = LIVE.length - 1; i >= 0; i--) { const m = LIVE[i], V = m.rxHD; if (V.ice && (m.dead || !(m.freeze > 0) || caged(m))) { V.ice = 0; if (!caged(m)) { if (m.rxMelt && t - m.rxMelt < 0.3) add('steam', V.x, V.y, 0, RK(V.r), 0.5); else { add('shatter', V.x, V.y, V.z, RK(V.r), 0.55); if (!still()) bits('ice', V.x, V.y + 0.1, 0.4, 5, 3.0, 3.0, RK(V.r)); } } }
      if (m.dead && m.rxCage != null && t - m.rxCage < 2.5) { m.rxCage = null; add('dust', V.x, V.y + 0.1, 0, 1.5 * RK(V.r), 0.5); bits('grave', V.x, V.y + 0.1, 0.4, 7, 2.4, 2.6, 1); }
      if (m.dead || (!V.ice && !caged(m) && !m.deathfrost)) { LIVE.splice(i, 1); m.rxHD = null; } }
    if (!AF_ART.staged && (AF_ART.queued || t - IDT > 1)) { IDT = t; AF_ART.pump(2); } }
  let IDT = 0;

  /* ======================= what 20j tells ======================= */
  const cage = m => { if (!of('cage') || !of('foot')) return false; if (!caged(m) || now() - m.rxCage > 2.2) m.rxCage = now(); else m.rxCage = now() - 0.2; { let n = 0; for (const q of LIVE) if (caged(q)) n++; const V = track(m); V.lay = m.r < 0.38 || (n > 4 && (n & 1)) ? 2 : V.sd; V.many = n > 5 ? 0.45 : 1; }   /* (a small body, and every other one of a crowd, gets the low one; a crowd's light is dimmer) */ add('dust', m.x, m.y + 0.12, 0, 1.5 * RK(m.r), 0.45); if (!still()) bits('land', m.x, m.y + 0.1, 0.05, 7, 2.6, 3.4, 1); return true; };
  /* a boss is not held: thorns break out about its feet */
  const ringOf = (m, k, n, size, life) => { if (!of('s_' + k) || !of('foot')) return false; for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * TAU; X.part({ kind: 'spike', x: m.x + cos(a) * m.r * 1.15, y: m.y + sin(a) * m.r * 0.8 + 0.2, vx: 0, vy: 0, life, max: life, size: size * (0.8 + 0.35 * Math.random()), color: '#3B2F63', rx: k, ph: i * 1.7 }); } return true; };
  const rupture = m => { if (!of('quake')) return false; add('quake', m.x, m.y + m.r * 0.4, 0, max(1, m.r * 1.5), 0.75); if (!still()) bits('land', m.x, m.y + 0.1, 0.1, 12, 3.4, 5.0, 1.5); return true; };
  const fracture = m => { const g = of('ice'); want('frac'); if (!g) return false; add('shatter', m.x, m.y, m.z, 0.8 * RK(m.r), 0.45); bits('ice', m.x, m.y, 0.5, 8, 3.4, 3.2, 1); return true; };
  const armour = me => { const g = of('ice'); if (!g) return false; add('armour', me.x, me.y, 0, 1, 0.9, { m: me }); return true; };
  const dburst = m => { if (!of('dfrost')) return false; add('dshatter', m.x, m.y, m.z, 1.15 * RK(m.r), 0.6); return true; };
  const icespikes = (m, n) => ringOf(m, 'ice', n || 4, 0.62, 0.7);

  /* ======================= the passes ======================= */
  const STEP = { shatter: 4, dshatter: 4, dust: 4, quake: 4 };
  function draw(c, f, t, under) { const u = (t - f.t) / f.d, T = X.Tz(), x = X.sx(f.x), y = X.sy(f.y) - f.z * T; if (u < 0 || u >= 1) return; const i = min(3, (u * 4) | 0);
    if (f.n === 'quake') { if (under) { const g = of('quake'); if (g) put(c, g.q[i], x, y, T * f.s, 1, 1, u > 0.75 ? (1 - u) * 4 : 1); } return; } if (under) return;
    if (f.n === 'shatter') { const g = of('ice'); if (g) put(c, g.s[i], x, y, T * f.s); } else if (f.n === 'dshatter') { const g = of('dfrost'); if (g) put(c, g.s[i], x, y, T * f.s); } else if (f.n === 'dust') { const g = of('foot'); if (g) put(c, g.dust[i], x, y, T * f.s); }
    else if (f.n === 'steam') { const g = of('ice'); if (g) put(c, g.s[2 + (u > 0.5 ? 1 : 0)], x, y - u * T * 0.5, T * f.s, 1, 1, (1 - u) * 0.5); }
    else if (f.n === 'armour') { const g = of('ice'), px = X.sx(f.m.x), py = X.sy(f.m.y) - T * 0.35, q = eo(min(1, u * 2.2)); if (g) for (let k = 0; k < 7; k++) { const a = k / 7 * TAU + t * 1.6, R = T * (1.5 - 0.82 * q), b = g.bit[k & 1]; const fr = b.fr[0], s = T * 2.6 / b.k, a0 = c.globalAlpha; c.save(); c.globalAlpha = a0 * min(1, u * 6, (1 - u) * 4); c.translate(px + cos(a) * R, py + sin(a) * R * 0.62); c.rotate(a + PI / 2); c.drawImage(fr.cv, fr.x, fr.y, fr.w, fr.h, -fr.w * s / 2, -fr.h * s / 2, fr.w * s, fr.h * s); c.restore(); } } }
  function ground(c) { if (!can() || !X) return; const t = now(); for (const f of FX) if (f.n === 'quake') draw(c, f, t, true); }
  function fx(c) { if (!can() || !X) { FX.length = BITS.length = 0; return; } const t = now(), T = X.Tz(); for (let i = FX.length - 1; i >= 0; i--) { const f = FX[i]; if (t - f.t >= f.d || t < f.t) { FX.splice(i, 1); continue; } draw(c, f, t, false); }
    for (let i = BITS.length - 1; i >= 0; i--) { const b = BITS[i], u = t - b.t; if (u >= b.d || u < 0) { BITS.splice(i, 1); continue; } const L = bitPic(b), p = L && L[b.v]; if (!p || !p.fr.length) continue; const f = p.fr[0], z = max(0, b.z + b.vz * u - 6.5 * u * u), s = T * b.s / p.k * 0.9, x = X.sx(b.x + b.vx * u), y = X.sy(b.y + b.vy * u) - z * T * 0.72, a0 = c.globalAlpha; c.save(); c.globalAlpha = a0 * min(1, (b.d - u) * 5); c.translate(x, y); c.rotate(b.r + (z > 0 ? b.vr * u : 0)); c.drawImage(f.cv, f.x, f.y, f.w, f.h, -f.w * s / 2, -f.h * s / 2, f.w * s, f.h * s); c.restore(); } }
  /* the marks over a monster: its element, and what waits on it (three judgements, a prism, a curse) -> false: the old ones */
  function marks(c, m, x, y, T, t) { const g = of('marks'); if (!g) return false; let n = 0; const L = []; if (m.mark && g[m.mark.el]) L.push([m.mark.el, min(1, m.mark.t / 1.5), 0]); if (m.judge > 0) L.push(['judge', 1, m.judge]); if (m.prism) L.push(['prism', 1, 0]); if (m.curse > 0) L.push(['curse', min(1, m.curse), 0]); if (!L.length) return true;
    const w = T * 0.44, x0 = x - (L.length - 1) * w / 2, yy = y - T * 0.30 + (still() ? 0 : sin(t * 4 + m.x) * 2); for (const [k, a, pip] of L) { const X0 = x0 + n++ * w; put(c, g[k], X0, yy, T, 1, 1, a); if (pip) { c.fillStyle = '#FFE9A8'; for (let i = 0; i < pip; i++) c.fillRect(X0 + (i - (pip - 1) / 2) * T * 0.10 - T * 0.03, yy + T * 0.20, T * 0.06, T * 0.06); } } return true; }
  function core(c, k, x, y, T, t) { const g = of('core'); if (!g) return false; const u = 1 - k.t / 4, s = T * (1.25 + 0.10 * sin(t * 8 + k.ph) + 0.25 * u), sp = typeof glowSprite === 'function' ? glowSprite('#B983F5') : null, a0 = c.globalAlpha; if (sp) { const g0 = c.globalCompositeOperation, q = s * 1.05; c.globalCompositeOperation = 'lighter'; c.globalAlpha = a0 * (0.42 + 0.4 * u); c.drawImage(sp, x - q, y - q, q * 2, q * 2); c.globalAlpha = a0; c.globalCompositeOperation = g0; } put(c, g.c[((t * (9 + 12 * u)) | 0) % 5], x, y, s); c.strokeStyle = 'rgba(240,226,255,.9)'; c.lineWidth = max(1.5, T * 0.04); c.lineCap = 'round'; c.beginPath(); c.arc(x, y, s * 0.62, -PI / 2, -PI / 2 + TAU * u); c.stroke(); return true; }

  /* ======================= a part's own drawing ======================= */
  const byHue = h => { if (!/^#[0-9a-f]{6}$/i.test(h || '')) return 'earth'; const n = parseInt(h.slice(1), 16), R = n >> 16, Gg = n >> 8 & 255, B = n & 255, d = max(R, Gg, B) - min(R, Gg, B); return d < 26 ? 'earth' : Gg > R + 12 && Gg >= B ? 'thorn' : B > R + 20 && Gg > R ? 'ice' : B > Gg + 20 ? 'grave' : 'earth'; };
  const BYCOL = { '#6CC15A': 'thorn', '#BFEFFF': 'ice', '#3B2F63': 'grave' }, kindOf = p => p.rx || (p.el === 'fire' ? 'fire' : p.e8 && DEF['s_' + p.e8] ? p.e8 : BYCOL[p.color] || byHue(p.color));
  function spike(c, p, x, y, T, a) { if (!held) return false; const k = p.rxK || (p.rxK = kindOf(p)), g = of('s_' + k), f = of('foot'); if (!g || !f) return false; const u = 1 - a, age = u * p.max, left = a * p.max, i = p.rxI == null ? (p.rxI = (Math.random() * 97) | 0) : p.rxI, up = min(1, age / 0.12), end = cl(left / (p.max * 0.24), 0, 1), s = T * p.size * 1.12, t = now(), al = end < 0.35 ? end / 0.35 : 1;
    if (!p.rxB) { p.rxB = 1; if (!still()) bits('land', p.x, p.y, 0.05, low() ? 1 : 2, 1.6, 2.6, 0.8); } if (end < 0.9 && !p.rxE) { p.rxE = 1; if (g.bit && !still()) bits(k, p.x, p.y, 0.35 * p.size, 2, 1.8, 1.6, 0.9); }
    put(c, f.s[i & 1], x, y, s * (0.6 + 0.4 * up), 1, 1, al); const n = AN[k], v = g.v[n ? ((t * 11 + i) | 0) % n : i % g.v.length], rise = up < 1 ? eo(up) : 0.30 + 0.70 * eo(end); put(c, v, x, y, s, up < 1 ? 1 : 1 + 0.06 * max(0, 1 - (age - 0.12) / 0.1), rise, al);
    if (k === 'fire') { const g0 = c.globalCompositeOperation; c.globalCompositeOperation = 'lighter'; put(c, g.fl[((t * 12 + i) | 0) % 4], x, y, s * (0.55 + 0.45 * up), 1, 1, 0.9 * al); c.globalCompositeOperation = g0; }
    else if ((k === 'light' || k === 'thunder' || k === 'dark' || k === 'grave') && !low() && typeof glowSprite === 'function') { const sp = glowSprite(k === 'light' ? '#FFF3C2' : k === 'thunder' ? '#FFD447' : '#9A5CFF'), g0 = c.globalCompositeOperation, a0 = c.globalAlpha, q = s * 0.5; c.globalCompositeOperation = 'lighter'; c.globalAlpha = a0 * 0.40 * al * rise; c.drawImage(sp, x - q, y - s * 0.35 * rise - q, q * 2, q * 2); c.globalAlpha = a0; c.globalCompositeOperation = g0; } return true; }
  function fall(c, p, x, y, T) { const g = of('falls'); if (!g) return false; put(c, p.kind === 'iciclefall' ? g.i : g.r[(p.rxI == null ? (p.rxI = (Math.random() * 2) | 0) : p.rxI)], x, y, T * (p.kind === 'iciclefall' ? 1 : max(0.6, p.size || 1) * 1.6)); return true; }
  function hand(c, p, x, y, T, a) { const g = of('falls'), f = of('foot'); if (!g || !f) return false; const u = 1 - a, k = min(1, u * 4) * (u > 0.6 ? (1 - u) / 0.4 : 1); put(c, f.s[0], x, y, T * 1.2, 1, 1, min(1, k * 2)); put(c, g.h, x, y, T * 1.05, 1, k); return true; }

  /* a new game, a game's end: the kit is given back */
  try { const D = typeof GAMES !== 'undefined' && GAMES.dungeon; if (D && D.create && !D.__rx) { const c0 = D.create; D.__rx = 1; D.create = function () { quiet(); const g = c0.apply(this, arguments); if (g && !g.__rx) { const d = g.destroy; g.__rx = 1; g.destroy = function () { quiet(); return d && d.apply(this, arguments); }; } return g; }; } } catch (e) {}
  return { get X() { return X; }, begin, jobs, end, want, finish: n => { const g = want(n); if (g) for (const p of g.pics) if (!p.fr.length) AF_ART.finish(p); return !!g; }, of, can, back, front, stars, update, cage, ringOf, rupture, fracture, armour, dburst, icespikes, ground, fx, marks, core, spike, fall, hand, add, bits, put, landOf, LIGHT, get held() { return held; }, get on() { return can(); }, attach: X2 => { X = X2; }, setLand: c => { LAND = c; }, setPx: v => { PX = v; }, DEF, stats: () => { const m = held ? AF_ART.mem().by : {}; return { held, why: S.why || AF_ART.S.why, groups: [...GR].map(([k, g]) => k + (g.ok || g.pics.every(p => p.fr.length) ? '' : '...')), pics: [...GR.values()].reduce((n, g) => n + g.pics.length, 0), own: OWN.map(o => +((m[o] || 0) / 1048576).toFixed(1)), content: [...GR].map(([k, g]) => k + ' ' + (g.pics.reduce((n, p) => n + p.fr.reduce((a, f) => a + f.w * f.h * 4, 0), 0) / 1048576).toFixed(2)).join(', '), MB: +(OWN.reduce((n, o) => n + (m[o] || 0), 0) / 1048576).toFixed(2), px: Math.round(PX), fx: FX.length, bits: BITS.length, live: LIVE.length }; } };
})();
if (typeof window !== 'undefined') window.REACT_HD = REACT_HD;
