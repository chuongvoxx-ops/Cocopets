// (boss-sound-hunt) How long a whole hunt takes, from the first sight of a beast to the kill, and where the time goes. Node only: node tests/_forest-hunt-length.js
//   SEEDS=n (default 40 a species)   REPORT=1: numbers only   V=1: every hunt
// The REAL director (30h) and the real health (30g stats) with a player who does what a hunter does: fights in the arena, strikes on during the retreat call,
// runs after it down its own road at the pet's run, comes into the next arena, finds it again and fights on. What a pet does to a beast in a second is
// not guessed: PET below is measured in the game itself by tests/_forest-hunt-dps.js (a scripted pet that leaves every warning), in
// reference attacks a second (the reference pet's attack is 8 + 1.6 x level). Every species, from its own homes, the other two arenas' holders as the
// dice put them, so contests happen as often as they do in play.
const { load, rig } = require('./_forest-hunt-lib.js'), BL = require('./_forest-boss-lib').load(true); const SEEDS = +process.env.SEEDS || 40, L = load(), D = L.AF_DATA, C = L.AF_HUNT.C, hyp = Math.hypot;
let n = 0, bad = 0; const ok = (c, s) => { n++; if (!c) bad++; if (!c || process.env.V) console.log((c ? 'ok   ' : 'FAIL ') + s); return !!c; };
/* measured: [level, how many pets, attacks a second over a fight, gear (its attack over the reference pet's), what that gear is] */
/* ROAD: the share of that while running beside a beast in flight (tests/_forest-hunt-play.js) */
const PET = [[36, 1, 17.4, 2, 'third stage, 4-star weapon +2'], [36, 3, 21, 2, 'the same, three of them'], [117, 1, 32, 3.2, 'fifth stage, 5-star weapon +4'], [117, 3, 38, 3.2, 'the same, three of them']], ROAD = +(process.env.ROAD || 0.75);
const BARE = [[36, 1, 5.6, 1, 'first stage, no weapon'], [117, 1, 5.4, 1, 'first stage, no weapon'], [36, 1, 73, 5.4, 'last stage, 6-star weapon +10'], [117, 1, 74, 5.4, 'last stage, 6-star weapon +10']];
const REACH = 5, V = C.PET_V, STEP = 100;
function hunt(sp, seed, hpMax, dps) {
  const R = rig({ L, t0: 5000000, pop: false, bodies: false, stats: () => hpMax }), H = R.H, homes = D.bosses[sp].homes, dice = L.AF.dice(seed * 977 + sp), at = homes[dice.int(homes.length)], rest = [];
  for (let k = 0; rest.length < 2 && k < 200; k++) { const q = dice.int(7), hs = D.bosses[q].homes, d = hs[dice.int(hs.length)]; if (q !== sp && d !== at && !rest.some(r => r.sp === q || r.d === d)) rest.push({ sp: q, d }); }
  const id = H.force({ seed, place: [{ sp, d: at, calm: 1e12 }].concat(rest.map(r => ({ sp: r.sp, d: r.d }))) }).ids[0], M = R.pad(at, 'M'), me = { x: M.x + C.SIGHT, y: M.y, fl: 0 }, o = { fight: 0, road: 0, chase: 0, wait: 0, clash: 0, flights: 0, legs: [], total: 0, dead: false }; const crumbs = []; let leg = 0;
  for (let t = 0; t < 1800000; t += STEP) { R.set(R.now() + STEP); H.tick(); const a = H.actor(id); if (!a) { o.dead = true; break; } const p = H.pos(id), s = STEP / 1000, run = a.state === 'fleeing' || a.state === 'yielding';
    const last = crumbs[crumbs.length - 1]; if (!last || hyp(p.x - last[0], p.y - last[1]) > 0.5) crumbs.push([p.x, p.y]);
    let d = hyp(p.x - me.x, p.y - me.y), go = V * s; if (d > 2.5) { while (crumbs.length > 1 && go > 0) { const c = crumbs[0], q = hyp(c[0] - me.x, c[1] - me.y); if (q <= go) { me.x = c[0]; me.y = c[1]; go -= q; crumbs.shift(); if (hyp(p.x - me.x, p.y - me.y) < 2) break; } else { me.x += (c[0] - me.x) / q * go; me.y += (c[1] - me.y) / q * go; go = 0; } } if (crumbs.length <= 1 && go > 0 && d > 2) { d = hyp(p.x - me.x, p.y - me.y); const k = Math.min(go, Math.max(0, d - 2)) / (d || 1); me.x += (p.x - me.x) * k; me.y += (p.y - me.y) * k; } } else if (!run) crumbs.length = 0;
    if (t % 200 === 0) H.look({ d: a.d, x: me.x, y: me.y, fl: 0 }); d = hyp(p.x - me.x, p.y - me.y); o.total += s; const near = d <= REACH;
    if (near && !run && a.state !== 'hiding') H.contact(id);
    if (near) { H.damage(id, dps * s * (run && p.moving ? ROAD : 1)); if (a.state === 'clashing') o.clash += s; else if (run) o.road += s; else o.fight += s; } else { o.chase += s; leg += s; }
    const b = H.actor(id); if (b && b.used.length + 0 !== o.flights && (b.state === 'fleeing' || b.state === 'yielding') && !run) o.flights++; if (leg > 0 && near && !run) { o.legs.push(leg); leg = 0; } }
  return o; }
const mid = (a, q) => { const b = a.slice().sort((x, y) => x - y); return b.length ? b[Math.min(b.length - 1, Math.floor(b.length * (q == null ? 0.5 : q)))] : 0; };
function table(name, hpOf, list) { const out = []; console.log('  ' + name); console.log('    level pets gear   health   in all: middle (1 in 10 under .. over)   fighting in arenas   on the road beside it   in a contest   running after it   flights');
  for (const [lv, pets, k, g, what] of list || PET) { const ref = 8 + 1.6 * lv, hp = hpOf(lv, g), all = []; for (let sp = 0; sp < 7; sp++) for (let i = 0; i < SEEDS; i++) all.push(hunt(sp, i + 1, hp, k * ref)); const m = f => mid(all.map(f)), av = f => all.reduce((s, o) => s + f(o), 0) / all.length; const r = { lv, pets, g, hp, done: av(o => (o.dead ? 1 : 0)), total: m(o => o.total), lo: mid(all.map(o => o.total), 0.1), hi: mid(all.map(o => o.total), 0.9), fight: av(o => o.fight), road: av(o => o.road), clash: av(o => o.clash), chase: av(o => o.chase), flights: av(o => o.flights), net: hp / (k * ref) }; r.strike = m(o => o.fight + o.road + o.clash); out.push(r);
    console.log(`    ${String(lv).padStart(4)}  ${pets}    ${g.toFixed(1)}  ${String(Math.round(hp)).padStart(7)}   ${r.total.toFixed(0).padStart(4)} s (${r.lo.toFixed(0)} .. ${r.hi.toFixed(0)})`.padEnd(66) + `${r.fight.toFixed(0).padStart(3)} s                ${r.road.toFixed(0).padStart(3)} s                  ${r.clash.toFixed(0).padStart(3)} s          ${r.chase.toFixed(0).padStart(3)} s              ${r.flights.toFixed(1)}    ${what}`); }
  return out; }
module.exports = { hunt, table, PET };
if (require.main === module) {
  const B = BL.AF_BOSS, K = C.HURT_K, old = lv => Math.round(80 * 3.5 * B.ref(B.level(lv)).atk), now = (lv, g) => B.stats(B.level(lv), g).hp;
  C.HURT_K = C.FLEE_K; const was = table('before: 80 s x 3.5 reference attacks, whatever the gear; both flights at 1.15 x the pet', old), wasB = table('', old, BARE); C.HURT_K = K;
  const is = table(`now: ${B.C.HUNT_S} s x ${B.C.DPS_K} x gear^${B.C.GEAR_P}; the second flight at ${K} x the pet`, now), isB = table('', now, BARE);
  if (!process.env.REPORT) { ok(was.every(r => r.net < 20), `before, a pet with arms on needed ${was.map(r => r.net.toFixed(0)).join(', ')} s of blows: the brief asks 60 to 100`);
    for (const r of is.concat(isB)) { ok(r.done === 1, `level ${r.lv}, ${r.pets} pet${r.pets > 1 ? 's' : ''}, gear ${r.g}: every hunt ends in a kill`); if (r.pets === 1) ok(r.net >= 58 && r.net <= 102, `its blows alone: ${r.net.toFixed(0)} s (60-100)`); ok(r.chase < r.strike, `more of it is spent striking (${r.strike.toFixed(0)} s) than running after it (${r.chase.toFixed(0)} s)`); ok(r.hi < 300, `one in ten takes more than ${r.hi.toFixed(0)} s (under 5 minutes)`); }
    /* what is saved: a hunt begun under the old numbers goes on with them */
    { const R = rig({ L, t0: 5000000, pop: false, bodies: false, stats: () => old(36) }), id = R.H.force({ seed: 3, place: [{ sp: 0, d: 1, calm: 1e12 }, { sp: 6, d: 5, calm: 1e12 }] }).ids; R.H.damage(id[0], old(36) * 0.5); R.run(4000); const txt = JSON.stringify(R.H.state()), R2 = rig({ L, t0: R.now(), pop: false, bodies: false, state: JSON.parse(txt), stats: () => now(36, 2) }), a0 = R2.H.actor(id[0]); R2.H.rescale(); const a = R2.H.actor(id[0]), b = R2.H.actor(id[1]);
      ok(a && a.hp === a0.hp && a.hpMax === old(36) && a.state === 'fleeing' && a.route.join() === R.H.actor(id[0]).route.join(), 'a saved hunt from before: the wounded beast keeps its health, its flight and its road'); ok(b.hpMax === now(36, 2) && b.hp === b.hpMax, 'one nobody had struck takes the new health'); R2.H.damage(id[0], a.hp - 0.29 * a.hpMax); ok(R2.H.actor(id[0]).queued.join() === '30', 'its second gate is still to come'); R2.H.damage(id[0], 1e9); ok(!R2.H.actor(id[0]), 'and it can be killed'); } }
  console.log(`${n} checks, ${bad} failed`); process.exit(bad ? 1 : 0);
}
