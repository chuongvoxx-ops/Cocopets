/* ---------- AF: Ancient Forest, the shared core (docs/FOREST.md is the engineering map) ----------
   The region is built by several files (30c.. 30z), each owned by one workstream. This file is what they share and the only
   thing they may assume of one another until a module is there: the units, the ids and indices, the fixed graph and its route
   distances, an event bus, the module registry the game composes (30k), the save sub-tree's registry, a clock that can be
   saved, and dice whose state can be saved. Nothing here draws, and nothing runs until something calls it: the file is inert.
     UNITS    AF.S tiles a metre (0.5: 1 tile = 2 m), AF.m(v) metres -> tiles, AF.M(t) tiles -> metres. AF_DATA (30a) is already
              in tiles for x, y, offsets and lengths, metres for z (absolute height), seconds for time.
     IDS      AF.IDS: the numeric blocks reserved for the forest in the shared GPU files (GLM material ids in 20k5uz, FGFX kinds in
              20k6h), one disjoint block a workstream. Names: monsters 'af' + species (letters only: the save's monster book),
              everything else 'af_' / 'af:' / '.af-' / '__AF_' prefixed; the save lives under st.af alone.
     INDEX    AF.district(id), AF.pad('AF01', 'P') -> { key, d, k, x, y, z, ix }, AF.slots() (880: { ix, id, d, hab, x, y, z, refill }),
              AF.sites() (144), AF.traps() (72), AF.devices() (36, two ends each), AF.courses() (36), AF.slotId(ix), AF.slotIx(id).
     GRAPH    AF.graph(): nodes = the 192 pads (ix = district index * 16 + letter), edges = walk / jump / traverse links and the
              23 passages, each { a, b, kind, len (tiles), ref }. AF.route(a, b, o) -> { len, nodes, edges } | null (Dijkstra;
              o.kinds: which edge kinds may be used, default walk + passage: the ground routes a herd or a boss takes).
     EVENTS   AF.on(name, fn) -> off(), AF.emit(name, a, b, c). A listener that throws is reported once and skipped.
              A listener added during a visit is taken off when the visit ends (AF.scope, the stage's); AF.listeners(name) counts.
     MODULES  AF.mod(name, factory): a workstream registers its module; AF.make(X) builds those present, in AF.ORDER; a missing
              module is simply not there (AF.has(name)), so each file can be built and tested alone.
     SAVE     AF.save.reg(key, { init(), clean(o) }): a module's branch of st.af; AF.save.fresh() / AF.save.clean(o) build the
              whole sub-tree (04-state calls them once the integration lands). AF.SAVE_V is the sub-tree's version.
     CLOCK    AF.clock.now(): the forest's persistent clock in ms (monotonic: it never runs backwards, whatever the device's
              clock does); AF.clock.bind(read) is the integration's to call. Timers store absolute values of it.
     DICE     AF.dice(seed) -> { s, next(), int(n), pick(list) }: s is the whole state (save it, restore it with AF.dice(s, true)). */
const AF = (() => {
  /* v633 FA-warn (the user: 'The red area indicator doesn't need to have a hard dotted outline like that, remove the bold red outline'): every attack area of the
     forest (packs, great beasts, traps) is one soft red shape: a flat fill of the game's TELL_RED that deepens toward the blow (u 0..1) and a little more red
     toward its own edge, painted INSIDE the shape. No outline, no dashes. Its strength is the user's too ('a bit too strong, can be something in between the first and second pic'):
     half way between the engine's faint marking and the first soft version (0.3 .. 0.5, live 0.62). `path` lays the shape's path; what is drawn is still exactly what strikes */
  function redArea(c, path, T, u, live) { const R = typeof TELL_RED !== 'undefined' ? TELL_RED : '#F0303F'; u = u < 0 ? 0 : u > 1 ? 1 : u; c.save(); path(); c.clip(); c.fillStyle = R; c.globalAlpha = live ? 0.42 : 0.17 + 0.13 * u; c.fill(); c.strokeStyle = R; c.lineJoin = 'round'; for (const [w, a] of [[1.1, 0.035], [0.7, 0.045], [0.36, 0.06]]) { c.lineWidth = T * w; c.globalAlpha = a * (live ? 1.6 : 0.7 + 0.6 * u); c.stroke(); } c.restore(); }
  const D = AF_DATA, S = D.S, PADS = 'ABCDEFGHIJKLMNOP';
  const IDS = {
    /* GLM material ids (20k5uz fragment blocks): used up to 2519 at v628 + the Bahamut branch; the forest owns 3000..3999 */
    mat: { world: [3000, 3199], traverse: [3200, 3399], species: [3400, 3599], bosses: [3600, 3899], hunt: [3900, 3919], economy: [3920, 3959], ui: [3960, 3999] },
    /* FGFX painter kinds (20k6h): used up to 1409 at v628 + the Bahamut branch; the forest owns 2000..2399 */
    fx: { world: [2000, 2079], traverse: [2080, 2159], species: [2160, 2229], bosses: [2230, 2329], hunt: [2330, 2359], economy: [2360, 2379], ui: [2380, 2399] },
  };
  const ORDER = ['world', 'sky' /* FA */, 'traverse', 'trials' /* the challenges (30t*): before pop, whose idle and onKill it hands on */, 'pop', 'species', 'bosses', 'hunt', 'economy', 'way' /* v636 WAY (30e3): the finds along the passages */, 'map', 'camp', 'audio', 'dev'];
  const m = v => v * S, M = t => t / S;
  /* ---- indices (made on first use, kept) ---- */
  let IX = null;
  function index() {
    if (IX) return IX;
    const pads = [], slots = [], sites = [], traps = [], devices = [], courses = [], byKey = new Map(), slotIx = new Map();
    for (const z of D.districts) {
      PADS.split('').forEach((k, i) => { const p = z.pads[k], o = { key: z.key + ':' + k, d: z.id, k, x: p[0], y: p[1], z: p[2], ix: z.pad0 + i }; pads.push(o); byKey.set(o.key, o); });
      for (const h of z.habitats) { sites.push({ ix: h.ix, id: h.id, d: z.id, hab: h, x: h.ore[0], y: h.ore[1], z: h.ore[2], el: D.elements[h.el], rich: !!h.rich });
        h.slots.forEach((s, n) => { const id = h.id + '-' + String(n + 1).padStart(2, '0'), ix = h.s0 + n; slots.push({ ix, id, d: z.id, hab: h, x: h.pack[0] + s[0], y: h.pack[1] + s[1], z: h.pack[2], refill: s[2] }); slotIx.set(id, ix); }); }
      for (const t of z.traps) traps.push({ ix: t.ix, id: t.id, d: z.id, on: t.on, type: t.type, x: t.at[0], y: t.at[1], z: t.at[2] });
      for (const l of z.links) { if (l.k === 't') devices.push({ ix: l.ix, id: l.id, d: z.id, ab: l.ab, name: l.name, apexZ: l.apexZ, len: l.len, ends: l.sock.map((p, e) => ({ pad: l.ab[e], x: p[0], y: p[1], z: p[2] })) });
        else if (l.k === 'j') courses.push({ ix: l.ix, id: l.id, d: z.id, ab: l.ab, gap: l.gap, len: l.len, land: l.land }); }
    }
    return (IX = { pads, slots, sites, traps, devices, courses, byKey, slotIx });
  }
  const district = id => D.districts[id - 1] || null;
  const pad = (dKey, k) => index().byKey.get((typeof dKey === 'number' ? 'AF' + String(dKey).padStart(2, '0') : dKey) + ':' + k) || null;
  /* ---- the fixed graph ---- */
  let G = null;
  function graph() {
    if (G) return G;
    const I = index(), edges = [], adj = I.pads.map(() => []);
    const add = (a, b, kind, len, ref) => { const e = { a, b, kind, len, ref }; edges.push(e); adj[a].push(e); adj[b].push(e); };
    for (const z of D.districts) for (const l of z.links) add(z.pad0 + PADS.indexOf(l.ab[0]), z.pad0 + PADS.indexOf(l.ab[1]), l.k === 'p' ? 'walk' : l.k === 'j' ? 'jump' : 'traverse', l.len, l.id || z.key + ':' + l.ab);
    for (const e of D.passages) add(district(e.a).pad0 + PADS.indexOf(e.ga), district(e.b).pad0 + PADS.indexOf(e.gb), 'passage', e.len, e.id);
    return (G = { nodes: I.pads, edges, adj });
  }
  const WALKS = { walk: 1, passage: 1 };
  function route(a, b, o) {
    const g = graph(), kinds = (o && o.kinds) || WALKS, N = g.nodes.length, dist = new Float64Array(N).fill(Infinity), via = new Array(N).fill(null), done = new Uint8Array(N);
    if (!(a >= 0 && a < N && b >= 0 && b < N)) return null;
    dist[a] = 0;
    for (;;) { let u = -1, best = Infinity; for (let i = 0; i < N; i++) if (!done[i] && dist[i] < best) { best = dist[i]; u = i; }
      if (u < 0 || u === b) break; done[u] = 1;
      for (const e of g.adj[u]) { if (!kinds[e.kind] || (o && o.skip && o.skip(e))) continue; const v = e.a === u ? e.b : e.a, nd = best + e.len; if (nd < dist[v]) { dist[v] = nd; via[v] = e; } } }
    if (dist[b] === Infinity) return null;
    const nodes = [b], es = []; for (let v = b; v !== a;) { const e = via[v]; es.unshift(e); v = e.a === v ? e.b : e.a; nodes.unshift(v); }
    return { len: dist[b], nodes, edges: es };
  }
  /* ---- events ---- */
  const L = new Map(), told = new Set();
  /* (AF-stage) a visit's listeners: while a scope is open (the stage opens one before it makes the modules and closes it when the
     visit ends, 30k) every listener added is noted, and closing the scope takes them all off: a module that forgets its off()
     cannot leave a listener, and what it holds, behind. Listeners added outside a visit (at load) are kept as before */
  let scoped = null;
  const scope = { open() { scoped = []; }, close() { const s = scoped; scoped = null; if (s) for (const off of s) off(); return s ? s.length : 0; }, get on() { return !!scoped; } };
  function on(name, fn) { let a = L.get(name); if (!a) L.set(name, a = []); a.push(fn); const off = () => { const i = a.indexOf(fn); if (i >= 0) a.splice(i, 1); }; if (scoped) scoped.push(off); return off; }
  const listeners = name => (name ? (L.get(name) || []).length : Array.from(L.values()).reduce((n, a) => n + a.length, 0));
  function emit(name, a, b, c) { const list = L.get(name); if (!list || !list.length) return 0; let n = 0;
    for (const fn of list.slice()) { try { fn(a, b, c); n++; } catch (e) { const k = name + '|' + (e && e.message); if (!told.has(k)) { told.add(k); if (typeof console !== 'undefined') console.warn('AF event', name, e); } } }
    return n; }
  /* ---- modules ---- */
  const MODS = new Map();
  function mod(name, factory) { if (!ORDER.includes(name)) throw new Error('AF.mod: unknown module ' + name); MODS.set(name, factory); }
  const has = name => MODS.has(name);
  function make(X) { const out = {}; for (const name of ORDER) { const f = MODS.get(name); if (f) out[name] = f(X, out) || {}; } return out; }
  /* ---- the save sub-tree (st.af) ---- */
  const SAVE_V = 1, BR = new Map();
  const save = {
    reg(key, o) { if (!/^[a-z]{2,10}$/.test(key) || !o || typeof o.init !== 'function' || typeof o.clean !== 'function') throw new Error('AF.save.reg: ' + key); BR.set(key, o); },
    fresh() { const s = { v: SAVE_V }; BR.forEach((o, k) => { s[k] = o.init(); }); return s; },
    clean(o) { const s = { v: SAVE_V }, src = o && typeof o === 'object' ? o : {}; BR.forEach((b, k) => { let v; try { v = src[k] === undefined ? b.init() : b.clean(src[k], src.v | 0); } catch (e) { v = b.init(); } s[k] = v === undefined ? b.init() : v; }); return s; },
    keys: () => Array.from(BR.keys()),
  };
  /* ---- the clock ---- */
  let read = null, last = 0;
  const clock = { bind(fn) { read = fn; }, now() { const t = read ? +read() : 0; if (t > last) last = t; return last; }, reset(t) { last = +t || 0; } };
  /* ---- dice with a state that can be saved (mulberry32, its counter in the open) ---- */
  function dice(seed, isState) {
    const d = { s: isState ? seed | 0 : (seed ^ 0x9E3779B9) | 0,
      next() { d.s = (d.s + 0x6D2B79F5) | 0; let t = Math.imul(d.s ^ (d.s >>> 15), 1 | d.s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; },
      int(n) { return Math.floor(d.next() * n); }, pick(list) { return list[Math.floor(d.next() * list.length)]; } };
    return d;
  }
  /* (AF-int) an engine name a module asked for and the stage does not have: told once, and only where a test has laid out a list for it
     (self.__afMiss = []). The names themselves are checked in node, tests/_forest-names.js */
  const miss = n => { const l = typeof self !== 'undefined' ? self.__afMiss : null; if (l && !l.includes(n)) { l.push(n); try { console.warn('AF: the stage has no ' + n); } catch (e) {} } };
  return { redArea, miss, D, S, PADS, IDS, ORDER, SAVE_V, m, M, district, pad, slots: () => index().slots, sites: () => index().sites, traps: () => index().traps, devices: () => index().devices, courses: () => index().courses,
    slotId: ix => (index().slots[ix] || {}).id || null, slotIx: id => { const v = index().slotIx.get(id); return v == null ? -1 : v; },
    graph, route, on, emit, scope, listeners, mod, has, make, save, clock, dice };
})();
