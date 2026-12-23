// (AF-hunt) Ancient Forest: what the hunt director's node tests share. No browser: the director (src/js/30h-forest-hunt.js) and
// the trail data (30h2) are pure, so the tests run the very code the game runs, on the generated survey (30a) and the core (30b).
//   load()            one fresh copy of the four files, evaluated the way the build does (one strict function scope)
//   rig(o)            a forest with a clock the test owns, the event log, a stub population (W3's side of the evacuation
//                     contract: 880 slots, home / away, timers and HP) and stub bodies (W4's side of the body seam)
//   invariants(R)     everything that must be true at every moment (the long simulation calls it every tick)
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..'), rd = f => fs.readFileSync(path.join(ROOT, 'src/js', f), 'utf8');
const FILES = ['30a-forest-data.js', '30b-forest-core.js', '30h-forest-hunt.js', '30h2-forest-trails.js'];
let SRC = null;
function load(extra) {
  if (!SRC) SRC = `(() => { 'use strict';\n${FILES.map(rd).join('\n')}\nreturn { AF, AF_DATA, AF_HUNT, AF_TRAILS }; })()`;
  return vm.runInNewContext(SRC, Object.assign({ console }, extra || {}), { filename: 'forest-hunt-bundle.js' });
}
const deepFreeze = o => { if (o && typeof o === 'object' && !Object.isFrozen(o)) { Object.freeze(o); for (const k of Object.keys(o)) deepFreeze(o[k]); } return o; };

/* W3's side, as a stub: slot records and packs that obey the director's holds and nothing else */
function stubPop(L, R) {
  const AF = L.AF, slots = AF.slots().map(s => ({ ix: s.ix, hab: s.hab.ix, d: s.d, alive: true, hp: 1, dueAt: 0, gen: 0 }));
  const packs = AF.sites().map(s => ({ hab: s.ix, d: s.d, n: s.hab.slots.length, state: 'home', leaveAt: 0, evacs: 0, backs: 0, refuge: null }));
  const here = new Array(13).fill(0); let away = 0; for (const k of packs) here[k.d] += k.n;
  const P = {
    slots, packs, evacCalls: [], resumeCalls: [],
    evacuate(d, o) { P.evacCalls.push({ d, by: o.by, n: o.habs.length, t: R.now() }); },
    resume(d) { P.resumeCalls.push({ d, t: R.now() }); },
    on(name, p) {
      if (name !== 'af:hunt:hold') return;
      const k = packs[p.hab];
      if (p.on) { if (k.state !== 'home') P.bad = `pack ${p.key} told to leave twice`; else { here[k.d] -= k.n; away += k.n; } k.state = 'away'; k.leaveAt = p.t + (p.delay || 0); k.evacs++; k.refuge = p.refuge; }
      else { if (k.state !== 'away') P.bad = `pack ${p.key} told to return without having left`; else { here[k.d] += k.n; away -= k.n; } k.state = 'home'; k.backs++; k.refuge = null; }
    },
    /* the census: every slot counted exactly once, at home or at its refuge, never in a neighbouring district */
    census() { const h2 = new Array(13).fill(0); let a2 = 0; for (const s of slots) { if (packs[s.hab].state === 'away') a2++; else h2[s.d]++; } return { here: h2, away: a2, total: a2 + h2.reduce((a, b) => a + b, 0) }; },
    /* the same, kept as the holds come and go (what the every-tick check reads; census() is the slow recount) */
    quick() { let t = away; for (let d = 1; d <= 12; d++) t += here[d]; return { here, away, total: t }; },
    where(sp) { const out = []; for (const k of packs) if (k.state === 'home' && L.AF_DATA.districts[k.d - 1].habitats.find(h => h.ix === k.hab).sp === sp && !out.includes(k.d)) out.push(k.d); return out; },
    bad: null,
  };
  return P;
}
/* W4's side, as a stub: which actors have a body, and what a body reports */
function stubBodies(L, R) {
  const B = { on: new Set(), all: false, casts: [], retired: [], auto: null,
    live: id => B.all || B.on.has(id),
    rival(att, vic, mv, key) { B.casts.push({ att, vic, mv, key, t: R.now() }); return true; },
    pickMove: () => -1,
    retire(id) { B.retired.push(id); } };
  return B;
}
function rig(o) {
  o = o || {}; const L = o.L || load(); let now = o.t0 != null ? o.t0 : 1000;
  const R = { L, AF: L.AF, D: L.AF_DATA, log: [], counts: {}, now: () => now, listeners: [] };
  if (o.freeze !== false) { deepFreeze(L.AF_DATA); const G = L.AF.graph(); for (const n of G.nodes) Object.freeze(n); for (const e of G.edges) Object.freeze(e); }
  R.pop = o.pop === false ? null : stubPop(L, R); R.bodies = o.bodies === false ? null : stubBodies(L, R);
  const emit = (n, p) => { R.counts[n] = (R.counts[n] || 0) + 1; if (R.keep !== false) R.log.push([n, p]); if (R.pop) R.pop.on(n, p); for (const f of R.listeners) f(n, p); return 1; };
  const mk = state => L.AF_HUNT.create(Object.assign({ state, now: () => now, emit, stats: o.stats || (() => 1000), bodies: o.liveBodies ? R.bodies : (o.bodies === true ? R.bodies : null), pop: R.pop, geo: o.geo || null }, o.opts || {}));
  R.H = mk(o.state);
  R.set = t => { now = t; }; R.at = t => { now = t; return R.H.tick(); };
  /* run the clock forward in steps, ticking the director at each; `each` may act on the way */
  R.run = (ms, step, each) => { const end = now + ms; step = step || 250; while (now < end) { now = Math.min(end, now + step); R.H.tick(); if (each) each(now); } };
  /* run until an event of this name has been logged (or give up) */
  R.until = (name, maxMs, step, pred) => { const from = R.log.length, end = now + (maxMs || 600000); step = step || 100; while (now < end) { now += step; R.H.tick(); for (let i = from; i < R.log.length; i++) if (R.log[i][0] === name && (!pred || pred(R.log[i][1]))) return R.log[i][1]; } return null; };
  /* save -> text -> a new director (what a reload is) */
  R.reload = () => { const text = JSON.stringify(R.H.state()); R.H = mk(JSON.parse(text)); return text; };
  R.events = name => R.log.filter(e => e[0] === name).map(e => e[1]);
  R.id = sp => { const i = typeof sp === 'number' ? sp : R.D.bosses.findIndex(b => b.id === sp), a = R.H.roster().find(x => x.sp === i); return a ? a.id : null; };
  R.pad = (d, k) => R.AF.pad(d, k);
  return R;
}

/* ---- what must hold at every moment ---- */
function invariants(R, ctx, light) {
  const H = R.H, S = H.state(), C = H.C, T = R.L.AF_HUNT.topo(), out = [], bad = m => out.push(m), act = S.act;
  if (act.length > C.CAP) bad(`cap broken: ${act.length} actors`);
  if (S.slots.length !== C.CAP) bad('slot table is not three');
  const hold = new Array(13).fill(0), inb = new Array(13).fill(0);
  for (let i = 0; i < act.length; i++) {
    const a = act[i];
    for (let j = 0; j < i; j++) { if (act[j].id === a.id) bad(`duplicate actor ${a.id}`); if (act[j].sp === a.sp) bad(`duplicate species ${a.sp}`); }
    if (S.dead.includes(a.id)) bad(`${a.id} is alive after its death`);
    if (!(a.hp >= 1 && a.hp <= a.max)) bad(`${a.id} hp ${a.hp}/${a.max}`);
    let slots = 0; for (const s of S.slots) if (s.a === a.id) slots++; if (slots !== 1) bad(`${a.id} is not in exactly one slot`);
    if (!!a.at === !!a.to) bad(`${a.id} must hold an arena or be bound for one, not ${a.at}/${a.to} (${a.st})`);
    if (a.r && !a.to) bad(`${a.id} has a route and no destination`);
    const travelling = a.st === 'fleeing' || a.st === 'yielding' || a.st === 'incoming';
    if (travelling !== !!a.to) bad(`${a.id} state ${a.st} with at ${a.at} to ${a.to}`);
    if ((a.st === 'fleeing' || a.st === 'yielding') && !a.r) bad(`${a.id} is ${a.st} with no route: stranded`);
    if ((a.st === 'clashing') !== !!a.cl) bad(`${a.id} ${a.st} cl ${a.cl}`);
    if (a.r) {
      /* every boss on the road has a legal route: pads joined by walk links and passages, no arena but the last, which is its reserved one */
      const n = a.r.n, last = n.length - 1; let okRoute = (n[last] & 15) === 12 && ((n[last] >> 4) + 1) === a.to;
      for (let k = 1; k <= last && okRoute; k++) { if (!T.edge(n[k - 1], n[k])) okRoute = false; if (k < last && (n[k] & 15) === 12) okRoute = false; }
      if (!okRoute) bad(`${a.id} route is not a legal ground route to the arena of ${a.to}: ${n.join('>')}`);
      if (a.at) bad(`${a.id} is on a route while holding an arena`);
    }
    for (let k = 0; k < 2; k++) if (a.used[k] && a.q[k]) bad(`${a.id} threshold ${k} both spent and queued`);
    if (a.at) { hold[a.at]++; for (const h of T.sub[(a.at - 1) * 16 + 12]) if (!H.held(h)) bad(`${a.id} stands in arena ${a.at} and pack ${h} is not held`); }
    if (a.to && !(a.r && a.r.f)) inb[a.to]++;       // (a route forced by a test script is the intruder the road's own checks must turn away)
  }
  for (const s of S.slots) if (s.a && !act.some(a => a.id === s.a)) bad(`slot holds unknown ${s.a}`);
  /* arenas: one holder, or the two of a contest; one promise an arena; reservations balanced */
  const c = S.clash;
  for (let d = 1; d <= 12; d++) {
    if (hold[d] > 2) bad(`three in arena ${d}`);
    if (hold[d] === 2 && !(c && c.d === d && act.filter(a => a.at === d).every(a => a.cl === c.id))) bad(`two bosses hold arena ${d} outside a contest`);
    if (inb[d] > 1) bad(`arena ${d} promised twice`);
    if (inb[d] && hold[d]) { const h = act.filter(a => a.at === d), x = act.find(a => a.to === d && !(a.r && a.r.f));
      /* a challenger whose rival has meanwhile been locked into a contest is turned away at its gate; until then it is still bound there */
      if (!(h.length === 1 && x.pair === h[0].id) && !(x.r && c && c.d === d)) bad(`arena ${d} held by ${h.map(a => a.id)} and promised to ${x.id} without a pairing`); }
    if (c && c.exit === d && (hold[d] || inb[d])) bad(`the contest's way out (${d}) is taken`);
  }
  if (c) { const A = act.find(a => a.id === c.a), B = act.find(a => a.id === c.b); if (!A || !B || A === B) bad('contest without its two'); else if (A.at !== c.d || B.at !== c.d) bad('contest participants not in the locked arena'); if (S.t > c.t0 + C.DISPLAY + C.CLASH_LIMIT + 1) bad('contest ran past its limit'); if (c.exit === c.d) bad('exit is the arena'); }
  for (const a of act) { if (a.pair) { const b = act.find(x => x.id === a.pair); if (!b) bad(`${a.id} paired with nobody`); } if (a.cl && !(c && c.id === a.cl)) bad(`${a.id} in a contest that is not there`); }
  /* holds refer to the living */
  for (const r of S.holds) { const hd = T.habs[r[0]].d, hn = T.habs[r[0]].node;
    for (const t of r[1]) { const tr = t.endsWith('~'), id = tr ? t.slice(0, -1) : t, a = act.find(x => x.id === id); if (!a) { bad(`hold ${r[0]} by a dead actor ${t}`); continue; }
      /* an arena tag: its boss stands in that district's arena, or has been announced to it (or still stands in the one it is about to leave); a road tag: that pad is on its route */
      if (!tr && !(a.at === hd || (a.to === hd && a.sig) || (a.r && !a.r.s0 && a.r.o === hd))) bad(`${id} holds pack ${r[0]} of district ${hd} away but is neither in nor announced to that arena`);
      if (tr && !(a.r && a.r.n.includes(hn))) bad(`${id} keeps pack ${r[0]} off a road it is not on`); }
    if (!r[1].length && !(r[2] > 0)) bad(`hold ${r[0]} has neither holder nor end`); }
  if (S.pin && !act.some(a => a.id === S.pin)) bad('pin on nobody');
  for (const t of S.tr) if (!Array.isArray(t.nodes) || t.nodes.length < 2) bad('broken trail');
  if (R.pop) {
    if (R.pop.bad) bad(R.pop.bad);
    const q = light ? R.pop.quick() : R.pop.census(); if (q.total !== 880) bad(`census ${q.total}`);
    for (let d = 1; d <= 12; d++) if (q.here[d] > R.D.districts[d - 1].pop) bad(`district ${d} counts ${q.here[d]} of ${R.D.districts[d - 1].pop}: somebody was counted next door`);
    if (!light) for (const k of R.pop.packs) if ((k.state === 'away') !== H.held(k.hab)) bad(`pack ${k.hab} is ${k.state} but held=${H.held(k.hab)}`);
  }
  if (out.length && ctx) for (let i = 0; i < out.length; i++) out[i] = ctx + ': ' + out[i];
  return out;
}

/* ---- the long simulation's two halves: a watcher that checks what only history can show, and a scripted player ---- */
const mulberry = seed => { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const fnv = (h, str) => { for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
function watch(R) {
  const H = () => R.H, C = R.H.C, W = { bad: [], hash: 0x811c9dc5, events: 0, n: {}, kills: 0, clashes: 0, flights: 0, spawns: [], maxSave: 0, crossings: 0 };
  const bad = m => { if (W.bad.length < 20) W.bad.push(`t=${Math.round(R.now())} ${m}`); };
  const cur = {}, hpLast = {}, hpMax = {}, dead = new Set(), rks = new Set(), spent = new Set(), lastPos = {}, due = [], arrive = {}, fleeN = {};
  let clash = null, lastT = R.now(), ticks = 0;
  R.listeners.push((name, p) => {
    W.events++; W.hash = fnv(W.hash, name + '|' + JSON.stringify(p)); const k = name.slice(8); W.n[k] = (W.n[k] || 0) + 1; const id = p.id;
    if (id && dead.has(id)) bad(`${name} for the dead ${id}`);
    if (p.other && dead.has(p.other) && k !== 'clash:end') bad(`${name} names the dead ${p.other}`);
    switch (k) {
      case 'spawn': if (cur[id] != null) bad(`${id} spawned twice`); cur[id] = p.d; hpLast[id] = p.hp; hpMax[id] = p.hpMax; W.spawns.push(p.sp);
        if (due.length) { due.sort((a, b) => a - b); if (p.t < due[0] - 1e-6) bad(`${id} spawned before a replacement was due`); due.shift(); } else if (W.spawns.length > 3) bad(`${id} spawned with no slot owed`); break;
      case 'cross': if (cur[id] !== p.from) bad(`${id} crossed from ${p.from} but stood in ${cur[id]}: occupancy changed other than once a seam`); if (p.from === p.to) bad('a crossing to the same district'); cur[id] = p.to; W.crossings++; break;
      case 'hit': if (p.hp > hpLast[id]) bad(`${id} hp rose ${hpLast[id]} -> ${p.hp}`); if (p.was !== hpLast[id]) bad(`${id} hp changed unseen: ${hpLast[id]} -> ${p.was}`); hpLast[id] = p.hp; break;
      case 'rescale': hpLast[id] = p.hp; hpMax[id] = p.hpMax; break;                       // the one recorded cause for HP to change otherwise
      case 'threshold': { const q = id + ':' + p.th; if (spent.has(q)) bad(`threshold ${q} spent twice`); spent.add(q); break; }
      case 'flee': W.flights++; fleeN[id] = (fleeN[id] || 0) + 1; if (!p.th.length) bad(`${id} fled for no gate`); if (fleeN[id] > 2) bad(`${id} fled a third time`); if (p.hp !== hpLast[id]) bad('flight changed HP'); break;
      case 'dead': if (dead.has(id)) bad(`${id} died twice`); if (!p.reward || rks.has(p.rk)) bad(`reward ${p.rk} not single`); rks.add(p.rk); W.kills++; if (p.replaceAt - p.t < C.REPLACE[0] || p.replaceAt - p.t > C.REPLACE[1]) bad('replacement outside 120-180 s'); due.push(p.replaceAt); break;
      case 'arrive': arrive[id] = p; if (Math.abs(p.at - p.t - 5000) > 1e-6) bad(`${id} announced ${(p.at - p.t)} ms ahead`); break;
      case 'enter': if (!arrive[id] || p.t < arrive[id].t + 5000 - 1e-6 || arrive[id].to !== p.to) bad(`${id} entered ${p.to} without its 5 s signal`); arrive[id] = null; break;
      case 'clash:start': if (clash) bad('two contests at once'); clash = { id: p.clash, t: p.t, keys: new Set(), a: p.id, b: p.other }; W.clashes++; if (!arrive[id] || p.t < arrive[id].t + 5000 - 1e-6) bad('challenger entered without its signal'); arrive[id] = null; break;
      case 'clash:exchange': if (!clash || clash.id !== p.clash) { bad('exchange outside its contest'); break; } if (clash.keys.has(p.key)) bad(`cast ${p.key} resolved twice`); clash.keys.add(p.key);
        if (p.dmg > C.RIVAL_CAP * hpMax[p.other] + 1e-9 || p.hp < 1 || p.was - p.hp !== p.dmg) bad(`rival damage ${p.dmg} on ${p.other} (hp ${p.hp})`); if (p.was !== hpLast[p.other]) bad('rival blow on a stale HP'); hpLast[p.other] = p.hp; break;
      case 'clash:end': if (!clash || clash.id !== p.clash) bad('end of an unknown contest'); else { if (p.t - clash.t > C.DISPLAY + C.CLASH_LIMIT + 1e-6) bad('contest over its limit'); if (clash.keys.size > 6) bad('more than six casts'); clash.end = p; } if (p.how === 'kill') clash = null; break;
      case 'yield': if (!clash || !clash.end || clash.end.loser !== id || clash.end.t !== p.t) bad('a yield without its contest'); clash = null; break;
      case 'stranded': bad(`${id} stranded`); break;
    }
    if (k === 'dead') dead.add(id);
  });
  W.tick = dt => {
    ticks++; const S = R.H.state(), t = R.now();
    if (clash && clash.end && clash.end.how !== 'kill') bad('a contest ended with nobody yielding');
    for (const a of S.act) {
      if (cur[a.id] !== a.d) bad(`${a.id} is in ${a.d} but its crossings say ${cur[a.id]}`);
      if (a.hp !== hpLast[a.id]) bad(`${a.id} hp ${a.hp} with no event (last ${hpLast[a.id]})`);
      const p = R.H.pos(a.id), q = lastPos[a.id];
      if (q && dt <= 120 && t - lastT === dt) { const mv = Math.hypot(p.x - q.x, p.y - q.y); if (mv > C.PET_V * C.FLEE_K * dt / 1000 * 1.002 + 1e-6) bad(`${a.id} moved ${mv.toFixed(3)} tiles in ${dt} ms: a teleport`); }
      lastPos[a.id] = p;
    }
    lastT = t;
    const b = invariants(R, null, ticks % 16 !== 0); if (b.length) bad(b[0]);       // every tick; the pack-by-pack recount of the stub population every 16th
    if (ticks % 64 === 0) { const text = JSON.stringify(S); if (text.length > W.maxSave) W.maxSave = text.length; if (JSON.stringify(R.L.AF_HUNT.clean(JSON.parse(text))) !== text) bad('the save does not survive clean() unchanged'); for (const z of R.D.bosses) if (!z.homes.some(d => R.H.free(d))) bad(`${z.id} has no free home`); }
  };
  return W;
}
/* a player made of dice: hunts a boss for a while (hits small and huge, staggers, loses and finds it, reads prints), idles at
   the tent, goes away for minutes, pins, lures, levels up, saves and reloads. `o.reload === false` draws the same dice but
   never reloads: the two runs must then be the same forest. */
function drive(seed, o) {
  o = o || {}; let level = 0;
  /* four players by turns: 0 the hunter, 1 the gentle one (long chases, no killing blow), 2 the one who is mostly elsewhere, 3 the brawler with bodies that report the contests' blows */
  const prof = o.profile != null ? o.profile : seed % 4, live = o.live != null ? !!o.live : prof === 3, huntEvery = [30000, 30000, 240000, 20000][prof], rateK = [1, 0.25, 0.5, 1.2][prof], lethal = prof === 0 || prof === 3, awayP = [0.0004, 0.0004, 0.002, 0.0003][prof];
  const R = rig({ L: o.L, t0: 1000, stats: () => 800 + 50 * level, liveBodies: live }); R.keep = !!o.keep; if (live) R.bodies.all = true; R.profile = prof;
  const W = o.watch === false ? { bad: [], tick() {}, n: {} } : watch(R), rng = mulberry((seed * 2654435761) >>> 0), tent = R.AF.pad(1, 'P'), P = { mode: 'idle', target: null, until: 0, rate: 0.1, last: null };
  R.W = W; R.reloads = 0; R.steps = 0;
  R.H.enter({ d: 1, seed }); const end = R.now() + (o.hours || 1) * 3600000;
  const lookNow = () => R.H.look(P.last);
  while (R.now() < end) {
    let dt = P.mode === 'hunt' ? 16 + Math.floor(rng() * 90) : 150 + Math.floor(rng() * 700);
    if (rng() < awayP) { dt = 30000 + Math.floor(rng() * 900000); P.mode = 'idle'; P.target = null; P.last = null; lookNow(); }      // away for half a minute to a quarter of an hour
    R.set(R.now() + dt); R.H.tick(); R.steps++;
    if (live) while (R.bodies.casts.length) { const c = R.bodies.casts.shift(), q = rng(); if (q < 0.85) R.H.exchange(c.key, { landed: rng() < 0.6, dmg: Math.round(rng() * 80), stagger: rng() < 0.3 }); }   // (15%: the body says nothing)
    /* a save point: o.reload === false passes it by (drawing the same dice); o.reloadPick = j reloads at the j-th only */
    if (rng() < (o.reloadP || 0.0015)) { R.points = (R.points || 0) + 1; if (o.onPoint) o.onPoint(R, R.points); if (o.reloadPick != null ? o.reloadPick === R.points : o.reload !== false) { if (o.beforeReload) o.beforeReload(R); R.reload(); R.reloads++; if (o.afterReload) o.afterReload(R); } lookNow(); }
    const now = R.now();
    if (P.mode === 'idle') {
      P.last = { d: 1, x: tent.x, y: tent.y, fl: 0 }; if (rng() < 0.1) lookNow();
      if (rng() < dt / huntEvery) { const ro = R.H.state().act; if (ro.length) { P.target = ro[Math.floor(rng() * ro.length)].id; P.mode = 'hunt'; P.until = now + 15000 + rng() * 200000; P.rate = (0.02 + rng() * rng() * 0.5) * rateK; } }
    } else {
      const a = R.H.actor(P.target);
      if (!a || now > P.until) { P.mode = 'idle'; P.target = null; }
      else {
        const p = R.H.pos(a.id), near = rng() < 0.85; P.last = { d: a.d, x: p.x + (near ? 3 : 15), y: p.y, fl: p.fl }; lookNow();
        if (near) { const q = rng();
          if (q < P.rate * dt / 100) { const z = rng(), dmg = z < 0.8 ? 2 + rng() * 30 : z < 0.97 ? 60 + rng() * 300 : z < 0.995 || !lethal ? 400 + rng() * 500 : 5000; R.H.damage(a.id, Math.round(dmg)); }
          else if (q < P.rate * dt / 100 + 0.01) R.H.stagger(a.id, { by: rng() < 0.9 ? 'player' : 'trap' });
          else if (q > 0.97) R.H.contact(a.id);
          if (a.clash && rng() < 0.05) { const c = R.H.clash(), other = c && (c.a === a.id ? c.b : c.a); if (other) { if (rng() < 0.5) R.H.stagger(other, { by: 'player' }); else R.H.damage(other, Math.round(5 + rng() * 200)); } }
        } else if (rng() < 0.1) { const tr = R.H.trail(a.id); if (tr.last) R.H.examine({ x: tr.last.x, y: tr.last.y, fl: tr.last.fl }); }
      }
    }
    const m = rng();
    if (m < 0.0006) { const ro = R.H.state().act; R.H.pin(ro.length && rng() < 0.7 ? ro[Math.floor(rng() * ro.length)].id : null); }
    else if (m < 0.001) R.H.lure(Math.floor(rng() * 8) - 1, rng() < 0.5 ? 'pin' : 'lure');
    else if (m < 0.0013) { level = Math.floor(rng() * 9); R.H.rescale(); }
    else if (m < 0.0016) { const ro = R.H.state().act; if (ro.length) R.H.status(ro[0].id, { burn: Math.round(rng() * 9), chill: 1 }); }
    W.tick(dt); if (o.each) o.each(R, dt);
    if (W.bad.length && o.stopOnBad !== false) break;
  }
  return R;
}
module.exports = { load, rig, invariants, deepFreeze, watch, drive, mulberry, fnv, ROOT };
