// (AF-int) Ancient Forest: EVERY forest module together, the real ones, in node (no stand-in for any stream's module; the engine is
// the stand-in of _forest-pop-lib.js). usage: node tests/_forest-seams.js   (V=1: every line)
//   A  what the stage module is made of: who answers each engine hook; what may roam in this build
//   B  a pack's kill (W3) paid once by the economy (W6): own tx, both events, a reload, a stale body
//   C  a mini-boss killed through the engine's hook (W4), the director (W5) and the economy: trophy, catalysts, choice, once
//   D  a trap (W2) on the pet and on a mini-boss: the snare holds, the boss staggers once and resists 20 s
//   E  Mine through W7's finished button: double press, a second key while mining, death in the strikes, a save in the middle,
//      a full bag into the inbox and out again
//   F  the reproducible hunt with packs, trail, examining, map marks, camps: 01 -> Lily Beck -> 05, the clash, the loser to 04 F
//   G  leaving: every listener, body and offer gone, twenty times; a save from before the forest
const fs = require('fs'), path = require('path'), { world, ROOT } = Object.assign({ ROOT: path.resolve(__dirname, '..') }, require('./_forest-pop-lib'));
const FILES = fs.readdirSync(path.join(ROOT, 'src/js')).filter(f => /^30.*\.js$/.test(f)).sort();
let n = 0, bad = 0; const ok = (c, s) => { n++; if (!c) { bad++; console.log('FAIL ' + s); } else if (process.env.V) console.log('ok   ' + s); return !!c; };
const J = JSON.stringify, hyp = Math.hypot;
/* (boss2) which species have a file, how many roam at once, and where each may stand: read from the bosses' own files, so that a new one opens itself here too */
const DEFS = require('./_forest-boss-lib').load(false).AF_BOSS.DEFS, ROAM = Math.min(3, Object.keys(DEFS).length), may = (T, key, d) => { const q = DEFS[key]; return !!q && (T.pop.C.BEASTS.includes(d) || q.roam === true || !!(q.roam && q.roam.includes(d))); };
const EXTRA = { setTimeout, clearTimeout, setInterval, clearInterval, saveLocalNow() {}, Store: { touch() {} }, esc: s => String(s), ICON: {}, partyPets: () => [] };
function open(o) {
  o = o || {}; const log = [], banners = [];
  const E = world(Object.assign({ files: FILES, seed: o.seed || 5, extra: EXTRA, levels: o.levels || [12],
    tune(X, XA, E, q) {
      Object.assign(X, { banner: (a, b) => banners.push(a + ' | ' + (b || '')), drop() {}, jumpAir: () => false, breakable: b => Object.assign(b, { broken: false }), propBody() {}, vehOn: () => false, ST: () => E.party[0].ST, toWorld: (x, y) => [(x - 195) / 47 + E.cam.x, (y - 422) / 47 + E.cam.y], push() {}, flash() {},
        makeBoss: (k, b) => ({ type: 'boss', boss: k.id, bk: k, lesser: true, mini: true, bname: b.name, x: 0, y: 0, r: k.r, hp: 1000, maxhp: 1000, dmg: 1, xp: 1, spd: k.spd, stun: 0, freeze: 0, chill: 0, atkCd: 0, ph: 0, cd: 0, t: 0, flash: 0, dead: false, aggro: false }), takeLoot: () => ({ coins: 0, gems: [], accs: [], mats: [], kills: 0 }) });
      Object.assign(E.me, { ax: 1, ay: 0, face: 1, hurtT: 9, vx: 0, vy: 0, z: 0 }); for (const s of ['note', 'chime', 'dig', 'crack', 'pop', 'wrong', 'boop', 'fanfare', 'sparkle', 'whoosh', 'thud', 'hum', 'yum']) X.sfx[s] = () => {};
      for (const k of ['af:pop:dead', 'af:kill', 'af:grant', 'af:mine:start', 'af:mine:done', 'af:mine:cancel', 'af:hunt:flee', 'af:hunt:cross', 'af:hunt:clash:start', 'af:hunt:clash:end', 'af:hunt:clash:exchange', 'af:hunt:clash:score', 'af:hunt:yield', 'af:hunt:enter', 'af:hunt:dead', 'af:hunt:arrive', 'af:evac:start', 'af:evac:done', 'af:evac:back', 'af:boss:stagger', 'af:trap:hit', 'af:trap:warn', 'af:trap:fire', 'af:hunt:rediscover', 'af:hunt:spawn']) E.AF.on(k, e => log.push([k, Object.assign({}, e), E.g.t]));
    } }, o));
  const A = E.AF, made = E.FR.made; if (o.load) { E.setClock(E.clock() + o.load); E.run(0.5); } const early = made.hunt.roster().length; A.game.begin();
  return Object.assign(E, { early, AF: A, made, log, banners, ev: k => log.filter(q => q[0] === k).map(q => q[1]), eco: () => E.st.af.eco, hunt: made.hunt, econ: made.economy,
    run2: (s, f) => E.run(s, i => { E.me.hurtT += 1 / 60; return f ? f(i) : true; }), save: () => J(E.st.af), leave: () => A.game.close() });
}
const at = (T, o, dx, dy) => { T.goto(o.x + (dx || 0), o.y + (dy || 0), o.z); };

/* ---------- A ---------- */
{ const T = open(), L = T.AF.game.live(), took = L.took;
  ok(J(['world', 'traverse', 'pop', 'species', 'bosses', 'hunt', 'economy', 'map', 'camp', 'audio'].filter(k => !T.made[k])) === '[]', 'all ten modules are made together: ' + Object.keys(T.made).join(' '));
  ok(took.idle === 'trials' && took.onKill === 'trials' /* (30t3: the challenges' beasts, the rest handed on to pop) */ && took.boss === 'bosses' && took.drawBoss === 'bosses' && took.mini === 'map' && took.matLv === 'pop' && took.block === 'world' && took.canHit === 'world', 'each engine hook has the right module behind it');
  const r = T.hunt.roster(); ok(r.length === ROAM && r.every(a => may(T, a.key, a.to || a.d) && (a.to || a.d) !== 1), 'only what has a body roams, and only where packs live: ' + r.map(a => a.key + '@' + (a.to || a.d)));
  const seen = new Set(); let out = 0, dup = 0; for (let i = 0; i < 2400; i++) { T.setClock(T.clock() + 1500); T.hunt.tick(); const q = T.hunt.roster(); for (const a of q) seen.add(a.key); if (q.some(a => !may(T, a.key, a.at || a.to || a.d))) out++; if (new Set(q.map(a => a.key)).size !== q.length || q.length > ROAM) dup++; }
  ok(out === 0 && dup === 0, 'an hour of roaming: never where it may not stand, never a double'); console.log('  seen roaming in that hour: ' + Array.from(seen).join(' '));
  T.leave(); }

/* ---------- B ---------- */
{ const T = open(), P = T.pop, h = P.packs().find(p => p.d === 1 && p.live && p.sp === 0), hab = h.hab; T.hunt.force({ place: [{ sp: 'nacrecoil', d: 4 }] });
  at(T, { x: h.x, y: h.y, z: h.z }, 0, 6); T.run2(1); const m = P.bodies().find(b => b.af.hab === hab && !b.af.calf); ok(!!m, 'a pack in reach has bodies');
  const slot = m.af.slot, gen = P.slot(slot).gen, inv0 = J(T.eco().inv); T.X.hitMon(m, 1e9, { afAny: true }); T.run2(0.1);
  const tx = 'pk' + slot + 'g' + gen, g1 = T.ev('af:grant'); ok(g1.length === 1 && g1[0].tx === tx && T.eco().inv.af_part_brinebuck >= 1 && T.eco().inv.af_fibre === 1 && inv0 === '{}', 'the kill is paid once under the slot\'s own id: ' + tx + ' ' + J(T.eco().inv));
  ok(P.slot(slot).state === 'dead', 'the slot waits for its refill');
  const inv = J(T.eco().inv); m.dead = false; m.hp = 1; T.killMon(m, false); T.AF.emit('af:kill', T.ev('af:pop:dead')[0]); ok(J(T.eco().inv) === inv, 'the same body again, and the same event again: nothing');
  const sv = JSON.parse(T.save()); T.leave();
  const R = open({ save: sv }); ok(R.pop.slot(slot).state === 'dead' && J(R.eco().inv) === inv, 'a reload keeps the defeat and the parts'); R.AF.emit('af:pop:dead', T.ev('af:pop:dead')[0]); ok(J(R.eco().inv) === inv, 'the event replayed after the reload pays nothing'); R.leave(); }

/* ---------- C ---------- */
/* (boss2: all three slots held, as in play. With four species to draw from, a slot left empty here could bring Thornwake itself back early) */
{ const T = open(), H = T.hunt, id = H.force({ seed: 3, place: [{ sp: 'thornwake', d: 1 }, { sp: 'nacrecoil', d: 5 }, { sp: 'raku', d: 10 }] }).ids[0], M = T.AF.pad(1, 'M'); at(T, M, 5); T.me.hp = 1e9; T.run2(1.5); const B = T.made.bosses, m = B.body(id); ok(!!m && T.mons.includes(m), 'Thornwake stands in the Shell Ring');
  const xp0 = T.g.xp; T.X.hitMon(m, m.hp + 5, {}); T.run2(0.2); const d = T.ev('af:hunt:dead')[0], rk = d && d.rk;
  ok(d && d.reward === true && T.AF.tx.seen(rk) && T.eco().inv.af_trophy_thornwake === 1 && T.eco().inv.af_cat === 3 && T.econ.choices().length === 1 && T.econ.choices()[0].n === 4, 'a real kill: the trophy, 3 catalysts and four parts to choose, under ' + rk);
  ok(!H.actor(id) && !B.body(id) && !T.mons.includes(m) && T.g.xp > xp0, 'the actor and its body are gone, its experience paid'); const j = J(T.eco()); T.AF.emit('af:hunt:dead', d); ok(J(T.eco()) === j, 'the same reward key again: nothing');
  { const ids0 = H.roster().map(a => a.id).concat(id); T.setClock(T.clock() + 100000); H.tick(); const k0 = T.g.t; ok(!H.roster().some(a => a.key === 'thornwake'), 'a hundred seconds later it is not back yet'); T.setClock(T.clock() + 90000); H.tick(); const nw = H.roster().filter(a => !ids0.includes(a.id)); ok(H.roster().length === ROAM && nw.length === 1, 'after 120-180 s another comes (any of those not in the forest), with a new id: ' + nw.map(a => a.key)); }
  ok(T.econ.choose(0, 'af_part_capback').ok && T.eco().inv.af_part_capback === 4 && T.econ.choices().length === 0, 'four of the part chosen'); T.leave(); }

/* ---------- D ---------- */
{ const T = open(), TR = T.made.traverse._traps, H = T.hunt; H.force({ seed: 3, place: [{ sp: 'thornwake', d: 1 }] }); const v = TR.TR.find(t => t.type === 'V'), z = v.zq / 4;
  T.goto(v.x, v.y, z); T.run2(3, () => { T.me.x = v.x; T.me.y = v.y; return !T.ev('af:trap:hit').length; }); ok(T.ev('af:trap:hit').some(e => e.victim === 'pet' && e.type === 'V') && (T.g.mvMods || {}).afsnare === 0, 'the root snare hurts and HOLDS the pet (the engine\'s own speed modifier)'); T.run2(0.6); ok(!('afsnare' in (T.g.mvMods || {})), 'and lets go after 0.45 s');
  const id = H.roster()[0].id, M = T.AF.pad(1, 'M'); at(T, M, 5); T.run2(1.5); const B = T.made.bosses, m = B.body(id); let s0 = T.ev('af:boss:stagger').length; const j = TR.TR.find(t => t.type === 'T' && t.d === 1);
  T.goto(j.x + 9, j.y, j.zq / 4); B.hold(id, true); T.W.place(m, j.x, j.y, j.zq / 4); T.run2(0.3); let i0 = T.g.t; T.run2(4, () => { T.W.place(m, j.x, j.y, j.zq / 4); return T.ev('af:boss:stagger').length === s0; });
  ok(T.ev('af:boss:stagger').length === s0 + 1 && T.ev('af:boss:stagger')[s0].by === 'trap' && B.resists(id, 'T'), 'a trap under a mini-boss staggers it (' + (T.g.t - i0).toFixed(1) + ' s) and it then resists that mechanism'); T.run2(10, () => { T.W.place(m, j.x, j.y, j.zq / 4); }); ok(T.ev('af:boss:stagger').length === s0 + 1, 'for 20 s the next jets do not'); T.leave(); }

/* ---------- E ---------- */
{ const T = open(), site = T.AF.sites().find(s => s.d === 1 && s.hab.pad === 'J'), hud = T.made.map.hud; T.hunt.force({ place: [{ sp: 'nacrecoil', d: 4 }] });
  const stand = () => { let k = 0; for (; k < 16; k++) { const a = k / 16 * 6.283, x = site.x + Math.cos(a) * 0.9, y = site.y + Math.sin(a) * 0.9; if (T.W.canStand(x, y, 0, 0.3)) { T.goto(x, y, site.z); T.me.ax = -Math.cos(a); T.me.ay = -Math.sin(a); break; } } for (const b of T.pop.bodies()) if (hyp(b.x - site.x, b.y - site.y) < 6) b.aggro = false; T.me.hurtT = 9; T.me.inv = 1e9; };
  stand(); T.run2(0.1); const c = hud.current(); ok(c && c.by === 'mine' && c.ready && c.label === 'MINE' && c.kind === 'mine', 'the finished button offers Mine: ' + J(c && [c.by, c.label, c.ready]));
  ok(T.FR.key('act', true) === true && T.ev('af:mine:start').length === 1, 'G / pad X starts it'); T.FR.key('act', true); T.FR.tap(...(b => [b.x, b.y])(hud.btn())); T.run2(0.3); T.FR.key('act', true); ok(T.ev('af:mine:start').length === 1 && T.econ.mining().hit === 1, 'a second key, a tap and a key in the strikes start nothing more');
  T.me.dead = true; T.run2(0.05); T.me.dead = false; ok(T.ev('af:mine:cancel').some(e => e.why === 'down') && T.econ.site(site.ix).ready && !T.ev('af:grant').length, 'death in the strikes: stopped, the seam untouched, nothing given');
  stand(); T.run2(0.1); T.FR.key('act', true); T.run2(0.7); const mid = JSON.parse(T.save()); T.run2(0.5); const inv = J(T.eco().inv); ok(T.ev('af:mine:done').length === 1 && T.eco().inv['af_gem_' + site.el] === 2 && T.eco().inv.af_stone === 1 && !T.econ.site(site.ix).ready, 'mined: ' + inv);
  T.run2(0.1); T.FR.key('act', true); T.run2(1.2); ok(J(T.eco().inv) === inv, 'the spent seam gives nothing more');
  T.leave(); const R = open({ save: mid }); ok(J(R.eco().inv) === '{}' && R.econ.site(site.ix).ready && !R.econ.mining(), 'a save taken between the strikes: a ready seam, nothing half given'); R.leave();
  const F = open(), e = F.eco(); F.hunt.force({ place: [{ sp: 'nacrecoil', d: 4 }] }); e.inv.af_stone = 999; const s2 = F.AF.sites().find(s => s.d === 1 && s.hab.pad === 'J'); for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283, x = s2.x + Math.cos(a) * 0.9, y = s2.y + Math.sin(a) * 0.9; if (F.W.canStand(x, y, 0, 0.3)) { F.goto(x, y, s2.z); F.me.ax = -Math.cos(a); F.me.ay = -Math.sin(a); break; } } F.me.inv = 1e9; F.run2(0.1); F.FR.key('act', true); F.run2(1.2);
  ok(e.inbox.length === 1 && !e.inv['af_gem_' + s2.el] && !F.econ.site(s2.ix).ready, 'a full bag: the whole payload in the inbox, the seam spent'); e.inv.af_stone = 5; F.run2(0.5); ok(e.inbox.length === 0 && e.inv.af_stone === 6 && e.inv['af_gem_' + s2.el] === 2, 'room again: it comes in whole'); F.leave(); }

/* ---------- F ---------- */
{ const T = open({ levels: [12] }), H = T.hunt, P = T.pop, B = T.made.bosses, AF = T.AF, map = T.made.map, camp = T.made.camp;
  const ids = H.force({ seed: 11, place: [{ sp: 'thornwake', d: 1 }, { sp: 'nacrecoil', d: 5 }, { sp: 'orivane', d: 11 }] }).ids, [tw, nc, ov] = ids, M1 = AF.pad(1, 'M'), M5 = AF.pad(5, 'M'); H.force({ clash: true, exit: 4 });
  T.me.inv = 1e9; at(T, M1, 5); T.run2(2.5); const m = B.body(tw); ok(!!m, 'Thornwake has a body'); const max = m.maxhp, hpN = H.actor(nc).hp, hpO = H.actor(ov).hp;
  const held1 = H.holds().filter(h => h.d === 1).map(h => h.hab); ok(held1.length > 0 && held1.every(h => ['away', 'fleeing'].includes(P.pack(h).state)), 'the packs of the Shell Ring have left: ' + held1.map(h => P.pack(h).id + ' ' + P.pack(h).state).join(', '));
  T.X.hitMon(m, m.hp - Math.floor(0.64 * max), {}); T.run2(0.1); const fl = T.ev('af:hunt:flee')[0]; ok(fl && fl.id === tw && fl.to === 5 && fl.gate === 'D' && /^AF01:M .*AF01:D AF05:H AF05:M$/.test(H.actor(tw).route.join(' ')), 'at 64% it flees by gate D: ' + H.actor(tw).route.join(' '));
  ok(!!camp.pursuit() && camp.canTravel(1).ok === false, 'a pursuit: no camp travel'); map.refresh(); ok(map.marks().bosses.find(b => b.id === tw).kind === 'trail', 'the map shows a trail head');
  let prints = 0, arrows = 0, gates = 0; T.run2(1.6); const chase = s => T.run2(s, i => { const p = H.pos(tw); if (!p) return false; if (i % 6 === 0) { const q = T.W.safe(p.x - Math.cos(p.a) * 3, p.y - Math.sin(p.a) * 3, p.fl, 4); if (q) { T.W.place(T.me, q.x, q.y, p.z); } }
    if (i % 12 === 0) { const S = T.made.hunt.marks ? T.made.hunt.marks() : []; for (const t of S) { prints = Math.max(prints, t.pts.filter(q => q.k === 0).length); arrows = Math.max(arrows, t.pts.filter(q => q.k === 2).length); gates = Math.max(gates, t.pts.filter(q => q.k === 1).length); } } return H.actor(tw).state === 'fleeing'; });
  chase(6); const hpF = H.actor(tw).hp; ok(!!B.body(tw), 'its body runs ahead of the chasing pet');
  T.X.hitMon(B.body(tw), 7, {}); T.run2(0.05); ok(H.actor(tw).hp === hpF - 7, 'hittable on the road, nothing healed'); chase(60);
  ok(prints >= 4 && arrows >= 1 && gates >= 1, `its prints, arrows and gate marks lie on the ground in view (${prints}, ${arrows}, ${gates})`);
  ok(T.ev('af:hunt:cross').some(e => e.from === 1 && e.to === 5 && e.passage === 'AFP04') && T.ev('af:hunt:clash:start').length === 1, 'over Lily Beck into 05 and up to M: the contest starts');
  ok(!!B.body(tw) && !!B.body(nc) && !B.body(ov), 'both contestants have bodies; Orivane is an actor only'); map.refresh(); ok(map.marks().bosses.filter(b => b.kind === 'clash').length === 2, 'the map joins the two under a crown');
  at(T, M5, 0, 9); const sc = () => H.clash() && H.clash().score.slice(); for (let i = 0; i < 6 && H.clash(); i++) { T.run2(1.2); if (H.clash() && B.body(nc)) { B.stagger(nc, 0.6, { by: 'player' }); } } const last = sc(); T.run2(16, () => !!H.clash());
  const end = T.ev('af:hunt:clash:end')[0], y = T.ev('af:hunt:yield')[0]; ok(end && end.winner === tw && end.loser === nc && y && y.id === nc && y.to === 4 && y.gate === 'A', `the player's staggers tip it: ${J(last)}; Nacrecoil yields by 05 ${y && y.gate} for 04`);
  const L = H.roster(), hp = i => L.find(a => a.id === i).hp; ok(hp(ov) === hpO && hp(nc) < hpN && hp(nc) > 0.8 * hpN && L.length === 3, `ids and health: Thornwake ${hp(tw)}/${max}, Nacrecoil ${hp(nc)}/${hpN}, Orivane untouched`); ok(!T.ev('af:grant').some(e => /^afh/.test(e.tx)), 'nobody is paid for a contest');
  T.run2(60, () => { const a = H.actor(nc); return a && a.state === 'yielding'; }); ok(H.actor(nc).at === 4 && T.ev('af:hunt:cross').some(e => e.id === nc && e.from === 5 && e.to === 4 && e.passage === 'AFP08') && H.actor(nc).state === 'hiding', 'Firefly Rise to 04: gone to ground there'); const t4 = H.trail(nc); ok(t4.pts.length > 10 && t4.style.key === 'scale' && t4.pts.some(q => q.node >= 0), 'aqua scales mark its way');
  /* the last print, read through the button */
  const lp = t4.last; at(T, { x: lp.x, y: lp.y, z: lp.z }, 0.4); T.me.fl = lp.fl; H.actor(nc); T.frame(); const c = map.hud.current(), seen = H.actor(nc).seen; ok(seen || (c && c.kind === 'examine'), 'beside the newest print the button says EXAMINE (or the beast itself is in sight)'); if (!seen) { T.FR.key('act', true); ok(H.actor(nc).seen && T.banners.some(b => /NACRECOIL/.test(b)), 'read: ' + T.banners[T.banners.length - 1]); }
  /* the packs of 01 come home 15 s after */
  T.setClock(T.clock() + 40000); at(T, M1, 0, 0); T.run2(2); ok(held1.every(h => P.pack(h).state === 'home' || P.pack(h).state === 'engaged') && P.census().total === T.L.AF_POP.NS, 'the packs of 01 are home again: every slot, none counted twice');
  const sv = T.save(); ok(sv.length < 24576, 'the whole branch: ' + sv.length + ' bytes of JSON'); T.leave();
  const R = open({ save: JSON.parse(sv) }); ok(J(R.hunt.roster().map(a => [a.id, a.hp, a.state])) === J(H.roster().map(a => [a.id, a.hp, a.state])), 'the reload has the same three, as hurt, in the same state'); R.leave(); }

/* ---------- G ---------- */
{ let first = null, same = true; for (let i = 0; i < 20; i++) { const T = open({ seed: 9 }); T.run2(0.5); T.leave(); const L = T.AF.listeners(), b = T.pop.bodies().length; if (first == null) first = L; if (L !== first || b) same = false; } ok(same, 'twenty visits: the same listeners left each time (' + first + ', the test\'s and load-time ones) and no body');
  { const T = open(), L = T.L.AF_PK && T.L.AF_PK.AHEAD, n = L ? L.length : 0; T.leave(); ok(L && L.length === n - 1, 'leaving takes the visit\'s own entry off the page\'s list of what to paint ahead (it held the whole visit in memory): ' + n + ' -> ' + (L && L.length)); }
  const T = open(); const AF = T.AF, before = AF.listeners(); T.leave(); ok(AF.listeners() < before, 'leaving takes the visit\'s listeners off (' + before + ' -> ' + AF.listeners() + ')'); const f = AF.save.clean(undefined); ok(f.core && f.eco && f.hunt && f.pop && f.camp && f.trav && f.world, 'a save from before the forest gets every branch: ' + Object.keys(f).join(' ')); }

/* ---------- H: the writes. DISK is what a reload would find ---------- */
(async () => {
{ const DISK = []; let T = null; const o = { extra: Object.assign({}, EXTRA, { saveLocalNow() { if (T) DISK.push(T.save()); } }) }; T = open(o); const P = T.pop; T.hunt.force({ place: [{ sp: 'nacrecoil', d: 4 }] });
  const h = P.packs().find(p => p.d === 1 && p.live && p.sp === 0); at(T, { x: h.x, y: h.y, z: h.z }, 0, 6); T.run2(1); T.AF.tx.commit(); const settle = () => new Promise(r => setTimeout(r, 0)); await settle(); await new Promise(r => setTimeout(r, 560));
  /* whatever moment a write is made at, the slots down, the kills counted, the fibre and the ids agree */
  const whole = j => { const s = JSON.parse(j), k = s.eco.kills, ids = s.core.tx.filter(t => /^pk/.test(t)).length; let down = 0; for (let i = 0; i < s.pop.s.length; i += 3) if (s.pop.s[i + 1] > 0) down++; return k === ids && k === (s.eco.inv.af_fibre || 0) && k === down ? k : -1; };
  const B = P.bodies().filter(b => b.af.hab === h.hab).slice(0, 5), w0 = DISK.length, before = DISK[w0 - 1]; for (const b of B) T.X.hitMon(b, 1e9, { afAny: true });
  ok(DISK.length === w0 && T.eco().kills === B.length && B.length >= 4, B.length + ' kills in one frame: nothing written in the middle of it');
  const lost = open({ save: JSON.parse(before) }); ok(lost.eco().kills === 0 && !lost.eco().inv.af_fibre && B.every(b => lost.pop.slot(b.af.slot).state === 'alive'), 'a crash between the grants and the write: the kills never happened, whole (no parts, the pack alive)');
  /* and may be made again, paid once each */ lost.AF.emit('af:pop:dead', T.ev('af:pop:dead')[0]); ok(lost.eco().inv.af_fibre === 1, 'the same life killed again after it is paid, once'); lost.leave();
  await settle(); ok(DISK.length === w0 + 1 && whole(DISK[w0]) === B.length, 'the burst is one write, and it holds every id with its items (' + B.length + ')');
  const R = open({ save: JSON.parse(DISK[w0]) }); const j = J(R.eco().inv); for (const e of T.ev('af:pop:dead')) R.AF.emit('af:pop:dead', e); ok(J(R.eco().inv) === j, 'a reload after it: every replay refused'); R.leave();
  T.AF.tx.commit(); await settle();   /* (a write just made: the two visits above take longer than the half second when more modules are loaded, and then the first grant rightly writes at once) */
  const w1 = DISK.length; let g = 0; for (let i = 0; i < 12; i++) { T.AF.tx.grant('t.' + i, () => { g++; }); await settle(); } ok(g === 12 && DISK.length === w1, 'grants frame after frame inside half a second wait together'); await new Promise(r => setTimeout(r, 560)); ok(DISK.length === w1 + 1, 'one write for them');
  T.AF.tx.grant('t.x', () => {}); T.leave(); ok(!T.AF.tx.waiting && DISK.length > w1 + 1 && JSON.parse(DISK[DISK.length - 1]).core.tx.includes('t.x'), 'leaving writes at once');
  const C = open(o); T = C; C.hunt.force({ seed: 3, place: [{ sp: 'thornwake', d: 1 }] }); at(C, C.AF.pad(1, 'M'), 5); C.run2(1.5); C.AF.tx.commit(); const w2 = DISK.length, m = C.made.bosses.bodies()[0].m; C.X.hitMon(m, 1e9, {}); const s = JSON.parse(DISK[DISK.length - 1]); ok(DISK.length > w2 && s.eco.inv.af_trophy_thornwake === 1 && s.core.tx.some(t => /^afh/.test(t)) && !s.hunt.act.length && s.eco.pend.length === 1, 'a boss kill is written at once: no beast, its trophy, its id, its choice, in the one write');
  const w3 = DISK.length, c5 = C.AF.pad(5, 'O'); at(C, c5); C.run2(0.5); ok(DISK.length > w3 && JSON.parse(DISK[DISK.length - 1]).camp.last === 5, 'coming into a camp is written at once'); C.leave(); }

/* ---------- I: a trap and a boss's cast: the newer one waits when together they close the last way out ---------- */
{ const T = open(), tv = T.made.traverse, Bz = T.made.bosses, id = T.hunt.force({ seed: 3, place: [{ sp: 'thornwake', d: 1 }] }).ids[0], tr = tv._traps.TR.find(t => t.type === 'T' && t.d === 1), z = tr.zq / 4;
  T.goto(tr.x, tr.y, z); T.me.inv = 1e9; const S = tv.castShuts, all = [[{ k: 1, x: tr.x, y: tr.y, r0: 0, r1: 9, a: 0, h: Math.PI, ga: 0, gh: 0 }]];
  const small = [[{ k: 1, x: tr.x + 30, y: tr.y, r0: 0, r1: 1, a: 0, h: Math.PI, ga: 0, gh: 0 }]]; tr.state = 'idle'; ok(!S(all, 2), 'no trap up: a cast is never held back'); tr.state = 'warn'; tr.t = 0; tv.slow();
  ok(!S(small, 1.5), 'a cast that leaves room goes on beside a trap'); ok(!S(all, 1.5), 'one that covers the whole reach alone has its own counter'); const wall = [{ k: 1, x: tr.x, y: tr.y, r0: 1, r1: 9, a: 0, h: Math.PI, ga: 0, gh: 0 }];
  ok(S([wall], 2) === true, 'a ring whose one dry spot is the middle, and a tide jet up in that middle: the cast waits');
  /* the other way round: the cast stands, the trap is the newer */
  tr.state = 'idle'; tr.t = 0; tr.hold = 0; const real = Bz.hazards; Bz.hazards = () => [wall]; const was = T.ev('af:trap:warn').length; T.me.x = tr.x; T.me.y = tr.y; T.run2(1, () => { T.me.x = tr.x; T.me.y = tr.y; }); const closed = tr.state; Bz.hazards = () => []; T.run2(0.6, () => { T.me.x = tr.x; T.me.y = tr.y; }); ok(closed === 'idle' && tr.state === 'warn' && T.ev('af:trap:warn').length === was + 1, 'the trap waits while the cast stands, and warns once it is over'); Bz.hazards = real;
  const M = T.AF.pad(1, 'M'); at(T, M, 5); T.run2(1.5); Bz.hold(id, true); Bz.cast(id, 4); T.frame(); const hz = Bz.hazards(); ok(hz.length === 1 && hz[0].length === 2, 'a cast in hand declares its blows (Yoke: one blow, two walls)'); Bz.retire(id); ok(!Bz.hazards().length, 'a cast dropped declares none'); Bz.cast(id, 2); T.frame(); ok(!Bz.hazards().length, 'a low ring is not counted: a hop is always its way out'); T.leave(); }

/* ---------- J: the new-monster card waits for the end of the fight ---------- */
{ const T = open(), P = T.pop, h = P.packs().find(p => p.d === 1 && p.live && p.sp === 0); T.hunt.force({ place: [{ sp: 'nacrecoil', d: 4 }] }); const card = () => T.banners.filter(b => /^NEW MONSTER/.test(b));
  at(T, { x: h.x, y: h.y, z: h.z }, 0, 6); T.run2(1); ok(T.g.seenNew.afbrinebuck === 1 && !card().length, 'the engine\'s own card is told it was shown; none for a pack that grazes');
  const m = P.bodies().find(b => b.af.hab === h.hab && !b.af.calf); T.X.hitMon(m, 1, {}); T.run2(4, () => { T.me.inv = 1e9; for (const b of P.bodies()) if (b.af.hab === h.hab) b.aggro = true; }); ok(!card().length, 'none while they fight');
  for (const b of P.bodies()) if (b.af.hab === h.hab) T.X.hitMon(b, 1e12, { afAny: true }); T.run2(0.8); ok(!card().length, 'nor on the last blow'); T.run2(1.2); ok(card().length === 1 && /BRINEBUCK/.test(card()[0]) && T.st.dun.seen.afbrinebuck != null, 'a breath later it comes: ' + card()[0]);
  T.run2(12); ok(card().length === 1, 'once'); T.leave(); }

/* ---------- K: the attack key aims at a trap's part ---------- */
{ const T = open(), tv = T.made.traverse, FR = T.FR, one = k => tv._traps.TR.find(t => t.type === k && t.d === 1 && t.ix < 72) || tv._traps.TR.find(t => t.type === k && t.ix < 72), P = T.pop; P.C.POOL = 0; for (const m of P.bodies()) P._dbg.retire(m, 'test');
  const by = (t, a, d) => { for (let k = 0; k < 16; k++) { const q = a + k * 0.39, x = t.P.x + Math.cos(q) * d, y = t.P.y + Math.sin(q) * d; if (T.W.canStand(x, y, 0, 0.3)) { T.goto(x, y, t.zq / 4); if (T.W.los(T.me, t.body)) { tv.slow(); return Math.atan2(t.P.y - 0.35 - T.me.y, t.P.x - T.me.x); } } } return null; };
  const near = (a, b) => a != null && b != null && Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) < 0.02, ask = () => { const r = FR.tapAim(T.me.y); return r ? r.a : null; };
  ok(T.AF.game.live().took.tapAim === 'traverse', 'the engine asks the traps');
  for (const k of ['B', 'S', 'V']) { const t = one(k), a = by(t, 0.4, k === 'S' ? 2 : 1.6); ok(a != null && near(ask(), a), `${k}: the part in reach is the target`); t.state = 'reset'; ok(ask() == null, `${k}: not once it is spent`); t.state = 'idle'; }
  const t = one('B'); by(t, 0.4, 1.6); const m = { x: T.me.x + 1, y: T.me.y, r: 0.4, dead: false, type: 'x' }; T.mons.push(m); ok(ask() == null, 'a nearer monster is struck first'); m.x = T.me.x + 5; ok(ask() != null, 'a further one is not'); m.dead = true;
  by(t, 0.4, 5.2); ok(ask() == null, 'out of reach: the engine\'s own aim'); const s = one('S'); T.goto(s.x + 0.2, s.y, s.zq / 4); tv.slow(); ok(ask() == null, 'the sac is not struck from inside its cloud'); P.C.POOL = 48; T.leave(); }

/* ---------- L: the first roster is drawn when play begins ---------- */
{ let far = 0, none = 0; for (let k = 1; k <= 12; k++) { const T = open({ seed: k, load: 600000 }); if (!T.early) none++; const r = T.hunt.roster(); if (r.length === ROAM && r.every(a => a.state === 'incoming' && a.to !== 1) && new Set(r.map(a => a.to)).size === ROAM) far++; T.leave(); }
  ok(none === 12 && far === 12, `ten minutes behind the loading picture: no beast yet (${none} of 12); then each on its way into a district of its own, none the entry's (${far} of 12)`); }

/* ---------- M: the frame after a contest, from the safe lane ---------- */
{ const T = open(), Bz = T.made.bosses, id = T.hunt.force({ seed: 3, place: [{ sp: 'thornwake', d: 1 }] }).ids[0], M = T.AF.pad(1, 'M'); at(T, M, 5); T.run2(1.5); T.me.inv = 1e9; const b = Bz._dbg.bodies.get(id), W = 390 / 47, H = 844 / 47, seen = () => { const c = Bz.cam(); if (!c) return false; const w = W / c.zoom / 2, h = H / c.zoom / 2; return Math.abs(b.m.x - c.x) + 1 < w && Math.abs(T.me.x - c.x) < w && Math.abs(b.m.y - c.y) + 1 < h && Math.abs(T.me.y - c.y) < h; };
  let all = true; for (const [dx, dy] of [[8.5, 0], [-8.5, 0], [6, 6], [0, 9], [0, -9]]) { T.me.x = b.m.x + dx; T.me.y = b.m.y + dy; b.exposed = T.g.t + 4; if (!seen()) all = false; } ok(all, 'the exposed winner and the pet are both on a phone, from nine tiles off on every side');
  T.me.x = b.m.x + 14; ok(!Bz.cam() || !seen(), 'and the frame lets go once the pet has moved off'); T.leave(); }

/* ---------- N: the first minutes' objective, the Traverse sign's words, the contest's frame clear of the buttons ---------- */
{ const T = open(), FR = T.FR, goal = () => FR.goal(), m = () => T.st.af.tips.m, P = T.AF.pad(1, 'P'), M = T.AF.pad(1, 'M'); at(T, P); T.run2(0.5); ok(/^Reach the Shell Ring, up the path · Sunward Strand$/.test(goal()), 'at the tent: ' + goal());
  T.AF.emit('af:mine:done', { site: 0, list: [] }); ok(/^Reach/.test(goal()) && m() === 2, 'an ore mined first is remembered, the line stays'); at(T, M, 3); T.run2(0.5); ok(/^Cross a jump course · Sunward Strand · The Shell Ring$/.test(goal()), 'the ring reached: ' + goal());
  T.AF.emit('af:course:done', { course: 0 }); ok(/^Find a great beast/.test(goal()), goal()); T.AF.emit('af:boss:hit', { id: 'x', dmg: 1, by: 'rival' }); ok(/^Find/.test(goal()), 'a rival\'s blow is not the player\'s'); T.AF.emit('af:boss:hit', { id: 'x', dmg: 1, by: 'player' }); ok(/^Follow its trail/.test(goal()), goal());
  const kept = JSON.parse(T.save()); ok(kept.tips.m === 15 && T.AF.save.clean(kept).tips.m === 15 && T.AF.save.clean({}).tips.m === 0, 'kept with the save'); T.AF.emit('af:boss:dead', { id: 'x' }); ok(goal() === 'Sunward Strand · The Shell Ring', 'all done once: the place alone'); T.leave(); }
{ const src = fs.readFileSync(path.join(ROOT, 'src/js/30e-forest-traverse.js'), 'utf8'), T = open(), D = T.D, f = src.slice(src.indexOf('  function placeOf(d, k)'), src.indexOf("z.name; }", src.indexOf('  function placeOf(d, k)')) + 9), placeOf = new Function('AF', 'AF_DATA', f + '; return placeOf;')(T.AF, D), bad1 = []; for (const d of T.AF.devices()) for (const k of d.ab) { const s = placeOf(d.d, k); if (!s || s.length < 5 || s.length > 22) bad1.push(d.id + ' ' + k + ' ' + s); }
  ok(!bad1.length, 'every Traverse sign names a place: ' + bad1.slice(0, 3)); ok(placeOf(1, 'P') === 'Survey Tent' && placeOf(1, 'L') === 'Saltstilts' && placeOf(1, 'D') === 'Lily Beck' && placeOf(1, 'M') === 'The Shell Ring', 'the tent, the Saltstilts, Lily Beck, the Shell Ring'); T.leave(); }
{ const T = open(), Bz = T.made.bosses, id = T.hunt.force({ seed: 3, place: [{ sp: 'thornwake', d: 1 }] }).ids[0], M = T.AF.pad(1, 'M'); at(T, M, 5); T.run2(1.5); T.me.inv = 1e9; const b = Bz._dbg.bodies.get(id); T.me.x = b.m.x + 7.5; T.me.y = b.m.y + 4; b.exposed = T.g.t + 4; const c = Bz.cam(), px = 195 + (T.me.x - c.x) * 47 * c.zoom; ok(px < 338 - 30, `the pet at the right of the frame stands clear of the Jump button (${px.toFixed(0)} of 390)`); T.leave(); }
console.log(bad ? `${bad} of ${n} checks FAILED` : `forest seams: ${n} checks passed`); process.exit(bad ? 1 : 0);
})();
