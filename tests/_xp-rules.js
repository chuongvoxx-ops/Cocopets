// v484 XP: Rift 12's puzzle rules, checked on the pure kernels of src/js/20zzj-rift-12-stages.js (no browser):
//   the linked quarter turns with the anchor (the spec's start state, target route and authoring solution; a breadth-first solver over
//   every state; Undo as a stack of states), the four-world circuit (every arrangement of the six worlds in the four sockets; all four
//   rotations of Cinder -> Tide -> Prism -> Seed valid and nothing else; the small loops), the ritual's judge (every echo order, every
//   gate, every thing the player can fail to do).
// node tests/_xp-rules.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'js', '20zzj-rift-12-stages.js'), 'utf8');
const box = { console, Math, JSON, Object, Array, Map, Set, String, Number, parseInt, parseFloat, isFinite, DunWorld: { PROPS: {} } };
vm.createContext(box); vm.runInContext(src + '\n;this.CATH_STAGES = CATH_STAGES; this.CATH_RITUAL = CATH_RITUAL;', box);
const { CITY, CIRCUIT } = box.CATH_STAGES, RIT = box.CATH_RITUAL;
let fails = 0; const ok = (c, s, x) => { console.log((c ? 'ok   ' : 'FAIL ') + s + (x === undefined ? '' : ' ' + JSON.stringify(x))); if (!c) fails++; };
const endsOf = s => Object.fromEntries(CITY.IDS.map(d => [d, CITY.ends(s.rot[d]).join('')]));

/* ---------- section 1: the linked rotations ---------- */
{ const s0 = CITY.fresh();
  ok(CITY.IDS.join() === 'NW,NE,SE,SW' && CITY.next('NW') === 'NE' && CITY.next('NE') === 'SE' && CITY.next('SE') === 'SW' && CITY.next('SW') === 'NW', 'the clockwise neighbour order is NW -> NE -> SE -> SW -> NW');
  ok(Object.values(endsOf(s0)).every(e => e === 'NE') && s0.anchor === null, 'all four districts begin with north and east street ends, nothing anchored', endsOf(s0));
  ok(CITY.lit(s0) === 1 && CITY.joints(s0).out && !CITY.joints(s0).in && !CITY.solved(s0) && !CITY.reach(s0).NW && !CITY.reach(s0).exit, 'the start state is no route: the entrance street meets no street end (only NE\'s east end touches the exit street)', CITY.joints(s0));
  // one turn: the district clockwise, the next one counter-clockwise
  let p = CITY.turn(s0, 'NE'); ok(p.ok && p.also === 'SE' && CITY.ends(p.s.rot.NE).join('') === 'ES' && CITY.ends(p.s.rot.SE).join('') === 'WN' && p.s.rot.NW === 0 && p.s.rot.SW === 0, 'turning NE clockwise (N+E -> E+S) also turns SE counter-clockwise (N+E -> W+N); the others stay', endsOf(p.s));
  ok(JSON.stringify(s0) === JSON.stringify(CITY.fresh()), 'a turn returns a new state (the old one is kept for Undo)');
  const pv = CITY.preview(s0, 'SW'); ok(pv.ok && pv.d === 'SW' && pv.also === 'NW', 'the preview names both changes before anything moves (SW and its next, NW)', pv);
  // the anchor: holds a district against the linked turn; cannot be turned directly; one at a time; moved or removed freely
  let a = CITY.setAnchor(p.s, 'NE'); ok(a.anchor === 'NE', 'the anchor latches on NE');
  ok(!CITY.turn(a, 'NE').ok && CITY.turn(a, 'NE').why === 'anchored', 'an anchored district cannot be turned directly', CITY.turn(a, 'NE'));
  let q = CITY.turn(a, 'NW'); ok(q.ok && q.also === null && q.held === 'NE' && q.s.rot.NE === a.rot.NE && q.s.rot.NW === 1, 'turning NW with NE anchored turns NW alone (NE held)', endsOf(q.s));
  ok(CITY.setAnchor(a, 'SW').anchor === 'SW' && CITY.setAnchor(a, 'NE').anchor === null && CITY.setAnchor(a, null).anchor === null, 'only one anchor: placing it elsewhere moves it; placing it where it is, or nowhere, removes it');
  // the authoring solution with the real rules
  const fin = CITY.play(s0, CITY.AUTHOR);
  ok(!!fin && JSON.stringify(endsOf(fin)) === JSON.stringify({ NW: 'SW', NE: 'ES', SE: 'WN', SW: 'NE' }), 'the authoring solution (NE clockwise once, anchor NE, NW clockwise twice) gives NW west-south, NE south-east, SE west-north, SW north-east', fin && endsOf(fin));
  ok(!!fin && CITY.solved(fin) && CITY.lit(fin) === 5 && CITY.reach(fin).exit && CITY.reach(fin).SW && CITY.reach(fin).SE, 'that arrangement lights all five route joints: entrance -> NW -> SW (bell) -> SE (eye) -> NE -> exit', fin && CITY.joints(fin));
  ok(CITY.IDS.every(d => fin.rot[d] === CITY.TARGET[d]), 'and it is exactly the target arrangement');
  // uniqueness: among all 256 arrangements only one is a continuous route through both seals to the exit
  let nSolved = 0, nBoth = 0; for (let i = 0; i < 256; i++) { const s = { rot: { NW: i & 3, NE: i >> 2 & 3, SE: i >> 4 & 3, SW: i >> 6 & 3 }, anchor: null }, R = CITY.reach(s); if (CITY.solved(s)) nSolved++; if (R.SW && R.SE && R.exit) nBoth++; }
  ok(nSolved === 1 && nBoth === 1, 'of the 256 arrangements exactly one reaches both seals and the exit (the unique route)', { nSolved, nBoth });
  // the solver from the start state: a solution exists, is no longer than the authoring one, and needs the anchor
  const sol = CITY.solve(s0); const played = sol && CITY.play(s0, sol);
  ok(!!sol && !!played && CITY.solved(played) && sol.length <= CITY.AUTHOR.length, 'breadth-first search from the start state finds a solution with the real controls (no longer than the authoring one)', sol);
  ok(sol.some(m => m.op === 'anchor'), 'every solution needs the anchor (the shortest one uses it)');
  { // without the anchor the target is unreachable: the turns' sum is conserved
    const seen = new Set([CITY.key(s0)]); let Q = [s0], hit = false; while (Q.length) { const N = []; for (const s of Q) for (const d of CITY.IDS) { const t = CITY.turn(s, d).s, k = CITY.key(t); if (seen.has(k)) continue; seen.add(k); if (CITY.solved(t)) hit = true; N.push(t); } Q = N; }
    ok(!hit && seen.size === 64, 'with turns alone (no anchor) the route can never be assembled: 64 arrangements reachable, none the route', { reachable: seen.size }); }
  { // every state the controls can reach (turns + anchor) can still be solved: no dead ends, so no failure consumes anything
    const seen = new Map([[CITY.key(s0), s0]]); let Q = [s0]; while (Q.length) { const N = []; for (const s of Q) for (const m of CITY.moves(s)) { const k = CITY.key(m.s); if (!seen.has(k)) { seen.set(k, m.s); N.push(m.s); } } Q = N; }
    let dead = 0, worst = 0; for (const s of seen.values()) { const p2 = CITY.solve(s); if (!p2) dead++; else worst = Math.max(worst, p2.length); }
    ok(seen.size === 1280 && dead === 0, 'all 1280 states (256 arrangements x 5 anchor places) are reachable and every one can still be solved (the longest way home ' + worst + ' actions)', { states: seen.size, dead, worst }); }
  { // Undo: a stack of states; undoing every action of a random walk returns exactly to the start; Reset is the start
    let s = CITY.fresh(); const hist = []; let rnd = 7; const R = () => (rnd = (rnd * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 40; i++) { const mv = CITY.moves(s), m = mv[Math.floor(R() * mv.length)]; hist.push(s); s = m.s; }
    const mid = CITY.key(s); while (hist.length) s = hist.pop(); ok(CITY.key(s) === CITY.key(CITY.fresh()) && mid.length === 6, 'Undo walks a 40-action history back to the exact start state; Reset is that state', { mid }); }
  { // the solver from the authoring solution's own intermediate states (the hint never leads astray)
    let s = CITY.fresh(), good = true; for (const a2 of CITY.AUTHOR) { s = CITY.play(s, [a2]); const rest = CITY.solve(s); if (!rest || !CITY.solved(CITY.play(s, rest))) good = false; } ok(good, 'from every step of the authoring solution the hint still reaches the route'); }
  { // partial routes are real: an arrangement can reach one seal and not the other (collected seals persist while the model is adjusted)
    let onlyBell = 0, onlyEye = 0; for (let i = 0; i < 256; i++) { const s = { rot: { NW: i & 3, NE: i >> 2 & 3, SE: i >> 4 & 3, SW: i >> 6 & 3 }, anchor: null }, R = CITY.reach(s); if (R.SW && !R.SE) onlyBell++; if (R.SE && !R.SW) onlyEye++; }
    ok(onlyBell > 0, 'some arrangements reach the bell seal alone (a partial route can be walked, then the model adjusted)', { onlyBell, onlyEye }); }
}

/* ---------- section 2: the circuit of worlds ---------- */
{ const W = CIRCUIT.WORLDS;
  ok(JSON.stringify(Object.fromEntries(CIRCUIT.IDS.map(k => [k, W[k].eats + '>' + W[k].gives]))) === JSON.stringify({ cinder: 'growth>heat', tide: 'heat>mist', prism: 'mist>light', seed: 'light>growth', maw: 'mist>heat', crown: 'heat>light' }), 'the six worlds consume and produce exactly as the spec\'s table');
  const rots = [0, 1, 2, 3].map(k => CIRCUIT.CYCLE.map((_, i) => CIRCUIT.CYCLE[(i + k) % 4]));
  ok(rots.every(r => CIRCUIT.valid(r)), 'all four rotations of Cinder -> Tide -> Prism -> Seed close the circuit', rots.map(r => r.join('>')));
  // every arrangement: 6 x 5 x 4 x 3 placements of different worlds, plus partial ones
  let nValid = 0, validSet = []; const ids = CIRCUIT.IDS; for (const a of ids) for (const b of ids) for (const c of ids) for (const d of ids) { if (new Set([a, b, c, d]).size < 4) continue; if (CIRCUIT.valid([a, b, c, d])) { nValid++; validSet.push([a, b, c, d].join('>')); } }
  ok(nValid === 4 && validSet.every(v => rots.some(r => r.join('>') === v)), 'of the 360 full arrangements exactly four are valid: the rotations of the cycle (none uses Maw or Crown)', validSet);
  ok(validSet.every(v => v.indexOf('seed') >= 0), 'every valid circuit includes the Seed world');
  ok(!CIRCUIT.valid(['tide', 'prism', 'seed', 'cinder'].reverse()), 'the same four worlds counter-clockwise do not close it (the circuit has a direction)');
  // the tempting small loops power only part
  let s = CIRCUIT.status(['tide', 'maw', null, null]); ok(s.loop === 2 && s.lit === 2 && !s.complete && s.filled === 2, 'Tide and Maw close a two-world loop: two links lit, the circuit not complete', s);
  s = CIRCUIT.status(['tide', null, 'maw', null]); ok(s.loop === 2 && !s.complete, 'the same loop across empty sockets (an empty socket is passed over)');
  s = CIRCUIT.status(['crown', 'seed', 'cinder', null]); ok(s.loop === 3 && s.lit === 3 && !s.complete, 'Crown, Seed and Cinder close a three-world loop: three links lit, the circuit not complete', { loop: s.loop, lit: s.lit });
  s = CIRCUIT.status(['crown', 'seed', 'cinder', 'tide']); ok(!s.complete && !s.loop && s.lit === 3 && s.links.filter(l => !l.ok).length === 1 && s.links[3].need === 'heat' && s.links[3].res === 'mist', 'adding Tide to the three-world loop opens it: three links stay lit, Tide > Crown names Heat (Tide gives Mist)', s.links.map(l => l.a + '>' + l.b + ':' + l.ok));
  s = CIRCUIT.status(['tide', 'maw', 'crown', 'seed']); ok(!s.complete && s.lit === 3 && !s.links[3].ok && s.links[3].need === 'heat', 'Tide > Maw > Crown > Seed: three links lit, Seed > Tide names Heat (the tempting pair does not close four)', s.links.map(l => l.ok));
  // an invalid link names the missing resource (what the receiving world consumes)
  s = CIRCUIT.status(['cinder', 'prism', null, null]); const bad = s.links.find(l => l.a === 'cinder'); ok(bad && !bad.ok && bad.need === 'mist' && bad.res === 'heat', 'a broken link names the missing resource: Cinder gives Heat, Prism needs Mist', bad);
  s = CIRCUIT.status(['cinder', 'tide', 'prism', null]); ok(s.lit === 2 && !s.loop && s.links.length === 3 && s.links[2].need === 'growth' && !s.links[2].ok, 'a partial circuit lights only its working links (Cinder > Tide > Prism lit; Prism > Cinder names Growth)', s.links.map(l => l.ok));
  ok(CIRCUIT.status([null, null, null, null]).links.length === 0 && CIRCUIT.status(['seed', null, null, null]).links.length === 0, 'no link with fewer than two worlds placed');
  ok(!CIRCUIT.status(['cinder', 'tide', 'prism', 'prism']).complete, 'the same world twice never completes it (four different worlds)');
}

/* ---------- section 3: the ritual ---------- */
{ const A = RIT.ACTS, perms = []; for (const a of A) for (const b of A) for (const c of A) if (new Set([a, b, c]).size === 3) perms.push([a, b, c]);
  ok(perms.length === 6 && RIT.BEAT === 6 && JSON.stringify(RIT.RECV) === JSON.stringify({ crown: 'heat', root: 'growth', eye: 'light' }), 'three six-second beats; Crown accepts Heat, Root accepts Growth, Eye accepts Light');
  const res = perms.map(p => [p.join('>'), RIT.judge(p, 'eye')]);
  ok(res.filter(r => r[1].ok).length === 1 && res.find(r => r[1].ok)[0] === 'veil>catch>ground', 'of the six echo orders only Veil -> Catch -> Ground succeeds (the player doing everything right)');
  const want = { 'veil>ground>catch': [1, 'uncaught'], 'catch>veil>ground': [0, 'unveiled'], 'catch>ground>veil': [0, 'unveiled'], 'ground>veil>catch': [0, 'unveiled'], 'ground>catch>veil': [0, 'unveiled'] };
  ok(res.filter(r => !r[1].ok).every(r => want[r[0]] && want[r[0]][0] === r[1].beat && want[r[0]][1] === r[1].why && r[1].text.length > 10), 'each wrong order fails at its own beat with its own named failure', res.filter(r => !r[1].ok).map(r => r[0] + ' @' + (r[1].beat + 1) + ' ' + r[1].why));
  // free assignment (any action on any beat): 27 plans, still one success, and a missing Ground fails on beat three
  let n27 = 0, okN = 0; const by = { 0: 0, 1: 0, 2: 0 }; for (const a of A) for (const b of A) for (const c of A) { n27++; const j = RIT.judge([a, b, c], 'eye'); if (j.ok) okN++; else by[j.beat]++; }
  ok(n27 === 27 && okN === 1 && by[0] === 18 && by[1] === 6 && by[2] === 2, 'all 27 assignments: one success; 18 fail on beat one, 6 on beat two, 2 on beat three', by);
  ok(RIT.judge(['veil', 'catch', 'veil'], 'eye').why === 'recoil' && RIT.judge(['veil', 'catch', 'catch'], 'eye').beat === 2, 'Veil, Catch, then no Ground: the recoil throws the star back on beat three');
  // the gate: the projectile is Light, so only Eye accepts it
  ok(RIT.judge(A, 'eye').ok && RIT.judge(A, 'crown').why === 'refused' && RIT.judge(A, 'root').why === 'refused' && RIT.judge(A, 'crown').beat === 1, 'the Light beam must be routed to Eye: Crown and Root refuse it on beat two');
  ok(RIT.judge(A, 'crown', null, 'heat').ok && !RIT.judge(A, 'eye', null, 'heat').ok, 'the same rule read for another projectile: Heat goes to Crown');
  // what the player can fail to do
  ok(RIT.judge(A, 'eye', { fired: false }).why === 'nofire' && RIT.judge(A, 'eye', { fired: false }).beat === 1, 'no shot by the end of beat two fails beat two');
  ok(RIT.judge(A, 'eye', { fired: true, delivered: false }).why === 'late' && RIT.judge(A, 'eye', { fired: true, delivered: false }).beat === 2, 'a star not carried to the anchor in beat three fails beat three');
  ok(RIT.judge(A, 'eye', { fired: true, delivered: true, blasted: true }).why === 'blasted', 'the delayed blast striking the carrier fails beat three');
  ok(RIT.judge(A, 'eye', { fired: true, delivered: true, blasted: false }).ok, 'fired into Eye, caught, carried clear of the blast, grounded: success');
  // an earlier failure wins over a later one (the run ends at the first failing beat)
  ok(RIT.judge(['catch', 'veil', 'ground'], 'crown', { fired: false }).beat === 0 && RIT.judge(['veil', 'ground', 'catch'], 'crown', { fired: true }).why === 'refused', 'the first failing beat ends the run (later mistakes are never reached)');
}
console.log(fails ? `${fails} FAILED` : 'ALL OK'); process.exit(fails ? 1 : 0);
