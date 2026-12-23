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
      const NS = D.counts.sites;
      for (const k in obj(o.due)) { const ix = +k; if (ix === Math.floor(ix) && ix >= 0 && ix < NS && fin(o.due[k]) && o.due[k] > 0) s.due[ix] = Math.floor(o.due[k]); }
      for (const k in obj(o.gen)) { const ix = +k; if (ix === Math.floor(ix) && ix >= 0 && ix < NS) { const n = cnt(o.gen[k], 1e9); if (n) s.gen[ix] = n; } }
      if (Array.isArray(o.inbox)) for (const it of o.inbox.slice(0, INBOX_MAX)) if (it && typeof it.tx === 'string' && TXR.test(it.tx) && typeof it.l === 'string' && it.l.length < 400 && dec(it.l) && noPaid(dec(it.l))) s.inbox.push({ tx: it.tx, l: enc(dec(it.l)), t: cnt(it.t, 9e15) });
      if (Array.isArray(o.pend)) for (const p of o.pend.slice(-PEND_MAX * 2)) if (p && typeof p.tx === 'string' && TXR.test(p.tx) && typeof p.o === 'string' && optsOf(p.o).length && (p.k === 'ref' || p.k === 'boss')) s.pend.push({ tx: p.tx, k: p.k, o: p.o, n: Math.max(1, cnt(p.n, 99)) });
      for (const k in obj(o.gat)) if (/^AF\d\d-G\d$/.test(k) && fin(o.gat[k]) && o.gat[k] > 0) s.gat[k] = Math.floor(o.gat[k]);
      for (const k in obj(o.bon)) { const d = +k, b = o.bon[k]; if (AF.district(d) && b && typeof b === 'object') s.bon[d] = { s: cnt(b.s, NS), a: b.a ? 1 : 0, u: cnt(b.u, 9e15) }; }
      return s;
    },
  });

  /* ---- plain icons (Canvas 2D): a distinct facet shape an element, with its mark; pass 3 brings the finished art ---- */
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
  const poly = (c, P, x, y, s) => { c.beginPath(); P.forEach((p, i) => (i ? c.lineTo(x + p[0] * s, y + p[1] * s) : c.moveTo(x + p[0] * s, y + p[1] * s))); c.closePath(); };
  function icon(c, id, x, y, s) {
    const I = ITEMS[id]; if (!I) return; c.save(); c.lineJoin = 'round'; c.lineWidth = Math.max(1, s * 0.12); c.strokeStyle = '#2A2030';
    if (I.kind === 'gem') { const P = FACET[I.el]; poly(c, P, x, y, s); c.fillStyle = I.c; c.fill(); c.stroke();
      c.globalAlpha = 0.55; c.fillStyle = '#FFFFFF'; poly(c, P.slice(0, Math.max(3, P.length >> 1)), x - s * 0.08, y - s * 0.1, s * 0.45); c.fill(); c.globalAlpha = 1;
      if (I.el === 'thunder') { c.strokeStyle = '#FFF2B0'; c.lineWidth = Math.max(1, s * 0.07); c.beginPath(); c.moveTo(x + s * 0.2, y - s * 0.7); c.lineTo(x - s * 0.05, y - s * 0.1); c.lineTo(x + s * 0.25, y - s * 0.1); c.lineTo(x - s * 0.15, y + s * 0.6); c.moveTo(x - s * 0.05, y - s * 0.1); c.lineTo(x - s * 0.4, y + s * 0.05); c.stroke(); }
      if (I.el === 'light') { c.fillStyle = '#FFE3F2'; poly(c, FACET.light, x, y + s * 0.05, s * 0.3); c.fill(); }
      if (I.grade === 2) { c.fillStyle = '#FFFFFF'; c.strokeStyle = '#2A2030'; c.lineWidth = Math.max(1, s * 0.06); const sx = x + s * 0.72, sy = y - s * 0.72, r = s * 0.3; c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, q = i % 2 ? r * 0.4 : r; c.lineTo(sx + Math.cos(a) * q, sy + Math.sin(a) * q); } c.closePath(); c.fill(); c.stroke(); } }
    else if (I.kind === 'stone') { poly(c, [[-0.8, 0.2], [-0.45, -0.7], [0.4, -0.8], [0.85, -0.05], [0.55, 0.75], [-0.4, 0.8]], x, y, s); c.fillStyle = I.c; c.fill(); c.stroke(); c.strokeStyle = I.d; c.beginPath(); c.moveTo(x - s * 0.45, y - s * 0.7); c.lineTo(x - s * 0.05, y + s * 0.05); c.lineTo(x + s * 0.85, y - s * 0.05); c.moveTo(x - s * 0.05, y + s * 0.05); c.lineTo(x - s * 0.4, y + s * 0.8); c.stroke(); }
    else if (I.kind === 'cat') { c.fillStyle = I.c; c.beginPath(); c.moveTo(x - s * 0.35, y - s * 0.9); c.lineTo(x + s * 0.35, y - s * 0.9); c.lineTo(x + s * 0.3, y - s * 0.25); c.lineTo(x + s * 0.8, y + s * 0.75); c.quadraticCurveTo(x, y + s * 1.05, x - s * 0.8, y + s * 0.75); c.lineTo(x - s * 0.3, y - s * 0.25); c.closePath(); c.fill(); c.stroke(); c.fillStyle = I.d; c.beginPath(); c.arc(x - s * 0.15, y + s * 0.45, s * 0.14, 0, 6.283); c.arc(x + s * 0.25, y + s * 0.25, s * 0.09, 0, 6.283); c.fill(); }
    else if (I.kind === 'fibre') { c.strokeStyle = I.d; c.lineWidth = Math.max(1.5, s * 0.2); for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(x - s * 0.8, y + i * s * 0.35); c.bezierCurveTo(x - s * 0.3, y + i * s * 0.35 - s * 0.5, x + s * 0.3, y + i * s * 0.35 + s * 0.5, x + s * 0.8, y + i * s * 0.35); c.stroke(); } c.strokeStyle = I.c; c.lineWidth = Math.max(1, s * 0.16); c.beginPath(); c.moveTo(x, y - s * 0.8); c.lineTo(x, y + s * 0.8); c.stroke(); }
    else if (I.kind === 'trophy') { c.fillStyle = '#FFE9A0'; c.beginPath(); c.arc(x, y, s * 0.95, 0, 6.283); c.fill(); c.stroke(); c.fillStyle = I.c; poly(c, FACET[I.el] || FACET.earth, x, y, s * 0.6); c.fill(); c.stroke(); }
    else { /* parts, refined parts, polish, resin: a tag in the item's colours (a refined part carries a bright rim) */
      poly(c, [[-0.85, -0.3], [-0.3, -0.85], [0.85, -0.55], [0.6, 0.6], [-0.2, 0.9], [-0.9, 0.4]], x, y, s); c.fillStyle = I.c; c.fill(); if (I.kind === 'ref') { c.strokeStyle = '#FFF6D0'; c.lineWidth = Math.max(1.5, s * 0.2); c.stroke(); c.strokeStyle = '#2A2030'; c.lineWidth = Math.max(1, s * 0.08); }
      c.stroke(); c.strokeStyle = I.d; c.lineWidth = Math.max(1, s * 0.12); c.beginPath(); c.moveTo(x - s * 0.5, y + s * 0.3); c.lineTo(x + s * 0.45, y - s * 0.3); c.stroke(); }
    c.restore();
  }
  const name = id => { const I = ITEMS[id]; if (I) return I.name; const p = typeof id === 'string' && split(id); if (!p) return String(id);
    if (p[0] === 'gem') return typeof GEMS !== 'undefined' && GEMS[p[1]] ? GEMS[p[1]].name : up(p[1]);
    if (p[0] === 'wmat') return typeof WEP_MAT !== 'undefined' && WEP_MAT[p[1]] ? WEP_MAT[p[1]].name : up(p[1]);
    return { fusionStones: 'Fusion Stone', coins: 'Coins', crystals: 'Crystals' }[p[1]] || p[1]; };
  const text = list => list.map(r => (r[1] > 1 ? r[1] + ' × ' : '') + name(r[0])).join(', ');

  return { REFIT: true, CAP, INBOX_MAX, PEND_MAX, ITEMS, ORDER, EL_C, FACET, ofKind, gemOf, partOf, refOf, trophyOf, refChoices, refKey, optsOf,
    eco, have, put, known, capOf, norm, fits, enc, dec, grant, spend, claim, offer, choices, choose, icon, name, text };
})();
