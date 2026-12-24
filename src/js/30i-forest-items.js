/* ---------- AF economy 1/3: the item table, the bag, exactly-once grants (docs/FOREST.md, Corrections W6) ----------
   What the forest gives is its own set of items (ids af_*), kept in the forest's branch of the save (st.af.eco), never in the
   game's own pouches: nothing here is a crystal or any paid currency, and nothing here is a pet or a piece of equipment.
   They reach the game's real upgrade inputs only through the field exchange (30i3), one way.
     ITEMS     AF_ECON.ITEMS[id] = { id, kind, name, grade, el, sp, slot, c, d }; AF_ECON.ORDER lists them.
                 gem      af_gem_<el>   the eight element gems of ordinary seams (grade 1: Aquamarine … Night Amethyst)
                          af_gem2_<el>  the same eight from rich seams (grade 2: "Flawless …")
                 stone    af_stone      the universal upgrade stone (one a harvest)
                 cat      af_cat, af_cat2   catalyst (every third ordinary harvest, 3 a boss), high-grade catalyst (rich seams)
                 part     af_part_<species>  the seven named parts; ref: af_ref_<species> their refined forms
                 fibre    af_fibre      binding fibre (one a kill)
                 polish, resin   af_polish (plants), af_resin (fungi)                                  [gathering: pass 2]
                 trophy   af_trophy_<boss>   the seven named trophies
                 page     af_page       an ability study page (raises an owned ability card one level; never unlocks one) [pass 2]
               The game's own stores are named 'gem:<key>' (st.gems), 'wmat:<key>' (st.wmats), 'cur:fusionStones', 'cur:coins',
               'cur:crystals': have() reads them, the exchange writes the first three; 'cur:crystals' can never be granted here.
     BAG       st.af.eco.inv: a count an item, AF_ECON.CAP (999) at most. A grant that does not fit whole goes whole to the
               overflow inbox (st.af.eco.inbox, AF_ECON.INBOX_MAX entries, saved) and comes in when there is room (claim());
               with the inbox full too it is refused whole and nothing is recorded.
     GRANT     AF_ECON.grant(tx, [[id, n], …], { inbox, guard(e), then(e, queued) }) -> { ok, queued, dup, why }: built on the
               shared AF.tx.grant (30k3): at most once for an id ever seen, written to the save at once. guard runs first inside
               the same step (a seam still ready, in reach); then runs last (the seam's timer, counters): one atomic step.
               AF_ECON.spend(tx, list) -> { ok }: all or nothing.
     CHOICES   a reward the player chooses (every fifth kill's refined part, a boss's four parts) waits in st.af.eco.pend until
               chosen: AF_ECON.choices(), AF_ECON.choose(i, id). Never lost, never rolled again.
     SWITCH    AF_ECON.REFIT: the one switch of the armour / headgear Refit (30i3); false removes it from the exchange and the
               coverage report says those slots have no recipe.
   This file runs in node as it is (the tools and tests load it after 30a + 30b + 30k3). */
const AF_ECON = (() => {
  const D = AF.D, ELS = D.elements, fin = v => typeof v === 'number' && isFinite(v);
  const CAP = 999, INBOX_MAX = 24, PEND_MAX = 40;
  const up = s => s.charAt(0).toUpperCase() + s.slice(1);
  /* colours (body, shade). Thunder is gold, Light is pink; Fire is the game's fire orange, never a scarlet glow */
  const EL_C = { water: ['#4FB7E8', '#1E6FA8'], ice: ['#BDEBFA', '#6AA9C9'], earth: ['#8FB56A', '#4F7A3A'], fire: ['#F08A3C', '#A8481C'], wind: ['#B9E86A', '#6E9A2E'], thunder: ['#FFD23F', '#B98A12'], light: ['#FF9BD2', '#C9668E'], dark: ['#8A6BD8', '#4A3590'] };
  const REF_NAME = { brinebuck: 'Honed antler', saltstilt: 'Dressed sail plume', lockclaw: 'Cut basalt plate', capback: 'Cured corkhide', reedvolt: 'Wound coil tendon', veilwing: 'Pressed petal veil', cinderquill: 'Tempered ember pin' };
  const PART_C = { brinebuck: ['#E8705A', '#9A3E30'], saltstilt: ['#F2EAD8', '#B9A888'], lockclaw: ['#5E6A78', '#2E3640'], capback: ['#C9A26A', '#8A6436'], reedvolt: ['#FFD86B', '#B98A22'], veilwing: ['#FFC2E2', '#D97FB0'], cinderquill: ['#F2A24A', '#4A3A36'] };
  const ITEMS = {}, ORDER = [];
  const add = (id, o) => { ITEMS[id] = Object.assign({ id, grade: 1 }, o); ORDER.push(id); };
  ELS.forEach((el, i) => add('af_gem_' + el, { kind: 'gem', grade: 1, el, name: D.gems[i], c: EL_C[el][0], d: EL_C[el][1] }));
  ELS.forEach((el, i) => add('af_gem2_' + el, { kind: 'gem', grade: 2, el, name: 'Flawless ' + D.gems[i], c: EL_C[el][0], d: EL_C[el][1] }));
  add('af_stone', { kind: 'stone', name: 'Upgrade Stone', c: '#C9CED6', d: '#6E7682' });
  add('af_cat', { kind: 'cat', name: 'Catalyst', c: '#9BE8D0', d: '#3E9A86' });
  add('af_cat2', { kind: 'cat', grade: 2, name: 'High-grade Catalyst', c: '#FFE9A0', d: '#C99A2E' });
  D.species.forEach((s, i) => add('af_part_' + s.id, { kind: 'part', sp: i, slot: s.slot, name: s.part, c: PART_C[s.id][0], d: PART_C[s.id][1] }));
  D.species.forEach((s, i) => add('af_ref_' + s.id, { kind: 'ref', grade: 2, sp: i, slot: s.slot, name: REF_NAME[s.id], c: PART_C[s.id][0], d: PART_C[s.id][1] }));
  add('af_fibre', { kind: 'fibre', name: 'Binding fibre', c: '#D9C79A', d: '#8A7648' });
  add('af_polish', { kind: 'polish', name: 'Leaf polish', c: '#9BD15E', d: '#4F7A2E' });
  add('af_resin', { kind: 'resin', name: 'Cap resin', c: '#E8A84A', d: '#9A5E1E' });
  D.bosses.forEach((b, i) => add('af_trophy_' + b.id, { kind: 'trophy', grade: 3, boss: i, el: b.el, name: b.trophy, c: (EL_C[b.el] || EL_C.earth)[0], d: (EL_C[b.el] || EL_C.earth)[1] }));
  add('af_page', { kind: 'page', grade: 2, name: 'Ability study page', c: '#EFE6D6', d: '#8A7648' });   /* (the upgrade-only stand-in for a duplicate ability card: pass 2) */
  const ofKind = (kind, grade) => ORDER.filter(id => ITEMS[id].kind === kind && (grade == null || ITEMS[id].grade === grade));
  const gemOf = (el, grade) => (grade === 2 ? 'af_gem2_' : 'af_gem_') + el, partOf = sp => 'af_part_' + D.species[sp].id, refOf = sp => 'af_ref_' + D.species[sp].id, trophyOf = b => 'af_trophy_' + D.bosses[b].id;
  /* the refined parts a kill of this species may choose among: those of its own slot (weapon, armour or headgear) */
  const refChoices = sp => D.species.map((s, i) => (s.slot === D.species[sp].slot ? refOf(i) : null)).filter(Boolean), refKey = sp => 'ref:' + D.species[sp].slot;

  /* ---- the game's own stores, by name ---- */
  const EXT = {
    gem: { cap: 99, get: (s, k) => (s.gems && s.gems[k]) || 0, add(s, k, n) { s.gems = s.gems || {}; s.gems[k] = Math.max(0, Math.min(99, (s.gems[k] || 0) + n)); if (!s.gems[k]) delete s.gems[k]; }, ok: k => typeof GEMS === 'undefined' || !!GEMS[k] },
    wmat: { cap: 9999, get: (s, k) => Math.floor((s.wmats && s.wmats[k]) || 0), add(s, k, n) { s.wmats = s.wmats || {}; s.wmats[k] = Math.max(0, Math.min(9999, (s.wmats[k] || 0) + n)); }, ok: k => typeof WEP_MAT === 'undefined' || !!WEP_MAT[k] },
    cur: { cap: 0, get: (s, k) => Math.floor(s[k] || 0), add(s, k, n) { s[k] = Math.max(0, (s[k] || 0) + n); }, ok: k => k === 'fusionStones' || k === 'coins' || k === 'crystals' },
  };
  const CUR_CAP = { fusionStones: 999, coins: 1e9, crystals: 0 };   /* (crystals: nothing may ever be added here) */
  const split = id => { const i = id.indexOf(':'); return i > 0 ? [id.slice(0, i), id.slice(i + 1)] : null; };
  const known = id => { if (ITEMS[id]) return true; const p = typeof id === 'string' && split(id); return !!(p && EXT[p[0]] && EXT[p[0]].ok(p[1])); };
  const capOf = id => { if (ITEMS[id]) return CAP; const p = split(id); return p[0] === 'cur' ? CUR_CAP[p[1]] || 0 : EXT[p[0]].cap; };
  const S = () => (typeof st !== 'undefined' && st ? st : null);
  const eco = () => { const s = S(); return s && s.af && s.af.eco ? s.af.eco : null; };
  function have(id) { const s = S(); if (!s) return 0; if (ITEMS[id]) { const e = eco(); return e ? e.inv[id] || 0 : 0; } const p = typeof id === 'string' && split(id); return p && EXT[p[0]] ? EXT[p[0]].get(s, p[1]) : 0; }
  function put(id, n) { const s = S(); if (ITEMS[id]) { const e = eco(); e.inv[id] = Math.max(0, Math.min(CAP, (e.inv[id] || 0) + n)); if (!e.inv[id]) delete e.inv[id]; } else { const p = split(id); EXT[p[0]].add(s, p[1], n); } }
  /* a list as [[id, n], …]: merged by id, whole positive counts, every id known; null if it is not that */
  function norm(list) { if (!Array.isArray(list)) return null; const m = new Map(); for (const r of list) { if (!Array.isArray(r) || !known(r[0]) || !fin(r[1]) || r[1] !== Math.floor(r[1]) || r[1] < 0) return null; if (r[1] > 0) m.set(r[0], (m.get(r[0]) || 0) + r[1]); } return Array.from(m.entries()); }
  const fits = list => list.every(r => have(r[0]) + r[1] <= capOf(r[0]));
  const enc = list => list.map(r => r[0] + '*' + r[1]).join(','), dec = s => norm(String(s || '').split(',').filter(Boolean).map(t => { const i = t.lastIndexOf('*'); return [t.slice(0, i), +t.slice(i + 1)]; }));
  const noPaid = list => list.every(r => r[0] !== 'cur:crystals' && r[0] !== 'cur:coins');   /* the forest's grants: never the paid currency (coins are the engine's own drops) */

  /* ---- grants ---- */
  function grant(tx, list, o) {
    list = norm(list); o = o || {};
    if (!list || !noPaid(list) || !AF.tx) return { ok: false, queued: false, dup: false, why: 'bad' };
    let queued = false;
    const r = AF.tx.grant(tx, () => { const e = eco(); if (!e) return false;
      if (o.guard && o.guard(e) === false) return false;
      if (fits(list)) list.forEach(q => put(q[0], q[1]));
      else if (o.inbox !== false && list.length && e.inbox.length < INBOX_MAX) { e.inbox.push({ tx: String(tx), l: enc(list), t: AF.clock.now() }); queued = true; }
      else return false;
      if (o.then) o.then(e, queued); }, !!o.now);
    if (r.ok) AF.emit('af:grant', { tx, list, queued, why: o.why || '' });
    return { ok: !!r.ok, queued: r.ok && queued, dup: !!r.dup, why: r.why || '' };
  }
  function spend(tx, list, o) {
    list = norm(list); o = o || {};
    if (!list || !AF.tx || list.some(q => q[0] === 'cur:crystals')) return { ok: false, why: 'bad' };   /* (the paid currency is never touched here) */
    const r = AF.tx.grant(tx, () => { if (!eco() || !list.every(q => have(q[0]) >= q[1])) return false; if (o.guard && o.guard(eco()) === false) return false; list.forEach(q => put(q[0], -q[1])); if (o.then) o.then(eco()); });
    return { ok: !!r.ok, dup: !!r.dup, why: r.why || '' };
  }
  /* the inbox: whatever now fits comes in, oldest first (each entry whole). Its own grant was recorded when it was queued */
  function claim() { const e = eco(); if (!e || !e.inbox.length) return 0; let n = 0;
    for (let i = 0; i < e.inbox.length;) { const l = dec(e.inbox[i].l); if (!l || !noPaid(l)) { e.inbox.splice(i, 1); continue; } if (fits(l)) { l.forEach(q => put(q[0], q[1])); const it = e.inbox.splice(i, 1)[0]; n++; AF.emit('af:grant', { tx: it.tx, list: l, queued: false, why: 'inbox' }); } else i++; }
    if (n && AF.tx) AF.tx.commit(); return n; }
  /* ---- rewards that wait for a choice ---- */
  /* (called inside a grant's `then`: the offer is part of the same step) */
  /* what a waiting choice offers is kept as a short key: 'part' (the seven common parts) or 'ref:<slot>' (that slot's refined parts) */
  const optsOf = key => (key === 'part' ? ofKind('part') : /^ref:(weapon|armour|headgear)$/.test(key) ? ofKind('ref').filter(id => ITEMS[id].slot === key.slice(4)) : []);
  /* (AF-int) more waiting than the save keeps: the oldest is chosen for the player, never dropped: the kind the bag holds least of
     (the first of them at a tie), whole; into the inbox if the bag has no room for any. Part of the same step as the grant that
     brought the new one, so it is paid once and saved with it. Only if every kind stands at the bag's cap and the inbox is full
     too is there nowhere to put it: then the offer goes on waiting (one more than the usual most) */
  function settle(e) { const p = e.pend[0], opts = p ? optsOf(p.o) : []; if (!opts.length) { e.pend.shift(); return true; }
    let id = opts[0]; for (const q of opts) if (have(q) < have(id)) id = q;
    const l = [[id, p.n]], room = fits(l); if (!room && e.inbox.length >= INBOX_MAX) return false;
    if (room) put(id, p.n); else e.inbox.push({ tx: p.tx + '.c', l: enc(l), t: AF.clock.now() });
    e.pend.shift(); AF.emit('af:grant', { tx: p.tx + '.c', list: l, queued: !room, why: 'auto' }); return true; }
  function offer(e, tx, k, key, n) { e.pend.push({ tx: String(tx), k, o: key, n }); if (e.pend.length > PEND_MAX) settle(e); }
  const choices = () => { const e = eco(); return e ? e.pend.map((p, i) => ({ i, tx: p.tx, kind: p.k, n: p.n, opts: optsOf(p.o) })) : []; };
  function choose(i, id) { const e = eco(), p = e && e.pend[i]; if (!p || optsOf(p.o).indexOf(id) < 0) return { ok: false, why: 'bad' };
    const tx = p.tx + '.c', r = grant(tx, [[id, p.n]], { why: 'choice', guard: q => q.pend.indexOf(p) >= 0, then: q => { q.pend.splice(q.pend.indexOf(p), 1); } });
    return r; }

  /* ---- the save branch ---- */
  const TXR = /^[A-Za-z0-9_.:-]{1,48}$/;
  const cnt = (v, hi) => (fin(v) ? Math.max(0, Math.min(hi, Math.floor(v))) : 0);
  AF.save.reg('eco', {
    /* inv: the bag; due: a spent seam's return (site index -> forest clock ms; absent = ready); gen: harvests taken of a seam
       (the next harvest's transaction id is made of it); ore: ordinary ore harvests (every third gives a catalyst); kills:
       eligible kills (every fifth gives a choice); dice: the drops' own saved stream; inbox: grants that did not fit;
       pend: rewards waiting for a choice; gat: gather patches' returns; bon: the districts' bonus marks (pass 2); pin */
    init: () => ({ v: 1, inv: {}, due: {}, gen: {}, ore: 0, kills: 0, dice: 0x2F6E2B1 | 0, inbox: [], pend: [], gat: {}, bon: {}, pin: '' }),
    clean(o) {
      const s = { v: 1, inv: {}, due: {}, gen: {}, ore: cnt(o.ore, 1e9), kills: cnt(o.kills, 1e9), dice: fin(o.dice) ? o.dice | 0 : 0x2F6E2B1 | 0, inbox: [], pend: [], gat: {}, bon: {}, pin: typeof o.pin === 'string' && o.pin.length <= 64 ? o.pin : '' };
      const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
      for (const id of ORDER) { const n = cnt(obj(o.inv)[id], CAP); if (n) s.inv[id] = n; }
      const NS = D.counts.sites + (typeof AF_WAY !== 'undefined' ? AF_WAY.SEAM_MAX : 0);   /* (vNEXT WAY: the passages' seams are numbered on after the survey's) */
      for (const k in obj(o.due)) { const ix = +k; if (ix === Math.floor(ix) && ix >= 0 && ix < NS && fin(o.due[k]) && o.due[k] > 0) s.due[ix] = Math.floor(o.due[k]); }
      for (const k in obj(o.gen)) { const ix = +k; if (ix === Math.floor(ix) && ix >= 0 && ix < NS) { const n = cnt(o.gen[k], 1e9); if (n) s.gen[ix] = n; } }
      if (Array.isArray(o.inbox)) for (const it of o.inbox.slice(0, INBOX_MAX)) if (it && typeof it.tx === 'string' && TXR.test(it.tx) && typeof it.l === 'string' && it.l.length < 400 && dec(it.l) && noPaid(dec(it.l))) s.inbox.push({ tx: it.tx, l: enc(dec(it.l)), t: cnt(it.t, 9e15) });
      if (Array.isArray(o.pend)) for (const p of o.pend.slice(-PEND_MAX * 2)) if (p && typeof p.tx === 'string' && TXR.test(p.tx) && typeof p.o === 'string' && optsOf(p.o).length && (p.k === 'ref' || p.k === 'boss')) s.pend.push({ tx: p.tx, k: p.k, o: p.o, n: Math.max(1, cnt(p.n, 99)) });
      for (const k in obj(o.gat)) if (/^AF\d\d-G\d$/.test(k) && fin(o.gat[k]) && o.gat[k] > 0) s.gat[k] = Math.floor(o.gat[k]);
      for (const k in obj(o.bon)) { const d = +k, b = o.bon[k]; if (AF.district(d) && b && typeof b === 'object') s.bon[d] = { s: cnt(b.s, NS), a: b.a ? 1 : 0, u: cnt(b.u, 9e15) }; }
      return s;
    },
  });

  /*<AF-icons>*/
  /* ---- the icons (Canvas 2D, a hundred units across, drawn at any size): each thing itself, never a tag. A gem is its element's own cut
     (FACET, y down: drop, hexagon, cushion, pear flame, kite dart, bolt, heart, crescent), bevelled facet by facet against one light from
     the upper left; the flawless grade has a second row of facets, a gold setting and a star. A refined part is its part on a gold-edged
     hexagon; a trophy stands on a dark medallion with a gold rim ---- */
  /* outlines in a unit box (-1..1), y down */
  const FACET = {
    water: [[0, -1], [0.62, -0.1], [0.7, 0.45], [0.38, 0.88], [0, 1], [-0.38, 0.88], [-0.7, 0.45], [-0.62, -0.1]],                 /* a drop */
    ice: [[0, -1], [0.87, -0.5], [0.87, 0.5], [0, 1], [-0.87, 0.5], [-0.87, -0.5]],                                               /* a hexagon */
    earth: [[-0.55, -0.85], [0.55, -0.85], [0.85, -0.55], [0.85, 0.55], [0.55, 0.85], [-0.55, 0.85], [-0.85, 0.55], [-0.85, -0.55]],   /* a cushion */
    fire: [[0, -1], [0.5, -0.25], [0.72, 0.35], [0.4, 0.85], [0, 1], [-0.4, 0.85], [-0.72, 0.35], [-0.5, -0.25]],                /* a pear flame */
    wind: [[0, -1], [0.95, 0.75], [0, 0.45], [-0.95, 0.75]],                                                                     /* a kite dart */
    thunder: [[-0.2, -1], [0.75, -1], [0.3, -0.2], [0.85, -0.2], [-0.35, 1], [-0.05, 0.1], [-0.7, 0.1]],                          /* a bolt */
    light: [[0, -0.35], [0.45, -0.9], [0.95, -0.5], [0.9, 0.1], [0, 1], [-0.9, 0.1], [-0.95, -0.5], [-0.45, -0.9]],              /* a heart */
    dark: [[0.2, -1], [-0.55, -0.6], [-0.85, 0.1], [-0.5, 0.75], [0.2, 1], [-0.1, 0.45], [-0.25, -0.05], [-0.1, -0.55]],          /* a crescent */
  };
  const icon = (() => {
    const INK = '#221A2C', PTH = new Map(), P2 = d => { let p = PTH.get(d); if (!p) PTH.set(d, p = new Path2D(d)); return p; };
    const rgb = h => { const n = parseInt(h.slice(1, 7), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }, mixc = (a, b, k) => { a = rgb(a); b = rgb(b); return 'rgb(' + a.map((v, i) => Math.round(v + (b[i] - v) * k)) + ')'; };
    let c;
    const lin = (a, b, y0, y1) => { const g = c.createLinearGradient(-14, y0 == null ? -44 : y0, 14, y1 == null ? 44 : y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; };
    /* O: a solid with its ink line (top colour, bottom colour); F: a patch of colour; L: a line; G: a soft light */
    const O = (d, a, b, w, y0, y1) => { const p = P2(d); c.strokeStyle = INK; c.lineWidth = w || 7; c.stroke(p); c.fillStyle = b ? lin(a, b, y0, y1) : a; c.fill(p); };
    const F = (d, col, al) => { c.globalAlpha = al == null ? 1 : al; c.fillStyle = col; c.fill(P2(d)); c.globalAlpha = 1; };
    const L = (d, col, w, al) => { c.globalAlpha = al == null ? 1 : al; c.strokeStyle = col; c.lineWidth = w; c.stroke(P2(d)); c.globalAlpha = 1; };
    const G = (x, y, r, col, al) => { const g = c.createRadialGradient(x, y, 0, x, y, r), k = rgb(col); g.addColorStop(0, `rgba(${k},${al})`); g.addColorStop(1, `rgba(${k},0)`); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fill(); };
    const star = (x, y, r) => { c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, q = i % 2 ? r * 0.3 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.strokeStyle = INK; c.lineWidth = 5; c.stroke(); c.fillStyle = '#FFFFFF'; c.fill(); };
    /* the outline drawn in by d: each corner moved along its bisector (a bolt or a crescent keeps its shape where scaling would not) */
    function inset(P, d) { const n = P.length; let ar = 0; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; ar += a[0] * b[1] - b[0] * a[1]; } const sg = ar > 0 ? 1 : -1;
      return P.map((p, i) => { const a = P[(i + n - 1) % n], b = P[(i + 1) % n], n1 = nrm(a, p, sg), n2 = nrm(p, b, sg), mx = n1[0] + n2[0], my = n1[1] + n2[1], k = Math.min(1.9, 2 / Math.max(0.3, mx * mx + my * my)); return [p[0] + mx * d * k, p[1] + my * d * k]; }); }
    const nrm = (a, b, sg) => { const x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [-y / l * sg, x / l * sg]; };   /* (inward) */
    const trace = P => { c.beginPath(); P.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); };
    const DEEP = { water: '#0F4E92', ice: '#3F8DB8', earth: '#2C5A2E', fire: '#8E2A10', wind: '#4C7E16', thunder: '#A06A08', light: '#B83C80', dark: '#33207C' };
    function gem(el, hi) {
      const k = (hi ? 46 : 44) * (el === 'dark' ? 1.06 : 1), P = FACET[el].map(p => [p[0] * k + (el === 'dark' ? 15 : 0), p[1] * k]), n = P.length, C0 = EL_C[el][0], D0 = DEEP[el], thin = el === 'thunder' || el === 'dark' || el === 'wind';
      const facets = (A, B, lo, up) => { for (let i = 0; i < n; i++) { const j = (i + 1) % n, q = nrm(A[i], A[j], 1), sg = q[0] * (B[i][0] + B[j][0] - A[i][0] - A[j][0]) + q[1] * (B[i][1] + B[j][1] - A[i][1] - A[j][1]) > 0 ? -1 : 1, li = (q[0] * -0.5 + q[1] * -0.86) * sg, v = Math.max(0, Math.min(1, 0.5 + 0.5 * li)); trace([A[i], A[j], B[j], B[i]]); c.fillStyle = v > 0.5 ? mixc(C0, '#FFFFFF', (v - 0.5) * 2 * up) : mixc(D0, C0, v * 2 * lo); c.fill(); c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 1; c.stroke(); } };
      if (hi) { trace(P); c.strokeStyle = INK; c.lineWidth = 17; c.stroke(); c.strokeStyle = lin('#FFF0B4', '#B87A1C'); c.lineWidth = 10; c.stroke(); } else { trace(P); c.strokeStyle = INK; c.lineWidth = 8; c.stroke(); }
      const A1 = inset(P, thin ? 9 : 14), A2 = hi && !thin ? inset(P, 22) : null; facets(P, A1, 0.8, 0.72); if (A2) facets(A1, A2, 1, 0.5);
      const T = A2 || A1; trace(T); c.fillStyle = lin(mixc(C0, '#FFFFFF', 0.62), mixc(C0, D0, 0.42), -30, 34); c.fill(); c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 1.6; c.stroke();
      c.save(); trace(T); c.clip(); G(10, 26, 26, '#FFFFFF', 0.4);
      /* the stone's own inside */
      if (el === 'water') { L('M-26 18Q-12 8 0 18T26 18M-22 30Q-10 22 0 30T22 30', '#EAF9FF', 3, 0.75); }
      else if (el === 'ice') { L('M0-26V26M-22-13L22 13M-22 13L22-13M-6-20L0-14L6-20M-6 20L0 14L6 20', '#FFFFFF', 3, 0.9); }
      else if (el === 'earth') { L('M-20 26Q-8 10-10-6M-13 10Q-2 6 4-8M-9 0Q-18-6-20-14M8 26Q10 14 20 8M12 16Q6 8 10 2', '#24502A', 3.4, 0.85); F('M-16-14a5 5 0 1 0 .1 0M4-16a5 5 0 1 0 .1 0M22 0a4 4 0 1 0 .1 0M10-4a4 4 0 1 0 .1 0', '#CFEFA0', 0.9); }
      else if (el === 'fire') { F('M0-20Q14 2 12 18Q10 34 0 34Q-10 34-12 18Q-12 8-4 0Q-2 8 2 6Q4-6 0-20Z', '#FFE27A', 0.95); F('M1 8Q7 18 5 25Q0 31-5 25Q-6 17 1 8Z', '#FFFBE0', 0.95); }
      else if (el === 'wind') { L('M-10 14Q8 14 8 2Q7-8-2-6Q-8-3-3 2M-16 22Q14 26 18 14', '#F6FFE0', 3.6, 0.9); }
      else if (el === 'thunder') { L('M12-38L0-8L16-8L-10 30M0-8L-14 2M6 6L16 2', '#FFFDE8', 3.6, 0.95); }
      else if (el === 'light') { F('M0 24C-26 4-14-18 0-6C14-18 26 4 0 24Z', '#FFF2FA', 0.92); }
      else { F('M-20-8l3 7 7 3-7 3-3 7-3-7-7-3 7-3ZM-16 26l2 4 4 2-4 2-2 4-2-4-4-2 4-2Z', '#E9DCFF', 0.95); }
      c.restore();
      /* the light lying on it: a broad slip on the upper left, a point */
      c.save(); trace(P); c.clip(); F('M-44-46L-4-46L-30 6L-46 10Z', '#FFFFFF', thin ? 0.16 : 0.24); c.restore();
      if (hi) star(33, -34, 17);
    }
    const PART = {
      brinebuck() { O('M-12 44L-15 20Q-20 4-32-4Q-42-12-41-30Q-30-26-28-14Q-22-9-15-7Q-18-24-10-42Q0-34-1-16Q0-6 3 0Q12-10 14-24Q17-34 30-38Q34-22 25-13Q34-14 40-6Q32 4 21 3Q12 8 9 22L10 44Q0 50-12 44Z', '#FF8A6E', '#B02F2A');
        F('M-12 44L-14 32Q-2 38 10 32L10 44Q0 50-12 44Z', '#F6E2C4'); L('M-7 41Q-1 44 6 41M-5 37Q0 39 4 37', '#B98A5E', 2.4); L('M-9 26Q-12 8-24-4M-4 20Q-10-10-9-32M4 16Q14-8 26-30', '#FFD2B8', 3.6, 0.85); F('M2 24a3 3 0 1 0 .1 0M-3 12a2.5 2.5 0 1 0 .1 0M14-6a2.5 2.5 0 1 0 .1 0M-30-16a2.5 2.5 0 1 0 .1 0', '#7E1C1E', 0.7); },
      saltstilt() { O('M-34 42Q-40 8-14-18Q8-42 40-44Q42-12 22 14Q4 36-20 34L-30 46Z', '#FFFDF4', '#C9B68E'); F('M40-44Q42-12 22 14Q14 24 4 29Q18 2 24-10Q31-26 40-44Z', '#2B3F78'); F('M30-34Q14-22 2-6L-4-12Q12-32 30-34Z', '#7FA6D8', 0.9);
        L('M-32 44Q-14 6 34-38', '#7C6338', 4.4); L('M-18 20L-28 16M-8 6L-20 0M4-7L-7-14M16-20L7-28M-14 14L0 26M-2 0L14 14M10-14L26 0', '#8F7E5C', 2.4, 0.8); F('M22 14L8 12L14 21ZM-2 31L-8 20L-14 34Z', INK); },
      lockclaw() { O('M-22-44L10-46L28-30L44-6L34 22L12 44L-20 42L-42 18L-40-16Z', '#8794A6', '#333C49'); F('M-22-44L10-46L20-24L2-10L-24-18Z', '#A9B6C6'); F('M20-24L28-30L44-6L34 22L16 12L2-10Z', '#56616F'); F('M-24-18L2-10L-4 18L-28 16L-42 18L-40-16Z', '#6B7787'); F('M2-10L16 12L12 44L-20 42L-28 16L-4 18Z', '#3E4855');
        L('M-22-44L-24-18L-42-14M-24-18L2-10L20-24L10-46M20-24L44-6M2-10L-4 18L16 12L34 22M-4 18L-28 16L-20 42M16 12L12 44', '#1C222B', 3.4); L('M-20-41L8-43M-22-21L0-13L18-26M-26 13L-6 15', '#D7E4F0', 2.6, 0.9); F('M24-12a5 5 0 1 0 .1 0M-12 26a6 6 0 1 0 .1 0M-14-34a4 4 0 1 0 .1 0', '#E07A5E'); F('M24-10a2 2 0 1 0 .1 0M-12 29a2.4 2.4 0 1 0 .1 0', '#FFE3D0'); },
      capback() { O('M-40-28Q-12-44 14-36Q34-32 42-38Q46-8 38 22Q34 38 20 36Q-8 28-30 40Q-44 34-40 14Q-36-6-40-28Z', '#E2BC82', '#8A5F30'); F('M42-38Q46-8 38 22Q34 38 20 36Q30 20 28-4Q28-24 42-38Z', '#6E4822'); F('M42-38Q50-34 46-26Q32-20 32 0Q34 24 24 36Q16 36 14 30Q26 16 24-4Q24-28 42-38Z', '#F0D7A6');
        F('M-26-20q8-6 12 0q-2 8-10 6ZM-6-28q9-3 11 3q-4 7-11 3ZM-28 6q7-6 12 1q-3 8-11 5ZM-8-8q9-5 13 2q-4 8-12 4ZM-22 24q8-5 12 1q-5 6-12 4ZM0 12q8-4 12 2q-5 7-12 3Z', '#9C6E3A'); L('M-34-22Q-10-36 16-29', '#FFE9BE', 3, 0.8); F('M-14-46q12-14 24 0q-12 7-24 0Z', '#C9583E'); L('M-16-46q14-17 28 0q-14 8-28 0Z', INK, 3.4); F('M-4-50a2.4 2.4 0 1 0 .1 0M4-48a1.8 1.8 0 1 0 .1 0', '#FFF2DC'); },
      reedvolt() { const D = 'M-38 34Q-46 14-28 10Q-2 8 0 24Q-2 36-14 32Q-24 20-8 8Q12-6 24 6Q28 20 14 18Q0 8 12-8Q26-20 38-10'; L(D, INK, 21); L(D, '#B9761C', 14); L(D, '#FFD564', 9); L(D, '#FFF6C8', 3); O('M-46 26L-30 30L-34 44L-48 40Z', '#5E4028', '#38261A', 5); O('M34-18L48-14L44-2L32-4Z', '#5E4028', '#38261A', 5); O('M-10-46L6-46L-2-32L10-32L-14-10L-8-26L-18-26Z', '#FFF3B0', '#FFC21E', 5); },
      veilwing() { O('M-2 44Q-46 22-46-14Q-34-20-24-14Q-24-34-6-46Q2-38 4-30Q18-42 38-34Q34-26 34-20Q46-16 46-4Q34 32-2 44Z', '#FFE2F1', '#EE7FB6'); F('M-2 44Q-30 14-24-14Q-24-34-6-46Q8-20-2 44Z', '#FFF4FA', 0.75); F('M-2 44Q22 14 34-20Q46-16 46-4Q34 32-2 44Z', '#D9589A', 0.55);
        L('M-2 42Q-34 14-42-12M-2 42Q-20 4-22-14M-2 42Q2-8-5-42M-2 42Q16 0 36-32M-2 42Q30 14 44-6', '#C2407F', 2.4, 0.7); F('M0 6C-13-6-8-17 0-10C8-17 13-6 0 6Z', '#E0428C'); F('M-22 8a3 3 0 1 0 .1 0M20 8a3 3 0 1 0 .1 0M-30-4a2.4 2.4 0 1 0 .1 0M30-6a2.4 2.4 0 1 0 .1 0', '#FFFFFF', 0.95); },
      cinderquill() { G(26, -28, 30, '#FF9A3A', 0.75); O('M-42 44L-34 24Q-16-12 36-42Q18 10-18 32L-38 46Z', '#5A4B4C', '#1F191E'); F('M36-42Q18 10-18 32Q8 0 36-42Z', '#39303A'); O('M36-42Q24-36 12-27Q14-16 22-12Q32-26 36-42Z', '#FFF0A8', '#FF7A1E', 4); F('M12-27L6-22Q10-10 18-6L22-12Q14-16 12-27Z', '#D9481A'); L('M-36 40Q-12 4 14-20', '#A08C88', 3); L('M-20 22L-16 12M-10 12L-6 2M0 2L4-8M-8 20L-14 24M4 8L-2 12', '#8E7A78', 2.4, 0.9); O('M-46 34L-32 44L-38 50L-50 42Z', '#F2C868', '#A5701E', 4); },
    };
    const HEX = 'M0-49L43-25L43 25L0 49L-43 25L-43-25Z', DISC = 'M0-48a48 48 0 1 0 .1 0Z';
    const TROPHY = {
      thornwake() { O('M-30-36Q0-48 30-36Q40-6 26 24Q14 42 0 46Q-14 42-26 24Q-40-6-30-36Z', '#D79A54', '#74431E'); L('M-20-28Q0-36 20-28Q28-6 18 18Q8 32 0 35Q-8 32-18 18Q-28-6-20-28ZM-11-18Q0-23 11-18Q15-6 10 10Q4 20 0 22Q-4 20-10 10Q-15-6-11-18Z', '#6A3B18', 3, 0.85); F('M0-10a7 8 0 1 0 .1 0Z', '#F6D79A'); F('M-34-28Q-26-44-8-41Q-14-32-24-30Q-28-18-36-14ZM18 34Q30 26 33 6Q38 20 28 32Q22 40 14 42Z', '#7FB04A'); F('M-28-34a3 3 0 1 0 .1 0M-18-40a2.4 2.4 0 1 0 .1 0M29 18a2.6 2.6 0 1 0 .1 0', '#CFEB8C'); O('M24-40L36-34L34-22L22-26Z', '#8C95A0', '#474E58', 4); O('M-26 18L-14 26L-18 36L-29 30Z', '#8C95A0', '#474E58', 4); },
      raku() { O('M-38 24L-34-14L-20 0L-8-44L8-8L26-34L36 20Q0 34-38 24Z', '#9FE0FF', '#1F66C8'); F('M-8-44L8-8L2 22L-14 20Z', '#D9F5FF', 0.85); F('M26-34L36 20L18 26L8-8Z', '#1A4C9E', 0.6); L('M-34-14L-26 22M-20 0L-14 20', '#EAFBFF', 2.6, 0.8); O('M-42 20Q0 34 40 16L42 32Q0 50-40 36Z', '#FFE08A', '#B4761A', 6, 18, 46); F('M-24 29a4 4 0 1 0 .1 0M20 27a4 4 0 1 0 .1 0', '#D9402E'); F('M-2 28a5 5 0 1 0 .1 0', '#DDF4FF'); },
      hollowcantor() { G(0, 34, 26, '#A86BFF', 0.7); L('M0-34a9 9 0 1 1 .1 0', INK, 12); L('M0-34a9 9 0 1 1 .1 0', '#C99A4E', 6); O('M-8-32Q0-38 8-32Q24-26 25-2Q26 14 36 26Q0 38-36 26Q-26 14-25-2Q-24-26-8-32Z', '#F0C878', '#7A4A1A'); F('M10-30Q24-26 25-2Q26 14 36 26Q26 30 14 31Q18 0 10-30Z', '#5E3512', 0.55); L('M-26 4Q0 12 26 4M-29 14Q0 23 29 14', '#6A3E12', 3); L('M-15-22Q-19-8-19 4', '#FFF2C8', 5, 0.85); F('M0 28a8 8 0 1 0 .1 0Z', '#5A2E9E'); F('M-8-14Q0-22 8-14Q0-6-8-14Z', '#7E4CD0'); F('M0-17a3 3 0 1 0 .1 0Z', '#F0E4FF'); },
      vesperax() { O('M0-38a32 32 0 1 0 .1 0Z', '#5B5AA8', '#23244E', 7); O('M0-30a24 24 0 1 0 .1 0Z', '#FFE4F2', '#F0529E', 3); F('M0-30L12-14L0-6L-12-14ZM22-14L24 0L12 6L8-8ZM-22-14L-24 0L-12 6L-8-8ZM0 18L14 10L8-1L-8-1L-14 10Z', '#FFFFFF', 0.36); F('M0 8C-14-4-8-16 0-9C8-16 14-4 0 8Z', '#E23287'); O('M26-20Q44-30 40-46Q24-46 16-32Z', '#7C7BD0', '#2F3068', 5); O('M-26 8Q-46 18-42 36Q-24 36-14 24Z', '#7C7BD0', '#2F3068', 5); L('M-14-22Q-6-28 4-27', '#FFFFFF', 4.4, 0.95); },
      orivane() { G(6, -16, 40, '#FFD84A', 0.5); O('M-10 46L-8 16Q-26 6-32-14L-30-34Q-20-18-8-8Q-10-28 2-48Q8-26 6-8Q18-16 26-36Q34-16 24 0Q16 12 8 18L12 46Q0 52-10 46Z', '#FFF0A0', '#C98512'); F('M8 18Q16 12 24 0Q34-16 26-36Q26-10 4 6L2 48Q8 49 12 46Z', '#9A5F0C', 0.6); L('M-2 38L-1 12M-4 4Q-20-4-27-22M0 0Q-2-22 2-36', '#FFFFFF', 3, 0.85); O('M-12 32Q0 38 13 32L13 42Q0 49-12 42Z', '#4E8C74', '#1F4A3C', 4); L('M-30-34L-20-40L-16-32L2-48M2-48L12-40L16-46L26-36', '#FFFBE0', 3.4); },
      sirocca() { O('M-30 44Q-36 8-10-16Q12-38 42-34Q26-26 20-10Q10 14-16 24Q-26 30-30 44Z', '#FFFFFF', '#C4CFD6'); F('M42-34Q26-26 20-10Q10 14-16 24Q-2 10 6-6Q18-28 42-34Z', '#D3382E'); L('M-29 40Q-24 14-2-6Q14-22 34-31', '#7E8E98', 3.2); L('M-22 18L-31 14M-14 6L-24-2M-4-5L-12-14M8-15L2-24', '#9FB0BA', 2.8); L('M-6 40Q24 40 28 20Q28 8 18 10Q12 14 18 20M14 44Q38 42 42 24', '#8CE8C8', 4.4); },
      nacrecoil() { O('M-44 0Q-40-34-6-42Q34-42 44-4Q38 34 0 42Q-36 36-44 0Z', '#8FEAE0', '#1C7F92'); L('M0 38L-34-14M0 38L-16-32M0 38L6-38M0 38L26-28M0 38L40-6', '#12606E', 3, 0.7); L('M-40 0Q-36-30-6-38Q30-38 40-4', '#E9FFFA', 3, 0.8); O('M0-20a22 22 0 1 0 .1 0Z', '#FFFFFF', '#C9B7DE', 5, -18, 26); F('M12-14a22 22 0 0 1-12 38a22 22 0 0 1-17-8Q14 18 12-14Z', '#F2B9D4', 0.6); F('M-8-10a6 5 0 1 0 .1 0Z', '#FFFFFF'); L('M-44 10Q-24 42 0 46Q26 42 44 8', '#F2C450', 5); },
    };
    const ONE = {
      stone() { O('M-34 16L-30-16L-6-44L22-36L38-4L30 28L0 44L-24 36Z', '#C6D2E4', '#56627C'); F('M-30-16L-6-44L22-36L6-14Z', '#EEF4FC'); F('M22-36L38-4L30 28L10 10L6-14Z', '#8290AA'); F('M10 10L30 28L0 44L-24 36L-10 14Z', '#46516A'); L('M-30-16L6-14L22-36M6-14L10 10L30 28M10 10L-10 14L-24 36M-10 14L-30-16', '#FFFFFF', 2, 0.55); L('M-14 8L0-7L14 8M-14 22L0 7L14 22', '#17406C', 9); L('M-14 8L0-7L14 8M-14 22L0 7L14 22', '#8CF0FF', 5); },
      cat() { G(0, 18, 40, '#7FF0CF', 0.35); O('M-11-32L11-32L10-12Q34 0 34 22Q32 44 0 44Q-32 44-34 22Q-34 0-10-12Z', '#EFFFFA', '#BFE6DC'); F('M-29 14Q-14 6 0 13T29 12Q31 40 0 40Q-31 40-29 14Z', '#2FBF98'); F('M-29 14Q-14 6 0 13T29 12Q28 20 14 20Q0 14-14 20Q-26 22-29 14Z', '#9FF7DB'); F('M-10 26a4 4 0 1 0 .1 0M8 28a5.5 5.5 0 1 0 .1 0M0 20a3 3 0 1 0 .1 0M16 22a2.6 2.6 0 1 0 .1 0', '#E6FFF6', 0.95); O('M-9-46L9-46L12-31L-12-31Z', '#C68A52', '#7A4A24', 5); L('M-25 8Q-20-2-10-6', '#FFFFFF', 4.6, 0.95); L('M-10-22Q0-19 10-22', '#C9A24A', 4); },
      cat2() { G(0, 14, 46, '#FFD85A', 0.55); O('M-10-30L10-30L10-14L34 6L24 40L-24 40L-34 6L-10-14Z', '#FFFBE6', '#EBD28A'); F('M-29 8L0 2L29 8L21 36L-21 36Z', '#F0A21C'); F('M-29 8L0 2L0 36L-21 36Z', '#FFD250'); F('M0 2L29 8L10 16Z', '#FFF0A8'); L('M0 2V36M-29 8L0 17L29 8', '#FFF8D8', 2.2, 0.8); O('M-8-46L8-46L13-37L8-29L-8-29L-13-37Z', '#D8F4FF', '#5EA8E0', 5); L('M-12-20H12', '#C98A1E', 5); star(3, 22, 11); },
      fibre() { O('M-42-6Q-34-30 0-24T42-6Q46 8 38 18Q8 6-6 22T-40 20Q-48 6-42-6Z', '#F6E8BE', '#B99A58'); L('M-38 4Q-20-18 4-12T42 4M-38 12Q-18-6 6 0T40 12M-34-8Q-14-26 10-19T36-6', '#8F7236', 2.6, 0.9); O('M-9-30Q2-34 11-28L13 24Q2 30-8 26Z', '#8CB25C', '#4B6E2E', 5); L('M-8-14Q2-18 12-13M-8 0Q2-4 13 1M-8 13Q2 10 13 14', '#2F4A1C', 2.6); L('M-40 20Q-46 32-36 40M-32 24Q-34 34-26 42M38 18Q46 28 38 40', INK, 7); L('M-40 20Q-46 32-36 40M-32 24Q-34 34-26 42M38 18Q46 28 38 40', '#E6D29A', 3.4); },
      polish() { O('M-32-6L32-6L36 34Q0 48-36 34Z', '#D9F2C2', '#6EA84A'); F('M-29 8Q0 16 29 8L32 32Q0 43-32 32Z', '#4E9434'); F('M-26 12Q-10 17-10 17L-12 37Q-24 35-28 31Z', '#B6EC86', 0.85); O('M-37-16L37-16L35-3L-35-3Z', '#C8934E', '#865628', 5); O('M-26-18Q-28-44 14-47Q22-24-6-18Z', '#A6E060', '#3F8A2C', 5); L('M-22-20Q-8-34 10-43M-10-31L-12-39M-2-36L8-35', '#E6FFC0', 2.6); F('M22-30Q31-18 22-13Q13-18 22-30Z', '#DDF8FF'); L('M22-30Q31-18 22-13Q13-18 22-30Z', INK, 3); },
      resin() { G(0, 6, 44, '#FFB84A', 0.4); O('M-6-46Q12-36 16-16Q38-6 36 18Q30 44 0 44Q-34 42-36 16Q-36-8-16-16Q-14-32-6-46Z', '#FFD98A', '#B4600E'); F('M-8-34Q4-28 6-12Q26-2 24 16Q20 34 0 36Q-8 20-22 10Q-22-2-8-8Q-6-22-8-34Z', '#FFF0B8', 0.5); O('M-15 14Q-12-4 4-5Q20-2 20 13Q2 20-15 14Z', '#E07A42', '#9A3E1C', 3.6); F('M-2 16L9 15L8 30Q2 33-3 30Z', '#FFF2D8'); F('M-4 3a3 3 0 1 0 .1 0M8 0a2.6 2.6 0 1 0 .1 0M13 8a2 2 0 1 0 .1 0', '#FFF2D8'); L('M-26 10Q-24-2-14-8', '#FFFFFF', 5.4, 0.95); },
      page() { O('M-32-40Q0-46 30-40L34 34Q28 44 18 38Q-6 34-28 42Q-36 0-32-40Z', '#FFF8E4', '#DCC592'); F('M18 38Q28 44 34 34L33 22Q20 22 18 38Z', '#B8985C'); L('M-20-24H18M-20 24H8M-20 32H2', '#A08654', 3.2); O('M0-16L16 2L0 18L-16 2Z', '#C3A4FF', '#5E3AB8', 4); F('M0-9L4 2L0 11L-4 2Z', '#FFFFFF'); },
    };
    return (cx, id, x, y, s) => {
      const I = ITEMS[id]; if (!I) return; c = cx; const k = I.kind; c.save(); c.translate(x, y); c.scale(s / 50, s / 50); c.lineJoin = 'round'; c.lineCap = 'round';
      if (k === 'gem') gem(I.el, I.grade === 2);
      else if (k === 'part') PART[D.species[I.sp].id]();
      else if (k === 'ref') { O(HEX, '#FFEFB0', '#A86E18', 6); F('M0-41L36-21L36 21L0 41L-36 21L-36-21Z', lin('#4A3F6A', '#241C3A')); G(0, 0, 40, I.c, 0.55); c.save(); c.scale(0.8, 0.8); PART[D.species[I.sp].id](); c.restore(); star(33, -33, 14); }
      else if (k === 'trophy') { O(DISC, '#FFEDA6', '#A0661A', 6); F('M0-41a41 41 0 1 0 .1 0Z', lin('#3C3358', '#1B1530')); G(0, 0, 42, I.c, 0.5); c.save(); c.scale(0.9, 0.9); TROPHY[D.bosses[I.boss].id](); c.restore(); }
      else (ONE[k === 'cat' && I.grade === 2 ? 'cat2' : k] || ONE.stone)();
      c.restore();
    };
  })();
  /*</AF-icons>*/
  const name = id => { const I = ITEMS[id]; if (I) return I.name; const p = typeof id === 'string' && split(id); if (!p) return String(id);
    if (p[0] === 'gem') return typeof GEMS !== 'undefined' && GEMS[p[1]] ? GEMS[p[1]].name : up(p[1]);
    if (p[0] === 'wmat') return typeof WEP_MAT !== 'undefined' && WEP_MAT[p[1]] ? WEP_MAT[p[1]].name : up(p[1]);
    return { fusionStones: 'Fusion Stone', coins: 'Coins', crystals: 'Crystals' }[p[1]] || p[1]; };
  const text = list => list.map(r => (r[1] > 1 ? r[1] + ' × ' : '') + name(r[0])).join(', ');

  return { REFIT: true, CAP, INBOX_MAX, PEND_MAX, ITEMS, ORDER, EL_C, FACET, ofKind, gemOf, partOf, refOf, trophyOf, refChoices, refKey, optsOf,
    eco, have, put, known, capOf, norm, fits, enc, dec, grant, spend, claim, offer, choices, choose, icon, name, text };
})();
