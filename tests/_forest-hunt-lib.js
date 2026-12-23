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
  const packs = AF.sites().map(s => ({ hab: s.ix, d: s.d, state: 'home', leaveAt: 0, evacs: 0, backs: 0, refuge: null }));
  const P = {
    slots, packs, evacCalls: [], resumeCalls: [],
    evacuate(d, o) { P.evacCalls.push({ d, by: o.by, n: o.habs.length, t: R.now() }); },
    resume(d) { P.resumeCalls.push({ d, t: R.now() }); },
    on(name, p) {
      if (name !== 'af:hunt:hold') return;
      const k = packs[p.hab];
      if (p.on) { if (k.state !== 'home') P.bad = `pack ${p.key} told to leave twice`; k.state = 'away'; k.leaveAt = p.t + (p.delay || 0); k.evacs++; k.refuge = p.refuge; }
      else { if (k.state !== 'away') P.bad = `pack ${p.key} told to return without having left`; k.state = 'home'; k.backs++; k.refuge = null; }
    },
    /* the census: every slot counted exactly once, at home or at its refuge, never in a neighbouring district */
    census() { const here = new Array(13).fill(0); let away = 0; for (const s of slots) { if (packs[s.hab].state === 'away') away++; else here[s.d]++; } return { here, away, total: away + here.reduce((a, b) => a + b, 0) }; },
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
function invariants(R, ctx) {
  const H = R.H, S = H.state(), C = H.C, G = R.AF.graph(), out = [], bad = m => out.push(m);
  const act = S.act, ids = new Set(), sps = new Set();
  if (act.length > C.CAP) bad(`cap broken: ${act.length} actors`);
  if (S.slots.length !== C.CAP) bad('slot table is not three');
  for (const a of act) {
    if (ids.has(a.id)) bad(`duplicate actor ${a.id}`); ids.add(a.id);
    if (sps.has(a.sp)) bad(`duplicate species ${a.sp}`); sps.add(a.sp);
    if (S.dead.includes(a.id)) bad(`${a.id} is alive after its death`);
    if (!(a.hp >= 1 && a.hp <= a.max)) bad(`${a.id} hp ${a.hp}/${a.max}`);
    if (S.slots.filter(s => s.a === a.id).length !== 1) bad(`${a.id} is not in exactly one slot`);
    if (!!a.at === !!a.to) bad(`${a.id} must hold an arena or be bound for one, not ${a.at}/${a.to} (${a.st})`);
    if (a.r && !a.to) bad(`${a.id} has a route and no destination`);
    const travelling = a.st === 'fleeing' || a.st === 'yielding' || a.st === 'incoming';
    if (travelling !== !!a.to) bad(`${a.id} state ${a.st} with at ${a.at} to ${a.to}`);
    if ((a.st === 'fleeing' || a.st === 'yielding') && !a.r) bad(`${a.id} is ${a.st} with no route: stranded`);
    if (a.st === 'clashing' !== !!a.cl) bad(`${a.id} ${a.st} cl ${a.cl}`);
    if (a.r) {
      const n = a.r.n; let okRoute = (n[n.length - 1] & 15) === 12 && ((n[n.length - 1] >> 4) + 1) === a.to;
      for (let i = 1; i < n.length; i++) { const e = G.adj[n[i - 1]].find(x => (x.kind === 'walk' || x.kind === 'passage') && (x.a === n[i] || x.b === n[i])); if (!e) okRoute = false; if (i < n.length - 1 && (n[i] & 15) === 12) okRoute = false; }
      if (!okRoute) bad(`${a.id} route is not a legal ground route to the arena of ${a.to}: ${n.join('>')}`);
      if (a.at) bad(`${a.id} is on a route while holding an arena`);
    }
    for (let i = 0; i < 2; i++) if (a.used[i] && a.q[i]) bad(`${a.id} threshold ${i} both spent and queued`);
  }
  for (const s of S.slots) if (s.a && !ids.has(s.a)) bad(`slot holds unknown ${s.a}`);
  /* arenas: one holder, or the two of a contest */
  for (let d = 1; d <= 12; d++) {
    const h = act.filter(a => a.at === d), inb = act.filter(a => a.to === d && !(a.r && a.r.f));     // (a route forced by a test script is the intruder the road's own checks must turn away)
    if (h.length > 2) bad(`three in arena ${d}`);
    if (h.length === 2 && !(S.clash && S.clash.d === d && h.every(a => a.cl === S.clash.id))) bad(`two bosses hold arena ${d} outside a contest`);
    if (inb.length > 1) bad(`arena ${d} promised twice: ${inb.map(a => a.id)}`);
    if (inb.length && h.length && !(h.length === 1 && inb[0].pair === h[0].id)) {
      /* a challenger whose rival has since been locked into a contest is turned away at the gate; until it reaches the gate it is still bound there */
      if (!(inb[0].r && S.clash && S.clash.d === d)) bad(`arena ${d} held by ${h.map(a => a.id)} and promised to ${inb[0].id} without a pairing`);
    }
    if (S.clash && S.clash.exit === d && (h.length || inb.length)) bad(`the contest's way out (${d}) is taken`);
  }
  if (S.clash) { const c = S.clash, A = act.find(a => a.id === c.a), B = act.find(a => a.id === c.b); if (!A || !B || A === B) bad('contest without its two'); else { if (A.at !== c.d || B.at !== c.d) bad('contest participants not in the locked arena'); } if (S.t > c.t0 + C.DISPLAY + C.CLASH_LIMIT + 1) bad('contest ran past its limit'); if (c.exit === c.d) bad('exit is the arena'); }
  /* holds refer to the living; an arena holder holds its sub-area */
  for (const r of S.holds) { for (const t of r[1]) if (!ids.has(t.replace(/~$/, ''))) bad(`hold ${r[0]} by a dead actor ${t}`); if (!r[1].length && !(r[2] > 0)) bad(`hold ${r[0]} has neither holder nor end`); }
  for (const a of act) if (a.at) for (const h of H.subArea(a.at, 'M')) if (!H.held(h)) bad(`${a.id} stands in arena ${a.at} and pack ${h} is not held`);
  if (S.pin && !ids.has(S.pin)) bad('pin on nobody');
  for (const t of S.tr) if (!Array.isArray(t.nodes) || t.nodes.length < 2) bad('broken trail');
  if (R.pop) { if (R.pop.bad) bad(R.pop.bad); const c = R.pop.census(); if (c.total !== 880) bad(`census ${c.total}`); for (let d = 1; d <= 12; d++) if (c.here[d] > R.D.districts[d - 1].pop) bad(`district ${d} counts ${c.here[d]} of ${R.D.districts[d - 1].pop}: somebody was counted next door`); for (const k of R.pop.packs) if ((k.state === 'away') !== H.held(k.hab)) bad(`pack ${k.hab} is ${k.state} but held=${H.held(k.hab)}`); }
  if (out.length && ctx) for (let i = 0; i < out.length; i++) out[i] = ctx + ': ' + out[i];
  return out;
}
module.exports = { load, rig, invariants, deepFreeze, ROOT };
